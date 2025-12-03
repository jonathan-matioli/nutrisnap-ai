import React from 'react';
import { Recipe } from '../types';

interface RecipeCardProps {
  recipe: Recipe;
  onClick: () => void;
  selected?: boolean;
}

const RecipeCard: React.FC<RecipeCardProps> = ({ recipe, onClick, selected }) => {
  return (
    <div 
      onClick={onClick}
      className={`
        cursor-pointer rounded-2xl p-5 transition-all duration-300 border-2
        ${selected 
          ? 'bg-white border-emerald-500 shadow-xl ring-2 ring-emerald-200' 
          : 'bg-white border-transparent shadow-md hover:shadow-lg hover:-translate-y-1'
        }
      `}
    >
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-xl font-bold text-slate-800 leading-tight">{recipe.title}</h3>
        <span className={`
          px-2 py-1 text-xs font-bold rounded uppercase
          ${recipe.difficulty === 'Fácil' ? 'bg-green-100 text-green-700' : 
            recipe.difficulty === 'Médio' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}
        `}>
          {recipe.difficulty}
        </span>
      </div>
      
      <p className="text-slate-600 text-sm mb-4 line-clamp-2">{recipe.description}</p>
      
      <div className="flex items-center text-xs text-slate-500 space-x-4">
        <div className="flex items-center">
          <svg className="w-4 h-4 mr-1 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {recipe.time}
        </div>
        <div className="flex items-center">
          <svg className="w-4 h-4 mr-1 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {recipe.nutrition?.calories || 0} kcal
        </div>
      </div>
    </div>
  );
};

export default RecipeCard;