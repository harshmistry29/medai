const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { talkToAI } = require('../utils/gemini');
const { getPrediction } = require('../utils/aiPredictor');
const { TTLCache } = require('../utils/cache');

const insightCache = new TTLCache({ maxSize: 300, defaultTtlMs: 5 * 60 * 1000 });
const planCache = new TTLCache({ maxSize: 150, defaultTtlMs: 2 * 60 * 1000 });
const chatInFlight = new TTLCache({ maxSize: 100, defaultTtlMs: 1000 });

const normalizeAiMode = (mode) => (['local', 'ollama', 'offline'].includes(String(mode || 'api').toLowerCase()) ? 'local' : 'api');

const hashKey = (value) => crypto.createHash('sha1').update(String(value)).digest('hex');

const getClientErrorMessage = (error) => {
    const message = String(error?.message || 'AI provider failed');
    if (message.includes('429') || message.toLowerCase().includes('quota')) {
        return 'Gemini rejected this request with a quota or rate-limit response. Try again shortly or switch to Local AI mode.';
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

// @desc    MediBot Chat (Google Gemini API or Local AI)
// @route   POST /api/ai/chat
router.post('/chat', protect, async (req, res) => {
    const { message, mode, aiMode = 'api' } = req.body;
    const trimmedMessage = typeof message === 'string' ? message.trim() : '';

    if (!trimmedMessage) {
        return res.status(400).json({ message: 'Message cannot be empty.' });
    }

    try {
        const selectedAiMode = normalizeAiMode(aiMode);
        const taskType = mode === 'researcher' ? 'researcher' : 'fast';
        const systemPrompt = mode === 'researcher'
            ? "You are a medical researcher. Give a direct, detailed clinical explanation in Markdown."
            : "You are MediBot, a helpful medical assistant. Give a short, clear, and professional answer.";

        const dedupeKey = `${req.user._id}:${selectedAiMode}:${mode || 'medibot'}:${hashKey(trimmedMessage)}`;
        const startTime = Date.now();

        const aiResult = await chatInFlight.dedupeInFlight(dedupeKey, () =>
            talkToAI(selectedAiMode, systemPrompt, trimmedMessage, false, [], null, { taskType })
        );

        console.log(`[AI CHAT API] (${selectedAiMode}/${aiResult.model}) processed in ${Date.now() - startTime}ms`);

        let cleanResponse = String(aiResult.content || '').trim();
        if (!cleanResponse || cleanResponse.length < 3) {
            cleanResponse = "I'm experiencing a brief sync issue with my clinical database. Could you please rephrase your health question or try again in a few seconds?";
        }

        res.json({ message: cleanResponse, provider: aiResult.provider, model: aiResult.model, aiMode: selectedAiMode });
    } catch (error) {
        console.error('[AI CHAT API] Error:', error.message);
        res.status(502).json({ message: getClientErrorMessage(error) });
    }
});

// @desc    Generate a quick wellness insight one-liner (cached per telemetry fingerprint)
// @route   POST /api/ai/wellness-insight
router.post('/wellness-insight', protect, async (req, res) => {
    const { diet, workout, aiMode = 'api' } = req.body;
    try {
        const selectedAiMode = normalizeAiMode(aiMode);
        const macros = diet?.macros || {};
        const activity = Array.isArray(workout?.activity) ? workout.activity : [];
        const totalCaloriesBurned = activity.reduce((acc, curr) => acc + Number(curr.caloriesBurned || 0), 0);
        const mealCount = Array.isArray(diet?.meals) ? diet.meals.length : 0;

        const telemetrySummary = {
            protein: Math.round(Number(macros.protein || 0)),
            carbs: Math.round(Number(macros.carbs || 0)),
            fats: Math.round(Number(macros.fats || 0)),
            meals: mealCount,
            workouts: activity.length,
            burned: Math.round(totalCaloriesBurned)
        };

        const dayKey = new Date().toISOString().slice(0, 10);
        const cacheKey = `${req.user._id}:${dayKey}:${selectedAiMode}:${JSON.stringify(telemetrySummary)}`;

        const { value: aiResult, cached } = await insightCache.getOrCompute(cacheKey, () => {
            const systemPrompt = "You are a Bio-Hacking Coach. Provide a one-sentence, punchy, and highly motivational health insight based on the user's current macros and activity. Keep it under 15 words.";
            const userMessage = `Today's Stats: Macros(${JSON.stringify({ protein: telemetrySummary.protein, carbs: telemetrySummary.carbs, fats: telemetrySummary.fats })}), Calories Burned(${telemetrySummary.burned}kcal).`;
            return talkToAI(selectedAiMode, systemPrompt, userMessage, false, [], null, { taskType: 'fast', maxTokens: 96 });
        });

        res.json({
            insight: aiResult.content,
            provider: aiResult.provider,
            model: aiResult.model,
            aiMode: selectedAiMode,
            cached
        });
    } catch (error) {
        res.json({ insight: 'Keep pushing. Your metabolic engine is warming up.' });
    }
});

// @desc    Generate Personalized Wellness Plan
// @route   POST /api/ai/generate-plan
router.post('/generate-plan', protect, async (req, res) => {
    const { goal, currentStats, preferences, aiMode = 'api' } = req.body;

    try {
        const selectedAiMode = normalizeAiMode(aiMode);
        const compactStats = {
            macros: currentStats?.diet?.macros || {},
            caloriesGoal: currentStats?.diet?.caloriesGoal || 2000,
            workoutsCount: Array.isArray(currentStats?.workout?.activity) ? currentStats.workout.activity.length : 0
        };

        const cacheKey = `${req.user._id}:${selectedAiMode}:${hashKey(`${goal}|${preferences}|${JSON.stringify(compactStats)}`)}`;
        const { value: planResponse, cached } = await planCache.getOrCompute(cacheKey, async () => {
            const systemPrompt = `Create a practical 24-hour wellness protocol as strict JSON.
Required shape: { "dailyRoutine": [{ "time": "HH:MM", "activity": "string" }], "nutrition": "string", "workout": "string", "mindset": "string" }.
Use 4 to 6 routine items. Focus on: ${goal}. Include eggs, paneer, or lean protein when useful.`;

            const userMessage = `Current Telemetry: ${JSON.stringify(compactStats)}\nUser Preferences: ${preferences}`;
            const aiResult = await talkToAI(selectedAiMode, systemPrompt, userMessage, true, [], null, { taskType: 'standard' });

            return {
                ...normalizeWellnessPlan(aiResult.content),
                provider: aiResult.provider,
                model: aiResult.model,
                aiMode: selectedAiMode
            };
        });

        res.json({ ...planResponse, cached });
    } catch (error) {
        console.error('Plan Gen Error:', error.message);
        res.status(500).json({ message: 'Strategic plan generation failed. Ensure the AI engine is reachable.' });
    }
});

// @desc    Image Analysis (Google Gemini Vision or Local AI)
// @route   POST /api/ai/analyze-image
router.post('/analyze-image', protect, async (req, res) => {
    const { base64Image, type, aiMode = 'api' } = req.body;

    if (!base64Image || typeof base64Image !== 'string') {
        return res.status(400).json({ message: 'A valid image payload is required.' });
    }

    try {
        const selectedAiMode = normalizeAiMode(aiMode);
        console.log(`[VISION API] Request received - aiMode: '${selectedAiMode}', type: '${type}'`);

        const systemPrompt = type === 'food'
            ? `Analyze this food image. Reply STRICTLY with a valid JSON object containing: "food_item", "ingredients" (list of likely ingredients), "is_healthy" (boolean based on ingredients), "calories" (estimate), and "nutritional_advice". Do not output any thinking text or markdown.`
            : `Analyze this medical/skin image. Reply STRICTLY with a valid JSON object containing: "condition" (name of specific disease/condition), "severity", "description", and "recommended_action". Do not output any thinking text or markdown.`;

        const mimeMatch = base64Image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
        const mimeType = mimeMatch?.[1] || 'image/jpeg';
        const base64Data = base64Image.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');

        const aiResult = await talkToAI(
            selectedAiMode,
            systemPrompt,
            'Please analyze the attached image based on your instructions.',
            true,
            [{ data: base64Data, mimeType }],
            null,
            { taskType: 'vision' }
        );
        const result = aiResult.content;

        if (!result || typeof result !== 'object') {
            throw new Error('Vision model returned an invalid response format');
        }

        res.json({ analysis: result, provider: aiResult.provider, model: aiResult.model, aiMode: selectedAiMode });
    } catch (error) {
        console.error('Vision Error:', error.message);
        res.status(502).json({ message: getClientErrorMessage(error) });
    }
});

module.exports = router;
