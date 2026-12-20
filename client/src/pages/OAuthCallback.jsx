import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, AlertCircle, Activity } from 'lucide-react';
import useStore, { getHomeRouteForRole } from '../store/useStore';

const OAuthCallback = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const completeOAuthLogin = useStore((s) => s.completeOAuthLogin);
    const code = searchParams.get('code');
    const oauthError = searchParams.get('error');
    const paramError = oauthError || (!code ? 'Missing sign-in confirmation code. Please try signing in again.' : null);

    const [exchangeError, setExchangeError] = useState(null);
    const startedRef = useRef(false);

    useEffect(() => {
        if (startedRef.current || !code || oauthError) return;
        startedRef.current = true;

        completeOAuthLogin(code).then((result) => {
            if (result.ok) {
                navigate(getHomeRouteForRole(result.user?.role), { replace: true });
            } else {
                setExchangeError(result.error || 'Social sign-in failed. Please try again.');
            }
        });
    }, [code, oauthError, completeOAuthLogin, navigate]);

    const error = paramError || exchangeError;

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] flex items-center justify-center p-6">
            <div className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-3xl p-10 text-center shadow-2xl space-y-5">
                <div className="inline-flex items-center gap-2">
                    <div className="bg-[var(--accent)] text-[var(--accent-text)] p-2 rounded-lg">
                        <Activity className="w-5 h-5" />
                    </div>
                    <span className="text-xl font-bold">Med<span className="text-[var(--accent)]">AI</span></span>
                </div>

                {error ? (
                    <>
                        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-500 text-sm font-semibold flex items-center gap-2.5 text-left">
                            <AlertCircle size={18} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                        <Link
                            to="/login"
                            className="inline-block w-full py-3.5 rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] font-bold text-sm hover:opacity-90"
                        >
                            Back to Sign In
                        </Link>
                    </>
                ) : (
                    <div className="space-y-3 py-4">
                        <Loader2 className="w-10 h-10 text-[var(--accent)] animate-spin mx-auto" />
                        <h1 className="text-xl font-bold">Completing sign-in...</h1>
                        <p className="text-sm text-[var(--text-muted)]">Verifying your account and loading your portal.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default OAuthCallback;
