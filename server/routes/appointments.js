const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const { protect, restrictTo } = require('../middleware/auth');

// @desc    Book an appointment
// @route   POST /api/appointments
// @access  Private (Patient)
router.post('/', protect, restrictTo('patient'), async (req, res) => {
    const { doctorId, date, slot, consultationType, symptoms, patientNotes, isUrgent } = req.body;

    try {
        // 0. Validate doctor exists
        const doctor = await Doctor.findById(doctorId);
        if (!doctor) {
            return res.status(404).json({ message: 'Doctor not found' });
        }

        // 1. Check if doctor already has an appointment at this time
        const slotTaken = await Appointment.findOne({ doctorId, date, slot, status: { $ne: 'cancelled' } });
        if (slotTaken) {
            return res.status(400).json({ message: 'This slot is already booked for this doctor.' });
        }

        // 2. Check if patient already has an appointment at this time
        const patientBusy = await Appointment.findOne({ patientId: req.user._id, date, slot, status: { $ne: 'cancelled' } });
        if (patientBusy) {
            return res.status(400).json({ message: 'You already have an appointment scheduled for this time.' });
        }

        const appointment = await Appointment.create({
            patientId: req.user._id,
            doctorId,
            date,
            slot,
            consultationType: consultationType || 'video',
            symptoms: symptoms || [],
            patientNotes: patientNotes || '',
            isUrgent: isUrgent || false,
            paymentStatus: req.body.paymentStatus || 'pending',
            status: req.body.paymentStatus === 'paid' ? 'scheduled' : 'pending',
            meetingLink: consultationType === 'in-person' ? null : `https://meet.jit.si/healthsense-${doctorId.toString().slice(-4)}-${req.user._id.toString().slice(-4)}-${Date.now()}`
        });

        res.status(201).json(appointment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Get user appointments (Patient or Doctor)
// @route   GET /api/appointments
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        let appointments;
        if (req.user.role === 'patient') {
            appointments = await Appointment.find({ patientId: req.user._id }).populate('doctorId').populate({
                path: 'doctorId',
                populate: { path: 'userId', select: 'name avatar' }
            });
        } else if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ userId: req.user._id });
            appointments = await Appointment.find({ doctorId: doctor._id }).populate('patientId', 'name avatar email');
        } else {
            appointments = await Appointment.find().populate('patientId doctorId');
        }
        res.json(appointments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Update appointment status
// @route   PUT /api/appointments/:id/status
// @access  Private (Doctor or Patient for cancellation)
router.put('/:id/status', protect, async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

        // logic to ensure only relevant parties can update
        appointment.status = req.body.status || appointment.status;
        const updatedAppointment = await appointment.save();
        res.json(updatedAppointment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
