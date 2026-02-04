const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const getPrediction = async (symptoms) => {
    return new Promise((resolve, reject) => {
        const pythonProcess = spawn('python', [
            path.join(__dirname, 'predict_bridge.py'),
            symptoms.join(',')
        ]);

        let dataString = '';
        let errorString = '';

        // Handle process startup error
        pythonProcess.on('error', (err) => {
            console.error('Failed to start Python process:', err);
            reject(new Error(`AI Engine failed to start: ${err.message}`));
        });

        // Set a safety timeout - increased for production loads
        const timeout = setTimeout(() => {
            pythonProcess.kill();
            reject(new Error('AI Engine timed out after 20 seconds. This usually happens on first load or slow server CPU. Please try again in a few seconds.'));
        }, 20000);

        pythonProcess.stdout.on('data', (data) => {
            dataString += data.toString();
        });

        pythonProcess.stderr.on('data', (data) => {
            errorString += data.toString();
            console.error(`Python Error: ${data.toString()}`);
        });

        pythonProcess.on('close', (code) => {
            clearTimeout(timeout);
            try {
                if (!dataString) {
                    throw new Error(errorString || 'No output from AI engine');
                }
                const result = JSON.parse(dataString);
                if (result.success) {
                    // Enrich with local JSON data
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
                            description: "Condition detected, but no detailed clinical data is available in the local repository.",
                            precautions: ["Consult a medical professional"],
                            medications: [],
                            diets: [],
                            workouts: []
                        });
                    }
                } else {
                    reject(new Error(result.error));
                }
            } catch (err) {
                reject(new Error("AI Analysis Engine Failure: " + err.message));
            }
        });
    });
};

module.exports = { getPrediction };
