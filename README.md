# NutriSnap AI 🍳

Um assistente de culinária inteligente que usa IA para identificar ingredientes através de fotos e sugerir receitas personalizadas.

## 🌟 Funcionalidades

- 📸 **Reconhecimento de Ingredientes**: Tire uma foto da sua geladeira ou despensa
- 🍳 **Geração de Receitas com IA**: Receba 3 sugestões criativas baseadas nos seus ingredientes
- 🔊 **Áudio das Instruções**: Ouça o passo a passo enquanto cozinha
- 💬 **Chat com Chef Assistant**: Tire dúvidas e peça substituições
- 📊 **Informações Nutricionais**: Veja calorias, proteínas e carboidratos

## 🛠️ Tech Stack

- **Frontend**: React 19 + TypeScript + Vite
- **Backend**: Netlify Serverless Functions
- **IA**: Google Gemini API (Vision, Chat, TTS, Search)
- **Deploy**: Netlify

## 🚀 Setup Local

### 1. Instalar Dependências

```bash
npm install
```

### 2. Obter API Key do Google Gemini

1. Acesse [Google AI Studio](https://aistudio.google.com/apikey)
2. Faça login com sua conta Google
3. Clique em "Get API Key" ou "Create API Key"
4. Copie a chave gerada

### 3. Configurar Variáveis de Ambiente

```bash
# Copie o arquivo de exemplo
cp .env.example .env

# Edite o arquivo .env e adicione sua chave
# .env
API_KEY=sua_chave_google_gemini_aqui
```

### 4. Instalar Netlify CLI (necessário para rodar as funções localmente)

```bash
npm install -g netlify-cli
```

### 5. Rodar Localmente

```bash
# Com Netlify CLI (recomendado - inclui as funções serverless)
npm run dev:netlify

# OU apenas o frontend (sem as funções - não funcionará completamente)
npm run dev
```

Acesse: `http://localhost:8888` (com Netlify CLI)

## 📦 Deploy no Netlify

### Opção 1: Deploy via GitHub (Recomendado)

1. **Suba seu código para o GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin seu-repositorio-github
   git push -u origin main
   ```

2. **Conecte ao Netlify**
   - Acesse [Netlify](https://app.netlify.com)
   - Clique em "Add new site" → "Import an existing project"
   - Conecte sua conta do GitHub
   - Selecione seu repositório
   - Configure:
     - **Build command**: `npm run build`
     - **Publish directory**: `dist`
   - Clique em "Deploy"

3. **Adicionar Variável de Ambiente**
   - No dashboard do Netlify, vá em:
     - **Site Configuration** → **Environment Variables**
   - Clique em "Add a variable"
   - Nome: `API_KEY`
   - Valor: sua chave do Google Gemini
   - Clique em "Create variable"

4. **Redeployar** (se necessário)
   - Vá em **Deploys** → **Trigger deploy** → **Deploy site**

### Opção 2: Deploy via Netlify CLI

```bash
# Login no Netlify
netlify login

# Deploy
netlify deploy --prod
```

## 🔒 Segurança

- ✅ API Keys são armazenadas de forma segura no servidor (Netlify Functions)
- ✅ Nunca exponha sua API key no código frontend
- ✅ Arquivos `.env` estão no `.gitignore` e não devem ser commitados
- ✅ Configure a API key nas variáveis de ambiente do Netlify, não no código

## 📁 Estrutura do Projeto

```
nutrisnap-ai/
├── netlify/
│   └── functions/          # Funções serverless
│       ├── identify-ingredients.ts
│       ├── generate-recipes.ts
│       ├── text-to-speech.ts
│       └── chat-chef.ts
├── services/
│   └── apiService.ts       # Serviço que chama as funções
├── components/             # Componentes React
├── App.tsx                 # App principal
├── netlify.toml           # Configuração do Netlify
├── .env.example           # Exemplo de variáveis de ambiente
└── package.json
```

## 🧪 Testar a Aplicação

1. **Upload de Imagem**: Tire ou faça upload de uma foto com ingredientes
2. **Verificar Ingredientes**: Confirme que a IA identificou corretamente
3. **Escolher Receita**: Selecione uma das 3 receitas sugeridas
4. **Testar TTS**: Clique em "Ouvir Passo a Passo"
5. **Testar Chat**: Faça perguntas como "Posso trocar leite por água?"

## 🐛 Troubleshooting

### Erro: "API_KEY not configured"
- Verifique se criou o arquivo `.env` com a chave correta localmente
- No Netlify, verifique se adicionou a variável de ambiente

### Funções não funcionam localmente
- Certifique-se de estar usando `npm run dev:netlify` ao invés de `npm run dev`
- Verifique se instalou o Netlify CLI: `npm install -g netlify-cli`

### Erro ao gerar receitas
- Verifique se sua API key do Google Gemini é válida
- Confira se não atingiu o limite de requisições da API

## 📝 Licença

MIT
