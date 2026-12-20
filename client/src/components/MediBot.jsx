import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Bot, RotateCcw, AlertTriangle } from 'lucide-react';
import api, { API_URL } from '../utils/api';
import useStore from '../store/useStore';
import { renderSafeMarkdown } from '../utils/markdown';

const INITIAL_MESSAGE = {
    role: 'bot',
    text: 'Hello! I am **MediBot**. Ask me general health, nutrition, or wellness questions. For emergencies, always call local emergency services.'
};

const QUICK_PROMPTS = [
    'Healthy breakfast ideas',
    'Tips to manage blood pressure',
    'Daily hydration targets'
];

const getStorageKey = (userId) => (userId ? `medibot_messages_${userId}` : null);

const loadStoredMessages = (userId) => {
    const key = getStorageKey(userId);
    if (!key) return [INITIAL_MESSAGE];
    try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return [INITIAL_MESSAGE];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : [INITIAL_MESSAGE];
    } catch {
        return [INITIAL_MESSAGE];
    }
};

const MediBot = () => {
    const userId = useStore((s) => s.user?._id);
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState(() => loadStoredMessages(userId));
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);
    const abortControllerRef = useRef(null);

    useEffect(() => {
        setMessages(loadStoredMessages(userId));
    }, [userId]);

    useEffect(() => {
        const key = getStorageKey(userId);
        if (!key) return;
        try {
            sessionStorage.setItem(key, JSON.stringify(messages.slice(-30)));
        } catch {
            // Ignore storage quota/availability errors
        }
    }, [messages, userId]);

    useEffect(() => {
        if (isOpen) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isOpen]);

    useEffect(() => {
        return () => {
            abortControllerRef.current?.abort();
        };
    }, []);

    const streamMessage = async (trimmed, history, signal) => {
        const token = localStorage.getItem('token');
        const headers = { 'Content-Type': 'application/json' };
        if (token && token !== 'null' && token !== 'undefined') {
            headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(`${API_URL}/ai/chat/stream`, {
            method: 'POST',
            headers,
            credentials: 'include',
            body: JSON.stringify({ message: trimmed, mode: 'medibot', history }),
            signal
        });

        if (!response.ok || !response.body) {
            throw new Error(`Stream unavailable (${response.status})`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        let sawEmergency = false;
        let receivedChunk = false;

        setMessages((prev) => [...prev.slice(-29), { role: 'bot', text: '', streaming: true }]);

        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const blocks = buffer.split('\n\n');
            buffer = blocks.pop() || '';

            for (const block of blocks) {
                const lines = block.split('\n');
                let eventName = 'message';
                let dataLine = '';
                for (const line of lines) {
                    if (line.startsWith('event:')) eventName = line.slice(6).trim();
                    if (line.startsWith('data:')) dataLine += line.slice(5).trim();
                }
                if (!dataLine) continue;

                let parsed;
                try {
                    parsed = JSON.parse(dataLine);
                } catch {
                    continue;
                }

                if (eventName === 'chunk' && parsed.text) {
                    receivedChunk = true;
                    accumulated += parsed.text;
                    setMessages((prev) => {
                        const copy = [...prev];
                        copy[copy.length - 1] = { role: 'bot', text: accumulated, streaming: true };
                        return copy;
                    });
                } else if (eventName === 'done') {
                    sawEmergency = Boolean(parsed.emergencyFlag);
                } else if (eventName === 'error') {
                    throw new Error(parsed.message || 'Streaming failed');
                }
            }
        }

        if (!receivedChunk) {
            throw new Error('No chunks received');
        }

        setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { role: 'bot', text: accumulated, emergencyFlag: sawEmergency };
            return copy;
        });
    };

    const sendMessage = async (textToSend) => {
        const trimmed = String(textToSend || '').trim();
        if (!trimmed || loading) return;

        const history = messages.slice(-8).map((m) => ({ role: m.role, text: m.text }));
        setMessages((prev) => [...prev.slice(-29), { role: 'user', text: trimmed }]);
        setInput('');
        setLoading(true);

        abortControllerRef.current?.abort();
        const controller = new AbortController();
        abortControllerRef.current = controller;

        try {
            await streamMessage(trimmed, history, controller.signal);
        } catch (streamErr) {
            if (streamErr.name === 'AbortError' || streamErr.name === 'CanceledError') return;
            // Fallback cleanly to non-streaming /ai/chat
            try {
                const { data } = await api.post(
                    '/ai/chat',
                    { message: trimmed, mode: 'medibot', history },
                    { signal: controller.signal }
                );
                setMessages((prev) => {
                    const base = prev[prev.length - 1]?.streaming ? prev.slice(0, -1) : prev;
                    return [...base.slice(-29), { role: 'bot', text: data.message, emergencyFlag: Boolean(data.emergencyFlag) }];
                });
            } catch (error) {
                if (error.name === 'CanceledError' || error.name === 'AbortError') return;
                const message = error.response?.data?.message || "Sorry, I'm having trouble connecting right now.";
                setMessages((prev) => {
                    const base = prev[prev.length - 1]?.streaming ? prev.slice(0, -1) : prev;
                    return [...base.slice(-29), { role: 'bot', text: message }];
                });
            }
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        abortControllerRef.current?.abort();
        setLoading(false);
        setMessages([INITIAL_MESSAGE]);
        const key = getStorageKey(userId);
        if (key) {
            try {
                sessionStorage.removeItem(key);
            } catch {
                // Ignore storage availability errors
            }
        }
    };

    return (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[100]">
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="bg-[var(--accent)] hover:opacity-90 text-[var(--accent-text)] p-4 rounded-full shadow-2xl shadow-[var(--accent)]/30 transform hover:scale-110 transition-all group"
                    aria-label="Open MediBot Assistant"
                >
                    <Bot className="w-7 h-7 sm:w-8 sm:h-8 group-hover:rotate-12 transition-transform" />
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 border-4 border-[var(--bg-page)] rounded-full" />
                </button>
            )}

            {isOpen && (
                <div className="bg-[var(--bg-page)] w-[calc(100vw-2rem)] sm:w-[390px] h-[min(540px,calc(100vh-6rem))] rounded-3xl shadow-2xl border border-[var(--border-color)] flex flex-col overflow-hidden">
                    <div className="p-4 bg-[var(--accent)] flex justify-between items-center text-[var(--accent-text)] shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="bg-black/15 p-2 rounded-xl"><Bot className="w-5 h-5" /></div>
                            <div>
                                <h3 className="font-bold leading-none">MediBot</h3>
                                <span className="text-[11px] opacity-85">Streaming health assistant</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            <button onClick={handleReset} title="Clear Chat" className="hover:bg-black/10 p-2 rounded-lg transition-colors">
                                <RotateCcw className="w-4 h-4" />
                            </button>
                            <button onClick={() => setIsOpen(false)} title="Close" className="hover:bg-black/10 p-2 rounded-lg transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                        {messages.map((m, i) => (
                            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                {m.role === 'user' ? (
                                    <div className="max-w-[85%] px-4 py-3 rounded-2xl text-sm bg-[var(--accent)] text-[var(--accent-text)] rounded-tr-none shadow-md font-medium whitespace-pre-wrap">
                                        {m.text}
                                    </div>
                                ) : (
                                    <div className={`max-w-[90%] px-4 py-3 rounded-2xl text-sm rounded-tl-none border ${m.emergencyFlag
                                        ? 'bg-red-500/10 border-red-500/40 text-red-500'
                                        : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-main)]'
                                        }`}>
                                        {m.emergencyFlag && (
                                            <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider mb-1.5">
                                                <AlertTriangle size={14} /> Emergency Notice
                                            </div>
                                        )}
                                        <div
                                            className="medibot-md break-words [&>p:last-child]:mb-0"
                                            dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(m.text || '...') }}
                                        />
                                    </div>
                                )}
                            </div>
                        ))}
                        {messages.length === 1 && !loading && (
                            <div className="flex flex-wrap gap-1.5 pt-2">
                                {QUICK_PROMPTS.map((prompt) => (
                                    <button
                                        key={prompt}
                                        onClick={() => sendMessage(prompt)}
                                        className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--accent)] hover:border-[var(--accent)]/50 transition-colors"
                                    >
                                        {prompt}
                                    </button>
                                ))}
                            </div>
                        )}
                        {loading && !messages[messages.length - 1]?.streaming && (
                            <div className="flex justify-start">
                                <div className="bg-[var(--bg-card)] text-[var(--text-main)] p-4 rounded-2xl rounded-tl-none flex gap-1 border border-[var(--border-color)]">
                                    <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce" />
                                    <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce delay-75" />
                                    <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce delay-150" />
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="px-4 py-1.5 bg-[var(--bg-card)]/60 border-t border-[var(--border-color)]/60 text-[10px] text-[var(--text-muted)] text-center shrink-0">
                        Informational only — consult a licensed doctor for diagnosis or prescriptions.
                    </div>

                    <div className="p-3 bg-[var(--bg-page)] border-t border-[var(--border-color)] flex gap-2 shrink-0">
                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
                            placeholder="Ask a health question..."
                            className="flex-1 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl px-4 py-3 text-sm text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                        />
                        <button
                            onClick={() => sendMessage(input)}
                            disabled={loading || !input.trim()}
                            className="bg-[var(--accent)] hover:opacity-90 disabled:opacity-40 text-[var(--accent-text)] p-3 rounded-xl transition-all shadow-lg shadow-[var(--accent)]/20"
                            aria-label="Send message"
                        >
                            <Send className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MediBot;
