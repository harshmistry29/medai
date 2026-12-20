const mongoose = require('mongoose');

const habitSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },
    category: {
        type: String,
        enum: ['Medical', 'Diet', 'Exercise', 'Other'],
        default: 'Other'
    },
    logs: [{
        type: String // YYYY-MM-DD in user's local calendar date
    }],
    assignedByDoctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        default: null
    }
}, { timestamps: true });

habitSchema.index({ userId: 1, createdAt: 1 });

module.exports = mongoose.model('Habit', habitSchema);
