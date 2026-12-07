import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api, { cachedGet, invalidateApiCache } from '../utils/api';
import {
    Calendar, Clock, User, CheckCircle,
    Video, TrendingUp, Users, DollarSign, Activity, Plus, Heart, Droplets, Thermometer, Zap
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import useStore from '../store/useStore';

const Dashboard = () => {
    const { user, token } = useStore();
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [healthProfile, setHealthProfile] = useState(null);
    const [showHealthModal, setShowHealthModal] = useState(false);

    useEffect(() => {
        if (!token) return;
        const controller = new AbortController();

        const fetchData = async () => {
            try {
                const [apptRes, healthRes] = await Promise.all([
                    cachedGet('/appointments', { ttlMs: 30000, signal: controller.signal }),
                    user?.role === 'patient'
                        ? cachedGet('/health', { ttlMs: 30000, signal: controller.signal })
                        : Promise.resolve({ data: null })
                ]);

                setAppointments(apptRes.data);
                if (healthRes.data) setHealthProfile(healthRes.data);
            } catch (error) {
                if (error.name !== 'AbortError' && error.name !== 'CanceledError') {
                    console.error('Error fetching dashboard data:', error);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchData();
        return () => controller.abort();
    }, [token, user?.role]);

    const handleUpdateStatus = async (id, status) => {
        try {
            await api.put(`/appointments/${id}/status`, { status });
            invalidateApiCache('/appointments');
            setAppointments((prev) => prev.map((app) => (app._id === id ? { ...app, status } : app)));
        } catch (error) {
            alert(error.response?.data?.message || 'Status update failed');
        }
    };

    const latestMetrics = useMemo(() => {
        const metrics = healthProfile?.metrics;
        if (!metrics?.length) return {};
        return metrics[metrics.length - 1] || {};
    }, [healthProfile]);

    const chartData = useMemo(() => {
        return healthProfile?.metrics ? healthProfile.metrics.slice(-10) : [];
    }, [healthProfile]);

    const stats = useMemo(() => {
        return user?.role === 'doctor' ? [
            { label: 'Total Patients', value: '120+', icon: <Users className="text-blue-400" />, bg: 'bg-blue-400/10' },
            { label: 'Appointments', value: appointments.length, icon: <Calendar className="text-purple-400" />, bg: 'bg-purple-400/10' },
            { label: 'Total Earnings', value: '$4,200', icon: <DollarSign className="text-emerald-400" />, bg: 'bg-emerald-400/10' },
            { label: 'Rating', value: '4.9', icon: <TrendingUp className="text-orange-400" />, bg: 'bg-orange-400/10' }
        ] : [
            { label: 'Blood Pressure', value: latestMetrics.bloodPressure?.systolic ? `${latestMetrics.bloodPressure.systolic}/${latestMetrics.bloodPressure.diastolic}` : '---', icon: <Activity className="text-rose-400" />, bg: 'bg-rose-400/10' },
            { label: 'Blood Sugar', value: latestMetrics.bloodSugar ? `${latestMetrics.bloodSugar} mg/dL` : '---', icon: <Droplets className="text-amber-400" />, bg: 'bg-amber-400/10' },
            { label: 'Heart Rate', value: latestMetrics.heartRate ? `${latestMetrics.heartRate} bpm` : '---', icon: <Heart className="text-rose-500" />, bg: 'bg-rose-500/10' },
            { label: 'Testosterone', value: latestMetrics.testosterone ? `${latestMetrics.testosterone} ng/dL` : '---', icon: <Zap className="text-purple-400" />, bg: 'bg-purple-400/10' }
        ];
    }, [user?.role, appointments.length, latestMetrics]);

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 transition-colors duration-300">
            <Navbar />

            <main className="pt-40 pb-20 px-4 md:px-8 max-w-[1400px] mx-auto">
                {/* Header Section */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
                    <div>
                        <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-sm uppercase tracking-tighter mb-2">
                            <span className="w-8 h-[2px] bg-[var(--accent)]" />
                            Command Center
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black tracking-tight text-[var(--text-main)]">
                            Welcome, {user?.name?.split(' ')[0]}
                        </h1>
                        <p className="text-[var(--text-muted)] mt-2 text-lg">
                            System status: <span className="text-emerald-500 font-bold">Optimal</span> • Last sync: Just now
                        </p>
                    </div>

                    <div className="flex gap-3 items-center">
                        <div className="flex -space-x-3">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="w-10 h-10 rounded-full border-2 border-[var(--bg-page)] bg-gradient-to-br from-[var(--accent)]/20 to-indigo-500/10 flex items-center justify-center">
                                    <User size={16} className="text-[var(--accent)]" />
                                </div>
                            ))}
                        </div>
                        <div className="pl-4 border-l border-[var(--border-color)]">
                            <div className="text-xs font-bold text-[var(--text-muted)] uppercase">Active Care Team</div>
                            <div className="text-sm font-black text-[var(--text-main)]">3 Specialists Online</div>
                        </div>
                    </div>
                </header>

                {/* Bento Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Primary Focus: Appointments */}
                    <article className="lg:col-span-2 lg:row-span-2 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden group min-h-[500px]">
                        <div className="relative z-10 h-full flex flex-col">
                            <div className="flex justify-between items-center mb-8">
                                <h2 className="text-2xl font-black flex items-center gap-3">
                                    <div className="p-2 bg-[var(--accent)]/10 rounded-xl text-[var(--accent)]">
                                        <Calendar className="w-6 h-6" />
                                    </div>
                                    Consultations
                                </h2>
                                <button
                                    onClick={() => navigate('/doctors')}
                                    className="px-5 py-2.5 bg-[var(--bg-accent)]/60 hover:bg-[var(--accent)] hover:text-[var(--accent-text)] rounded-xl text-[0.65rem] font-black uppercase tracking-widest transition-all"
                                >
                                    Book Specialist
                                </button>
                            </div>

                            <div className="flex-1 space-y-4 overflow-y-auto custom-scrollbar pr-2">
                                {loading ? (
                                    [1, 2, 3].map((i) => <div key={i} className="h-24 bg-[var(--bg-accent)]/25 animate-pulse rounded-3xl" />)
                                ) : appointments.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-center pb-12">
                                        <div className="w-24 h-24 bg-[var(--bg-accent)]/30 rounded-[2rem] flex items-center justify-center mb-6">
                                            <Calendar className="w-10 h-10 text-[var(--text-muted)]" />
                                        </div>
                                        <p className="text-[var(--text-muted)] font-bold text-lg">No sessions today.</p>
                                    </div>
                                ) : (
                                    appointments.map((app) => (
                                        <div key={app._id} className="p-6 bg-[var(--bg-accent)]/25 border border-[var(--border-color)] rounded-[2rem] hover:border-[var(--accent)]/40 transition-all flex items-center justify-between group/item">
                                            <div className="flex items-center gap-5">
                                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--accent)]/15 to-indigo-500/10 flex items-center justify-center border border-[var(--border-color)] shadow-sm group-hover/item:scale-105 transition-transform">
                                                    <User size={24} className="text-[var(--accent)]" />
                                                </div>
                                                <div>
                                                    <h4 className="font-black text-lg text-[var(--text-main)]">
                                                        {user?.role === 'patient' ? (app.doctorId?.userId?.name?.toLowerCase().startsWith('dr.') ? app.doctorId?.userId?.name : `Dr. ${app.doctorId?.userId?.name}`) : app.patientId?.name}
                                                    </h4>
                                                    <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] mt-1.5 font-black uppercase tracking-widest opacity-80">
                                                        <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-[var(--accent)]" /> {app.slot}</span>
                                                        <span className="w-1.5 h-1.5 bg-[var(--text-muted)]/30 rounded-full" />
                                                        <span>{new Date(app.date).toLocaleDateString()}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                {app.status === 'scheduled' && app.meetingLink && (
                                                    <a href={app.meetingLink} target="_blank" rel="noreferrer" className="p-4 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl shadow-xl shadow-[var(--accent)]/30 hover:scale-110 active:scale-95 transition-all">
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
                            <div key={i} className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 shadow-xl flex flex-col justify-between hover:translate-y-[-6px] transition-all group relative overflow-hidden">
                                <div className="absolute bottom-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                                    {React.cloneElement(stat.icon, { size: 80 })}
                                </div>
                                <div className="flex justify-between items-start relative z-10">
                                    <div className={`p-4 rounded-2xl ${stat.bg} shadow-inner`}>{stat.icon}</div>
                                    <TrendingUp size={16} className="text-emerald-500 opacity-70" />
                                </div>
                                <div className="mt-8 relative z-10">
                                    <div className="text-4xl font-black text-[var(--text-main)] mb-1 tracking-tighter leading-none">{stat.value}</div>
                                    <div className="text-[0.6rem] text-[var(--text-muted)] font-black uppercase tracking-[0.2em] opacity-70">
                                        {stat.label}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Vitality Analytics (Wide) */}
                    <article className="lg:col-span-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden group">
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
                                    className="px-6 py-3 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl text-[0.65rem] font-black hover:scale-105 transition-all uppercase tracking-widest flex items-center gap-2 shadow-lg"
                                >
                                    <Plus size={16} /> Add Reading
                                </button>
                                <div className="px-5 py-3 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl">
                                    <span className="text-xs font-black text-emerald-500 uppercase tracking-widest">
                                        {chartData.length > 0 ? 'Sync Active' : 'No Data'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="h-[300px] w-full">
                            {chartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData}>
                                        <defs>
                                            <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.12)" />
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
                                                borderColor: 'var(--border-color)',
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
                                            isAnimationActive={false}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] opacity-60 bg-[var(--bg-accent)]/15 rounded-3xl border border-dashed border-[var(--border-color)]">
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
                                <div key={i} className="bg-[var(--bg-accent)]/25 p-5 rounded-3xl border border-[var(--border-color)]">
                                    <span className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest block mb-2">{p.label}</span>
                                    <span className="text-xl font-black text-[var(--text-main)] italic">{p.value}</span>
                                </div>
                            ))}
                        </div>
                    </article>

                    {/* Integrated Profile Card (Tall) */}
                    <article className="lg:row-span-1 bg-gradient-to-br from-[var(--bg-card)] via-[var(--bg-card)] to-[var(--bg-accent)] border border-[var(--border-color)] rounded-[2.5rem] p-1 shadow-2xl group">
                        <div className="bg-[var(--bg-card)] h-full rounded-[2.4rem] p-8 flex flex-col justify-between items-center text-center relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-[var(--accent)]/15 to-transparent" />

                            <div className="relative mt-4">
                                <div className="w-28 h-28 rounded-[2.5rem] bg-[var(--accent)] flex items-center justify-center text-4xl font-black text-[var(--accent-text)] shadow-2xl relative z-10 rotate-3 group-hover:rotate-0 transition-transform">
                                    {user?.name?.[0] || 'U'}
                                </div>
                                <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-emerald-500 border-4 border-[var(--bg-card)] rounded-2xl z-20 shadow-lg" />
                            </div>

                            <div className="mt-8 mb-8 relative z-10">
                                <h3 className="text-2xl font-black text-[var(--text-main)] line-clamp-1">{user?.name}</h3>
                                <div className="inline-block mt-3 px-5 py-2 bg-[var(--accent)]/15 text-[var(--text-main)] rounded-full text-[0.6rem] font-black uppercase tracking-[0.25em] border border-[var(--border-color)] shadow-sm">
                                    {user?.role} NODE
                                </div>
                            </div>

                            <div className="w-full space-y-4 mb-8 bg-[var(--bg-accent)]/30 p-5 rounded-3xl border border-[var(--border-color)]">
                                {[
                                    { l: 'Network', v: 'Verified' },
                                    { l: 'Sync', v: 'Real-time' },
                                    { l: 'Encryption', v: 'AES-256' }
                                ].map((row, i) => (
                                    <div key={i} className="flex justify-between items-center py-1.5 border-b border-[var(--border-color)]/40 last:border-0">
                                        <span className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-wider opacity-70">{row.l}</span>
                                        <span className="text-[0.65rem] font-black text-[var(--text-main)] italic">{row.v}</span>
                                    </div>
                                ))}
                            </div>

                            <button
                                onClick={() => navigate('/ai-check')}
                                className="w-full py-4 bg-[var(--text-main)] text-[var(--bg-page)] rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:scale-[1.02] active:scale-95 transition-all shadow-2xl"
                            >
                                AI DIAGNOSTICS
                            </button>
                        </div>
                    </article>
                </div>
            </main>

            {/* Health Modal */}
            {showHealthModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[var(--bg-card)] border border-[var(--border-color)] w-full max-w-lg rounded-[3rem] p-8 sm:p-10 relative shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
                        <h2 className="text-3xl font-black mb-8 flex items-center gap-4">
                            <div className="p-3 bg-[var(--accent)]/15 rounded-2xl text-[var(--accent)]">
                                <Activity size={24} />
                            </div>
                            Add Health Record
                        </h2>

                        <form onSubmit={async (e) => {
                            e.preventDefault();
                            const formData = new FormData(e.target);
                            const num = (key, parser = (v) => parseInt(v, 10)) => {
                                const raw = formData.get(key);
                                return raw ? parser(raw) : undefined;
                            };

                            const systolic = num('systolic');
                            const diastolic = num('diastolic');
                            const payload = {
                                bloodPressure: (systolic || diastolic) ? { systolic, diastolic } : undefined,
                                bloodSugar: num('bloodSugar'),
                                heartRate: num('heartRate'),
                                testosterone: num('testosterone'),
                                weight: num('weight', parseFloat),
                                height: num('height', parseFloat),
                                oxygenLevel: num('oxygenLevel'),
                                bodyTemperature: num('temp', parseFloat)
                            };

                            if (Object.values(payload).every((v) => v === undefined)) {
                                alert('Please enter at least one reading.');
                                return;
                            }

                            try {
                                const res = await api.post('/health', payload);
                                invalidateApiCache('/health');
                                setHealthProfile(res.data);
                                setShowHealthModal(false);
                            } catch (err) {
                                alert(err.response?.data?.message || 'Failed to sync. Check inputs.');
                            }
                        }} className="space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] ml-2">BP Systolic</label>
                                    <input name="systolic" type="number" placeholder="120" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-4 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] ml-2">BP Diastolic</label>
                                    <input name="diastolic" type="number" placeholder="80" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-4 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] ml-2">Blood Sugar</label>
                                    <input name="bloodSugar" type="number" placeholder="95" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-4 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] ml-2">Heart Rate</label>
                                    <input name="heartRate" type="number" placeholder="72" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-4 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] ml-2">Oxygen Level %</label>
                                    <input name="oxygenLevel" type="number" placeholder="98" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-4 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] ml-2">Body Temp °C</label>
                                    <input name="temp" type="number" step="0.1" placeholder="36.6" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-4 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <input name="testosterone" type="number" placeholder="T-Level" className="bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-4" />
                                <input name="weight" type="number" step="0.1" placeholder="Weight" className="bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-4" />
                                <input name="height" type="number" step="0.1" placeholder="Height" className="bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-4" />
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button type="button" onClick={() => setShowHealthModal(false)} className="flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest border border-[var(--border-color)] hover:bg-[var(--bg-accent)] transition-all">Cancel</button>
                                <button type="submit" className="flex-[2] py-4 bg-[var(--text-main)] text-[var(--bg-page)] rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-[1.02] transition-all shadow-xl">Sync to Node</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
