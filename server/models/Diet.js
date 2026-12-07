const mongoose = require('mongoose');

const dietSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    date: {
        type: Date,
        default: Date.now
    },
    caloriesGoal: {
        type: Number,
        default: 2000
    },
    macros: {
        protein: { type: Number, default: 0 },
        carbs: { type: Number, default: 0 },
        fats: { type: Number, default: 0 }
    },
    meals: [{
        name: String,
        calories: Number,
        protein: Number,
        carbs: Number,
        fats: Number,
        time: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

dietSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('Diet', dietSchema);
