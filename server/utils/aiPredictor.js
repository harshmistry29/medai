const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { TTLCache } = require('./cache');

const SCRIPT_PATH = path.join(__dirname, 'predict_bridge.py');
const MEDICAL_DATA_PATH = path.join(__dirname, '..', 'data', 'medical_info.json');
const WORKER_TIMEOUT_MS = Number(process.env.ML_PREDICT_TIMEOUT_MS || 20000);
const WORKER_READY_TIMEOUT_MS = Number(process.env.ML_WORKER_BOOT_TIMEOUT_MS || 30000);

const predictionCache = new TTLCache({ maxSize: 500, defaultTtlMs: 24 * 60 * 60 * 1000 });

let exactMedicalMap = new Map();
let lowerMedicalMap = new Map();

const loadMedicalData = () => {
    try {
        const raw = JSON.parse(fs.readFileSync(MEDICAL_DATA_PATH, 'utf8'));
        const exact = new Map();
        const lower = new Map();
        for (const [key, value] of Object.entries(raw)) {
            exact.set(key, value);
            lower.set(key.toLowerCase(), value);
        }
        exactMedicalMap = exact;
        lowerMedicalMap = lower;
    } catch (error) {
        console.error('[ML BRIDGE] Failed to load medical_info.json:', error.message);
    }
};

loadMedicalData();

const DEFAULT_INFO = {
    description: 'A condition match has been identified, but detailed clinical guidance for this condition is not available in our local reference database.',
    precautions: ['Monitor your symptoms closely', 'Stay hydrated and rest', 'Consult a qualified physician'],
    medications: ['Consult a doctor before starting any medication'],
    workouts: ['Light activity only if comfortable', 'Rest'],
    diets: ['Balanced nutrition', 'Adequate hydration']
};

const EMERGENCY_SINGLE_SYMPTOMS = new Set([
    'coma',
    'stomach_bleeding',
    'acute_liver_failure',
    'blood_in_sputum'
]);

const EMERGENCY_COMBOS = [
    {
        required: ['chest_pain', 'breathlessness'],
        message: 'Chest pain with breathlessness can be a medical emergency (such as a heart attack or pulmonary issue). Please call emergency services (108 / 112 / 911) or visit the nearest ER immediately.'
    },
    {
        required: ['chest_pain', 'sweating'],
        message: 'Chest pain with sweating can indicate a cardiac emergency. Seek urgent emergency medical evaluation immediately.'
    },
    {
        required: ['slurred_speech', 'weakness_of_one_body_side'],
        message: 'Slurred speech with one-sided weakness are warning signs of a stroke. Call emergency services immediately—time is critical.'
    },
    {
        required: ['altered_sensorium', 'high_fever'],
        message: 'Confusion or altered consciousness with high fever requires immediate emergency medical attention.'
    }
];

const normalizeKey = (s) => String(s || '').trim().toLowerCase().replace(/[\s_]+/g, '_');

const detectEmergencySymptoms = (symptoms = []) => {
    const normalized = new Set(symptoms.map(normalizeKey).filter(Boolean));

    for (const combo of EMERGENCY_COMBOS) {
        if (combo.required.every((key) => normalized.has(key))) {
            return { isEmergency: true, message: combo.message };
        }
    }

    for (const critical of EMERGENCY_SINGLE_SYMPTOMS) {
        if (normalized.has(critical)) {
            const label = critical.replace(/_/g, ' ');
            return {
                isEmergency: true,
                message: `Reporting "${label}" can signal a serious medical emergency. Please seek immediate emergency care or call your local emergency number (108 / 112 / 911).`
            };
        }
    }

    return { isEmergency: false, message: '' };
};

const detectEmergencyText = (text = '') => {
    const lower = String(text || '').toLowerCase();
    const patterns = [
        { re: /\b(chest pain|crushing chest).{0,40}(breath|shortness|sweat|arm|jaw)\b/, message: 'Chest pain accompanied by breathlessness, sweating, or radiating pain may be a medical emergency. Please call emergency services (108 / 112 / 911) immediately.' },
        { re: /\b(can'?t breathe|difficulty breathing|severe shortness of breath)\b/, message: 'Severe breathing difficulty is a medical emergency. Please call emergency services (108 / 112 / 911) right away.' },
        { re: /\b(stroke|slurred speech|face droop|one side weakness)\b/, message: 'Possible stroke warning signs require immediate emergency care. Call emergency services (108 / 112 / 911) right now.' },
        { re: /\b(unconscious|not waking up|seizure|coughing up blood|vomiting blood)\b/, message: 'These symptoms require immediate emergency medical attention. Please contact emergency services (108 / 112 / 911) now.' },
        { re: /\b(suicid|self[- ]?harm|kill myself|end my life)\b/, message: 'If you are in crisis or thinking about self-harm, please reach out for immediate help: India Tele-MANAS 14416 / Kiran 1800-599-0019, US/Canada 988, or your local emergency number.' }
    ];

    for (const rule of patterns) {
        if (rule.re.test(lower)) {
            return { isEmergency: true, message: rule.message };
        }
    }
    return { isEmergency: false, message: '' };
};

const getMedicalInfo = (diseaseName) => {
    const diseaseKey = String(diseaseName || '').trim();
    return exactMedicalMap.get(diseaseKey)
        || lowerMedicalMap.get(diseaseKey.toLowerCase())
        || DEFAULT_INFO;
};

const enrichPrediction = (mlResult) => {
    const diseaseName = typeof mlResult === 'string' ? mlResult : mlResult?.disease;
    const diseaseKey = String(diseaseName || '').trim();
    const diseaseInfo = getMedicalInfo(diseaseKey);

    const rawTop = Array.isArray(mlResult?.top_predictions) && mlResult.top_predictions.length > 0
        ? mlResult.top_predictions
        : [{ disease: diseaseKey, confidence: Number(mlResult?.confidence) || 0 }];

    const topPredictions = rawTop.map((item) => {
        const name = String(item.disease || '').trim();
        const info = getMedicalInfo(name);
        return {
            disease: name,
            confidence: Number(item.confidence) || 0,
            description: info.description
        };
    });

    const primaryConfidence = typeof mlResult === 'object' && Number.isFinite(Number(mlResult?.confidence))
        ? Number(mlResult.confidence)
        : (topPredictions[0]?.confidence || 0);

    const matchedSymptoms = Array.isArray(mlResult?.matched_symptoms) ? mlResult.matched_symptoms : [];
    const unmatchedSymptoms = Array.isArray(mlResult?.unmatched_symptoms) ? mlResult.unmatched_symptoms : [];
    const emergency = detectEmergencySymptoms(matchedSymptoms);

    return {
        success: true,
        prediction: diseaseKey,
        confidence: primaryConfidence,
        confidenceType: 'relative-model-score',
        topPredictions,
        matchedSymptoms,
        unmatchedSymptoms,
        emergencyFlag: emergency.isEmergency,
        emergencyMessage: emergency.message,
        description: diseaseInfo.description,
        precautions: diseaseInfo.precautions || [],
        medications: diseaseInfo.medications || [],
        workouts: diseaseInfo.workouts || [],
        diets: diseaseInfo.diets || []
    };
};

const getPythonCandidates = () => {
    if (process.env.PYTHON_PATH) return [process.env.PYTHON_PATH];
    return process.platform === 'win32' ? ['python', 'py'] : ['python3', 'python'];
};

// Persistent Python worker state
let workerProcess = null;
let workerReady = false;
let workerBootPromise = null;
let stdoutBuffer = '';
let requestSeq = 0;
let shuttingDown = false;
const pendingRequests = new Map();

const rejectAllPending = (reason) => {
    for (const [id, entry] of pendingRequests.entries()) {
        clearTimeout(entry.timer);
        entry.reject(new Error(reason));
        pendingRequests.delete(id);
    }
};

const startWorker = () => {
    if (workerReady && workerProcess && !workerProcess.killed) {
        return Promise.resolve(workerProcess);
    }
    if (workerBootPromise) {
        return workerBootPromise;
    }

    workerBootPromise = new Promise((resolve, reject) => {
        const candidates = getPythonCandidates();
        let candidateIndex = 0;
        let settled = false;

        const failBoot = (err) => {
            if (!settled) {
                settled = true;
                workerBootPromise = null;
                reject(err);
            }
        };

        const trySpawn = () => {
            if (settled) return;
            if (candidateIndex >= candidates.length) {
                return failBoot(new Error('No working Python interpreter found for ML bridge'));
            }

            const pythonCmd = candidates[candidateIndex++];
            let proc;
            try {
                proc = spawn(pythonCmd, [SCRIPT_PATH, '--serve'], {
                    stdio: ['pipe', 'pipe', 'pipe']
                });
            } catch {
                return trySpawn();
            }

            workerProcess = proc;
            workerReady = false;
            stdoutBuffer = '';

            const bootTimer = setTimeout(() => {
                try { proc.kill(); } catch {}
                failBoot(new Error('ML worker startup timed out'));
            }, WORKER_READY_TIMEOUT_MS);

            proc.on('error', (err) => {
                clearTimeout(bootTimer);
                if (!settled && err.code === 'ENOENT') {
                    return trySpawn();
                }
                failBoot(new Error(`ML worker failed to start (${pythonCmd}): ${err.message}`));
            });

            proc.stderr.on('data', (chunk) => {
                const msg = chunk.toString().trim();
                if (msg && !msg.toLowerCase().includes('userwarning')) {
                    console.warn(`[ML WORKER STDERR]: ${msg}`);
                }
            });

            proc.stdout.on('data', (chunk) => {
                stdoutBuffer += chunk.toString();
                let newlineIdx;
                while ((newlineIdx = stdoutBuffer.indexOf('\n')) !== -1) {
                    const line = stdoutBuffer.slice(0, newlineIdx).trim();
                    stdoutBuffer = stdoutBuffer.slice(newlineIdx + 1);
                    if (!line) continue;

                    let parsed;
                    try {
                        parsed = JSON.parse(line);
                    } catch {
                        console.warn('[ML WORKER] Non-JSON stdout line:', line.slice(0, 120));
                        continue;
                    }

                    if (!workerReady && Object.prototype.hasOwnProperty.call(parsed, 'ready')) {
                        clearTimeout(bootTimer);
                        if (parsed.ready) {
                            workerReady = true;
                            if (!settled) {
                                settled = true;
                                workerBootPromise = null;
                                console.log(`[ML WORKER] Persistent Python SVC worker ready (${pythonCmd})`);
                                resolve(proc);
                            }
                        } else {
                            failBoot(new Error(parsed.error || 'ML worker reported ready=false'));
                        }
                        continue;
                    }

                    const pending = pendingRequests.get(parsed.id);
                    if (pending) {
                        clearTimeout(pending.timer);
                        pendingRequests.delete(parsed.id);
                        pending.resolve(parsed);
                    }
                }
            });

            proc.on('close', (code) => {
                clearTimeout(bootTimer);
                const wasReady = workerReady;
                if (workerProcess === proc) {
                    workerReady = false;
                    workerProcess = null;
                }
                if (!settled) {
                    failBoot(new Error(`ML worker exited prematurely (code ${code})`));
                } else if (wasReady && !shuttingDown) {
                    console.warn(`[ML WORKER] Exited with code ${code}; pending requests cleared.`);
                }
                rejectAllPending(`ML worker exited (code ${code})`);
            });
        };

        trySpawn();
    });

    return workerBootPromise;
};

const predictViaWorker = async (symptoms) => {
    const proc = await startWorker();
    const id = ++requestSeq;

    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            pendingRequests.delete(id);
            reject(new Error('ML prediction timed out'));
        }, WORKER_TIMEOUT_MS);

        pendingRequests.set(id, { resolve, reject, timer });

        try {
            proc.stdin.write(`${JSON.stringify({ id, symptoms })}\n`);
        } catch (err) {
            clearTimeout(timer);
            pendingRequests.delete(id);
            reject(err);
        }
    });
};

const normalizeSymptoms = (symptoms) => {
    return Array.from(
        new Set(
            (symptoms || [])
                .map((s) => String(s || '').trim())
                .filter(Boolean)
        )
    );
};

const getPrediction = async (symptoms) => {
    const cleaned = normalizeSymptoms(symptoms);
    if (!cleaned.length) {
        throw new Error('At least one valid symptom is required');
    }

    const cacheKey = cleaned.map(normalizeKey).sort().join(',');
    const { value } = await predictionCache.getOrCompute(cacheKey, async () => {
        const mlResult = await predictViaWorker(cleaned);
        if (!mlResult || !mlResult.success) {
            const err = new Error(mlResult?.error || 'ML prediction failed internally');
            err.status = mlResult?.unmatched_symptoms?.length ? 400 : 500;
            throw err;
        }
        return enrichPrediction(mlResult);
    });

    return value;
};

const warmUpPredictor = () => {
    startWorker().catch((err) => {
        console.warn('[ML WORKER] Background warm-up skipped:', err.message);
    });
};

const shutdownPredictor = () => {
    shuttingDown = true;
    rejectAllPending('Server shutting down');
    if (workerProcess && !workerProcess.killed) {
        try {
            workerProcess.kill();
        } catch {}
    }
    workerProcess = null;
    workerReady = false;
};

module.exports = {
    getPrediction,
    warmUpPredictor,
    shutdownPredictor,
    detectEmergencySymptoms,
    detectEmergencyText,
    _internal: { enrichPrediction, normalizeSymptoms, predictionCache }
};
