const express = require('express');
const router = express.Router();
const Diet = require('../models/Diet');
const Workout = require('../models/Workout');
const Habit = require('../models/Habit');
const { protect, restrictTo } = require('../middleware/auth');
const { doctorHasPatientAccess } = require('../utils/access');
const {
    isValidObjectId,
    isValidDateKey,
    getUtcDateKey,
    parseDateDayRange,
    toFiniteNumberInRange,
    sanitizeString
} = require('../utils/validators');

const ALLOWED_HABIT_CATEGORIES = new Set(['Medical', 'Diet', 'Exercise', 'Other']);

const resolveDayRange = (rawDate) => {
    if (rawDate && isValidDateKey(rawDate)) {
        return parseDateDayRange(rawDate);
    }
    return parseDateDayRange(getUtcDateKey());
};

// @desc    Get daily wellness data (timezone-safe via ?date=YYYY-MM-DD)
// @route   GET /api/wellness/today
router.get('/today', protect, async (req, res, next) => {
    try {
        const range = resolveDayRange(req.query.date);
        const [diet, workout] = await Promise.all([
            Diet.findOne({ userId: req.user._id, date: { $gte: range.start, $lt: range.end } }).sort({ date: -1 }).lean(),
            Workout.findOne({ userId: req.user._id, date: { $gte: range.start, $lt: range.end } }).sort({ date: -1 }).lean()
        ]);

        return res.json({ dateKey: range.isoDate, diet, workout });
    } catch (error) {
        return next(error);
    }
});

// @desc    Get 7-day or 30-day calorie intake vs burned trend
// @route   GET /api/wellness/history?days=7
router.get('/history', protect, async (req, res, next) => {
    try {
        const days = Math.min(Math.max(Number(req.query.days) || 7, 1), 90);
        const endRange = resolveDayRange(req.query.endDate);
        const startDate = new Date(endRange.start.getTime() - (days - 1) * 24 * 60 * 60 * 1000);

        const [diets, workouts] = await Promise.all([
            Diet.find({ userId: req.user._id, date: { $gte: startDate, $lt: endRange.end } }).lean(),
            Workout.find({ userId: req.user._id, date: { $gte: startDate, $lt: endRange.end } }).lean()
        ]);

        const byDate = new Map();
        for (let i = 0; i < days; i += 1) {
            const d = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
            const key = getUtcDateKey(d);
            byDate.set(key, { date: key, caloriesIn: 0, protein: 0, caloriesBurned: 0 });
        }

        for (const diet of diets) {
            const key = getUtcDateKey(diet.date);
            const bucket = byDate.get(key);
            if (!bucket) continue;
            bucket.caloriesIn += (diet.meals || []).reduce((sum, m) => sum + Number(m.calories || 0), 0);
            bucket.protein += Number(diet.macros?.protein || 0);
        }

        for (const workout of workouts) {
            const key = getUtcDateKey(workout.date);
            const bucket = byDate.get(key);
            if (!bucket) continue;
            bucket.caloriesBurned += (workout.activity || []).reduce((sum, a) => sum + Number(a.caloriesBurned || 0), 0);
        }

        return res.json({ days, history: Array.from(byDate.values()) });
    } catch (error) {
        return next(error);
    }
});

// @desc    Update daily calorie & burn goals
// @route   PUT /api/wellness/goals
router.put('/goals', protect, async (req, res, next) => {
    try {
        const calCheck = toFiniteNumberInRange(req.body.caloriesGoal, { min: 500, max: 10000 });
        const burnCheck = toFiniteNumberInRange(req.body.dailyGoal, { min: 50, max: 5000 });
        if (!calCheck.ok || !burnCheck.ok) {
            return res.status(400).json({ message: 'Goals must be realistic positive numbers.' });
        }

        const range = resolveDayRange(req.body.dateKey);
        const updates = [];

        if (calCheck.value !== undefined) {
            updates.push(
                Diet.findOneAndUpdate(
                    { userId: req.user._id, date: { $gte: range.start, $lt: range.end } },
                    {
                        $setOnInsert: { userId: req.user._id, date: range.start },
                        $set: { caloriesGoal: calCheck.value }
                    },
                    { upsert: true, new: true }
                ).lean()
            );
        }
        if (burnCheck.value !== undefined) {
            updates.push(
                Workout.findOneAndUpdate(
                    { userId: req.user._id, date: { $gte: range.start, $lt: range.end } },
                    {
                        $setOnInsert: { userId: req.user._id, date: range.start },
                        $set: { dailyGoal: burnCheck.value }
                    },
                    { upsert: true, new: true }
                ).lean()
            );
        }

        await Promise.all(updates);
        const [diet, workout] = await Promise.all([
            Diet.findOne({ userId: req.user._id, date: { $gte: range.start, $lt: range.end } }).lean(),
            Workout.findOne({ userId: req.user._id, date: { $gte: range.start, $lt: range.end } }).lean()
        ]);

        return res.json({ dateKey: range.isoDate, diet, workout });
    } catch (error) {
        return next(error);
    }
});

// @desc    Log a meal (single atomic DB round-trip)
// @route   POST /api/wellness/diet
router.post('/diet', protect, async (req, res, next) => {
    try {
        const name = sanitizeString(req.body.name, 120);
        if (!name) {
            return res.status(400).json({ message: 'Meal name is required.' });
        }

        const cal = toFiniteNumberInRange(req.body.calories ?? 0, { min: 0, max: 10000, allowUndefined: false });
        const prot = toFiniteNumberInRange(req.body.protein ?? 0, { min: 0, max: 500, allowUndefined: false });
        const carb = toFiniteNumberInRange(req.body.carbs ?? 0, { min: 0, max: 1000, allowUndefined: false });
        const fat = toFiniteNumberInRange(req.body.fats ?? 0, { min: 0, max: 500, allowUndefined: false });

        if (!cal.ok || !prot.ok || !carb.ok || !fat.ok) {
            return res.status(400).json({ message: 'Meal calories and macros must be valid non-negative numbers.' });
        }

        const range = resolveDayRange(req.body.dateKey);
        const diet = await Diet.findOneAndUpdate(
            { userId: req.user._id, date: { $gte: range.start, $lt: range.end } },
            {
                $setOnInsert: { userId: req.user._id, date: range.start, caloriesGoal: 2000 },
                $push: {
                    meals: {
                        name,
                        calories: cal.value,
                        protein: prot.value,
                        carbs: carb.value,
                        fats: fat.value,
                        time: new Date()
                    }
                },
                $inc: {
                    'macros.protein': prot.value,
                    'macros.carbs': carb.value,
                    'macros.fats': fat.value
                }
            },
            { upsert: true, new: true, sort: { date: -1 } }
        ).lean();

        return res.json(diet);
    } catch (error) {
        return next(error);
    }
});

// @desc    Log a workout (single atomic DB round-trip)
// @route   POST /api/wellness/workout
router.post('/workout', protect, async (req, res, next) => {
    try {
        const type = sanitizeString(req.body.type, 100);
        if (!type) {
            return res.status(400).json({ message: 'Workout type is required.' });
        }

        const dur = toFiniteNumberInRange(req.body.duration ?? 0, { min: 0, max: 1440, allowUndefined: false });
        const burn = toFiniteNumberInRange(req.body.caloriesBurned ?? 0, { min: 0, max: 10000, allowUndefined: false });
        if (!dur.ok || !burn.ok) {
            return res.status(400).json({ message: 'Duration and calories burned must be valid non-negative numbers.' });
        }

        const intensity = ['Low', 'Moderate', 'High'].includes(req.body.intensity)
            ? req.body.intensity
            : 'Moderate';

        const range = resolveDayRange(req.body.dateKey);
        const workout = await Workout.findOneAndUpdate(
            { userId: req.user._id, date: { $gte: range.start, $lt: range.end } },
            {
                $setOnInsert: { userId: req.user._id, date: range.start, dailyGoal: 500 },
                $push: {
                    activity: {
                        type,
                        duration: dur.value,
                        caloriesBurned: burn.value,
                        intensity,
                        time: new Date()
                    }
                }
            },
            { upsert: true, new: true, sort: { date: -1 } }
        ).lean();

        return res.json(workout);
    } catch (error) {
        return next(error);
    }
});

// @desc    Delete a meal and recompute macros safely
// @route   DELETE /api/wellness/diet/:mealId
router.delete('/diet/:mealId', protect, async (req, res, next) => {
    if (!isValidObjectId(req.params.mealId)) {
        return res.status(400).json({ message: 'Invalid meal ID' });
    }

    try {
        const range = resolveDayRange(req.query.date);
        const diet = await Diet.findOne({ userId: req.user._id, date: { $gte: range.start, $lt: range.end } }).sort({ date: -1 });

        if (!diet) {
            return res.status(404).json({ message: 'No diet record found for this day.' });
        }

        const meal = diet.meals.id(req.params.mealId);
        if (!meal) {
            return res.status(404).json({ message: 'Meal not found.' });
        }

        diet.meals.pull(req.params.mealId);
        diet.macros = diet.meals.reduce(
            (acc, m) => ({
                protein: acc.protein + Number(m.protein || 0),
                carbs: acc.carbs + Number(m.carbs || 0),
                fats: acc.fats + Number(m.fats || 0)
            }),
            { protein: 0, carbs: 0, fats: 0 }
        );
        await diet.save();
        return res.json(diet.toObject());
    } catch (error) {
        return next(error);
    }
});

// @desc    Delete a workout (single atomic DB round-trip)
// @route   DELETE /api/wellness/workout/:workoutId
router.delete('/workout/:workoutId', protect, async (req, res, next) => {
    if (!isValidObjectId(req.params.workoutId)) {
        return res.status(400).json({ message: 'Invalid workout ID' });
    }

    try {
        const range = resolveDayRange(req.query.date);
        const workout = await Workout.findOneAndUpdate(
            { userId: req.user._id, date: { $gte: range.start, $lt: range.end } },
            { $pull: { activity: { _id: req.params.workoutId } } },
            { new: true, sort: { date: -1 } }
        ).lean();

        if (!workout) {
            return res.status(404).json({ message: 'No workout record found for this day.' });
        }

        return res.json(workout);
    } catch (error) {
        return next(error);
    }
});

// @desc    Get user's cloud-synced habits
// @route   GET /api/wellness/habits
router.get('/habits', protect, async (req, res, next) => {
    try {
        const habits = await Habit.find({ userId: req.user._id })
            .sort({ createdAt: 1 })
            .lean();
        return res.json(habits);
    } catch (error) {
        return next(error);
    }
});

// @desc    Create a cloud-synced habit
// @route   POST /api/wellness/habits
router.post('/habits', protect, async (req, res, next) => {
    try {
        const title = sanitizeString(req.body.title, 120);
        const category = ALLOWED_HABIT_CATEGORIES.has(req.body.category) ? req.body.category : 'Other';
        if (!title) {
            return res.status(400).json({ message: 'Habit title is required.' });
        }

        const habit = await Habit.create({
            userId: req.user._id,
            title,
            category,
            logs: []
        });
        return res.status(201).json(habit);
    } catch (error) {
        return next(error);
    }
});

// @desc    Toggle a habit log date (YYYY-MM-DD)
// @route   POST /api/wellness/habits/:id/toggle
router.post('/habits/:id/toggle', protect, async (req, res, next) => {
    if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid habit ID' });
    }

    const dateKey = isValidDateKey(req.body.date) ? req.body.date : getUtcDateKey();

    try {
        const habit = await Habit.findOne({ _id: req.params.id, userId: req.user._id });
        if (!habit) {
            return res.status(404).json({ message: 'Habit not found.' });
        }

        const exists = habit.logs.includes(dateKey);
        if (exists) {
            habit.logs = habit.logs.filter((d) => d !== dateKey);
        } else {
            habit.logs.push(dateKey);
        }

        await habit.save();
        return res.json(habit.toObject());
    } catch (error) {
        return next(error);
    }
});

// @desc    Delete a cloud-synced habit
// @route   DELETE /api/wellness/habits/:id
router.delete('/habits/:id', protect, async (req, res, next) => {
    if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid habit ID' });
    }

    try {
        const deleted = await Habit.findOneAndDelete({ _id: req.params.id, userId: req.user._id }).lean();
        if (!deleted) {
            return res.status(404).json({ message: 'Habit not found.' });
        }
        return res.json({ ok: true, id: req.params.id });
    } catch (error) {
        return next(error);
    }
});

// @desc    Doctor assigns a recovery habit to a patient with an active/past appointment
// @route   POST /api/wellness/habits/assign/:patientId
router.post('/habits/assign/:patientId', protect, restrictTo('doctor'), async (req, res, next) => {
    const { patientId } = req.params;
    if (!isValidObjectId(patientId)) {
        return res.status(400).json({ message: 'Invalid patient ID' });
    }

    const title = sanitizeString(req.body.title, 120);
    const category = ALLOWED_HABIT_CATEGORIES.has(req.body.category) ? req.body.category : 'Medical';
    if (!title) {
        return res.status(400).json({ message: 'Habit title is required.' });
    }

    try {
        const { allowed, doctor } = await doctorHasPatientAccess(req.user._id, patientId);
        if (!allowed) {
            return res.status(403).json({ message: 'You can only assign habits to patients who have booked with you.' });
        }

        const habit = await Habit.create({
            userId: patientId,
            title,
            category,
            logs: [],
            assignedByDoctorId: doctor._id
        });
        return res.status(201).json(habit);
    } catch (error) {
        return next(error);
    }
});

module.exports = router;
