export interface Ingredient {
  name: string;
  quantity?: string;
  category: 'protein' | 'vegetable' | 'dairy' | 'grain' | 'fruit' | 'other';
}

export interface NutritionFact {
  calories: number;
  protein: string;
  carbs: string;
  fat: string;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  time: string;
  difficulty: 'Fácil' | 'Médio' | 'Difícil';
  ingredients: string[];
  instructions: string[];
  nutrition: NutritionFact;
  funFact?: string; // Sourced from Search Grounding
}

export enum AppState {
  IDLE = 'IDLE',
  ANALYZING_IMAGE = 'ANALYZING_IMAGE',
  SELECTING_RECIPE = 'SELECTING_RECIPE',
  VIEWING_RECIPE = 'VIEWING_RECIPE',
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}