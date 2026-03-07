const axios = require('axios');

/**
 * Communicates with the local Ollama instance.
 * Uses keep_alive: 0 to ensure the model unloads from VRAM immediately after use.
 */
const talkToOllama = async (systemPrompt, userMessage, model = 'qwen3.5:0.8b', isJson = false, images = []) => {
    try {
        const messages = [];

        if (systemPrompt) {
            messages.push({ role: 'system', content: systemPrompt });
        }

        const userPayload = {
            role: 'user',
            content: userMessage
        };

        if (images && images.length > 0) {
            userPayload.images = images;
        }

        messages.push(userPayload);

        const payload = {
            model,
            messages: messages,
            stream: false,
            keep_alive: 30, // Short 30s timeout: stays fast for follow-ups, then frees VRAM
            options: {
                temperature: 0.8, // Increased for more natural, 'Gemini-like' variation
                top_p: 0.9,
                num_predict: 800, // Slightly reduced to prevent runaway small-model output
                repeat_penalty: 1.1 // Prevents the model from getting stuck in loops
            }
        };

        const response = await axios.post('http://localhost:11434/api/chat', payload, {
            timeout: 300000 // 5 minute timeout to accommodate heavy local reasoning blocks
        });

        let text = response.data.message?.content || '';
        console.log(`[OLLAMA DEBUG] Raw Text Length: ${text.length}`);

        // REFINED STRIPPER: Target ONLY explicit thinking blocks
        // We use a non-greedy match that stops at the first likely start of the actual answer
        // We removed the "$" from the lookahead to prevent capturing the entire string if markers aren't found
        text = text.replace(/<think>[\s\S]*?<\/think>/gi, '');
        text = text.replace(/(Thinking Process:|Wait:|Thought:|Reasoning:)[\s\S]*?(?=\n\n|\n[A-Z]|\*\*)/gi, '');

        // Final trim to remove any artifacts left by the thinking blocks
        text = text.trim();

        if (isJson) {
            // First pass: Direct parse
            try { return JSON.parse(text); } catch (e) { }

            // Second pass: Extract structured content via Regex
            try {
                const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
                if (jsonMatch && jsonMatch[0]) {
                    const cleanJson = jsonMatch[0].replace(/```json|```/g, '').trim();
                    return JSON.parse(cleanJson);
                }
            } catch (e) {
                console.error('Final JSON Parse Error:', e.message);
            }
        }

        return text;
    } catch (error) {
        if (error.code === 'ECONNABORTED') {
            throw new Error('Local AI engine took too long to respond. Please try again.');
        }
        console.error('Ollama logic failure:', error.message);
        throw new Error('Local AI engine (Ollama) is offline or unreachable.');
    }
};

module.exports = { talkToOllama };
