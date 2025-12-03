import React, { useState, useRef, useEffect } from 'react';
import { identifyIngredients, generateRecipes, speakText, chatWithChef } from './services/apiService';
import { AppState, Ingredient, Recipe, ChatMessage } from './types';
import RecipeCard from './components/RecipeCard';
import AudioPlayer from './components/AudioPlayer';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [image, setImage] = useState<string | null>(null);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [loadingMsg, setLoadingMsg] = useState<string>("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [audioData, setAudioData] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        // remove prefix for API
        const base64Data = base64.split(',')[1];
        setImage(base64);
        processImage(base64Data);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async (base64Data: string) => {
    setState(AppState.ANALYZING_IMAGE);
    setLoadingMsg("Identificando ingredientes na sua geladeira...");

    try {
      const detectedIngredients = await identifyIngredients(base64Data);
      setIngredients(detectedIngredients);

      setLoadingMsg("O Chef está criando receitas exclusivas...");
      const generatedRecipes = await generateRecipes(detectedIngredients);
      setRecipes(generatedRecipes);
      setState(AppState.SELECTING_RECIPE);
    } catch (error) {
      console.error(error);
      alert("Houve um erro ao processar a imagem. Tente novamente.");
      setState(AppState.IDLE);
    }
  };

  const handleRecipeSelect = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setState(AppState.VIEWING_RECIPE);
    setChatMessages([{
      role: 'model',
      text: `Olá! Eu sou seu assistente NutriSnap. Escolheu o ${recipe.title}? Ótima escolha. Posso ler o modo de preparo ou tirar dúvidas!`
    }]);
  };

  const handleTTS = async (text: string) => {
    try {
      const audio = await speakText(text);
      setAudioData(audio);
    } catch (e) {
      console.error(e);
      alert("Não foi possível gerar o áudio agora.");
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || !selectedRecipe) return;

    const newMsg: ChatMessage = { role: 'user', text: chatInput };
    setChatMessages(prev => [...prev, newMsg]);
    setChatInput("");

    try {
      const response = await chatWithChef(chatMessages, newMsg.text, selectedRecipe.title);
      setChatMessages(prev => [...prev, { role: 'model', text: response || "Não entendi." }]);
    } catch (e) {
      console.error(e);
    }
  };

  const resetApp = () => {
    setState(AppState.IDLE);
    setImage(null);
    setIngredients([]);
    setRecipes([]);
    setSelectedRecipe(null);
    setChatMessages([]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50 flex flex-col font-sans">
      {/* Header */}
      <header className="px-6 py-4 bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-emerald-100 flex justify-between items-center shadow-sm">
        <div className="flex items-center space-x-2" onClick={resetApp}>
          <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-white font-bold cursor-pointer">N</div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight cursor-pointer">NutriSnap<span className="text-emerald-500">AI</span></h1>
        </div>
        {state !== AppState.IDLE && (
          <button onClick={resetApp} className="text-sm font-medium text-slate-500 hover:text-emerald-600">
            Nova Foto
          </button>
        )}
      </header>

      <main className="flex-grow container mx-auto px-4 py-8 max-w-4xl relative">

        {/* Loading State Overlay */}
        {state === AppState.ANALYZING_IMAGE && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-white/50 backdrop-blur-sm rounded-3xl">
            <div className="w-16 h-16 border-4 border-emerald-200 border-t-emerald-500 rounded-full animate-spin mb-4"></div>
            <p className="text-emerald-800 font-medium animate-pulse">{loadingMsg}</p>
          </div>
        )}

        {/* IDLE: Upload Screen */}
        {state === AppState.IDLE && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-8 animate-fade-in-up">
            <div className="space-y-4 max-w-lg">
              <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 leading-tight">
                Cozinhe com o que <br /><span className="text-emerald-600">você tem.</span>
              </h2>
              <p className="text-lg text-slate-600">
                Tire uma foto da sua geladeira ou despensa. Nossa IA identifica os ingredientes e cria receitas deliciosas instantaneamente.
              </p>
            </div>

            <div className="w-full max-w-md p-8 bg-white rounded-3xl shadow-xl border border-emerald-50 relative overflow-hidden group">
              <div className="absolute inset-0 bg-emerald-500/5 group-hover:bg-emerald-500/10 transition-colors duration-300"></div>

              <div className="relative z-10 flex flex-col items-center space-y-4">
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-2">
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </div>
                <h3 className="text-xl font-bold text-slate-800">Começar Agora</h3>
                <p className="text-sm text-slate-500">Tire uma foto ou faça upload</p>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 px-6 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-lg shadow-emerald-200 transition-all transform hover:scale-[1.02] active:scale-95"
                >
                  Abrir Câmera / Galeria
                </button>
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
            </div>

            <div className="flex space-x-6 text-sm text-slate-400">
              <span className="flex items-center"><span className="w-2 h-2 bg-emerald-400 rounded-full mr-2"></span>Zero Desperdício</span>
              <span className="flex items-center"><span className="w-2 h-2 bg-blue-400 rounded-full mr-2"></span>Saudável</span>
              <span className="flex items-center"><span className="w-2 h-2 bg-purple-400 rounded-full mr-2"></span>Econômico</span>
            </div>
          </div>
        )}

        {/* SELECTION: Choose Recipe */}
        {state === AppState.SELECTING_RECIPE && (
          <div className="animate-fade-in space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Receitas Sugeridas</h2>
                <p className="text-slate-500 text-sm">Baseado em: {ingredients.slice(0, 5).map(i => i.name).join(", ")}{ingredients.length > 5 ? "..." : ""}</p>
              </div>
              <div className="flex -space-x-2 overflow-hidden">
                {ingredients.slice(0, 4).map((i, idx) => (
                  <div key={idx} className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-[10px] border-2 border-white text-emerald-800 font-bold uppercase" title={i.name}>
                    {i.name.substring(0, 2)}
                  </div>
                ))}
                {ingredients.length > 4 && <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[10px] border-2 border-white text-slate-600 font-bold">+{ingredients.length - 4}</div>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recipes.map(recipe => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  onClick={() => handleRecipeSelect(recipe)}
                />
              ))}
            </div>
          </div>
        )}

        {/* VIEWING: Recipe Detail & Chat */}
        {state === AppState.VIEWING_RECIPE && selectedRecipe && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
            {/* Left: Recipe Details */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-emerald-50">
                <div className="flex justify-between items-start mb-4">
                  <h2 className="text-3xl font-bold text-slate-900">{selectedRecipe.title}</h2>
                  <button onClick={() => setState(AppState.SELECTING_RECIPE)} className="text-slate-400 hover:text-slate-600">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="bg-orange-50 p-3 rounded-2xl text-center">
                    <div className="text-orange-500 font-bold text-lg">{selectedRecipe.nutrition?.calories || '-'}</div>
                    <div className="text-orange-300 text-xs uppercase font-semibold">Calorias</div>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-2xl text-center">
                    <div className="text-blue-500 font-bold text-lg">{selectedRecipe.nutrition?.protein || '-'}</div>
                    <div className="text-blue-300 text-xs uppercase font-semibold">Proteína</div>
                  </div>
                  <div className="bg-purple-50 p-3 rounded-2xl text-center">
                    <div className="text-purple-500 font-bold text-lg">{selectedRecipe.nutrition?.carbs || '-'}</div>
                    <div className="text-purple-300 text-xs uppercase font-semibold">Carbos</div>
                  </div>
                </div>

                {selectedRecipe.funFact && (
                  <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-xl mb-6 flex items-start">
                    <span className="text-emerald-500 text-xl mr-3">💡</span>
                    <p className="text-sm text-emerald-800 italic">{selectedRecipe.funFact}</p>
                  </div>
                )}

                <div className="mb-8">
                  <h3 className="text-lg font-bold text-slate-800 mb-3 flex items-center">
                    <span className="w-1 h-6 bg-emerald-500 rounded-full mr-2"></span>
                    Ingredientes
                  </h3>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {selectedRecipe.ingredients.map((ing, i) => (
                      <li key={i} className="flex items-center text-slate-600 text-sm">
                        <span className="w-1.5 h-1.5 bg-slate-300 rounded-full mr-2"></span>
                        {ing}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center">
                      <span className="w-1 h-6 bg-emerald-500 rounded-full mr-2"></span>
                      Modo de Preparo
                    </h3>
                    <button
                      onClick={() => handleTTS(selectedRecipe.instructions.join('. '))}
                      className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1 rounded-full flex items-center transition-colors"
                    >
                      <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20"><path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" /></svg>
                      Ouvir Passo a Passo
                    </button>
                  </div>

                  {audioData && (
                    <div className="mb-4">
                      <AudioPlayer base64Audio={audioData} onFinished={() => setAudioData(null)} />
                    </div>
                  )}

                  <div className="space-y-4">
                    {selectedRecipe.instructions.map((step, i) => (
                      <div key={i} className="flex">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 font-bold flex items-center justify-center mr-4 text-sm mt-0.5">
                          {i + 1}
                        </div>
                        <p className="text-slate-600 leading-relaxed">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Chef Chat */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-3xl shadow-lg border border-emerald-100 h-[600px] flex flex-col sticky top-24 overflow-hidden">
                <div className="p-4 bg-emerald-600 text-white">
                  <h3 className="font-bold flex items-center">
                    <span className="text-2xl mr-2">👨‍🍳</span> Chef Assistant
                  </h3>
                  <p className="text-emerald-100 text-xs mt-1">Dúvidas? Substituições? Pergunte!</p>
                </div>

                <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-slate-50">
                  {chatMessages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`
                        max-w-[85%] rounded-2xl p-3 text-sm
                        ${msg.role === 'user'
                          ? 'bg-emerald-600 text-white rounded-tr-none'
                          : 'bg-white text-slate-700 shadow-sm border border-slate-100 rounded-tl-none'}
                      `}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                <div className="p-3 bg-white border-t border-slate-100">
                  <div className="flex items-center bg-slate-100 rounded-full px-4 py-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Ex: Pode trocar leite por água?"
                      className="bg-transparent flex-grow outline-none text-sm text-slate-700 placeholder-slate-400"
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={!chatInput.trim()}
                      className="ml-2 w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center text-white hover:bg-emerald-600 disabled:opacity-50 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="py-6 text-center text-slate-400 text-xs">
        <p>&copy; 2024 NutriSnap AI. Powered by Google Gemini.</p>
      </footer>
    </div>
  );
};

export default App;