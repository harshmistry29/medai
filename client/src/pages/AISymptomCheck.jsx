import React, { useState, useMemo, useEffect } from 'react';
import Navbar from '../components/Navbar';
import axios from 'axios';
import {
    ChevronRight, Info, ShieldCheck, HeartPulse, X, Camera, Image, Upload, Zap,
    MessageSquare, Send, Bot, User, Sparkle, Search, CheckCircle2, AlertCircle, RefreshCcw, Download, Activity, Pill, Utensils, BookOpen, Stethoscope, Brain
} from 'lucide-react';
import useStore from '../store/useStore';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const SYMPTOMS_LIST = [
    'itching', 'skin_rash', 'nodal_skin_eruptions', 'continuous_sneezing', 'shivering', 'chills', 'joint_pain', 'stomach_pain', 'acidity', 'ulcers_on_tongue', 'muscle_wasting', 'vomiting', 'burning_micturition', 'spotting_ urination', 'fatigue', 'weight_gain', 'anxiety', 'cold_hands_and_feets', 'mood_swings', 'weight_loss', 'restlessness', 'lethargy', 'patches_in_throat', 'irregular_sugar_level', 'cough', 'high_fever', 'sunken_eyes', 'breathlessness', 'sweating', 'dehydration', 'indigestion', 'headache', 'yellowish_skin', 'dark_urine', 'nausea', 'loss_of_appetite', 'pain_behind_the_eyes', 'back_pain', 'constipation', 'abdominal_pain', 'diarrhoea', 'mild_fever', 'yellow_urine', 'yellowing_of_eyes', 'acute_liver_failure', 'fluid_overload', 'swelling_of_stomach', 'swelled_lymph_nodes', 'malaise', 'blurred_and_distorted_vision', 'phlegm', 'throat_irritation', 'redness_of_eyes', 'sinus_pressure', 'runny_nose', 'congestion', 'chest_pain', 'weakness_in_limbs', 'fast_heart_rate', 'pain_during_bowel_movements', 'pain_in_anal_region', 'bloody_stool', 'irritation_in_anus', 'neck_pain', 'dizziness', 'cramps', 'bruising', 'obesity', 'swollen_legs', 'swollen_blood_vessels', 'puffy_face_and_eyes', 'enlarged_thyroid', 'brittle_nails', 'swollen_extremeties', 'excessive_hunger', 'extra_marital_contacts', 'drying_and_tingling_lips', 'slurred_speech', 'knee_pain', 'hip_joint_pain', 'muscle_weakness', 'stiff_neck', 'swelling_joints', 'movement_stiffness', 'spinning_movements', 'loss_of_balance', 'unsteadiness', 'weakness_of_one_body_side', 'loss_of_smell', 'bladder_discomfort', 'foul_smell_of urine', 'continuous_feel_of_urine', 'passage_of_gases', 'internal_itching', 'toxic_look_(typhos)', 'depression', 'irritability', 'muscle_pain', 'altered_sensorium', 'red_spots_over_body', 'belly_pain', 'abnormal_menstruation', 'dischromic _patches', 'watering_from_eyes', 'increased_appetite', 'polyuria', 'family_history', 'mucoid_sputum', 'rusty_sputum', 'lack_of_concentration', 'visual_disturbances', 'receiving_blood_transfusion', 'receiving_unsterile_injections', 'coma', 'stomach_bleeding', 'distention_of_abdomen', 'history_of_alcohol_consumption', 'fluid_overload.1', 'blood_in_sputum', 'prominent_veins_on_calf', 'palpitations', 'painful_walking', 'pus_filled_pimples', 'blackheads', 'scurring', 'skin_peeling', 'silver_like_dusting', 'small_dents_in_nails', 'inflammatory_nails', 'blister', 'red_sore_around_nose', 'yellow_crust_ooze'
];

const AISymptomCheck = () => {
    const { token, aiMode } = useStore();
    const [selectedSymptoms, setSelectedSymptoms] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [resultsLoading, setResultsLoading] = useState(false);
    const [mlPredictionResult, setMLPredictionResult] = useState(null);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('disease');
    const [analysisMode, setAnalysisMode] = useState('text'); // 'text', 'image', 'researcher'
    const [selectedImage, setSelectedImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [imageType, setImageType] = useState('food'); // 'food' or 'disease'
    const [imageResult, setImageResult] = useState(null);
    const [chatMessages, setChatMessages] = useState([
        { role: 'bot', text: 'Diagnostic Researcher initialized. Ask me anything about symptoms, conditions, or clinical literature.' }
    ]);
    const [chatInput, setChatInput] = useState('');
    const [chatLoading, setChatLoading] = useState(false);
    const isPredicting = React.useRef(false);
    const aiEngineLabel = aiMode === 'local' ? 'Local Ollama AI Engine' : 'Gemini Cloud AI Engine';

    useEffect(() => {
        if (mlPredictionResult) console.log("State Update SUCCESS: mlPredictionResult is now defined:", mlPredictionResult);
    }, [mlPredictionResult]);

    const filteredSymptoms = useMemo(() =>
        SYMPTOMS_LIST.filter(s =>
            s.toLowerCase().replace(/_/g, ' ').includes(searchQuery.toLowerCase())
        ), [searchQuery]
    );

    const toggleSymptom = (s) => {
        if (selectedSymptoms.includes(s)) {
            setSelectedSymptoms(selectedSymptoms.filter(item => item !== s));
        } else {
            setSelectedSymptoms([...selectedSymptoms, s]);
        }
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedImage(file);
            const reader = new FileReader();
            reader.onloadend = () => setImagePreview(reader.result);
            reader.readAsDataURL(file);
        }
    };

    const handleAnalyzeImage = async () => {
        if (!imagePreview) return;
        setLoading(true);
        setError(null);
        setImageResult(null);
        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
            const { data } = await axios.post(
                `${API_URL}/ai/analyze-image`,
                { base64Image: imagePreview, type: imageType, aiMode },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            console.log("Vision result:", data);
            setImageResult(data.analysis);
        } catch (err) {
            setError(err.response?.data?.message || 'Vision analysis failed. Ensure the AI engine is reachable.');
        } finally {
            setLoading(false);
        }
    };

    const handleChat = async (e) => {
        if (e) e.preventDefault();
        if (!chatInput.trim()) return;

        const userMsg = chatInput.trim();
        setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
        setChatInput('');
        setChatLoading(true);

        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
            const { data } = await axios.post(
                `${API_URL}/ai/chat`,
                { message: userMsg, mode: analysisMode, aiMode },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setChatMessages(prev => [...prev, { role: 'bot', text: data.message }]);
        } catch (err) {
            const message = err.response?.data?.message || "Failed to reach clinical AI. Please try again later.";
            setChatMessages(prev => [...prev, { role: 'bot', text: `Error: ${message}` }]);
        } finally {
            setChatLoading(false);
        }
    };

    const handlePredict = async () => {
        if (selectedSymptoms.length === 0 || isPredicting.current) return;
        isPredicting.current = true;
        setLoading(true);
        setResultsLoading(true);
        setError(null);
        setMLPredictionResult(null);
        console.log("Starting prediction for:", selectedSymptoms);
        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
            console.log(`[UI] Dispatching request to: ${API_URL}/ai/predict`);

            const { data } = await axios.post(
                `${API_URL}/ai/predict`,
                { symptoms: selectedSymptoms },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            console.log("[UI] 200 OK Response Received:", data);

            if (!data.prediction) {
                console.warn("[UI] Warning: Response missing 'prediction' field.");
            }

            setMLPredictionResult(data);
            console.log("[UI] State mlPredictionResult updated successfully.");
        } catch (err) {
            console.error("[UI] DISPATCH FAILURE:");
            console.group("Error Payload");
            console.log("Message:", err.message);
            if (err.response) {
                console.log("Status:", err.response.status);
                console.log("Data:", err.response.data);
            }
            console.groupEnd();
            setError(err.response?.data?.message || 'Pure ML Diagnosis Engine is currently offline.');
        } finally {
            setLoading(false);
            setResultsLoading(false);
            isPredicting.current = false;
        }
    };

    const generatePDF = () => {
        const doc = new jsPDF();
        const timestamp = new Date().toLocaleString();

        doc.setFillColor(37, 99, 235);
        doc.rect(0, 0, 210, 40, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(26);
        doc.setFont('helvetica', 'bold');
        doc.text('HEALTHSENSE AI CLINICAL REPORT', 20, 25);
        doc.setFontSize(10);
        doc.text(`Biometric ML Assessment | Generated: ${timestamp}`, 20, 33);

        doc.setTextColor(50, 50, 50);
        doc.setFontSize(14);
        doc.text('1. CLINICAL SUMMARY', 20, 55);
        doc.line(20, 58, 190, 58);
        doc.setFontSize(11);
        doc.text('Primary Symptoms:', 20, 68);
        doc.text(selectedSymptoms.join(', ').replace(/_/g, ' '), 75, 68, { maxWidth: 115 });

        doc.setFillColor(248, 250, 252);
        doc.rect(20, 75, 170, 25, 'F');
        doc.setDrawColor(37, 99, 235);
        doc.rect(20, 75, 170, 25, 'D');
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text('ML PREDICTED CONDITION', 25, 82);
        doc.setFontSize(16);
        doc.setTextColor(37, 99, 235);
        doc.text(mlPredictionResult.prediction.toUpperCase(), 25, 93);

        doc.setTextColor(50, 50, 50);
        doc.setFontSize(12);
        doc.text('2. CONDITION OVERVIEW', 20, 115);
        doc.line(20, 118, 190, 118);
        doc.setFontSize(10);
        doc.text(mlPredictionResult.description, 20, 125, { maxWidth: 170 });

        autoTable(doc, {
            startY: 165,
            head: [['Category', 'Details']],
            body: [
                ['Precautions', mlPredictionResult.precautions.join(', ')],
                ['Medications', mlPredictionResult.medications?.join(', ') || 'Consult doctor'],
                ['Dietary Plan', mlPredictionResult.diets?.join(', ') || 'Balanced diet'],
                ['Workouts', mlPredictionResult.workouts?.join(', ') || 'Rest'],
            ],
            headStyles: { fillStyle: [37, 99, 235] },
            theme: 'grid'
        });

        doc.save(`HealthSenseAI_Report_${Date.now()}.pdf`);
    };

    console.log(`[RENDER VERIFY] Mode: ${analysisMode}, Result: ${!!mlPredictionResult}, Loading: ${resultsLoading}`);
    console.log(`[UI RENDER] Mode: ${analysisMode}, Result State:`, mlPredictionResult, "Loading:", loading);

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 font-inter transition-colors duration-300">
            <Navbar />

            <div className="pt-40 pb-20 px-6 max-w-7xl mx-auto">
                {/* Global Mode Switcher */}
                <div className="flex flex-wrap justify-center gap-4 mb-20 animate-in fade-in slide-in-from-top-4 duration-700">
                    <button
                        onClick={() => setAnalysisMode('text')}
                        className={`px-8 py-3 rounded-2xl font-black text-[0.6rem] uppercase tracking-widest transition-all flex items-center gap-3 ${analysisMode === 'text' ? 'bg-[var(--accent)] text-white shadow-xl shadow-[var(--accent)]/30' : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-white/5 hover:border-white/10'}`}
                    >
                        <HeartPulse size={16} /> Symptom Assessment
                    </button>
                    <button
                        onClick={() => setAnalysisMode('image')}
                        className={`px-8 py-3 rounded-2xl font-black text-[0.6rem] uppercase tracking-widest transition-all flex items-center gap-3 ${analysisMode === 'image' ? 'bg-[var(--accent)] text-white shadow-xl shadow-[var(--accent)]/30' : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-white/5 hover:border-white/10'}`}
                    >
                        <Camera size={16} /> Vision Intelligence
                    </button>
                    <button
                        onClick={() => setAnalysisMode('researcher')}
                        className={`px-8 py-3 rounded-2xl font-black text-[0.6rem] uppercase tracking-widest transition-all flex items-center gap-3 ${analysisMode === 'researcher' ? 'bg-[var(--accent)] text-white shadow-xl shadow-[var(--accent)]/30' : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-white/5 hover:border-white/10'}`}
                    >
                        <Sparkle size={16} className="text-yellow-400" /> AI Researcher
                    </button>
                </div>

                <div className="grid lg:grid-cols-12 gap-10">
                    {/* Left Panel: Input Section */}
                    <div className="lg:col-span-12 xl:col-span-5">
                        {analysisMode === 'researcher' ? (
                            <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2.5rem] p-1 shadow-2xl overflow-hidden flex flex-col min-h-[600px] animate-in fade-in zoom-in duration-500">
                                <div className="flex-1 p-8 space-y-6 overflow-y-auto max-h-[500px] scrollbar-hide">
                                    {chatMessages.map((msg, i) => (
                                        <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2`}>
                                            <div className={`max-w-[80%] p-6 rounded-[2rem] flex gap-4 ${msg.role === 'user' ? 'bg-[var(--accent)] text-white rounded-tr-none' : 'bg-[var(--bg-accent)]/20 border border-white/5 rounded-tl-none'}`}>
                                                <div className="shrink-0 pt-0.5">
                                                    {msg.role === 'user' ? <User size={20} /> : <Sparkle size={20} className="text-yellow-400" />}
                                                </div>
                                                <div className="text-sm font-medium leading-relaxed">{msg.text}</div>
                                            </div>
                                        </div>
                                    ))}
                                    {chatLoading && (
                                        <div className="flex justify-start animate-pulse">
                                            <div className="bg-[var(--bg-accent)]/20 p-6 rounded-[2rem] rounded-tl-none flex gap-4 border border-white/5">
                                                <RefreshCcw size={20} className="animate-spin text-[var(--accent)]" />
                                                <div className="text-sm font-medium italic">Consulting Clinical AI...</div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <form onSubmit={handleChat} className="p-8 bg-[var(--bg-accent)]/10 border-t border-white/5 flex gap-4">
                                    <input
                                        type="text"
                                        value={chatInput}
                                        onChange={(e) => setChatInput(e.target.value)}
                                        placeholder="Enter clinical inquiry..."
                                        className="flex-1 bg-[var(--bg-page)] border border-white/5 rounded-2xl px-6 py-4 text-sm font-medium focus:ring-2 focus:ring-[var(--accent)] outline-none"
                                    />
                                    <button type="submit" disabled={chatLoading} className="p-4 bg-[var(--accent)] hover:opacity-90 text-white rounded-2xl transition-all disabled:opacity-50">
                                        <Send size={20} />
                                    </button>
                                </form>
                            </div>
                        ) : analysisMode === 'text' ? (
                            <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2.5rem] p-10 shadow-2xl h-full flex flex-col">
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="p-3 bg-[var(--accent)] rounded-xl text-white shadow-lg">
                                        <Stethoscope size={24} />
                                    </div>
                                    <h2 className="text-2xl font-black text-[var(--text-main)] italic uppercase">Symptom Assessment</h2>
                                </div>

                                <div className="relative mb-8">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] w-4 h-4" />
                                    <input
                                        type="text"
                                        placeholder="Scan symptoms list..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full bg-[var(--bg-page)] border border-white/5 rounded-xl py-4 pl-12 pr-4 text-sm font-bold focus:ring-2 focus:ring-[var(--accent)] outline-none transition-all"
                                    />
                                </div>

                                <div className="flex-1 overflow-y-auto max-h-[450px] scrollbar-hide pr-2 mb-8">
                                    <div className="grid grid-cols-2 gap-3">
                                        {filteredSymptoms.map(s => (
                                            <button
                                                key={s}
                                                onClick={() => toggleSymptom(s)}
                                                className={`flex items-center gap-3 p-4 rounded-xl border transition-all text-left group ${selectedSymptoms.includes(s) ? 'bg-white border-black text-black shadow-lg translate-x-1' : 'bg-[var(--bg-accent)]/20 border-white/5 text-[var(--text-muted)] hover:border-white/10'}`}
                                            >
                                                <div className={`p-1 rounded bg-white border border-black transition-colors ${selectedSymptoms.includes(s) ? 'text-black' : 'text-transparent'}`}>
                                                    <CheckCircle2 size={14} fill="currentColor" />
                                                </div>
                                                <span className="text-xs font-bold capitalize whitespace-nowrap overflow-hidden text-ellipsis">{s.replace(/_/g, ' ')}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="pt-8 border-t border-white/5">
                                    <div className="flex items-center justify-between mb-6">
                                        <span className="text-[0.6rem] font-black uppercase tracking-[0.2em] text-[var(--text-muted)]">Symptom Queue</span>
                                        <button onClick={() => setSelectedSymptoms([])} className="text-[0.6rem] font-black uppercase text-red-500 hover:underline tracking-widest">Clear All</button>
                                    </div>
                                    <div className="flex flex-wrap gap-2 mb-8">
                                        {selectedSymptoms.map(s => (
                                            <div key={s} className="px-4 py-2 bg-[var(--bg-accent)] text-white rounded-lg text-[0.6rem] font-black uppercase border border-white/10 flex items-center gap-2 group animate-in zoom-in-50">
                                                {s.replace(/_/g, ' ')}
                                                <X size={12} className="cursor-pointer text-red-500" onClick={() => toggleSymptom(s)} />
                                            </div>
                                        ))}
                                    </div>
                                    <button
                                        onClick={handlePredict}
                                        disabled={loading || selectedSymptoms.length === 0}
                                        className="w-full py-5 bg-[var(--accent)] hover:bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-[0.3em] transition-all shadow-2xl shadow-[var(--accent)]/20 flex items-center justify-center gap-4 disabled:opacity-30"
                                    >
                                        {loading ? <RefreshCcw className="animate-spin" size={18} /> : <Zap size={18} />}
                                        Start Biometric Scan
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2.5rem] p-10 shadow-2xl h-full flex flex-col">
                                <div className="flex items-center gap-4 mb-10">
                                    <div className="p-3 bg-[var(--accent)] rounded-xl text-white shadow-lg">
                                        <Camera size={24} />
                                    </div>
                                    <h2 className="text-2xl font-black text-[var(--text-main)] italic uppercase">Optical Bio-Synthesis</h2>
                                </div>

                                <div className="flex gap-4 mb-8 p-1 bg-[var(--bg-page)] rounded-2xl border border-white/5">
                                    <button
                                        onClick={() => setImageType('food')}
                                        className={`flex-1 py-4 rounded-xl text-[0.65rem] font-black uppercase tracking-[0.2em] transition-all ${imageType === 'food' ? 'bg-[var(--accent)] text-white shadow-lg' : 'text-[var(--text-muted)] hover:text-white'}`}
                                    >
                                        Food Logic
                                    </button>
                                    <button
                                        onClick={() => setImageType('disease')}
                                        className={`flex-1 py-4 rounded-xl text-[0.65rem] font-black uppercase tracking-[0.2em] transition-all ${imageType === 'disease' ? 'bg-[var(--accent)] text-white shadow-lg' : 'text-[var(--text-muted)] hover:text-white'}`}
                                    >
                                        Derm Logic
                                    </button>
                                </div>

                                <div className="relative group aspect-square rounded-[2.5rem] overflow-hidden border-2 border-dashed border-white/10 hover:border-[var(--accent)]/30 transition-all cursor-pointer mb-8">
                                    <input type="file" onChange={handleImageChange} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                                    {imagePreview ? (
                                        <>
                                            <img src={imagePreview} className="absolute inset-0 w-full h-full object-cover transition-transform group-hover:scale-110 duration-700" alt="Preview" />
                                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                <span className="px-6 py-3 bg-white text-black rounded-full font-black text-[0.6rem] uppercase tracking-widest">Reload Module</span>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center p-10 bg-white/5">
                                            <Image className="w-16 h-16 text-[var(--text-muted)]/20 mb-6 group-hover:scale-110 transition-transform duration-500" />
                                            <p className="text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-widest text-center leading-relaxed">Drop Health Scan or Click to Browse</p>
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={handleAnalyzeImage}
                                    disabled={loading || !selectedImage}
                                    className="w-full py-5 bg-[var(--accent)] hover:opacity-90 text-white rounded-2xl font-black text-xs uppercase tracking-[0.3em] transition-all shadow-xl disabled:opacity-50 flex items-center justify-center gap-4"
                                >
                                    {loading ? <RefreshCcw className="animate-spin" size={18} /> : <Zap size={18} />}
                                    Flash-Init Analysis
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Right Panel: Results Section */}
                    <div className="lg:col-span-12 xl:col-span-7">
                        {(analysisMode === 'image' && imageResult) ? (
                            <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[3rem] p-10 shadow-2xl animate-in fade-in slide-in-from-right-10 duration-700 h-full flex flex-col">
                                <div className="flex items-center gap-4 mb-10">
                                    <Zap className="text-[var(--accent)] w-10 h-10" />
                                    <h2 className="text-3xl font-black uppercase tracking-tighter">Vision Findings</h2>
                                </div>
                                <div className="flex-1 bg-white/5 border border-white/10 rounded-3xl p-8 overflow-y-auto scrollbar-hide">
                                    <div className="font-mono text-sm text-[var(--text-muted)] leading-relaxed whitespace-pre-wrap">
                                        {typeof imageResult === 'object' ? JSON.stringify(imageResult, null, 2) : imageResult}
                                    </div>
                                </div>
                                <div className="mt-8 pt-8 border-t border-white/10">
                                    <button onClick={() => setImageResult(null)} className="px-6 py-3 bg-white text-black rounded-xl font-black text-[0.6rem] uppercase tracking-widest hover:bg-white/90 transition-all">New Synthesis</button>
                                </div>
                            </div>
                        ) : (analysisMode === 'text' && mlPredictionResult) ? (
                            <div className="space-y-6 animate-in fade-in slide-in-from-right-10 duration-700">
                                <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[3rem] p-10 shadow-2xl">
                                    <div className="flex justify-between items-center mb-10">
                                        <div className="flex items-center gap-3">
                                            <div className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
                                            <span className="text-[0.6rem] font-black uppercase tracking-[0.3em] text-[var(--accent)]">{aiEngineLabel}</span>
                                        </div>
                                        <button onClick={generatePDF} className="p-4 bg-[var(--accent)]/10 text-[var(--accent)] rounded-2xl hover:bg-[var(--accent)] transition-all group">
                                            <Download size={20} className="group-hover:text-white" />
                                        </button>
                                    </div>

                                    <div className="mb-12">
                                        <h3 className="text-5xl font-black uppercase tracking-tighter mb-4">{mlPredictionResult.prediction}</h3>
                                        <div className="flex items-center gap-4">
                                            <span className="bg-white/10 px-4 py-2 rounded-lg text-[0.6rem] font-black uppercase border border-white/5">Biometic Match</span>
                                            <div className="flex-1 h-3 bg-white/5 rounded-full overflow-hidden border border-white/5 p-0.5">
                                                <div className="h-full bg-[var(--accent)] rounded-full shadow-[0_0_15px_var(--accent)] transition-all duration-1000" style={{ width: `${mlPredictionResult.confidence || 98}%` }} />
                                            </div>
                                            <span className="text-xl font-black italic">{mlPredictionResult.confidence || 98}%</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2 mb-10">
                                        {['disease', 'description', 'precaution', 'medications', 'workouts', 'diet'].map(tab => (
                                            <button
                                                key={tab}
                                                onClick={() => setActiveTab(tab)}
                                                className={`px-5 py-3 rounded-xl text-[0.6rem] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-white text-black shadow-lg scale-105' : 'bg-white/5 text-[var(--text-muted)] hover:bg-white/10'}`}
                                            >
                                                {tab}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="p-10 bg-white/5 rounded-[2.5rem] border border-white/5 min-h-[300px]">
                                        {activeTab === 'disease' && (
                                            <div className="space-y-6">
                                                <div className="p-6 bg-[var(--accent)] text-white rounded-2xl inline-block font-black uppercase italic tracking-widest">{mlPredictionResult.prediction}</div>
                                                <p className="text-xl leading-relaxed text-[var(--text-muted)] italic font-medium">Synthetic analysis reveals high kinetic alignment with {mlPredictionResult.prediction}. Corrective protocols initialized.</p>
                                            </div>
                                        )}
                                        {activeTab === 'description' && <p className="text-xl leading-relaxed font-medium">{mlPredictionResult.description}</p>}
                                        {activeTab === 'precaution' && (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {mlPredictionResult.precautions.map((p, i) => (
                                                    <div key={i} className="p-5 bg-[var(--bg-page)] rounded-2xl border border-white/10 flex items-start gap-4 group hover:border-[var(--accent)] transition-all">
                                                        <div className="shrink-0 w-8 h-8 rounded-full bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center font-black italic text-xs">0{i + 1}</div>
                                                        <span className="text-sm font-bold opacity-80 pt-1 leading-relaxed capitalize">{p}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        {activeTab === 'medications' && (
                                            <div className="flex flex-wrap gap-4">
                                                {(mlPredictionResult.medications || []).map((m, i) => (
                                                    <div key={i} className="px-6 py-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-2xl text-[0.7rem] font-black uppercase flex items-center gap-3"><Pill size={16} /> {m}</div>
                                                ))}
                                            </div>
                                        )}
                                        {activeTab === 'workouts' && (
                                            <div className="space-y-4">
                                                {(mlPredictionResult.workouts || []).map((w, i) => (
                                                    <div key={i} className="p-5 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl text-sm font-bold text-emerald-600 flex items-center gap-4"><Activity size={20} /> <span className="uppercase tracking-widest">{w}</span></div>
                                                ))}
                                            </div>
                                        )}
                                        {activeTab === 'diet' && (
                                            <div className="grid grid-cols-2 gap-4">
                                                {(mlPredictionResult.diets || []).map((d, i) => (
                                                    <div key={i} className="p-5 bg-amber-500/5 border border-amber-500/10 rounded-2xl text-[0.7rem] font-black uppercase tracking-tighter text-amber-600 flex items-center gap-4"><Utensils size={18} /> {d}</div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="mt-10 flex justify-end gap-4">
                                        <button onClick={() => setMLPredictionResult(null)} className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-[0.6rem] font-black uppercase tracking-widest transition-all">New Profile</button>
                                    </div>
                                </div>
                            </div>
                        ) : (resultsLoading) ? (
                            <div className="h-full min-h-[600px] flex flex-col items-center justify-center p-20 bg-[var(--bg-card)]/30 border-2 border-dashed border-[var(--accent)]/30 rounded-[4rem] text-center animate-pulse">
                                <RefreshCcw size={48} className="animate-spin text-[var(--accent)] mb-8" />
                                <h3 className="text-2xl font-black text-white mb-4 uppercase italic">Generating Assessment</h3>
                                <p className="text-[var(--text-muted)] text-xs uppercase tracking-widest font-bold">Synchronizing with Biometric ML Module...</p>
                            </div>
                        ) : (
                            <div className="h-full min-h-[600px] flex flex-col items-center justify-center p-20 bg-[var(--bg-card)]/30 border-2 border-dashed border-white/10 rounded-[4rem] text-center group">
                                <div className="w-40 h-40 bg-white/5 rounded-full flex items-center justify-center mb-10 border border-white/10 group-hover:scale-110 transition-transform duration-700">
                                    <Brain className="w-20 h-20 text-white/10 group-hover:text-[var(--accent)]/40 transition-colors" />
                                </div>
                                <h3 className="text-3xl font-black text-white/20 mb-6 uppercase tracking-[-0.05em] italic">Diagnostic Report Awaited</h3>
                                <p className="text-[var(--text-muted)] max-w-sm leading-relaxed text-xs uppercase tracking-widest font-bold opacity-40">
                                    Please select your symptoms or upload a scan and click "Execute" to generate your personalized health assessment.
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {error && (
                    <div className="mt-12 p-8 bg-red-500/10 border border-red-500/20 rounded-[2.5rem] flex items-start gap-6 text-red-500 animate-in shake-in-horizontal">
                        <AlertCircle className="shrink-0 mt-1 w-8 h-8" />
                        <div>
                            <p className="font-black text-xs uppercase tracking-widest mb-2">System Interruption</p>
                            <p className="text-sm font-bold opacity-80 leading-relaxed uppercase">{error}</p>
                        </div>
                    </div>
                )}
            </div>

            <style>{`.scrollbar-hide::-webkit-scrollbar { display: none; } .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }`}</style>
        </div>
    );
};

export default AISymptomCheck;
