import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import axios from 'axios';
import { Activity, User, Calendar, Clock, AlertTriangle, Sparkles, Plus, Search, FileText, CheckCircle, Heart, Thermometer, ShieldAlert, ChevronRight, Scale, Droplet, Wind, X } from 'lucide-react';
import useStore from '../store/useStore';

const DoctorPatients = () => {
    const [patients, setPatients] = useState([]);
    const [filteredPatients, setFilteredPatients] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [healthProfile, setHealthProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [profileLoading, setProfileLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    
    // AI Clinical Synthesis state
    const [aiLoading, setAiLoading] = useState(false);
    const [aiReport, setAiReport] = useState('');
    
    // Log Modal state
    const [isLogModalOpen, setIsLogModalOpen] = useState(false);
    const [formData, setFormData] = useState({
        systolic: '',
        diastolic: '',
        bloodSugar: '',
        heartRate: '',
        testosterone: '',
        cholesterolTotal: '',
        cholesterolLdl: '',
        cholesterolHdl: '',
        oxygenLevel: '',
        bodyTemperature: '',
        weight: '',
        height: '',
        notes: ''
    });

    const { token, aiMode } = useStore();
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

    // Parse markdown into styled HTML matching our dark theme
    const parseMarkdown = (text) => {
        if (!text) return '';
        let html = text;
        // Clean ANSWER: prefix if present
        html = html.replace(/^ANSWER:\s*/i, '');
        // Headers
        html = html.replace(/^### (.*$)/gim, '<h4 class="text-base font-black text-[var(--text-main)] mt-6 mb-2 uppercase italic tracking-wider border-l-4 border-[var(--accent)] pl-3">$1</h4>');
        html = html.replace(/^## (.*$)/gim, '<h3 class="text-xl font-black text-[var(--accent)] mt-8 mb-3 uppercase italic">$1</h3>');
        html = html.replace(/^# (.*$)/gim, '<h2 class="text-2xl font-black text-[var(--text-main)] mt-10 mb-4 uppercase italic">$1</h2>');
        // Bold
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-black text-[var(--text-main)]">$1</strong>');
        // Bullet points
        html = html.replace(/^\s*-\s*(.*$)/gim, '<li class="ml-6 list-disc text-sm text-[var(--text-main)]/90 mb-2 font-medium">$1</li>');
        // Paragraphs
        html = html.replace(/\n\n/g, '</p><p class="text-sm text-[var(--text-main)]/80 leading-relaxed mb-4">');
        // Line breaks
        html = html.replace(/\n/g, '<br />');
        return `<p class="text-sm text-[var(--text-main)]/80 leading-relaxed mb-4">${html}</p>`;
    };

    // Load patients from doctor's appointments
    useEffect(() => {
        const fetchPatientsFromAppointments = async () => {
            try {
                setLoading(true);
                const { data } = await axios.get(`${API_URL}/appointments`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                
                // Extract unique patients
                const patientsMap = new Map();
                data.forEach(app => {
                    if (app.patientId) {
                        patientsMap.set(app.patientId._id, app.patientId);
                    }
                });
                
                const uniquePatients = Array.from(patientsMap.values());
                setPatients(uniquePatients);
                setFilteredPatients(uniquePatients);

                // Check if there is a pre-selected patient in local storage (from completed appointments)
                const preselectedPatientId = localStorage.getItem('preselected_patient_id');
                if (preselectedPatientId) {
                    const found = uniquePatients.find(p => p._id === preselectedPatientId);
                    if (found) {
                        setSelectedPatient(found);
                    }
                    localStorage.removeItem('preselected_patient_id');
                }
            } catch (error) {
                console.error('Error fetching patients:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchPatientsFromAppointments();
    }, [token]);

    // Filter patients on search
    useEffect(() => {
        const query = searchQuery.toLowerCase().trim();
        if (!query) {
            setFilteredPatients(patients);
        } else {
            setFilteredPatients(
                patients.filter(
                    p => p.name?.toLowerCase().includes(query) || p.email?.toLowerCase().includes(query)
                )
            );
        }
    }, [searchQuery, patients]);

    // Fetch patient health profile when patient changes
    useEffect(() => {
        if (!selectedPatient) {
            setHealthProfile(null);
            setAiReport('');
            return;
        }

        const fetchHealthProfile = async () => {
            try {
                setProfileLoading(true);
                setAiReport('');
                const { data } = await axios.get(`${API_URL}/health/patient/${selectedPatient._id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setHealthProfile(data);
            } catch (error) {
                console.error('Error fetching health profile:', error);
            } finally {
                setProfileLoading(false);
            }
        };

        fetchHealthProfile();
    }, [selectedPatient, token]);

    // Handle form input change
    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    // Post new diagnostic reading
    const handleLogSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                bloodPressure: {
                    systolic: formData.systolic ? Number(formData.systolic) : undefined,
                    diastolic: formData.diastolic ? Number(formData.diastolic) : undefined
                },
                bloodSugar: formData.bloodSugar ? Number(formData.bloodSugar) : undefined,
                heartRate: formData.heartRate ? Number(formData.heartRate) : undefined,
                testosterone: formData.testosterone ? Number(formData.testosterone) : undefined,
                cholesterol: {
                    total: formData.cholesterolTotal ? Number(formData.cholesterolTotal) : undefined,
                    ldl: formData.cholesterolLdl ? Number(formData.cholesterolLdl) : undefined,
                    hdl: formData.cholesterolHdl ? Number(formData.cholesterolHdl) : undefined
                },
                oxygenLevel: formData.oxygenLevel ? Number(formData.oxygenLevel) : undefined,
                bodyTemperature: formData.bodyTemperature ? Number(formData.bodyTemperature) : undefined,
                weight: formData.weight ? Number(formData.weight) : undefined,
                height: formData.height ? Number(formData.height) : undefined,
                notes: formData.notes || ''
            };

            const { data } = await axios.post(`${API_URL}/health/patient/${selectedPatient._id}`, payload, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setHealthProfile(data);
            setIsLogModalOpen(false);
            
            // Clear form
            setFormData({
                systolic: '',
                diastolic: '',
                bloodSugar: '',
                heartRate: '',
                testosterone: '',
                cholesterolTotal: '',
                cholesterolLdl: '',
                cholesterolHdl: '',
                oxygenLevel: '',
                bodyTemperature: '',
                weight: '',
                height: '',
                notes: ''
            });
        } catch (error) {
            console.error('Error logging diagnostic telemetry:', error);
            alert('Failed to save diagnostic metrics.');
        }
    };

    // Synthesize Gemini AI Clinical Summary
    const handleAiSynthesis = async () => {
        if (!healthProfile || !healthProfile.metrics || healthProfile.metrics.length === 0) {
            alert('Insufficient medical records to run AI Diagnostic synthesis.');
            return;
        }

        try {
            setAiLoading(true);
            setAiReport('');

            const sortedMetrics = [...healthProfile.metrics].sort((a, b) => new Date(b.date) - new Date(a.date));
            const latest = sortedMetrics[0];

            // Build health log description for AI
            const historyPrompt = sortedMetrics.slice(0, 5).map(m => {
                const bp = m.bloodPressure ? `${m.bloodPressure.systolic}/${m.bloodPressure.diastolic} mmHg` : 'N/A';
                const chol = m.cholesterol ? `Total: ${m.cholesterol.total || 'N/A'}, LDL: ${m.cholesterol.ldl || 'N/A'}, HDL: ${m.cholesterol.hdl || 'N/A'}` : 'N/A';
                return `- Date: ${new Date(m.date).toLocaleDateString()}, BP: ${bp}, Blood Sugar: ${m.bloodSugar || 'N/A'} mg/dL, HR: ${m.heartRate || 'N/A'} bpm, SpO2: ${m.oxygenLevel || 'N/A'}%, Temp: ${m.bodyTemperature || 'N/A'}°C, Testosterone: ${m.testosterone || 'N/A'} ng/dL, Wt: ${m.weight || 'N/A'}kg, Ht: ${m.height || 'N/A'}cm, Notes: ${m.notes || 'None'}`;
            }).join('\n');

            const messagePrompt = `Synthesize this patient's medical history telemetry list.
            
Patient Name: ${selectedPatient.name}
Email: ${selectedPatient.email}

Clinical History Logs:
${historyPrompt}

As an AI Clinical Decision Support assistant in HealthSense AI, formulate a high-end structured evaluation report for the supervising physician.
Follow these guidelines:
1. Provide a detailed "### Clinical Telemetry Synthesis" outlining trends and current status.
2. Flag any "### Physiological Warnings" (e.g. Hypertension, Dysglycemia, Low SpO2, Testosterone deficiency) with clear reasoning.
3. Suggest a "### Therapeutic Protocol" including dietary alignments, behavioral habits, and pharmaceutical/supplement recommendations for optimal bio-hacking and recovery.
4. Keep the report extremely professional, clear, and focused. Start your reply exactly with 'ANSWER:'.`;

            const { data } = await axios.post(`${API_URL}/ai/chat`, {
                message: messagePrompt,
                mode: 'researcher',
                aiMode: aiMode
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setAiReport(data.message);
        } catch (error) {
            console.error('AI synthesis failed:', error);
            setAiReport('Failed to generate AI synthesis report. Please try again or switch AI mode.');
        } finally {
            setAiLoading(false);
        }
    };

    // Get latest metrics
    const getLatestMetrics = () => {
        if (!healthProfile || !healthProfile.metrics || healthProfile.metrics.length === 0) return null;
        const sorted = [...healthProfile.metrics].sort((a, b) => new Date(b.date) - new Date(a.date));
        return sorted[0];
    };

    const latest = getLatestMetrics();

    // Helper functions for dynamic metric styling
    const getBpStatus = (sys, dia) => {
        if (!sys || !dia) return { text: 'N/A', style: 'text-[var(--text-muted)] border-white/5' };
        if (sys < 120 && dia < 80) return { text: 'Optimal', style: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' };
        if (sys < 130 && dia < 80) return { text: 'Elevated', style: 'text-amber-500 bg-amber-500/10 border-amber-500/20' };
        return { text: 'Critical / High', style: 'text-red-500 bg-red-500/10 border-red-500/20' };
    };

    const getSugarStatus = (val) => {
        if (!val) return { text: 'N/A', style: 'text-[var(--text-muted)] border-white/5' };
        if (val < 100) return { text: 'Normal', style: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' };
        if (val < 126) return { text: 'Pre-Diabetes', style: 'text-amber-500 bg-amber-500/10 border-amber-500/20' };
        return { text: 'Hyperglycemic', style: 'text-red-500 bg-red-500/10 border-red-500/20' };
    };

    const getHrStatus = (val) => {
        if (!val) return { text: 'N/A', style: 'text-[var(--text-muted)] border-white/5' };
        if (val >= 60 && val <= 100) return { text: 'Normal', style: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' };
        return { text: 'Irregular', style: 'text-red-500 bg-red-500/10 border-red-500/20' };
    };

    const getOxygenStatus = (val) => {
        if (!val) return { text: 'N/A', style: 'text-[var(--text-muted)] border-white/5' };
        if (val >= 95) return { text: 'Normal', style: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' };
        return { text: 'Hypoxia Risk', style: 'text-red-500 bg-red-500/10 border-red-500/20' };
    };

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 font-inter transition-colors duration-300">
            <Navbar />

            <div className="pt-40 pb-20 px-6 max-w-7xl mx-auto flex flex-col lg:flex-row gap-8">
                {/* Left Sidebar: Patients List */}
                <div className="w-full lg:w-80 shrink-0 flex flex-col gap-6">
                    <div className="bg-[var(--bg-card)] border border-white/5 rounded-[2rem] p-6 shadow-2xl backdrop-blur-3xl">
                        <div className="flex items-center gap-3 text-[var(--accent)] font-black text-[10px] uppercase tracking-[0.4em] mb-4">
                            <Activity size={14} /> Clinical Directory
                        </div>
                        <h2 className="text-3xl font-black text-[var(--text-main)] tracking-tighter uppercase italic mb-6">
                            PATIENT <span className="text-[var(--text-muted)] opacity-30">LOGS</span>
                        </h2>

                        <div className="relative mb-6">
                            <input
                                type="text"
                                placeholder="Search clinical files..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-11 pr-4 py-3 bg-[var(--bg-accent)]/50 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 transition-all text-[var(--text-main)] placeholder-[var(--text-muted)]"
                            />
                            <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                        </div>

                        {loading ? (
                            <div className="space-y-3">
                                {[1, 2, 3, 4].map(i => (
                                    <div key={i} className="h-16 bg-[var(--bg-accent)]/20 animate-pulse rounded-2xl" />
                                ))}
                            </div>
                        ) : filteredPatients.length > 0 ? (
                            <div className="space-y-3 max-h-[500px] overflow-y-auto custom-scrollbar pr-1">
                                {filteredPatients.map((patient) => {
                                    const isSelected = selectedPatient?._id === patient._id;
                                    return (
                                        <button
                                            key={patient._id}
                                            onClick={() => setSelectedPatient(patient)}
                                            className={`w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all ${isSelected
                                                ? 'bg-[var(--accent)]/15 border-[var(--accent)]/45 text-[var(--accent)] shadow-lg shadow-[var(--accent)]/5'
                                                : 'bg-[var(--bg-accent)]/25 border-white/5 hover:border-[var(--accent)]/20 text-[var(--text-main)]'
                                                }`}
                                        >
                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm uppercase ${isSelected ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-accent)] text-[var(--accent)] border border-[var(--accent)]/10'}`}>
                                                {patient.name?.[0] || 'P'}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <h4 className="text-xs font-black uppercase tracking-tight truncate italic">{patient.name}</h4>
                                                <p className="text-[10px] text-[var(--text-muted)] font-medium truncate mt-0.5">{patient.email}</p>
                                            </div>
                                            <ChevronRight size={14} className={`shrink-0 transition-transform ${isSelected ? 'translate-x-1 text-[var(--accent)]' : 'text-[var(--text-muted)]/50'}`} />
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center py-10 bg-[var(--bg-accent)]/10 border border-dashed border-white/5 rounded-2xl">
                                <User size={24} className="mx-auto text-[var(--text-muted)] opacity-20 mb-3" />
                                <p className="text-xs text-[var(--text-muted)] font-semibold uppercase tracking-wider">No Patients Found</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Panel: Patient Profile details */}
                <div className="flex-1 min-w-0">
                    {!selectedPatient ? (
                        <div className="h-full min-h-[500px] flex flex-col justify-center items-center text-center bg-[var(--bg-card)] border-2 border-dashed border-white/5 rounded-[3rem] p-12 shadow-2xl backdrop-blur-3xl">
                            <div className="w-20 h-20 rounded-[2rem] bg-[var(--accent)]/5 flex items-center justify-center text-[var(--accent)] border border-[var(--accent)]/25 shadow-2xl mb-8 animate-pulse">
                                <Activity size={36} />
                            </div>
                            <h3 className="text-3xl font-black text-[var(--text-main)] uppercase tracking-tighter italic mb-4">Clinical Telemetry Desk</h3>
                            <p className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider max-w-sm">Select a patient from the clinical directory sidebar to access medical logs and AI diagnostics.</p>
                        </div>
                    ) : profileLoading ? (
                        <div className="space-y-6">
                            <div className="h-32 bg-[var(--bg-card)]/40 border border-white/5 rounded-[2.5rem] animate-pulse" />
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {[1, 2, 3].map(i => (
                                    <div key={i} className="h-28 bg-[var(--bg-card)]/40 border border-white/5 rounded-[2rem] animate-pulse" />
                                ))}
                            </div>
                            <div className="h-64 bg-[var(--bg-card)]/40 border border-white/5 rounded-[2.5rem] animate-pulse" />
                        </div>
                    ) : (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-500">
                            {/* Patient Identity Card */}
                            <div className="bg-[var(--bg-card)] border border-white/5 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden backdrop-blur-3xl">
                                <div className="absolute top-0 right-0 w-48 h-48 bg-[var(--accent)]/5 rounded-full blur-3xl -mr-20 -mt-20"></div>

                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
                                    <div className="flex items-center gap-6">
                                        <div className="w-16 h-16 rounded-2xl bg-[var(--bg-accent)] flex items-center justify-center font-black text-2xl text-[var(--accent)] border border-[var(--accent)]/25 shadow-xl uppercase">
                                            {selectedPatient.name?.[0] || 'P'}
                                        </div>
                                        <div>
                                            <h3 className="text-2xl font-black text-[var(--text-main)] uppercase tracking-tight italic mb-1">{selectedPatient.name}</h3>
                                            <div className="flex flex-wrap gap-4 items-center">
                                                <span className="text-xs font-semibold text-[var(--text-muted)] tracking-wider">{selectedPatient.email}</span>
                                                <span className="w-1.5 h-1.5 bg-[var(--text-muted)]/30 rounded-full"></span>
                                                <span className="text-[10px] font-black text-[var(--accent)] uppercase tracking-widest bg-[var(--accent)]/10 px-3 py-1 rounded-full border border-[var(--accent)]/10">
                                                    ID: #{selectedPatient._id.slice(-6)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => setIsLogModalOpen(true)}
                                        className="shrink-0 flex items-center gap-2 px-6 py-3 bg-[var(--accent)] text-white hover:bg-[var(--accent)]/90 font-black text-[10px] uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-[var(--accent)]/15 active:scale-95"
                                    >
                                        <Plus size={14} /> Log Diagnostics
                                    </button>
                                </div>
                            </div>

                            {/* Telemetry parameter cards */}
                            <div>
                                <h4 className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] mb-4 pl-2">Latest Bio-Telemetry Vitals</h4>
                                {latest ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                        {/* Blood Pressure Card */}
                                        <div className="bg-[var(--bg-card)] border border-white/5 rounded-3xl p-5 shadow-xl hover:border-white/10 transition-all flex flex-col justify-between">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-wider">BP TELEMETRY</div>
                                                <Activity size={16} className="text-blue-500" />
                                            </div>
                                            <div>
                                                <div className="text-2xl font-black italic tracking-tighter leading-none mb-2">
                                                    {latest.bloodPressure?.systolic || 'N/A'}<span className="text-sm font-semibold opacity-30 px-0.5">/</span>{latest.bloodPressure?.diastolic || 'N/A'}
                                                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase ml-1 opacity-55">mmHg</span>
                                                </div>
                                                <div className={`inline-block px-2.5 py-0.5 text-[8px] font-black uppercase tracking-widest rounded-md border ${getBpStatus(latest.bloodPressure?.systolic, latest.bloodPressure?.diastolic).style}`}>
                                                    {getBpStatus(latest.bloodPressure?.systolic, latest.bloodPressure?.diastolic).text}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Blood Sugar Card */}
                                        <div className="bg-[var(--bg-card)] border border-white/5 rounded-3xl p-5 shadow-xl hover:border-white/10 transition-all flex flex-col justify-between">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-wider">BLOOD SUGAR</div>
                                                <Droplet size={16} className="text-rose-500" />
                                            </div>
                                            <div>
                                                <div className="text-2xl font-black italic tracking-tighter leading-none mb-2">
                                                    {latest.bloodSugar || 'N/A'}
                                                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase ml-1 opacity-55">mg/dL</span>
                                                </div>
                                                <div className={`inline-block px-2.5 py-0.5 text-[8px] font-black uppercase tracking-widest rounded-md border ${getSugarStatus(latest.bloodSugar).style}`}>
                                                    {getSugarStatus(latest.bloodSugar).text}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Heart Rate Card */}
                                        <div className="bg-[var(--bg-card)] border border-white/5 rounded-3xl p-5 shadow-xl hover:border-white/10 transition-all flex flex-col justify-between">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-wider">HEART RATE</div>
                                                <Heart size={16} className="text-red-500" />
                                            </div>
                                            <div>
                                                <div className="text-2xl font-black italic tracking-tighter leading-none mb-2">
                                                    {latest.heartRate || 'N/A'}
                                                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase ml-1 opacity-55">bpm</span>
                                                </div>
                                                <div className={`inline-block px-2.5 py-0.5 text-[8px] font-black uppercase tracking-widest rounded-md border ${getHrStatus(latest.heartRate).style}`}>
                                                    {getHrStatus(latest.heartRate).text}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Oxygen Levels Card */}
                                        <div className="bg-[var(--bg-card)] border border-white/5 rounded-3xl p-5 shadow-xl hover:border-white/10 transition-all flex flex-col justify-between">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-wider">OXYGEN SpO2</div>
                                                <Wind size={16} className="text-teal-500" />
                                            </div>
                                            <div>
                                                <div className="text-2xl font-black italic tracking-tighter leading-none mb-2">
                                                    {latest.oxygenLevel || 'N/A'}
                                                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase ml-1 opacity-55">%</span>
                                                </div>
                                                <div className={`inline-block px-2.5 py-0.5 text-[8px] font-black uppercase tracking-widest rounded-md border ${getOxygenStatus(latest.oxygenLevel).style}`}>
                                                    {getOxygenStatus(latest.oxygenLevel).text}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="p-8 text-center bg-[var(--bg-card)] border border-white/5 rounded-3xl">
                                        <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">No Telemetry Recorded Yet</p>
                                    </div>
                                )}
                            </div>

                            {/* Secondary Telemetry: Weight, Height, Testosterone, Cholesterol */}
                            {latest && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Physical Alignment Metrics */}
                                    <div className="bg-[var(--bg-card)] border border-white/5 rounded-[2rem] p-6 shadow-xl relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-28 h-28 bg-emerald-500/5 rounded-full blur-2xl -mr-12 -mt-12"></div>
                                        <h4 className="text-xs font-black uppercase tracking-[0.2em] text-[var(--accent)] mb-4 flex items-center gap-2">
                                            <Scale size={14} /> Physical Biometrics
                                        </h4>
                                        <div className="grid grid-cols-3 gap-4">
                                            <div className="bg-[var(--bg-accent)]/20 p-4 rounded-2xl border border-white/5 text-center">
                                                <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-1">WEIGHT</div>
                                                <div className="text-lg font-black text-[var(--text-main)] italic tracking-tight">{latest.weight || 'N/A'}<span className="text-[8px] font-bold ml-0.5 text-[var(--text-muted)] uppercase">kg</span></div>
                                            </div>
                                            <div className="bg-[var(--bg-accent)]/20 p-4 rounded-2xl border border-white/5 text-center">
                                                <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-1">HEIGHT</div>
                                                <div className="text-lg font-black text-[var(--text-main)] italic tracking-tight">{latest.height || 'N/A'}<span className="text-[8px] font-bold ml-0.5 text-[var(--text-muted)] uppercase">cm</span></div>
                                            </div>
                                            <div className="bg-[var(--bg-accent)]/20 p-4 rounded-2xl border border-white/5 text-center">
                                                <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-1">BMI INDEX</div>
                                                <div className="text-lg font-black text-[var(--accent)] italic tracking-tight">{healthProfile.latestBMI || 'N/A'}</div>
                                            </div>
                                        </div>
                                        <div className="mt-4 flex gap-4">
                                            <div className="flex-1 bg-[var(--bg-accent)]/20 p-4 rounded-2xl border border-white/5 flex items-center justify-between">
                                                <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-wider">BODY TEMP</div>
                                                <div className="text-sm font-black text-[var(--text-main)] italic flex items-center gap-1">
                                                    <Thermometer size={12} className="text-amber-500" />
                                                    {latest.bodyTemperature || 'N/A'}°C
                                                </div>
                                            </div>
                                            <div className="flex-1 bg-[var(--bg-accent)]/20 p-4 rounded-2xl border border-white/5 flex items-center justify-between">
                                                <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-wider">TESTOSTERONE</div>
                                                <div className="text-sm font-black text-[var(--text-main)] italic">{latest.testosterone || 'N/A'} <span className="text-[8px] opacity-50">ng/dL</span></div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Metabolic & Lipid Panel */}
                                    <div className="bg-[var(--bg-card)] border border-white/5 rounded-[2rem] p-6 shadow-xl relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-28 h-28 bg-indigo-500/5 rounded-full blur-2xl -mr-12 -mt-12"></div>
                                        <h4 className="text-xs font-black uppercase tracking-[0.2em] text-indigo-500 mb-4 flex items-center gap-2">
                                            <Activity size={14} /> Lipid Profile Panel
                                        </h4>
                                        <div className="grid grid-cols-3 gap-4">
                                            <div className="bg-[var(--bg-accent)]/20 p-4 rounded-2xl border border-white/5 text-center">
                                                <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-1">TOTAL</div>
                                                <div className="text-lg font-black text-[var(--text-main)] italic tracking-tight">{latest.cholesterol?.total || 'N/A'}<span className="text-[8px] font-bold ml-0.5 text-[var(--text-muted)] uppercase">mg/dL</span></div>
                                            </div>
                                            <div className="bg-[var(--bg-accent)]/20 p-4 rounded-2xl border border-white/5 text-center">
                                                <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-1">LDL (BAD)</div>
                                                <div className="text-lg font-black text-rose-500 italic tracking-tight">{latest.cholesterol?.ldl || 'N/A'}<span className="text-[8px] font-bold ml-0.5 text-[var(--text-muted)] uppercase">mg/dL</span></div>
                                            </div>
                                            <div className="bg-[var(--bg-accent)]/20 p-4 rounded-2xl border border-white/5 text-center">
                                                <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-1">HDL (GOOD)</div>
                                                <div className="text-lg font-black text-emerald-500 italic tracking-tight">{latest.cholesterol?.hdl || 'N/A'}<span className="text-[8px] font-bold ml-0.5 text-[var(--text-muted)] uppercase">mg/dL</span></div>
                                            </div>
                                        </div>
                                        <p className="text-[9.5px] font-semibold text-[var(--text-muted)] uppercase mt-4 italic text-center">Reference: Total &lt; 200, LDL &lt; 100, HDL &gt; 50 is clinically optimal.</p>
                                    </div>
                                </div>
                            )}

                            {/* Gemini AI Clinical Assistant Section */}
                            <div className="bg-[var(--bg-card)] border border-white/5 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden backdrop-blur-3xl">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl -mr-24 -mt-24"></div>
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-6">
                                    <div>
                                        <h4 className="text-lg font-black text-[var(--text-main)] uppercase tracking-tight italic flex items-center gap-2">
                                            <Sparkles className="text-indigo-500" size={20} /> HealthSense AI Clinical Decision Support
                                        </h4>
                                        <p className="text-xs font-semibold text-[var(--text-muted)] uppercase mt-1 tracking-wider">AI Synthesis of historic patient telemetry, highlighting vital risks and therapeutic interventions.</p>
                                    </div>
                                    <button
                                        onClick={handleAiSynthesis}
                                        disabled={aiLoading}
                                        className="shrink-0 flex items-center gap-2 px-6 py-3.5 bg-gradient-to-r from-indigo-500 to-[var(--accent)] hover:from-indigo-600 hover:to-[var(--accent)]/90 text-white font-black text-[10px] uppercase tracking-widest rounded-2xl transition-all shadow-xl shadow-indigo-500/10 active:scale-95 disabled:opacity-50"
                                    >
                                        {aiLoading ? (
                                            <>
                                                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                                Synthesizing Diagnostics...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles size={14} /> Synthesize AI Report
                                            </>
                                        )}
                                    </button>
                                </div>

                                {aiReport && (
                                    <div className="mt-6 bg-[var(--bg-accent)]/20 p-8 border border-white/5 rounded-[2rem] relative z-10 animate-in fade-in slide-in-from-top-4 duration-400">
                                        <div dangerouslySetInnerHTML={{ __html: parseMarkdown(aiReport) }} />
                                        <div className="mt-8 pt-6 border-t border-white/5 text-[9px] font-black text-[var(--text-muted)] uppercase tracking-widest flex items-center gap-2">
                                            <ShieldAlert size={14} className="text-amber-500" />
                                            Clinical Advisory: HealthSense AI CDSS provides analysis assistance. Final therapeutic discretion remains with the physician.
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Clinical logs / Timeline */}
                            <div>
                                <h4 className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] mb-4 pl-2">Clinical Timeline & History</h4>
                                {healthProfile?.metrics && healthProfile.metrics.length > 0 ? (
                                    <div className="relative border-l-2 border-white/5 ml-4 pl-8 space-y-8 py-4">
                                        {/* Sort metrics newest first for timeline display */}
                                        {[...healthProfile.metrics].sort((a, b) => new Date(b.date) - new Date(a.date)).map((metric, idx) => (
                                            <div key={metric._id || idx} className="relative group">
                                                {/* Timeline dot */}
                                                <div className="absolute -left-[39px] top-1.5 w-4 h-4 rounded-full bg-[var(--bg-card)] border-4 border-[var(--accent)] group-hover:scale-125 transition-transform" />

                                                <div className="bg-[var(--bg-card)] border border-white/5 rounded-3xl p-6 shadow-lg hover:border-white/10 transition-all">
                                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4 border-b border-white/5 pb-3">
                                                        <div className="text-[10px] font-black text-[var(--accent)] uppercase tracking-[0.2em] flex items-center gap-2">
                                                            <Calendar size={12} /> {new Date(metric.date).toLocaleDateString()}
                                                            <span className="text-[var(--text-muted)]/50">|</span>
                                                            <Clock size={12} className="text-[var(--text-muted)]" /> {new Date(metric.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </div>
                                                        <div className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-widest">
                                                            Recorded by Doctor
                                                        </div>
                                                    </div>

                                                    <div className="flex flex-wrap gap-x-6 gap-y-3 mt-3 text-xs font-semibold text-[var(--text-main)]/90">
                                                        {metric.bloodPressure?.systolic && (
                                                            <div>BP: <strong className="text-[var(--text-main)] font-black">{metric.bloodPressure.systolic}/{metric.bloodPressure.diastolic}</strong> mmHg</div>
                                                        )}
                                                        {metric.bloodSugar && (
                                                            <div>Blood Sugar: <strong className="text-[var(--text-main)] font-black">{metric.bloodSugar}</strong> mg/dL</div>
                                                        )}
                                                        {metric.heartRate && (
                                                            <div>Heart Rate: <strong className="text-[var(--text-main)] font-black">{metric.heartRate}</strong> bpm</div>
                                                        )}
                                                        {metric.oxygenLevel && (
                                                            <div>Oxygen (SpO2): <strong className="text-[var(--text-main)] font-black">{metric.oxygenLevel}</strong>%</div>
                                                        )}
                                                        {metric.bodyTemperature && (
                                                            <div>Temp: <strong className="text-[var(--text-main)] font-black">{metric.bodyTemperature}</strong>°C</div>
                                                        )}
                                                        {metric.testosterone && (
                                                            <div>Testosterone: <strong className="text-[var(--text-main)] font-black">{metric.testosterone}</strong> ng/dL</div>
                                                        )}
                                                        {metric.weight && (
                                                            <div>Weight: <strong className="text-[var(--text-main)] font-black">{metric.weight}</strong> kg</div>
                                                        )}
                                                    </div>

                                                    {metric.notes && (
                                                        <div className="mt-4 pt-4 border-t border-white/5">
                                                            <div className="text-[8px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-1.5 opacity-55">Physician Clinical Notes</div>
                                                            <p className="text-xs text-[var(--text-main)]/80 italic font-medium leading-relaxed bg-[var(--bg-accent)]/20 p-4 rounded-2xl border-l-4 border-[var(--accent)]/50">
                                                                "{metric.notes}"
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-12 bg-[var(--bg-card)] border border-dashed border-white/5 rounded-3xl">
                                        <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">No Historic Logs Available</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Log diagnostics parameter modal */}
            {isLogModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-page)]/80 backdrop-blur-md px-4 animate-in fade-in duration-300">
                    <div className="bg-[var(--bg-card)] border border-white/10 rounded-[2.5rem] w-full max-w-2xl max-h-[85vh] overflow-y-auto custom-scrollbar p-8 shadow-2xl relative animate-in zoom-in-95 duration-300">
                        {/* Close button */}
                        <button
                            onClick={() => setIsLogModalOpen(false)}
                            className="absolute top-6 right-6 p-2 bg-[var(--bg-accent)] hover:bg-white/5 border border-white/5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] transition-all"
                        >
                            <X size={16} />
                        </button>

                        <div className="flex items-center gap-3 text-[var(--accent)] font-black text-[10px] uppercase tracking-[0.4em] mb-4">
                            <Activity size={14} /> Diagnostic Telemetry Log
                        </div>
                        <h3 className="text-3xl font-black text-[var(--text-main)] uppercase tracking-tighter italic mb-2">Record Medical Vital Readings</h3>
                        <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-8">Logging parameters for patient: <span className="text-[var(--text-main)] font-black italic">{selectedPatient?.name}</span></p>

                        <form onSubmit={handleLogSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">Systolic BP (mmHg)</label>
                                    <input
                                        type="number"
                                        name="systolic"
                                        value={formData.systolic}
                                        onChange={handleInputChange}
                                        placeholder="e.g. 120"
                                        className="w-full px-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">Diastolic BP (mmHg)</label>
                                    <input
                                        type="number"
                                        name="diastolic"
                                        value={formData.diastolic}
                                        onChange={handleInputChange}
                                        placeholder="e.g. 80"
                                        className="w-full px-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">Blood Sugar (mg/dL)</label>
                                    <input
                                        type="number"
                                        name="bloodSugar"
                                        value={formData.bloodSugar}
                                        onChange={handleInputChange}
                                        placeholder="e.g. 95"
                                        className="w-full px-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">Heart Rate (bpm)</label>
                                    <input
                                        type="number"
                                        name="heartRate"
                                        value={formData.heartRate}
                                        onChange={handleInputChange}
                                        placeholder="e.g. 72"
                                        className="w-full px-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">Oxygen Level SpO2 (%)</label>
                                    <input
                                        type="number"
                                        name="oxygenLevel"
                                        value={formData.oxygenLevel}
                                        onChange={handleInputChange}
                                        placeholder="e.g. 98"
                                        className="w-full px-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">Body Temp (°C)</label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        name="bodyTemperature"
                                        value={formData.bodyTemperature}
                                        onChange={handleInputChange}
                                        placeholder="e.g. 36.6"
                                        className="w-full px-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">Testosterone (ng/dL)</label>
                                    <input
                                        type="number"
                                        name="testosterone"
                                        value={formData.testosterone}
                                        onChange={handleInputChange}
                                        placeholder="e.g. 600"
                                        className="w-full px-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">Weight (kg)</label>
                                    <input
                                        type="number"
                                        name="weight"
                                        value={formData.weight}
                                        onChange={handleInputChange}
                                        placeholder="e.g. 75"
                                        className="w-full px-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">Height (cm)</label>
                                    <input
                                        type="number"
                                        name="height"
                                        value={formData.height}
                                        onChange={handleInputChange}
                                        placeholder="e.g. 180"
                                        className="w-full px-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                    />
                                </div>
                            </div>

                            <div className="border-t border-white/5 my-6 pt-4">
                                <h5 className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-4">Lipid Panel Panel (Optional)</h5>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">Total Cholesterol</label>
                                        <input
                                            type="number"
                                            name="cholesterolTotal"
                                            value={formData.cholesterolTotal}
                                            onChange={handleInputChange}
                                            placeholder="mg/dL"
                                            className="w-full px-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">LDL Cholesterol</label>
                                        <input
                                            type="number"
                                            name="cholesterolLdl"
                                            value={formData.cholesterolLdl}
                                            onChange={handleInputChange}
                                            placeholder="mg/dL"
                                            className="w-full px-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">HDL Cholesterol</label>
                                        <input
                                            type="number"
                                            name="cholesterolHdl"
                                            value={formData.cholesterolHdl}
                                            onChange={handleInputChange}
                                            placeholder="mg/dL"
                                            className="w-full px-4 py-3.5 bg-[var(--bg-accent)]/40 border border-white/5 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-[8px] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-2 pl-1">Physician Diagnosis & Clinical Notes</label>
                                <textarea
                                    name="notes"
                                    rows="4"
                                    value={formData.notes}
                                    onChange={handleInputChange}
                                    placeholder="Log clinical indicators, symptoms assessment, natural bio-optimizations, or pharmaceutical prescriptions..."
                                    className="w-full px-4 py-4 bg-[var(--bg-accent)]/40 border border-white/5 rounded-[2rem] text-xs font-semibold focus:outline-none focus:border-[var(--accent)]/30 text-[var(--text-main)]"
                                />
                            </div>

                            <button
                                type="submit"
                                className="w-full py-4.5 bg-[var(--accent)] text-white hover:bg-[var(--accent)]/90 font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-xl shadow-[var(--accent)]/15 active:scale-[0.98]"
                            >
                                Publish Diagnostic Record
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DoctorPatients;
