import { Handler, HandlerEvent, HandlerContext } from "@netlify/functions";
import { GoogleGenAI, Modality } from "@google/genai";

const handler: Handler = async (event: HandlerEvent, context: HandlerContext) => {
    // Handle CORS preflight
    if (event.httpMethod === "OPTIONS") {
        return {
            statusCode: 200,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Headers": "Content-Type",
                "Access-Control-Allow-Methods": "POST, OPTIONS"
            },
            body: ""
        };
    }

    if (event.httpMethod !== "POST") {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: "Method not allowed" })
        };
    }

    try {
        const { text } = JSON.parse(event.body || "{}");

        if (!text) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: "Missing text in request body" })
            };
        }

        const apiKey = process.env.API_KEY;
        if (!apiKey) {
            return {
                statusCode: 500,
                body: JSON.stringify({ error: "API_KEY not configured" })
            };
        }

        const ai = new GoogleGenAI({ apiKey });
        const model = "gemini-2.5-flash-preview-tts";

        const response = await ai.models.generateContent({
            model,
            contents: {
                parts: [{ text }],
            },
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

        if (!base64Audio) {
            return {
                statusCode: 500,
                body: JSON.stringify({ error: "No audio data received from API" })
            };
        }

        return {
            statusCode: 200,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ audio: base64Audio })
        };

    } catch (error: any) {
        console.error("Error generating speech:", error);
        return {
            statusCode: 500,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ error: error.message || "Failed to generate speech" })
        };
    }
};

export { handler };
