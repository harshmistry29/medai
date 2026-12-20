const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const { protect, restrictTo } = require('../middleware/auth');
const { isValidObjectId, parseDateDayRange, sanitizeString } = require('../utils/validators');

const ALLOWED_STATUSES = new Set(['pending', 'scheduled', 'completed', 'cancelled']);
const ALLOWED_TRANSITIONS = {
    pending: new Set(['scheduled', 'cancelled']),
    scheduled: new Set(['completed', 'cancelled']),
    completed: new Set([]),
    cancelled: new Set([])
};

const canTransitionStatus = (currentStatus, nextStatus) => {
    if (currentStatus === nextStatus) return true;
    const allowed = ALLOWED_TRANSITIONS[currentStatus];
    return Boolean(allowed && allowed.has(nextStatus));
};

// @desc    Get already-booked time slots for a doctor on a given date
// @route   GET /api/appointments/booked-slots?doctorId=...&date=YYYY-MM-DD
// @access  Private
router.get('/booked-slots', protect, async (req, res, next) => {
    const { doctorId, date } = req.query;
    const range = parseDateDayRange(date);

    if (!isValidObjectId(doctorId) || !range) {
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
        return next(error);
    }
});

// @desc    Book an appointment (protected by unique partial DB indexes against races)
// @route   POST /api/appointments
// @access  Private (Patient)
router.post('/', protect, restrictTo('patient'), async (req, res, next) => {
    const { doctorId, date, slot, consultationType, symptoms, patientNotes, isUrgent } = req.body;
    const range = parseDateDayRange(date);
    const cleanSlot = sanitizeString(slot, 30);

    if (!isValidObjectId(doctorId) || !range || !cleanSlot) {
        return res.status(400).json({ message: 'Valid doctor, date (YYYY-MM-DD), and time slot are required.' });
    }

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
                slot: cleanSlot,
                status: { $ne: 'cancelled' }
            }),
            Appointment.exists({
                patientId: req.user._id,
                date: { $gte: range.start, $lt: range.end },
                slot: cleanSlot,
                status: { $ne: 'cancelled' }
            })
        ]);

        if (!doctorExists) {
            return res.status(404).json({ message: 'Doctor not found' });
        }
        if (slotTaken) {
            return res.status(409).json({ message: 'This time slot is already booked for this doctor.' });
        }
        if (patientBusy) {
            return res.status(409).json({ message: 'You already have an appointment scheduled for this slot.' });
        }

        const safeSymptoms = Array.isArray(symptoms)
            ? symptoms.map((s) => sanitizeString(s, 80)).filter(Boolean).slice(0, 20)
            : [];

        const appointment = await Appointment.create({
            patientId: req.user._id,
            doctorId,
            date: range.start,
            slot: cleanSlot,
            consultationType: consultationType === 'in-person' ? 'in-person' : 'video',
            symptoms: safeSymptoms,
            patientNotes: sanitizeString(patientNotes, 1000),
            isUrgent: Boolean(isUrgent),
            paymentStatus: 'pending',
            status: 'pending',
            meetingLink: consultationType === 'in-person'
                ? null
                : `https://meet.jit.si/medai-${String(doctorId).slice(-4)}-${String(req.user._id).slice(-4)}-${Date.now()}`
        });

        return res.status(201).json(appointment);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'This time slot was just booked by someone else. Please pick another slot.' });
        }
        return next(error);
    }
});

// @desc    Get user appointments (Patient, Doctor, or Admin)
// @route   GET /api/appointments
// @access  Private
router.get('/', protect, async (req, res, next) => {
    try {
        if (req.user.role === 'patient') {
            const appointments = await Appointment.find({ patientId: req.user._id })
                .populate({
                    path: 'doctorId',
                    select: 'specialty fees location rating isApproved userId',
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
            .populate({
                path: 'doctorId',
                select: 'specialty fees location isApproved userId',
                populate: { path: 'userId', select: 'name' }
            })
            .sort({ date: -1, createdAt: -1 })
            .limit(200)
            .lean();
        return res.json(appointments);
    } catch (error) {
        return next(error);
    }
});

// @desc    Update appointment status with strict transition validation
// @route   PUT /api/appointments/:id/status
// @access  Private (Doctor owner, Admin, or Patient owner for cancellation)
router.put('/:id/status', protect, async (req, res, next) => {
    if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid appointment ID' });
    }

    const nextStatus = req.body.status;
    if (!nextStatus || !ALLOWED_STATUSES.has(nextStatus)) {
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

        const allowed = req.user.role === 'admin'
            || isDoctorOwner
            || (isPatientOwner && nextStatus === 'cancelled');

        if (!allowed) {
            return res.status(403).json({ message: 'You do not have permission to update this appointment' });
        }

        if (!canTransitionStatus(appointment.status, nextStatus)) {
            return res.status(409).json({
                message: `Cannot change appointment status from "${appointment.status}" to "${nextStatus}".`
            });
        }

        appointment.status = nextStatus;
        const updatedAppointment = await appointment.save();
        return res.json(updatedAppointment);
    } catch (error) {
        return next(error);
    }
});

// @desc    Attach digital prescription & complete consultation
// @route   PUT /api/appointments/:id/prescription
// @access  Private (Doctor owner)
router.put('/:id/prescription', protect, restrictTo('doctor'), async (req, res, next) => {
    if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid appointment ID' });
    }

    try {
        const [doctor, appointment] = await Promise.all([
            Doctor.findOne({ userId: req.user._id }).select('_id').lean(),
            Appointment.findById(req.params.id)
        ]);

        if (!appointment) {
            return res.status(404).json({ message: 'Appointment not found' });
        }
        if (!doctor || String(appointment.doctorId) !== String(doctor._id)) {
            return res.status(403).json({ message: 'You do not have permission to issue a prescription for this appointment' });
        }
        if (appointment.status === 'cancelled') {
            return res.status(409).json({ message: 'Cannot issue a prescription for a cancelled appointment.' });
        }

        const diagnosis = sanitizeString(req.body.diagnosis, 300);
        const advice = sanitizeString(req.body.advice, 1200);
        const followUpDate = sanitizeString(req.body.followUpDate, 20);
        const rawMedicines = Array.isArray(req.body.medicines) ? req.body.medicines : [];
        const medicines = rawMedicines
            .slice(0, 20)
            .map((m) => ({
                name: sanitizeString(m?.name, 120),
                dosage: sanitizeString(m?.dosage, 120),
                duration: sanitizeString(m?.duration, 80)
            }))
            .filter((m) => m.name);

        if (!diagnosis && medicines.length === 0 && !advice) {
            return res.status(400).json({ message: 'Please provide a diagnosis, medication, or advice.' });
        }

        appointment.prescription = {
            diagnosis,
            medicines,
            advice,
            followUpDate,
            issuedAt: new Date()
        };

        if (req.body.completeSession !== false && appointment.status === 'scheduled') {
            appointment.status = 'completed';
        }

        const saved = await appointment.save();
        return res.json(saved);
    } catch (error) {
        return next(error);
    }
});

router._internal = { canTransitionStatus };
module.exports = router;
