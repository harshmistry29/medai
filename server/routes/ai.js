const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { talkToAI } = require('../utils/gemini');
const { getPrediction } = require('../utils/aiPredictor');
const { TTLCache } = require('../utils/cache');

const chatInFlight = new TTLCache({ maxSize: 100, defaultTtlMs: 1000 });

const hashKey = (value) => crypto.createHash('sha1').update(String(value)).digest('hex');

const getClientErrorMessage = (error) => {
    const message = String(error?.message || 'AI provider failed');
    if (message.includes('429') || message.toLowerCase().includes('quota')) {
        return 'Gemini API free-tier rate limit reached. Please wait a few seconds and try again.';
    }
    if (message.includes('API key') || message.includes('403') || message.includes('401')) {
        return 'Gemini API authentication failed. Please check GEMINI_API_KEY in server/.env.';
    }
    if (message.includes('fetch failed') || message.includes('ENOTFOUND') || message.includes('ECONN')) {
        return 'Cloud AI network request failed. Please verify internet connectivity and try again.';
    }
    return 'Cloud AI failed to respond. Please try again shortly.';
};

// @desc    Predict disease from symptoms using persistent Python ML worker + cache
// @route   POST /api/ai/predict
router.post('/predict', protect, async (req, res) => {
    const { symptoms } = req.body;

    if (!Array.isArray(symptoms) || symptoms.length === 0) {
        return res.status(400).json({ message: 'Invalid symptoms format' });
    }

    try {
        const result = await getPrediction(symptoms);
        return res.json(result);
    } catch (error) {
        console.error('ML Prediction Failure:', error.message);
        return res.status(500).json({ message: error.message || 'Diagnostic engine failure' });
    }
});

// @desc    MediBot / Clinical Synthesis Chat (Gemini Cloud API only)
// @route   POST /api/ai/chat
router.post('/chat', protect, async (req, res) => {
    const { message, mode, history } = req.body;
    const trimmedMessage = typeof message === 'string' ? message.trim() : '';

    if (!trimmedMessage) {
        return res.status(400).json({ message: 'Message cannot be empty.' });
    }

    try {
        const taskType = mode === 'clinical' ? 'standard' : 'fast';
        const systemPrompt = mode === 'clinical'
            ? 'You are a clinical decision support assistant. Give a clear, structured medical evaluation in Markdown.'
            : 'You are MediBot, a helpful medical assistant. Give concise, practical, medically responsible answers and recommend seeing a qualified doctor when appropriate.';

        const safeHistory = Array.isArray(history) ? history.slice(-8) : [];
        const dedupeKey = `${req.user._id}:${mode || 'medibot'}:${hashKey(trimmedMessage + JSON.stringify(safeHistory))}`;
        const startTime = Date.now();

        const aiResult = await chatInFlight.dedupeInFlight(dedupeKey, () =>
            talkToAI(systemPrompt, trimmedMessage, false, null, { taskType, history: safeHistory })
        );

        console.log(`[AI CHAT API] (${aiResult.model}) processed in ${Date.now() - startTime}ms`);

        let cleanResponse = String(aiResult.content || '').trim();
        if (!cleanResponse || cleanResponse.length < 3) {
            cleanResponse = 'I could not generate a complete answer just now. Please try rephrasing your question.';
        }

        res.json({ message: cleanResponse, provider: aiResult.provider, model: aiResult.model });
    } catch (error) {
        console.error('[AI CHAT API] Error:', error.message);
        res.status(502).json({ message: getClientErrorMessage(error) });
    }
});

module.exports = router;
