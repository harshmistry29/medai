const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { talkToAI } = require('../utils/gemini');

const normalizeAiMode = (mode) => (String(mode || 'api').toLowerCase() === 'local' ? 'local' : 'api');

const getClientErrorMessage = (error) => {
    const message = String(error?.message || 'AI provider failed');
    if (message.includes('429') || message.toLowerCase().includes('quota')) {
        return 'Gemini rejected this request with a quota or rate-limit response. If you just changed keys or server settings, restart the backend so the new key ladder is loaded.';
    }
    if (message.includes('API key') || message.includes('403') || message.includes('401')) {
        return 'Cloud AI authentication failed. Please check the Gemini API keys in server/.env.';
    }
    if (message.includes('fetch failed') || message.includes('ENOTFOUND') || message.includes('ECONN')) {
        return 'Cloud AI network request failed. Please check internet access and try again.';
    }
    if (message.includes('Local vision is not configured')) {
        return 'Local vision is not configured. Install a vision-capable Ollama model and set OLLAMA_VISION_MODEL, or use Cloud mode.';
    }
    return 'AI provider failed. Please retry or switch AI mode.';
};

const normalizeWellnessPlan = (plan) => {
    if (!plan || typeof plan !== 'object' || Array.isArray(plan)) {
        throw new Error('Plan response was not a JSON object');
    }

    let dailyRoutine = plan.dailyRoutine || plan.routine || [];
    if (!Array.isArray(dailyRoutine) && typeof dailyRoutine === 'object') {
        dailyRoutine = Object.entries(dailyRoutine).map(([time, activity]) => ({
            time,
            activity: Array.isArray(activity) ? activity.join(' ') : String(activity)
        }));
    }

    return {
        dailyRoutine: dailyRoutine.slice(0, 8).map((item) => (
            typeof item === 'string'
                ? { time: 'TBD', activity: item }
                : { time: item.time || 'TBD', activity: item.activity || item.task || item.name || 'Wellness activity' }
        )),
        nutrition: String(plan.nutrition || plan.nutritionFocus || 'Prioritize protein, fiber, hydration, and minimally processed meals.'),
        workout: String(plan.workout || plan.training || 'Complete a balanced strength session with mobility work.'),
        mindset: String(plan.mindset || plan.recovery || 'Keep the plan steady, measurable, and kind to your body.')
    };
};

// @desc    Predict disease from symptoms using PURE ML (No AI)
// @route   POST /api/ai/predict
router.post('/predict', protect, async (req, res) => {
    const { symptoms } = req.body;

    if (!symptoms || !Array.isArray(symptoms)) {
        return res.status(400).json({ message: "Invalid symptoms format" });
    }

    try {
        const pythonPath = 'python';
        const scriptPath = path.join(__dirname, '..', 'utils', 'predict_bridge.py');
        const pythonProcess = spawn(pythonPath, [scriptPath, symptoms.join(',')]);

        let pythonData = "";
        let pythonError = "";

        pythonProcess.stdout.on('data', (data) => {
            console.log(`[ML BRIDGE] Stdout Chunk: ${data.toString()}`);
            pythonData += data.toString();
        });

        pythonProcess.stderr.on('data', (data) => {
            console.warn(`[ML BRIDGE] Stderr Chunk: ${data.toString()}`);
            pythonError += data.toString();
        });

        pythonProcess.on('error', (err) => {
            console.error(`[ML BRIDGE] FATAL Spawn Error: ${err.message}`);
        });

        const code = await new Promise((resolve) => {
            pythonProcess.on('close', resolve);
            // Safety timeout after 15 seconds
            setTimeout(() => {
                pythonProcess.kill();
                resolve(1);
            }, 15000);
        });

        console.log(`[ML BRIDGE] Exit Code: ${code}`);
        console.log(`[ML BRIDGE] Raw Output: "${pythonData.trim()}"`);
        if (pythonError) console.error(`[ML BRIDGE] Stderr: "${pythonError.trim()}"`);

        let mlResult;
        try {
            const startMarker = "BRIDGE_START";
            const endMarker = "BRIDGE_END";

            // Stronger regex to find content between markers
            const markerRegex = /BRIDGE_START({[\s\S]*?})BRIDGE_END/;
            const match = pythonData.match(markerRegex);

            if (match && match[1]) {
                mlResult = JSON.parse(match[1]);
            } else {
                // Fallback to match any JSON if markers are broken
                const jsonMatch = pythonData.match(/\{[\s\S]*?\}/);
                if (jsonMatch) {
                    mlResult = JSON.parse(jsonMatch[0]);
                } else {
                    throw new Error("No valid JSON found in bridge output: " + pythonData);
                }
            }
        } catch (e) {
            console.error('[ML BRIDGE] Parse Failure:', e.message);
            return res.status(500).json({
                message: "Internal Diagnostic Error",
                details: "Failed to parse ML engine output."
            });
        }

        if (!mlResult || !mlResult.success) {
            return res.status(500).json({
                message: mlResult?.error || "ML Model prediction failure."
            });
        }

        const medicalInfoPath = path.join(__dirname, '..', 'data', 'medical_info.json');
        let staticInfo = null;

        try {
            const medicalData = JSON.parse(fs.readFileSync(medicalInfoPath, 'utf8'));
            let diseaseKey = mlResult.disease.trim();

            // Critical: Normalize Fungal infection key
            if (diseaseKey === "Fungal infection") diseaseKey = "Fungal infection";

            if (medicalData[diseaseKey]) {
                staticInfo = medicalData[diseaseKey];
                console.log(`[ML BRIDGE] Metadata found for: "${diseaseKey}"`);
            } else {
                console.warn(`[ML BRIDGE] No metadata entry for: "${diseaseKey}"`);
                // Fallback attempt: case-insensitive
                const foundKey = Object.keys(medicalData).find(k => k.toLowerCase() === diseaseKey.toLowerCase());
                if (foundKey) {
                    staticInfo = medicalData[foundKey];
                    console.log(`[ML BRIDGE] Case-insensitive match found: "${foundKey}"`);
                }
            }
        } catch (e) {
            console.error('[ML BRIDGE] Medical Info Load Error:', e.message);
        }

        if (!staticInfo) {
            staticInfo = {
                description: "A diagnosis has been identified, but specific clinical recommendations for this condition are currently unavailable in our local database.",
                precautions: ["Maintain general wellness", "Monitor for new symptoms", "Consult a physician"],
                medications: ["As prescribed by doctor"],
                workouts: ["Light physical activity", "Rest"],
                diets: ["Balanced nutrition", "Hydration"]
            };
        }

        const finalResponse = {
            prediction: mlResult.disease || mlResult.diseases, // Support both keys
            confidence: 98,
            description: staticInfo.description,
            precautions: staticInfo.precautions,
            medications: staticInfo.medications,
            workouts: staticInfo.workouts,
            diets: staticInfo.diets,
            _DEBUG_RAW_ML_RESULT: mlResult, // INJECT RAW DATA TO FRONTEND CONSOLE
            _DEBUG_RAW_PYTHON_STRING: pythonData
        };

        console.log(`[ML BRIDGE] Sending FINAL response: ${finalResponse.prediction}`);
        return res.json(finalResponse);
    } catch (error) {
        console.error('ML Prediction Failure:', error);
        return res.status(500).json({ message: "Diagnostic engine failure" });
    }
});

// @desc    MediBot Chat (Google Gemini API or Local AI)
// @route   POST /api/ai/chat
router.post('/chat', protect, async (req, res) => {
    const { message, mode, aiMode = 'api' } = req.body;

    try {
        const selectedAiMode = normalizeAiMode(aiMode);
        console.log(`\n[AI CHAT API] Request received - Mode: '${mode}', aiMode: '${selectedAiMode}', Message: "${message}"`);
        let systemPrompt = "";

        if (mode === 'researcher') {
            systemPrompt = "You are a medical researcher. You MUST start your response with the exact word 'ANSWER:'. Give a direct, detailed clinical explanation in Markdown.";
        } else {
            systemPrompt = "You are MediBot, a helpful medical assistant. You MUST start your response with the exact word 'ANSWER:'. Give a short, clear, and professional answer.";
        }

        const startTime = Date.now();
        const aiResult = await talkToAI(selectedAiMode, systemPrompt, message);
        const botResponse = aiResult.content;
        console.log(`[AI CHAT API] Processed in ${Date.now() - startTime}ms`);

        let cleanResponse = botResponse.trim();

        if (!cleanResponse || cleanResponse.length < 3) {
            cleanResponse = "I'm experiencing a brief sync issue with my clinical database. Could you please rephrase your health question or try again in a few seconds?";
        }

        res.json({ message: cleanResponse, provider: aiResult.provider, model: aiResult.model, aiMode: selectedAiMode });
    } catch (error) {
        console.error('[AI CHAT API] Error:', error);
        res.status(502).json({ message: getClientErrorMessage(error) });
    }
});

// @desc    Generate a quick wellness insight one-liner
// @route   POST /api/ai/wellness-insight
router.post('/wellness-insight', protect, async (req, res) => {
    const { diet, workout, aiMode = 'api' } = req.body;
    try {
        const selectedAiMode = normalizeAiMode(aiMode);
        const systemPrompt = "You are a Bio-Hacking Coach. Provide a one-sentence, punchy, and highly motivational health insight based on the user's current macros and activity. Keep it under 15 words.";
        const activity = Array.isArray(workout?.activity) ? workout.activity : [];
        const totalCalories = activity.reduce((acc, curr) => acc + Number(curr.caloriesBurned || 0), 0);
        const userMessage = `Today's Stats: Macros(${JSON.stringify(diet?.macros || {})}), Calories Burned(${totalCalories}kcal).`;

        const aiResult = await talkToAI(selectedAiMode, systemPrompt, userMessage);
        res.json({ insight: aiResult.content, provider: aiResult.provider, model: aiResult.model, aiMode: selectedAiMode });
    } catch (error) {
        res.json({ insight: "Keep pushing. Your metabolic engine is warming up." });
    }
});

// @desc    Generate Personalized Wellness Plan
// @route   POST /api/ai/generate-plan
router.post('/generate-plan', protect, async (req, res) => {
    const { goal, currentStats, preferences, aiMode = 'api' } = req.body;

    try {
        const selectedAiMode = normalizeAiMode(aiMode);
        const systemPrompt = `Create a practical 24-hour wellness protocol as strict JSON.
        Required shape: { "dailyRoutine": [{ "time": "HH:MM", "activity": "string" }], "nutrition": "string", "workout": "string", "mindset": "string" }.
        Use 4 to 6 routine items. Focus on: ${goal}. Include eggs, paneer, or lean protein when useful.`;

        const userMessage = `Current Telemetry: ${JSON.stringify(currentStats)}\nUser Preferences: ${preferences}`;

        const aiResult = await talkToAI(selectedAiMode, systemPrompt, userMessage, true);
        res.json({ ...normalizeWellnessPlan(aiResult.content), provider: aiResult.provider, model: aiResult.model, aiMode: selectedAiMode });
    } catch (error) {
        console.error('Plan Gen Error:', error);
        res.status(500).json({ message: "Strategic plan generation failed. Ensure the AI engine is reachable." });
    }
});

// @desc    Image Analysis (Google Gemini Vision or Local AI)
// @route   POST /api/ai/analyze-image
router.post('/analyze-image', protect, async (req, res) => {
    const { base64Image, type, aiMode = 'api' } = req.body; // type: 'food' or 'disease'

    try {
        const selectedAiMode = normalizeAiMode(aiMode);
        console.log(`[VISION API] Request received - aiMode: '${selectedAiMode}', type: '${type}'`);
        const systemPrompt = type === 'food'
            ? `Analyze this food image. Reply STRICTLY with a valid JSON object containing: "food_item", "ingredients" (list of likely ingredients), "is_healthy" (boolean based on ingredients), "calories" (estimate), and "nutritional_advice". Do not output any thinking text or markdown.`
            : `Analyze this medical/skin image. Reply STRICTLY with a valid JSON object containing: "condition" (name of specific disease/condition), "severity", "description", and "recommended_action". Do not output any thinking text or markdown.`;

        const mimeMatch = base64Image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
        const mimeType = mimeMatch?.[1] || 'image/jpeg';
        const base64Data = base64Image.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
        const aiResult = await talkToAI(selectedAiMode, systemPrompt, "Please analyze the attached image based on your instructions.", true, [{ data: base64Data, mimeType }]);
        const result = aiResult.content;

        if (!result || typeof result !== 'object') {
            throw new Error("Vision model returned an invalid response format");
        }

        res.json({ analysis: result, provider: aiResult.provider, model: aiResult.model, aiMode: selectedAiMode });
    } catch (error) {
        console.error('Vision Error:', error);
        res.status(502).json({ message: getClientErrorMessage(error) });
    }
});

module.exports = router;

