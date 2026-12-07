const { GoogleGenerativeAI } = require("@google/generative-ai");
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const key = process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.trim() : null;

if (!key) {
    console.error("Error: GEMINI_API_KEY is not defined in server/.env");
    process.exit(1);
}

console.log("Using API key from .env:", key.substring(0, 10) + "...");

async function run() {
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`HTTP Error ${response.status}: ${errText}`);
        }
        const data = await response.json();
        console.log("\n--- Available Models for your key ---");
        data.models.forEach(model => {
            console.log(`- ${model.name} (${model.displayName})`);
        });
    } catch (error) {
        console.error("Failed to query models list:", error.message);
    }
}

run();
