import { Handler, HandlerEvent, HandlerContext } from "@netlify/functions";
import { GoogleGenAI, Type } from "@google/genai";

const cleanJsonString = (str: string): string => {
  let cleaned = str.replace(/```json\n?|\n?```/g, "").trim();
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start !== -1 && end !== -1 && end > start) {
    return cleaned.substring(start, end + 1);
  }
  return cleaned;
};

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
    const { base64Image } = JSON.parse(event.body || "{}");

    if (!base64Image) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Missing base64Image in request body" })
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

    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image,
            },
          },
          {
            text: `Você é um expert em identificação de alimentos e ingredientes. Analise esta imagem com ATENÇÃO e identifique TODOS os ingredientes comestíveis visíveis.

INSTRUÇÕES IMPORTANTES:
- Seja ESPECÍFICO: ao invés de "fruta", diga "maçã verde", "banana madura", etc.
- Identifique QUANTIDADE aproximada: "3 ovos", "1 pacote de queijo", "meio repolho"
- Identifique ESTADO: "tomates maduros", "pão fresco", "alface crespa"
- Inclua TEMPEROS e CONDIMENTOS visíveis
- Seja OBSERVADOR: procure por itens em segundo plano, embalagens, etc.
- Não invente: liste apenas o que você REALMENTE vê

Retorne um array JSON com todos os ingredientes encontrados.`,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING, enum: ['protein', 'vegetable', 'dairy', 'grain', 'fruit', 'other'] },
              quantity: { type: Type.STRING },
            },
            required: ["name", "category"],
          },
        },
      },
    });

    const ingredients = response.text ? JSON.parse(cleanJsonString(response.text)) : [];

    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ ingredients })
    };

  } catch (error: any) {
    console.error("Error identifying ingredients:", error);
    return {
      statusCode: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ error: error.message || "Failed to identify ingredients" })
    };
  }
};

export { handler };
