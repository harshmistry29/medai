import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import axios from 'axios';
import { Calendar, Clock, User, MessageSquare, CheckCircle, XCircle, Activity, ChevronRight, AlertTriangle, Video } from 'lucide-react';
import useStore from '../store/useStore';

const DoctorDashboard = () => {
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const { token, user } = useStore();

    useEffect(() => {
        const fetchAppointments = async () => {
            try {
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
                const { data } = await axios.get(`${API_URL}/appointments`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setAppointments(data);
            } catch (error) {
                console.error('Error fetching appointments:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchAppointments();
    }, [token]);

    const handleStatusUpdate = async (id, status) => {
        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
            await axios.put(`${API_URL}/appointments/${id}/status`, { status }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setAppointments(appointments.map(app => app._id === id ? { ...app, status } : app));
        } catch (error) {
            alert('Failed to update status');
        }
    };

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 font-inter transition-colors duration-300">
            <Navbar />

            <div className="pt-48 pb-20 px-6 max-w-7xl mx-auto">
                <div className="mb-12">
                    <div className="flex items-center gap-3 text-[var(--accent)] font-black text-xs uppercase tracking-[0.4em] mb-4">
                        <Activity size={14} /> Clinical Control Center
                    </div>
                    <h1 className="text-5xl md:text-6xl font-black text-[var(--text-main)] tracking-tighter uppercase italic leading-none">
                        MY <span className="text-[var(--text-muted)] opacity-30">APPOINTMENTS</span>
                    </h1>
                </div>

                {loading ? (
                    <div className="space-y-4">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-32 bg-[var(--bg-accent)]/20 animate-pulse rounded-3xl" />
                        ))}
                    </div>
                ) : (
                    <div className="grid gap-6">
                        {appointments.length > 0 ? (
                            appointments.map((app) => (
                                <div key={app._id} className="group bg-[var(--bg-card)] border border-white/5 rounded-[2.5rem] p-8 shadow-2xl hover:border-[var(--accent)]/20 transition-all backdrop-blur-3xl relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--accent)]/5 rounded-full blur-3xl -mr-16 -mt-16"></div>

                                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 relative z-10">
                                        <div className="flex items-center gap-6">
                                            <div className="w-16 h-16 rounded-2xl bg-[var(--bg-accent)] flex items-center justify-center font-black text-xl text-[var(--accent)] border border-[var(--accent)]/20 shadow-xl uppercase">
                                                {app.patientId?.name?.[0] || 'P'}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-3 mb-1">
                                                    <h3 className="text-xl font-black text-[var(--text-main)] uppercase tracking-tight italic">{app.patientId?.name || 'Unknown Patient'}</h3>
                                                    {app.isUrgent && (
                                                        <span className="px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-500 text-[8px] font-black uppercase tracking-widest rounded-full animate-pulse flex items-center gap-2">
                                                            <AlertTriangle size={10} /> Urgent
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex flex-wrap gap-4 mt-2">
                                                    <div className="flex items-center gap-2 text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-widest">
                                                        <Calendar size={12} className="text-[var(--accent)]" /> {new Date(app.date).toLocaleDateString()}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-widest">
                                                        <Clock size={12} className="text-[var(--accent)]" /> {app.slot}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-widest">
                                                        <Activity size={12} className="text-[var(--accent)]" /> {app.consultationType}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="w-full md:w-auto flex flex-col items-end gap-3">
                                            <div className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-[0.2em] border ${app.status === 'scheduled' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' :
                                                app.status === 'pending' ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' :
                                                    'bg-red-500/10 border-red-500/20 text-red-500'
                                                }`}>
                                                {app.status}
                                            </div>
                                            <div className="flex gap-2">
                                                {app.status === 'pending' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleStatusUpdate(app._id, 'scheduled')}
                                                            className="p-3 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-500 hover:text-white border border-emerald-500/20 rounded-2xl transition-all shadow-xl shadow-emerald-500/10"
                                                        >
                                                            <CheckCircle size={18} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleStatusUpdate(app._id, 'cancelled')}
                                                            className="p-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white border border-red-500/20 rounded-2xl transition-all shadow-xl shadow-red-500/10"
                                                        >
                                                            <XCircle size={18} />
                                                        </button>
                                                    </>
                                                )}
                                                {app.status === 'scheduled' && app.meetingLink && (
                                                    <a
                                                        href={app.meetingLink}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-3 bg-blue-500/10 hover:bg-blue-500 text-blue-500 hover:text-white border border-blue-500/20 rounded-2xl transition-all shadow-xl shadow-blue-500/10 flex items-center justify-center transform hover:scale-105"
                                                        title="Join Video Session"
                                                    >
                                                        <Video size={18} />
                                                    </a>
                                                )}
                                                <button className="p-3 bg-[var(--bg-accent)] text-[var(--text-muted)] border border-white/5 rounded-2xl hover:text-[var(--accent)] transition-all">
                                                    <MessageSquare size={18} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {app.patientNotes && (
                                        <div className="mt-8 pt-8 border-t border-white/5 relative z-10 animate-in slide-in-from-top-4">
                                            <div className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest mb-3 opacity-50">Patient Notes & Context</div>
                                            <p className="text-sm font-medium text-[var(--text-main)] bg-[var(--bg-accent)]/30 p-6 rounded-2xl italic border-l-4 border-[var(--accent)]">
                                                "{app.patientNotes}"
                                            </p>
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-40 bg-[var(--bg-card)] border-2 border-dashed border-white/5 rounded-[3rem]">
                                <Activity size={48} className="mx-auto text-[var(--text-muted)] opacity-20 mb-6" />
                                <h3 className="text-2xl font-black text-[var(--text-muted)] opacity-30 uppercase tracking-tighter italic">No Clinical Sessions Scheduled</h3>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default DoctorDashboard;
