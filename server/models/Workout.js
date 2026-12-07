const mongoose = require('mongoose');

const workoutSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    date: {
        type: Date,
        default: Date.now
    },
    activity: [{
        type: { type: String, required: true }, // e.g., 'Running', 'Lifting'
        duration: Number, // in minutes
        caloriesBurned: Number,
        intensity: { type: String, enum: ['Low', 'Moderate', 'High'], default: 'Moderate' },
        time: { type: Date, default: Date.now }
    }],
    dailyGoal: {
        type: Number, // calories burned goal
        default: 500
    }
}, { timestamps: true });

workoutSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('Workout', workoutSchema);
