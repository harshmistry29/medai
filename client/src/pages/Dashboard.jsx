import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api, { cachedGet, invalidateApiCache } from '../utils/api';
import {
    Calendar, Clock, User, CheckCircle, XCircle,
    Video, TrendingUp, Activity, Plus, Heart, Droplets, Thermometer, Zap, Brain, Apple, FileDown
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import useStore from '../store/useStore';

const CHART_METRICS = [
    { id: 'bloodSugar', label: 'Blood Sugar (mg/dL)' },
    { id: 'heartRate', label: 'Heart Rate (bpm)' },
    { id: 'weight', label: 'Weight (kg)' },
    { id: 'oxygenLevel', label: 'SpO2 (%)' }
];

const STATUS_BADGE = {
    pending: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
    scheduled: 'bg-blue-500/15 text-blue-500 border-blue-500/30',
    completed: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
    cancelled: 'bg-red-500/15 text-red-500 border-red-500/30'
};

const formatDoctorTitle = (name) => {
    const clean = String(name || 'Specialist').trim();
    return /^dr\.?\s+/i.test(clean) ? clean : `Dr. ${clean}`;
};

const Dashboard = () => {
    const { user, token } = useStore();
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [healthProfile, setHealthProfile] = useState(null);
    const [showHealthModal, setShowHealthModal] = useState(false);
    const [selectedChartMetric, setSelectedChartMetric] = useState('bloodSugar');
    const [feedback, setFeedback] = useState(null);
    const [modalError, setModalError] = useState(null);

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

                setAppointments(Array.isArray(apptRes.data) ? apptRes.data : []);
                if (healthRes.data) setHealthProfile(healthRes.data);
            } catch (error) {
                if (error.name !== 'AbortError' && error.name !== 'CanceledError') {
                    setFeedback({ type: 'error', text: error.response?.data?.message || 'Failed to sync dashboard data.' });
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
        setFeedback(null);
        try {
            await api.put(`/appointments/${id}/status`, { status });
            invalidateApiCache('/appointments');
            setAppointments((prev) => prev.map((app) => (app._id === id ? { ...app, status } : app)));
            setFeedback({ type: 'success', text: `Appointment marked ${status}.` });
        } catch (error) {
            setFeedback({ type: 'error', text: error.response?.data?.message || 'Status update failed.' });
        }
    };

    const handleDownloadPrescription = async (app) => {
        if (!app?.prescription) return;
        const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
            import('jspdf'),
            import('jspdf-autotable')
        ]);

        const doc = new jsPDF();
        doc.setFillColor(37, 99, 235);
        doc.rect(0, 0, 210, 38, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.text('MEDAI DIGITAL PRESCRIPTION', 20, 22);
        doc.setFontSize(10);
        doc.text(`Issued: ${new Date(app.prescription.issuedAt || app.updatedAt || Date.now()).toLocaleString()}`, 20, 30);

        doc.setTextColor(40, 40, 40);
        doc.setFontSize(11);
        doc.text(`Patient: ${user?.name || 'Patient'}`, 20, 52);
        doc.text(`Doctor: ${formatDoctorTitle(app.doctorId?.userId?.name)} (${app.doctorId?.specialty || 'General'})`, 20, 60);
        doc.text(`Consultation Date: ${new Date(app.date).toLocaleDateString()} • ${app.slot}`, 20, 68);
        doc.text(`Diagnosis: ${app.prescription.diagnosis || 'See advice below'}`, 20, 78, { maxWidth: 170 });

        const meds = (app.prescription.medicines || []).map((m) => [m.name || '', m.dosage || '', m.duration || '']);
        if (meds.length > 0) {
            autoTable(doc, {
                startY: 92,
                head: [['Medicine', 'Dosage', 'Duration']],
                body: meds,
                headStyles: { fillColor: [37, 99, 235] },
                theme: 'grid'
            });
        }

        const afterTableY = meds.length > 0 ? (doc.lastAutoTable?.finalY || 120) + 12 : 98;
        if (app.prescription.advice) {
            doc.setFontSize(11);
            doc.text('Advice:', 20, afterTableY);
            doc.setFontSize(10);
            doc.text(app.prescription.advice, 20, afterTableY + 8, { maxWidth: 170 });
        }
        if (app.prescription.followUpDate) {
            doc.setFontSize(10);
            doc.text(`Follow-up Date: ${app.prescription.followUpDate}`, 20, afterTableY + 32);
        }

        doc.save(`MedAI_Prescription_${app._id.slice(-6)}.pdf`);
    };

    const latestMetrics = useMemo(() => {
        const metrics = healthProfile?.metrics;
        if (!metrics?.length) return {};
        return metrics[metrics.length - 1] || {};
    }, [healthProfile]);

    const chartData = useMemo(() => {
        if (!healthProfile?.metrics?.length) return [];
        return healthProfile.metrics
            .slice(-12)
            .filter((entry) => entry[selectedChartMetric] !== undefined && entry[selectedChartMetric] !== null);
    }, [healthProfile, selectedChartMetric]);

    const vitalCards = useMemo(() => ([
        {
            label: 'Blood Pressure',
            value: latestMetrics.bloodPressure?.systolic
                ? `${latestMetrics.bloodPressure.systolic}/${latestMetrics.bloodPressure.diastolic}`
                : '---',
            icon: <Activity className="text-rose-400" />,
            bg: 'bg-rose-400/10'
        },
        {
            label: 'Blood Sugar',
            value: latestMetrics.bloodSugar ? `${latestMetrics.bloodSugar} mg/dL` : '---',
            icon: <Droplets className="text-amber-400" />,
            bg: 'bg-amber-400/10'
        },
        {
            label: 'Heart Rate',
            value: latestMetrics.heartRate ? `${latestMetrics.heartRate} bpm` : '---',
            icon: <Heart className="text-rose-500" />,
            bg: 'bg-rose-500/10'
        },
        {
            label: 'BMI / Weight',
            value: healthProfile?.latestBMI
                ? `${healthProfile.latestBMI} BMI`
                : latestMetrics.weight
                    ? `${latestMetrics.weight} kg`
                    : '---',
            icon: <Zap className="text-purple-400" />,
            bg: 'bg-purple-400/10'
        }
    ]), [latestMetrics, healthProfile?.latestBMI]);

    const appointmentCounts = useMemo(() => {
        let active = 0;
        let completed = 0;
        for (const app of appointments) {
            if (app.status === 'pending' || app.status === 'scheduled') active += 1;
            if (app.status === 'completed') completed += 1;
        }
        return { total: appointments.length, active, completed };
    }, [appointments]);

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 transition-colors duration-300">
            <Navbar />

            <main className="pt-36 pb-20 px-4 md:px-8 max-w-[1400px] mx-auto">
                {/* Clean Honest Header */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">
                    <div>
                        <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-xs uppercase tracking-[0.3em] mb-2">
                            <span className="w-8 h-[2px] bg-[var(--accent)]" />
                            Personal Health Hub
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black tracking-tight text-[var(--text-main)]">
                            Welcome, {user?.name?.split(' ')[0] || 'Patient'}
                        </h1>
                        <p className="text-[var(--text-muted)] mt-2 text-sm md:text-base font-medium">
                            {appointmentCounts.active} active appointment{appointmentCounts.active === 1 ? '' : 's'} • {healthProfile?.metrics?.length || 0} vital logs recorded
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={() => navigate('/ai-check')}
                            className="px-5 py-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-2 hover:border-[var(--accent)] transition-all"
                        >
                            <Brain size={15} className="text-[var(--accent)]" /> Check Symptoms
                        </button>
                        <button
                            onClick={() => navigate('/wellness')}
                            className="px-5 py-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-2 hover:border-[var(--accent)] transition-all"
                        >
                            <Apple size={15} className="text-orange-500" /> Wellness Hub
                        </button>
                        <button
                            onClick={() => navigate('/doctors')}
                            className="px-5 py-3 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-2 hover:opacity-90 transition-all shadow-lg"
                        >
                            <Calendar size={15} /> Book Doctor
                        </button>
                    </div>
                </header>

                {feedback && (
                    <div className={`mb-6 p-4 rounded-2xl border text-xs font-bold flex items-center justify-between ${feedback.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-500' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'}`}>
                        <span>{feedback.text}</span>
                        <button onClick={() => setFeedback(null)} className="text-[0.65rem] uppercase font-black">Dismiss</button>
                    </div>
                )}

                {/* Main Bento Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Appointments List */}
                    <article className="lg:col-span-2 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 shadow-2xl flex flex-col min-h-[420px]">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-black flex items-center gap-3">
                                <div className="p-2 bg-[var(--accent)]/10 rounded-xl text-[var(--accent)]">
                                    <Calendar className="w-6 h-6" />
                                </div>
                                Consultations
                            </h2>
                            <button
                                onClick={() => navigate('/doctors')}
                                className="px-4 py-2 bg-[var(--bg-accent)]/60 hover:bg-[var(--accent)] hover:text-[var(--accent-text)] rounded-xl text-[0.65rem] font-black uppercase tracking-widest transition-all"
                            >
                                Book Visit
                            </button>
                        </div>

                        <div className="flex-1 space-y-4 overflow-y-auto custom-scrollbar max-h-[340px] pr-1">
                            {loading ? (
                                [1, 2, 3].map((i) => <div key={i} className="h-24 bg-[var(--bg-accent)]/25 animate-pulse rounded-3xl" />)
                            ) : appointments.length === 0 ? (
                                <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center">
                                    <div className="w-20 h-20 bg-[var(--bg-accent)]/30 rounded-[2rem] flex items-center justify-center mb-4">
                                        <Calendar className="w-9 h-9 text-[var(--text-muted)]" />
                                    </div>
                                    <p className="text-[var(--text-muted)] font-bold text-base mb-4">No appointments booked yet.</p>
                                    <button
                                        onClick={() => navigate('/doctors')}
                                        className="px-5 py-2.5 bg-[var(--accent)] text-[var(--accent-text)] rounded-xl text-xs font-black uppercase tracking-widest"
                                    >
                                        Browse Doctors
                                    </button>
                                </div>
                            ) : (
                                appointments.map((app) => (
                                    <div key={app._id} className="p-5 bg-[var(--bg-accent)]/25 border border-[var(--border-color)] rounded-[2rem] hover:border-[var(--accent)]/40 transition-all flex flex-wrap items-center justify-between gap-4">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-[var(--bg-card)] flex items-center justify-center border border-[var(--border-color)]">
                                                <User size={20} className="text-[var(--accent)]" />
                                            </div>
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h4 className="font-black text-base text-[var(--text-main)]">
                                                        {user?.role === 'patient' ? formatDoctorTitle(app.doctorId?.userId?.name) : app.patientId?.name}
                                                    </h4>
                                                    <span className={`px-2.5 py-0.5 rounded-full text-[0.55rem] font-black uppercase tracking-wider border ${STATUS_BADGE[app.status] || STATUS_BADGE.pending}`}>
                                                        {app.status}
                                                    </span>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)] mt-1 font-bold">
                                                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[var(--accent)]" /> {app.slot}</span>
                                                    <span>•</span>
                                                    <span>{new Date(app.date).toLocaleDateString()}</span>
                                                    {app.doctorId?.fees !== undefined && (
                                                        <>
                                                            <span>•</span>
                                                            <span>₹{app.doctorId.fees}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {app.status === 'scheduled' && app.meetingLink && (
                                                <a
                                                    href={app.meetingLink}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    title="Join Video Session"
                                                    className="p-3 bg-[var(--accent)] text-[var(--accent-text)] rounded-xl shadow-md hover:opacity-90 transition-all"
                                                >
                                                    <Video className="w-4 h-4" />
                                                </a>
                                            )}
                                            {user?.role === 'patient' && (app.status === 'pending' || app.status === 'scheduled') && (
                                                <button
                                                    onClick={() => handleUpdateStatus(app._id, 'cancelled')}
                                                    title="Cancel Appointment"
                                                    className="p-3 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white border border-red-500/20 rounded-xl transition-all"
                                                >
                                                    <XCircle className="w-4 h-4" />
                                                </button>
                                            )}
                                            {app.status === 'completed' && app.prescription && (app.prescription.diagnosis || app.prescription.medicines?.length > 0 || app.prescription.advice) && (
                                                <button
                                                    onClick={() => handleDownloadPrescription(app)}
                                                    title="Download Prescription PDF"
                                                    className="p-3 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500 hover:text-white border border-emerald-500/30 rounded-xl transition-all"
                                                >
                                                    <FileDown className="w-4 h-4" />
                                                </button>
                                            )}
                                            {user?.role === 'doctor' && app.status === 'scheduled' && (
                                                <button
                                                    onClick={() => handleUpdateStatus(app._id, 'completed')}
                                                    title="Mark Completed"
                                                    className="p-3 bg-emerald-500 text-white rounded-xl shadow-md hover:opacity-90 transition-all"
                                                >
                                                    <CheckCircle className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </article>

                    {/* 2x2 Real Latest Vitals */}
                    <div className="lg:col-span-2 grid grid-cols-2 gap-6">
                        {vitalCards.map((stat, i) => (
                            <div key={i} className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-7 shadow-xl flex flex-col justify-between hover:translate-y-[-4px] transition-all group relative overflow-hidden">
                                <div className="flex justify-between items-start">
                                    <div className={`p-3.5 rounded-2xl ${stat.bg}`}>{stat.icon}</div>
                                    <TrendingUp size={16} className="text-[var(--accent)] opacity-70" />
                                </div>
                                <div className="mt-6">
                                    <div className="text-3xl sm:text-4xl font-black text-[var(--text-main)] mb-1 tracking-tighter leading-none">{stat.value}</div>
                                    <div className="text-[0.65rem] text-[var(--text-muted)] font-black uppercase tracking-[0.2em] opacity-75">
                                        {stat.label}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Multi-Metric Health Analytics */}
                    <article className="lg:col-span-4 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 md:p-10 shadow-2xl">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                            <div>
                                <h2 className="text-2xl font-black flex items-center gap-3">
                                    <div className="p-2 bg-rose-500/10 rounded-xl text-rose-500">
                                        <TrendingUp className="w-6 h-6" />
                                    </div>
                                    Vitals History
                                </h2>
                                <p className="text-[var(--text-muted)] text-sm font-medium mt-1">Track blood sugar, heart rate, weight, and oxygen trends over time.</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="flex flex-wrap gap-1.5 bg-[var(--bg-accent)]/30 p-1.5 rounded-2xl border border-[var(--border-color)]">
                                    {CHART_METRICS.map((m) => (
                                        <button
                                            key={m.id}
                                            onClick={() => setSelectedChartMetric(m.id)}
                                            className={`px-3 py-1.5 rounded-xl text-[0.65rem] font-black uppercase tracking-wider transition-all ${selectedChartMetric === m.id ? 'bg-[var(--accent)] text-[var(--accent-text)]' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}
                                        >
                                            {m.label.split(' (')[0]}
                                        </button>
                                    ))}
                                </div>
                                <button
                                    onClick={() => {
                                        setModalError(null);
                                        setShowHealthModal(true);
                                    }}
                                    className="px-5 py-3 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl text-[0.65rem] font-black hover:opacity-90 transition-all uppercase tracking-widest flex items-center gap-2 shadow-lg"
                                >
                                    <Plus size={15} /> Log Vitals
                                </button>
                            </div>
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
                                            dataKey={selectedChartMetric}
                                            stroke="var(--accent)"
                                            fillOpacity={1}
                                            fill="url(#colorValue)"
                                            strokeWidth={3}
                                            isAnimationActive={false}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] opacity-75 bg-[var(--bg-accent)]/15 rounded-3xl border border-dashed border-[var(--border-color)]">
                                    <Activity size={40} className="mb-3" />
                                    <p className="font-bold text-sm">Log a reading for this metric to view your trend chart.</p>
                                </div>
                            )}
                        </div>

                        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
                            {[
                                { label: 'Latest BMI', value: healthProfile?.latestBMI || 'N/A', icon: <Activity size={14} /> },
                                { label: 'O2 Saturation', value: latestMetrics.oxygenLevel ? `${latestMetrics.oxygenLevel}%` : 'N/A', icon: <Zap size={14} /> },
                                { label: 'Body Temp', value: latestMetrics.bodyTemperature ? `${latestMetrics.bodyTemperature}°C` : 'N/A', icon: <Thermometer size={14} /> },
                                { label: 'Completed Visits', value: appointmentCounts.completed, icon: <CheckCircle size={14} /> }
                            ].map((p, i) => (
                                <div key={i} className="bg-[var(--bg-accent)]/25 p-4 rounded-2xl border border-[var(--border-color)]">
                                    <span className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest block mb-1">{p.label}</span>
                                    <span className="text-lg font-black text-[var(--text-main)] italic">{p.value}</span>
                                </div>
                            ))}
                        </div>
                    </article>
                </div>
            </main>

            {/* Health Modal */}
            {showHealthModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[var(--bg-card)] border border-[var(--border-color)] w-full max-w-lg rounded-[2.5rem] p-8 relative shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
                        <h2 className="text-2xl font-black mb-6 flex items-center gap-3">
                            <div className="p-2.5 bg-[var(--accent)]/15 rounded-xl text-[var(--accent)]">
                                <Activity size={22} />
                            </div>
                            Add Vitals Reading
                        </h2>

                        {modalError && (
                            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-bold">
                                {modalError}
                            </div>
                        )}

                        <form onSubmit={async (e) => {
                            e.preventDefault();
                            setModalError(null);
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
                                weight: num('weight', parseFloat),
                                height: num('height', parseFloat),
                                oxygenLevel: num('oxygenLevel'),
                                bodyTemperature: num('temp', parseFloat)
                            };

                            if (Object.values(payload).every((v) => v === undefined)) {
                                setModalError('Please enter at least one measurement.');
                                return;
                            }

                            try {
                                const res = await api.post('/health', payload);
                                invalidateApiCache('/health');
                                setHealthProfile(res.data);
                                setShowHealthModal(false);
                                setFeedback({ type: 'success', text: 'Vitals reading saved.' });
                            } catch (err) {
                                setModalError(err.response?.data?.message || 'Failed to save readings.');
                            }
                        }} className="space-y-5">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] block mb-1.5">BP Systolic</label>
                                    <input name="systolic" type="number" placeholder="120" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div>
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] block mb-1.5">BP Diastolic</label>
                                    <input name="diastolic" type="number" placeholder="80" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] block mb-1.5">Blood Sugar (mg/dL)</label>
                                    <input name="bloodSugar" type="number" placeholder="95" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div>
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] block mb-1.5">Heart Rate (bpm)</label>
                                    <input name="heartRate" type="number" placeholder="72" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] block mb-1.5">SpO2 (%)</label>
                                    <input name="oxygenLevel" type="number" placeholder="98" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div>
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] block mb-1.5">Body Temp (°C)</label>
                                    <input name="temp" type="number" step="0.1" placeholder="36.6" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] block mb-1.5">Weight (kg)</label>
                                    <input name="weight" type="number" step="0.1" placeholder="70" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                                <div>
                                    <label className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] block mb-1.5">Height (cm)</label>
                                    <input name="height" type="number" step="0.1" placeholder="175" className="w-full bg-[var(--bg-accent)]/40 border border-[var(--border-color)] rounded-2xl p-3.5 focus:ring-2 ring-[var(--accent)] outline-none" />
                                </div>
                            </div>

                            <div className="flex gap-4 pt-3">
                                <button type="button" onClick={() => setShowHealthModal(false)} className="flex-1 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest border border-[var(--border-color)] hover:bg-[var(--bg-accent)] transition-all">Cancel</button>
                                <button type="submit" className="flex-[2] py-3.5 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl font-black text-xs uppercase tracking-widest hover:opacity-90 transition-all shadow-xl">Save Readings</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
