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
    notes: { type: String, default: '' } // Admin/Doctor internal notes
}, { timestamps: true });

module.exports = mongoose.model('Appointment', appointmentSchema);
