const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: Date, required: true },
    slot: { type: String, required: true },
    status: { type: String, enum: ['pending', 'scheduled', 'completed', 'cancelled'], default: 'pending' },
    consultationType: { type: String, enum: ['video', 'in-person'], default: 'video' },
    symptoms: [String],
    patientNotes: { type: String, default: '' },
    isUrgent: { type: Boolean, default: false },
    meetingLink: { type: String },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    notes: { type: String, default: '' }, // Admin/Doctor internal notes
    prescription: {
        diagnosis: { type: String, default: '' },
        medicines: [{
            name: { type: String, trim: true },
            dosage: { type: String, trim: true },
            duration: { type: String, trim: true }
        }],
        advice: { type: String, default: '' },
        followUpDate: { type: String, default: '' },
        issuedAt: { type: Date }
    }
}, { timestamps: true });

// Prevent concurrent double-booking for active appointments
appointmentSchema.index(
    { doctorId: 1, date: 1, slot: 1 },
    {
        unique: true,
        partialFilterExpression: { status: { $in: ['pending', 'scheduled', 'completed'] } }
    }
);
appointmentSchema.index(
    { patientId: 1, date: 1, slot: 1 },
    {
        unique: true,
        partialFilterExpression: { status: { $in: ['pending', 'scheduled', 'completed'] } }
    }
);
appointmentSchema.index({ patientId: 1, date: -1, createdAt: -1 });
appointmentSchema.index({ doctorId: 1, date: -1, createdAt: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
