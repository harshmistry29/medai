const axios = require('axios');

/**
 * Communicates with the local Ollama instance.
 * Uses a safe-role strategy for small quantized models.
 */
const talkToOllama = async (systemPrompt, userMessage, model = 'qwen3.5:0.8b', isJson = false, images = []) => {
    try {
        const messages = [];

        // QWEN SAFE-ROLE STRATEGY: Small Qwen models (0.5b/0.8b/1.5b) often ignore or crash on "system" role.
        // We merge the system instruction into the FIRST user message for maximum compatibility.
        let finalUserMessage = userMessage;
        if (systemPrompt) {
            if (model.toLowerCase().includes('qwen')) {
                finalUserMessage = `Instructions: ${systemPrompt}\n\nQuestion: ${userMessage}`;
                console.log(`[OLLAMA] Qwen detected. Merged strategy applied.`);
            } else {
                messages.push({ role: 'system', content: systemPrompt });
            }
        }

        const userPayload = {
            role: 'user',
            content: finalUserMessage
        };

        if (images && images.length > 0) {
            userPayload.images = images;
        }

        messages.push(userPayload);

        const payload = {
            model,
            messages: messages,
            stream: false,
            keep_alive: "5m",
            options: {
                temperature: 0.6,
                num_predict: 500,
                top_p: 0.9,
                repeat_penalty: 1.1,
                num_ctx: 2048
            }
        };

        console.log(`[OLLAMA] Dispatching to ${model}. Payload: ${finalUserMessage.substring(0, 50)}...`);

        const response = await axios.post('http://localhost:11434/api/chat', payload, {
            timeout: 300000
        });

        if (!response.data || !response.data.message) {
            console.error('[OLLAMA] Invalid response structure:', JSON.stringify(response.data));
            return "";
        }

        let text = response.data.message?.content || '';
        console.log(`[OLLAMA DEBUG] Status: ${response.status}. Length: ${text.length}`);

        // BASIC STRIPPER: Only remove explicit <think> tags if they exist
        text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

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
        if (error.response) console.error('[OLLAMA ERROR] Response Data:', JSON.stringify(error.response.data));
        throw new Error('Local AI engine (Ollama) is offline or unreachable.');
    }
};

module.exports = { talkToOllama };
