import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';
import api, { invalidateApiCache } from '../utils/api';
import { ShieldCheck, ShieldAlert, Trash2, RefreshCw, MapPin, IndianRupee, CheckCircle2, AlertCircle } from 'lucide-react';

const AdminDashboard = () => {
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [notice, setNotice] = useState(null);
    const [busyId, setBusyId] = useState(null);

    const loadDoctors = useCallback(async (signal) => {
        setError(null);
        try {
            const { data } = await api.get('/doctors/admin/list', { signal });
            setDoctors(Array.isArray(data) ? data : []);
        } catch (err) {
            if (err.name !== 'AbortError' && err.name !== 'CanceledError') {
                setError(err.response?.data?.message || 'Failed to load doctor verification queue.');
            }
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        loadDoctors(controller.signal);
        return () => controller.abort();
    }, [loadDoctors]);

    const toggleApproval = async (doctor) => {
        setBusyId(doctor._id);
        setNotice(null);
        setError(null);
        try {
            const nextState = !doctor.isApproved;
            await api.put(`/doctors/${doctor._id}/approve`, { isApproved: nextState });
            invalidateApiCache('/doctors');
            setDoctors((prev) => prev.map((d) => (d._id === doctor._id ? { ...d, isApproved: nextState } : d)));
            setNotice(`Updated Dr. ${doctor.userId?.name || 'Specialist'} to ${nextState ? 'Verified' : 'Unverified'}.`);
        } catch (err) {
            setError(err.response?.data?.message || 'Approval update failed.');
        } finally {
            setBusyId(null);
        }
    };

    const removeDoctor = async (doctorId) => {
        setBusyId(doctorId);
        setNotice(null);
        setError(null);
        try {
            await api.delete(`/doctors/${doctorId}`);
            invalidateApiCache('/doctors');
            setDoctors((prev) => prev.filter((d) => d._id !== doctorId));
            setNotice('Doctor listing removed.');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to remove doctor.');
        } finally {
            setBusyId(null);
        }
    };

    const pendingCount = doctors.filter((d) => !d.isApproved).length;

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] transition-colors duration-300">
            <Navbar />

            <main className="pt-36 pb-20 px-6 max-w-6xl mx-auto">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-10">
                    <div>
                        <div className="flex items-center gap-2 text-[var(--accent)] font-black text-xs uppercase tracking-[0.3em] mb-2">
                            <ShieldCheck size={15} /> Admin Verification Queue
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black tracking-tight">Doctor Approvals</h1>
                        <p className="text-sm text-[var(--text-muted)] mt-2 font-medium">
                            {pendingCount} pending verification • {doctors.length} total listings
                        </p>
                    </div>
                    <button
                        onClick={() => { setLoading(true); loadDoctors(); }}
                        className="px-5 py-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl text-xs font-black uppercase tracking-wider flex items-center gap-2 hover:border-[var(--accent)] transition-all"
                    >
                        <RefreshCw size={14} /> Refresh
                    </button>
                </div>

                {notice && (
                    <div className="mb-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs font-bold flex items-center gap-2">
                        <CheckCircle2 size={16} /> {notice}
                    </div>
                )}

                {error && (
                    <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-bold flex items-center gap-2">
                        <AlertCircle size={16} /> {error}
                    </div>
                )}

                {loading ? (
                    <div className="space-y-4">
                        {[1, 2, 3].map((i) => <div key={i} className="h-32 rounded-3xl bg-[var(--bg-accent)]/25 animate-pulse" />)}
                    </div>
                ) : doctors.length === 0 ? (
                    <div className="p-16 text-center rounded-3xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-muted)] font-bold">
                        No doctor accounts found.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {doctors.map((doc) => (
                            <div key={doc._id} className="p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-color)] flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                                <div className="space-y-2">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <h2 className="text-xl font-black">Dr. {doc.userId?.name || 'Unknown'}</h2>
                                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border inline-flex items-center gap-1 ${doc.isApproved
                                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500'
                                            : 'bg-amber-500/15 border-amber-500/30 text-amber-500'
                                            }`}>
                                            {doc.isApproved ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
                                            {doc.isApproved ? 'Verified' : 'Pending Review'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-[var(--text-muted)] font-semibold">
                                        {doc.specialty} • {doc.experience || 0} yrs • {doc.userId?.email || 'No email'}
                                    </p>
                                    <div className="flex flex-wrap gap-4 text-xs font-bold text-[var(--text-muted)]">
                                        <span className="flex items-center gap-1"><MapPin size={13} /> {doc.location}</span>
                                        <span className="flex items-center gap-1"><IndianRupee size={13} /> ₹{doc.fees}</span>
                                    </div>
                                    {doc.verificationDocs?.length > 0 && (
                                        <div className="flex flex-wrap gap-2 pt-1">
                                            {doc.verificationDocs.map((v, idx) => (
                                                <span key={idx} className="px-2.5 py-1 rounded-lg bg-[var(--bg-accent)]/40 border border-[var(--border-color)] text-[10px] font-bold">
                                                    {v.type}: {v.url}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center gap-3 shrink-0">
                                    <button
                                        disabled={busyId === doc._id}
                                        onClick={() => toggleApproval(doc)}
                                        className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all disabled:opacity-50 ${doc.isApproved
                                            ? 'bg-amber-500/15 text-amber-500 border border-amber-500/30 hover:bg-amber-500 hover:text-white'
                                            : 'bg-emerald-500 text-white hover:opacity-90'
                                            }`}
                                    >
                                        {doc.isApproved ? 'Revoke' : 'Approve'}
                                    </button>
                                    <button
                                        disabled={busyId === doc._id}
                                        onClick={() => removeDoctor(doc._id)}
                                        className="p-2.5 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all disabled:opacity-50"
                                        title="Delete doctor listing"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default AdminDashboard;
