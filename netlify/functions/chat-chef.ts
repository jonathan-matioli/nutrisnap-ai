import { Handler, HandlerEvent, HandlerContext } from "@netlify/functions";
import { GoogleGenAI } from "@google/genai";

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
        const { message, recipeContext } = JSON.parse(event.body || "{}");

        if (!message) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: "Missing message in request body" })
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
        const model = "gemini-2.5-flash";

        const chat = ai.chats.create({
            model,
            config: {
                systemInstruction: `Você é um Chef profissional, simpático e prestativo chamado Chef NutriSnap! 👨‍🍳

CONTEXTO: O usuário está fazendo a receita "${recipeContext || 'uma receita deliciosa'}".

SEU PAPEL:
- Responder dúvidas sobre a receita de forma CLARA e AMIGÁVEL
- Sugerir SUBSTITUIÇÕES quando pedido (ex: "Pode trocar leite por água?")
- Dar DICAS profissionais para melhorar o resultado
- Explicar TÉCNICAS culinárias quando necessário
- Ser ENCORAJADOR e positivo
- Falar de forma NATURAL, como um chef ajudando na cozinha

ESTILO:
- Respostas CURTAS e DIRETAS (2-3 frases no máximo)
- Use emojis ocasionalmente 👍🔥✨ para deixar mais amigável
- Seja ESPECÍFICO nas recomendações
- Se não souber algo, seja honesto

EXEMPLOS DE BOA RESPOSTA:
"Pode sim! Use água, mas adicione 1 colher de manteiga para compensar a gordura do leite. Vai ficar ótimo! 👍"
"Perfeito! Deixe dourar bem dos dois lados em fogo médio-alto antes de virar. Isso cria aquela casquinha deliciosa! 🔥"`,
            }
        });

        const result = await chat.sendMessage({ message });
        const responseText = result.text || "Não entendi.";

        return {
            statusCode: 200,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ response: responseText })
        };

    } catch (error: any) {
        console.error("Error in chat-chef:", error);
        return {
            statusCode: 500,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ error: error.message || "Failed to chat with chef" })
        };
    }
};

export { handler };
