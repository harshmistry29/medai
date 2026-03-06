const express = require('express');
const router = express.Router();
const Diet = require('../models/Diet');
const Workout = require('../models/Workout');
const { protect } = require('../middleware/auth');

// @desc    Get daily wellness data
// @route   GET /api/wellness/today
router.get('/today', protect, async (req, res) => {
    try {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const diet = await Diet.findOne({ userId: req.user._id, date: { $gte: startOfDay } });
        const workout = await Workout.findOne({ userId: req.user._id, date: { $gte: startOfDay } });

        res.json({ diet, workout });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Log a meal
// @route   POST /api/wellness/diet
router.post('/diet', protect, async (req, res) => {
    try {
        const { name, calories, protein, carbs, fats } = req.body;
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        let diet = await Diet.findOne({ userId: req.user._id, date: { $gte: startOfDay } });

        if (!diet) {
            diet = new Diet({ userId: req.user._id, meals: [], macros: { protein: 0, carbs: 0, fats: 0 } });
        }

        diet.meals.push({ name, calories, protein, carbs, fats });
        diet.macros.protein += (protein || 0);
        diet.macros.carbs += (carbs || 0);
        diet.macros.fats += (fats || 0);

        await diet.save();
        res.json(diet);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Log a workout
// @route   POST /api/wellness/workout
router.post('/workout', protect, async (req, res) => {
    try {
        const { type, duration, caloriesBurned, intensity } = req.body;
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        let workout = await Workout.findOne({ userId: req.user._id, date: { $gte: startOfDay } });

        if (!workout) {
            workout = new Workout({ userId: req.user._id, activity: [] });
        }

        workout.activity.push({ type, duration, caloriesBurned, intensity });
        await workout.save();
        res.json(workout);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Delete a meal
// @route   DELETE /api/wellness/diet/:mealId
router.delete('/diet/:mealId', protect, async (req, res) => {
    try {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        let diet = await Diet.findOne({ userId: req.user._id, date: { $gte: startOfDay } });

        if (!diet) return res.status(404).json({ message: "No diet record found for today." });

        const meal = diet.meals.id(req.params.mealId);
        if (meal) {
            diet.macros.protein -= (meal.protein || 0);
            diet.macros.carbs -= (meal.carbs || 0);
            diet.macros.fats -= (meal.fats || 0);
            diet.meals.pull(req.params.mealId);
            await diet.save();
        }
        res.json(diet);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Delete a workout
// @route   DELETE /api/wellness/workout/:workoutId
router.delete('/workout/:workoutId', protect, async (req, res) => {
    try {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        let workout = await Workout.findOne({ userId: req.user._id, date: { $gte: startOfDay } });

        if (!workout) return res.status(404).json({ message: "No workout record found for today." });

        workout.activity.pull(req.params.workoutId);
        await workout.save();
        res.json(workout);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
