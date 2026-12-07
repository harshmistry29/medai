import React, { useState, useMemo, useCallback, useRef, useEffect, memo } from 'react';
import Navbar from '../components/Navbar';
import api from '../utils/api';
import { compressImageToBase64 } from '../utils/imageCompress';
import {
    HeartPulse, X, Camera, Image, Zap, Send, User, Sparkle, Search,
    CheckCircle2, AlertCircle, RefreshCcw, Download, Activity, Pill, Utensils, Stethoscope, Brain
} from 'lucide-react';
import useStore from '../store/useStore';

const SYMPTOMS_LIST = [
    'itching', 'skin_rash', 'nodal_skin_eruptions', 'continuous_sneezing', 'shivering', 'chills', 'joint_pain', 'stomach_pain', 'acidity', 'ulcers_on_tongue', 'muscle_wasting', 'vomiting', 'burning_micturition', 'spotting_ urination', 'fatigue', 'weight_gain', 'anxiety', 'cold_hands_and_feets', 'mood_swings', 'weight_loss', 'restlessness', 'lethargy', 'patches_in_throat', 'irregular_sugar_level', 'cough', 'high_fever', 'sunken_eyes', 'breathlessness', 'sweating', 'dehydration', 'indigestion', 'headache', 'yellowish_skin', 'dark_urine', 'nausea', 'loss_of_appetite', 'pain_behind_the_eyes', 'back_pain', 'constipation', 'abdominal_pain', 'diarrhoea', 'mild_fever', 'yellow_urine', 'yellowing_of_eyes', 'acute_liver_failure', 'fluid_overload', 'swelling_of_stomach', 'swelled_lymph_nodes', 'malaise', 'blurred_and_distorted_vision', 'phlegm', 'throat_irritation', 'redness_of_eyes', 'sinus_pressure', 'runny_nose', 'congestion', 'chest_pain', 'weakness_in_limbs', 'fast_heart_rate', 'pain_during_bowel_movements', 'pain_in_anal_region', 'bloody_stool', 'irritation_in_anus', 'neck_pain', 'dizziness', 'cramps', 'bruising', 'obesity', 'swollen_legs', 'swollen_blood_vessels', 'puffy_face_and_eyes', 'enlarged_thyroid', 'brittle_nails', 'swollen_extremeties', 'excessive_hunger', 'extra_marital_contacts', 'drying_and_tingling_lips', 'slurred_speech', 'knee_pain', 'hip_joint_pain', 'muscle_weakness', 'stiff_neck', 'swelling_joints', 'movement_stiffness', 'spinning_movements', 'loss_of_balance', 'unsteadiness', 'weakness_of_one_body_side', 'loss_of_smell', 'bladder_discomfort', 'foul_smell_of urine', 'continuous_feel_of_urine', 'passage_of_gases', 'internal_itching', 'toxic_look_(typhos)', 'depression', 'irritability', 'muscle_pain', 'altered_sensorium', 'red_spots_over_body', 'belly_pain', 'abnormal_menstruation', 'dischromic _patches', 'watering_from_eyes', 'increased_appetite', 'polyuria', 'family_history', 'mucoid_sputum', 'rusty_sputum', 'lack_of_concentration', 'visual_disturbances', 'receiving_blood_transfusion', 'receiving_unsterile_injections', 'coma', 'stomach_bleeding', 'distention_of_abdomen', 'history_of_alcohol_consumption', 'fluid_overload.1', 'blood_in_sputum', 'prominent_veins_on_calf', 'palpitations', 'painful_walking', 'pus_filled_pimples', 'blackheads', 'scurring', 'skin_peeling', 'silver_like_dusting', 'small_dents_in_nails', 'inflammatory_nails', 'blister', 'red_sore_around_nose', 'yellow_crust_ooze'
];

const formatSymptomLabel = (key) => {
    if (key === 'fluid_overload.1') return 'fluid overload (recurrent)';
    return key.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
};

const SYMPTOM_ITEMS = SYMPTOMS_LIST.map((key) => ({
    key,
    label: formatSymptomLabel(key),
    searchText: formatSymptomLabel(key).toLowerCase()
}));

const SymptomButton = memo(({ item, isSelected, onToggle }) => (
    <button
        onClick={() => onToggle(item.key)}
        className={`flex items-center gap-3 p-3.5 rounded-xl border transition-colors text-left ${isSelected ? 'bg-white border-black text-black shadow-md' : 'bg-[var(--bg-accent)]/25 border-white/5 text-[var(--text-muted)] hover:border-white/15'}`}
    >
        <div className={`p-1 rounded bg-white border border-black shrink-0 ${isSelected ? 'text-black' : 'text-transparent'}`}>
            <CheckCircle2 size={13} fill="currentColor" />
        </div>
        <span className="text-xs font-bold capitalize whitespace-nowrap overflow-hidden text-ellipsis">{item.label}</span>
    </button>
));

const AISymptomCheck = () => {
    const { aiMode } = useStore();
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
        { role: 'bot', text: 'Medical AI Chat ready. Ask about symptoms, conditions, or clinical questions.' }
    ]);
    const [chatInput, setChatInput] = useState('');
    const [chatLoading, setChatLoading] = useState(false);

    const isPredicting = useRef(false);
    const activeRequestRef = useRef(null);
    const aiEngineLabel = aiMode === 'local' ? 'Local Ollama AI Engine' : 'Gemini Cloud AI Engine';

    useEffect(() => {
        return () => {
            activeRequestRef.current?.abort();
        };
    }, []);

    const selectedSet = useMemo(() => new Set(selectedSymptoms), [selectedSymptoms]);

    const filteredSymptoms = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return SYMPTOM_ITEMS;
        return SYMPTOM_ITEMS.filter((item) => item.searchText.includes(q));
    }, [searchQuery]);

    const toggleSymptom = useCallback((s) => {
        setSelectedSymptoms((prev) =>
            prev.includes(s) ? prev.filter((item) => item !== s) : [...prev, s]
        );
    }, []);

    const handleImageChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setSelectedImage(file);
        setError(null);
        try {
            const compressedDataUrl = await compressImageToBase64(file, { maxDimension: 1024, quality: 0.82 });
            setImagePreview(compressedDataUrl);
        } catch {
            setError('Could not process selected image file.');
        }
    };

    const handleClearImage = () => {
        setSelectedImage(null);
        setImagePreview(null);
        setImageResult(null);
    };

    const handleAnalyzeImage = async () => {
        if (!imagePreview || loading) return;
        setLoading(true);
        setError(null);
        setImageResult(null);

        activeRequestRef.current?.abort();
        const controller = new AbortController();
        activeRequestRef.current = controller;

        try {
            const { data } = await api.post(
                '/ai/analyze-image',
                { base64Image: imagePreview, type: imageType, aiMode },
                { signal: controller.signal, timeout: 60000 }
            );
            setImageResult(data.analysis);
        } catch (err) {
            if (err.name === 'CanceledError' || err.name === 'AbortError') return;
            setError(err.response?.data?.message || 'Vision analysis failed. Ensure the AI engine is reachable.');
        } finally {
            setLoading(false);
        }
    };

    const handleChat = async (e) => {
        if (e) e.preventDefault();
        const userMsg = chatInput.trim();
        if (!userMsg || chatLoading) return;

        setChatMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
        setChatInput('');
        setChatLoading(true);

        activeRequestRef.current?.abort();
        const controller = new AbortController();
        activeRequestRef.current = controller;

        try {
            const { data } = await api.post(
                '/ai/chat',
                { message: userMsg, mode: analysisMode, aiMode },
                { signal: controller.signal }
            );
            setChatMessages((prev) => [...prev, { role: 'bot', text: data.message }]);
        } catch (err) {
            if (err.name === 'CanceledError' || err.name === 'AbortError') return;
            const message = err.response?.data?.message || 'Failed to reach clinical AI. Please try again later.';
            setChatMessages((prev) => [...prev, { role: 'bot', text: `Error: ${message}` }]);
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

        activeRequestRef.current?.abort();
        const controller = new AbortController();
        activeRequestRef.current = controller;

        try {
            const { data } = await api.post(
                '/ai/predict',
                { symptoms: selectedSymptoms },
                { signal: controller.signal }
            );
            setMLPredictionResult(data);
        } catch (err) {
            if (err.name === 'CanceledError' || err.name === 'AbortError') return;
            setError(err.response?.data?.message || 'ML Diagnosis Engine is currently offline.');
        } finally {
            setLoading(false);
            setResultsLoading(false);
            isPredicting.current = false;
        }
    };

    const generatePDF = async () => {
        if (!mlPredictionResult) return;
        const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
            import('jspdf'),
            import('jspdf-autotable')
        ]);

        const doc = new jsPDF();
        const timestamp = new Date().toLocaleString();

        doc.setFillColor(37, 99, 235);
        doc.rect(0, 0, 210, 40, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(26);
        doc.setFont('helvetica', 'bold');
        doc.text('MEDAI CLINICAL REPORT', 20, 25);
        doc.setFontSize(10);
        doc.text(`Biometric ML Assessment | Generated: ${timestamp}`, 20, 33);

        doc.setTextColor(50, 50, 50);
        doc.setFontSize(14);
        doc.text('1. CLINICAL SUMMARY', 20, 55);
        doc.line(20, 58, 190, 58);
        doc.setFontSize(11);
        doc.text('Primary Symptoms:', 20, 68);
        doc.text(selectedSymptoms.map(formatSymptomLabel).join(', '), 75, 68, { maxWidth: 115 });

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
                ['Precautions', (mlPredictionResult.precautions || []).join(', ')],
                ['Medications', mlPredictionResult.medications?.join(', ') || 'Consult doctor'],
                ['Dietary Plan', mlPredictionResult.diets?.join(', ') || 'Balanced diet'],
                ['Workouts', mlPredictionResult.workouts?.join(', ') || 'Rest']
            ],
            headStyles: { fillStyle: [37, 99, 235] },
            theme: 'grid'
        });

        doc.save(`MedAI_Report_${Date.now()}.pdf`);
    };

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 font-inter transition-colors duration-200">
            <Navbar />

            <div className="pt-28 pb-16 px-6 max-w-7xl mx-auto">
                {/* Global Mode Switcher */}
                <div className="flex flex-wrap justify-center gap-3 mb-10">
                    <button
                        onClick={() => setAnalysisMode('text')}
                        className={`px-7 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-colors flex items-center gap-2.5 ${analysisMode === 'text' ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-lg shadow-[var(--accent)]/25' : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-color)] hover:text-[var(--text-main)]'}`}
                    >
                        <HeartPulse size={16} /> Symptom Check
                    </button>
                    <button
                        onClick={() => setAnalysisMode('image')}
                        className={`px-7 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-colors flex items-center gap-2.5 ${analysisMode === 'image' ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-lg shadow-[var(--accent)]/25' : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-color)] hover:text-[var(--text-main)]'}`}
                    >
                        <Camera size={16} /> Image Analysis
                    </button>
                    <button
                        onClick={() => setAnalysisMode('researcher')}
                        className={`px-7 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-colors flex items-center gap-2.5 ${analysisMode === 'researcher' ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-lg shadow-[var(--accent)]/25' : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-color)] hover:text-[var(--text-main)]'}`}
                    >
                        <Sparkle size={16} className={analysisMode === 'researcher' ? '' : 'text-yellow-500'} /> AI Medical Chat
                    </button>
                </div>

                <div className="grid lg:grid-cols-12 gap-8">
                    {/* Left Panel: Input Section */}
                    <div className="lg:col-span-12 xl:col-span-5">
                        {analysisMode === 'researcher' ? (
                            <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-3xl p-1 shadow-xl overflow-hidden flex flex-col min-h-[560px]">
                                <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[460px] scrollbar-hide">
                                    {chatMessages.map((msg, i) => (
                                        <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                            <div className={`max-w-[85%] p-5 rounded-3xl flex gap-3 ${msg.role === 'user' ? 'bg-[var(--accent)] text-[var(--accent-text)] rounded-tr-none' : 'bg-[var(--bg-accent)]/35 border border-[var(--border-color)] rounded-tl-none'}`}>
                                                <div className="shrink-0 pt-0.5">
                                                    {msg.role === 'user' ? <User size={18} /> : <Sparkle size={18} className="text-yellow-400" />}
                                                </div>
                                                <div className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{msg.text}</div>
                                            </div>
                                        </div>
                                    ))}
                                    {chatLoading && (
                                        <div className="flex justify-start">
                                            <div className="bg-[var(--bg-accent)]/25 p-5 rounded-3xl rounded-tl-none flex gap-3 border border-white/5">
                                                <RefreshCcw size={18} className="animate-spin text-[var(--accent)]" />
                                                <div className="text-sm font-medium italic">Consulting Clinical AI...</div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <form onSubmit={handleChat} className="p-6 bg-[var(--bg-accent)]/10 border-t border-white/5 flex gap-3">
                                    <input
                                        type="text"
                                        value={chatInput}
                                        onChange={(e) => setChatInput(e.target.value)}
                                        placeholder="Enter clinical inquiry..."
                                        className="flex-1 bg-[var(--bg-page)] border border-white/10 rounded-2xl px-5 py-3.5 text-sm font-medium focus:ring-2 focus:ring-[var(--accent)] outline-none"
                                    />
                                    <button type="submit" disabled={chatLoading || !chatInput.trim()} className="p-3.5 bg-[var(--accent)] hover:opacity-90 text-[var(--accent-text)] rounded-2xl transition-opacity disabled:opacity-50">
                                        <Send size={18} />
                                    </button>
                                </form>
                            </div>
                        ) : analysisMode === 'text' ? (
                            <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-3xl p-8 shadow-xl h-full flex flex-col">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2.5 bg-[var(--accent)] rounded-xl text-[var(--accent-text)] shadow-md">
                                            <Stethoscope size={20} />
                                        </div>
                                        <h2 className="text-xl font-black text-[var(--text-main)] uppercase">Select Symptoms</h2>
                                    </div>
                                    <span className="text-xs font-black text-[var(--accent)] bg-[var(--accent)]/10 px-3 py-1 rounded-full">
                                        {selectedSymptoms.length} selected
                                    </span>
                                </div>

                                <div className="relative mb-6">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] w-4 h-4" />
                                    <input
                                        type="text"
                                        placeholder="Search symptoms..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full bg-[var(--bg-page)] border border-white/10 rounded-xl py-3.5 pl-11 pr-4 text-sm font-semibold focus:ring-2 focus:ring-[var(--accent)] outline-none"
                                    />
                                </div>

                                <div className="flex-1 overflow-y-auto max-h-[380px] scrollbar-hide pr-1 mb-6">
                                    <div className="grid grid-cols-2 gap-2.5">
                                        {filteredSymptoms.map((item) => (
                                            <SymptomButton
                                                key={item.key}
                                                item={item}
                                                isSelected={selectedSet.has(item.key)}
                                                onToggle={toggleSymptom}
                                            />
                                        ))}
                                    </div>
                                </div>

                                <div className="pt-5 border-t border-white/10">
                                    <div className="flex items-center justify-between mb-4">
                                        <span className="text-[0.65rem] font-black uppercase tracking-widest text-[var(--text-muted)]">Selected Queue</span>
                                        {selectedSymptoms.length > 0 && (
                                            <button onClick={() => setSelectedSymptoms([])} className="text-[0.65rem] font-black uppercase text-red-500 hover:underline tracking-widest">Clear All</button>
                                        )}
                                    </div>
                                    {selectedSymptoms.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mb-5 max-h-24 overflow-y-auto">
                                            {selectedSymptoms.map((s) => (
                                                <div key={s} className="px-3 py-1.5 bg-[var(--bg-accent)] text-white rounded-lg text-[0.65rem] font-bold uppercase border border-white/10 flex items-center gap-1.5">
                                                    {formatSymptomLabel(s)}
                                                    <X size={12} className="cursor-pointer text-red-400" onClick={() => toggleSymptom(s)} />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    <button
                                        onClick={handlePredict}
                                        disabled={loading || selectedSymptoms.length === 0}
                                        className="w-full py-4 bg-[var(--accent)] hover:opacity-90 text-[var(--accent-text)] rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-opacity shadow-xl shadow-[var(--accent)]/20 flex items-center justify-center gap-3 disabled:opacity-30"
                                    >
                                        {loading ? <RefreshCcw className="animate-spin" size={18} /> : <Zap size={18} />}
                                        Analyze Symptoms
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-3xl p-8 shadow-xl h-full flex flex-col">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2.5 bg-[var(--accent)] rounded-xl text-[var(--accent-text)] shadow-md">
                                            <Camera size={20} />
                                        </div>
                                        <h2 className="text-xl font-black text-[var(--text-main)] uppercase">Image Analysis</h2>
                                    </div>
                                    {imagePreview && (
                                        <button onClick={handleClearImage} className="text-xs font-bold text-red-400 hover:underline">
                                            Clear
                                        </button>
                                    )}
                                </div>

                                <div className="flex gap-3 mb-6 p-1 bg-[var(--bg-page)] rounded-2xl border border-[var(--border-color)]">
                                    <button
                                        onClick={() => setImageType('food')}
                                        className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-colors ${imageType === 'food' ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-md' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}
                                    >
                                        Food Scan
                                    </button>
                                    <button
                                        onClick={() => setImageType('disease')}
                                        className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-colors ${imageType === 'disease' ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-md' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}
                                    >
                                        Skin / Medical
                                    </button>
                                </div>

                                <div className="relative group aspect-square rounded-3xl overflow-hidden border-2 border-dashed border-white/15 hover:border-[var(--accent)]/40 transition-colors cursor-pointer mb-6">
                                    <input type="file" accept="image/*" onChange={handleImageChange} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                                    {imagePreview ? (
                                        <>
                                            <img src={imagePreview} className="absolute inset-0 w-full h-full object-cover" alt="Preview" />
                                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                <span className="px-5 py-2.5 bg-white text-black rounded-full font-black text-xs uppercase tracking-wider">Replace Image</span>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center p-8 bg-white/5">
                                            <Image className="w-14 h-14 text-[var(--text-muted)]/30 mb-4" />
                                            <p className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider text-center">Drop Image or Click to Upload</p>
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={handleAnalyzeImage}
                                    disabled={loading || !selectedImage}
                                    className="w-full py-4 bg-[var(--accent)] hover:opacity-90 text-[var(--accent-text)] rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-opacity shadow-xl disabled:opacity-40 flex items-center justify-center gap-3"
                                >
                                    {loading ? <RefreshCcw className="animate-spin" size={18} /> : <Zap size={18} />}
                                    Analyze Image
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Right Panel: Results Section */}
                    <div className="lg:col-span-12 xl:col-span-7">
                        {(analysisMode === 'image' && imageResult) ? (
                            <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-3xl p-8 shadow-xl h-full flex flex-col">
                                <div className="flex items-center gap-3 mb-6">
                                    <Zap className="text-[var(--accent)] w-8 h-8" />
                                    <h2 className="text-2xl font-black uppercase tracking-tight">Vision Findings</h2>
                                </div>
                                <div className="flex-1 bg-white/5 border border-white/10 rounded-2xl p-6 overflow-y-auto scrollbar-hide space-y-4">
                                    {typeof imageResult === 'object' ? (
                                        Object.entries(imageResult).map(([key, value]) => (
                                            <div key={key} className="p-4 rounded-2xl bg-[var(--bg-page)]/60 border border-white/5">
                                                <div className="text-[0.65rem] font-black uppercase tracking-widest text-[var(--accent)] mb-1">
                                                    {key.replace(/_/g, ' ')}
                                                </div>
                                                <div className="text-sm font-medium text-[var(--text-main)] leading-relaxed">
                                                    {Array.isArray(value) ? value.join(', ') : typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value ?? 'N/A')}
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="font-mono text-sm text-[var(--text-muted)] leading-relaxed whitespace-pre-wrap">
                                            {imageResult}
                                        </div>
                                    )}
                                </div>
                                <div className="mt-6 pt-5 border-t border-white/10">
                                    <button onClick={() => setImageResult(null)} className="px-6 py-2.5 bg-white text-black rounded-xl font-black text-xs uppercase tracking-wider hover:bg-white/90 transition-colors">Clear Result</button>
                                </div>
                            </div>
                        ) : (analysisMode === 'text' && mlPredictionResult) ? (
                            <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-3xl p-8 shadow-xl">
                                <div className="flex justify-between items-center mb-8">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                                        <span className="text-[0.65rem] font-black uppercase tracking-[0.25em] text-[var(--accent)]">{aiEngineLabel}</span>
                                    </div>
                                    <button onClick={generatePDF} className="p-3.5 bg-[var(--accent)]/15 text-[var(--text-main)] rounded-xl hover:bg-[var(--accent)] hover:text-[var(--accent-text)] transition-colors border border-[var(--border-color)]" title="Download PDF Report">
                                        <Download size={18} />
                                    </button>
                                </div>

                                <div className="mb-8">
                                    <h3 className="text-4xl font-black uppercase tracking-tight mb-3">{mlPredictionResult.prediction}</h3>
                                    <div className="flex items-center gap-4">
                                        <span className="bg-white/10 px-3 py-1.5 rounded-lg text-[0.6rem] font-black uppercase border border-white/5">ML Match</span>
                                        <div className="flex-1 h-2.5 bg-white/5 rounded-full overflow-hidden border border-white/5">
                                            <div className="h-full bg-[var(--accent)] rounded-full" style={{ width: `${mlPredictionResult.confidence || 98}%` }} />
                                        </div>
                                        <span className="text-lg font-black italic">{mlPredictionResult.confidence || 98}%</span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2 mb-6">
                                    {['disease', 'description', 'precaution', 'medications', 'workouts', 'diet'].map((tab) => (
                                        <button
                                            key={tab}
                                            onClick={() => setActiveTab(tab)}
                                            className={`px-4 py-2.5 rounded-xl text-[0.65rem] font-black uppercase tracking-wider transition-colors ${activeTab === tab ? 'bg-white text-black shadow-md' : 'bg-white/5 text-[var(--text-muted)] hover:bg-white/10'}`}
                                        >
                                            {tab}
                                        </button>
                                    ))}
                                </div>

                                <div className="p-7 bg-white/5 rounded-3xl border border-white/5 min-h-[240px]">
                                    {activeTab === 'disease' && (
                                        <div className="space-y-4">
                                            <div className="px-5 py-3 bg-[var(--accent)] text-[var(--accent-text)] rounded-xl inline-block font-black uppercase italic tracking-wider">{mlPredictionResult.prediction}</div>
                                            <p className="text-base leading-relaxed text-[var(--text-muted)] font-medium">Predicted condition based on your selected symptoms. Review precautions, medications, and diet tabs above, and consult a healthcare professional.</p>
                                        </div>
                                    )}
                                    {activeTab === 'description' && <p className="text-lg leading-relaxed font-medium">{mlPredictionResult.description}</p>}
                                    {activeTab === 'precaution' && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {(mlPredictionResult.precautions || []).map((p, i) => (
                                                <div key={i} className="p-4 bg-[var(--bg-page)] rounded-2xl border border-white/10 flex items-start gap-3">
                                                    <div className="shrink-0 w-7 h-7 rounded-full bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center font-black text-xs">0{i + 1}</div>
                                                    <span className="text-sm font-bold opacity-85 pt-0.5 capitalize">{p}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    {activeTab === 'medications' && (
                                        <div className="flex flex-wrap gap-3">
                                            {(mlPredictionResult.medications || []).map((m, i) => (
                                                <div key={i} className="px-5 py-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs font-black uppercase flex items-center gap-2"><Pill size={15} /> {m}</div>
                                            ))}
                                        </div>
                                    )}
                                    {activeTab === 'workouts' && (
                                        <div className="space-y-3">
                                            {(mlPredictionResult.workouts || []).map((w, i) => (
                                                <div key={i} className="p-4 bg-emerald-500/10 border border-emerald-500/15 rounded-2xl text-sm font-bold text-emerald-500 flex items-center gap-3"><Activity size={18} /> <span>{w}</span></div>
                                            ))}
                                        </div>
                                    )}
                                    {activeTab === 'diet' && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {(mlPredictionResult.diets || []).map((d, i) => (
                                                <div key={i} className="p-4 bg-amber-500/10 border border-amber-500/15 rounded-2xl text-xs font-black uppercase text-amber-500 flex items-center gap-3"><Utensils size={16} /> {d}</div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="mt-6 flex justify-end">
                                    <button onClick={() => setMLPredictionResult(null)} className="px-5 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-black uppercase tracking-wider transition-colors">Clear Assessment</button>
                                </div>
                            </div>
                        ) : resultsLoading ? (
                            <div className="h-full min-h-[500px] flex flex-col items-center justify-center p-16 bg-[var(--bg-card)]/50 border-2 border-dashed border-[var(--accent)]/30 rounded-3xl text-center">
                                <RefreshCcw size={40} className="animate-spin text-[var(--accent)] mb-6" />
                                <h3 className="text-xl font-black text-[var(--text-main)] mb-2 uppercase">Analyzing Symptoms</h3>
                                <p className="text-[var(--text-muted)] text-xs uppercase tracking-widest font-bold">Running ML prediction...</p>
                            </div>
                        ) : (
                            <div className="h-full min-h-[500px] flex flex-col items-center justify-center p-16 bg-[var(--bg-card)]/40 border-2 border-dashed border-white/10 rounded-3xl text-center">
                                <div className="w-28 h-28 bg-white/5 rounded-full flex items-center justify-center mb-6 border border-white/10">
                                    <Brain className="w-14 h-14 text-[var(--text-muted)]/30" />
                                </div>
                                <h3 className="text-2xl font-black text-[var(--text-muted)]/50 mb-3 uppercase tracking-tight">Assessment Ready</h3>
                                <p className="text-[var(--text-muted)] max-w-sm leading-relaxed text-xs uppercase tracking-wider font-bold opacity-60">
                                    Select symptoms or upload an image on the left to run an instant analysis.
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {error && (
                    <div className="mt-8 p-6 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-start gap-4 text-red-500">
                        <AlertCircle className="shrink-0 mt-0.5 w-6 h-6" />
                        <div>
                            <p className="font-black text-xs uppercase tracking-widest mb-1">Error</p>
                            <p className="text-sm font-semibold">{error}</p>
                        </div>
                    </div>
                )}
            </div>

            <style>{`.scrollbar-hide::-webkit-scrollbar { display: none; } .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }`}</style>
        </div>
    );
};

export default AISymptomCheck;
