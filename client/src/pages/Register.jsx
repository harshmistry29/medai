import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Mail, Lock, Loader2, Activity, UserCircle, Stethoscope,
    IndianRupee, Briefcase, MapPin, ShieldCheck, AlertCircle, Eye, EyeOff
} from 'lucide-react';
import useStore, { getHomeRouteForRole } from '../store/useStore';
import SocialAuthButtons from '../components/SocialAuthButtons';

const getPasswordStrength = (pw) => {
    if (!pw) return { score: 0, label: '', color: 'bg-[var(--border-color)]' };
    let score = 0;
    if (pw.length >= 8) score += 1;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
    if (/\d/.test(pw)) score += 1;
    if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score += 1;

    if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500' };
    if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
    if (score === 3) return { score: 3, label: 'Good', color: 'bg-blue-500' };
    return { score: 4, label: 'Strong', color: 'bg-emerald-500' };
};

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [role, setRole] = useState('patient');

    const [specialty, setSpecialty] = useState('');
    const [fees, setFees] = useState('');
    const [experience, setExperience] = useState('');
    const [location, setLocation] = useState('');
    const [registrationNumber, setRegistrationNumber] = useState('');
    const [credentialUrl, setCredentialUrl] = useState('');
    const [localError, setLocalError] = useState(null);

    const { register, loading, error, clearError } = useStore();
    const navigate = useNavigate();

    useEffect(() => {
        clearError();
    }, [clearError]);

    const strength = useMemo(() => getPasswordStrength(password), [password]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLocalError(null);

        if (password.length < 8) {
            setLocalError('Password must be at least 8 characters long.');
            return;
        }

        const extraData = role === 'doctor' ? {
            specialty: specialty.trim(),
            fees: Number(fees),
            experience: Number(experience),
            location: location.trim(),
            registrationNumber: registrationNumber.trim(),
            verificationDocs: credentialUrl.trim()
                ? [{ type: 'License Document', url: credentialUrl.trim() }]
                : []
        } : {};

        const result = await register(name.trim(), email.trim(), password, role, extraData);
        if (result.ok) {
            navigate(getHomeRouteForRole(result.user?.role), { replace: true });
        }
    };

    const displayError = localError || error;

    return (
        <div
            className="min-h-screen flex items-center justify-center bg-[var(--bg-page)] p-6 relative overflow-hidden transition-colors duration-300"
            style={{ backgroundImage: 'radial-gradient(circle at 80% 15%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 50%)' }}
        >
            <div className="w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 sm:p-10 shadow-2xl transition-all my-8">
                <div className="text-center mb-7">
                    <Link to="/" className="inline-flex items-center gap-3 mb-4 group">
                        <div className="bg-gradient-to-br from-[var(--accent)] to-indigo-500 p-2.5 rounded-2xl shadow-lg group-hover:rotate-12 transition-transform">
                            <Activity className="text-white w-6 h-6" />
                        </div>
                        <span className="text-3xl font-black text-[var(--text-main)] tracking-tighter italic">MED<span className="text-[var(--accent)]">AI</span></span>
                    </Link>
                    <h1 className="text-3xl font-black text-[var(--text-main)] tracking-tight">Create Your Account</h1>
                    <p className="text-[var(--text-muted)] mt-1.5 text-sm font-medium">Join MedAI as a patient or healthcare specialist.</p>
                </div>

                {displayError && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-2xl text-xs font-bold mb-5 flex items-center gap-2.5">
                        <AlertCircle size={16} className="shrink-0" />
                        <span>{displayError}</span>
                    </div>
                )}

                <div className="flex gap-3 p-1.5 bg-[var(--bg-accent)]/50 border border-[var(--border-color)] rounded-2xl mb-5">
                    <button
                        type="button"
                        onClick={() => setRole('patient')}
                        className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${role === 'patient' ? 'bg-[var(--text-main)] text-[var(--bg-page)] shadow-lg' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}
                    >
                        Patient
                    </button>
                    <button
                        type="button"
                        onClick={() => setRole('doctor')}
                        className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${role === 'doctor' ? 'bg-[var(--text-main)] text-[var(--bg-page)] shadow-lg' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}
                    >
                        Doctor
                    </button>
                </div>

                <SocialAuthButtons mode="register" role={role} />

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-[var(--text-muted)] block uppercase tracking-wider">Full Name</label>
                        <div className="relative">
                            <UserCircle className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                            <input
                                type="text"
                                autoComplete="name"
                                required
                                minLength={2}
                                className="w-full pl-11 pr-4 py-3.5 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-2xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none transition-all text-[var(--text-main)] text-sm font-medium placeholder:text-[var(--text-muted)]/50"
                                placeholder="e.g. Aarav Patel"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-[var(--text-muted)] block uppercase tracking-wider">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                            <input
                                type="email"
                                autoComplete="email"
                                required
                                className="w-full pl-11 pr-4 py-3.5 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-2xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none transition-all text-[var(--text-main)] text-sm font-medium placeholder:text-[var(--text-muted)]/50"
                                placeholder="name@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Password (min 8 chars)</label>
                            {password && (
                                <span className="text-[11px] font-bold text-[var(--text-muted)]">{strength.label}</span>
                            )}
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                required
                                minLength={8}
                                className="w-full pl-11 pr-11 py-3.5 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-2xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none transition-all text-[var(--text-main)] text-sm font-medium placeholder:text-[var(--text-muted)]/50"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                        {password && (
                            <div className="grid grid-cols-4 gap-1.5 pt-1">
                                {[1, 2, 3, 4].map((step) => (
                                    <div
                                        key={step}
                                        className={`h-1.5 rounded-full transition-colors ${step <= strength.score ? strength.color : 'bg-[var(--border-color)]/50'}`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {role === 'doctor' && (
                        <div className="space-y-4 pt-5 border-t border-[var(--border-color)]/50">
                            <div className="flex items-center gap-2 text-[var(--accent)]">
                                <Stethoscope size={18} />
                                <span className="text-xs font-black uppercase tracking-wider">Clinical Credentials</span>
                            </div>
                            <p className="text-xs text-amber-500 font-semibold bg-amber-500/10 border border-amber-500/25 rounded-xl px-4 py-3">
                                New doctor profiles start as pending verification until an administrator reviews your registration ID.
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Specialty</label>
                                    <div className="relative">
                                        <Activity className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={15} />
                                        <input
                                            type="text"
                                            required={role === 'doctor'}
                                            className="w-full pl-10 pr-3 py-3 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] text-sm"
                                            placeholder="Cardiology"
                                            value={specialty}
                                            onChange={(e) => setSpecialty(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Experience (Yrs)</label>
                                    <div className="relative">
                                        <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={15} />
                                        <input
                                            type="number"
                                            min="0"
                                            max="80"
                                            required={role === 'doctor'}
                                            className="w-full pl-10 pr-3 py-3 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] text-sm"
                                            placeholder="8"
                                            value={experience}
                                            onChange={(e) => setExperience(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Fees (₹)</label>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={15} />
                                        <input
                                            type="number"
                                            min="0"
                                            max="100000"
                                            required={role === 'doctor'}
                                            className="w-full pl-10 pr-3 py-3 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] text-sm"
                                            placeholder="500"
                                            value={fees}
                                            onChange={(e) => setFees(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">City / Location</label>
                                    <div className="relative">
                                        <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={15} />
                                        <input
                                            type="text"
                                            required={role === 'doctor'}
                                            className="w-full pl-10 pr-3 py-3 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] text-sm"
                                            placeholder="Mumbai"
                                            value={location}
                                            onChange={(e) => setLocation(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Medical Registration / NMC ID</label>
                                <div className="relative">
                                    <ShieldCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={15} />
                                    <input
                                        type="text"
                                        className="w-full pl-10 pr-3 py-3 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] text-sm"
                                        placeholder="e.g. NMC-2024-12345"
                                        value={registrationNumber}
                                        onChange={(e) => setRegistrationNumber(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">License Document Link (Optional)</label>
                                <input
                                    type="url"
                                    className="w-full px-4 py-3 bg-[var(--bg-accent)]/30 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none text-[var(--text-main)] text-sm"
                                    placeholder="https://drive.google.com/..."
                                    value={credentialUrl}
                                    onChange={(e) => setCredentialUrl(e.target.value)}
                                />
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[var(--text-main)] text-[var(--bg-page)] hover:opacity-90 active:scale-[0.99] font-black py-4 rounded-2xl transition-all flex items-center justify-center space-x-2 disabled:opacity-50 shadow-xl mt-4 uppercase tracking-wider text-xs"
                    >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <span>Create Account</span>}
                    </button>
                </form>

                <p className="text-center text-[var(--text-muted)] text-sm mt-7">
                    Already have an account? <Link to="/login" className="text-[var(--accent)] font-bold hover:underline">Sign In</Link>
                </p>
            </div>
        </div>
    );
};

export default Register;
