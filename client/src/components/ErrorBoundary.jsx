import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, errorMessage: '' };
    }

    static getDerivedStateFromError(error) {
        return {
            hasError: true,
            errorMessage: error?.message || 'An unexpected rendering error occurred.'
        };
    }

    componentDidCatch(error, info) {
        console.error('[MedAI ErrorBoundary]', error, info?.componentStack);
    }

    handleReload = () => {
        window.location.reload();
    };

    handleGoHome = () => {
        window.location.href = '/';
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] flex items-center justify-center p-6">
                    <div className="max-w-md w-full bg-[var(--bg-card)] border border-[var(--border-color)] rounded-3xl p-8 text-center shadow-2xl space-y-5">
                        <div className="w-16 h-16 rounded-2xl bg-red-500/15 text-red-500 flex items-center justify-center mx-auto">
                            <AlertTriangle className="w-8 h-8" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-black mb-2">Something went wrong</h1>
                            <p className="text-sm text-[var(--text-muted)]">
                                {this.state.errorMessage}
                            </p>
                        </div>
                        <div className="flex gap-3 pt-2">
                            <button
                                onClick={this.handleGoHome}
                                className="flex-1 py-3 rounded-2xl border border-[var(--border-color)] text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[var(--bg-accent)]"
                            >
                                <Home size={14} /> Home
                            </button>
                            <button
                                onClick={this.handleReload}
                                className="flex-1 py-3 rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 hover:opacity-90"
                            >
                                <RefreshCw size={14} /> Reload
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
