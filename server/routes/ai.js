const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const DiagnosticLog = require('../models/DiagnosticLog');
const HealthProfile = require('../models/HealthProfile');
const { protect } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const { talkToAI, streamGemini, getGeminiStatus, classifyGeminiError } = require('../utils/gemini');
const { getPrediction, detectEmergencyText } = require('../utils/aiPredictor');
const { TTLCache } = require('../utils/cache');
const { isValidObjectId } = require('../utils/validators');

const aiRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    max: 30,
    message: 'AI rate limit reached. Please wait a minute before trying again.',
    keyGenerator: (req) => `ai:${req.user?._id || req.ip}`
});

const chatInFlight = new TTLCache({ maxSize: 100, defaultTtlMs: 1000 });
const faqCache = new TTLCache({ maxSize: 150, defaultTtlMs: 30 * 60 * 1000 });

const hashKey = (value) => crypto.createHash('sha1').update(String(value)).digest('hex');

const getClientErrorMessage = (error) => {
    const kind = classifyGeminiError(error);
    if (kind === 'missing_key') {
        return 'GEMINI_API_KEY is not configured on the backend server. Add it to your host Environment Variables (or server/.env locally) and restart.';
    }
    if (kind === 'quota') {
        return 'Gemini API rate limit reached. Please wait a few seconds and try again.';
    }
    if (kind === 'invalid_key') {
        return 'Gemini API key was rejected (401/403). Verify GEMINI_API_KEY in your backend host Environment Variables and ensure it has no IP/referrer restrictions.';
    }
    if (kind === 'model_unavailable') {
        return 'Configured Gemini model is unavailable. Set GEMINI_MODELS=gemini-2.5-flash,gemini-flash-lite-latest,gemini-flash-latest on the backend.';
    }
    if (kind === 'transient') {
        return 'Cloud AI network request failed or timed out. Please try again shortly.';
    }
    return 'Cloud AI failed to respond. Please try again shortly.';
};

// @desc    Check Gemini configuration (and optionally probe live connectivity)
// @route   GET /api/ai/status?probe=true
router.get('/status', protect, aiRateLimit, async (req, res) => {
    const status = getGeminiStatus();
    if (!status.configured) {
        return res.status(503).json({
            ok: false,
            reason: 'missing_key',
            ...status
        });
    }

    if (String(req.query.probe || '').toLowerCase() !== 'true') {
        return res.json({ ok: true, ...status });
    }

    try {
        const result = await talkToAI('Reply with OK.', 'OK', false, null, { maxTokens: 8 });
        return res.json({
            ok: true,
            activeModel: result.model,
            ...status
        });
    } catch (error) {
        return res.status(502).json({
            ok: false,
            reason: classifyGeminiError(error),
            message: getClientErrorMessage(error),
            ...status
        });
    }
});

const getVitalsContext = async (user) => {
    if (user?.role !== 'patient') return '';
    try {
        const profile = await HealthProfile.findOne({ userId: user._id }).select('metrics').lean();
        const latest = profile?.metrics?.length ? profile.metrics[profile.metrics.length - 1] : null;
        if (!latest) return '';

        const parts = [];
        if (latest.bloodPressure?.systolic && latest.bloodPressure?.diastolic) {
            parts.push(`BP ${latest.bloodPressure.systolic}/${latest.bloodPressure.diastolic} mmHg`);
        }
        if (latest.bloodSugar) parts.push(`Blood Sugar ${latest.bloodSugar} mg/dL`);
        if (latest.heartRate) parts.push(`HR ${latest.heartRate} bpm`);
        if (latest.oxygenLevel) parts.push(`SpO2 ${latest.oxygenLevel}%`);
        if (latest.weight) parts.push(`Weight ${latest.weight} kg`);
        if (latest.height) parts.push(`Height ${latest.height} cm`);
        if (latest.notes) parts.push(`Notes: ${String(latest.notes).slice(0, 120)}`);

        return parts.length
            ? `\nPatient's latest logged vitals (use subtly if relevant, do not dump blindly): ${parts.join(', ')}.`
            : '';
    } catch {
        return '';
    }
};

const buildSystemPrompt = (mode, vitalsContext) => {
    if (mode === 'clinical') {
        return 'You are a clinical decision support assistant. Give a clear, structured medical evaluation in Markdown. Include a brief disclaimer that final decisions belong to the supervising clinician.';
    }
    return `You are MediBot, a helpful medical information assistant inside MedAI. Give concise, practical, medically responsible answers in clean Markdown and recommend seeing a qualified doctor for diagnosis or prescriptions. Never claim to replace emergency care.${vitalsContext}`;
};

// @desc    Predict top-3 differential conditions from symptoms + save history
// @route   POST /api/ai/predict
router.post('/predict', protect, aiRateLimit, async (req, res) => {
    const { symptoms } = req.body;

    if (!Array.isArray(symptoms) || symptoms.length === 0 || symptoms.length > 40) {
        return res.status(400).json({ message: 'Please provide between 1 and 40 symptoms.' });
    }

    try {
        const result = await getPrediction(symptoms);

        // Save assessment history without blocking response on minor write errors
        let logId = null;
        try {
            const log = await DiagnosticLog.create({
                userId: req.user._id,
                symptoms: result.matchedSymptoms?.length ? result.matchedSymptoms : symptoms,
                unmatchedSymptoms: result.unmatchedSymptoms || [],
                prediction: result.prediction,
                confidence: result.confidence || 0,
                topPredictions: (result.topPredictions || []).slice(0, 3),
                emergencyFlag: Boolean(result.emergencyFlag),
                emergencyMessage: result.emergencyMessage || ''
            });
            logId = log._id;
        } catch (saveErr) {
            console.warn('[DIAGNOSTIC LOG] Failed to persist:', saveErr.message);
        }

        return res.json({ ...result, logId });
    } catch (error) {
        const status = error.status === 400 ? 400 : 500;
        if (status >= 500) console.error('ML Prediction Failure:', error.message);
        return res.status(status).json({ message: error.message || 'Diagnostic engine failure' });
    }
});

// @desc    Get saved symptom assessment history
// @route   GET /api/ai/history
router.get('/history', protect, async (req, res, next) => {
    try {
        const logs = await DiagnosticLog.find({ userId: req.user._id })
            .sort({ createdAt: -1 })
            .limit(30)
            .lean();
        return res.json(logs);
    } catch (error) {
        return next(error);
    }
});

// @desc    Delete a saved symptom assessment log
// @route   DELETE /api/ai/history/:id
router.delete('/history/:id', protect, async (req, res, next) => {
    if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid history log ID' });
    }

    try {
        const deleted = await DiagnosticLog.findOneAndDelete({
            _id: req.params.id,
            userId: req.user._id
        }).lean();

        if (!deleted) {
            return res.status(404).json({ message: 'Assessment log not found.' });
        }
        return res.json({ ok: true, id: req.params.id });
    } catch (error) {
        return next(error);
    }
});

// @desc    MediBot / Clinical Synthesis Chat (Gemini Cloud API with emergency guardrail + vitals context)
// @route   POST /api/ai/chat
router.post('/chat', protect, aiRateLimit, async (req, res) => {
    const { message, mode, history } = req.body;
    const trimmedMessage = typeof message === 'string' ? message.trim().slice(0, 4000) : '';

    if (!trimmedMessage) {
        return res.status(400).json({ message: 'Message cannot be empty.' });
    }

    // Immediate zero-latency emergency guardrail without spending API quota
    const emergency = detectEmergencyText(trimmedMessage);
    if (emergency.isEmergency && mode !== 'clinical') {
        return res.json({
            message: `**Urgent Safety Alert**\n\n${emergency.message}`,
            provider: 'guardrail',
            model: 'red-flag-detector',
            emergencyFlag: true
        });
    }

    try {
        const safeHistory = Array.isArray(history) ? history.slice(-8) : [];
        const isStandaloneFaq = mode !== 'clinical' && safeHistory.length === 0 && trimmedMessage.length < 120;
        const vitalsContext = mode === 'clinical' ? '' : await getVitalsContext(req.user);

        if (isStandaloneFaq && !vitalsContext) {
            const cached = faqCache.get(hashKey(trimmedMessage.toLowerCase()));
            if (cached) {
                return res.json({ ...cached, cached: true });
            }
        }

        const taskType = mode === 'clinical' ? 'standard' : 'fast';
        const systemPrompt = buildSystemPrompt(mode, vitalsContext);
        const dedupeKey = `${req.user._id}:${mode || 'medibot'}:${hashKey(trimmedMessage + JSON.stringify(safeHistory))}`;

        const aiResult = await chatInFlight.dedupeInFlight(dedupeKey, () =>
            talkToAI(systemPrompt, trimmedMessage, false, null, { taskType, history: safeHistory })
        );

        let cleanResponse = String(aiResult.content || '').trim();
        if (!cleanResponse || cleanResponse.length < 3) {
            cleanResponse = 'I could not generate a complete answer just now. Please try rephrasing your question.';
        }

        const payload = {
            message: cleanResponse,
            provider: aiResult.provider,
            model: aiResult.model
        };

        if (isStandaloneFaq && !vitalsContext) {
            faqCache.set(hashKey(trimmedMessage.toLowerCase()), payload);
        }

        return res.json(payload);
    } catch (error) {
        console.error('[AI CHAT API] Error:', error.message);
        return res.status(502).json({ message: getClientErrorMessage(error) });
    }
});

// @desc    MediBot SSE Streaming Chat
// @route   POST /api/ai/chat/stream
router.post('/chat/stream', protect, aiRateLimit, async (req, res) => {
    const { message, mode, history } = req.body;
    const trimmedMessage = typeof message === 'string' ? message.trim().slice(0, 4000) : '';

    if (!trimmedMessage) {
        return res.status(400).json({ message: 'Message cannot be empty.' });
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const writeEvent = (event, data) => {
        if (!res.writableEnded) {
            res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        }
    };

    const emergency = detectEmergencyText(trimmedMessage);
    if (emergency.isEmergency && mode !== 'clinical') {
        writeEvent('chunk', { text: `**Urgent Safety Alert**\n\n${emergency.message}` });
        writeEvent('done', { emergencyFlag: true, provider: 'guardrail', model: 'red-flag-detector' });
        return res.end();
    }

    let clientClosed = false;
    req.on('close', () => {
        clientClosed = true;
    });

    try {
        const safeHistory = Array.isArray(history) ? history.slice(-8) : [];
        const vitalsContext = mode === 'clinical' ? '' : await getVitalsContext(req.user);
        const systemPrompt = buildSystemPrompt(mode, vitalsContext);

        const aiResult = await streamGemini(
            systemPrompt,
            trimmedMessage,
            { history: safeHistory, taskType: mode === 'clinical' ? 'standard' : 'fast' },
            (delta) => {
                if (!clientClosed) {
                    writeEvent('chunk', { text: delta });
                }
            }
        );

        writeEvent('done', { provider: aiResult.provider, model: aiResult.model });
        return res.end();
    } catch (error) {
        console.error('[AI STREAM API] Error:', error.message);
        writeEvent('error', { message: getClientErrorMessage(error) });
        return res.end();
    }
});

module.exports = router;
