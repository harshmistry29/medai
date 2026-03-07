const axios = require('axios');

/**
 * Communicates with the local Ollama instance using a robust bit-stream collector.
 * This combines the speed of streaming with the proper ChatML template handling of /api/chat.
 */
const talkToOllama = async (systemPrompt, userMessage, model = 'qwen3.5:0.8b', isJson = false, images = []) => {
    try {
        const messages = [];

        // Safe-Role Strategy: Some tiny Qwen models reject raw "system" role. We can pass it,
        // but it's safer to merge if needed. For /api/chat we can try standard system role first, 
        // since /api/chat usually handles it better via the Modelfile template.
        let promptMessage = userMessage;
        if (systemPrompt && model.toLowerCase().includes('qwen')) {
            promptMessage = `System Instruction: ${systemPrompt}\n\nUser Question: ${userMessage}`;
        } else if (systemPrompt) {
            messages.push({ role: 'system', content: systemPrompt });
        }

        const userPayload = {
            role: 'user',
            content: promptMessage
        };

        if (images && images.length > 0) {
            userPayload.images = images;
        }
        messages.push(userPayload);

        const payload = {
            model,
            messages: messages,
            stream: true,
            keep_alive: "5m",
            options: {
                temperature: 0.6,
                num_ctx: 2048,
                num_predict: 800 // High enough to avoid harsh cutoffs if it rambles
            }
        };

        console.log(`[OLLAMA] Streaming from ${model} via /api/chat...`);

        const response = await axios.post('http://localhost:11434/api/chat', payload, {
            responseType: 'stream',
            timeout: 300000
        });

        let fullText = "";
        let buffer = "";

        // Collect the stream with partial-chunk buffering
        await new Promise((resolve, reject) => {
            response.data.on('data', (chunk) => {
                buffer += chunk.toString();
                const lines = buffer.split('\n');
                buffer = lines.pop(); // Keep the potential partial line in the buffer

                for (const line of lines) {
                    if (!line.trim()) continue;
                    try {
                        const json = JSON.parse(line);
                        // In recent Ollama versions, <think> blocks go to json.message.thinking
                        // Qwen 0.8b often puts its ENTIRE response here and leaves content blank.
                        if (json.message) {
                            if (typeof json.message.content === 'string' && json.message.content) {
                                fullText += json.message.content;
                            } else if (typeof json.message.thinking === 'string' && json.message.thinking) {
                                fullText += json.message.thinking;
                            }
                        }
                        if (json.done) resolve();
                    } catch (e) {
                        // Silent skip for truly mangled lines
                    }
                }
            });
            response.data.on('error', (err) => reject(err));
            response.data.on('end', () => {
                // Process any remaining data in the buffer
                if (buffer.trim()) {
                    try {
                        const json = JSON.parse(buffer);
                        if (json.message) {
                            if (typeof json.message.content === 'string' && json.message.content) {
                                fullText += json.message.content;
                            } else if (typeof json.message.thinking === 'string' && json.message.thinking) {
                                fullText += json.message.thinking;
                            }
                        }
                    } catch (e) { }
                }
                resolve();
            });

            // Safety timeout (expanded to 120s to account for intense reasoning on small CPUs)
            setTimeout(() => {
                console.warn('[OLLAMA] Stream manual timeout reached.');
                resolve();
            }, 120000);
        });

        console.log(`[OLLAMA DEBUG] Stream Complete. Final Content Length: ${fullText.length}`);

        // AGGRESSIVE REASONING STRIPPER: Remove <think>, Thinking..., Thought:, Analyze, etc.
        let text = fullText.trim();
        text = text.replace(/<think>[\s\S]*?<\/think>/gi, '');
        text = text.replace(/(Thinking Process:|Wait:|Thought:|Reasoning:|Thinking\.\.\.)[\s\S]*?(?=\n\n|\n[A-Z]|\*\*|$)/gi, '');
        text = text.replace(/1\.\s*\*\*Analyze the Request:\*\*[\s\S]*?(?=\n\n(?:Here is|The answer is|Hi|Hello)|\n\n[A-Z][a-z]+|$)/gi, '');
        text = text.replace(/\*\*(Determine Content|Drafting the Content|Evaluate Safety & Policy):\*\*[\s\S]*?(?=\n\n(?:Here is|The answer is|Hi|Hello)|\n\n[A-Z][a-z]+|$)/gi, '');

        // Clean up weird artifacts left by the model's internal dialog
        text = text.replace(/^\s*\*?\s*(Title:.*|System Instruction:.*|Confidence Score:.*|Topic:.*|Tone:.*)\s*$/gmi, '');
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
