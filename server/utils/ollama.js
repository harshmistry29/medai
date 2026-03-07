const axios = require('axios');

/**
 * Communicates with the local Ollama instance using a streaming bit-stream collector.
 * This fixes the "stream: false" hang issue found in some 0.8B Qwen quantizations.
 */
const talkToOllama = async (systemPrompt, userMessage, model = 'qwen3.5:0.8b', isJson = false, images = []) => {
    try {
        // Safe-Role Strategy: Merge system into user for tiny models
        let prompt = userMessage;
        if (systemPrompt) {
            prompt = `Instructions: ${systemPrompt}\n\nQuestion: ${userMessage}`;
        }

        const payload = {
            model,
            prompt: prompt,
            stream: true, // Crucial: Fixes the hang found in static mode
            keep_alive: "5m",
            options: {
                temperature: 0.6,
                num_ctx: 2048
            }
        };

        if (images && images.length > 0) {
            payload.images = images;
        }

        console.log(`[OLLAMA] Streaming from ${model}...`);

        const response = await axios.post('http://localhost:11434/api/generate', payload, {
            responseType: 'stream',
            timeout: 300000
        });

        let fullText = "";

        // Collect the stream
        await new Promise((resolve, reject) => {
            response.data.on('data', (chunk) => {
                const lines = chunk.toString().split('\n');
                for (const line of lines) {
                    if (!line) continue;
                    try {
                        const json = JSON.parse(line);
                        if (json.response) fullText += json.response;
                        if (json.done) resolve();
                    } catch (e) {
                        // Ignore partial JSON chunks
                    }
                }
            });
            response.data.on('error', (err) => reject(err));
            response.data.on('end', () => resolve());

            // Safety safety timeout
            setTimeout(() => resolve(), 60000);
        });

        console.log(`[OLLAMA DEBUG] Stream Complete. Collected Length: ${fullText.length}`);

        // REASONING STRIPPER: Remove <think>, Thinking..., Thought:, etc.
        let text = fullText.trim();
        text = text.replace(/<think>[\s\S]*?<\/think>/gi, '');
        text = text.replace(/(Thinking Process:|Wait:|Thought:|Reasoning:|Thinking\.\.\.)[\s\S]*?(?=\n\n|\n[A-Z]|\*\*|$)/gi, '');
        text = text.trim();

        if (isJson) {
            try { return JSON.parse(text); } catch (e) { }
            try {
                const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
                if (jsonMatch && jsonMatch[0]) {
                    const cleanJson = jsonMatch[0].replace(/```json|```/g, '').trim();
                    return JSON.parse(cleanJson);
                }
            } catch (e) {
                console.error('[OLLAMA] JSON Parse Error:', e.message);
            }
        }

        return text;
    } catch (error) {
        if (error.code === 'ECONNABORTED') {
            throw new Error('Local AI engine took too long to respond. Please try again.');
        }
        console.error('[OLLAMA ERROR] Logic failure:', error.message);
        throw new Error('Local AI engine (Ollama) is offline or unreachable.');
    }
};

module.exports = { talkToOllama };
