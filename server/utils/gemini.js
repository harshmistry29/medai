const { GoogleGenerativeAI } = require("@google/generative-ai");
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const keys = Object.entries(process.env)
    .filter(([name, value]) => /^GEMINI_API_KEY\d*$/.test(name) && value)
    .sort(([left], [right]) => left.localeCompare(right, undefined, { numeric: true }))
    .map(([, value]) => value.trim())
    .filter((key, index, all) => all.indexOf(key) === index);

const keyCooldownUntil = new Map();

const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
const LOCAL_TEXT_MODEL = process.env.OLLAMA_MODEL || 'qwen3.5:0.8b';
const LOCAL_VISION_MODEL = process.env.OLLAMA_VISION_MODEL || LOCAL_TEXT_MODEL;
const CLOUD_FALLBACK_TO_LOCAL = process.env.AI_CLOUD_FALLBACK_TO_LOCAL === 'true';
const MAX_GEMINI_ATTEMPTS_PER_REQUEST = Math.max(1, Number(process.env.MAX_GEMINI_ATTEMPTS_PER_REQUEST || keys.length || 1));
const GEMINI_KEY_COOLDOWN_MS = Number(process.env.GEMINI_KEY_COOLDOWN_MS || 10 * 60 * 1000);
const DEFAULT_GEMINI_MODELS = (process.env.GEMINI_MODELS || process.env.GEMINI_MODEL || 'gemini-2.0-flash')
    .split(',')
    .map(model => model.trim())
    .filter(Boolean);

const normalizeMode = (mode) => {
    const value = String(mode || 'api').toLowerCase();
    if (['local', 'ollama', 'offline'].includes(value)) return 'local';
    return 'api';
};

const getJsonLimits = (isJson, images) => {
    if (images?.length) return 900;
    return isJson ? 1600 : 420;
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
    } catch (error) {
        const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
        throw new Error(`${provider} returned non-JSON content: ${text.slice(0, 180)}`);
    }
};

const buildPrompt = (systemPrompt, userMessage, isJson = false) => {
    const jsonInstruction = isJson
        ? '\n\nReturn only valid JSON. Do not include Markdown fences, analysis, or commentary.'
        : '\n\nAnswer directly. Do not include hidden reasoning.';

    return systemPrompt
        ? `System Instruction: ${systemPrompt}${jsonInstruction}\n\nUser Message: ${userMessage}`
        : `${userMessage}${jsonInstruction}`;
};

const isRetryableGeminiError = (error) => {
    const message = String(error?.message || '');
    return message.includes('429') || message.includes('503') || message.includes('fetch failed') || message.toLowerCase().includes('quota');
};

const getGeminiCooldownMs = (error) => {
    const message = String(error?.message || '');
    const retryMatch = message.match(/retryDelay"\s*:\s*"(\d+)s"/i) || message.match(/retry in\s+([\d.]+)s/i);
    if (retryMatch) {
        return Math.max(1000, Math.ceil(Number(retryMatch[1]) * 1000));
    }
    return GEMINI_KEY_COOLDOWN_MS;
};

const getGeminiModels = (modelName) => {
    return [modelName, ...DEFAULT_GEMINI_MODELS]
        .filter(Boolean)
        .filter((model, index, all) => all.indexOf(model) === index);
};

const getAvailableKeyIndexes = () => {
    const now = Date.now();
    return keys
        .map((_, index) => index)
        .filter(index => (keyCooldownUntil.get(index) || 0) <= now);
};

const pickKeyIndexes = () => {
    const available = getAvailableKeyIndexes();
    return available.slice(0, Math.min(MAX_GEMINI_ATTEMPTS_PER_REQUEST, available.length));
};

/**
 * Communicates with Google Gemini API with automatic key rotation on quota error.
 */
const talkToGemini = async (systemPrompt, userMessage, isJson = false, images = [], modelName = "gemini-2.0-flash") => {
    if (!keys.length) {
        throw new Error('No Gemini API keys are configured in server/.env');
    }

    const prompt = buildPrompt(systemPrompt, userMessage, isJson);
    const models = getGeminiModels(modelName);
    const errors = [];
    const requestKeyIndexes = pickKeyIndexes();
    if (!requestKeyIndexes.length) {
        throw new Error(`Gemini AI Engine Error: all ${keys.length} configured keys are cooling down after quota/rate-limit errors. Try again later or use Local mode.`);
    }

    for (const currentModel of models) {
        for (const currentKeyIndex of requestKeyIndexes) {
            try {
                const genAI = new GoogleGenerativeAI(keys[currentKeyIndex]);

                const keyRole = currentKeyIndex === 0 ? 'primary' : `secondary ${currentKeyIndex}`;
                console.log(`[GEMINI] Requesting ${currentModel} using ${keyRole} key (${currentKeyIndex + 1}/${keys.length}, ${requestKeyIndexes.length} max attempts/request)...`);

                const model = genAI.getGenerativeModel({
                    model: currentModel,
                    generationConfig: {
                        temperature: isJson ? 0.2 : 0.7,
                        maxOutputTokens: getJsonLimits(isJson, images),
                        ...(isJson ? { responseMimeType: "application/json" } : {})
                    }
                });

                const content = images?.length
                    ? [
                        prompt,
                        ...images.map(img => ({
                            inlineData: {
                                data: img.data || img,
                                mimeType: img.mimeType || "image/jpeg"
                            }
                        }))
                    ]
                    : prompt;

                const result = await model.generateContent(content);
                const response = await result.response;
                const text = response.text();

                return providerResult(isJson ? parseJsonResponse(text, 'Gemini') : cleanModelText(text), 'gemini', currentModel);
            } catch (error) {
                const reason = error?.message || String(error);
                errors.push(`${currentModel}/key${currentKeyIndex + 1}: ${reason}`);
                console.error('[GEMINI ERROR DETAIL]:', reason);

                if (!isRetryableGeminiError(error)) {
                    throw new Error(`Gemini AI Engine Error: ${reason}`);
                }

                keyCooldownUntil.set(currentKeyIndex, Date.now() + getGeminiCooldownMs(error));
            }
        }
    }

    throw new Error(`Gemini AI Engine Error: all configured keys/models failed. Last error: ${errors.at(-1) || 'unknown'}`);
};

/**
 * Communicates with local Ollama instance.
 */
const talkToLocal = async (systemPrompt, userMessage, isJson = false, images = []) => {
    try {
        const model = images?.length ? LOCAL_VISION_MODEL : LOCAL_TEXT_MODEL;

        console.log(`[OLLAMA] Requesting local model ${model}...`);
        const prompt = buildPrompt(systemPrompt, userMessage, isJson);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), Number(process.env.OLLAMA_TIMEOUT_MS || 90000));
        const imagePayload = images.map(img => img.data || img);
        const endpoint = imagePayload.length ? '/api/chat' : '/api/generate';
        const payload = imagePayload.length
            ? {
                model,
                stream: false,
                think: false,
                messages: [{
                    role: 'user',
                    content: prompt,
                    images: imagePayload
                }],
                options: {
                    temperature: isJson ? 0.1 : 0.7,
                    top_p: 0.9,
                    num_predict: getJsonLimits(isJson, images)
                },
                ...(isJson ? { format: 'json' } : {})
            }
            : {
                model,
                prompt,
                stream: false,
                think: false,
                options: {
                    temperature: isJson ? 0.1 : 0.7,
                    top_p: 0.9,
                    num_predict: getJsonLimits(isJson, images)
                },
                ...(isJson ? { format: 'json' } : {})
            };

        const response = await fetch(`${OLLAMA_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload),
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new Error(`Ollama HTTP Error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        const text = data.response || data.message?.content || data.thinking || '';

        return providerResult(isJson ? parseJsonResponse(text, 'Ollama') : cleanModelText(text), 'ollama', model);
    } catch (error) {
        console.error('[OLLAMA ERROR DETAIL]:', error.message);
        throw new Error(`Local AI Engine Error: ${error.message} - Ensure Ollama is running at ${OLLAMA_BASE_URL}`);
    }
};

/**
 * Master Router: Decides whether to use Cloud (Gemini) or Local (Ollama)
 */
const talkToAI = async (aiMode, systemPrompt, userMessage, isJson = false, images = [], modelName = "gemini-2.0-flash") => {
    const mode = normalizeMode(aiMode);

    if (mode === 'local') {
        return talkToLocal(systemPrompt, userMessage, isJson, images);
    }

    try {
        return await talkToGemini(systemPrompt, userMessage, isJson, images, modelName);
    } catch (error) {
        if (!images?.length && CLOUD_FALLBACK_TO_LOCAL) {
            console.warn(`[AI ROUTER] Cloud failed, falling back to local ${LOCAL_TEXT_MODEL}: ${error.message}`);
            return talkToLocal(systemPrompt, userMessage, isJson, images);
        }
        throw error;
    }
};

const unwrapContent = async (promise) => {
    const result = await promise;
    return result?.content ?? result;
};

const talkToAIText = (...args) => unwrapContent(talkToAI(...args));

module.exports = { talkToAI, talkToAIText, talkToGemini, talkToLocal };
