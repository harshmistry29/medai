import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Navbar from '../components/Navbar';
import api, { API_URL, cachedGet, invalidateApiCache } from '../utils/api';
import {
    Search, MapPin, Star, Clock, CheckCircle, X, Activity, User,
    Video, Users, AlertTriangle, ShieldCheck, Calendar, RefreshCw, AlertCircle
} from 'lucide-react';

const TIME_SLOTS = ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'];

const formatDoctorName = (rawName) => {
    const clean = String(rawName || 'Specialist').trim();
    if (/^dr\.?\s+/i.test(clean)) return clean;
    return `Dr. ${clean}`;
};

const DoctorSearch = () => {
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [bookingDate, setBookingDate] = useState('');
    const [bookingSlot, setBookingSlot] = useState('');
    const [consultationType, setConsultationType] = useState('video');
    const [patientNotes, setPatientNotes] = useState('');
    const [isUrgent, setIsUrgent] = useState(false);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [bookingError, setBookingError] = useState(null);
    const [bookingSuccess, setBookingSuccess] = useState(false);

    const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);

    const loadDoctors = useCallback(async ({ signal, force = false } = {}) => {
        setFetchError(null);
        if (force) setLoading(true);
        try {
            const { data } = await cachedGet('/doctors', { ttlMs: 60000, signal, force });
            setDoctors(Array.isArray(data) ? data : []);
        } catch (error) {
            if (error.name !== 'AbortError' && error.name !== 'CanceledError') {
                setFetchError(
                    error.response?.data?.message ||
                    `Unable to reach the MedAI backend (${API_URL}). Please ensure the server is running.`
                );
            }
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        loadDoctors({ signal: controller.signal });
        return () => controller.abort();
    }, [loadDoctors]);

    const filteredDoctors = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return doctors;
        return doctors.filter((doc) => {
            const name = doc.userId?.name?.toLowerCase() || '';
            const specialty = doc.specialty?.toLowerCase() || '';
            const location = doc.location?.toLowerCase() || '';
            return name.includes(q) || specialty.includes(q) || location.includes(q);
        });
    }, [doctors, searchQuery]);

    const openBookingModal = (doctor) => {
        setSelectedDoctor(doctor);
        setBookingDate(todayIso);
        setBookingSlot('09:00 AM');
        setConsultationType('video');
        setPatientNotes('');
        setIsUrgent(false);
        setBookingError(null);
        setBookingSuccess(false);
    };

    const closeBookingModal = () => {
        setSelectedDoctor(null);
        setBookingError(null);
        setBookingSuccess(false);
    };

    const handleBookAppointment = async (e) => {
        e.preventDefault();
        if (!bookingDate || !bookingSlot || !selectedDoctor || bookingLoading) return;

        setBookingLoading(true);
        setBookingError(null);

        try {
            await api.post('/appointments', {
                doctorId: selectedDoctor._id,
                date: bookingDate,
                slot: bookingSlot,
                consultationType,
                patientNotes,
                isUrgent,
                paymentStatus: 'paid'
            });
            invalidateApiCache('/appointments');
            setBookingSuccess(true);
            setTimeout(() => {
                closeBookingModal();
            }, 1800);
        } catch (err) {
            setBookingError(err.response?.data?.message || 'Booking failed. Please check your selected slot and try again.');
        } finally {
            setBookingLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] transition-colors duration-200 selection:bg-[var(--accent)]/30">
            <Navbar />

            <div className="pt-28 pb-16 px-6 max-w-7xl mx-auto">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 mb-12">
                    <div className="max-w-xl">
                        <div className="flex items-center gap-2 text-[var(--accent)] font-black text-xs uppercase tracking-[0.25em] mb-3">
                            <Star size={14} fill="currentColor" /> Verified Specialists
                        </div>
                        <h1 className="text-5xl md:text-6xl font-black text-[var(--text-main)] leading-none tracking-tighter mb-4 italic">
                            FIND A <span className="text-[var(--accent)] not-italic">SPECIALIST</span>
                        </h1>
                        <p className="text-[var(--text-muted)] text-base font-medium border-l-4 border-[var(--accent)] pl-5">
                            Browse doctors by specialty, name, or location and schedule an appointment.
                        </p>
                    </div>

                    <div className="relative w-full md:w-[400px] group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] w-4 h-4 group-focus-within:text-[var(--accent)] transition-colors" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Filter by specialty, name, or location..."
                            className="w-full bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl py-3.5 pl-11 pr-5 text-[var(--text-main)] font-semibold text-sm placeholder:text-[var(--text-muted)]/70 focus:ring-2 focus:ring-[var(--accent)] outline-none shadow-md"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-[380px] bg-[var(--bg-card)] border border-[var(--border-color)] animate-pulse rounded-3xl" />
                        ))}
                    </div>
                ) : fetchError ? (
                    <div className="p-10 bg-[var(--bg-card)] border border-red-500/30 rounded-3xl text-center max-w-xl mx-auto shadow-xl">
                        <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-4" />
                        <h3 className="text-lg font-black text-[var(--text-main)] mb-2">Backend Connection Issue</h3>
                        <p className="text-sm text-[var(--text-muted)] mb-6">{fetchError}</p>
                        <button
                            onClick={() => loadDoctors({ force: true })}
                            className="px-6 py-3 bg-[var(--accent)] text-[var(--accent-text)] rounded-xl font-black text-xs uppercase tracking-wider inline-flex items-center gap-2"
                        >
                            <RefreshCw size={14} /> Retry Loading Doctors
                        </button>
                    </div>
                ) : filteredDoctors.length === 0 ? (
                    <div className="text-center py-20 bg-[var(--bg-card)] border border-dashed border-[var(--border-color)] rounded-3xl">
                        <p className="text-[var(--text-muted)] font-bold text-sm">
                            {searchQuery ? `No specialists match "${searchQuery}".` : 'No doctors registered yet.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
                        {filteredDoctors.map((doctor) => (
                            <div key={doctor._id} className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-3xl p-7 h-full flex flex-col justify-between shadow-lg hover:-translate-y-1 transition-transform">
                                <div>
                                    <div className="flex justify-between items-start gap-4 mb-6">
                                        <div className="flex items-center gap-4 min-w-0">
                                            <div className="relative shrink-0">
                                                <div className="w-16 h-16 rounded-2xl bg-[var(--bg-accent)] flex items-center justify-center border border-[var(--border-color)]">
                                                    <User size={28} className="text-[var(--accent)]" />
                                                </div>
                                                <div className="absolute -bottom-1.5 -right-1.5 bg-[var(--bg-card)] p-1 rounded-lg border border-[var(--border-color)] text-[var(--accent)]">
                                                    <Activity size={11} />
                                                </div>
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="text-lg font-black text-[var(--text-main)] tracking-tight flex items-center gap-1.5 truncate">
                                                    <span className="truncate">{formatDoctorName(doctor.userId?.name)}</span>
                                                    {doctor.isApproved && <ShieldCheck className="w-4 h-4 shrink-0 text-[var(--accent)]" />}
                                                </h3>
                                                <span className="inline-block mt-1 text-[0.65rem] font-black text-[var(--text-main)] uppercase tracking-wider bg-[var(--accent)]/20 px-2.5 py-0.5 rounded-lg border border-[var(--border-color)]">
                                                    {doctor.specialty}
                                                </span>
                                            </div>
                                        </div>

                                        <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/25 rounded-full text-[0.6rem] font-black text-emerald-500 uppercase">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                            Available
                                        </span>
                                    </div>

                                    <div className="space-y-3 mb-7 text-xs font-bold text-[var(--text-muted)]">
                                        <div className="flex items-center justify-between">
                                            <span className="flex items-center gap-2"><MapPin className="w-4 h-4 text-[var(--accent)]" /> {doctor.location}</span>
                                            <span className="text-[0.6rem] uppercase opacity-60">Location</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="flex items-center gap-2"><Clock className="w-4 h-4 text-[var(--accent)]" /> {doctor.experience}+ Years</span>
                                            <span className="text-[0.6rem] uppercase opacity-60">Experience</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="flex items-center gap-2"><Star className="w-4 h-4 text-yellow-500 fill-yellow-500" /> {doctor.rating || '4.9'}</span>
                                            <span className="text-[0.6rem] uppercase opacity-60">Rating</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-5 border-t border-[var(--border-color)]/40 flex items-center justify-between">
                                    <div>
                                        <span className="text-2xl font-black text-[var(--text-main)] tracking-tight">${doctor.fees}</span>
                                        <span className="text-[var(--text-muted)] text-[0.65rem] font-bold uppercase ml-1">/ visit</span>
                                    </div>
                                    <button
                                        onClick={() => openBookingModal(doctor)}
                                        className="px-6 py-3 bg-[var(--accent)] text-[var(--accent-text)] rounded-xl font-black text-xs uppercase tracking-wider hover:opacity-90 transition-opacity shadow-md"
                                    >
                                        Book Now
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Clean Single-Step Booking Modal */}
            {selectedDoctor && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[var(--bg-card)] border border-[var(--border-color)] w-full max-w-lg rounded-3xl p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
                        <div className="flex justify-between items-center mb-5">
                            <h2 className="text-xl font-black text-[var(--text-main)] uppercase tracking-tight">Book Appointment</h2>
                            <button
                                type="button"
                                onClick={closeBookingModal}
                                className="p-2 hover:bg-[var(--bg-accent)] rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                                aria-label="Close"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {bookingSuccess ? (
                            <div className="text-center py-12">
                                <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
                                    <CheckCircle className="text-emerald-500 w-9 h-9" />
                                </div>
                                <h3 className="text-2xl font-black text-[var(--text-main)] mb-2">Appointment Confirmed</h3>
                                <p className="text-[var(--text-muted)] text-sm font-medium">
                                    Scheduled with {formatDoctorName(selectedDoctor.userId?.name)} on {bookingDate} at {bookingSlot}.
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handleBookAppointment} className="space-y-5">
                                {/* Doctor Summary Card */}
                                <div className="flex items-center justify-between gap-4 p-4 bg-[var(--bg-accent)]/60 rounded-2xl border border-[var(--border-color)]">
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className="w-12 h-12 shrink-0 rounded-xl bg-[var(--bg-card)] flex items-center justify-center border border-[var(--border-color)]">
                                            <User size={22} className="text-[var(--accent)]" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="font-black text-[var(--text-main)] text-base truncate">
                                                {formatDoctorName(selectedDoctor.userId?.name)}
                                            </div>
                                            <div className="text-[0.65rem] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                                                {selectedDoctor.specialty}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="text-lg font-black text-[var(--text-main)]">${selectedDoctor.fees}</div>
                                        <div className="text-[0.6rem] font-bold text-[var(--text-muted)] uppercase">Consultation</div>
                                    </div>
                                </div>

                                {/* Date & Urgency */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                                            Appointment Date
                                        </label>
                                        <div className="relative">
                                            <Calendar className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                            <input
                                                type="date"
                                                required
                                                min={todayIso}
                                                value={bookingDate}
                                                onChange={(e) => setBookingDate(e.target.value)}
                                                className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-xl pl-10 pr-3.5 py-2.5 text-[var(--text-main)] font-bold text-xs focus:ring-2 focus:ring-[var(--accent)] outline-none"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                                            Urgency Level
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => setIsUrgent(!isUrgent)}
                                            className={`w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 border text-xs font-black uppercase tracking-wider transition-colors ${isUrgent
                                                ? 'bg-red-500/15 border-red-500 text-red-500'
                                                : 'bg-[var(--bg-accent)]/40 border-[var(--border-color)] text-[var(--text-main)]'
                                                }`}
                                        >
                                            <AlertTriangle size={14} />
                                            {isUrgent ? 'Urgent' : 'Routine'}
                                        </button>
                                    </div>
                                </div>

                                {/* Consultation Type */}
                                <div>
                                    <label className="block text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                                        Consultation Type
                                    </label>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setConsultationType('video')}
                                            className={`py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 border text-xs font-black uppercase tracking-wider transition-colors ${consultationType === 'video'
                                                ? 'bg-[var(--accent)] border-[var(--border-color)] text-[var(--accent-text)] shadow-sm'
                                                : 'bg-[var(--bg-accent)]/40 border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                                                }`}
                                        >
                                            <Video size={14} /> Video Call
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setConsultationType('in-person')}
                                            className={`py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 border text-xs font-black uppercase tracking-wider transition-colors ${consultationType === 'in-person'
                                                ? 'bg-[var(--accent)] border-[var(--border-color)] text-[var(--accent-text)] shadow-sm'
                                                : 'bg-[var(--bg-accent)]/40 border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                                                }`}
                                        >
                                            <Users size={14} /> In-Person
                                        </button>
                                    </div>
                                </div>

                                {/* Time Slots */}
                                <div>
                                    <label className="block text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                                        Select Time Slot
                                    </label>
                                    <div className="grid grid-cols-3 gap-2.5">
                                        {TIME_SLOTS.map((slot) => (
                                            <button
                                                type="button"
                                                key={slot}
                                                onClick={() => setBookingSlot(slot)}
                                                className={`py-2.5 rounded-xl text-xs font-bold border transition-colors ${bookingSlot === slot
                                                    ? 'bg-[var(--accent)] border-[var(--border-color)] text-[var(--accent-text)] shadow-sm'
                                                    : 'bg-[var(--bg-accent)]/40 border-[var(--border-color)] text-[var(--text-main)] hover:border-[var(--accent)]'
                                                    }`}
                                            >
                                                {slot}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Notes */}
                                <div>
                                    <label className="block text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                                        Symptoms or Notes (Optional)
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={patientNotes}
                                        onChange={(e) => setPatientNotes(e.target.value)}
                                        placeholder="Describe symptoms, medical history, or questions for the doctor..."
                                        className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-xl px-4 py-3 text-[var(--text-main)] font-medium text-sm focus:ring-2 focus:ring-[var(--accent)] outline-none resize-none placeholder:text-[var(--text-muted)]/70"
                                    />
                                </div>

                                {bookingError && (
                                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-bold">
                                        {bookingError}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={!bookingDate || !bookingSlot || bookingLoading}
                                    className="w-full py-3.5 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:opacity-90 transition-opacity shadow-lg flex items-center justify-center gap-2 disabled:opacity-40"
                                >
                                    {bookingLoading ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                            Booking...
                                        </>
                                    ) : (
                                        <>Confirm Booking (${selectedDoctor.fees})</>
                                    )}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default DoctorSearch;
