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

const normalizeRecipe = (r: any, idx: number) => ({
    id: r.id || `recipe-${Date.now()}-${idx}`,
    title: r.title || "Receita Sugerida",
    description: r.description || "Uma opção deliciosa para você.",
    time: r.time || "30 min",
    difficulty: r.difficulty || "Médio",
    ingredients: Array.isArray(r.ingredients) ? r.ingredients : [],
    instructions: Array.isArray(r.instructions) ? r.instructions : [],
    nutrition: {
        calories: r.nutrition?.calories || 0,
        protein: r.nutrition?.protein || "-",
        carbs: r.nutrition?.carbs || "-",
        fat: r.nutrition?.fat || "-",
    },
    funFact: r.funFact
});

const fallbackGenerateRecipes = async (quantities: string, ai: any) => {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Crie 3 receitas com: ${quantities}.`,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        time: { type: Type.STRING },
                        difficulty: { type: Type.STRING, enum: ['Fácil', 'Médio', 'Difícil'] },
                        ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
                        instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
                        nutrition: {
                            type: Type.OBJECT,
                            properties: {
                                calories: { type: Type.NUMBER },
                                protein: { type: Type.STRING },
                                carbs: { type: Type.STRING },
                                fat: { type: Type.STRING }
                            }
                        }
                    }
                }
            }
        }
    });
    const data = JSON.parse(response.text || "[]");
    return data.map(normalizeRecipe);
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
        const { ingredients } = JSON.parse(event.body || "{}");

        if (!ingredients || !Array.isArray(ingredients)) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: "Missing or invalid ingredients array" })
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
        const quantities = ingredients.map((i: any) => `${i.quantity || ''} ${i.name}`.trim()).join(", ");

        const prompt = `Você é um CHEF RENOMADO e CRIATIVO que adora surpreender com receitas DELICIOSAS e INOVADORAS!

INGREDIENTES DISPONÍVEIS: ${quantities}

DESAFIO: Crie 3 RECEITAS INCRÍVES usando principalmente esses ingredientes!

REQUISITOS:
✨ Seja CRIATIVO e ORIGINAL - pense fora da caixa!
🌟 Deixe as receitas EMPOLGANTES e com VISUAL ATRAENTE
🎯 Use técnicas culinárias interessantes (gratinar, flambear, caramelizar, etc.)
💡 Cada receita deve ter um DIFERENCIAL único que a torne especial
🔥 Misture influências: fusion cuisine, pratos regionais, comfort food gourmet
📚 Use o Google Search para adicionar CURIOSIDADES FASCINANTES sobre os ingredientes principais
🥗 Varie: uma receita leve, uma comfort food, uma sofisticada

IMPORTANTE:
- Assuma temperos básicos: sal, pimenta, alho, cebola, azeite, óleo
- Pode sugerir 1-2 ingredientes extras simples se realmente necessário
- Seja ESPECÍFICO nos modos de preparo
- Crie NOMES CHAMATIVOS para as receitas (nada de "Arroz com Frango")
- Adicione um "funFact" INTERESSANTE sobre saúde, história ou curiosidade do prato

FORMATO DE CADA RECEITA:
{
  "title": "Nome Criativo e Atraente",
  "description": "Descrição curta que deixe água na boca (1-2 frases)",
  "time": "tempo total (ex: 35 min)",
  "difficulty": "Fácil|Médio|Difícil",
  "ingredients": ["lista detalhada com quantidades"],
  "instructions": ["passos claros e detalhados"],
  "nutrition": { "calories": número aproximado, "protein": "XYg", "carbs": "XYg", "fat": "XYg" },
  "funFact": "Uma curiosidade fascinante sobre o prato ou ingrediente principal"
}

Retorne APENAS um array JSON com as 3 receitas. Sem markdown, sem explicações extras.
Idioma: Português do Brasil.`;

        try {
            const response = await ai.models.generateContent({
                model,
                contents: prompt,
                config: {
                    tools: [{ googleSearch: {} }],
                    systemInstruction: "Você é um Chef celebridade conhecido por receitas criativas e deliciosas. Responda APENAS com um array JSON válido. Nada de markdown ou texto extra fora do JSON.",
                },
            });

            const text = response.text || "";
            const jsonStr = cleanJsonString(text);

            let recipes = [];
            try {
                recipes = JSON.parse(jsonStr);
            } catch (e) {
                console.warn("JSON parse failed, attempting fallback generation without search", e);
                recipes = await fallbackGenerateRecipes(quantities, ai);
            }

            if (!Array.isArray(recipes)) {
                recipes = await fallbackGenerateRecipes(quantities, ai);
            }

            const normalizedRecipes = recipes.map(normalizeRecipe);

            return {
                statusCode: 200,
                headers: {
                    "Access-Control-Allow-Origin": "*",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ recipes: normalizedRecipes })
            };

        } catch (error) {
            console.error("Error generating recipes, using fallback:", error);
            const recipes = await fallbackGenerateRecipes(quantities, ai);
            return {
                statusCode: 200,
                headers: {
                    "Access-Control-Allow-Origin": "*",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ recipes })
            };
        }

    } catch (error: any) {
        console.error("Error in generate-recipes function:", error);
        return {
            statusCode: 500,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ error: error.message || "Failed to generate recipes" })
        };
    }
};

export { handler };
