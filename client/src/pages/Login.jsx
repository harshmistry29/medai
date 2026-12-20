import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, Loader2, Activity, AlertCircle, Eye, EyeOff } from 'lucide-react';
import useStore, { getHomeRouteForRole } from '../store/useStore';
import SocialAuthButtons from '../components/SocialAuthButtons';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [searchParams] = useSearchParams();
    const expired = searchParams.get('expired') === 'true';
    const oauthError = searchParams.get('oauthError');

    const { login, loading, error, clearError } = useStore();
    const navigate = useNavigate();

    useEffect(() => {
        clearError();
    }, [clearError]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const result = await login(email, password);
        if (result.ok) {
            navigate(getHomeRouteForRole(result.user?.role), { replace: true });
        }
    };

    const displayError = error || oauthError;

    return (
        <div
            className="min-h-screen flex items-center justify-center bg-[var(--bg-page)] p-6 relative overflow-hidden transition-colors duration-300"
            style={{ backgroundImage: 'radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 55%)' }}
        >
            <div className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-3xl p-8 sm:p-10 shadow-2xl">
                <div className="text-center mb-7">
                    <Link to="/" className="inline-flex items-center gap-2 mb-5 group">
                        <div className="bg-[var(--accent)] text-[var(--accent-text)] p-2 rounded-lg group-hover:rotate-12 transition-transform">
                            <Activity className="w-6 h-6" />
                        </div>
                        <span className="text-2xl font-bold text-[var(--text-main)] tracking-tight">Med<span className="text-[var(--accent)]">AI</span></span>
                    </Link>
                    <h1 className="text-3xl font-bold text-[var(--text-main)]">Welcome Back</h1>
                    <p className="text-[var(--text-muted)] mt-1.5 text-sm">Log in to access your health portal.</p>
                </div>

                {expired && !displayError && (
                    <div className="bg-amber-500/10 border border-amber-500/30 text-amber-500 p-4 rounded-2xl text-xs font-bold mb-5 flex items-center gap-3">
                        <AlertCircle size={16} className="shrink-0" />
                        <span>Your session expired. Please sign in again to continue.</span>
                    </div>
                )}

                {displayError && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-xs font-semibold mb-5 flex items-center gap-3">
                        <AlertCircle size={16} className="shrink-0" />
                        <span>{displayError}</span>
                    </div>
                )}

                <SocialAuthButtons mode="login" />

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="text-xs font-bold text-[var(--text-muted)] block mb-2 uppercase tracking-wider">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                            <input
                                type="email"
                                autoComplete="email"
                                required
                                className="w-full pl-12 pr-4 py-3.5 bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl focus:ring-2 focus:ring-[var(--accent)] focus:outline-none transition-all text-[var(--text-main)] placeholder:text-[var(--text-muted)]/60"
                                placeholder="name@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-xs font-bold text-[var(--text-muted)] block mb-2 uppercase tracking-wider">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                required
                                className="w-full pl-12 pr-12 py-3.5 bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl focus:ring-2 focus:ring-[var(--accent)] focus:outline-none transition-all text-[var(--text-main)] placeholder:text-[var(--text-muted)]/60"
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
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[var(--accent)] hover:opacity-90 text-[var(--accent-text)] font-bold py-4 rounded-2xl transition-all flex items-center justify-center space-x-2 disabled:opacity-50 shadow-lg shadow-[var(--accent)]/20 mt-2"
                    >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <span>Sign In</span>}
                    </button>
                </form>

                <p className="text-center text-[var(--text-muted)] text-sm mt-7">
                    Don't have an account? <Link to="/register" className="text-[var(--accent)] font-bold hover:underline">Create an account</Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
