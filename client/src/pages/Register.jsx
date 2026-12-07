import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, UserCircle, Loader2, Activity, Stethoscope, DollarSign, Briefcase, MapPin, Upload } from 'lucide-react';
import useStore from '../store/useStore';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('patient');

    const [specialty, setSpecialty] = useState('');
    const [fees, setFees] = useState('');
    const [experience, setExperience] = useState('');
    const [location, setLocation] = useState('');
    const [docs, setDocs] = useState([]);

    const { register, loading, error } = useStore();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        const extraData = role === 'doctor' ? {
            specialty,
            fees: Number(fees),
            experience: Number(experience),
            location,
            verificationDocs: docs.map(() => ({ type: 'License', url: 'dummy-url' }))
        } : {};

        await register(name, email, password, role, extraData);
        if (!useStore.getState().error) {
            navigate('/');
        }
    };

    return (
        <div
            className="min-h-screen flex items-center justify-center bg-[var(--bg-page)] p-6 transition-colors duration-200"
            style={{ backgroundImage: 'radial-gradient(circle at 80% 15%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 50%)' }}
        >
            <div className="w-full max-w-lg bg-[var(--bg-card)] border border-white/10 rounded-[2.5rem] p-10 shadow-2xl">
                <div className="text-center mb-10">
                    <div className="inline-flex items-center gap-3 mb-6 group">
                        <div className="bg-gradient-to-br from-[var(--accent)] to-indigo-500 p-3 rounded-2xl shadow-lg group-hover:rotate-12 transition-transform">
                            <Activity className="text-white w-7 h-7" />
                        </div>
                        <span className="text-3xl font-black text-[var(--text-main)] tracking-tighter italic">MED<span className="text-[var(--accent)]">AI</span></span>
                    </div>
                    <h1 className="text-3xl font-black text-[var(--text-main)] tracking-tighter uppercase italic">Create Account</h1>
                    <p className="text-[var(--text-muted)] mt-2 font-semibold text-xs uppercase tracking-widest opacity-70">Join the MedAI portal</p>
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-2xl text-xs font-bold mb-6 text-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="flex gap-3 p-1.5 bg-[var(--bg-accent)]/50 border border-white/5 rounded-2xl mb-6">
                        <button
                            type="button"
                            onClick={() => setRole('patient')}
                            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-colors ${role === 'patient' ? 'bg-[var(--text-main)] text-[var(--bg-page)] shadow-md' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}
                        >
                            Patient
                        </button>
                        <button
                            type="button"
                            onClick={() => setRole('doctor')}
                            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-colors ${role === 'doctor' ? 'bg-[var(--text-main)] text-[var(--bg-page)] shadow-md' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}
                        >
                            Doctor
                        </button>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[0.65rem] font-black text-[var(--text-muted)] block ml-1 uppercase tracking-[0.25em] opacity-70">Full Name</label>
                        <div className="relative">
                            <UserCircle className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={20} />
                            <input
                                type="text"
                                required
                                className="w-full pl-12 pr-4 py-4 bg-[var(--bg-accent)]/40 border border-white/10 rounded-2xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] font-semibold text-sm"
                                placeholder="Enter Full Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[0.65rem] font-black text-[var(--text-muted)] block ml-1 uppercase tracking-[0.25em] opacity-70">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={20} />
                            <input
                                type="email"
                                required
                                className="w-full pl-12 pr-4 py-4 bg-[var(--bg-accent)]/40 border border-white/10 rounded-2xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] font-semibold text-sm"
                                placeholder="name@domain.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[0.65rem] font-black text-[var(--text-muted)] block ml-1 uppercase tracking-[0.25em] opacity-70">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={20} />
                            <input
                                type="password"
                                required
                                className="w-full pl-12 pr-4 py-4 bg-[var(--bg-accent)]/40 border border-white/10 rounded-2xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] font-semibold text-sm"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    {role === 'doctor' && (
                        <div className="space-y-5 pt-4 border-t border-white/10">
                            <div className="flex items-center gap-2 text-[var(--accent)]">
                                <Stethoscope size={18} />
                                <span className="text-[10px] font-black uppercase tracking-[0.25em]">Clinical Credentials</span>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest ml-1 opacity-70">Specialty</label>
                                    <div className="relative">
                                        <Activity className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={14} />
                                        <input
                                            type="text"
                                            required={role === 'doctor'}
                                            className="w-full pl-9 pr-3 py-3.5 bg-[var(--bg-accent)]/40 border border-white/10 rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] font-semibold text-xs"
                                            placeholder="Cardiology"
                                            value={specialty}
                                            onChange={(e) => setSpecialty(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest ml-1 opacity-70">Experience (Yrs)</label>
                                    <div className="relative">
                                        <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={14} />
                                        <input
                                            type="number"
                                            required={role === 'doctor'}
                                            className="w-full pl-9 pr-3 py-3.5 bg-[var(--bg-accent)]/40 border border-white/10 rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] font-semibold text-xs"
                                            placeholder="10"
                                            value={experience}
                                            onChange={(e) => setExperience(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest ml-1 opacity-70">Fees ($)</label>
                                    <div className="relative">
                                        <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={14} />
                                        <input
                                            type="number"
                                            required={role === 'doctor'}
                                            className="w-full pl-9 pr-3 py-3.5 bg-[var(--bg-accent)]/40 border border-white/10 rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] font-semibold text-xs"
                                            placeholder="150"
                                            value={fees}
                                            onChange={(e) => setFees(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest ml-1 opacity-70">Location</label>
                                    <div className="relative">
                                        <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={14} />
                                        <input
                                            type="text"
                                            required={role === 'doctor'}
                                            className="w-full pl-9 pr-3 py-3.5 bg-[var(--bg-accent)]/40 border border-white/10 rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] font-semibold text-xs"
                                            placeholder="New York"
                                            value={location}
                                            onChange={(e) => setLocation(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[0.6rem] font-black text-[var(--text-muted)] block ml-1 uppercase tracking-widest opacity-70">License Credentials</label>
                                <div
                                    className="border-2 border-dashed border-white/15 rounded-2xl p-6 flex flex-col items-center justify-center gap-2 hover:border-[var(--accent)]/50 transition-colors cursor-pointer bg-[var(--bg-accent)]/15"
                                    onClick={() => setDocs([...docs, 'dummy-doc'])}
                                >
                                    <Upload className={`${docs.length > 0 ? 'text-emerald-400' : 'text-[var(--text-muted)]'} w-7 h-7`} />
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                                        {docs.length > 0 ? `${docs.length} Document(s) Attached` : 'Attach License / Diploma'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[var(--text-main)] text-[var(--bg-page)] hover:opacity-95 active:scale-[0.98] font-black py-4 rounded-2xl transition-all flex items-center justify-center space-x-2 disabled:opacity-50 shadow-xl mt-6 uppercase tracking-[0.2em] text-xs"
                    >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <span>Create Account</span>}
                    </button>
                </form>

                <p className="text-center text-[var(--text-muted)] text-xs font-bold uppercase tracking-widest mt-8 opacity-75">
                    Already registered? <Link to="/login" className="text-[var(--accent)] hover:underline ml-1">Sign In</Link>
                </p>
            </div>
        </div>
    );
};

export default Register;
