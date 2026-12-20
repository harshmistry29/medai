import React, { useEffect, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import api, { API_URL } from '../utils/api';

const GoogleIcon = () => (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
        <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
);

const FacebookIcon = () => (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#1877F2" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
);

const SocialAuthButtons = ({ mode = 'login', role = 'patient' }) => {
    const [providers, setProviders] = useState({ google: null, facebook: null });
    const [activeProvider, setActiveProvider] = useState(null);
    const [notice, setNotice] = useState(null);

    useEffect(() => {
        let mounted = true;
        api.get('/auth/providers')
            .then(({ data }) => {
                if (mounted) {
                    setProviders({
                        google: Boolean(data?.google),
                        facebook: Boolean(data?.facebook)
                    });
                }
            })
            .catch(() => {
                if (mounted) {
                    setProviders({ google: false, facebook: false });
                }
            });
        return () => {
            mounted = false;
        };
    }, []);

    const handleSocialClick = (provider) => {
        setNotice(null);
        const label = provider === 'google' ? 'Google' : 'Facebook';
        const envHint = provider === 'google'
            ? 'GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET'
            : 'FACEBOOK_APP_ID & FACEBOOK_APP_SECRET';

        if (providers[provider] === false) {
            setNotice(`${label} ${mode === 'register' ? 'Sign-Up' : 'Sign-In'} isn't configured on this server yet. Add ${envHint} to the backend environment variables to enable it.`);
            return;
        }

        setActiveProvider(provider);
        const params = new URLSearchParams({ role });
        window.location.href = `${API_URL}/auth/oauth/${provider}?${params.toString()}`;
    };

    const actionText = mode === 'register' ? 'Sign up' : 'Continue';

    return (
        <div className="space-y-3 mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                    type="button"
                    disabled={Boolean(activeProvider)}
                    onClick={() => handleSocialClick('google')}
                    className="w-full py-3 px-4 rounded-2xl bg-[var(--bg-page)] hover:bg-[var(--bg-accent)]/60 border border-[var(--border-color)] text-[var(--text-main)] text-xs font-bold flex items-center justify-center gap-2.5 transition-all disabled:opacity-60"
                >
                    {activeProvider === 'google' ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleIcon />}
                    <span>{actionText} with Google</span>
                </button>
                <button
                    type="button"
                    disabled={Boolean(activeProvider)}
                    onClick={() => handleSocialClick('facebook')}
                    className="w-full py-3 px-4 rounded-2xl bg-[var(--bg-page)] hover:bg-[var(--bg-accent)]/60 border border-[var(--border-color)] text-[var(--text-main)] text-xs font-bold flex items-center justify-center gap-2.5 transition-all disabled:opacity-60"
                >
                    {activeProvider === 'facebook' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FacebookIcon />}
                    <span>{actionText} with Facebook</span>
                </button>
            </div>

            {notice && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs font-semibold flex items-start gap-2">
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>{notice}</span>
                </div>
            )}

            <div className="relative py-2 flex items-center gap-3">
                <div className="h-px flex-1 bg-[var(--border-color)]" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)]">
                    or {mode === 'register' ? 'sign up' : 'continue'} with email
                </span>
                <div className="h-px flex-1 bg-[var(--border-color)]" />
            </div>
        </div>
    );
};

export default SocialAuthButtons;
