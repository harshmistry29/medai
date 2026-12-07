const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const { protect, restrictTo } = require('../middleware/auth');

const ALLOWED_STATUSES = new Set(['pending', 'scheduled', 'completed', 'cancelled']);

const parseDateDayRange = (rawDate) => {
    const str = String(rawDate || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
    const start = new Date(`${str}T00:00:00.000Z`);
    if (Number.isNaN(start.getTime())) return null;
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    return { isoDate: str, start, end };
};

// @desc    Get already-booked time slots for a doctor on a given date
// @route   GET /api/appointments/booked-slots?doctorId=...&date=YYYY-MM-DD
// @access  Private
router.get('/booked-slots', protect, async (req, res) => {
    const { doctorId, date } = req.query;
    const range = parseDateDayRange(date);

    if (!doctorId || !range) {
        return res.status(400).json({ message: 'Valid doctorId and date (YYYY-MM-DD) are required.' });
    }

    try {
        const existing = await Appointment.find({
            doctorId,
            date: { $gte: range.start, $lt: range.end },
            status: { $ne: 'cancelled' }
        })
            .select('slot -_id')
            .lean();

        return res.json({ bookedSlots: existing.map((item) => item.slot) });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

// @desc    Book an appointment
// @route   POST /api/appointments
// @access  Private (Patient)
router.post('/', protect, restrictTo('patient'), async (req, res) => {
    const { doctorId, date, slot, consultationType, symptoms, patientNotes, isUrgent } = req.body;
    const range = parseDateDayRange(date);

    if (!doctorId || !range || !slot) {
        return res.status(400).json({ message: 'Doctor, valid date, and time slot are required.' });
    }

    // Prevent booking strictly past UTC dates (allow 1 day timezone tolerance for users west of UTC)
    const yesterdayIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    if (range.isoDate < yesterdayIso) {
        return res.status(400).json({ message: 'Appointment date cannot be in the past.' });
    }

    try {
        const [doctorExists, slotTaken, patientBusy] = await Promise.all([
            Doctor.exists({ _id: doctorId }),
            Appointment.exists({
                doctorId,
                date: { $gte: range.start, $lt: range.end },
                slot,
                status: { $ne: 'cancelled' }
            }),
            Appointment.exists({
                patientId: req.user._id,
                date: { $gte: range.start, $lt: range.end },
                slot,
                status: { $ne: 'cancelled' }
            })
        ]);

        if (!doctorExists) {
            return res.status(404).json({ message: 'Doctor not found' });
        }
        if (slotTaken) {
            return res.status(400).json({ message: 'This time slot is already booked for this doctor.' });
        }
        if (patientBusy) {
            return res.status(400).json({ message: 'You already have an appointment scheduled for this slot.' });
        }

        const safeSymptoms = Array.isArray(symptoms)
            ? symptoms.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 20)
            : [];

        const appointment = await Appointment.create({
            patientId: req.user._id,
            doctorId,
            date: range.start,
            slot: String(slot).trim(),
            consultationType: consultationType === 'in-person' ? 'in-person' : 'video',
            symptoms: safeSymptoms,
            patientNotes: String(patientNotes || '').trim().slice(0, 1000),
            isUrgent: Boolean(isUrgent),
            paymentStatus: 'pending',
            status: 'pending',
            meetingLink: consultationType === 'in-person'
                ? null
                : `https://meet.jit.si/medai-${doctorId.toString().slice(-4)}-${req.user._id.toString().slice(-4)}-${Date.now()}`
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
        if (req.user.role === 'patient') {
            const appointments = await Appointment.find({ patientId: req.user._id })
                .populate({
                    path: 'doctorId',
                    select: 'specialty fees location rating userId',
                    populate: { path: 'userId', select: 'name avatar' }
                })
                .sort({ date: -1, createdAt: -1 })
                .lean();
            return res.json(appointments);
        }

        if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ userId: req.user._id }).select('_id').lean();
            if (!doctor) {
                return res.json([]);
            }
            const appointments = await Appointment.find({ doctorId: doctor._id })
                .populate('patientId', 'name avatar email')
                .sort({ date: -1, createdAt: -1 })
                .lean();
            return res.json(appointments);
        }

        const appointments = await Appointment.find()
            .populate('patientId', 'name avatar email')
            .populate('doctorId', 'specialty fees location userId')
            .sort({ date: -1, createdAt: -1 })
            .lean();
        return res.json(appointments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Update appointment status
// @route   PUT /api/appointments/:id/status
// @access  Private (Doctor, Admin, or Patient for cancellation)
router.put('/:id/status', protect, async (req, res) => {
    const nextStatus = req.body.status;
    if (nextStatus && !ALLOWED_STATUSES.has(nextStatus)) {
        return res.status(400).json({ message: 'Invalid appointment status' });
    }

    try {
        const appointment = await Appointment.findById(req.params.id);
        if (!appointment) {
            return res.status(404).json({ message: 'Appointment not found' });
        }

        const isPatientOwner = String(appointment.patientId) === String(req.user._id);
        let isDoctorOwner = false;

        if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ userId: req.user._id }).select('_id').lean();
            isDoctorOwner = Boolean(doctor && String(appointment.doctorId) === String(doctor._id));
        }

        if (req.user.role !== 'admin' && !isDoctorOwner && !(isPatientOwner && nextStatus === 'cancelled')) {
            return res.status(403).json({ message: 'You do not have permission to update this appointment' });
        }

        appointment.status = nextStatus || appointment.status;
        const updatedAppointment = await appointment.save();
        res.json(updatedAppointment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
