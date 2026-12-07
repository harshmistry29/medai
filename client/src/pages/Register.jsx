import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Loader2, Activity, UserCircle, Stethoscope, IndianRupee, Briefcase, MapPin, Upload } from 'lucide-react';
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
            className="min-h-screen flex items-center justify-center bg-[var(--bg-page)] p-6 relative overflow-hidden transition-colors duration-300"
            style={{ backgroundImage: 'radial-gradient(circle at 80% 15%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 50%)' }}
        >
            <div className="w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[3rem] p-10 sm:p-12 shadow-2xl transition-all">
                <div className="text-center mb-12">
                    <div className="inline-flex items-center gap-3 mb-8 group">
                        <div className="bg-gradient-to-br from-[var(--accent)] to-indigo-500 p-3 rounded-2xl shadow-lg group-hover:rotate-12 transition-transform">
                            <Activity className="text-white w-7 h-7" />
                        </div>
                        <span className="text-3xl font-black text-[var(--text-main)] tracking-tighter italic">MED<span className="text-[var(--accent)]">AI</span></span>
                    </div>
                    <h1 className="text-4xl font-black text-[var(--text-main)] tracking-tighter uppercase italic">Protocol Registration</h1>
                    <p className="text-[var(--text-muted)] mt-4 font-bold text-sm opacity-70 uppercase tracking-widest">Connect to the medical intelligence network.</p>
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest mb-8 text-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="flex gap-4 p-2 bg-[var(--bg-accent)]/50 border border-[var(--border-color)] rounded-2xl mb-8">
                        <button
                            type="button"
                            onClick={() => setRole('patient')}
                            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${role === 'patient' ? 'bg-[var(--text-main)] text-[var(--bg-page)] shadow-lg' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}
                        >
                            Patient
                        </button>
                        <button
                            type="button"
                            onClick={() => setRole('doctor')}
                            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${role === 'doctor' ? 'bg-[var(--text-main)] text-[var(--bg-page)] shadow-lg' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}
                        >
                            Doctor
                        </button>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[0.6rem] font-black text-[var(--text-muted)] block mb-1 ml-1 uppercase tracking-[0.3em] opacity-70">Full Identity</label>
                        <div className="relative group/input">
                            <UserCircle className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within/input:text-[var(--accent)] transition-colors" size={20} />
                            <input
                                type="text"
                                required
                                className="w-full pl-14 pr-6 py-5 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-2xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none transition-all text-[var(--text-main)] font-black tracking-wide text-xs placeholder:text-[var(--text-muted)]/50"
                                placeholder="Enter Full Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[0.6rem] font-black text-[var(--text-muted)] block mb-1 ml-1 uppercase tracking-[0.3em] opacity-70">Network Email</label>
                        <div className="relative group/input">
                            <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within/input:text-[var(--accent)] transition-colors" size={20} />
                            <input
                                type="email"
                                required
                                className="w-full pl-14 pr-6 py-5 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-2xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none transition-all text-[var(--text-main)] font-black tracking-wide text-xs placeholder:text-[var(--text-muted)]/50"
                                placeholder="name@domain.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[0.6rem] font-black text-[var(--text-muted)] block mb-1 ml-1 uppercase tracking-[0.3em] opacity-70">Secure Key</label>
                        <div className="relative group/input">
                            <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within/input:text-[var(--accent)] transition-colors" size={20} />
                            <input
                                type="password"
                                required
                                className="w-full pl-14 pr-6 py-5 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-2xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none transition-all text-[var(--text-main)] font-black tracking-wide text-xs placeholder:text-[var(--text-muted)]/50"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    {role === 'doctor' && (
                        <div className="space-y-8 pt-6 border-t border-[var(--border-color)]/50">
                            <div className="flex items-center gap-3 text-[var(--accent)] mb-2">
                                <Stethoscope size={18} />
                                <span className="text-[10px] font-black uppercase tracking-[0.3em]">Clinical Credentials</span>
                            </div>
                            <p className="text-xs text-amber-500 font-bold bg-amber-500/10 border border-amber-500/25 rounded-xl px-4 py-3">
                                Note: New doctor profiles start as unverified listings and can be removed by the server after background checks.
                            </p>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] ml-1 opacity-70">Specialty</label>
                                    <div className="relative group/input">
                                        <Activity className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={14} />
                                        <input
                                            type="text"
                                            required={role === 'doctor'}
                                            className="w-full pl-10 pr-4 py-4 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none transition-all text-[var(--text-main)] font-bold text-xs"
                                            placeholder="Cardiology"
                                            value={specialty}
                                            onChange={(e) => setSpecialty(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] ml-1 opacity-70">Exp (Yrs)</label>
                                    <div className="relative group/input">
                                        <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={14} />
                                        <input
                                            type="number"
                                            required={role === 'doctor'}
                                            className="w-full pl-10 pr-4 py-4 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none transition-all text-[var(--text-main)] font-bold text-xs"
                                            placeholder="10"
                                            value={experience}
                                            onChange={(e) => setExperience(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] ml-1 opacity-70">Fees (₹)</label>
                                    <div className="relative group/input">
                                        <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={14} />
                                        <input
                                            type="number"
                                            required={role === 'doctor'}
                                            className="w-full pl-10 pr-4 py-4 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none transition-all text-[var(--text-main)] font-bold text-xs"
                                            placeholder="500"
                                            value={fees}
                                            onChange={(e) => setFees(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] ml-1 opacity-70">Location</label>
                                    <div className="relative group/input">
                                        <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={14} />
                                        <input
                                            type="text"
                                            required={role === 'doctor'}
                                            className="w-full pl-10 pr-4 py-4 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none transition-all text-[var(--text-main)] font-bold text-xs"
                                            placeholder="New York"
                                            value={location}
                                            onChange={(e) => setLocation(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <label className="text-[0.6rem] font-black text-[var(--text-muted)] block mb-1 ml-1 uppercase tracking-[0.3em] opacity-70">Proof of License (Credentials)</label>
                                <div
                                    className="border-2 border-dashed border-[var(--border-color)] rounded-2xl p-8 flex flex-col items-center justify-center gap-4 hover:border-[var(--accent)] transition-all cursor-pointer bg-[var(--bg-accent)]/10"
                                    onClick={() => setDocs([...docs, 'dummy-doc'])}
                                >
                                    <Upload className={`${docs.length > 0 ? 'text-emerald-400' : 'text-[var(--text-muted)]'} w-8 h-8`} />
                                    <span className="text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)]">
                                        {docs.length > 0 ? `${docs.length} Document(s) Attached` : 'Upload Digital Diploma / License'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[var(--text-main)] text-[var(--bg-page)] hover:scale-[1.02] active:scale-95 font-black py-6 rounded-2xl transition-all flex items-center justify-center space-x-3 disabled:opacity-50 shadow-2xl mt-10 uppercase tracking-[0.3em] text-[10px]"
                    >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <span>Initialize Account</span>}
                    </button>
                </form>

                <p className="text-center text-[var(--text-muted)] text-[0.65rem] font-black uppercase tracking-[0.2em] mt-12 opacity-70">
                    Already linked? <Link to="/login" className="text-[var(--accent)] hover:underline ml-2">Authorize Access</Link>
                </p>
            </div>
        </div>
    );
};

export default Register;
