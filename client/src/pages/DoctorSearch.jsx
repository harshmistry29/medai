import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import axios from 'axios';
import { Search, MapPin, Star, Clock, Calendar, CheckCircle, X, Activity, User, Video, Users, AlertTriangle, ShieldCheck, DollarSign } from 'lucide-react';
import useStore from '../store/useStore';

const DoctorSearch = () => {
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [bookingDate, setBookingDate] = useState('');
    const [bookingSlot, setBookingSlot] = useState('');
    const [consultationType, setConsultationType] = useState('video');
    const [patientNotes, setPatientNotes] = useState('');
    const [isUrgent, setIsUrgent] = useState(false);
    const [bookingSuccess, setBookingSuccess] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [isPaying, setIsPaying] = useState(false);
    const { token } = useStore();

    useEffect(() => {
        const fetchDoctors = async () => {
            try {
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
                const { data } = await axios.get(`${API_URL}/doctors`);
                setDoctors(data);
            } catch (error) {
                console.error('Error fetching doctors:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchDoctors();
    }, []);

    const handleBookAppointment = async () => {
        if (!bookingDate || !bookingSlot) return;
        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
            await axios.post(
                `${API_URL}/appointments`,
                {
                    doctorId: selectedDoctor._id,
                    date: bookingDate,
                    slot: bookingSlot,
                    consultationType,
                    patientNotes,
                    isUrgent,
                    paymentStatus: 'paid'
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setBookingSuccess(true);
            setTimeout(() => {
                setBookingSuccess(false);
                setSelectedDoctor(null);
                setBookingDate('');
                setBookingSlot('');
                setPatientNotes('');
                setIsUrgent(false);
            }, 3000);
        } catch (error) {
            alert('Booking failed. Please try again.');
        }
    };

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] transition-colors duration-300 selection:bg-[var(--accent)]/30">
            <Navbar />

            <div className="pt-48 pb-20 px-6 max-w-7xl mx-auto">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-end gap-10 mb-20">
                    <div className="max-w-xl">
                        <div className="flex items-center gap-2 text-[var(--accent)] font-black text-xs uppercase tracking-[0.35em] mb-4">
                            <Star size={14} fill="currentColor" /> Verified Medical Elite
                        </div>
                        <h1 className="text-6xl md:text-7xl font-black text-[var(--text-main)] leading-none tracking-tighter mb-6 italic">
                            SPECIALIST <br />
                            <span className="text-[var(--text-muted)] opacity-30 not-italic">SYNCHRONIZATION</span>
                        </h1>
                        <p className="text-[var(--text-muted)] text-lg font-medium border-l-4 border-[var(--accent)] pl-8 opacity-80">
                            Direct low-latency access to the world's most advanced clinical minds.
                        </p>
                    </div>

                    <div className="relative w-full md:w-[450px] group">
                        <div className="absolute inset-0 bg-[var(--accent)]/10 blur-3xl rounded-full -z-10 group-focus-within:bg-[var(--accent)]/20 transition-all"></div>
                        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-[var(--text-muted)] w-5 h-5 group-focus-within:text-[var(--accent)] transition-colors" />
                        <input
                            type="text"
                            placeholder="Filter by specialty or name..."
                            className="w-full bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[1.5rem] py-5 pl-16 pr-8 text-[var(--text-main)] font-black text-xs uppercase tracking-widest focus:ring-2 focus:ring-[var(--accent)]/50 transition-all outline-none shadow-2xl backdrop-blur-3xl"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-[450px] bg-[var(--bg-accent)]/20 animate-pulse rounded-[3rem] border border-white/5" />
                        ))}
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
                        {doctors.map((doctor) => (
                            <div key={doctor._id} className="group p-0.5 rounded-[3.1rem] bg-gradient-to-br from-white/10 to-transparent hover:from-[var(--accent)]/40 transition-all duration-700 shadow-2xl">
                                <div className="bg-[var(--bg-card)] rounded-[3rem] p-8 h-full flex flex-col items-start relative overflow-hidden backdrop-blur-3xl">
                                    {/* Availability Badge */}
                                    <div className="absolute top-8 right-8 flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                                        <span className="text-[0.6rem] font-black text-emerald-500 uppercase tracking-widest">Active</span>
                                    </div>

                                    <div className="flex items-center gap-6 mb-10 w-full pt-4">
                                        <div className="relative">
                                            <div className="w-20 h-20 rounded-[1.8rem] bg-gradient-to-br from-[var(--accent)]/20 to-indigo-500/10 flex items-center justify-center border-2 border-[var(--accent)]/20 group-hover:scale-110 transition-transform duration-500 shadow-2xl">
                                                <User size={32} className="text-[var(--accent)]" />
                                            </div>
                                            <div className="absolute -bottom-2 -right-2 bg-[var(--bg-card)] p-1.5 rounded-xl border border-[var(--text-muted)]/10 text-[var(--accent)] shadow-xl">
                                                <Activity size={12} />
                                            </div>
                                        </div>
                                        <div>
                                            <h3 className="text-2xl font-black text-[var(--text-main)] italic tracking-tight mb-1 uppercase flex items-center gap-2">
                                                DR. {doctor.userId?.name?.split(' ').pop() || 'Specialist'} {doctor.isApproved && <ShieldCheck className="w-5 h-5 text-[var(--accent)] fill-[var(--accent)]/10" />}
                                            </h3>
                                            <span className="text-[0.6rem] font-black text-[var(--accent)] uppercase tracking-[0.2em] bg-[var(--accent)]/10 px-3 py-1 rounded-lg border border-[var(--accent)]/20">
                                                {doctor.specialty}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="w-full space-y-4 mb-20 px-2">
                                        <div className="flex items-center justify-between text-[var(--text-muted)] group-hover:text-[var(--text-main)] transition-colors">
                                            <div className="flex items-center gap-3 text-[0.65rem] font-black uppercase tracking-widest opacity-60">
                                                <MapPin className="w-4 h-4 text-[var(--accent)]" /> {doctor.location}
                                            </div>
                                            <span className="text-[0.55rem] font-black uppercase tracking-[0.2em] opacity-30 italic">Location</span>
                                        </div>
                                        <div className="flex items-center justify-between text-[var(--text-muted)] group-hover:text-[var(--text-main)] transition-colors">
                                            <div className="flex items-center gap-3 text-[0.65rem] font-black uppercase tracking-widest opacity-60">
                                                <Clock className="w-4 h-4 text-[var(--accent)]" /> {doctor.experience}+ Yr EXP
                                            </div>
                                            <span className="text-[0.55rem] font-black uppercase tracking-[0.2em] opacity-30 italic">Experience</span>
                                        </div>
                                        <div className="flex items-center justify-between text-[var(--text-muted)] group-hover:text-[var(--text-main)] transition-colors">
                                            <div className="flex items-center gap-3 text-[0.65rem] font-black uppercase tracking-widest opacity-60">
                                                <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" /> {doctor.rating || '4.9'} <span className="text-[10px] ml-1 tracking-tighter">(120 REVIEWS)</span>
                                            </div>
                                            <span className="text-[0.55rem] font-black uppercase tracking-[0.2em] opacity-30 italic">Network</span>
                                        </div>
                                    </div>

                                    <div className="mt-auto w-full pt-8 border-t border-white/5 flex items-center justify-between">
                                        <div>
                                            <span className="text-3xl font-black text-[var(--text-main)] tracking-tighter">${doctor.fees}</span>
                                            <span className="text-[var(--text-muted)] text-[0.6rem] font-black uppercase tracking-widest ml-2 opacity-30">/ SYNC</span>
                                        </div>
                                        <button
                                            onClick={() => setSelectedDoctor(doctor)}
                                            className="px-8 py-4 bg-[var(--text-main)] text-[var(--bg-page)] rounded-2xl font-black text-[0.6rem] uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-black/20"
                                        >
                                            Initialize
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Booking Modal */}
            {selectedDoctor && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 backdrop-blur-2xl bg-black/40 transition-all">
                    <div className="bg-[var(--bg-card)] border border-white/10 w-full max-w-lg rounded-[3rem] p-10 shadow-[0_0_100px_rgba(0,0,0,0.5)] animate-in zoom-in-95 duration-300 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--accent)]/5 rounded-full blur-3xl -mr-32 -mt-32"></div>

                        <div className="flex justify-between items-center mb-10 relative z-10">
                            <h2 className="text-2xl font-black text-[var(--text-main)] italic tracking-tighter uppercase">Protocol Booking</h2>
                            <button onClick={() => setSelectedDoctor(null)} className="p-3 hover:bg-white/5 rounded-2xl text-[var(--text-muted)] hover:text-red-400 transition-all">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        {bookingSuccess ? (
                            <div className="text-center py-16 relative z-10">
                                <div className="w-24 h-24 bg-emerald-500/20 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-inner">
                                    <CheckCircle className="text-emerald-500 w-12 h-12" />
                                </div>
                                <h3 className="text-3xl font-black text-[var(--text-main)] mb-3 tracking-tighter uppercase italic">Confirmed</h3>
                                <p className="text-[var(--text-muted)] font-bold text-sm opacity-60">System synchronization scheduled with Dr. {selectedDoctor.userId?.name}.</p>
                            </div>
                        ) : (
                            <div className="space-y-8 relative z-10">
                                <div className="flex items-center gap-6 p-6 bg-[var(--bg-accent)]/30 rounded-[2rem] border border-white/5 backdrop-blur-md">
                                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--accent)]/20 to-indigo-500/10 flex items-center justify-center border-2 border-[var(--accent)]/20 shadow-2xl">
                                        <User size={24} className="text-[var(--accent)]" />
                                    </div>
                                    <div>
                                        <div className="font-black text-[var(--text-main)] text-lg uppercase tracking-tight italic">
                                            DR. {selectedDoctor.userId?.name ? selectedDoctor.userId.name.split(' ').pop().toUpperCase() : 'SPECIALIST'}
                                        </div>
                                        <div className="text-[0.6rem] font-black text-[var(--accent)] uppercase tracking-[0.3em] mt-1">{selectedDoctor.specialty}</div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-4">
                                        <label className="block text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] ml-1 opacity-50">Orbit Date</label>
                                        <input
                                            type="date"
                                            onChange={(e) => setBookingDate(e.target.value)}
                                            className="w-full bg-[var(--bg-card)] border border-white/5 rounded-2xl px-6 py-4 text-[var(--text-main)] font-black uppercase tracking-widest text-[0.6rem] focus:ring-2 focus:ring-[var(--accent)]/50 outline-none transition-all shadow-2xl"
                                        />
                                    </div>
                                    <div className="space-y-4">
                                        <label className="block text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] ml-1 opacity-50">Sequence Urgency</label>
                                        <button
                                            onClick={() => setIsUrgent(!isUrgent)}
                                            className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 border transition-all ${isUrgent ? 'bg-red-500/20 border-red-500 text-red-500 shadow-[0_0_30px_rgba(239,68,68,0.2)]' : 'bg-[var(--bg-accent)]/40 border-white/5 text-[var(--text-muted)]'}`}
                                        >
                                            <AlertTriangle size={14} />
                                            <span className="text-[0.6rem] font-black uppercase tracking-widest">{isUrgent ? 'Urgent' : 'Routine'}</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <label className="block text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] ml-1 opacity-50">Consultation Protocol</label>
                                    <div className="grid grid-cols-2 gap-4">
                                        <button
                                            onClick={() => setConsultationType('video')}
                                            className={`py-4 rounded-2xl flex items-center justify-center gap-3 border transition-all ${consultationType === 'video' ? 'bg-[var(--accent)] border-[var(--accent)] text-white shadow-xl' : 'bg-[var(--bg-accent)]/40 border-white/5 text-[var(--text-muted)]'}`}
                                        >
                                            <Video size={14} />
                                            <span className="text-[0.6rem] font-black uppercase tracking-widest">Digital Sync</span>
                                        </button>
                                        <button
                                            onClick={() => setConsultationType('in-person')}
                                            className={`py-4 rounded-2xl flex items-center justify-center gap-3 border transition-all ${consultationType === 'in-person' ? 'bg-[var(--accent)] border-[var(--accent)] text-white shadow-xl' : 'bg-[var(--bg-accent)]/40 border-white/5 text-[var(--text-muted)]'}`}
                                        >
                                            <Users size={14} />
                                            <span className="text-[0.6rem] font-black uppercase tracking-widest">In-Person</span>
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-4 ml-1 opacity-50">Time Slot Assignment</label>
                                    <div className="grid grid-cols-3 gap-3">
                                        {['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'].map(slot => (
                                            <button
                                                key={slot}
                                                onClick={() => setBookingSlot(slot)}
                                                className={`py-3 rounded-xl text-[0.55rem] font-black uppercase tracking-[0.15em] border transition-all ${bookingSlot === slot
                                                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white shadow-lg'
                                                    : 'bg-[var(--bg-accent)]/20 border-white/5 text-[var(--text-muted)] hover:border-[var(--accent)]/30'
                                                    }`}
                                            >
                                                {slot}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <label className="block text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] ml-1 opacity-50">Clinical Context / Patient Notes</label>
                                    <textarea
                                        value={patientNotes}
                                        onChange={(e) => setPatientNotes(e.target.value)}
                                        placeholder="Enter primary symptoms, previous history, or specific concerns for the specialist..."
                                        className="w-full bg-[var(--bg-card)] border border-white/5 rounded-2xl px-6 py-4 text-[var(--text-main)] font-medium text-xs focus:ring-2 focus:ring-[var(--accent)]/50 outline-none transition-all shadow-2xl min-h-[100px] resize-none placeholder:text-[var(--text-muted)]/20"
                                    />
                                </div>

                                <button
                                    onClick={() => setShowPaymentModal(true)}
                                    className="w-full py-6 bg-[var(--accent)] text-white rounded-[1.5rem] font-black text-[0.7rem] uppercase tracking-[0.3em] hover:scale-[1.03] active:scale-95 transition-all shadow-2xl shadow-[var(--accent)]/30 mt-4 group flex items-center justify-center gap-4"
                                >
                                    <DollarSign className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                                    Authorize Payment (${selectedDoctor.fees})
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Mock Payment Modal */}
            {showPaymentModal && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 backdrop-blur-3xl bg-black/60">
                    <div className="bg-[var(--bg-card)] border border-white/10 w-full max-w-md rounded-[3rem] p-10 shadow-2xl animate-in fade-in zoom-in-95 duration-300">
                        <div className="flex justify-between items-center mb-8">
                            <h2 className="text-xl font-black uppercase italic tracking-tighter">Secure Gateway</h2>
                            <ShieldCheck className="text-emerald-500 w-6 h-6" />
                        </div>

                        <div className="space-y-6">
                            <div className="p-6 bg-[var(--bg-accent)]/30 rounded-2xl border border-white/5">
                                <div className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest mb-1">Transaction Amount</div>
                                <div className="text-3xl font-black text-[var(--accent)]">${selectedDoctor.fees}.00</div>
                            </div>

                            <div className="space-y-4">
                                <div className="grid grid-cols-1 gap-4">
                                    <input placeholder="CARD NUMBER" defaultValue="4242 4242 4242 4242" disabled className="w-full bg-[var(--bg-accent)]/20 border border-white/5 rounded-xl p-4 text-[0.6rem] font-black text-[var(--text-muted)] cursor-not-allowed" />
                                    <div className="grid grid-cols-2 gap-4">
                                        <input placeholder="MM/YY" defaultValue="12/26" disabled className="w-full bg-[var(--bg-accent)]/20 border border-white/5 rounded-xl p-4 text-[0.6rem] font-black text-[var(--text-muted)] cursor-not-allowed" />
                                        <input placeholder="CVC" defaultValue="***" disabled className="w-full bg-[var(--bg-accent)]/20 border border-white/5 rounded-xl p-4 text-[0.6rem] font-black text-[var(--text-muted)] cursor-not-allowed" />
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col gap-3 pt-4">
                                <button
                                    disabled={isPaying}
                                    onClick={async () => {
                                        setIsPaying(true);
                                        // Simulate network delay
                                        await new Promise(r => setTimeout(r, 1500));
                                        await handleBookAppointment();
                                        setIsPaying(false);
                                        setShowPaymentModal(false);
                                    }}
                                    className="w-full py-5 bg-[var(--accent)] text-white rounded-2xl font-black text-[0.65rem] uppercase tracking-[0.2em] shadow-xl hover:scale-105 transition-all flex items-center justify-center gap-3"
                                >
                                    {isPaying ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            Processing...
                                        </>
                                    ) : (
                                        <>Confirm & Sync</>
                                    )}
                                </button>
                                <button
                                    onClick={() => setShowPaymentModal(false)}
                                    className="w-full py-5 bg-transparent text-[var(--text-muted)] rounded-2xl font-black text-[0.65rem] uppercase tracking-[0.2em] hover:text-white transition-all"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DoctorSearch;
