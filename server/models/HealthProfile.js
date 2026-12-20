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

healthProfileSchema.index({ userId: 1 }, { unique: true });

const computeLatestBMI = (metrics) => {
    if (!Array.isArray(metrics) || metrics.length === 0) return null;

    let latest = null;
    let latestTime = -Infinity;
    for (const entry of metrics) {
        const ts = entry?.date ? new Date(entry.date).getTime() : 0;
        if (ts >= latestTime) {
            latestTime = ts;
            latest = entry;
        }
    }

    if (latest?.weight && latest?.height && latest.height > 0) {
        const heightInMeters = latest.height / 100;
        return Number((latest.weight / (heightInMeters * heightInMeters)).toFixed(1));
    }
    return null;
};

// Virtual for BMI
healthProfileSchema.virtual('latestBMI').get(function () {
    return computeLatestBMI(this.metrics);
});

// Ensure virtuals are included when converting document to JSON
healthProfileSchema.set('toJSON', { virtuals: true });
healthProfileSchema.set('toObject', { virtuals: true });

const HealthProfile = mongoose.model('HealthProfile', healthProfileSchema);
HealthProfile.computeLatestBMI = computeLatestBMI;

module.exports = HealthProfile;
