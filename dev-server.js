import express from 'express';
import cors from 'cors';
import { GoogleGenAI, Type, Modality } from '@google/genai';
import dotenv from 'dotenv';

console.log('📂 Carregando .env.local...');
const result1 = dotenv.config({ path: '.env.local' });
if (result1.error) {
    console.log('⚠️  .env.local não encontrado, tentando .env...');
}

console.log('📂 Carregando .env...');
const result2 = dotenv.config({ path: '.env' });
if (result2.error) {
    console.log('⚠️  .env não encontrado');
}

console.log('🔍 Verificando API_KEY...');
console.log('   API_KEY exists:', !!process.env.API_KEY);
console.log('   API_KEY length:', process.env.API_KEY?.length || 0);

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    console.error('❌ API_KEY não encontrada! Configure no .env ou .env.local');
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

// Helper functions
const cleanJsonString = (str) => {
    let cleaned = str.replace(/```json\n?|\n?```/g, "").trim();
    const start = cleaned.indexOf('[');
    const end = cleaned.lastIndexOf(']');
    if (start !== -1 && end !== -1 && end > start) {
        return cleaned.substring(start, end + 1);
    }
    return cleaned;
};

const normalizeRecipe = (r, idx) => ({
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

// Identify Ingredients
app.post('/.netlify/functions/identify-ingredients', async (req, res) => {
    console.log('📸 Identificando ingredientes...');
    try {
        const { base64Image } = req.body;

        if (!base64Image) {
            return res.status(400).json({ error: "Missing base64Image" });
        }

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
        console.log(`✅ ${ingredients.length} ingredientes identificados`);
        res.json({ ingredients });

    } catch (error) {
        console.error("❌ Erro:", error.message);
        res.status(500).json({ error: error.message });
    }
});

// Generate Recipes
app.post('/.netlify/functions/generate-recipes', async (req, res) => {
    console.log('🍳 Gerando receitas...');
    try {
        const { ingredients } = req.body;

        if (!ingredients || !Array.isArray(ingredients)) {
            return res.status(400).json({ error: "Missing ingredients array" });
        }

        const model = "gemini-2.5-flash";
        const ingredientsList = ingredients.map(i => i.name).join(", ");
        const quantities = ingredients.map(i => `${i.quantity || ''} ${i.name}`.trim()).join(", ");

        const prompt = `Você é um CHEF RENOMADO e CRIATIVO que adora surpreender com receitas DELICIOSAS e INOVADORAS!

INGREDIENTES DISPONÍVEIS: ${quantities}

DESAFIO: Crie 3 RECEITAS INCRÍVEIS usando principalmente esses ingredientes!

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
        let recipes = JSON.parse(jsonStr);

        if (!Array.isArray(recipes)) {
            recipes = [];
        }

        const normalizedRecipes = recipes.map(normalizeRecipe);
        console.log(`✅ ${normalizedRecipes.length} receitas geradas`);
        res.json({ recipes: normalizedRecipes });

    } catch (error) {
        console.error("❌ Erro:", error.message);
        res.status(500).json({ error: error.message });
    }
});

// Text to Speech
app.post('/.netlify/functions/text-to-speech', async (req, res) => {
    console.log('🔊 Gerando áudio...');
    try {
        const { text } = req.body;

        if (!text) {
            return res.status(400).json({ error: "Missing text" });
        }

        const model = "gemini-2.5-flash-preview-tts";
        const response = await ai.models.generateContent({
            model,
            contents: { parts: [{ text }] },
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
            return res.status(500).json({ error: "No audio data received" });
        }

        console.log('✅ Áudio gerado');
        res.json({ audio: base64Audio });

    } catch (error) {
        console.error("❌ Erro:", error.message);
        res.status(500).json({ error: error.message });
    }
});

// Chat Chef
app.post('/.netlify/functions/chat-chef', async (req, res) => {
    console.log('💬 Chat com chef...');
    try {
        const { message, recipeContext } = req.body;

        if (!message) {
            return res.status(400).json({ error: "Missing message" });
        }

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

        console.log('✅ Resposta do chef enviada');
        res.json({ response: responseText });

    } catch (error) {
        console.error("❌ Erro:", error.message);
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`\n🚀 Servidor de desenvolvimento rodando em http://localhost:${PORT}`);
    console.log(`✅ API_KEY configurada`);
    console.log(`\n📝 Agora rode o frontend em outro terminal:`);
    console.log(`   npm run dev\n`);
});
