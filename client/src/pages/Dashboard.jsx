import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import axios from 'axios';
import {
    Calendar, Clock, User, FileText, CheckCircle,
    XCircle, Video, TrendingUp, Users, DollarSign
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
    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 transition-colors duration-300">
            <Navbar />

            <main className="pt-32 pb-20 px-4 md:px-8 max-w-[1400px] mx-auto">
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

                {/* Bento Grid Layout */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 lg:grid-rows-4 gap-6 h-auto lg:h-[900px]">

                    {/* Main Appointments Card - Large */}
                    <article className="lg:col-span-2 lg:row-span-3 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--accent)]/5 rounded-full -mr-32 -mt-32 blur-3xl group-hover:bg-[var(--accent)]/10 transition-colors"></div>

                        <div className="relative z-10 h-full flex flex-col">
                            <div className="flex justify-between items-center mb-8">
                                <h2 className="text-2xl font-black flex items-center gap-3">
                                    <Calendar className="w-6 h-6 text-[var(--accent)]" />
                                    Upcoming Consultations
                                </h2>
                                <button className="px-4 py-2 bg-[var(--bg-accent)]/50 hover:bg-[var(--accent)] hover:text-white rounded-xl text-xs font-bold transition-all">
                                    SEE ALL
                                </button>
                            </div>

                            <div className="flex-1 space-y-4 overflow-y-auto custom-scrollbar pr-2">
                                {loading ? (
                                    [1, 2, 3].map(i => <div key={i} className="h-24 bg-[var(--bg-accent)]/20 animate-pulse rounded-3xl" />)
                                ) : appointments.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-center pb-12">
                                        <div className="w-20 h-20 bg-[var(--bg-accent)]/30 rounded-full flex items-center justify-center mb-4">
                                            <Calendar className="w-8 h-8 text-[var(--text-muted)]" />
                                        </div>
                                        <p className="text-[var(--text-muted)] font-medium">Your schedule is clear for today.</p>
                                    </div>
                                ) : (
                                    appointments.map((app) => (
                                        <div key={app._id} className="p-5 bg-[var(--bg-accent)]/20 border border-[var(--text-muted)]/5 rounded-3xl hover:border-[var(--accent)]/30 transition-all flex items-center justify-between group/item">
                                            <div className="flex items-center gap-4">
                                                <div className="w-14 h-14 rounded-2xl bg-[var(--bg-card)] overflow-hidden border border-[var(--text-muted)]/10">
                                                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.role === 'patient' ? app.doctorId?.userId?.name : app.patientId?.name}`} alt="" />
                                                </div>
                                                <div>
                                                    <h4 className="font-black text-[var(--text-main)]">
                                                        {user?.role === 'patient' ? `Dr. ${app.doctorId?.userId?.name}` : app.patientId?.name}
                                                    </h4>
                                                    <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] mt-1 font-bold uppercase tracking-tight">
                                                        <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {app.slot}</span>
                                                        <span className="w-1 h-1 bg-[var(--text-muted)] rounded-full"></span>
                                                        <span>{new Date(app.date).toLocaleDateString()}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                {app.status === 'scheduled' && (
                                                    <a href={app.meetingLink} target="_blank" rel="noreferrer" className="p-3 bg-[var(--accent)] text-white rounded-2xl shadow-lg shadow-[var(--accent)]/20 hover:scale-110 active:scale-95 transition-all">
                                                        <Video className="w-5 h-5" />
                                                    </a>
                                                )}
                                                {user?.role === 'doctor' && app.status === 'scheduled' && (
                                                    <button onClick={() => handleUpdateStatus(app._id, 'completed')} className="p-3 bg-emerald-500 text-white rounded-2xl shadow-lg shadow-emerald-500/20 hover:scale-110 transition-all">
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

                    {/* Quick Stats - Grid of 4 small cards */}
                    {stats.map((stat, i) => (
                        <div key={i} className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2rem] p-6 shadow-xl flex flex-col justify-between hover:translate-y-[-5px] transition-all group">
                            <div className="flex justify-between items-start">
                                <div className={`p-4 rounded-2xl ${stat.bg} group-hover:scale-110 transition-transform`}>{stat.icon}</div>
                                <span className="text-[var(--text-muted)] hover:text-[var(--accent)]"><TrendingUp size={16} /></span>
                            </div>
                            <div className="mt-4">
                                <div className="text-3xl font-black text-[var(--text-main)] mb-1 tracking-tighter">{stat.value}</div>
                                <div className="text-xs text-[var(--text-muted)] font-black uppercase tracking-widest opacity-60 relative">
                                    {stat.label}
                                    <div className="absolute bottom-[-4px] left-0 w-4 h-[2px] bg-[var(--accent)]"></div>
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Wellness Progress - Wide Card */}
                    <article className="lg:col-span-2 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden group">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-black flex items-center gap-2">
                                <TrendingUp className="text-[var(--accent)]" />
                                Health Vitality Index
                            </h2>
                            <span className="text-xs font-black text-emerald-500 bg-emerald-500/10 px-3 py-1 rounded-full uppercase tracking-tighter">+12.5% this week</span>
                        </div>

                        <div className="grid grid-cols-3 gap-6">
                            {[
                                { label: 'Activity', val: 84, color: 'bg-orange-500' },
                                { label: 'Nutrition', val: 72, color: 'bg-emerald-500' },
                                { label: 'Mental', val: 91, color: 'bg-[var(--accent)]' }
                            ].map((p, i) => (
                                <div key={i} className="space-y-3">
                                    <div className="flex justify-between text-xs font-black text-[var(--text-muted)] uppercase">
                                        <span>{p.label}</span>
                                        <span>{p.val}%</span>
                                    </div>
                                    <div className="h-2 bg-[var(--bg-accent)] rounded-full overflow-hidden">
                                        <div className={`h-full ${p.color} w-0 group-hover:w-[${p.val}%] transition-all duration-1000 ease-out`} style={{ width: `${p.val}%` }}></div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-8 flex items-center justify-between p-4 bg-[var(--bg-accent)]/30 rounded-2xl border border-[var(--text-muted)]/5">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500"><CheckCircle size={20} /></div>
                                <span className="text-sm font-bold text-[var(--text-main)]">Daily goals almost complete!</span>
                            </div>
                            <button className="text-xs font-black text-[var(--accent)] hover:underline uppercase tracking-tighter">Open Wellness</button>
                        </div>
                    </article>

                    {/* Profile & Settings - Vertical Tall Card */}
                    <article className="lg:row-span-2 bg-gradient-to-br from-[var(--bg-card)] to-[var(--bg-accent)] border border-[var(--text-muted)]/10 rounded-[2.5rem] p-8 shadow-2xl flex flex-col justify-between items-center text-center">
                        <div className="relative mb-6">
                            <div className="w-24 h-24 rounded-[2rem] bg-[var(--accent)] flex items-center justify-center text-4xl font-black text-white shadow-2xl rotate-3">
                                {user?.name?.[0]}
                            </div>
                            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-emerald-500 border-4 border-[var(--bg-card)] rounded-full"></div>
                        </div>

                        <div className="mb-8">
                            <h3 className="text-2xl font-black text-[var(--text-main)] line-clamp-1">{user?.name}</h3>
                            <div className="inline-block mt-2 px-4 py-1.5 bg-[var(--accent)]/10 text-[var(--accent)] rounded-full text-[0.65rem] font-black uppercase tracking-[0.2em]">
                                Verified {user?.role}
                            </div>
                        </div>

                        <div className="w-full space-y-3 mb-8">
                            {[
                                { l: 'Status', v: 'Active' },
                                { l: 'Region', v: 'North America' },
                                { l: 'Trust', v: '99.9%' }
                            ].map((row, i) => (
                                <div key={i} className="flex justify-between items-center py-2 border-b border-[var(--text-muted)]/5 last:border-0">
                                    <span className="text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-wider">{row.l}</span>
                                    <span className="text-xs font-bold text-[var(--text-main)]">{row.v}</span>
                                </div>
                            ))}
                        </div>

                        <button className="w-full py-4 bg-[var(--text-main)] text-[var(--bg-page)] rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl">
                            System Settings
                        </button>
                    </article>

                    {/* Timeline Area (for patient) */}
                    {user?.role === 'patient' && (
                        <article className="lg:col-span-1 lg:row-span-1 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2rem] p-6 shadow-xl overflow-hidden relative group">
                            <div className="flex items-center gap-2 mb-4">
                                <FileText size={18} className="text-[var(--accent)]" />
                                <h4 className="text-sm font-black uppercase tracking-tight text-[var(--text-main)]">Medical Logs</h4>
                            </div>
                            <div className="space-y-4">
                                {['Common Flu', 'Seasonal Allergy'].map((d, i) => (
                                    <div key={i} className="flex items-center gap-3">
                                        <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full"></div>
                                        <span className="text-xs font-bold text-[var(--text-muted)]">{d}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="absolute bottom-4 right-4 opacity-10 group-hover:opacity-30 transition-opacity">
                                <Clock size={48} />
                            </div>
                        </article>
                    )}
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
