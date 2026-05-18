import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User, RefreshCcw } from 'lucide-react';
import axios from 'axios';
import useStore from '../store/useStore';

const MediBot = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: 'bot', text: 'Hello! I am MediBot. How can I assist with your health queries today?' }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);
    const { token, aiMode } = useStore();

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async () => {
        if (!input || loading) return;

        const userMessage = { role: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setLoading(true);

        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
            const { data } = await axios.post(
                `${API_URL}/ai/chat`,
                { message: input, mode: 'medibot', aiMode },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setMessages(prev => [...prev, { role: 'bot', text: data.message }]);
        } catch (error) {
            console.error('Chat error:', error);
            const message = error.response?.data?.message || "Sorry, I'm having trouble connecting right now.";
            setMessages(prev => [...prev, { role: 'bot', text: message }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-[100]">
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="bg-[var(--accent)] hover:opacity-90 text-white p-4 rounded-full shadow-2xl shadow-[var(--accent)]/30 transform hover:scale-110 transition-all group"
                >
                    <Bot className="w-8 h-8 group-hover:rotate-12 transition-transform" />
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 border-4 border-[var(--bg-page)] rounded-full" />
                </button>
            )}

            {isOpen && (
                <div className="bg-[var(--bg-page)] w-[380px] h-[500px] rounded-3xl shadow-2xl border border-[var(--text-muted)]/10 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                    <div className="p-4 bg-[var(--accent)] flex justify-between items-center text-white">
                        <div className="flex items-center gap-3">
                            <div className="bg-white/20 p-2 rounded-xl"><Bot className="w-5 h-5" /></div>
                            <div>
                                <h3 className="font-bold leading-none">MediBot</h3>
                                <span className="text-xs text-white/80">Always active</span>
                            </div>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="hover:bg-white/10 p-2 rounded-lg transition-colors">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                        {messages.map((m, i) => (
                            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[85%] p-4 rounded-2xl text-sm ${m.role === 'user'
                                    ? 'bg-[var(--accent)] text-white rounded-tr-none shadow-md'
                                    : 'bg-[var(--bg-card)] text-[var(--text-main)] rounded-tl-none border border-[var(--text-muted)]/5'
                                    }`}>
                                    {m.text}
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="flex justify-start">
                                <div className="bg-[var(--bg-card)] text-[var(--text-main)] p-4 rounded-2xl rounded-tl-none flex gap-1 border border-[var(--text-muted)]/5">
                                    <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce" />
                                    <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce delay-75" />
                                    <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce delay-150" />
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="p-4 bg-[var(--bg-page)] border-t border-[var(--text-muted)]/5 flex gap-2">
                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                            placeholder="Type your health query..."
                            className="flex-1 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-xl px-4 py-3 text-sm text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                        />
                        <button
                            onClick={handleSend}
                            className="bg-[var(--accent)] hover:opacity-90 text-white p-3 rounded-xl transition-all shadow-lg shadow-[var(--accent)]/20"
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
