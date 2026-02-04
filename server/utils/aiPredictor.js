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

        pythonProcess.stdout.on('data', (data) => {
            dataString += data.toString();
        });

        pythonProcess.on('close', (code) => {
            try {
                const result = JSON.parse(dataString);
                if (result.success) {
                    // Enrich with local JSON data
                    const medicalDataPath = path.join(__dirname, '..', 'data', 'medical_info.json');
                    const medicalData = JSON.parse(fs.readFileSync(medicalDataPath, 'utf8'));

                    const diseaseInfo = medicalData[result.disease.trim()];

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
                        resolve({
                            success: true,
                            prediction: result.disease,
                            description: "No detailed information available for this condition.",
                            precautions: [],
                            medications: [],
                            diets: [],
                            workouts: []
                        });
                    }
                } else {
                    reject(new Error(result.error));
                }
            } catch (err) {
                reject(new Error("Failed to parse prediction output: " + err.message));
            }
        });

        pythonProcess.stderr.on('data', (data) => {
            console.error(`Python Error: ${data.toString()}`);
        });
    });
};

module.exports = { getPrediction };
