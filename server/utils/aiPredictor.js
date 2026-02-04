const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const getPrediction = async (symptoms) => {
    return new Promise((resolve, reject) => {
        const scriptPath = path.join(__dirname, 'predict_bridge.py');
        const symptomList = symptoms.join(',');

        // Try 'python3' as fallback if 'python' fails, common on Linux/Cloud hosts
        let pythonCmd = 'python';
        if (process.platform !== 'win32') {
            pythonCmd = 'python3';
        }

        console.log(`AI Engine: Spawning ${pythonCmd} for symptoms: ${symptomList}`);

        let pythonProcess;
        try {
            pythonProcess = spawn(pythonCmd, [scriptPath, symptomList]);
        } catch (e) {
            return reject(new Error(`Failed to spawn AI process: ${e.message}`));
        }

        let dataString = '';
        let errorString = '';

        // Handle process startup error
        pythonProcess.on('error', (err) => {
            console.error('AI Process Error:', err);
            // If 'python' failed on linux, try 'python3' or vice versa could be added here
            // but for now we rely on the initial check
            reject(new Error(`AI Engine failed to start (${pythonCmd}): ${err.message}`));
        });

        // Set a generous safety timeout for slow serverless/container cold starts
        const timeout = setTimeout(() => {
            if (pythonProcess) pythonProcess.kill();
            reject(new Error('AI Engine took too long (>60s). This usually happens when the server is waking up or under high load. Please retry in 10 seconds.'));
        }, 60000);

        pythonProcess.stdout.on('data', (data) => {
            dataString += data.toString();
        });

        pythonProcess.stderr.on('data', (data) => {
            errorString += data.toString();
            console.warn(`AI Engine Warning/Error: ${data.toString()}`);
        });

        pythonProcess.on('close', (code) => {
            clearTimeout(timeout);
            try {
                if (!dataString) {
                    const cleanError = errorString.split('\n').filter(l => !l.toLowerCase().includes('userwarning')).join(' ');
                    throw new Error(cleanError || `AI process exited with code ${code} and no output`);
                }

                // Extract JSON if there's any pre-output noise
                const jsonMatch = dataString.match(/\{.*\}/s);
                if (!jsonMatch) {
                    throw new Error("AI engine did not return valid JSON. Output: " + dataString.substring(0, 100));
                }

                const result = JSON.parse(jsonMatch[0]);
                if (result.success) {
                    const medicalDataPath = path.join(__dirname, '..', 'data', 'medical_info.json');
                    const medicalData = JSON.parse(fs.readFileSync(medicalDataPath, 'utf8'));

                    const diseaseKey = result.disease.trim();
                    const diseaseInfo = medicalData[diseaseKey];

                    if (diseaseInfo) {
                        resolve({
                            success: true,
                            prediction: result.disease,
                            description: diseaseInfo.description,
                            precautions: diseaseInfo.precautions,
                            medications: diseaseInfo.medications,
                            diets: diseaseInfo.diets,
                            workouts: diseaseInfo.workouts
                        });
                    } else {
                        console.warn(`Disease not found in database: ${diseaseKey}`);
                        resolve({
                            success: true,
                            prediction: result.disease,
                            description: "Condition detected, but detailed clinical data is missing from the current database version.",
                            precautions: ["Consult a medical professional for advice"],
                            medications: [],
                            diets: [],
                            workouts: []
                        });
                    }
                } else {
                    reject(new Error(result.error || 'AI Prediction failed internally'));
                }
            } catch (err) {
                console.error('AI Enrichment Error:', err.message);
                reject(new Error("Diagnostic System Desync: " + err.message));
            }
        });
    });
};

module.exports = { getPrediction };
