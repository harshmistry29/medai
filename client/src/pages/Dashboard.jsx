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
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] transition-colors duration-300">
            <Navbar />
            <div className="pt-32 pb-20 px-6 max-w-7xl mx-auto">
                <div className="mb-12">
                    <h1 className="text-4xl font-bold text-[var(--text-main)] mb-2">Welcome back, {user?.name}</h1>
                    <p className="text-[var(--text-muted)]">Here's an overview of your medical activity and appointments.</p>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                    {stats.map((stat, i) => (
                        <div key={i} className="p-6 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-3xl backdrop-blur-xl transition-all">
                            <div className={`p-3 w-fit rounded-2xl mb-4 ${stat.bg}`}>{stat.icon}</div>
                            <div className="text-3xl font-bold text-[var(--text-main)] mb-1">{stat.value}</div>
                            <div className="text-sm text-[var(--text-muted)] font-medium uppercase tracking-wider">{stat.label}</div>
                        </div>
                    ))}
                </div>

                {/* Main Content Sections */}
                <div className="grid lg:grid-cols-3 gap-12">
                    {/* Appointments List */}
                    <div className="lg:col-span-2">
                        <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-3xl overflow-hidden backdrop-blur-xl">
                            <div className="p-8 border-b border-[var(--text-muted)]/10 flex justify-between items-center">
                                <h2 className="text-2xl font-bold text-[var(--text-main)]">Your Appointments</h2>
                                <button className="text-[var(--accent)] text-sm font-semibold hover:opacity-80 transition-colors">View All</button>
                            </div>

                            <div className="p-4">
                                {loading ? (
                                    <div className="space-y-4">
                                        {[1, 2, 3].map(i => <div key={i} className="h-20 bg-[var(--bg-accent)] animate-pulse rounded-2xl" />)}
                                    </div>
                                ) : appointments.length === 0 ? (
                                    <div className="text-center py-20 text-[var(--text-muted)]">No appointments found.</div>
                                ) : (
                                    <div className="space-y-4">
                                        {appointments.map((app) => (
                                            <div key={app._id} className="p-6 bg-[var(--bg-accent)]/30 border border-[var(--text-muted)]/5 rounded-2xl hover:bg-[var(--bg-accent)]/50 transition-all group">
                                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-14 h-14 rounded-xl bg-[var(--bg-card)] overflow-hidden flex-shrink-0">
                                                            <img
                                                                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.role === 'patient' ? app.doctorId?.userId?.name : app.patientId?.name}`}
                                                                alt=""
                                                            />
                                                        </div>
                                                        <div>
                                                            <h4 className="font-bold text-[var(--text-main)] text-lg">
                                                                {user?.role === 'patient' ? `Dr. ${app.doctorId?.userId?.name}` : app.patientId?.name}
                                                            </h4>
                                                            <div className="flex items-center gap-4 text-sm text-[var(--text-muted)] mt-1">
                                                                <div className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {new Date(app.date).toLocaleDateString()}</div>
                                                                <div className="flex items-center gap-1"><Clock className="w-4 h-4" /> {app.slot}</div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center flex-wrap gap-3">
                                                        <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${app.status === 'scheduled' ? 'bg-blue-500/10 text-blue-400' :
                                                            app.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-[var(--bg-accent)] text-[var(--text-muted)]'
                                                            }`}>
                                                            {app.status}
                                                        </span>

                                                        {app.status === 'scheduled' && (
                                                            <a
                                                                href={app.meetingLink}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="p-3 bg-[var(--accent)] hover:opacity-90 text-white rounded-xl transition-all shadow-lg shadow-[var(--accent)]/20"
                                                                title="Join Video Call"
                                                            >
                                                                <Video className="w-5 h-5" />
                                                            </a>
                                                        )}

                                                        {user?.role === 'doctor' && app.status === 'scheduled' && (
                                                            <button
                                                                onClick={() => handleUpdateStatus(app._id, 'completed')}
                                                                className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium transition-all"
                                                            >
                                                                Mark Done
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Sidebar Area */}
                    <div className="space-y-8">
                        {/* Profile Card */}
                        <div className="p-8 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-3xl backdrop-blur-xl transition-all">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-16 h-16 rounded-2xl bg-[var(--accent)] flex items-center justify-center text-2xl font-bold text-white">
                                    {user?.name?.[0]}
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-[var(--text-main)]">{user?.name}</h3>
                                    <span className="text-sm text-[var(--text-muted)] font-medium uppercase">{user?.role}</span>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <div className="flex justify-between text-sm">
                                    <span className="text-[var(--text-muted)]">Email</span>
                                    <span className="text-[var(--text-main)]/80">{user?.email}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-[var(--text-muted)]">Member Since</span>
                                    <span className="text-[var(--text-main)]/80">Jan 2024</span>
                                </div>
                            </div>
                            <button className="w-full mt-8 py-3 border border-[var(--text-muted)]/10 rounded-2xl text-[var(--text-muted)] hover:bg-[var(--text-main)]/5 transition-all text-sm font-bold">
                                Edit Profile
                            </button>
                        </div>

                        {/* Recent AI Predictions (Placeholder for Patient) */}
                        {user?.role === 'patient' && (
                            <div className="p-8 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-3xl backdrop-blur-xl transition-all">
                                <h3 className="text-lg font-bold text-[var(--text-main)] mb-6">Health Timeline</h3>
                                <div className="space-y-6">
                                    {[
                                        { date: 'Feb 01', disease: 'Common Flu', status: 'Recovered' },
                                        { date: 'Jan 15', disease: 'Seasonal Allergy', status: 'Managed' }
                                    ].map((item, i) => (
                                        <div key={i} className="flex gap-4">
                                            <div className="flex flex-col items-center">
                                                <div className="w-3 h-3 bg-[var(--accent)] rounded-full" />
                                                <div className="w-0.5 h-12 bg-[var(--text-muted)]/10" />
                                            </div>
                                            <div>
                                                <div className="text-sm font-bold text-[var(--text-main)]">{item.disease}</div>
                                                <div className="text-xs text-[var(--text-muted)] mt-1">{item.date} • {item.status}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
