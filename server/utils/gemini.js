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

const GEMINI_KEY_COOLDOWN_MS = Number(process.env.GEMINI_KEY_COOLDOWN_MS || 60 * 1000);
const UNSUPPORTED_MODEL_COOLDOWN_MS = 60 * 60 * 1000;
const INVALID_KEY_COOLDOWN_MS = 60 * 60 * 1000;
const TRANSIENT_COOLDOWN_MS = 10 * 1000;
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 25000);

// Verified live fast & standard Gemini models (avoid retired 2.5-flash-lite 404)
const FALLBACK_GEMINI_MODELS = [
    'gemini-2.5-flash',
    'gemini-3.5-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-flash-latest'
];

const parseModelList = (rawModels) => {
    const source = rawModels || FALLBACK_GEMINI_MODELS.join(',');
    return source
        .split(',')
        .map((model) => model.trim())
        .filter((model) => model && model !== 'gemini-2.5-flash-lite');
};

const extractSortedKeys = (sourceObj) => {
    return Object.entries(sourceObj)
        .filter(([name, value]) => /^GEMINI_API_KEY\d*$/.test(name) && value)
        .sort(([left], [right]) => left.localeCompare(right, undefined, { numeric: true }))
        .map(([, value]) => String(value).trim())
        .filter((key, index, all) => key && all.indexOf(key) === index);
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

    const keySet = new Set(currentKeys);
    for (const cachedKey of genAIClientCache.keys()) {
        if (!keySet.has(cachedKey)) {
            genAIClientCache.delete(cachedKey);
        }
    }
};

/**
 * Reads Gemini API keys & model config with stat-mtime caching so we avoid
 * synchronous disk I/O on every single AI request while supporting hot .env key updates.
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

const getGenAIClient = (apiKey) => {
    let client = genAIClientCache.get(apiKey);
    if (!client) {
        client = new GoogleGenerativeAI(apiKey);
        genAIClientCache.set(apiKey, client);
    }
    return client;
};

const getMaxOutputTokens = (isJson, options = {}) => {
    if (options.maxTokens) return options.maxTokens;
    return isJson ? 1400 : 800;
};

const cleanModelText = (text = '') => {
    return String(text)
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/^```(?:json|markdown)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .replace(/^ANSWER:\s*/i, '')
        .trim();
};

const parseJsonResponse = (rawText, provider = 'Gemini') => {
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
        : 'Answer clearly, concisely, and directly.';

    return systemPrompt ? `${systemPrompt}\n${formatRule}` : formatRule;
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
    const defaultMs = Math.min(Number(configuredCooldownMs || GEMINI_KEY_COOLDOWN_MS), 5 * 60 * 1000);

    const retryMatch = message.match(/retryDelay"\s*:\s*"(\d+)s"/i) || message.match(/retry in\s+([\d.]+)s/i);
    if (retryMatch) {
        return Math.max(2000, Math.ceil(Number(retryMatch[1]) * 1000));
    }

    return defaultMs;
};

const getGeminiModels = (preferredModel, configuredModels, options = {}) => {
    const configured = parseModelList(configuredModels);
    const defaultPrimary = preferredModel || (options.taskType === 'fast' ? 'gemini-2.5-flash' : 'gemini-2.5-flash');

    const now = Date.now();
    return [defaultPrimary, ...configured, ...FALLBACK_GEMINI_MODELS]
        .filter(Boolean)
        .filter((model, index, all) => all.indexOf(model) === index)
        .filter((model) => (modelCooldownUntil.get(model) || 0) <= now);
};

const getAvailableKeyIndexes = (keys, modelName) => {
    const now = Date.now();
    const available = [];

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

const formatGeminiContents = (history, userMessage) => {
    const contents = [];
    if (Array.isArray(history)) {
        for (const item of history.slice(-10)) {
            const text = String(item?.text || item?.content || '').trim();
            if (!text) continue;
            contents.push({
                role: item.role === 'user' ? 'user' : 'model',
                parts: [{ text }]
            });
        }
    }
    contents.push({
        role: 'user',
        parts: [{ text: String(userMessage ?? '').trim() }]
    });
    return contents;
};

/**
 * Calls Google Gemini API with round-robin key rotation, live model fallback,
 * multi-turn history support, and bounded retries.
 */
const talkToGemini = async (systemPrompt, userMessage, isJson = false, modelName = null, options = {}) => {
    const { keys, config } = getEnvSnapshot();
    if (!keys.length) {
        throw new Error('No Gemini API keys are configured in server/.env');
    }

    const models = getGeminiModels(modelName, config.models, {
        taskType: options.taskType || 'standard'
    });

    if (!models.length) {
        throw new Error('All Gemini models are temporarily cooled down. Please retry shortly.');
    }

    const systemInstruction = buildSystemInstruction(systemPrompt, isJson);
    const maxTotalAttempts = Math.max(1, Number(config.maxAttempts || Math.max(4, keys.length * 2)));
    const contents = formatGeminiContents(options.history, userMessage);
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
                console.log(`[GEMINI] Requesting ${currentModel} using key ${currentKeyIndex + 1}/${keys.length} [attempt ${attemptsUsed}/${maxTotalAttempts}]`);

                const generationConfig = {
                    temperature: isJson ? 0.2 : 0.7,
                    maxOutputTokens: getMaxOutputTokens(isJson, options),
                    ...(isJson ? { responseMimeType: 'application/json' } : {})
                };

                // Zero thinking budget speeds up Gemini 2.5 responses and prevents empty-text token exhaustion
                if (currentModel.startsWith('gemini-2.5-') && !isJson) {
                    generationConfig.thinkingConfig = { thinkingBudget: 0 };
                }

                const model = genAI.getGenerativeModel({
                    model: currentModel,
                    systemInstruction,
                    generationConfig
                });

                const result = await withTimeout(
                    model.generateContent({ contents }),
                    GEMINI_TIMEOUT_MS,
                    `Gemini (${currentModel})`
                );
                const response = await result.response;
                const text = response.text();

                return {
                    content: isJson ? parseJsonResponse(text, 'Gemini') : cleanModelText(text),
                    provider: 'gemini',
                    model: currentModel
                };
            } catch (error) {
                const reason = error?.message || String(error);
                const kind = classifyGeminiError(error);
                errors.push(`${currentModel}/key${currentKeyIndex + 1}: ${reason}`);
                console.error(`[GEMINI ${kind.toUpperCase()}]:`, reason);

                if (kind === 'model_unavailable') {
                    modelCooldownUntil.set(currentModel, Date.now() + UNSUPPORTED_MODEL_COOLDOWN_MS);
                    break;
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

const talkToAI = (systemPrompt, userMessage, isJson = false, modelName = null, options = {}) => {
    return talkToGemini(systemPrompt, userMessage, isJson, modelName, options);
};

module.exports = {
    talkToAI,
    talkToGemini,
    _internal: { classifyGeminiError, getGeminiModels, parseJsonResponse, cleanModelText }
};
