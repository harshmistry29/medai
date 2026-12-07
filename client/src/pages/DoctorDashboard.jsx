import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api, { cachedGet, invalidateApiCache } from '../utils/api';
import { Calendar, Clock, MessageSquare, CheckCircle, XCircle, Activity, AlertTriangle, Video, Search } from 'lucide-react';
import useStore from '../store/useStore';

const DoctorDashboard = () => {
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [urgentOnly, setUrgentOnly] = useState(false);
    const [actionError, setActionError] = useState(null);

    const { token } = useStore();
    const navigate = useNavigate();

    useEffect(() => {
        if (!token) return;
        const controller = new AbortController();

        const fetchAppointments = async () => {
            try {
                const { data } = await cachedGet('/appointments', { ttlMs: 30000, signal: controller.signal });
                setAppointments(data);
            } catch (error) {
                if (error.name !== 'AbortError' && error.name !== 'CanceledError') {
                    console.error('Error fetching appointments:', error);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchAppointments();
        return () => controller.abort();
    }, [token]);

    const handleStatusUpdate = async (id, status) => {
        setActionError(null);
        try {
            await api.put(`/appointments/${id}/status`, { status });
            invalidateApiCache('/appointments');
            setAppointments((prev) => prev.map((app) => (app._id === id ? { ...app, status } : app)));
        } catch (err) {
            setActionError(err.response?.data?.message || 'Failed to update status');
        }
    };

    const handleCompleteSession = async (id, patientId) => {
        setActionError(null);
        try {
            await api.put(`/appointments/${id}/status`, { status: 'completed' });
            invalidateApiCache('/appointments');
            if (patientId) {
                localStorage.setItem('preselected_patient_id', patientId);
            }
            navigate('/doctor-patients');
        } catch (err) {
            setActionError(err.response?.data?.message || 'Failed to complete session');
        }
    };

    const stats = useMemo(() => {
        let pendingCount = 0;
        let activeCount = 0;
        let urgentCount = 0;

        for (const app of appointments) {
            if (app.status === 'pending') pendingCount += 1;
            if (app.status === 'scheduled') activeCount += 1;
            if (app.isUrgent && app.status !== 'cancelled' && app.status !== 'completed') urgentCount += 1;
        }

        return {
            totalAppointments: appointments.length,
            pendingCount,
            activeCount,
            urgentCount
        };
    }, [appointments]);

    const filteredAppointments = useMemo(() => {
        const q = searchTerm.toLowerCase();
        return appointments.filter((app) => {
            const patientName = app.patientId?.name?.toLowerCase() || '';
            const patientNotes = app.patientNotes?.toLowerCase() || '';
            const consultationType = app.consultationType?.toLowerCase() || '';

            const matchSearch = !q || patientName.includes(q) || patientNotes.includes(q) || consultationType.includes(q);
            const matchStatus = statusFilter === 'all' || app.status === statusFilter;
            const matchUrgent = !urgentOnly || app.isUrgent;

            return matchSearch && matchStatus && matchUrgent;
        });
    }, [appointments, searchTerm, statusFilter, urgentOnly]);

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 font-inter transition-colors duration-300">
            <Navbar />

            <div className="pt-40 pb-20 px-6 max-w-7xl mx-auto">
                <div className="mb-10">
                    <div className="flex items-center gap-3 text-[var(--accent)] font-black text-xs uppercase tracking-[0.4em] mb-4">
                        <Activity size={14} /> Clinical Control Center
                    </div>
                    <h1 className="text-5xl md:text-6xl font-black text-[var(--text-main)] tracking-tighter uppercase italic leading-none">
                        CLINICAL <span className="text-[var(--text-muted)] opacity-30">SCHEDULES</span>
                    </h1>
                </div>

                {/* Stats Ribbon */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-[var(--bg-card)] border border-white/5 rounded-3xl p-5 shadow-xl">
                        <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-2">TOTAL APPOINTMENTS</div>
                        <div className="text-3xl font-black text-[var(--text-main)] italic tracking-tighter">{stats.totalAppointments}</div>
                    </div>
                    <div className="bg-[var(--bg-card)] border border-white/5 rounded-3xl p-5 shadow-xl">
                        <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-2">PENDING ACTIONS</div>
                        <div className="text-3xl font-black text-amber-500 italic tracking-tighter">{stats.pendingCount}</div>
                    </div>
                    <div className="bg-[var(--bg-card)] border border-white/5 rounded-3xl p-5 shadow-xl">
                        <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-2">ACTIVE SCHEDULES</div>
                        <div className="text-3xl font-black text-blue-500 italic tracking-tighter">{stats.activeCount}</div>
                    </div>
                    <div className="bg-[var(--bg-card)] border border-white/5 rounded-3xl p-5 shadow-xl">
                        <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-2">URGENT TRIAGE</div>
                        <div className="text-3xl font-black text-red-500 italic tracking-tighter">{stats.urgentCount}</div>
                    </div>
                </div>

                {/* Filters Console */}
                {actionError && (
                    <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-bold">
                        {actionError}
                    </div>
                )}

                <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2rem] p-6 mb-8 shadow-2xl flex flex-col md:flex-row gap-6 items-stretch md:items-center justify-between">
                    <div className="relative flex-1">
                        <input
                            type="text"
                            placeholder="Search patient, symptoms, or consultation types..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-11 pr-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 transition-all text-[var(--text-main)] placeholder-[var(--text-muted)]"
                        />
                        <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                        <div className="flex flex-wrap bg-[var(--bg-accent)]/30 border border-white/5 p-1 rounded-2xl">
                            {['all', 'pending', 'scheduled', 'completed', 'cancelled'].map((status) => (
                                <button
                                    key={status}
                                    onClick={() => setStatusFilter(status)}
                                    className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all ${statusFilter === status
                                        ? 'bg-[var(--text-main)] text-[var(--bg-page)] shadow-md'
                                        : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                                        }`}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>

                        <button
                            onClick={() => setUrgentOnly(!urgentOnly)}
                            className={`px-5 py-3 rounded-2xl text-[9px] font-black uppercase tracking-widest border transition-all flex items-center gap-2 ${urgentOnly
                                ? 'bg-red-500/10 border-red-500/30 text-red-500'
                                : 'bg-[var(--bg-accent)]/20 border-white/5 text-[var(--text-muted)] hover:text-red-500/90'
                                }`}
                        >
                            <AlertTriangle size={12} /> Urgent Only
                        </button>
                    </div>
                </div>

                {/* Appointments Grid */}
                {loading ? (
                    <div className="space-y-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-36 bg-[var(--bg-accent)]/20 animate-pulse rounded-3xl" />
                        ))}
                    </div>
                ) : (
                    <div className="grid gap-6">
                        {filteredAppointments.length > 0 ? (
                            filteredAppointments.map((app) => (
                                <div key={app._id} className="group bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 shadow-2xl hover:border-[var(--accent)]/30 transition-all relative overflow-hidden">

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
                                                            <AlertTriangle size={10} /> Urgent Triage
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

                                        <div className="w-full md:w-auto flex flex-col items-start md:items-end gap-3 shrink-0">
                                            <div className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-[0.2em] border ${app.status === 'scheduled' ? 'bg-blue-500/10 border-blue-500/20 text-blue-500' :
                                                app.status === 'pending' ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' :
                                                    app.status === 'completed' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' :
                                                        'bg-red-500/10 border-red-500/20 text-red-500'
                                                }`}>
                                                {app.status}
                                            </div>
                                            <div className="flex flex-wrap gap-2 w-full justify-start md:justify-end">
                                                {app.status === 'pending' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleStatusUpdate(app._id, 'scheduled')}
                                                            className="flex items-center justify-center p-3 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-500 hover:text-white border border-emerald-500/20 rounded-2xl transition-all shadow-xl shadow-emerald-500/10"
                                                            title="Approve Appointment"
                                                        >
                                                            <CheckCircle size={18} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleStatusUpdate(app._id, 'cancelled')}
                                                            className="flex items-center justify-center p-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white border border-red-500/20 rounded-2xl transition-all shadow-xl shadow-red-500/10"
                                                            title="Reject Appointment"
                                                        >
                                                            <XCircle size={18} />
                                                        </button>
                                                    </>
                                                )}

                                                {app.status === 'scheduled' && (
                                                    <>
                                                        {app.meetingLink && (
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
                                                        <button
                                                            onClick={() => handleCompleteSession(app._id, app.patientId?._id)}
                                                            className="flex items-center gap-2 px-5 py-3 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-500 hover:text-white border border-emerald-500/20 rounded-2xl transition-all font-black text-[9px] uppercase tracking-widest shadow-xl shadow-emerald-500/10"
                                                        >
                                                            <CheckCircle size={14} /> Complete Session
                                                        </button>
                                                    </>
                                                )}

                                                <button
                                                    onClick={() => {
                                                        if (app.patientId?._id) {
                                                            localStorage.setItem('preselected_patient_id', app.patientId._id);
                                                        }
                                                        navigate('/doctor-patients');
                                                    }}
                                                    className="p-3 bg-[var(--bg-accent)] text-[var(--text-muted)] border border-white/5 rounded-2xl hover:text-[var(--accent)] hover:border-[var(--accent)]/15 transition-all"
                                                    title="View Patient Logs"
                                                >
                                                    <MessageSquare size={18} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {app.patientNotes && (
                                        <div className="mt-8 pt-8 border-t border-[var(--border-color)]/40 relative z-10">
                                            <div className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest mb-3 opacity-60">Patient Notes &amp; Symptoms</div>
                                            {app.symptoms?.length > 0 && (
                                                <div className="flex flex-wrap gap-2 mb-3">
                                                    {app.symptoms.map((sym, idx) => (
                                                        <span key={idx} className="px-3 py-1 rounded-lg bg-[var(--accent)]/15 text-[var(--text-main)] text-[10px] font-black uppercase border border-[var(--border-color)]">
                                                            {sym}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                            <p className="text-sm font-medium text-[var(--text-main)] bg-[var(--bg-accent)]/30 p-6 rounded-2xl italic border-l-4 border-[var(--accent)]">
                                                "{app.patientNotes}"
                                            </p>
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-40 bg-[var(--bg-card)] border-2 border-dashed border-white/5 rounded-[3rem]">
                                <Activity size={48} className="mx-auto text-[var(--text-muted)] opacity-20 mb-6 animate-pulse" />
                                <h3 className="text-2xl font-black text-[var(--text-muted)] opacity-30 uppercase tracking-tighter italic">No Clinical Sessions Found</h3>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default DoctorDashboard;
