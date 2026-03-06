import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import axios from 'axios';
import {
    Calendar, Clock, User, FileText, CheckCircle,
    XCircle, Video, TrendingUp, Users, DollarSign, Activity, Plus, Heart, Droplets, Thermometer, Zap
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    LineChart, Line
} from 'recharts';
import useStore from '../store/useStore';

const Dashboard = () => {
    const { user, token } = useStore();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [healthProfile, setHealthProfile] = useState(null);
    const [healthLoading, setHealthLoading] = useState(true);
    const [showHealthModal, setShowHealthModal] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
                const headers = { Authorization: `Bearer ${token}` };

                const [apptRes, healthRes] = await Promise.all([
                    axios.get(`${API_URL}/appointments`, { headers }),
                    user?.role === 'patient' ? axios.get(`${API_URL}/health`, { headers }) : Promise.resolve({ data: null })
                ]);

                setAppointments(apptRes.data);
                if (healthRes.data) setHealthProfile(healthRes.data);
            } catch (error) {
                console.error('Error fetching dashboard data:', error);
            } finally {
                setLoading(false);
                setHealthLoading(false);
            }
        };
        if (token) fetchData();
    }, [token, user]);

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

    const latestMetrics = healthProfile?.metrics?.[healthProfile.metrics.length - 1] || {};

    const stats = user?.role === 'doctor' ? [
        { label: 'Total Patients', value: '120+', icon: <Users className="text-blue-400" />, bg: 'bg-blue-400/10' },
        { label: 'Appointments', value: appointments.length, icon: <Calendar className="text-purple-400" />, bg: 'bg-purple-400/10' },
        { label: 'Total Earnings', value: '$4,200', icon: <DollarSign className="text-emerald-400" />, bg: 'bg-emerald-400/10' },
        { label: 'Rating', value: '4.9', icon: <TrendingUp className="text-orange-400" />, bg: 'bg-orange-400/10' }
    ] : [
        { label: 'Blood Pressure', value: latestMetrics.bloodPressure ? `${latestMetrics.bloodPressure.systolic}/${latestMetrics.bloodPressure.diastolic}` : '---', icon: <Activity className="text-rose-400" />, bg: 'bg-rose-400/10' },
        { label: 'Blood Sugar', value: latestMetrics.bloodSugar ? `${latestMetrics.bloodSugar} mg/dL` : '---', icon: <Droplets className="text-amber-400" />, bg: 'bg-amber-400/10' },
        { label: 'Heart Rate', value: latestMetrics.heartRate ? `${latestMetrics.heartRate} bpm` : '---', icon: <Heart className="text-rose-500" />, bg: 'bg-rose-500/10' },
        { label: 'Testosterone', value: latestMetrics.testosterone ? `${latestMetrics.testosterone} ng/dL` : '---', icon: <Zap className="text-purple-400" />, bg: 'bg-purple-400/10' }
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
                                <div key={i} className="w-10 h-10 rounded-full border-2 border-[var(--bg-page)] bg-gradient-to-br from-[var(--accent)]/20 to-indigo-500/10 flex items-center justify-center">
                                    <User size={16} className="text-[var(--accent)]" />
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
                                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--accent)]/10 to-indigo-500/5 flex items-center justify-center border border-[var(--text-muted)]/10 shadow-sm relative group-hover/item:scale-105 transition-transform">
                                                    <User size={24} className="text-[var(--accent)]" />
                                                </div>
                                                <div>
                                                    <h4 className="font-black text-lg text-[var(--text-main)]">
                                                        {user?.role === 'patient' ? (app.doctorId?.userId?.name?.toLowerCase().startsWith('dr.') ? app.doctorId?.userId?.name : `Dr. ${app.doctorId?.userId?.name}`) : app.patientId?.name}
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

                    {/* Vitality Analytics (Wide) */}
                    <article className="lg:col-span-3 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden group">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
                            <div>
                                <h2 className="text-2xl font-black flex items-center gap-3">
                                    <div className="p-2 bg-rose-500/10 rounded-xl text-rose-500">
                                        <TrendingUp className="w-6 h-6" />
                                    </div>
                                    Health Analytics
                                </h2>
                                <p className="text-[var(--text-muted)] text-sm font-medium mt-1">Real-time physiological data synthesis.</p>
                            </div>
                            <div className="flex gap-4">
                                <button
                                    onClick={() => setShowHealthModal(true)}
                                    className="px-6 py-3 bg-[var(--accent)] text-white rounded-2xl text-[0.65rem] font-black hover:scale-105 transition-all uppercase tracking-widest flex items-center gap-2"
                                >
                                    <Plus size={16} /> Add Reading
                                </button>
                                <div className="px-5 py-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
                                    <span className="text-xs font-black text-emerald-500 uppercase tracking-widest">
                                        {healthProfile?.metrics?.length > 0 ? 'Sync Active' : 'No Data'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="h-[300px] w-full">
                            {healthProfile?.metrics?.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={healthProfile.metrics.slice(-10)}>
                                        <defs>
                                            <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                        <XAxis
                                            dataKey="date"
                                            tickFormatter={(str) => new Date(str).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                                            stroke="var(--text-muted)"
                                            fontSize={10}
                                            tickLine={false}
                                            axisLine={false}
                                        />
                                        <YAxis
                                            stroke="var(--text-muted)"
                                            fontSize={10}
                                            tickLine={false}
                                            axisLine={false}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: 'var(--bg-card)',
                                                borderColor: 'rgba(255,255,255,0.1)',
                                                borderRadius: '1rem',
                                                fontSize: '12px'
                                            }}
                                            itemStyle={{ color: 'var(--accent)' }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="bloodSugar"
                                            stroke="var(--accent)"
                                            fillOpacity={1}
                                            fill="url(#colorValue)"
                                            strokeWidth={3}
                                            animationDuration={1500}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] opacity-50 bg-[var(--bg-accent)]/10 rounded-3xl border border-dashed border-[var(--text-muted)]/20">
                                    <Activity size={48} className="mb-4" />
                                    <p className="font-bold">Enter your first health reading to unlock analytics.</p>
                                </div>
                            )}
                        </div>

                        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-6">
                            {[
                                { label: 'BMI', value: healthProfile?.latestBMI || 'N/A', icon: <Activity size={16} /> },
                                { label: 'O2 Level', value: latestMetrics.oxygenLevel ? `${latestMetrics.oxygenLevel}%` : 'N/A', icon: <Zap size={16} /> },
                                { label: 'Temp', value: latestMetrics.bodyTemperature ? `${latestMetrics.bodyTemperature}°C` : 'N/A', icon: <Thermometer size={16} /> },
                                { label: 'Weight', value: latestMetrics.weight ? `${latestMetrics.weight}kg` : 'N/A', icon: <Activity size={16} /> }
                            ].map((p, i) => (
                                <div key={i} className="bg-[var(--bg-accent)]/20 p-5 rounded-3xl border border-[var(--text-muted)]/5">
                                    <span className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest block mb-2">{p.label}</span>
                                    <span className="text-xl font-black text-[var(--text-main)] italic">{p.value}</span>
                                </div>
                            ))}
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
            {/* Health Modal */}
            {showHealthModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
                    <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 w-full max-w-lg rounded-[3rem] p-10 relative shadow-2xl">
                        <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                            <div className="p-3 bg-[var(--accent)]/10 rounded-2xl text-[var(--accent)]">
                                <Activity size={24} />
                            </div>
                            Add Health Record
                        </h2>

                        <form onSubmit={async (e) => {
                            e.preventDefault();
                            const formData = new FormData(e.target);
                            const data = {
                                bloodPressure: {
                                    systolic: parseInt(formData.get('systolic')),
                                    diastolic: parseInt(formData.get('diastolic'))
                                },
                                bloodSugar: parseInt(formData.get('bloodSugar')),
                                heartRate: parseInt(formData.get('heartRate')),
                                testosterone: parseInt(formData.get('testosterone')),
                                weight: parseInt(formData.get('weight')),
                                height: parseInt(formData.get('height')),
                                oxygenLevel: parseInt(formData.get('oxygenLevel')),
                                bodyTemperature: parseFloat(formData.get('temp'))
                            };

                            try {
                                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
                                const res = await axios.post(`${API_URL}/health`, data, {
                                    headers: { Authorization: `Bearer ${token}` }
                                });
                                setHealthProfile(res.data);
                                setShowHealthModal(false);
                            } catch (error) {
                                alert('Failed to sync. Check inputs.');
                            }
                        }} className="space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] ml-2">BP Systolic</label>
                                    <input name="systolic" placeholder="120" required className="w-full bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-2xl p-4 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] ml-2">BP Diastolic</label>
                                    <input name="diastolic" placeholder="80" required className="w-full bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-2xl p-4 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] ml-2">Blood Sugar</label>
                                    <input name="bloodSugar" placeholder="95" required className="w-full bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-2xl p-4 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] ml-2">Heart Rate</label>
                                    <input name="heartRate" placeholder="72" required className="w-full bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-2xl p-4 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] ml-2">Oxygen Level %</label>
                                    <input name="oxygenLevel" placeholder="98" required className="w-full bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-2xl p-4 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] ml-2">Body Temp °C</label>
                                    <input name="temp" step="0.1" placeholder="36.6" required className="w-full bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-2xl p-4 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <input name="testosterone" placeholder="T-Level" className="bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-2xl p-4" />
                                <input name="weight" placeholder="Weight" required className="bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-2xl p-4" />
                                <input name="height" placeholder="Height" required className="bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-2xl p-4" />
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button type="button" onClick={() => setShowHealthModal(false)} className="flex-1 py-4.5 rounded-2xl font-black text-xs uppercase tracking-widest border border-[var(--text-muted)]/10 hover:bg-[var(--bg-accent)] transition-all">Cancel</button>
                                <button type="submit" className="flex-[2] py-4.5 bg-[var(--text-main)] text-[var(--bg-page)] rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-[1.02] transition-all shadow-xl">Sync to Node</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
