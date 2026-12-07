import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Bot, RotateCcw } from 'lucide-react';
import api from '../utils/api';
import useStore from '../store/useStore';

const INITIAL_MESSAGE = {
    role: 'bot',
    text: 'Hello! I am MediBot. How can I assist with your health queries today?'
};

const QUICK_PROMPTS = [
    'Healthy breakfast ideas',
    'Tips to manage blood pressure',
    'Daily hydration targets'
];

const MediBot = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([INITIAL_MESSAGE]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);
    const abortControllerRef = useRef(null);
    const { aiMode } = useStore();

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

    const sendMessage = async (textToSend) => {
        const trimmed = String(textToSend || '').trim();
        if (!trimmed || loading) return;

        setMessages((prev) => [...prev.slice(-29), { role: 'user', text: trimmed }]);
        setInput('');
        setLoading(true);

        abortControllerRef.current?.abort();
        const controller = new AbortController();
        abortControllerRef.current = controller;

        try {
            const { data } = await api.post(
                '/ai/chat',
                { message: trimmed, mode: 'medibot', aiMode },
                { signal: controller.signal }
            );
            setMessages((prev) => [...prev.slice(-29), { role: 'bot', text: data.message }]);
        } catch (error) {
            if (error.name === 'CanceledError' || error.name === 'AbortError') return;
            const message = error.response?.data?.message || "Sorry, I'm having trouble connecting right now.";
            setMessages((prev) => [...prev.slice(-29), { role: 'bot', text: message }]);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        abortControllerRef.current?.abort();
        setLoading(false);
        setMessages([INITIAL_MESSAGE]);
    };

    return (
        <div className="fixed bottom-6 right-6 z-[100]">
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="bg-[var(--accent)] hover:opacity-90 text-[var(--accent-text)] p-4 rounded-full shadow-2xl shadow-[var(--accent)]/30 transform hover:scale-110 transition-transform group"
                    aria-label="Open MediBot Assistant"
                >
                    <Bot className="w-7 h-7" />
                    <div className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-[var(--bg-page)] rounded-full" />
                </button>
            )}

            {isOpen && (
                <div className="bg-[var(--bg-page)] w-[360px] sm:w-[380px] h-[500px] rounded-3xl shadow-2xl border border-[var(--border-color)] flex flex-col overflow-hidden">
                    <div className="p-4 bg-[var(--accent)] flex justify-between items-center text-[var(--accent-text)]">
                        <div className="flex items-center gap-3">
                            <div className="bg-black/10 p-2 rounded-xl"><Bot className="w-5 h-5" /></div>
                            <div>
                                <h3 className="font-bold leading-none">MediBot</h3>
                                <span className="text-xs opacity-80">{aiMode === 'local' ? 'Local AI' : 'Cloud AI'}</span>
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
                                <div className={`max-w-[85%] p-3.5 rounded-2xl text-sm ${m.role === 'user'
                                    ? 'bg-[var(--accent)] text-[var(--accent-text)] rounded-tr-none shadow-md font-medium'
                                    : 'bg-[var(--bg-card)] text-[var(--text-main)] rounded-tl-none border border-[var(--border-color)]'
                                    }`}>
                                    {m.text}
                                </div>
                            </div>
                        ))}
                        {messages.length === 1 && !loading && (
                            <div className="flex flex-wrap gap-1.5 pt-2">
                                {QUICK_PROMPTS.map((prompt) => (
                                    <button
                                        key={prompt}
                                        onClick={() => sendMessage(prompt)}
                                        className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-[var(--bg-card)] border border-[var(--text-muted)]/15 text-[var(--text-muted)] hover:text-[var(--accent)] hover:border-[var(--accent)]/40 transition-colors"
                                    >
                                        {prompt}
                                    </button>
                                ))}
                            </div>
                        )}
                        {loading && (
                            <div className="flex justify-start">
                                <div className="bg-[var(--bg-card)] text-[var(--text-main)] px-4 py-3 rounded-2xl rounded-tl-none flex gap-1.5 border border-[var(--text-muted)]/10">
                                    <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce" />
                                    <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce delay-75" />
                                    <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce delay-150" />
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="p-3 bg-[var(--bg-page)] border-t border-[var(--text-muted)]/10 flex gap-2">
                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
                            placeholder="Type your health query..."
                            className="flex-1 bg-[var(--bg-card)] border border-[var(--text-muted)]/15 rounded-xl px-4 py-2.5 text-sm text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                        />
                        <button
                            onClick={() => sendMessage(input)}
                            disabled={loading || !input.trim()}
                            className="bg-[var(--accent)] hover:opacity-90 disabled:opacity-40 text-[var(--accent-text)] p-2.5 rounded-xl transition-opacity shadow-md"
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
