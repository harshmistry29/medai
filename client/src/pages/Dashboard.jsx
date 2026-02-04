import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import axios from 'axios';
import {
    Calendar, Clock, User, FileText, CheckCircle,
    XCircle, Video, TrendingUp, Users, DollarSign, Activity
} from 'lucide-react';
import useStore from '../store/useStore';

const Dashboard = () => {
    const { user, token } = useStore();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);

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

    const handleUpdateStatus = async (id, status) => {
        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
            await axios.put(`${API_URL}/appointments/${id}/status`,
                { status },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setAppointments(appointments.map(app => app._id === id ? { ...app, status } : app));
        } catch (error) {
            alert('Status update failed');
        }
    };

    const stats = user?.role === 'doctor' ? [
        { label: 'Total Patients', value: '120+', icon: <Users className="text-blue-400" />, bg: 'bg-blue-400/10' },
        { label: 'Appointments', value: appointments.length, icon: <Calendar className="text-purple-400" />, bg: 'bg-purple-400/10' },
        { label: 'Total Earnings', value: '$4,200', icon: <DollarSign className="text-emerald-400" />, bg: 'bg-emerald-400/10' },
        { label: 'Rating', value: '4.9', icon: <TrendingUp className="text-orange-400" />, bg: 'bg-orange-400/10' }
    ] : [
        { label: 'Past Visits', value: appointments.filter(a => a.status === 'completed').length, icon: <Calendar className="text-blue-400" />, bg: 'bg-blue-400/10' },
        { label: 'Active Reports', value: '4', icon: <FileText className="text-purple-400" />, bg: 'bg-purple-400/10' },
        { label: 'Health Score', value: '88%', icon: <TrendingUp className="text-emerald-400" />, bg: 'bg-emerald-400/10' },
        { label: 'Next Appt', value: 'Tomorrow', icon: <Clock className="text-orange-400" />, bg: 'bg-orange-400/10' }
    ];

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 transition-colors duration-300">
            <Navbar />

            <main className="pt-48 pb-20 px-4 md:px-8 max-w-[1400px] mx-auto">
                {/* Header Section */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
                    <div>
                        <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-sm uppercase tracking-tighter mb-2">
                            <span className="w-8 h-[2px] bg-[var(--accent)]"></span>
                            Command Center
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black tracking-tight text-[var(--text-main)]">
                            Welcome, {user?.name?.split(' ')[0]}
                        </h1>
                        <p className="text-[var(--text-muted)] mt-2 text-lg">
                            System status: <span className="text-emerald-500 font-bold">Optimal</span> • Last sync: Just now
                        </p>
                    </div>

                    <div className="flex gap-3">
                        <div className="flex -space-x-3">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="w-10 h-10 rounded-full border-2 border-[var(--bg-page)] bg-[var(--bg-accent)] overflow-hidden">
                                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i + 10}`} alt="" />
                                </div>
                            ))}
                        </div>
                        <div className="pl-4 border-l border-[var(--text-muted)]/20">
                            <div className="text-xs font-bold text-[var(--text-muted)] uppercase">Active Care Team</div>
                            <div className="text-sm font-black text-[var(--text-main)]">3 Specialists Online</div>
                        </div>
                    </div>
                </header>

                {/* Optimized Bento Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

                    {/* Primary Focus: Appointments (Large) */}
                    <article className="lg:col-span-2 lg:row-span-2 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden group min-h-[500px]">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--accent)]/5 rounded-full -mr-32 -mt-32 blur-3xl group-hover:bg-[var(--accent)]/10 transition-colors"></div>

                        <div className="relative z-10 h-full flex flex-col">
                            <div className="flex justify-between items-center mb-8">
                                <h2 className="text-2xl font-black flex items-center gap-3">
                                    <div className="p-2 bg-[var(--accent)]/10 rounded-xl text-[var(--accent)]">
                                        <Calendar className="w-6 h-6" />
                                    </div>
                                    Consultations
                                </h2>
                                <button className="px-5 py-2.5 bg-[var(--bg-accent)]/40 hover:bg-[var(--accent)] hover:text-white rounded-xl text-[0.65rem] font-black uppercase tracking-widest transition-all">
                                    Full Schedule
                                </button>
                            </div>

                            <div className="flex-1 space-y-4 overflow-y-auto custom-scrollbar pr-2">
                                {loading ? (
                                    [1, 2, 3].map(i => <div key={i} className="h-24 bg-[var(--bg-accent)]/20 animate-pulse rounded-3xl" />)
                                ) : appointments.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-center pb-12">
                                        <div className="w-24 h-24 bg-[var(--bg-accent)]/30 rounded-[2rem] flex items-center justify-center mb-6">
                                            <Calendar className="w-10 h-10 text-[var(--text-muted)]" />
                                        </div>
                                        <p className="text-[var(--text-muted)] font-bold text-lg">No sessions today.</p>
                                    </div>
                                ) : (
                                    appointments.map((app) => (
                                        <div key={app._id} className="p-6 bg-[var(--bg-accent)]/20 border border-[var(--text-muted)]/5 rounded-[2rem] hover:border-[var(--accent)]/30 transition-all flex items-center justify-between group/item">
                                            <div className="flex items-center gap-5">
                                                <div className="w-16 h-16 rounded-2xl bg-[var(--bg-card)] overflow-hidden border border-[var(--text-muted)]/10 shadow-sm relative group-hover/item:scale-105 transition-transform">
                                                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.role === 'patient' ? app.doctorId?.userId?.name : app.patientId?.name}`} alt="" />
                                                </div>
                                                <div>
                                                    <h4 className="font-black text-lg text-[var(--text-main)]">
                                                        {user?.role === 'patient' ? `Dr. ${app.doctorId?.userId?.name}` : app.patientId?.name}
                                                    </h4>
                                                    <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] mt-1.5 font-black uppercase tracking-widest opacity-70">
                                                        <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-[var(--accent)]" /> {app.slot}</span>
                                                        <span className="w-1.5 h-1.5 bg-[var(--text-muted)]/20 rounded-full"></span>
                                                        <span>{new Date(app.date).toLocaleDateString()}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex gap-3">
                                                {app.status === 'scheduled' && (
                                                    <a href={app.meetingLink} target="_blank" rel="noreferrer" className="p-4 bg-[var(--accent)] text-white rounded-2xl shadow-xl shadow-[var(--accent)]/30 hover:scale-110 active:scale-95 transition-all">
                                                        <Video className="w-5 h-5" />
                                                    </a>
                                                )}
                                                {user?.role === 'doctor' && app.status === 'scheduled' && (
                                                    <button onClick={() => handleUpdateStatus(app._id, 'completed')} className="p-4 bg-emerald-500 text-white rounded-2xl shadow-xl shadow-emerald-500/30 hover:scale-110 transition-all">
                                                        <CheckCircle className="w-5 h-5" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </article>

                    {/* Stats Blocks (2x2 on LG) */}
                    <div className="lg:col-span-2 grid grid-cols-2 gap-6">
                        {stats.map((stat, i) => (
                            <div key={i} className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2.5rem] p-8 shadow-xl flex flex-col justify-between hover:translate-y-[-6px] transition-all group relative overflow-hidden">
                                <div className="absolute bottom-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                                    {React.cloneElement(stat.icon, { size: 80 })}
                                </div>
                                <div className="flex justify-between items-start relative z-10">
                                    <div className={`p-4 rounded-2xl ${stat.bg} text-[var(--accent)] shadow-inner`}>{stat.icon}</div>
                                    <TrendingUp size={16} className="text-emerald-500 opacity-60" />
                                </div>
                                <div className="mt-8 relative z-10">
                                    <div className="text-4xl font-black text-[var(--text-main)] mb-1 tracking-tighter leading-none">{stat.value}</div>
                                    <div className="text-[0.6rem] text-[var(--text-muted)] font-black uppercase tracking-[0.2em] opacity-60">
                                        {stat.label}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Secondary Row */}

                    {/* Vitality Hub (Wide) */}
                    <article className="lg:col-span-3 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden group">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
                            <div>
                                <h2 className="text-2xl font-black flex items-center gap-3">
                                    <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-500">
                                        <TrendingUp className="w-6 h-6" />
                                    </div>
                                    Performance Analytics
                                </h2>
                                <p className="text-[var(--text-muted)] text-sm font-medium mt-1">Real-time physiological data synthesis.</p>
                            </div>
                            <div className="px-5 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                                <span className="text-xs font-black text-emerald-500 uppercase tracking-widest">+12.4% Optimal</span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                            {[
                                { label: 'Metabolism', val: 84, color: 'from-orange-500 to-red-500', icon: <Activity size={16} /> },
                                { label: 'Circadian', val: 72, color: 'from-indigo-500 to-purple-500', icon: <Clock size={16} /> },
                                { label: 'Neurological', val: 91, color: 'from-emerald-500 to-[var(--accent)]', icon: <CheckCircle size={16} /> }
                            ].map((p, i) => (
                                <div key={i} className="space-y-4">
                                    <div className="flex justify-between items-center text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-[0.1em]">
                                        <span className="flex items-center gap-2">{p.icon} {p.label}</span>
                                        <span className="text-[var(--text-main)]">{p.val}%</span>
                                    </div>
                                    <div className="h-2.5 bg-[var(--bg-accent)] rounded-full overflow-hidden shadow-inner p-[2px]">
                                        <div className={`h-full rounded-full bg-gradient-to-r ${p.color} w-0 group-hover:w-[${p.val}%] transition-all duration-1000 ease-out`} style={{ width: `${p.val}%` }}></div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between p-6 bg-[var(--bg-accent)]/30 rounded-3xl border border-[var(--text-muted)]/10 backdrop-blur-sm gap-4">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-500 border border-emerald-500/20 shadow-lg">
                                    <CheckCircle size={24} />
                                </div>
                                <div>
                                    <span className="text-sm font-black text-[var(--text-main)] block uppercase tracking-tight">System Threshold Reached</span>
                                    <span className="text-xs font-bold text-[var(--text-muted)]">Your daily synchronization is 94% complete.</span>
                                </div>
                            </div>
                            <button className="px-6 py-3 bg-[var(--text-main)] text-[var(--bg-page)] text-[0.65rem] font-black rounded-xl hover:scale-105 active:scale-95 transition-all uppercase tracking-widest">
                                Expand Wellness
                            </button>
                        </div>
                    </article>

                    {/* Integrated Profile Card (Tall) */}
                    <article className="lg:row-span-1 bg-gradient-to-br from-[var(--bg-card)] via-[var(--bg-card)] to-[var(--bg-accent)] border border-[var(--text-muted)]/10 rounded-[2.5rem] p-1 shadow-2xl group">
                        <div className="bg-[var(--bg-card)] h-full rounded-[2.4rem] p-8 flex flex-col justify-between items-center text-center relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-[var(--accent)]/10 to-transparent"></div>

                            <div className="relative mt-4">
                                <div className="w-28 h-28 rounded-[2.5rem] bg-[var(--accent)] flex items-center justify-center text-4xl font-black text-white shadow-2xl relative z-10 rotate-3 group-hover:rotate-0 transition-transform">
                                    {user?.name?.[0]}
                                </div>
                                <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-emerald-500 border-4 border-[var(--bg-card)] rounded-2xl z-20 shadow-lg"></div>
                                <div className="absolute inset-0 bg-[var(--accent)]/20 blur-2xl rounded-full scale-110 -z-10"></div>
                            </div>

                            <div className="mt-8 mb-10 relative z-10">
                                <h3 className="text-2xl font-black text-[var(--text-main)] line-clamp-1">{user?.name}</h3>
                                <div className="inline-block mt-3 px-5 py-2 bg-[var(--accent)]/10 text-[var(--accent)] rounded-full text-[0.6rem] font-black uppercase tracking-[0.25em] border border-[var(--accent)]/20 shadow-sm">
                                    {user?.role} NODE
                                </div>
                            </div>

                            <div className="w-full space-y-4 mb-8 bg-[var(--bg-accent)]/30 p-5 rounded-3xl border border-[var(--text-muted)]/5">
                                {[
                                    { l: 'Network', v: 'Verified' },
                                    { l: 'Latency', v: '14ms' },
                                    { l: 'Encryption', v: 'AES-256' }
                                ].map((row, i) => (
                                    <div key={i} className="flex justify-between items-center py-1.5 border-b border-[var(--text-muted)]/10 last:border-0">
                                        <span className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-wider opacity-60">{row.l}</span>
                                        <span className="text-[0.65rem] font-black text-[var(--text-main)] italic">{row.v}</span>
                                    </div>
                                ))}
                            </div>

                            <button className="w-full py-4.5 bg-[var(--text-main)] text-[var(--bg-page)] rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:scale-[1.02] active:scale-95 transition-all shadow-2xl shadow-black/20">
                                PROTOCOL SETTINGS
                            </button>
                        </div>
                    </article>
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
