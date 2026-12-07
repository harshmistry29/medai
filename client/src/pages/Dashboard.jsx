import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api, { cachedGet, invalidateApiCache } from '../utils/api';
import {
    Calendar, Clock, User, CheckCircle,
    Video, TrendingUp, Users, DollarSign, Activity, Plus, Heart, Droplets, Zap, Stethoscope, Dumbbell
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
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 transition-colors duration-200">
            <Navbar />

            <main className="pt-28 pb-16 px-4 md:px-8 max-w-[1400px] mx-auto">
                {/* Header Section */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">
                    <div>
                        <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-xs uppercase tracking-widest mb-2">
                            <span className="w-6 h-[2px] bg-[var(--accent)]"></span>
                            Health Dashboard
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black tracking-tight text-[var(--text-main)]">
                            Welcome, {user?.name?.split(' ')[0]}
                        </h1>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={() => navigate('/ai-check')}
                            className="px-5 py-3 bg-[var(--bg-card)] border border-[var(--text-muted)]/15 rounded-2xl text-xs font-black uppercase tracking-wider hover:border-[var(--accent)] transition-colors flex items-center gap-2"
                        >
                            <Stethoscope size={15} className="text-[var(--accent)]" /> Symptom Check
                        </button>
                        <button
                            onClick={() => navigate('/doctors')}
                            className="px-5 py-3 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl text-xs font-black uppercase tracking-wider hover:opacity-90 transition-opacity flex items-center gap-2 shadow-lg shadow-[var(--accent)]/20"
                        >
                            <Plus size={15} /> Book Doctor
                        </button>
                    </div>
                </header>

                {/* Bento Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Appointments */}
                    <article className="lg:col-span-2 lg:row-span-2 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2rem] p-7 shadow-xl flex flex-col min-h-[440px]">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-black flex items-center gap-3">
                                <div className="p-2 bg-[var(--accent)]/10 rounded-xl text-[var(--accent)]">
                                    <Calendar className="w-5 h-5" />
                                </div>
                                Consultations
                            </h2>
                            <button
                                onClick={() => navigate('/doctors')}
                                className="px-4 py-2 bg-[var(--bg-accent)]/50 hover:bg-[var(--accent)] hover:text-[var(--accent-text)] rounded-xl text-[0.65rem] font-black uppercase tracking-widest transition-colors"
                            >
                                Schedule New
                            </button>
                        </div>

                        <div className="flex-1 space-y-3 overflow-y-auto custom-scrollbar pr-1">
                            {loading ? (
                                [1, 2, 3].map((i) => <div key={i} className="h-20 bg-[var(--bg-accent)]/25 animate-pulse rounded-2xl" />)
                            ) : appointments.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-center py-10">
                                    <div className="w-16 h-16 bg-[var(--bg-accent)]/30 rounded-2xl flex items-center justify-center mb-4">
                                        <Calendar className="w-8 h-8 text-[var(--text-muted)]" />
                                    </div>
                                    <p className="text-[var(--text-muted)] font-bold">No consultations scheduled.</p>
                                </div>
                            ) : (
                                appointments.map((app) => (
                                    <div key={app._id} className="p-5 bg-[var(--bg-accent)]/25 border border-[var(--text-muted)]/10 rounded-2xl hover:border-[var(--accent)]/30 transition-colors flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center border border-[var(--text-muted)]/10">
                                                <User size={20} className="text-[var(--accent)]" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-base text-[var(--text-main)]">
                                                    {user?.role === 'patient' ? (app.doctorId?.userId?.name?.toLowerCase().startsWith('dr.') ? app.doctorId?.userId?.name : `Dr. ${app.doctorId?.userId?.name}`) : app.patientId?.name}
                                                </h4>
                                                <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] mt-1 font-bold uppercase tracking-wider">
                                                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[var(--accent)]" /> {app.slot}</span>
                                                    <span>•</span>
                                                    <span>{new Date(app.date).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[var(--bg-card)] text-[var(--text-muted)]">
                                                {app.status}
                                            </span>
                                            {app.status === 'scheduled' && app.meetingLink && (
                                                <a href={app.meetingLink} target="_blank" rel="noreferrer" className="p-3 bg-[var(--accent)] text-[var(--accent-text)] rounded-xl shadow-md hover:opacity-90 transition-opacity">
                                                    <Video className="w-4 h-4" />
                                                </a>
                                            )}
                                            {user?.role === 'doctor' && app.status === 'scheduled' && (
                                                <button onClick={() => handleUpdateStatus(app._id, 'completed')} className="p-3 bg-emerald-500 text-white rounded-xl shadow-md hover:opacity-90 transition-opacity">
                                                    <CheckCircle className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </article>

                    {/* Vital Stat Cards */}
                    <div className="lg:col-span-2 grid grid-cols-2 gap-5">
                        {stats.map((stat, i) => (
                            <div key={i} className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2rem] p-6 shadow-lg flex flex-col justify-between hover:-translate-y-1 transition-transform">
                                <div className="flex justify-between items-start">
                                    <div className={`p-3 rounded-xl ${stat.bg}`}>{stat.icon}</div>
                                    <TrendingUp size={16} className="text-emerald-500 opacity-60" />
                                </div>
                                <div className="mt-6">
                                    <div className="text-3xl font-black text-[var(--text-main)] mb-1 tracking-tight leading-none">{stat.value}</div>
                                    <div className="text-[0.65rem] text-[var(--text-muted)] font-black uppercase tracking-widest opacity-70">
                                        {stat.label}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Health Analytics */}
                    <article className="lg:col-span-3 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2rem] p-7 shadow-xl">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                            <div>
                                <h2 className="text-xl font-black flex items-center gap-3">
                                    <div className="p-2 bg-rose-500/10 rounded-xl text-rose-500">
                                        <TrendingUp className="w-5 h-5" />
                                    </div>
                                    Health Analytics
                                </h2>
                                <p className="text-[var(--text-muted)] text-sm font-medium mt-1">Recent physiological trends.</p>
                            </div>
                            <button
                                onClick={() => setShowHealthModal(true)}
                                className="px-5 py-2.5 bg-[var(--accent)] text-[var(--accent-text)] rounded-xl text-xs font-black hover:opacity-90 transition-opacity uppercase tracking-wider flex items-center gap-2"
                            >
                                <Plus size={15} /> Add Reading
                            </button>
                        </div>

                        <div className="h-[260px] w-full">
                            {chartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData}>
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
                                            isAnimationActive={false}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] opacity-60 bg-[var(--bg-accent)]/15 rounded-2xl border border-dashed border-[var(--text-muted)]/20">
                                    <Activity size={40} className="mb-3" />
                                    <p className="font-bold text-sm">Log your first health reading to see trends.</p>
                                </div>
                            )}
                        </div>

                        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
                            {[
                                { label: 'BMI', value: healthProfile?.latestBMI || 'N/A' },
                                { label: 'O2 Level', value: latestMetrics.oxygenLevel ? `${latestMetrics.oxygenLevel}%` : 'N/A' },
                                { label: 'Temp', value: latestMetrics.bodyTemperature ? `${latestMetrics.bodyTemperature}°C` : 'N/A' },
                                { label: 'Weight', value: latestMetrics.weight ? `${latestMetrics.weight}kg` : 'N/A' }
                            ].map((p, i) => (
                                <div key={i} className="bg-[var(--bg-accent)]/25 p-4 rounded-2xl border border-[var(--text-muted)]/10">
                                    <span className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest block mb-1">{p.label}</span>
                                    <span className="text-lg font-black text-[var(--text-main)] italic">{p.value}</span>
                                </div>
                            ))}
                        </div>
                    </article>

                    {/* Quick Shortcuts Profile Card */}
                    <article className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2rem] p-7 shadow-xl flex flex-col justify-between items-center text-center">
                        <div className="flex flex-col items-center">
                            <div className="w-20 h-20 rounded-3xl bg-[var(--accent)] flex items-center justify-center text-3xl font-black text-[var(--accent-text)] shadow-lg mb-4">
                                {user?.name?.[0] || 'U'}
                            </div>
                            <h3 className="text-xl font-black text-[var(--text-main)] line-clamp-1">{user?.name}</h3>
                            <div className="mt-2 px-4 py-1 bg-[var(--accent)]/15 text-[var(--text-main)] rounded-full text-[0.6rem] font-black uppercase tracking-widest border border-[var(--border-color)]">
                                {user?.role}
                            </div>
                        </div>

                        <div className="w-full space-y-2.5 mt-6">
                            <button
                                onClick={() => navigate('/wellness')}
                                className="w-full py-3 bg-[var(--bg-accent)]/50 hover:bg-[var(--accent)] hover:text-[var(--accent-text)] rounded-xl font-black text-[0.65rem] uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
                            >
                                <Dumbbell size={14} /> Wellness Hub
                            </button>
                            <button
                                onClick={() => navigate('/ai-check')}
                                className="w-full py-3 bg-[var(--text-main)] text-[var(--bg-page)] rounded-xl font-black text-[0.65rem] uppercase tracking-wider hover:opacity-90 transition-opacity"
                            >
                                Run AI Check
                            </button>
                        </div>
                    </article>
                </div>
            </main>

            {/* Health Modal */}
            {showHealthModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/15 w-full max-w-lg rounded-3xl p-8 relative shadow-2xl">
                        <h2 className="text-2xl font-black mb-6 flex items-center gap-3">
                            <div className="p-2.5 bg-[var(--accent)]/10 rounded-xl text-[var(--accent)]">
                                <Activity size={20} />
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
                        }} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[0.65rem] font-black uppercase text-[var(--text-muted)] ml-1">BP Systolic</label>
                                    <input name="systolic" type="number" placeholder="120" className="w-full mt-1 bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div>
                                    <label className="text-[0.65rem] font-black uppercase text-[var(--text-muted)] ml-1">BP Diastolic</label>
                                    <input name="diastolic" type="number" placeholder="80" className="w-full mt-1 bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[0.65rem] font-black uppercase text-[var(--text-muted)] ml-1">Blood Sugar</label>
                                    <input name="bloodSugar" type="number" placeholder="95" className="w-full mt-1 bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div>
                                    <label className="text-[0.65rem] font-black uppercase text-[var(--text-muted)] ml-1">Heart Rate</label>
                                    <input name="heartRate" type="number" placeholder="72" className="w-full mt-1 bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[0.65rem] font-black uppercase text-[var(--text-muted)] ml-1">Oxygen Level %</label>
                                    <input name="oxygenLevel" type="number" placeholder="98" className="w-full mt-1 bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div>
                                    <label className="text-[0.65rem] font-black uppercase text-[var(--text-muted)] ml-1">Body Temp °C</label>
                                    <input name="temp" type="number" step="0.1" placeholder="36.6" className="w-full mt-1 bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <input name="testosterone" type="number" placeholder="T-Level" className="bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-xl p-3.5" />
                                <input name="weight" type="number" step="0.1" placeholder="Weight (kg)" className="bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-xl p-3.5" />
                                <input name="height" type="number" step="0.1" placeholder="Height (cm)" className="bg-[var(--bg-accent)]/40 border border-[var(--text-muted)]/10 rounded-xl p-3.5" />
                            </div>

                            <div className="flex gap-3 pt-3">
                                <button type="button" onClick={() => setShowHealthModal(false)} className="flex-1 py-3.5 rounded-xl font-black text-xs uppercase tracking-widest border border-[var(--text-muted)]/15 hover:bg-[var(--bg-accent)] transition-colors">Cancel</button>
                                <button type="submit" className="flex-[2] py-3.5 bg-[var(--text-main)] text-[var(--bg-page)] rounded-xl font-black text-xs uppercase tracking-widest hover:opacity-90 transition-opacity shadow-lg">Save Record</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
