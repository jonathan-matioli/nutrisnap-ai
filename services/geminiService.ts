import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Recipe, Ingredient } from "../types";

// Helper to strip markdown code blocks and find JSON array
const cleanJsonString = (str: string): string => {
  let cleaned = str.replace(/```json\n?|\n?```/g, "").trim();
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start !== -1 && end !== -1 && end > start) {
    return cleaned.substring(start, end + 1);
  }
  return cleaned;
};

const normalizeRecipe = (r: any, idx: number): Recipe => ({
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

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * VISION: Identifies ingredients from an image.
 */
export const identifyIngredients = async (base64Image: string): Promise<Ingredient[]> => {
  const model = "gemini-2.5-flash";

  try {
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
            text: "Liste os ingredientes comestíveis visíveis nesta imagem. Retorne um array JSON estrito.",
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

    if (response.text) {
      return JSON.parse(cleanJsonString(response.text));
    }
    return [];
  } catch (error) {
    console.error("Error identifying ingredients:", error);
    throw error;
  }
};

/**
 * REASONING + SEARCH: Generates recipes based on ingredients using Search for accuracy on facts.
 */
export const generateRecipes = async (ingredients: Ingredient[]): Promise<Recipe[]> => {
  const model = "gemini-2.5-flash"; // Using flash for speed, switch to pro if complexity increases
  const ingredientsList = ingredients.map(i => i.name).join(", ");

  const prompt = `Crie 3 sugestões de receitas criativas usando principalmente estes ingredientes: ${ingredientsList}. 
  Assuma que o usuário tem temperos básicos (sal, óleo, pimenta).
  Para cada receita, inclua uma curiosidade nutricional ou culinária sobre o ingrediente principal (use o Google Search para verificar fatos recentes/interessantes se necessário, mas o output final deve ser JSON limpo).
  
  Estrutura do JSON esperado para cada receita:
  {
    "title": "string",
    "description": "string",
    "time": "string (ex: 30 min)",
    "difficulty": "Fácil|Médio|Difícil",
    "ingredients": ["string"],
    "instructions": ["string"],
    "nutrition": { "calories": number, "protein": "string", "carbs": "string", "fat": "string" },
    "funFact": "string"
  }

  O idioma deve ser Português do Brasil.`;

  try {
    // Note: We cannot use responseMimeType JSON AND tools: googleSearch together easily in one strict schema call
    // usually. However, for this demo, we will ask for JSON string output explicitly without strict schema enforcement
    // to allow the Search tool to work, then parse manually.
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        // We let the model decide formatting, but guide it strongly in prompt for JSON structure
        systemInstruction: "Você é um Chef AI experiente. Responda APENAS com um array JSON válido de objetos de receita seguindo a estrutura solicitada. Não inclua markdown extra fora do JSON.",
      },
    });

    const text = response.text || "";
    const jsonStr = cleanJsonString(text);
    
    let recipes = [];
    try {
        recipes = JSON.parse(jsonStr);
    } catch (e) {
        console.warn("JSON parse failed, attempting fallback generation without search", e);
        return fallbackGenerateRecipes(ingredientsList);
    }
    
    if (!Array.isArray(recipes)) return fallbackGenerateRecipes(ingredientsList);

    return recipes.map(normalizeRecipe);

  } catch (error) {
    console.error("Error generating recipes:", error);
    // Fallback without search if the complex request fails
    return fallbackGenerateRecipes(ingredientsList);
  }
};

// Fallback method using strict JSON schema without search (more reliable for structure)
const fallbackGenerateRecipes = async (ingredientsList: string): Promise<Recipe[]> => {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Crie 3 receitas com: ${ingredientsList}.`,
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
}

/**
 * TTS: Generates speech for instructions.
 */
export const speakText = async (text: string): Promise<string> => {
  const model = "gemini-2.5-flash-preview-tts";

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [{ text }],
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, // 'Kore' is usually good for clarity
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio data received");
    
    return base64Audio; 

  } catch (error) {
    console.error("Error generating speech:", error);
    throw error;
  }
};

/**
 * CHAT: Refines recipe.
 */
export const chatWithChef = async (history: any[], newMessage: string, currentRecipeContext: string) => {
    const model = "gemini-2.5-flash";
    const chat = ai.chats.create({
        model,
        config: {
            systemInstruction: `Você é um chef ajudando um usuário a cozinhar esta receita: ${currentRecipeContext}. Seja breve e útil.`,
        }
    });
    
    // In a real app we would reconstruct full history. 
    // For this snippet, we just send the new message as the chat object maintains state if kept alive, 
    // or we just do a single turn for simplicity.
    const result = await chat.sendMessage({ message: newMessage });
    return result.text;
}