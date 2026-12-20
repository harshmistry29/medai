const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');

/**
 * Verifies that a doctor (identified by User._id) has at least one non-cancelled
 * appointment with the given patient (User._id) before granting clinical access.
 */
const doctorHasPatientAccess = async (doctorUserId, patientId) => {
    const doctor = await Doctor.findOne({ userId: doctorUserId }).select('_id').lean();
    if (!doctor) {
        return { allowed: false, doctor: null };
    }

    const hasAppointment = await Appointment.exists({
        doctorId: doctor._id,
        patientId,
        status: { $in: ['pending', 'scheduled', 'completed'] }
    });

    return { allowed: Boolean(hasAppointment), doctor };
};

module.exports = { doctorHasPatientAccess };
