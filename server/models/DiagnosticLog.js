const mongoose = require('mongoose');

const diagnosticLogSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    symptoms: [{ type: String, trim: true }],
    unmatchedSymptoms: [{ type: String, trim: true }],
    prediction: { type: String, required: true },
    confidence: { type: Number, default: 0 },
    topPredictions: [{
        disease: { type: String, required: true },
        confidence: { type: Number, required: true },
        description: { type: String, default: '' }
    }],
    emergencyFlag: { type: Boolean, default: false },
    emergencyMessage: { type: String, default: '' }
}, { timestamps: true });

diagnosticLogSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('DiagnosticLog', diagnosticLogSchema);
