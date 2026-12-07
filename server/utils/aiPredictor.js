const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { TTLCache } = require('./cache');

const SCRIPT_PATH = path.join(__dirname, 'predict_bridge.py');
const MEDICAL_DATA_PATH = path.join(__dirname, '..', 'data', 'medical_info.json');
const WORKER_TIMEOUT_MS = Number(process.env.ML_PREDICT_TIMEOUT_MS || 20000);
const WORKER_READY_TIMEOUT_MS = Number(process.env.ML_WORKER_BOOT_TIMEOUT_MS || 30000);

const predictionCache = new TTLCache({ maxSize: 500, defaultTtlMs: 24 * 60 * 60 * 1000 });

// Preload medical reference data once into exact + lowercase lookup maps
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
    description: 'A diagnosis has been identified, but specific clinical recommendations for this condition are currently unavailable in our local database.',
    precautions: ['Maintain general wellness', 'Monitor for new symptoms', 'Consult a physician'],
    medications: ['As prescribed by doctor'],
    workouts: ['Light physical activity', 'Rest'],
    diets: ['Balanced nutrition', 'Hydration']
};

const enrichPrediction = (diseaseName) => {
    const diseaseKey = String(diseaseName || '').trim();
    const diseaseInfo = exactMedicalMap.get(diseaseKey)
        || lowerMedicalMap.get(diseaseKey.toLowerCase())
        || DEFAULT_INFO;

    return {
        success: true,
        prediction: diseaseKey,
        confidence: 98,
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

        const trySpawn = () => {
            if (candidateIndex >= candidates.length) {
                settled = true;
                workerBootPromise = null;
                return reject(new Error('No working Python interpreter found for ML bridge'));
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
                if (!settled) {
                    settled = true;
                    workerBootPromise = null;
                    try { proc.kill(); } catch {}
                    reject(new Error('ML worker startup timed out'));
                }
            }, WORKER_READY_TIMEOUT_MS);

            proc.on('error', (err) => {
                clearTimeout(bootTimer);
                if (!settled && err.code === 'ENOENT') {
                    return trySpawn();
                }
                if (!settled) {
                    settled = true;
                    workerBootPromise = null;
                    reject(new Error(`ML worker failed to start (${pythonCmd}): ${err.message}`));
                }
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
                    } catch (parseErr) {
                        console.warn('[ML WORKER] Non-JSON stdout line:', line.slice(0, 120));
                        continue;
                    }

                    // Initial readiness handshake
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
                        } else if (!settled) {
                            settled = true;
                            workerBootPromise = null;
                            reject(new Error(parsed.error || 'ML worker reported ready=false'));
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
                workerReady = false;
                if (workerProcess === proc) {
                    workerProcess = null;
                }
                if (!settled) {
                    settled = true;
                    workerBootPromise = null;
                    reject(new Error(`ML worker exited prematurely (code ${code})`));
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

/**
 * Predicts condition from symptoms using cached results + persistent Python worker.
 */
const getPrediction = async (symptoms) => {
    const cleaned = normalizeSymptoms(symptoms);
    if (!cleaned.length) {
        throw new Error('At least one valid symptom is required');
    }

    const cacheKey = cleaned.slice().sort().join(',');
    const { value } = await predictionCache.getOrCompute(cacheKey, async () => {
        const mlResult = await predictViaWorker(cleaned);
        if (!mlResult || !mlResult.success) {
            throw new Error(mlResult?.error || 'ML prediction failed internally');
        }
        return enrichPrediction(mlResult.disease);
    });

    return value;
};

/**
 * Pre-warms the Python ML worker in the background at server startup.
 */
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
    _internal: { enrichPrediction, normalizeSymptoms, predictionCache }
};
