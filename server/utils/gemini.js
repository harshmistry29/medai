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

const FALLBACK_GEMINI_MODELS = [
    'gemini-2.5-flash',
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
        }
    });

    const keySet = new Set(currentKeys);
    for (const cachedKey of genAIClientCache.keys()) {
        if (!keySet.has(cachedKey)) {
            genAIClientCache.delete(cachedKey);
        }
    }
};

const getEnvSnapshot = () => {
    const now = Date.now();

    // Skip disk polling in production once keys are loaded from process.env
    if (process.env.NODE_ENV === 'production' && cachedEnvKeys) {
        return { keys: cachedEnvKeys, config: cachedEnvConfig };
    }

    if (cachedEnvKeys && now - lastEnvCheckAt < ENV_CHECK_INTERVAL_MS) {
        return { keys: cachedEnvKeys, config: cachedEnvConfig };
    }

    lastEnvCheckAt = now;
    let parsedEnv = null;

    try {
        if (process.env.NODE_ENV !== 'production' && fs.existsSync(ENV_PATH)) {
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
    return isJson ? 1400 : 900;
};

/**
 * Strips model reasoning tags and unwraps a single outer code fence only when
 * the entire response is wrapped (preserves inline markdown code blocks).
 */
const cleanModelText = (text = '') => {
    let cleaned = String(text)
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/^ANSWER:\s*/i, '')
        .trim();

    const wrappedMatch = cleaned.match(/^```(?:json|markdown|md)?\s*\n([\s\S]*?)\n```$/i);
    if (wrappedMatch) {
        cleaned = wrappedMatch[1].trim();
    }
    return cleaned;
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
        : 'Answer clearly, concisely, and directly using clean Markdown when helpful.';

    return systemPrompt ? `${systemPrompt}\n${formatRule}` : formatRule;
};

const classifyGeminiError = (error) => {
    const message = String(error?.message || error || '');
    const lower = message.toLowerCase();

    if (lower.includes('no gemini api keys are configured')) {
        return 'missing_key';
    }

    if (
        /\b404\b/.test(message) ||
        lower.includes('is not found for api version') ||
        lower.includes('not supported for generatecontent')
    ) {
        return 'model_unavailable';
    }

    if (
        /\b401\b/.test(message) ||
        /\b403\b/.test(message) ||
        lower.includes('api key not valid') ||
        lower.includes('api_key_invalid') ||
        lower.includes('unauthenticated') ||
        lower.includes('permission denied') ||
        lower.includes('permission_denied')
    ) {
        return 'invalid_key';
    }

    if (/\b429\b/.test(message) || lower.includes('quota') || lower.includes('resource_exhausted')) {
        return 'quota';
    }

    if (
        /\b50[0234]\b/.test(message) ||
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

const getGeminiModels = (preferredModel, configuredModels) => {
    const configured = parseModelList(configuredModels);
    const defaultPrimary = preferredModel || FALLBACK_GEMINI_MODELS[0];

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
    const rawTurns = [];
    if (Array.isArray(history)) {
        for (const item of history.slice(-10)) {
            const text = String(item?.text || item?.content || '').trim();
            if (!text) continue;
            rawTurns.push({
                role: item.role === 'user' ? 'user' : 'model',
                text
            });
        }
    }

    // Gemini expects conversation turns to begin with a 'user' message
    while (rawTurns.length > 0 && rawTurns[0].role !== 'user') {
        rawTurns.shift();
    }

    const currentText = String(userMessage ?? '').trim();
    if (currentText) {
        rawTurns.push({ role: 'user', text: currentText });
    }

    // Merge adjacent same-role turns so alternating role contract is always respected
    const contents = [];
    for (const turn of rawTurns) {
        const last = contents[contents.length - 1];
        if (last && last.role === turn.role) {
            last.parts[0].text += `\n\n${turn.text}`;
        } else {
            contents.push({ role: turn.role, parts: [{ text: turn.text }] });
        }
    }
    return contents;
};

const applyErrorCooldown = (kind, currentModel, currentKeyIndex, error, config) => {
    if (kind === 'model_unavailable') {
        modelCooldownUntil.set(currentModel, Date.now() + UNSUPPORTED_MODEL_COOLDOWN_MS);
        return 'break_model';
    }
    if (kind === 'invalid_key') {
        keyGlobalCooldownUntil.set(currentKeyIndex, Date.now() + INVALID_KEY_COOLDOWN_MS);
        return 'continue_key';
    }
    if (kind === 'quota') {
        keyCooldownUntil.set(
            `${currentKeyIndex}:${currentModel}`,
            Date.now() + getGeminiCooldownMs(error, config.cooldownMs)
        );
        return 'continue_key';
    }
    if (kind === 'transient') {
        keyCooldownUntil.set(`${currentKeyIndex}:${currentModel}`, Date.now() + TRANSIENT_COOLDOWN_MS);
        return 'continue_key';
    }
    return 'fatal';
};

const buildGenerationConfig = (currentModel, isJson, options) => {
    const generationConfig = {
        temperature: isJson ? 0.2 : 0.7,
        maxOutputTokens: getMaxOutputTokens(isJson, options),
        ...(isJson ? { responseMimeType: 'application/json' } : {})
    };
    if (currentModel.startsWith('gemini-2.5-') && !isJson) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
    }
    return generationConfig;
};

const talkToGemini = async (systemPrompt, userMessage, isJson = false, modelName = null, options = {}) => {
    const { keys, config } = getEnvSnapshot();
    if (!keys.length) {
        throw new Error('No Gemini API keys are configured in server/.env');
    }

    const models = getGeminiModels(modelName, config.models);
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
        if (!availableKeys.length) continue;

        for (const currentKeyIndex of availableKeys) {
            if (attemptsUsed >= maxTotalAttempts) break;
            attemptsUsed += 1;

            try {
                const genAI = getGenAIClient(keys[currentKeyIndex]);
                const model = genAI.getGenerativeModel({
                    model: currentModel,
                    systemInstruction,
                    generationConfig: buildGenerationConfig(currentModel, isJson, options)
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

                const action = applyErrorCooldown(kind, currentModel, currentKeyIndex, error, config);
                if (action === 'break_model') break;
                if (action === 'fatal') throw new Error(`Gemini AI Engine Error: ${reason}`);
            }
        }
    }

    throw new Error(`Gemini AI Engine Error: all configured keys/models failed. Last error: ${errors.at(-1) || 'all keys on cooldown'}`);
};

/**
 * Streams Gemini text tokens via callback `onChunk(deltaText)`.
 * Falls back cleanly across configured keys/models before emitting chunks.
 */
const streamGemini = async (systemPrompt, userMessage, options = {}, onChunk = () => {}) => {
    const { keys, config } = getEnvSnapshot();
    if (!keys.length) {
        throw new Error('No Gemini API keys are configured in server/.env');
    }

    const models = getGeminiModels(options.modelName || null, config.models);
    if (!models.length) {
        throw new Error('All Gemini models are temporarily cooled down. Please retry shortly.');
    }

    const systemInstruction = buildSystemInstruction(systemPrompt, false);
    const maxTotalAttempts = Math.max(1, Number(config.maxAttempts || Math.max(4, keys.length * 2)));
    const contents = formatGeminiContents(options.history, userMessage);
    const errors = [];
    let attemptsUsed = 0;

    for (const currentModel of models) {
        if (attemptsUsed >= maxTotalAttempts) break;
        const availableKeys = getAvailableKeyIndexes(keys, currentModel);
        if (!availableKeys.length) continue;

        for (const currentKeyIndex of availableKeys) {
            if (attemptsUsed >= maxTotalAttempts) break;
            attemptsUsed += 1;
            let emittedAny = false;

            try {
                const genAI = getGenAIClient(keys[currentKeyIndex]);
                const model = genAI.getGenerativeModel({
                    model: currentModel,
                    systemInstruction,
                    generationConfig: buildGenerationConfig(currentModel, false, options)
                });

                const streamResult = await withTimeout(
                    model.generateContentStream({ contents }),
                    GEMINI_TIMEOUT_MS,
                    `Gemini Stream (${currentModel})`
                );

                let fullText = '';
                for await (const chunk of streamResult.stream) {
                    const part = chunk?.text?.() || '';
                    if (part) {
                        emittedAny = true;
                        fullText += part;
                        onChunk(part);
                    }
                }

                return {
                    content: cleanModelText(fullText),
                    provider: 'gemini',
                    model: currentModel
                };
            } catch (error) {
                const reason = error?.message || String(error);
                const kind = classifyGeminiError(error);
                errors.push(`${currentModel}/key${currentKeyIndex + 1}: ${reason}`);
                console.error(`[GEMINI STREAM ${kind.toUpperCase()}]:`, reason);

                // Avoid duplicating partial output if chunks already reached client
                if (emittedAny) {
                    throw new Error(`Stream interrupted: ${reason}`);
                }

                const action = applyErrorCooldown(kind, currentModel, currentKeyIndex, error, config);
                if (action === 'break_model') break;
                if (action === 'fatal') throw new Error(`Gemini AI Engine Error: ${reason}`);
            }
        }
    }

    throw new Error(`Gemini AI Engine Error: all configured keys/models failed. Last error: ${errors.at(-1) || 'all keys on cooldown'}`);
};

const talkToAI = (systemPrompt, userMessage, isJson = false, modelName = null, options = {}) => {
    return talkToGemini(systemPrompt, userMessage, isJson, modelName, options);
};

const getGeminiStatus = () => {
    const { keys, config } = getEnvSnapshot();
    const models = getGeminiModels(null, config.models);
    return {
        configured: keys.length > 0,
        keyCount: keys.length,
        models
    };
};

const isGeminiConfigured = () => getGeminiStatus().configured;

module.exports = {
    talkToAI,
    talkToGemini,
    streamGemini,
    getGeminiStatus,
    isGeminiConfigured,
    classifyGeminiError,
    _internal: { classifyGeminiError, getGeminiModels, parseJsonResponse, cleanModelText, formatGeminiContents }
};
