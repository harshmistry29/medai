const mongoose = require('mongoose');

const healthProfileSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    metrics: [{
        date: {
            type: Date,
            default: Date.now
        },
        bloodPressure: {
            systolic: { type: Number },
            diastolic: { type: Number }
        },
        bloodSugar: { type: Number }, // mg/dL
        heartRate: { type: Number },  // bpm
        testosterone: { type: Number }, // ng/dL
        cholesterol: {
            total: { type: Number },
            ldl: { type: Number },
            hdl: { type: Number }
        },
        oxygenLevel: { type: Number }, // %
        bodyTemperature: { type: Number }, // °C
        weight: { type: Number },     // kg
        height: { type: Number },     // cm
        notes: { type: String }
    }]
}, { timestamps: true });

// Virtual for BMI
healthProfileSchema.virtual('latestBMI').get(function () {
    if (!this.metrics || this.metrics.length === 0) return null;

    // Sort metrics by date descending to get the latest reading
    const sortedMetrics = [...this.metrics].sort((a, b) => b.date - a.date);
    const latest = sortedMetrics[0];

    if (latest.weight && latest.height) {
        const heightInMeters = latest.height / 100;
        return (latest.weight / (heightInMeters * heightInMeters)).toFixed(1);
    }
    return null;
});

// Ensure virtuals are included when converting document to JSON
healthProfileSchema.set('toJSON', { virtuals: true });
healthProfileSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('HealthProfile', healthProfileSchema);
