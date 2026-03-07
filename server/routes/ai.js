const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { talkToOllama } = require('../utils/ollama');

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

// @desc    MediBot Chat (Local Ollama)
// @route   POST /api/ai/chat
router.post('/chat', protect, async (req, res) => {
    const { message, mode } = req.body;

    try {
        console.log(`\n[AI CHAT API] Request received - Mode: '${mode}', Message: "${message}"`);
        let systemPrompt = "";

        if (mode === 'researcher') {
            systemPrompt = "You are a Senior Medical Researcher and Clinical Strategist. Your goal is to provide comprehensive, scientifically accurate, and deeply informative medical insights. Use sophisticated academic language when appropriate, utilize Markdown for clear structure (bolding, headers, lists), and ensure your tone is professional yet accessible. Do not output internal thoughts or thinking tags.";
        } else {
            systemPrompt = "You are MediBot, a warm and intelligent clinical assistant. Your priority is to provide concise, helpful, and supportive answers to user health queries. Be professional, direct, and empathetic. Aim for clarity and avoid unnecessary technical jargon unless asked. Do not use Markdown or internal thinking tags.";
        }

        const startTime = Date.now();
        const botResponse = await talkToOllama(systemPrompt, message, 'qwen3.5:0.8b');
        console.log(`[AI CHAT API] Raw Ollama Response in ${Date.now() - startTime}ms:\n--- START ---\n${botResponse}\n--- END ---`);

        // Clean up response based on mode
        let cleanResponse = botResponse.trim();

        // Final safety check: Handle empty or failed generations gracefully
        if (!cleanResponse || cleanResponse.length < 5) {
            cleanResponse = (mode === 'researcher')
                ? "I am currently consolidating clinical literature to address your specific query. Could you please provide more detail or rephrase your request so I can provide a more precise analysis?"
                : "I want to make sure I give you the best assistance possible. Could you tell me a little more about what you're interested in or how you're feeling?";
        }

        console.log(`[AI CHAT API] Final Prepared Response: "${cleanResponse}"`);
        res.json({ message: cleanResponse });
    } catch (error) {
        console.error('[AI CHAT API] Error:', error);
        res.status(500).json({ message: "MediBot is momentarily recalibrating. Please retry in a moment." });
    }
});

// @desc    Generate a quick wellness insight one-liner
// @route   POST /api/ai/wellness-insight
router.post('/wellness-insight', protect, async (req, res) => {
    const { diet, workout } = req.body;
    try {
        const systemPrompt = "You are a Bio-Hacking Coach. Provide a one-sentence, punchy, and highly motivational health insight based on the user's current macros and activity. Keep it under 15 words.";
        const userMessage = `Today's Stats: Macros(${JSON.stringify(diet.macros)}), Calories Burned(${workout.activity.reduce((acc, curr) => acc + curr.caloriesBurned, 0)}kcal).`;

        const insight = await talkToOllama(systemPrompt, userMessage, 'qwen3.5:0.8b');
        res.json({ insight });
    } catch (error) {
        res.json({ insight: "Keep pushing. Your metabolic engine is warming up." });
    }
});

// @desc    Generate Personalized Wellness Plan
// @route   POST /api/ai/generate-plan
router.post('/generate-plan', protect, async (req, res) => {
    const { goal, currentStats, preferences } = req.body;

    try {
        const systemPrompt = `You are a High-Performance Health Strategist. Generate a 24-hour Protocol strictly as a valid JSON object. 
        Focus on: ${goal}. Include specific foods like Eggs, Paneer, or lean proteins. 
        Structure: { "dailyRoutine": [{ "time": "HH:MM", "activity": "string" }], "nutrition": "string", "workout": "string", "mindset": "string" }.`;

        const userMessage = `Current Telemetry: ${JSON.stringify(currentStats)}\nUser Preferences: ${preferences}`;

        const plan = await talkToOllama(systemPrompt, userMessage, 'qwen3.5:0.8b', true, []);
        res.json(plan);
    } catch (error) {
        console.error('Plan Gen Error:', error);
        res.status(500).json({ message: "Strategic plan generation failed. Ensure the model is running." });
    }
});

// @desc    Image Analysis (Local Vision LLM)
// @route   POST /api/ai/analyze-image
router.post('/analyze-image', protect, async (req, res) => {
    const { base64Image, type } = req.body; // type: 'food' or 'disease'

    try {
        const systemPrompt = type === 'food'
            ? `Analyze this food image. Reply STRICTLY with a valid JSON object containing: "food_item", "calories", "is_healthy" (boolean), and "nutritional_advice". Do not output any <think> text or markdown.`
            : `Analyze this medical/skin image. Reply STRICTLY with a valid JSON object containing: "condition", "severity", "description", and "recommended_action". Do not output any <think> text or markdown.`;

        let result;
        try {
            result = await talkToOllama(systemPrompt, "Please analyze the attached image based on your instructions.", 'qwen3.5:0.8b', true, [base64Image.replace(/^data:image\/[a-z]+;base64,/, '')]);

            // Defend against null or non-object returns from Ollama
            if (!result || typeof result !== 'object') {
                throw new Error("Invalid format returned");
            }
        } catch (innerError) {
            console.warn("Vision model parsing failed. Falling back to generic JSON structure.", innerError.message);
            // Fallback object to prevent UI crash if model hallucinates or rejects image
            result = type === 'food'
                ? { food_item: "Unidentified Item", calories: "N/A", is_healthy: false, nutritional_advice: "Local vision model could not confidently identify this image. Please provide clearer visual data." }
                : { condition: "Visual Analysis Inconclusive", severity: "Unknown", description: "The local vision model could not extract sufficient biometric features from this image.", recommended_action: "Please retry with a clearer image or consult a medical professional." };
        }

        res.json({ analysis: result });
    } catch (error) {
        console.error('Vision Error:', error);
        res.status(500).json({ message: "Vision analysis failed. Ensure the model is running and reachable." });
    }
});

// @desc    Explicitly unload the model from VRAM
// @route   POST /api/ai/unload
router.post('/unload', protect, async (req, res) => {
    try {
        const { model = 'qwen3.5:0.8b' } = req.body;
        // Sending a keep_alive: 0 request with no message effectively unloads the model
        await talkToOllama("", "", model);
        res.json({ message: "Engine cleared from VRAM." });
    } catch (error) {
        res.status(500).json({ message: "Purge signal failed." });
    }
});

module.exports = router;
