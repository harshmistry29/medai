const { GoogleGenerativeAI } = require('@google/generative-ai');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

const ENV_PATH = path.join(__dirname, '..', '.env');
const ENV_CHECK_INTERVAL_MS = 3000;

const keyCooldownUntil = new Map();
const keyGlobalCooldownUntil = new Map();
const modelCooldownUntil = new Map();
const genAIClientCache = new Map();
const lastKnownKeys = new Map();

let lastEnvCheckAt = 0;
let lastEnvMtimeMs = 0;
let cachedEnvKeys = null;
let cachedEnvConfig = {};
let keyRoundRobinCursor = 0;

const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
const LOCAL_TEXT_MODEL = process.env.OLLAMA_MODEL || 'qwen3.5:0.8b';
const LOCAL_VISION_MODEL = process.env.OLLAMA_VISION_MODEL || LOCAL_TEXT_MODEL;
const OLLAMA_KEEP_ALIVE = process.env.OLLAMA_KEEP_ALIVE || '10m';
const CLOUD_FALLBACK_TO_LOCAL = process.env.AI_CLOUD_FALLBACK_TO_LOCAL === 'true';
const GEMINI_KEY_COOLDOWN_MS = Number(process.env.GEMINI_KEY_COOLDOWN_MS || 10 * 60 * 1000);
const UNSUPPORTED_MODEL_COOLDOWN_MS = 60 * 60 * 1000;
const INVALID_KEY_COOLDOWN_MS = 60 * 60 * 1000;
const TRANSIENT_COOLDOWN_MS = 15 * 1000;
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 25000);

const FALLBACK_GEMINI_MODELS = [
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-flash-latest',
    'gemini-3-flash-preview',
    'gemini-2.5-pro'
];

const parseModelList = (rawModels) => {
    const source = rawModels || FALLBACK_GEMINI_MODELS.join(',');
    return source
        .split(',')
        .map((model) => model.trim())
        .filter(Boolean);
};

const extractSortedKeys = (sourceObj) => {
    return Object.entries(sourceObj)
        .filter(([name, value]) => /^GEMINI_API_KEY\d*$/.test(name) && value)
        .sort(([left], [right]) => left.localeCompare(right, undefined, { numeric: true }))
        .map(([, value]) => String(value).trim())
        .filter((key, index, all) => key && all.indexOf(key) === index);
};

/**
 * Reads Gemini API keys & model config with stat-mtime caching so we avoid
 * synchronous disk I/O and process.env mutation on every single AI request.
 */
const getEnvSnapshot = () => {
    const now = Date.now();
    if (cachedEnvKeys && now - lastEnvCheckAt < ENV_CHECK_INTERVAL_MS) {
        return { keys: cachedEnvKeys, config: cachedEnvConfig };
    }

    lastEnvCheckAt = now;
    let parsedEnv = null;

    try {
        if (fs.existsSync(ENV_PATH)) {
            const stat = fs.statSync(ENV_PATH);
            if (!cachedEnvKeys || stat.mtimeMs !== lastEnvMtimeMs) {
                lastEnvMtimeMs = stat.mtimeMs;
                parsedEnv = dotenv.parse(fs.readFileSync(ENV_PATH, 'utf8'));
            }
        }
    } catch (error) {
        console.error('[GEMINI] Failed to inspect .env:', error.message);
    }

    if (parsedEnv) {
        const currentKeys = extractSortedKeys(parsedEnv);
        syncKeyTracking(currentKeys);
        cachedEnvKeys = currentKeys;
        cachedEnvConfig = {
            models: parsedEnv.GEMINI_MODELS || parsedEnv.GEMINI_MODEL || process.env.GEMINI_MODELS || process.env.GEMINI_MODEL,
            maxAttempts: parsedEnv.MAX_GEMINI_ATTEMPTS_PER_REQUEST || process.env.MAX_GEMINI_ATTEMPTS_PER_REQUEST,
            cooldownMs: parsedEnv.GEMINI_KEY_COOLDOWN_MS || process.env.GEMINI_KEY_COOLDOWN_MS
        };
    } else if (!cachedEnvKeys) {
        const currentKeys = extractSortedKeys(process.env);
        syncKeyTracking(currentKeys);
        cachedEnvKeys = currentKeys;
        cachedEnvConfig = {
            models: process.env.GEMINI_MODELS || process.env.GEMINI_MODEL,
            maxAttempts: process.env.MAX_GEMINI_ATTEMPTS_PER_REQUEST,
            cooldownMs: process.env.GEMINI_KEY_COOLDOWN_MS
        };
    }

    return { keys: cachedEnvKeys, config: cachedEnvConfig };
};

const syncKeyTracking = (currentKeys) => {
    currentKeys.forEach((key, index) => {
        if (lastKnownKeys.get(index) !== key) {
            lastKnownKeys.set(index, key);
            keyGlobalCooldownUntil.delete(index);
            for (const mapKey of Array.from(keyCooldownUntil.keys())) {
                if (mapKey === index || String(mapKey).startsWith(`${index}:`)) {
                    keyCooldownUntil.delete(mapKey);
                }
            }
            console.log(`[GEMINI] Detected key update at slot ${index + 1}. Resetting cooldown.`);
        }
    });

    // Drop stale cached clients if a key was removed
    const keySet = new Set(currentKeys);
    for (const cachedKey of genAIClientCache.keys()) {
        if (!keySet.has(cachedKey)) {
            genAIClientCache.delete(cachedKey);
        }
    }
};

const getGenAIClient = (apiKey) => {
    let client = genAIClientCache.get(apiKey);
    if (!client) {
        client = new GoogleGenerativeAI(apiKey);
        genAIClientCache.set(apiKey, client);
    }
    return client;
};

const normalizeMode = (mode) => {
    const value = String(mode || 'api').toLowerCase();
    if (['local', 'ollama', 'offline'].includes(value)) return 'local';
    return 'api';
};

const getMaxOutputTokens = (isJson, images, options = {}) => {
    if (options.maxTokens) return options.maxTokens;
    if (images?.length) return 900;
    return isJson ? 1400 : 480;
};

const providerResult = (content, provider, model) => ({ content, provider, model });

const cleanModelText = (text = '') => {
    return String(text)
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/^```(?:json|markdown)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .replace(/^ANSWER:\s*/i, '')
        .trim();
};

const parseJsonResponse = (rawText, provider) => {
    const text = cleanModelText(rawText);

    try {
        return JSON.parse(text);
    } catch {
        const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
        throw new Error(`${provider} returned non-JSON content: ${text.slice(0, 180)}`);
    }
};

const buildSystemInstruction = (systemPrompt, isJson = false) => {
    const formatRule = isJson
        ? 'Return only valid JSON. Do not include Markdown fences, analysis, or commentary.'
        : 'Answer directly. Do not include hidden reasoning.';

    return systemPrompt ? `${systemPrompt}\n${formatRule}` : formatRule;
};

const buildPrompt = (systemPrompt, userMessage, isJson = false) => {
    const instruction = buildSystemInstruction(systemPrompt, isJson);
    return `System Instruction: ${instruction}\n\nUser Message: ${userMessage}`;
};

const classifyGeminiError = (error) => {
    const message = String(error?.message || error || '');
    const lower = message.toLowerCase();

    if (
        message.includes('404') ||
        lower.includes('is not found for api version') ||
        lower.includes('not supported for generatecontent')
    ) {
        return 'model_unavailable';
    }

    if (
        message.includes('401') ||
        message.includes('403') ||
        lower.includes('api key not valid') ||
        lower.includes('api_key_invalid') ||
        lower.includes('permission denied')
    ) {
        return 'invalid_key';
    }

    if (message.includes('429') || lower.includes('quota') || lower.includes('resource_exhausted')) {
        return 'quota';
    }

    if (
        message.includes('500') ||
        message.includes('502') ||
        message.includes('503') ||
        message.includes('504') ||
        lower.includes('fetch failed') ||
        lower.includes('timeout') ||
        lower.includes('econn') ||
        lower.includes('overloaded')
    ) {
        return 'transient';
    }

    return 'fatal';
};

const getGeminiCooldownMs = (error, configuredCooldownMs) => {
    const message = String(error?.message || '');
    const defaultMs = Number(configuredCooldownMs || GEMINI_KEY_COOLDOWN_MS);

    // Free tier limit: 0 means that model has zero quota on this key — cool down longer
    if (message.includes('limit: 0')) {
        return defaultMs;
    }

    const retryMatch = message.match(/retryDelay"\s*:\s*"(\d+)s"/i) || message.match(/retry in\s+([\d.]+)s/i);
    if (retryMatch) {
        return Math.max(1000, Math.ceil(Number(retryMatch[1]) * 1000));
    }

    return defaultMs;
};

const getGeminiModels = (preferredModel, configuredModels, { isJson = false, hasImages = false, taskType = 'standard' } = {}) => {
    const configured = parseModelList(configuredModels);
    const defaultPrimary = preferredModel || (
        isJson || hasImages || taskType === 'researcher'
            ? 'gemini-2.5-flash'
            : taskType === 'fast'
                ? 'gemini-2.5-flash-lite'
                : 'gemini-2.5-flash'
    );

    const now = Date.now();
    return [defaultPrimary, ...configured, ...FALLBACK_GEMINI_MODELS]
        .filter(Boolean)
        .filter((model, index, all) => all.indexOf(model) === index)
        .filter((model) => (modelCooldownUntil.get(model) || 0) <= now);
};

const getAvailableKeyIndexes = (keys, modelName) => {
    const now = Date.now();
    const available = [];

    // Start from round-robin cursor so load distributes evenly across all API keys
    for (let offset = 0; offset < keys.length; offset++) {
        const index = (keyRoundRobinCursor + offset) % keys.length;
        const globalWait = keyGlobalCooldownUntil.get(index) || 0;
        const modelWait = keyCooldownUntil.get(`${index}:${modelName}`) || 0;
        if (globalWait <= now && modelWait <= now) {
            available.push(index);
        }
    }

    if (keys.length > 0) {
        keyRoundRobinCursor = (keyRoundRobinCursor + 1) % keys.length;
    }

    return available;
};

const withTimeout = (promise, timeoutMs, label) => {
    let timerId;
    const timeoutPromise = new Promise((_, reject) => {
        timerId = setTimeout(() => {
            reject(new Error(`${label} timed out after ${timeoutMs}ms`));
        }, timeoutMs);
    });

    return Promise.race([promise, timeoutPromise]).finally(() => {
        clearTimeout(timerId);
    });
};

/**
 * Communicates with Google Gemini API with round-robin key rotation,
 * automatic model fallback, cooldown tracking, and request attempt budgeting.
 */
const talkToGemini = async (systemPrompt, userMessage, isJson = false, images = [], modelName = null, options = {}) => {
    const { keys, config } = getEnvSnapshot();
    if (!keys.length) {
        throw new Error('No Gemini API keys are configured in server/.env');
    }

    const models = getGeminiModels(modelName, config.models, {
        isJson,
        hasImages: Boolean(images?.length),
        taskType: options.taskType || 'standard'
    });

    if (!models.length) {
        throw new Error('All Gemini models are temporarily cooled down. Please retry shortly.');
    }

    const systemInstruction = buildSystemInstruction(systemPrompt, isJson);
    const maxTotalAttempts = Math.max(1, Number(config.maxAttempts || Math.max(4, keys.length * 2)));
    const errors = [];
    let attemptsUsed = 0;

    for (const currentModel of models) {
        if (attemptsUsed >= maxTotalAttempts) break;

        const availableKeys = getAvailableKeyIndexes(keys, currentModel);
        if (!availableKeys.length) {
            continue;
        }

        for (const currentKeyIndex of availableKeys) {
            if (attemptsUsed >= maxTotalAttempts) break;
            attemptsUsed += 1;

            try {
                const genAI = getGenAIClient(keys[currentKeyIndex]);
                const keyRole = currentKeyIndex === 0 ? 'primary' : `secondary ${currentKeyIndex}`;
                console.log(`[GEMINI] Requesting ${currentModel} using ${keyRole} key (${currentKeyIndex + 1}/${keys.length}) [attempt ${attemptsUsed}/${maxTotalAttempts}]`);

                const model = genAI.getGenerativeModel({
                    model: currentModel,
                    systemInstruction,
                    generationConfig: {
                        temperature: isJson ? 0.2 : 0.7,
                        maxOutputTokens: getMaxOutputTokens(isJson, images, options),
                        ...(isJson ? { responseMimeType: 'application/json' } : {})
                    }
                });

                const content = images?.length
                    ? [
                        userMessage,
                        ...images.map((img) => ({
                            inlineData: {
                                data: img.data || img,
                                mimeType: img.mimeType || 'image/jpeg'
                            }
                        }))
                    ]
                    : userMessage;

                const result = await withTimeout(
                    model.generateContent(content),
                    GEMINI_TIMEOUT_MS,
                    `Gemini (${currentModel})`
                );
                const response = await result.response;
                const text = response.text();

                return providerResult(
                    isJson ? parseJsonResponse(text, 'Gemini') : cleanModelText(text),
                    'gemini',
                    currentModel
                );
            } catch (error) {
                const reason = error?.message || String(error);
                const kind = classifyGeminiError(error);
                errors.push(`${currentModel}/key${currentKeyIndex + 1}: ${reason}`);
                console.error(`[GEMINI ${kind.toUpperCase()}]:`, reason);

                if (kind === 'model_unavailable') {
                    modelCooldownUntil.set(currentModel, Date.now() + UNSUPPORTED_MODEL_COOLDOWN_MS);
                    break; // Skip remaining keys for an unsupported model
                }

                if (kind === 'invalid_key') {
                    keyGlobalCooldownUntil.set(currentKeyIndex, Date.now() + INVALID_KEY_COOLDOWN_MS);
                    continue;
                }

                if (kind === 'quota') {
                    keyCooldownUntil.set(
                        `${currentKeyIndex}:${currentModel}`,
                        Date.now() + getGeminiCooldownMs(error, config.cooldownMs)
                    );
                    continue;
                }

                if (kind === 'transient') {
                    keyCooldownUntil.set(`${currentKeyIndex}:${currentModel}`, Date.now() + TRANSIENT_COOLDOWN_MS);
                    continue;
                }

                throw new Error(`Gemini AI Engine Error: ${reason}`);
            }
        }
    }

    throw new Error(`Gemini AI Engine Error: all configured keys/models failed. Last error: ${errors.at(-1) || 'all keys on cooldown'}`);
};

/**
 * Communicates with local Ollama instance with warm keep_alive and timeout cleanup.
 */
const talkToLocal = async (systemPrompt, userMessage, isJson = false, images = [], options = {}) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), Number(process.env.OLLAMA_TIMEOUT_MS || 90000));

    try {
        const model = images?.length ? LOCAL_VISION_MODEL : LOCAL_TEXT_MODEL;
        console.log(`[OLLAMA] Requesting local model ${model}...`);

        const systemInstruction = buildSystemInstruction(systemPrompt, isJson);
        const imagePayload = (images || []).map((img) => img.data || img);
        const endpoint = imagePayload.length ? '/api/chat' : '/api/generate';
        const sharedOptions = {
            temperature: isJson ? 0.1 : 0.7,
            top_p: 0.9,
            num_predict: getMaxOutputTokens(isJson, images, options)
        };

        const payload = imagePayload.length
            ? {
                model,
                stream: false,
                think: false,
                keep_alive: OLLAMA_KEEP_ALIVE,
                messages: [
                    { role: 'system', content: systemInstruction },
                    { role: 'user', content: userMessage, images: imagePayload }
                ],
                options: sharedOptions,
                ...(isJson ? { format: 'json' } : {})
            }
            : {
                model,
                system: systemInstruction,
                prompt: String(userMessage ?? ''),
                stream: false,
                think: false,
                keep_alive: OLLAMA_KEEP_ALIVE,
                options: sharedOptions,
                ...(isJson ? { format: 'json' } : {})
            };

        const response = await fetch(`${OLLAMA_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error(`Ollama HTTP Error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        const text = data.response || data.message?.content || data.thinking || '';

        return providerResult(isJson ? parseJsonResponse(text, 'Ollama') : cleanModelText(text), 'ollama', model);
    } catch (error) {
        console.error('[OLLAMA ERROR DETAIL]:', error.message);
        throw new Error(`Local AI Engine Error: ${error.message} - Ensure Ollama is running at ${OLLAMA_BASE_URL}`);
    } finally {
        clearTimeout(timeoutId);
    }
};

/**
 * Master Router: Decides whether to use Cloud (Gemini) or Local (Ollama)
 */
const talkToAI = async (aiMode, systemPrompt, userMessage, isJson = false, images = [], modelName = null, options = {}) => {
    const mode = normalizeMode(aiMode);

    if (mode === 'local') {
        return talkToLocal(systemPrompt, userMessage, isJson, images, options);
    }

    try {
        return await talkToGemini(systemPrompt, userMessage, isJson, images, modelName, options);
    } catch (error) {
        if (!images?.length && CLOUD_FALLBACK_TO_LOCAL) {
            console.warn(`[AI ROUTER] Cloud failed, falling back to local ${LOCAL_TEXT_MODEL}: ${error.message}`);
            return talkToLocal(systemPrompt, userMessage, isJson, images, options);
        }
        throw error;
    }
};

const unwrapContent = async (promise) => {
    const result = await promise;
    return result?.content ?? result;
};

const talkToAIText = (...args) => unwrapContent(talkToAI(...args));

module.exports = {
    talkToAI,
    talkToAIText,
    talkToGemini,
    talkToLocal,
    _internal: { classifyGeminiError, getGeminiModels, parseJsonResponse, cleanModelText }
};
