import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Loader2, Activity } from 'lucide-react';
import useStore from '../store/useStore';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { login, loading, error } = useStore();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        await login(email, password);
        if (!useStore.getState().error) {
            navigate('/');
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-page)] p-6 relative overflow-hidden transition-colors duration-300">
            {/* Background Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 w-[600px] h-[600px] bg-[var(--accent)]/10 blur-[120px] rounded-full" />

            <div className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-3xl p-10 shadow-2xl backdrop-blur-xl">
                <div className="text-center mb-10">
                    <div className="inline-flex items-center gap-2 mb-6 group">
                        <div className="bg-[var(--accent)] p-2 rounded-lg group-hover:rotate-12 transition-transform">
                            <Activity className="text-white w-6 h-6" />
                        </div>
                        <span className="text-2xl font-bold text-[var(--text-main)] tracking-tight">HealthSense <span className="text-[var(--accent)]">AI</span></span>
                    </div>
                    <h1 className="text-3xl font-bold text-[var(--text-main)]">Welcome Back</h1>
                    <p className="text-[var(--text-muted)] mt-2">Log in to access your health portal.</p>
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-sm mb-8 flex items-center gap-3">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="text-sm font-medium text-[var(--text-muted)] block mb-2 uppercase tracking-wider">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                            <input
                                type="email"
                                required
                                className="w-full pl-12 pr-4 py-4 bg-[var(--bg-accent)] border border-[var(--text-muted)]/5 rounded-2xl focus:ring-2 focus:ring-[var(--accent)] focus:outline-none transition-all text-[var(--text-main)] placeholder:text-[var(--text-muted)]/50"
                                placeholder="name@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-sm font-medium text-[var(--text-muted)] block mb-2 uppercase tracking-wider">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                            <input
                                type="password"
                                required
                                className="w-full pl-12 pr-4 py-4 bg-[var(--bg-accent)] border border-[var(--text-muted)]/5 rounded-2xl focus:ring-2 focus:ring-[var(--accent)] focus:outline-none transition-all text-[var(--text-main)] placeholder:text-[var(--text-muted)]/50"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[var(--accent)] hover:opacity-90 text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center space-x-2 disabled:bg-[var(--bg-accent)] disabled:text-[var(--text-muted)] shadow-lg shadow-[var(--accent)]/20"
                    >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <span>Sign In</span>}
                    </button>
                </form>

                <p className="text-center text-[var(--text-muted)] text-sm mt-10">
                    Don't have an account? <Link to="/register" className="text-[var(--accent)] font-bold hover:underline">Join HealthSense AI</Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
