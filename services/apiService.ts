import { Ingredient, Recipe } from "../types";

// Use localhost em desenvolvimento, Netlify Functions em produção
const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const API_BASE = isDev
    ? "http://localhost:3001/.netlify/functions"
    : "/.netlify/functions";

/**
 * Identifies ingredients from a base64 image
 */
export const identifyIngredients = async (base64Image: string): Promise<Ingredient[]> => {
    try {
        const response = await fetch(`${API_BASE}/identify-ingredients`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ base64Image }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.ingredients || [];
    } catch (error) {
        console.error("Error identifying ingredients:", error);
        throw error;
    }
};

/**
 * Generates recipes based on ingredients
 */
export const generateRecipes = async (ingredients: Ingredient[]): Promise<Recipe[]> => {
    try {
        const response = await fetch(`${API_BASE}/generate-recipes`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ ingredients }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.recipes || [];
    } catch (error) {
        console.error("Error generating recipes:", error);
        throw error;
    }
};

/**
 * Converts text to speech
 */
export const speakText = async (text: string): Promise<string> => {
    try {
        const response = await fetch(`${API_BASE}/text-to-speech`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ text }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.audio;
    } catch (error) {
        console.error("Error generating speech:", error);
        throw error;
    }
};

/**
 * Chat with the chef assistant
 */
export const chatWithChef = async (
    history: any[],
    message: string,
    recipeContext: string
): Promise<string> => {
    try {
        const response = await fetch(`${API_BASE}/chat-chef`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ message, recipeContext }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.response;
    } catch (error) {
        console.error("Error chatting with chef:", error);
        throw error;
    }
};
