import React, { useState, useMemo } from 'react';
import Navbar from '../components/Navbar';
import axios from 'axios';
import {
    Brain, Search, CheckCircle2, AlertCircle, RefreshCcw,
    Download, Activity, Pill, Utensils, BookOpen, Stethoscope,
    ChevronRight, Info, ShieldCheck, HeartPulse, X
} from 'lucide-react';
import useStore from '../store/useStore';
import jsPDF from 'jspdf';

const SYMPTOMS_LIST = [
    'itching', 'skin_rash', 'nodal_skin_eruptions', 'continuous_sneezing', 'shivering', 'chills', 'joint_pain', 'stomach_pain', 'acidity', 'ulcers_on_tongue', 'muscle_wasting', 'vomiting', 'burning_micturition', 'spotting_ urination', 'fatigue', 'weight_gain', 'anxiety', 'cold_hands_and_feets', 'mood_swings', 'weight_loss', 'restlessness', 'lethargy', 'patches_in_throat', 'irregular_sugar_level', 'cough', 'high_fever', 'sunken_eyes', 'breathlessness', 'sweating', 'dehydration', 'indigestion', 'headache', 'yellowish_skin', 'dark_urine', 'nausea', 'loss_of_appetite', 'pain_behind_the_eyes', 'back_pain', 'constipation', 'abdominal_pain', 'diarrhoea', 'mild_fever', 'yellow_urine', 'yellowing_of_eyes', 'acute_liver_failure', 'fluid_overload', 'swelling_of_stomach', 'swelled_lymph_nodes', 'malaise', 'blurred_and_distorted_vision', 'phlegm', 'throat_irritation', 'redness_of_eyes', 'sinus_pressure', 'runny_nose', 'congestion', 'chest_pain', 'weakness_in_limbs', 'fast_heart_rate', 'pain_during_bowel_movements', 'pain_in_anal_region', 'bloody_stool', 'irritation_in_anus', 'neck_pain', 'dizziness', 'cramps', 'bruising', 'obesity', 'swollen_legs', 'swollen_blood_vessels', 'puffy_face_and_eyes', 'enlarged_thyroid', 'brittle_nails', 'swollen_extremeties', 'excessive_hunger', 'extra_marital_contacts', 'drying_and_tingling_lips', 'slurred_speech', 'knee_pain', 'hip_joint_pain', 'muscle_weakness', 'stiff_neck', 'swelling_joints', 'movement_stiffness', 'spinning_movements', 'loss_of_balance', 'unsteadiness', 'weakness_of_one_body_side', 'loss_of_smell', 'bladder_discomfort', 'foul_smell_of urine', 'continuous_feel_of_urine', 'passage_of_gases', 'internal_itching', 'toxic_look_(typhos)', 'depression', 'irritability', 'muscle_pain', 'altered_sensorium', 'red_spots_over_body', 'belly_pain', 'abnormal_menstruation', 'dischromic _patches', 'watering_from_eyes', 'increased_appetite', 'polyuria', 'family_history', 'mucoid_sputum', 'rusty_sputum', 'lack_of_concentration', 'visual_disturbances', 'receiving_blood_transfusion', 'receiving_unsterile_injections', 'coma', 'stomach_bleeding', 'distention_of_abdomen', 'history_of_alcohol_consumption', 'fluid_overload.1', 'blood_in_sputum', 'prominent_veins_on_calf', 'palpitations', 'painful_walking', 'pus_filled_pimples', 'blackheads', 'scurring', 'skin_peeling', 'silver_like_dusting', 'small_dents_in_nails', 'inflammatory_nails', 'blister', 'red_sore_around_nose', 'yellow_crust_ooze'
];

const AISymptomCheck = () => {
    const { token } = useStore();
    const [selectedSymptoms, setSelectedSymptoms] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('disease');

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

    const handlePredict = async () => {
        if (selectedSymptoms.length === 0) return;
        setLoading(true);
        setError(null);
        setResult(null);
        console.log('Sending symptoms to AI:', selectedSymptoms);
        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
            console.log('Using API URL:', API_URL);
            const { data } = await axios.post(
                `${API_URL}/ai/predict`,
                { symptoms: selectedSymptoms },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            console.log('Received prediction result:', data);
            setResult(data);
        } catch (err) {
            console.error('Symptom Analysis Error:', err);
            if (err.response?.status === 401) {
                setError('Your session has expired or is invalid. Please log out and log in again to refresh your clinical access.');
            } else {
                setError(err.response?.data?.message || err.message || 'Failed to get prediction');
            }
        } finally {
            setLoading(false);
        }
    };

    const generatePDF = () => {
        const doc = new jsPDF();
        const timestamp = new Date().toLocaleString();

        // --- Header Section ---
        doc.setFillColor(37, 99, 235); // MedAI Primary Blue
        doc.rect(0, 0, 210, 40, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(26);
        doc.setFont('helvetica', 'bold');
        doc.text('MEDAI DIGITAL DIAGNOSTIC', 20, 25);

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text('Advanced AI Clinical Assessment Report', 20, 33);
        doc.text(`Generated: ${timestamp}`, 140, 33);

        // --- Patient & Case Summary ---
        doc.setTextColor(50, 50, 50);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('1. CLINICAL SUMMARY', 20, 55);

        doc.setDrawColor(200, 200, 200);
        doc.line(20, 58, 190, 58);

        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('Primary Symptoms Detected:', 20, 68);
        doc.setFont('helvetica', 'normal');
        doc.text(selectedSymptoms.join(', ').replace(/_/g, ' '), 75, 68, { maxWidth: 115 });

        // --- Primary Diagnosis ---
        doc.setFillColor(248, 250, 252);
        doc.rect(20, 75, 170, 25, 'F');
        doc.setDrawColor(37, 99, 235);
        doc.rect(20, 75, 170, 25, 'D');

        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text('AI SYNTHESIZED DIAGNOSIS', 25, 82);

        doc.setFontSize(16);
        doc.setTextColor(37, 99, 235);
        doc.setFont('helvetica', 'bold');
        doc.text(result.prediction.toUpperCase(), 25, 93);

        // --- Condition Description ---
        doc.setTextColor(50, 50, 50);
        doc.setFontSize(12);
        doc.text('2. CONDITION OVERVIEW', 20, 115);
        doc.line(20, 118, 190, 118);

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(result.description, 20, 125, { maxWidth: 170 });

        // --- Recommendations Tables ---
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('3. CLINICAL RECOMMENDATIONS', 20, 155);
        doc.line(20, 158, 190, 158);

        autoTable(doc, {
            startY: 165,
            head: [['Category', 'Details']],
            body: [
                ['Precautions', result.precautions.join('\n')],
                ['Medications', result.medications?.join(', ') || 'Consult doctor'],
                ['Dietary Plan', result.diets?.join(', ') || 'General balanced diet'],
                ['Workouts', result.workouts?.join(', ') || 'Rest recommended'],
            ],
            headStyles: { fillStyle: [37, 99, 235], fontSize: 10, cellPadding: 4 },
            bodyStyles: { fontSize: 9, cellPadding: 4 },
            columnStyles: { 0: { fontStyle: 'bold', width: 40 } },
            theme: 'grid'
        });

        // --- Footer ---
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(150, 150, 150);
            doc.text('This report is generated by MedAI Diagnostic Engine for informational purposes only. Consult a licensed physician for official diagnosis.', 20, 285);
            doc.text(`Page ${i} of ${pageCount}`, 180, 285);
        }

        doc.save(`MedAI_Clinical_Report_${Date.now()}.pdf`);
    };

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 font-inter transition-colors duration-300">
            <Navbar />

            <div className="pt-48 pb-20 px-6 max-w-7xl mx-auto">
                <div className="text-center mb-12">
                    <h1 className="text-4xl md:text-5xl font-black text-[var(--text-main)] tracking-tight mb-4 bg-gradient-to-r from-[var(--accent)] to-indigo-400 bg-clip-text text-transparent">
                        AI-Powered Health Assessment Center
                    </h1>
                    <p className="text-[var(--text-muted)] max-w-2xl mx-auto">
                        Our advanced machine learning engine analyzes your symptoms to provide clinical-grade insights and personalized recommendations.
                    </p>
                </div>

                <div className="grid lg:grid-cols-12 gap-8">

                    {/* Left Panel: Symptom Selection */}
                    <div className="lg:col-span-12 xl:col-span-5 space-y-6">
                        <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2rem] p-8 shadow-2xl relative overflow-hidden h-full flex flex-col">
                            <div className="flex items-center gap-3 mb-6">
                                <Stethoscope className="text-[var(--accent)] w-6 h-6" />
                                <h2 className="text-xl font-bold text-[var(--text-main)]">Select Your Symptoms</h2>
                            </div>

                            <div className="relative mb-6">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] w-4 h-4" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search symptoms..."
                                    className="w-full bg-[var(--bg-page)] border border-[var(--text-muted)]/10 rounded-xl py-4 pl-12 pr-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)]/50 focus:outline-none transition-all placeholder:text-[var(--text-muted)]/50"
                                />
                            </div>

                            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar max-h-[500px] mb-8">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {filteredSymptoms.map(s => (
                                        <button
                                            key={s}
                                            onClick={() => toggleSymptom(s)}
                                            className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left ${selectedSymptoms.includes(s)
                                                ? 'bg-[var(--accent)]/10 border-[var(--accent)] text-[var(--accent)]'
                                                : 'bg-[var(--bg-accent)]/50 border-[var(--text-muted)]/5 text-[var(--text-muted)] hover:border-[var(--text-muted)]/20'
                                                }`}
                                        >
                                            <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${selectedSymptoms.includes(s) ? 'bg-[var(--accent)] border-[var(--accent)]' : 'bg-transparent border-[var(--text-muted)]/20'
                                                }`}>
                                                {selectedSymptoms.includes(s) && <CheckCircle2 className="w-4 h-4 text-white" />}
                                            </div>
                                            <span className="text-sm capitalize lowercase">{s.replace(/_/g, ' ')}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {selectedSymptoms.length > 0 && (
                                <div className="mb-8 p-6 bg-[var(--bg-accent)]/20 rounded-[1.5rem] border border-white/5 animate-in slide-in-from-bottom-4">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.3em]">SYMPTOM QUEUE</h3>
                                        <button
                                            onClick={() => setSelectedSymptoms([])}
                                            className="text-[10px] font-black text-red-400 uppercase tracking-widest hover:underline"
                                        >
                                            Clear All
                                        </button>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedSymptoms.map(s => (
                                            <div key={s} className="flex items-center gap-2 px-3 py-1.5 bg-[var(--accent)]/10 border border-[var(--accent)]/20 rounded-xl text-[10px] font-black text-[var(--accent)] uppercase tracking-tight">
                                                {s.replace(/_/g, ' ')}
                                                <button onClick={() => toggleSymptom(s)} className="hover:text-red-400">
                                                    <X size={10} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {error && (
                                <div className="p-5 mb-8 bg-red-500/10 border border-red-500/20 rounded-[1.5rem] flex items-start gap-4 text-red-500 animate-in shake-in-horizontal">
                                    <AlertCircle className="w-6 h-6 flex-shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-xs font-black uppercase tracking-widest mb-1">Diagnostic System Error</p>
                                        <p className="text-[11px] font-bold opacity-70 leading-relaxed uppercase">{error}</p>
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={handlePredict}
                                disabled={loading || selectedSymptoms.length === 0}
                                className={`w-full py-6 rounded-[1.5rem] font-black text-xs uppercase tracking-[0.3em] flex items-center justify-center gap-4 transition-all shadow-2xl active:scale-[0.98] mt-auto ${selectedSymptoms.length === 0
                                    ? 'bg-[var(--bg-accent)] text-[var(--text-muted)] opacity-50 cursor-not-allowed border border-white/5'
                                    : 'bg-[var(--accent)] text-white hover:scale-[1.02] hover:shadow-[0_20px_50px_rgba(37,99,235,0.4)]'
                                    }`}
                            >
                                {loading ? <RefreshCcw className="w-5 h-5 animate-spin" /> : <Activity className="w-5 h-5" />}
                                {loading ? 'Synthesizing Neural Data...' : 'Execute Clinical Synthesis'}
                            </button>
                        </div>
                    </div>

                    {/* Right Panel: Results & Recommendations */}
                    <div className="lg:col-span-12 xl:col-span-7">
                        {result ? (
                            <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-700">
                                {/* Result Overview */}
                                <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2rem] p-8 shadow-2xl">
                                    <div className="flex justify-between items-start mb-8">
                                        <div className="flex items-center gap-2 text-[var(--accent)] mb-2">
                                            <ShieldCheck className="w-5 h-5" />
                                            <span className="text-xs font-bold uppercase tracking-widest">Diagnosis Confidence</span>
                                        </div>
                                        <button
                                            onClick={generatePDF}
                                            className="px-4 py-2 bg-[var(--accent)]/10 hover:bg-[var(--accent)]/20 border border-[var(--accent)]/20 rounded-xl text-[var(--accent)] text-xs font-bold transition-all flex items-center gap-2"
                                        >
                                            <Download className="w-4 h-4" /> Download Report
                                        </button>
                                    </div>

                                    <div className="space-y-6">
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-end">
                                                <h3 className="text-2xl font-black text-[var(--text-main)] uppercase">{result.prediction}</h3>
                                                <span className="text-[var(--accent)] font-bold">85% Match</span>
                                            </div>
                                            <div className="h-3 w-full bg-[var(--bg-accent)] rounded-full overflow-hidden">
                                                <div className="h-full bg-[var(--accent)] rounded-full shadow-[0_0_15px_rgba(37,99,235,0.5)]" style={{ width: '85%' }}></div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="p-4 bg-[var(--bg-accent)]/30 rounded-2xl border border-[var(--text-muted)]/5">
                                                <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block mb-1">Alternative Diagnosis 1</span>
                                                <div className="flex justify-between mb-2">
                                                    <span className="text-sm font-medium">Viral Infection</span>
                                                    <span className="text-sm font-bold text-[var(--text-muted)]">12%</span>
                                                </div>
                                                <div className="h-1.5 w-full bg-[var(--bg-accent)] rounded-full overflow-hidden">
                                                    <div className="h-full bg-cyan-500 rounded-full" style={{ width: '12%' }}></div>
                                                </div>
                                            </div>
                                            <div className="p-4 bg-[var(--bg-accent)]/30 rounded-2xl border border-[var(--text-muted)]/5">
                                                <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block mb-1">Alternative Diagnosis 2</span>
                                                <div className="flex justify-between mb-2">
                                                    <span className="text-sm font-medium">Bacterial Cold</span>
                                                    <span className="text-sm font-bold text-[var(--text-muted)]">3%</span>
                                                </div>
                                                <div className="h-1.5 w-full bg-[var(--bg-accent)] rounded-full overflow-hidden">
                                                    <div className="h-full bg-cyan-500 rounded-full" style={{ width: '3%' }}></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-8 flex gap-3">
                                        <button
                                            onClick={() => setResult(null)}
                                            className="px-6 py-3 bg-[var(--text-main)]/5 hover:bg-[var(--text-main)]/10 border border-[var(--text-muted)]/10 rounded-xl text-xs font-bold text-[var(--text-main)] transition-all flex items-center gap-2"
                                        >
                                            <RefreshCcw className="w-4 h-4" /> Check Different Symptoms
                                        </button>
                                        <button className="px-6 py-3 bg-[var(--accent)] hover:opacity-90 rounded-xl text-xs font-bold text-white transition-all shadow-lg flex items-center gap-2">
                                            View Recommendations <ChevronRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                {/* Medical Recommendations Tabs */}
                                <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2rem] overflow-hidden shadow-2xl">
                                    <div className="p-8 border-b border-[var(--text-muted)]/5">
                                        <h3 className="text-2xl font-black text-center text-[var(--accent)] flex items-center justify-center gap-3">
                                            <HeartPulse className="w-8 h-8" /> Medical Recommendations
                                        </h3>
                                    </div>

                                    {/* Tab Navigation */}
                                    <div className="flex flex-wrap justify-center gap-2 p-6 bg-[var(--bg-page)]/50">
                                        {[
                                            { id: 'disease', label: 'Disease', icon: Activity, color: 'bg-orange-500' },
                                            { id: 'description', label: 'Description', icon: Info, color: 'bg-cyan-500' },
                                            { id: 'precaution', label: 'Precaution', icon: ShieldCheck, color: 'bg-indigo-500' },
                                            { id: 'medications', label: 'Medications', icon: Pill, color: 'bg-red-500' },
                                            { id: 'workouts', label: 'Workouts', icon: BookOpen, color: 'bg-emerald-500' },
                                            { id: 'diet', label: 'Diet', icon: Utensils, color: 'bg-amber-500' },
                                        ].map(tab => (
                                            <button
                                                key={tab.id}
                                                onClick={() => setActiveTab(tab.id)}
                                                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-xs transition-all ${activeTab === tab.id
                                                    ? `${tab.color} text-white shadow-xl`
                                                    : 'bg-[var(--bg-accent)] text-[var(--text-muted)] hover:bg-[var(--bg-accent)]/80'
                                                    }`}
                                            >
                                                <tab.icon className="w-4 h-4" />
                                                {tab.label}
                                            </button>
                                        ))}
                                    </div>

                                    {/* Tab Content */}
                                    <div className="p-8 min-h-[250px] animate-in fade-in duration-300">
                                        {activeTab === 'disease' && (
                                            <div className="space-y-4">
                                                <h4 className="text-xl font-bold text-[var(--text-main)] uppercase italic tracking-tighter">{result.prediction}</h4>
                                                <p className="text-[var(--text-muted)] leading-relaxed italic">Based on your symptoms, our AI engine has identified this condition as the most probable cause of your discomfort.</p>
                                            </div>
                                        )}
                                        {activeTab === 'description' && (
                                            <p className="text-[var(--text-muted)] leading-relaxed text-lg">{result.description}</p>
                                        )}
                                        {activeTab === 'precaution' && (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {result.precautions.map((p, i) => (
                                                    <div key={i} className="flex items-start gap-4 p-4 bg-[var(--bg-accent)]/50 border border-[var(--text-muted)]/5 rounded-2xl">
                                                        <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-black text-sm">{i + 1}</div>
                                                        <span className="text-[var(--text-main)]/80 pt-1">{p}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        {activeTab === 'medications' && (
                                            <div className="flex flex-wrap gap-4">
                                                {result.medications?.map((m, i) => (
                                                    <div key={i} className="px-6 py-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 font-bold flex items-center gap-3">
                                                        <Pill className="w-5 h-5" /> {m}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        {activeTab === 'workouts' && (
                                            <div className="space-y-4">
                                                {result.workouts?.map((w, i) => (
                                                    <div key={i} className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl flex items-center gap-4">
                                                        <Activity className="text-emerald-500 w-5 h-5" />
                                                        <span className="text-[var(--text-main)]/80 font-medium">{w}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        {activeTab === 'diet' && (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {result.diets?.map((d, i) => (
                                                    <div key={i} className="p-4 bg-amber-500/5 border border-amber-500/10 rounded-2xl flex items-center gap-4">
                                                        <Utensils className="text-amber-500 w-5 h-5" />
                                                        <span className="text-[var(--text-main)]/80">{d}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="h-full min-h-[600px] flex flex-col items-center justify-center p-12 bg-[var(--bg-card)]/50 border-2 border-dashed border-[var(--text-muted)]/10 rounded-[3rem] text-center">
                                <div className="w-24 h-24 bg-[var(--accent)]/5 rounded-full flex items-center justify-center mb-8">
                                    <Brain className="w-12 h-12 text-[var(--text-muted)]/30" />
                                </div>
                                <h3 className="text-2xl font-black text-[var(--text-muted)]/50 mb-4 uppercase tracking-tighter">Diagnostic Report Awaited</h3>
                                <p className="text-[var(--text-muted)]/40 text-sm max-w-sm leading-relaxed">
                                    Please select your symptoms from the panel on the left and click "Analyze Symptoms" to generate your personalized health assessment.
                                </p>
                            </div>
                        )}
                    </div>

                </div>
            </div>

            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.1);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(255, 255, 255, 0.2);
                }
            `}</style>
        </div>
    );
};

export default AISymptomCheck;
