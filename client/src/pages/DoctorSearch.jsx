import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import axios from 'axios';
import { Search, MapPin, Star, Clock, Calendar, CheckCircle, X } from 'lucide-react';
import useStore from '../store/useStore';

const DoctorSearch = () => {
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [bookingDate, setBookingDate] = useState('');
    const [bookingSlot, setBookingSlot] = useState('');
    const [bookingSuccess, setBookingSuccess] = useState(false);
    const { token, user } = useStore();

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
                    slot: bookingSlot
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setBookingSuccess(true);
            setTimeout(() => {
                setBookingSuccess(false);
                setSelectedDoctor(null);
            }, 3000);
        } catch (error) {
            alert('Booking failed. Please try again.');
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-200">
            <Navbar />
            <div className="pt-32 pb-20 px-6 max-w-7xl mx-auto">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
                    <div>
                        <h1 className="text-4xl font-bold text-white mb-2">Find a Specialist</h1>
                        <p className="text-slate-400">Book appointments with top-rated doctors in your area.</p>
                    </div>
                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Search by specialty or name..."
                            className="w-full bg-slate-900 border border-white/10 rounded-2xl py-4 pl-12 pr-6 text-white focus:ring-2 focus:ring-blue-500 transition-all"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3].map(i => <div key={i} className="h-64 bg-slate-900 animate-pulse rounded-3xl" />)}
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {doctors.map((doctor) => (
                            <div key={doctor._id} className="bg-slate-900/50 border border-white/5 rounded-3xl p-6 hover:border-blue-500/30 transition-all group">
                                <div className="flex items-start gap-4 mb-6">
                                    <div className="w-16 h-16 rounded-2xl bg-slate-800 overflow-hidden">
                                        <img
                                            src={doctor.userId.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${doctor.userId.name}`}
                                            alt={doctor.userId.name}
                                        />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-white group-hover:text-blue-400 transition-colors">Dr. {doctor.userId.name}</h3>
                                        <div className="flex items-center gap-2 text-blue-400 text-sm font-medium mt-1">
                                            <CheckCircle className="w-4 h-4" /> {doctor.specialty}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-3 mb-6">
                                    <div className="flex items-center gap-2 text-slate-400 text-sm">
                                        <MapPin className="w-4 h-4" /> {doctor.location}
                                    </div>
                                    <div className="flex items-center gap-2 text-slate-400 text-sm">
                                        <Clock className="w-4 h-4" /> {doctor.experience}+ Years Experience
                                    </div>
                                    <div className="flex items-center gap-2 text-slate-400 text-sm">
                                        <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" /> {doctor.rating || '4.9'} (120+ Reviews)
                                    </div>
                                </div>

                                <div className="flex items-center justify-between pt-4 border-t border-white/5">
                                    <div className="text-white font-bold text-lg">${doctor.fees} <span className="text-slate-500 text-sm font-normal">/ session</span></div>
                                    <button
                                        onClick={() => setSelectedDoctor(doctor)}
                                        className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all"
                                    >
                                        Book Now
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Booking Modal */}
                {selectedDoctor && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 backdrop-blur-sm bg-slate-950/60 transition-all">
                        <div className="bg-slate-900 border border-white/10 w-full max-w-lg rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
                            <div className="flex justify-between items-center mb-8">
                                <h2 className="text-2xl font-bold text-white">Book Appointment</h2>
                                <button onClick={() => setSelectedDoctor(null)} className="p-2 hover:bg-white/10 rounded-full text-slate-400 transition-colors">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            {bookingSuccess ? (
                                <div className="text-center py-12">
                                    <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                                        <CheckCircle className="text-emerald-500 w-10 h-10" />
                                    </div>
                                    <h3 className="text-2xl font-bold text-white mb-2">Booking Success!</h3>
                                    <p className="text-slate-400 font-medium">Your appointment with Dr. {selectedDoctor.userId.name} is confirmed.</p>
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    <div className="flex items-center gap-4 p-4 bg-slate-800/50 rounded-2xl">
                                        <img
                                            src={selectedDoctor.userId.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedDoctor.userId.name}`}
                                            className="w-12 h-12 rounded-xl"
                                            alt=""
                                        />
                                        <div>
                                            <div className="font-bold text-white">Dr. {selectedDoctor.userId.name}</div>
                                            <div className="text-sm text-slate-400">{selectedDoctor.specialty}</div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-slate-400 mb-2">Select Date</label>
                                        <input
                                            type="date"
                                            onChange={(e) => setBookingDate(e.target.value)}
                                            className="w-full bg-slate-800 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-slate-400 mb-2">Select Time Slot</label>
                                        <div className="grid grid-cols-3 gap-2">
                                            {['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'].map(slot => (
                                                <button
                                                    key={slot}
                                                    onClick={() => setBookingSlot(slot)}
                                                    className={`py-2 rounded-xl text-sm font-medium border transition-all ${bookingSlot === slot
                                                        ? 'bg-blue-600 border-blue-600 text-white'
                                                        : 'bg-slate-800 border-white/5 text-slate-400 hover:border-blue-500/50'
                                                        }`}
                                                >
                                                    {slot}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <button
                                        onClick={handleBookAppointment}
                                        className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold transition-all shadow-lg shadow-blue-600/25"
                                    >
                                        Confirm Booking
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DoctorSearch;
