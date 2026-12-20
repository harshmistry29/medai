import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api, { API_URL, cachedGet, invalidateApiCache } from '../utils/api';
import {
    Search, MapPin, Clock, CheckCircle, X, User,
    Video, Users, AlertTriangle, Calendar, RefreshCw, AlertCircle, Briefcase
} from 'lucide-react';

const DEFAULT_TIME_SLOTS = ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'];

const formatDoctorName = (rawName) => {
    const clean = String(rawName || 'Specialist').trim();
    if (/^dr\.?\s+/i.test(clean)) return clean;
    return `Dr. ${clean}`;
};

const getLocalTodayIso = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const isSlotInPastToday = (slotLabel, selectedDate, todayIso) => {
    if (selectedDate !== todayIso) return false;
    const match = String(slotLabel).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return false;
    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const meridiem = match[3].toUpperCase();
    if (meridiem === 'PM' && hours !== 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;

    const now = new Date();
    const slotMinutes = hours * 60 + minutes;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return slotMinutes <= nowMinutes;
};

const DoctorSearch = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const routedState = location.state || null;

    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [bookingDate, setBookingDate] = useState('');
    const [bookingSlot, setBookingSlot] = useState('');
    const [consultationType, setConsultationType] = useState('video');
    const [patientNotes, setPatientNotes] = useState('');
    const [attachedSymptoms, setAttachedSymptoms] = useState([]);
    const [isUrgent, setIsUrgent] = useState(false);

    const [bookedSlots, setBookedSlots] = useState([]);
    const [slotsLoading, setSlotsLoading] = useState(false);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [bookingError, setBookingError] = useState(null);
    const [bookingSuccess, setBookingSuccess] = useState(false);

    const todayIso = useMemo(() => getLocalTodayIso(), []);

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
            const loc = doc.location?.toLowerCase() || '';
            return name.includes(q) || specialty.includes(q) || loc.includes(q);
        });
    }, [doctors, searchQuery]);

    const doctorSlots = useMemo(() => {
        if (!selectedDoctor) return DEFAULT_TIME_SLOTS;
        if (Array.isArray(selectedDoctor.availableSlots) && selectedDoctor.availableSlots.length > 0) {
            const flat = selectedDoctor.availableSlots.flatMap((entry) => entry?.times || []).filter(Boolean);
            if (flat.length > 0) return Array.from(new Set(flat));
        }
        return DEFAULT_TIME_SLOTS;
    }, [selectedDoctor]);

    // Fetch live booked slots whenever doctor or date changes inside modal
    useEffect(() => {
        if (!selectedDoctor?._id || !bookingDate) return;
        const controller = new AbortController();
        setSlotsLoading(true);
        setBookedSlots([]);

        api.get('/appointments/booked-slots', {
            params: { doctorId: selectedDoctor._id, date: bookingDate },
            signal: controller.signal
        })
            .then(({ data }) => {
                const taken = Array.isArray(data?.bookedSlots) ? data.bookedSlots : [];
                setBookedSlots(taken);
                setBookingSlot((current) => {
                    const takenSet = new Set(taken);
                    if (current && !takenSet.has(current) && !isSlotInPastToday(current, bookingDate, todayIso)) {
                        return current;
                    }
                    const firstAvailable = doctorSlots.find(
                        (s) => !takenSet.has(s) && !isSlotInPastToday(s, bookingDate, todayIso)
                    );
                    return firstAvailable || '';
                });
            })
            .catch((err) => {
                if (err.name !== 'AbortError' && err.name !== 'CanceledError') {
                    setBookedSlots([]);
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setSlotsLoading(false);
                }
            });

        return () => controller.abort();
    }, [selectedDoctor?._id, bookingDate, doctorSlots, todayIso]);

    const openBookingModal = (doctor) => {
        setSelectedDoctor(doctor);
        setBookingDate(todayIso);
        setBookingSlot('');
        setConsultationType('video');
        setAttachedSymptoms(Array.isArray(routedState?.symptoms) ? routedState.symptoms : []);
        setPatientNotes(
            routedState?.predictedCondition
                ? `Screening noted possible ${routedState.predictedCondition}${routedState.symptoms?.length ? ` (Symptoms: ${routedState.symptoms.join(', ')})` : ''}.`
                : ''
        );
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
                symptoms: attachedSymptoms,
                patientNotes,
                isUrgent
            });
            invalidateApiCache('/appointments');
            setBookingSuccess(true);
        } catch (err) {
            setBookingError(err.response?.data?.message || 'Booking failed. Please check your selected slot and try again.');
        } finally {
            setBookingLoading(false);
        }
    };

    const bookedSlotSet = useMemo(() => new Set(bookedSlots), [bookedSlots]);

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] transition-colors duration-300 selection:bg-[var(--accent)]/30">
            <Navbar />

            <div className="pt-40 pb-20 px-6 max-w-7xl mx-auto">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-end gap-10 mb-10">
                    <div className="max-w-xl">
                        <div className="flex items-center gap-2 text-[var(--accent)] font-black text-xs uppercase tracking-[0.35em] mb-4">
                            <Users size={14} /> Doctor Directory
                        </div>
                        <h1 className="text-5xl md:text-7xl font-black text-[var(--text-main)] leading-none tracking-tighter mb-6 italic">
                            FIND A <br />
                            <span className="text-[var(--text-muted)] opacity-40 not-italic">SPECIALIST</span>
                        </h1>
                        <p className="text-[var(--text-muted)] text-base md:text-lg font-medium border-l-4 border-[var(--accent)] pl-6 opacity-90">
                            Browse doctors by specialty, location, and consultation fee in Rupees (₹), and request an available time slot.
                        </p>
                    </div>

                    <div className="relative w-full md:w-[440px] group">
                        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-[var(--text-muted)] w-5 h-5 group-focus-within:text-[var(--accent)] transition-colors" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Filter by name, specialty, or city..."
                            className="w-full bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[1.5rem] py-5 pl-16 pr-8 text-[var(--text-main)] font-black text-xs uppercase tracking-widest focus:ring-2 focus:ring-[var(--accent)]/50 transition-all outline-none shadow-2xl placeholder:text-[var(--text-muted)]/60"
                        />
                    </div>
                </div>

                {/* Honest Disclaimer Banner */}
                <div className="mb-12 p-5 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-4">
                    <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    <div className="text-xs md:text-sm font-medium text-[var(--text-main)] leading-relaxed">
                        <strong className="font-black uppercase tracking-wider text-amber-500 mr-2">Unverified / Demo Notice:</strong>
                        All doctor profiles currently listed here are <strong>unverified demo / self-submitted listings</strong> and may be placeholder or dummy accounts. No practitioner is marked verified, and any account can be removed by the server after background checks.
                    </div>
                </div>

                {routedState?.predictedCondition && (
                    <div className="mb-10 p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] flex flex-wrap items-center justify-between gap-4">
                        <div className="text-xs font-bold text-[var(--text-main)]">
                            Pre-attaching symptom triage for: <span className="text-[var(--accent)] font-black uppercase">{routedState.predictedCondition}</span>
                        </div>
                        <button
                            onClick={() => navigate('/doctors', { replace: true, state: null })}
                            className="text-[0.65rem] font-black uppercase tracking-widest text-[var(--text-muted)] hover:text-red-500"
                        >
                            Clear Triage Context
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-[400px] bg-[var(--bg-accent)]/25 animate-pulse rounded-[3rem] border border-[var(--border-color)]" />
                        ))}
                    </div>
                ) : fetchError ? (
                    <div className="p-12 bg-[var(--bg-card)] border border-red-500/30 rounded-[3rem] text-center max-w-xl mx-auto shadow-2xl">
                        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                        <h3 className="text-xl font-black text-[var(--text-main)] uppercase mb-2">Backend Connection Issue</h3>
                        <p className="text-sm text-[var(--text-muted)] mb-8">{fetchError}</p>
                        <button
                            onClick={() => loadDoctors({ force: true })}
                            className="px-8 py-4 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl font-black text-xs uppercase tracking-widest inline-flex items-center gap-2 shadow-xl"
                        >
                            <RefreshCw size={15} /> Retry Loading Doctors
                        </button>
                    </div>
                ) : filteredDoctors.length === 0 ? (
                    <div className="text-center py-24 bg-[var(--bg-card)] border border-dashed border-[var(--border-color)] rounded-[3rem]">
                        <p className="text-[var(--text-muted)] font-black uppercase tracking-widest text-xs">
                            {searchQuery ? `No specialists match "${searchQuery}".` : 'No doctors registered yet.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
                        {filteredDoctors.map((doctor) => (
                            <div key={doctor._id} className="group p-0.5 rounded-[3.1rem] bg-gradient-to-br from-white/15 to-transparent hover:from-[var(--accent)]/40 transition-all duration-500 shadow-2xl">
                                <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[3rem] p-8 h-full flex flex-col items-start relative overflow-hidden">
                                    {/* Verification status badge */}
                                    {doctor.isApproved ? (
                                        <div className="mb-4 inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 rounded-full">
                                            <CheckCircle className="w-3 h-3 text-emerald-500" />
                                            <span className="text-[0.6rem] font-black text-emerald-500 uppercase tracking-widest">Verified Specialist</span>
                                        </div>
                                    ) : (
                                        <div className="mb-4 inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/30 rounded-full">
                                            <AlertTriangle className="w-3 h-3 text-amber-500" />
                                            <span className="text-[0.6rem] font-black text-amber-500 uppercase tracking-widest">Unverified • Pending Review</span>
                                        </div>
                                    )}

                                    <div className="flex items-center gap-5 mb-8 w-full">
                                        <div className="w-16 h-16 shrink-0 rounded-2xl bg-[var(--bg-accent)]/50 flex items-center justify-center border border-[var(--border-color)]">
                                            <User size={28} className="text-[var(--accent)]" />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-xl font-black text-[var(--text-main)] italic tracking-tight mb-1.5 uppercase truncate">
                                                {formatDoctorName(doctor.userId?.name)}
                                            </h3>
                                            <span className="inline-block text-[0.6rem] font-black text-[var(--text-main)] uppercase tracking-[0.2em] bg-[var(--accent)]/15 px-3 py-1 rounded-lg border border-[var(--border-color)]">
                                                {doctor.specialty || 'General Practice'}
                                            </span>
                                        </div>
                                    </div>

                                    {doctor.bio && (
                                        <p className="text-xs text-[var(--text-muted)] font-medium leading-relaxed mb-6 line-clamp-2">
                                            {doctor.bio}
                                        </p>
                                    )}

                                    <div className="w-full space-y-3.5 mb-10 px-1">
                                        <div className="flex items-center justify-between text-[var(--text-muted)]">
                                            <div className="flex items-center gap-3 text-xs font-bold">
                                                <MapPin className="w-4 h-4 text-[var(--accent)]" /> {doctor.location || 'Remote'}
                                            </div>
                                            <span className="text-[0.55rem] font-black uppercase tracking-[0.2em] opacity-50">Location</span>
                                        </div>
                                        <div className="flex items-center justify-between text-[var(--text-muted)]">
                                            <div className="flex items-center gap-3 text-xs font-bold">
                                                <Briefcase className="w-4 h-4 text-[var(--accent)]" /> {doctor.experience || 0}+ Years
                                            </div>
                                            <span className="text-[0.55rem] font-black uppercase tracking-[0.2em] opacity-50">Experience</span>
                                        </div>
                                        <div className="flex items-center justify-between text-[var(--text-muted)]">
                                            <div className="flex items-center gap-3 text-xs font-bold">
                                                <Clock className="w-4 h-4 text-[var(--accent)]" /> Video &amp; Clinic
                                            </div>
                                            <span className="text-[0.55rem] font-black uppercase tracking-[0.2em] opacity-50">Mode</span>
                                        </div>
                                    </div>

                                    <div className="mt-auto w-full pt-6 border-t border-[var(--border-color)]/40 flex items-center justify-between">
                                        <div>
                                            <span className="text-3xl font-black text-[var(--text-main)] tracking-tighter">₹{doctor.fees}</span>
                                            <span className="text-[var(--text-muted)] text-[0.6rem] font-black uppercase tracking-widest ml-1.5 opacity-60">/ Visit</span>
                                        </div>
                                        <button
                                            onClick={() => openBookingModal(doctor)}
                                            className="px-7 py-3.5 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl font-black text-[0.65rem] uppercase tracking-widest hover:opacity-90 active:scale-95 transition-all shadow-xl"
                                        >
                                            Book Visit
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Single-Step Scrollable Booking Modal */}
            {selectedDoctor && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[var(--bg-card)] border border-[var(--border-color)] w-full max-w-lg rounded-[2.5rem] p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-black text-[var(--text-main)] italic tracking-tighter uppercase">Book Appointment</h2>
                            <button
                                type="button"
                                onClick={closeBookingModal}
                                className="p-2.5 hover:bg-[var(--bg-accent)] rounded-2xl text-[var(--text-muted)] hover:text-red-500 transition-colors"
                                aria-label="Close"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {bookingSuccess ? (
                            <div className="text-center py-8 space-y-5">
                                <div className="w-20 h-20 bg-emerald-500/20 rounded-[1.8rem] flex items-center justify-center mx-auto">
                                    <CheckCircle className="text-emerald-500 w-10 h-10" />
                                </div>
                                <div>
                                    <h3 className="text-3xl font-black text-[var(--text-main)] mb-2 tracking-tighter uppercase italic">Request Sent</h3>
                                    <p className="text-[var(--text-muted)] font-bold text-sm">
                                        Pending confirmation with {formatDoctorName(selectedDoctor.userId?.name)} on {bookingDate} at {bookingSlot} (₹{selectedDoctor.fees} payable at visit).
                                    </p>
                                </div>
                                <div className="flex gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={closeBookingModal}
                                        className="flex-1 py-3.5 rounded-2xl border border-[var(--border-color)] font-black text-xs uppercase tracking-widest"
                                    >
                                        Close
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => navigate('/dashboard')}
                                        className="flex-1 py-3.5 rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] font-black text-xs uppercase tracking-widest shadow-lg"
                                    >
                                        View Dashboard
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={handleBookAppointment} className="space-y-5">
                                <div className="flex items-center justify-between gap-4 p-4 bg-[var(--bg-accent)]/50 rounded-[1.8rem] border border-[var(--border-color)]">
                                    <div className="flex items-center gap-4 min-w-0">
                                        <div className="w-14 h-14 shrink-0 rounded-2xl bg-[var(--bg-card)] flex items-center justify-center border border-[var(--border-color)] shadow-md">
                                            <User size={22} className="text-[var(--accent)]" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="font-black text-[var(--text-main)] text-base uppercase tracking-tight italic truncate">
                                                {formatDoctorName(selectedDoctor.userId?.name)}
                                            </div>
                                            <div className="text-[0.65rem] font-black text-[var(--accent)] uppercase tracking-[0.2em] mt-0.5">
                                                {selectedDoctor.specialty} • {selectedDoctor.isApproved ? 'Verified Specialist' : 'Pending Verification'}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="text-xl font-black text-[var(--text-main)]">₹{selectedDoctor.fees}</div>
                                        <div className="text-[0.55rem] font-bold text-[var(--text-muted)] uppercase">Pay at Visit</div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] mb-2">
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
                                                className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl pl-10 pr-4 py-3 text-[var(--text-main)] font-bold text-xs focus:ring-2 focus:ring-[var(--accent)] outline-none"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] mb-2">
                                            Urgency
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => setIsUrgent(!isUrgent)}
                                            className={`w-full py-3 px-4 rounded-2xl flex items-center justify-center gap-2 border text-xs font-black uppercase tracking-widest transition-all ${isUrgent
                                                ? 'bg-red-500/20 border-red-500 text-red-500'
                                                : 'bg-[var(--bg-accent)]/40 border-[var(--border-color)] text-[var(--text-main)]'
                                                }`}
                                        >
                                            <AlertTriangle size={14} />
                                            {isUrgent ? 'Urgent' : 'Routine'}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] mb-2">
                                        Consultation Type
                                    </label>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setConsultationType('video')}
                                            className={`py-3 px-4 rounded-2xl flex items-center justify-center gap-2 border text-xs font-black uppercase tracking-widest transition-all ${consultationType === 'video'
                                                ? 'bg-[var(--accent)] border-[var(--border-color)] text-[var(--accent-text)] shadow-lg'
                                                : 'bg-[var(--bg-accent)]/40 border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                                                }`}
                                        >
                                            <Video size={14} /> Video Call
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setConsultationType('in-person')}
                                            className={`py-3 px-4 rounded-2xl flex items-center justify-center gap-2 border text-xs font-black uppercase tracking-widest transition-all ${consultationType === 'in-person'
                                                ? 'bg-[var(--accent)] border-[var(--border-color)] text-[var(--accent-text)] shadow-lg'
                                                : 'bg-[var(--bg-accent)]/40 border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                                                }`}
                                        >
                                            <Users size={14} /> In-Person
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <label className="block text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">
                                            Select Time Slot
                                        </label>
                                        {slotsLoading && (
                                            <span className="text-[0.6rem] font-bold text-[var(--accent)]">Checking availability...</span>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-3 gap-2.5">
                                        {doctorSlots.map((slot) => {
                                            const taken = bookedSlotSet.has(slot);
                                            const past = isSlotInPastToday(slot, bookingDate, todayIso);
                                            const disabled = taken || past;
                                            return (
                                                <button
                                                    type="button"
                                                    key={slot}
                                                    disabled={disabled}
                                                    onClick={() => setBookingSlot(slot)}
                                                    className={`py-2.5 px-1 rounded-xl text-[0.65rem] font-black uppercase tracking-wider border transition-all ${disabled
                                                        ? 'bg-[var(--bg-accent)]/15 border-[var(--border-color)]/40 text-[var(--text-muted)]/40 line-through cursor-not-allowed'
                                                        : bookingSlot === slot
                                                            ? 'bg-[var(--accent)] border-[var(--border-color)] text-[var(--accent-text)] shadow-md'
                                                            : 'bg-[var(--bg-accent)]/30 border-[var(--border-color)] text-[var(--text-main)] hover:border-[var(--accent)]'
                                                        }`}
                                                >
                                                    {taken ? `${slot} • Booked` : slot}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {!slotsLoading && !bookingSlot && (
                                        <p className="text-xs text-amber-500 font-bold mt-2">
                                            No remaining open slots on {bookingDate}. Choose another date.
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] mb-2">
                                        Symptoms or Notes (Optional)
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={patientNotes}
                                        onChange={(e) => setPatientNotes(e.target.value)}
                                        placeholder="Enter primary symptoms, medical history, or concerns for the doctor..."
                                        className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl px-4 py-3 text-[var(--text-main)] font-medium text-sm focus:ring-2 focus:ring-[var(--accent)] outline-none resize-none placeholder:text-[var(--text-muted)]/70"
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
                                    className="w-full py-4 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:opacity-90 transition-all shadow-xl flex items-center justify-center gap-3 disabled:opacity-40"
                                >
                                    {bookingLoading ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                            Requesting...
                                        </>
                                    ) : (
                                        <>Request Visit (₹{selectedDoctor.fees})</>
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
