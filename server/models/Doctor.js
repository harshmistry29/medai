const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    specialty: { type: String, required: true },
    experience: { type: Number, default: 0 },
    bio: { type: String, default: '' },
    fees: { type: Number, required: true },
    location: { type: String, required: true },
    isApproved: { type: Boolean, default: false },
    availableSlots: [{
        day: { type: String }, // e.g., 'Monday'
        times: [String] // e.g., ['09:00', '10:00']
    }],
    rating: { type: Number, default: 0 },
    verificationDocs: [{
        type: { type: String }, // e.g., 'License', 'Degree'
        url: { type: String },
        uploadedAt: { type: Date, default: Date.now }
    }],
    reviews: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        comment: String,
        rating: Number
    }]
}, { timestamps: true });

doctorSchema.index({ userId: 1 }, { unique: true });
doctorSchema.index({ isApproved: 1, specialty: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);
