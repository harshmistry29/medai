const express = require('express');
const router = express.Router();
const Diet = require('../models/Diet');
const Workout = require('../models/Workout');
const { protect } = require('../middleware/auth');

const getStartOfDay = () => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return start;
};

// @desc    Get daily wellness data
// @route   GET /api/wellness/today
router.get('/today', protect, async (req, res) => {
    try {
        const startOfDay = getStartOfDay();
        const [diet, workout] = await Promise.all([
            Diet.findOne({ userId: req.user._id, date: { $gte: startOfDay } }).sort({ date: -1 }).lean(),
            Workout.findOne({ userId: req.user._id, date: { $gte: startOfDay } }).sort({ date: -1 }).lean()
        ]);

        res.json({ diet, workout });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Log a meal (single atomic DB round-trip)
// @route   POST /api/wellness/diet
router.post('/diet', protect, async (req, res) => {
    try {
        const name = String(req.body.name || '').trim();
        const calories = Number(req.body.calories) || 0;
        const protein = Number(req.body.protein) || 0;
        const carbs = Number(req.body.carbs) || 0;
        const fats = Number(req.body.fats) || 0;

        if (!name) {
            return res.status(400).json({ message: 'Meal name is required.' });
        }

        const startOfDay = getStartOfDay();
        const diet = await Diet.findOneAndUpdate(
            { userId: req.user._id, date: { $gte: startOfDay } },
            {
                $setOnInsert: { userId: req.user._id, date: new Date(), caloriesGoal: 2000 },
                $push: { meals: { name, calories, protein, carbs, fats, time: new Date() } },
                $inc: {
                    'macros.protein': protein,
                    'macros.carbs': carbs,
                    'macros.fats': fats
                }
            },
            { upsert: true, new: true, sort: { date: -1 } }
        ).lean();

        res.json(diet);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Log a workout (single atomic DB round-trip)
// @route   POST /api/wellness/workout
router.post('/workout', protect, async (req, res) => {
    try {
        const type = String(req.body.type || '').trim();
        const duration = Number(req.body.duration) || 0;
        const caloriesBurned = Number(req.body.caloriesBurned) || 0;
        const intensity = ['Low', 'Moderate', 'High'].includes(req.body.intensity)
            ? req.body.intensity
            : 'Moderate';

        if (!type) {
            return res.status(400).json({ message: 'Workout type is required.' });
        }

        const startOfDay = getStartOfDay();
        const workout = await Workout.findOneAndUpdate(
            { userId: req.user._id, date: { $gte: startOfDay } },
            {
                $setOnInsert: { userId: req.user._id, date: new Date(), dailyGoal: 500 },
                $push: { activity: { type, duration, caloriesBurned, intensity, time: new Date() } }
            },
            { upsert: true, new: true, sort: { date: -1 } }
        ).lean();

        res.json(workout);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Delete a meal
// @route   DELETE /api/wellness/diet/:mealId
router.delete('/diet/:mealId', protect, async (req, res) => {
    try {
        const startOfDay = getStartOfDay();
        const diet = await Diet.findOne({ userId: req.user._id, date: { $gte: startOfDay } }).sort({ date: -1 });

        if (!diet) {
            return res.status(404).json({ message: 'No diet record found for today.' });
        }

        const meal = diet.meals.id(req.params.mealId);
        if (meal) {
            diet.macros.protein = Math.max(0, (diet.macros.protein || 0) - (meal.protein || 0));
            diet.macros.carbs = Math.max(0, (diet.macros.carbs || 0) - (meal.carbs || 0));
            diet.macros.fats = Math.max(0, (diet.macros.fats || 0) - (meal.fats || 0));
            diet.meals.pull(req.params.mealId);
            await diet.save();
        }
        res.json(diet.toObject());
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Delete a workout (single atomic DB round-trip)
// @route   DELETE /api/wellness/workout/:workoutId
router.delete('/workout/:workoutId', protect, async (req, res) => {
    try {
        const startOfDay = getStartOfDay();
        const workout = await Workout.findOneAndUpdate(
            { userId: req.user._id, date: { $gte: startOfDay } },
            { $pull: { activity: { _id: req.params.workoutId } } },
            { new: true, sort: { date: -1 } }
        ).lean();

        if (!workout) {
            return res.status(404).json({ message: 'No workout record found for today.' });
        }

        res.json(workout);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
