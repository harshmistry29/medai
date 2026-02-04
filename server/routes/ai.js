const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const axios = require('axios');
const { getPrediction } = require('../utils/aiPredictor');

// @desc    Predict disease from symptoms
// @route   POST /api/ai/predict
// @access  Private
router.post('/predict', protect, async (req, res) => {
    const { symptoms } = req.body;

    if (!symptoms || !Array.isArray(symptoms) || symptoms.length === 0) {
        return res.status(400).json({ message: "Please provide a list of symptoms" });
    }

    try {
        const result = await getPrediction(symptoms);
        res.json(result);
    } catch (error) {
        console.error('Prediction Error:', error);
        res.status(500).json({ message: error.message });
    }
});

// @desc    MediBot Chat (Gemini API)
// @route   POST /api/ai/chat
// @access  Private
router.post('/chat', protect, async (req, res) => {
    const { message } = req.body;
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

    if (!GEMINI_API_KEY) {
        return res.status(500).json({ message: "Gemini API key not configured" });
    }

    try {
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                contents: [{
                    parts: [{
                        text: `You are a helpful medical assistant. Do not provide life-threatening advice. Suggest seeing a doctor for serious issues. User message: ${message}`
                    }]
                }]
            }
        );

        const botMessage = response.data.candidates[0].content.parts[0].text;
        res.json({ message: botMessage });
    } catch (error) {
        console.error('Gemini API Error:', error.response?.data || error.message);
        res.status(500).json({ message: "Error communicating with AI bot" });
    }
});

// @desc    Image Analysis (Hugging Face Interface)
// @route   POST /api/ai/analyze-image
// @access  Private
router.post('/analyze-image', protect, async (req, res) => {
    const { imageUrl } = req.body;
    const HF_TOKEN = process.env.HF_TOKEN;

    // Mocking image analysis for now if no token, or if model is slow
    if (!HF_TOKEN) {
        return res.json({
            analysis: "Mock Analysis: Possible skin irritation detected. Please consult a dermatologist for a professional diagnosis.",
            confidence: 0.85
        });
    }

    try {
        // Example using a ViT model on Hugging Face
        const response = await axios.post(
            "https://api-inference.huggingface.co/models/google/vit-base-patch16-224",
            { inputs: imageUrl },
            { headers: { Authorization: `Bearer ${HF_TOKEN}` } }
        );
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ message: "Image analysis failed" });
    }
});

module.exports = router;
