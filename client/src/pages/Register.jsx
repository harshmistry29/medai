import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Loader2, Activity, UserCircle } from 'lucide-react';
import useStore from '../store/useStore';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('patient');
    const { register, loading, error } = useStore();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        await register(name, email, password, role);
        if (!useStore.getState().error) {
            navigate('/');
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6 relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 w-[600px] h-[600px] bg-purple-600/10 blur-[120px] rounded-full" />

            <div className="w-full max-w-md bg-slate-900 border border-white/10 rounded-3xl p-10 shadow-2xl backdrop-blur-xl">
                <div className="text-center mb-10">
                    <div className="inline-flex items-center gap-2 mb-6 group">
                        <div className="bg-blue-600 p-2 rounded-lg group-hover:rotate-12 transition-transform">
                            <Activity className="text-white w-6 h-6" />
                        </div>
                        <span className="text-2xl font-bold text-white tracking-tight">Med<span className="text-blue-500">AI</span></span>
                    </div>
                    <h1 className="text-3xl font-bold text-white">Create Account</h1>
                    <p className="text-slate-500 mt-2">Join thousands for better healthcare.</p>
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-sm mb-8">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="flex gap-4 p-2 bg-slate-800/50 rounded-2xl mb-4">
                        <button
                            type="button"
                            onClick={() => setRole('patient')}
                            className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${role === 'patient' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-white'}`}
                        >
                            Patient
                        </button>
                        <button
                            type="button"
                            onClick={() => setRole('doctor')}
                            className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${role === 'doctor' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-white'}`}
                        >
                            Doctor
                        </button>
                    </div>

                    <div>
                        <label className="text-sm font-medium text-slate-400 block mb-2 uppercase tracking-wider">Full Name</label>
                        <div className="relative">
                            <UserCircle className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                            <input
                                type="text"
                                required
                                className="w-full pl-12 pr-4 py-4 bg-slate-800 border border-white/5 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all text-white placeholder:text-slate-600"
                                placeholder="John Doe"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-sm font-medium text-slate-400 block mb-2 uppercase tracking-wider">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                            <input
                                type="email"
                                required
                                className="w-full pl-12 pr-4 py-4 bg-slate-800 border border-white/5 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all text-white placeholder:text-slate-600"
                                placeholder="name@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-sm font-medium text-slate-400 block mb-2 uppercase tracking-wider">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                            <input
                                type="password"
                                required
                                className="w-full pl-12 pr-4 py-4 bg-slate-800 border border-white/5 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all text-white placeholder:text-slate-600"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center space-x-2 disabled:bg-slate-800 disabled:text-slate-500 shadow-lg shadow-blue-600/20"
                    >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <span>Create Account</span>}
                    </button>
                </form>

                <p className="text-center text-slate-500 text-sm mt-10">
                    Already have an account? <Link to="/login" className="text-blue-500 font-bold hover:underline">Log in</Link>
                </p>
            </div>
        </div>
    );
};

export default Register;
