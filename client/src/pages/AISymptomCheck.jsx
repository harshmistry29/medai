import React, { useState, useMemo, useCallback, useRef, useEffect, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../utils/api';
import {
    X, Zap, Search, CheckCircle2, AlertCircle, RefreshCcw,
    Download, Activity, Pill, Utensils, Stethoscope, Brain, Calendar,
    AlertTriangle, History, Trash2
} from 'lucide-react';

const SYMPTOMS_LIST = [
    'itching', 'skin_rash', 'nodal_skin_eruptions', 'continuous_sneezing', 'shivering', 'chills', 'joint_pain', 'stomach_pain', 'acidity', 'ulcers_on_tongue', 'muscle_wasting', 'vomiting', 'burning_micturition', 'spotting_ urination', 'fatigue', 'weight_gain', 'anxiety', 'cold_hands_and_feets', 'mood_swings', 'weight_loss', 'restlessness', 'lethargy', 'patches_in_throat', 'irregular_sugar_level', 'cough', 'high_fever', 'sunken_eyes', 'breathlessness', 'sweating', 'dehydration', 'indigestion', 'headache', 'yellowish_skin', 'dark_urine', 'nausea', 'loss_of_appetite', 'pain_behind_the_eyes', 'back_pain', 'constipation', 'abdominal_pain', 'diarrhoea', 'mild_fever', 'yellow_urine', 'yellowing_of_eyes', 'acute_liver_failure', 'fluid_overload', 'swelling_of_stomach', 'swelled_lymph_nodes', 'malaise', 'blurred_and_distorted_vision', 'phlegm', 'throat_irritation', 'redness_of_eyes', 'sinus_pressure', 'runny_nose', 'congestion', 'chest_pain', 'weakness_in_limbs', 'fast_heart_rate', 'pain_during_bowel_movements', 'pain_in_anal_region', 'bloody_stool', 'irritation_in_anus', 'neck_pain', 'dizziness', 'cramps', 'bruising', 'obesity', 'swollen_legs', 'swollen_blood_vessels', 'puffy_face_and_eyes', 'enlarged_thyroid', 'brittle_nails', 'swollen_extremeties', 'excessive_hunger', 'extra_marital_contacts', 'drying_and_tingling_lips', 'slurred_speech', 'knee_pain', 'hip_joint_pain', 'muscle_weakness', 'stiff_neck', 'swelling_joints', 'movement_stiffness', 'spinning_movements', 'loss_of_balance', 'unsteadiness', 'weakness_of_one_body_side', 'loss_of_smell', 'bladder_discomfort', 'foul_smell_of urine', 'continuous_feel_of_urine', 'passage_of_gases', 'internal_itching', 'toxic_look_(typhos)', 'depression', 'irritability', 'muscle_pain', 'altered_sensorium', 'red_spots_over_body', 'belly_pain', 'abnormal_menstruation', 'dischromic _patches', 'watering_from_eyes', 'increased_appetite', 'polyuria', 'family_history', 'mucoid_sputum', 'rusty_sputum', 'lack_of_concentration', 'visual_disturbances', 'receiving_blood_transfusion', 'receiving_unsterile_injections', 'coma', 'stomach_bleeding', 'distention_of_abdomen', 'history_of_alcohol_consumption', 'fluid_overload.1', 'blood_in_sputum', 'prominent_veins_on_calf', 'palpitations', 'painful_walking', 'pus_filled_pimples', 'blackheads', 'scurring', 'skin_peeling', 'silver_like_dusting', 'small_dents_in_nails', 'inflammatory_nails', 'blister', 'red_sore_around_nose', 'yellow_crust_ooze'
];

const formatSymptomLabel = (key) => {
    if (key === 'fluid_overload.1') return 'fluid overload (recurrent)';
    return String(key || '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
};

const SYMPTOM_ITEMS = SYMPTOMS_LIST.map((key) => ({
    key,
    label: formatSymptomLabel(key),
    searchText: formatSymptomLabel(key).toLowerCase()
}));

const SymptomButton = memo(({ item, isSelected, onToggle }) => (
    <button
        onClick={() => onToggle(item.key)}
        className={`flex items-center gap-3 p-4 rounded-xl border transition-all text-left group ${isSelected ? 'bg-[var(--accent)] border-[var(--border-color)] text-[var(--accent-text)] shadow-lg translate-x-1' : 'bg-[var(--bg-accent)]/25 border-[var(--border-color)] text-[var(--text-muted)] hover:border-[var(--accent)]/40 hover:text-[var(--text-main)]'}`}
    >
        <div className={`p-1 rounded border shrink-0 transition-colors ${isSelected ? 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--accent)]' : 'bg-[var(--bg-page)] border-[var(--border-color)] text-transparent'}`}>
            <CheckCircle2 size={14} fill="currentColor" />
        </div>
        <span className="text-xs font-bold capitalize whitespace-nowrap overflow-hidden text-ellipsis">{item.label}</span>
    </button>
));

const AISymptomCheck = () => {
    const navigate = useNavigate();
    const [selectedSymptoms, setSelectedSymptoms] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [mlPredictionResult, setMLPredictionResult] = useState(null);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('disease');
    const [history, setHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(true);

    const isPredicting = useRef(false);
    const activeRequestRef = useRef(null);

    const loadHistory = useCallback(async (signal) => {
        try {
            const { data } = await api.get('/ai/history', { signal });
            setHistory(Array.isArray(data) ? data : []);
        } catch {
            // Keep UI clean if history fails transiently
        } finally {
            if (!signal?.aborted) setHistoryLoading(false);
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        loadHistory(controller.signal);
        return () => {
            controller.abort();
            activeRequestRef.current?.abort();
        };
    }, [loadHistory]);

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

    const handlePredict = async () => {
        if (selectedSymptoms.length === 0 || isPredicting.current) return;
        isPredicting.current = true;
        setLoading(true);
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
            setActiveTab('disease');
            loadHistory();
        } catch (err) {
            if (err.name === 'CanceledError' || err.name === 'AbortError') return;
            setError(err.response?.data?.message || 'ML Diagnosis Engine is currently offline.');
        } finally {
            setLoading(false);
            isPredicting.current = false;
        }
    };

    const handleDeleteHistory = async (id) => {
        try {
            await api.delete(`/ai/history/${id}`);
            setHistory((prev) => prev.filter((item) => item._id !== id));
        } catch {
            setError('Failed to remove history item.');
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
        doc.text(`Symptom Assessment | Generated: ${timestamp}`, 20, 33);

        doc.setTextColor(50, 50, 50);
        doc.setFontSize(14);
        doc.text('1. CLINICAL SUMMARY', 20, 55);
        doc.line(20, 58, 190, 58);
        doc.setFontSize(11);
        doc.text('Primary Symptoms:', 20, 68);
        doc.text(selectedSymptoms.map(formatSymptomLabel).join(', '), 75, 68, { maxWidth: 115 });

        doc.setFillColor(248, 250, 252);
        doc.rect(20, 78, 170, 28, 'F');
        doc.setDrawColor(37, 99, 235);
        doc.rect(20, 78, 170, 28, 'D');
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(`TOP SCREENING MATCH (${mlPredictionResult.confidence || 0}% relative score)`, 25, 86);
        doc.setFontSize(16);
        doc.setTextColor(37, 99, 235);
        doc.text(mlPredictionResult.prediction.toUpperCase(), 25, 98);

        doc.setTextColor(50, 50, 50);
        doc.setFontSize(12);
        doc.text('2. CONDITION OVERVIEW', 20, 120);
        doc.line(20, 123, 190, 123);
        doc.setFontSize(10);
        doc.text(mlPredictionResult.description, 20, 130, { maxWidth: 170 });

        const topDiff = (mlPredictionResult.topPredictions || [])
            .map((t) => `${t.disease} (${t.confidence}%)`)
            .join(', ');

        autoTable(doc, {
            startY: 165,
            head: [['Category', 'Details']],
            body: [
                ['Top Differential Matches', topDiff || mlPredictionResult.prediction],
                ['Precautions', (mlPredictionResult.precautions || []).join(', ')],
                ['Medications', mlPredictionResult.medications?.join(', ') || 'Consult doctor'],
                ['Dietary Plan', mlPredictionResult.diets?.join(', ') || 'Balanced diet'],
                ['Workouts', mlPredictionResult.workouts?.join(', ') || 'Rest']
            ],
            headStyles: { fillColor: [37, 99, 235] },
            theme: 'grid'
        });

        doc.save(`MedAI_Report_${Date.now()}.pdf`);
    };

    const handleBookFromDiagnosis = (condition = null, syms = null) => {
        navigate('/doctors', {
            state: {
                symptoms: (syms || selectedSymptoms).map(formatSymptomLabel),
                predictedCondition: condition || mlPredictionResult?.prediction || ''
            }
        });
    };

    const topPredictions = mlPredictionResult?.topPredictions || [];

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 font-inter transition-colors duration-300">
            <Navbar />

            <div className="pt-40 pb-20 px-6 max-w-7xl mx-auto">
                <div className="mb-12">
                    <div className="flex items-center gap-2 text-[var(--accent)] font-black text-xs uppercase tracking-[0.35em] mb-3">
                        <Brain size={14} /> Biometric Symptom Triage
                    </div>
                    <h1 className="text-5xl md:text-6xl font-black text-[var(--text-main)] tracking-tighter uppercase italic leading-none">
                        SYMPTOM <span className="text-[var(--text-muted)] opacity-40 not-italic">ASSESSMENT</span>
                    </h1>
                </div>

                <div className="grid lg:grid-cols-12 gap-10">
                    {/* Left Panel: Symptom Selector */}
                    <div className="lg:col-span-12 xl:col-span-5">
                        <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 sm:p-10 shadow-2xl h-full flex flex-col">
                            <div className="flex items-center justify-between gap-4 mb-8">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-[var(--accent)] rounded-xl text-[var(--accent-text)] shadow-lg">
                                        <Stethoscope size={24} />
                                    </div>
                                    <h2 className="text-2xl font-black text-[var(--text-main)] italic uppercase">Select Symptoms</h2>
                                </div>
                                {selectedSymptoms.length > 0 && (
                                    <span className="px-3.5 py-1 rounded-full bg-[var(--accent)] text-[var(--accent-text)] text-xs font-black">
                                        {selectedSymptoms.length}
                                    </span>
                                )}
                            </div>

                            <div className="relative mb-6">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] w-4 h-4" />
                                <input
                                    type="text"
                                    placeholder="Search symptoms (e.g., fever, rash, cough)..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full bg-[var(--bg-page)] border border-[var(--border-color)] rounded-xl py-4 pl-12 pr-4 text-sm font-bold focus:ring-2 focus:ring-[var(--accent)] outline-none transition-all placeholder:text-[var(--text-muted)]/60"
                                />
                            </div>

                            <div className="flex-1 overflow-y-auto max-h-[420px] scrollbar-hide pr-2 mb-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

                            <div className="pt-6 border-t border-[var(--border-color)]/40">
                                <div className="flex items-center justify-between mb-4">
                                    <span className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-[var(--text-muted)]">Selected Queue</span>
                                    {selectedSymptoms.length > 0 && (
                                        <button onClick={() => setSelectedSymptoms([])} className="text-[0.65rem] font-black uppercase text-red-500 hover:underline tracking-widest">Clear All</button>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2 mb-6">
                                    {selectedSymptoms.map((s) => (
                                        <div key={s} className="px-3.5 py-1.5 bg-[var(--bg-accent)] text-[var(--text-main)] rounded-lg text-[0.65rem] font-black uppercase border border-[var(--border-color)] flex items-center gap-2">
                                            {formatSymptomLabel(s)}
                                            <X size={12} className="cursor-pointer text-red-500" onClick={() => toggleSymptom(s)} />
                                        </div>
                                    ))}
                                </div>
                                <button
                                    onClick={handlePredict}
                                    disabled={loading || selectedSymptoms.length === 0}
                                    className="w-full py-5 bg-[var(--accent)] hover:opacity-90 text-[var(--accent-text)] rounded-2xl font-black text-xs uppercase tracking-[0.25em] transition-all shadow-2xl shadow-[var(--accent)]/20 flex items-center justify-center gap-3 disabled:opacity-40"
                                >
                                    {loading ? <RefreshCcw className="animate-spin" size={18} /> : <Zap size={18} />}
                                    Analyze Symptoms
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Right Panel: Results Section */}
                    <div className="lg:col-span-12 xl:col-span-7">
                        {mlPredictionResult ? (
                            <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[3rem] p-8 sm:p-10 shadow-2xl">
                                {mlPredictionResult.emergencyFlag && (
                                    <div className="mb-6 p-5 rounded-2xl bg-red-500/15 border border-red-500/40 flex items-start gap-3 text-red-500">
                                        <AlertTriangle className="shrink-0 mt-0.5 w-6 h-6" />
                                        <div>
                                            <p className="text-xs font-black uppercase tracking-wider mb-1">Emergency Warning Sign Detected</p>
                                            <p className="text-sm font-semibold">{mlPredictionResult.emergencyMessage}</p>
                                        </div>
                                    </div>
                                )}

                                <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                        <span className="text-[0.65rem] font-black uppercase tracking-[0.25em] text-[var(--accent)]">
                                            Differential Screening ({mlPredictionResult.matchedSymptoms?.length || selectedSymptoms.length} matched)
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => handleBookFromDiagnosis()}
                                            className="px-4 py-3 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl text-[0.65rem] font-black uppercase tracking-widest flex items-center gap-2 hover:opacity-90 transition-all shadow-lg"
                                        >
                                            <Calendar size={14} /> Book Specialist
                                        </button>
                                        <button onClick={generatePDF} className="p-3 bg-[var(--accent)]/15 text-[var(--text-main)] rounded-2xl hover:bg-[var(--accent)] hover:text-[var(--accent-text)] transition-all border border-[var(--border-color)]" title="Download PDF Report">
                                            <Download size={18} />
                                        </button>
                                    </div>
                                </div>

                                <div className="mb-8">
                                    <h3 className="text-4xl sm:text-5xl font-black uppercase tracking-tighter mb-2">{mlPredictionResult.prediction}</h3>
                                    <p className="text-xs text-[var(--text-muted)] font-bold">
                                        Relative model score: <span className="text-[var(--accent)]">{mlPredictionResult.confidence}%</span> — screening aid only; consult a qualified physician before taking any medication.
                                    </p>
                                </div>

                                {topPredictions.length > 0 && (
                                    <div className="mb-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        {topPredictions.map((pred, idx) => (
                                            <div key={pred.disease} className={`p-4 rounded-2xl border ${idx === 0 ? 'bg-[var(--accent)]/10 border-[var(--accent)]/40' : 'bg-[var(--bg-accent)]/20 border-[var(--border-color)]'}`}>
                                                <div className="flex items-center justify-between gap-2 mb-2">
                                                    <span className="text-[0.6rem] font-black uppercase tracking-wider text-[var(--text-muted)]">#{idx + 1} Match</span>
                                                    <span className="text-xs font-black text-[var(--accent)]">{pred.confidence}%</span>
                                                </div>
                                                <div className="text-xs font-black uppercase leading-snug mb-2 truncate" title={pred.disease}>{pred.disease}</div>
                                                <div className="h-1.5 rounded-full bg-[var(--bg-page)] overflow-hidden">
                                                    <div className="h-full bg-[var(--accent)] rounded-full transition-all" style={{ width: `${Math.min(100, Math.max(4, pred.confidence))}%` }} />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="flex flex-wrap gap-2 mb-8">
                                    {['disease', 'description', 'precaution', 'medications', 'workouts', 'diet'].map((tab) => (
                                        <button
                                            key={tab}
                                            onClick={() => setActiveTab(tab)}
                                            className={`px-5 py-3 rounded-xl text-[0.65rem] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-[var(--text-main)] text-[var(--bg-page)] shadow-lg scale-105' : 'bg-[var(--bg-accent)]/35 text-[var(--text-muted)] hover:bg-[var(--bg-accent)]/60'}`}
                                        >
                                            {tab}
                                        </button>
                                    ))}
                                </div>

                                <div className="p-8 bg-[var(--bg-accent)]/20 rounded-[2.5rem] border border-[var(--border-color)] min-h-[220px]">
                                    {activeTab === 'disease' && (
                                        <div className="space-y-5">
                                            <div className="p-4 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl inline-block font-black uppercase italic tracking-widest">{mlPredictionResult.prediction}</div>
                                            <p className="text-base sm:text-lg leading-relaxed text-[var(--text-muted)] font-medium">{mlPredictionResult.description}</p>
                                        </div>
                                    )}
                                    {activeTab === 'description' && <p className="text-base sm:text-lg leading-relaxed font-medium">{mlPredictionResult.description}</p>}
                                    {activeTab === 'precaution' && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {(mlPredictionResult.precautions || []).map((p, i) => (
                                                <div key={i} className="p-5 bg-[var(--bg-page)] rounded-2xl border border-[var(--border-color)] flex items-start gap-4">
                                                    <div className="shrink-0 w-8 h-8 rounded-full bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center font-black italic text-xs">0{i + 1}</div>
                                                    <span className="text-sm font-bold opacity-85 pt-1 leading-relaxed capitalize">{p}</span>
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
                                                <div key={i} className="p-5 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl text-sm font-bold text-emerald-600 flex items-center gap-4"><Activity size={20} /> <span className="uppercase tracking-widest">{w}</span></div>
                                            ))}
                                        </div>
                                    )}
                                    {activeTab === 'diet' && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {(mlPredictionResult.diets || []).map((d, i) => (
                                                <div key={i} className="p-5 bg-amber-500/5 border border-amber-500/20 rounded-2xl text-[0.7rem] font-black uppercase tracking-tighter text-amber-600 flex items-center gap-4"><Utensils size={18} /> {d}</div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="mt-6 flex justify-end">
                                    <button onClick={() => setMLPredictionResult(null)} className="px-6 py-3 bg-[var(--bg-accent)]/40 hover:bg-[var(--bg-accent)] rounded-xl text-[0.65rem] font-black uppercase tracking-widest transition-all border border-[var(--border-color)]">Reset Result</button>
                                </div>
                            </div>
                        ) : loading ? (
                            <div className="h-full min-h-[520px] flex flex-col items-center justify-center p-12 bg-[var(--bg-card)]/60 border-2 border-dashed border-[var(--accent)]/40 rounded-[3rem] text-center animate-pulse">
                                <RefreshCcw size={48} className="animate-spin text-[var(--accent)] mb-6" />
                                <h3 className="text-2xl font-black text-[var(--text-main)] mb-3 uppercase italic">Generating Assessment</h3>
                                <p className="text-[var(--text-muted)] text-xs uppercase tracking-widest font-bold">Running Symptom Classification Model...</p>
                            </div>
                        ) : (
                            <div className="h-full min-h-[520px] flex flex-col items-center justify-center p-12 bg-[var(--bg-card)]/40 border-2 border-dashed border-[var(--border-color)] rounded-[3rem] text-center group">
                                <div className="w-32 h-32 bg-[var(--bg-accent)]/30 rounded-full flex items-center justify-center mb-8 border border-[var(--border-color)] group-hover:scale-110 transition-transform duration-500">
                                    <Brain className="w-16 h-16 text-[var(--text-muted)]/40 group-hover:text-[var(--accent)] transition-colors" />
                                </div>
                                <h3 className="text-3xl font-black text-[var(--text-muted)]/60 mb-4 uppercase tracking-[-0.04em] italic">Assessment Awaited</h3>
                                <p className="text-[var(--text-muted)] max-w-sm leading-relaxed text-xs uppercase tracking-widest font-bold opacity-70">
                                    Select the symptoms you are experiencing and click "Analyze Symptoms" for top differential matches and precautions.
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {error && (
                    <div className="mt-10 p-6 bg-red-500/10 border border-red-500/20 rounded-3xl flex items-start gap-4 text-red-500">
                        <AlertCircle className="shrink-0 mt-0.5 w-6 h-6" />
                        <div>
                            <p className="font-black text-xs uppercase tracking-widest mb-1">Diagnosis Unavailable</p>
                            <p className="text-sm font-bold opacity-90">{error}</p>
                        </div>
                    </div>
                )}

                {/* Saved Assessment History */}
                <section className="mt-12 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 shadow-2xl">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-[var(--accent)]/15 rounded-xl text-[var(--accent)]">
                                <History size={20} />
                            </div>
                            <div>
                                <h2 className="text-xl font-black uppercase tracking-tight">Recent Assessments</h2>
                                <p className="text-xs text-[var(--text-muted)] font-medium">Saved symptom checks linked to your account</p>
                            </div>
                        </div>
                    </div>

                    {historyLoading ? (
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {[1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-[var(--bg-accent)]/25 animate-pulse" />)}
                        </div>
                    ) : history.length === 0 ? (
                        <p className="text-sm text-[var(--text-muted)] font-medium py-6 text-center">No saved assessments yet. Run a check above to save it here.</p>
                    ) : (
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {history.map((log) => (
                                <div key={log._id} className="p-5 rounded-2xl bg-[var(--bg-accent)]/20 border border-[var(--border-color)] flex flex-col justify-between gap-3">
                                    <div>
                                        <div className="flex items-start justify-between gap-2 mb-1">
                                            <h3 className="font-black text-sm uppercase">{log.prediction}</h3>
                                            <button
                                                onClick={() => handleDeleteHistory(log._id)}
                                                className="text-[var(--text-muted)] hover:text-red-500 p-1"
                                                title="Delete log"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                        <p className="text-[11px] font-bold text-[var(--text-muted)] mb-2">
                                            {new Date(log.createdAt).toLocaleString()} • {log.confidence}% score
                                        </p>
                                        <div className="flex flex-wrap gap-1">
                                            {(log.symptoms || []).slice(0, 4).map((s) => (
                                                <span key={s} className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px] font-semibold capitalize">
                                                    {formatSymptomLabel(s)}
                                                </span>
                                            ))}
                                            {(log.symptoms || []).length > 4 && (
                                                <span className="px-2 py-0.5 text-[10px] font-bold text-[var(--text-muted)]">+{log.symptoms.length - 4}</span>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleBookFromDiagnosis(log.prediction, log.symptoms || [])}
                                        className="w-full py-2 rounded-xl bg-[var(--accent)]/15 hover:bg-[var(--accent)] hover:text-[var(--accent-text)] text-[var(--accent)] text-[11px] font-black uppercase tracking-wider transition-all"
                                    >
                                        Book Doctor for This
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            <style>{`.scrollbar-hide::-webkit-scrollbar { display: none; } .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }`}</style>
        </div>
    );
};

export default AISymptomCheck;
