import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Settings, 
  Play, 
  CheckCircle2, 
  XCircle, 
  RefreshCcw, 
  BrainCircuit,
  ChevronRight,
  Loader2,
  Trophy,
  History
} from 'lucide-react';

// --- Configurações da API ---
const apiKey = ""; // A chave será injetada pelo ambiente
const GEMINI_MODEL = "gemini-2.5-flash-preview-09-2025";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

// --- Prompt System (Baseado nos PDFs da UniSales) ---
const SYSTEM_PROMPT = `
Você é um professor tutor especializado em Front-end da UniSales, focado no curso de Sistemas de Informação. 
Sua tarefa é gerar questões de múltipla escolha para a "Prova 1" da disciplina "Projeto de Website Institucional".

Contexto do Plano de Ensino:
- HTML: Elementos HTML5, tags semânticas, atributos (id, class), hierarquia, formulários, hyperlinks, verbos HTTP.
- CSS: Sintaxe, seletores, box model, posicionamento (relative, absolute, fixed), dimensões, Flexbox, Grid, pseudo-classes, efeitos.
- JavaScript: Variáveis (let, const), operadores, funções, condicionais, loops, manipulação de DOM (querySelector, addEventListener), ES6+ features, JSON, Fetch API.

REGRAS:
1. Gere exatamente a quantidade de questões solicitada.
2. Cada questão deve ter 4 opções (A, B, C, D).
3. Nível de dificuldade deve ser estritamente respeitado (Básico, Intermediário ou Avançado).
4. O formato de saída DEVE ser um JSON válido.

JSON Schema:
{
  "questions": [
    {
      "id": number,
      "text": "string",
      "options": ["string", "string", "string", "string"],
      "correctIndex": number (0-3),
      "explanation": "string (breve explicação técnica)"
    }
  ]
}
`;

export default function App() {
  const [step, setStep] = useState('home'); // home, loading, quiz, results
  const [config, setConfig] = useState({
    subject: 'Misto',
    difficulty: 'Intermediário',
    count: 10
  });
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { questionId: selectedIndex }
  const [loadingStatus, setLoadingStatus] = useState('');
  const [history, setHistory] = useState([]);

  // --- Função para chamar a IA ---
  const generateQuestions = async () => {
    setStep('loading');
    setLoadingStatus('Conectando ao cérebro da IA...');
    
    const userPrompt = `Gere ${config.count} questões de nível ${config.difficulty} sobre o tema: ${config.subject}. Foque nos tópicos do plano de aprendizagem da UniSales.`;

    const payload = {
      contents: [{ parts: [{ text: userPrompt }] }],
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      generationConfig: {
        responseMimeType: "application/json"
      }
    };

    let retries = 0;
    const maxRetries = 5;
    
    const fetchWithRetry = async (delay) => {
      try {
        const response = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        
        if (!response.ok) throw new Error('Falha na API');
        
        const data = await response.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        return JSON.parse(rawText).questions;
      } catch (err) {
        if (retries < maxRetries) {
          retries++;
          setLoadingStatus(`Tentando novamente (${retries}/${maxRetries})...`);
          await new Promise(res => setTimeout(res, delay));
          return fetchWithRetry(delay * 2);
        }
        throw err;
      }
    };

    try {
      const qs = await fetchWithRetry(1000);
      setQuestions(qs);
      setStep('quiz');
      setCurrentIndex(0);
      setAnswers({});
    } catch (error) {
      console.error(error);
      alert("Erro ao gerar questões. Verifique sua conexão ou tente novamente.");
      setStep('home');
    }
  };

  const handleSelectOption = (index) => {
    if (answers[currentIndex] !== undefined) return;
    setAnswers({ ...answers, [currentIndex]: index });
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setStep('results');
      const score = Object.entries(answers).reduce((acc, [idx, ansIdx]) => {
        return acc + (questions[idx].correctIndex === ansIdx ? 1 : 0);
      }, 0);
      setHistory([{ date: new Date().toLocaleString(), score, total: questions.length, config: { ...config } }, ...history]);
    }
  };

  // --- UI Components ---

  const Home = () => (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header className="text-center space-y-2">
        <div className="inline-flex items-center justify-center p-3 bg-blue-100 dark:bg-blue-900 rounded-2xl mb-4">
          <BrainCircuit className="w-10 h-10 text-blue-600 dark:text-blue-300" />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          UniSales Quiz AI
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          Prepare-se para a Prova 1 de Front-End com questões personalizadas.
        </p>
      </header>

      <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-700 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold flex items-center gap-2">
              <BookOpen className="w-4 h-4" /> Matéria
            </label>
            <select 
              className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              value={config.subject}
              onChange={(e) => setConfig({...config, subject: e.target.value})}
            >
              <option>HTML</option>
              <option>CSS</option>
              <option>JavaScript</option>
              <option>Misto</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold flex items-center gap-2">
              <Settings className="w-4 h-4" /> Dificuldade
            </label>
            <select 
              className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              value={config.difficulty}
              onChange={(e) => setConfig({...config, difficulty: e.target.value})}
            >
              <option>Básico</option>
              <option>Intermediário</option>
              <option>Avançado</option>
            </select>
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-semibold">Quantidade de Questões</label>
            <div className="flex gap-4">
              {[5, 10, 15].map(n => (
                <button
                  key={n}
                  onClick={() => setConfig({...config, count: n})}
                  className={`flex-1 py-3 rounded-xl font-bold transition-all ${
                    config.count === n 
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
                      : 'bg-slate-100 dark:bg-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button 
          onClick={generateQuestions}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 text-lg shadow-xl shadow-blue-200 dark:shadow-none transition-transform active:scale-95"
        >
          <Play className="w-5 h-5 fill-current" /> Gerar Simulado
        </button>
      </div>

      {history.length > 0 && (
        <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-slate-200 dark:border-slate-700">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
            <History className="w-5 h-5" /> Histórico Recente
          </h2>
          <div className="space-y-3">
            {history.slice(0, 3).map((h, i) => (
              <div key={i} className="flex justify-between items-center text-sm bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                <span>{h.config.subject} ({h.config.difficulty})</span>
                <span className="font-mono font-bold text-blue-600">{h.score}/{h.total}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const Quiz = () => {
    const q = questions[currentIndex];
    const userAns = answers[currentIndex];
    const isAnswered = userAns !== undefined;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
          <div className="space-y-1">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Questão {currentIndex + 1} de {questions.length}</span>
            <div className="w-48 h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-500 transition-all duration-300" 
                style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>
          <div className="text-right">
            <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-full text-xs font-bold">
              {config.difficulty}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-700 space-y-8">
          <h2 className="text-xl md:text-2xl font-bold leading-tight text-slate-800 dark:text-slate-100">
            {q.text}
          </h2>

          <div className="grid grid-cols-1 gap-4">
            {q.options.map((opt, i) => {
              let style = "border-slate-200 dark:border-slate-700 hover:border-blue-400";
              let icon = null;

              if (isAnswered) {
                if (i === q.correctIndex) {
                  style = "border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300";
                  icon = <CheckCircle2 className="w-5 h-5" />;
                } else if (i === userAns) {
                  style = "border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300";
                  icon = <XCircle className="w-5 h-5" />;
                } else {
                  style = "opacity-50 border-slate-200 dark:border-slate-700";
                }
              }

              return (
                <button
                  key={i}
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(i)}
                  className={`group relative flex items-center justify-between p-5 rounded-2xl border-2 text-left transition-all duration-200 ${style} ${!isAnswered && 'hover:translate-x-1 active:scale-95'}`}
                >
                  <span className="font-medium pr-8">{opt}</span>
                  {icon}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div className="animate-in slide-in-from-top-4 duration-300 bg-blue-50 dark:bg-blue-900/20 p-6 rounded-2xl border border-blue-100 dark:border-blue-800">
              <p className="text-sm leading-relaxed">
                <span className="font-bold text-blue-700 dark:text-blue-300 block mb-1">Explicação:</span>
                {q.explanation}
              </p>
            </div>
          )}

          <div className="flex justify-end pt-4">
            <button
              onClick={nextQuestion}
              disabled={!isAnswered}
              className={`flex items-center gap-2 px-8 py-4 rounded-xl font-bold transition-all ${
                isAnswered 
                  ? 'bg-slate-900 text-white hover:bg-black dark:bg-white dark:text-black' 
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {currentIndex === questions.length - 1 ? 'Finalizar' : 'Próxima'}
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const Results = () => {
    const score = Object.entries(answers).reduce((acc, [idx, ansIdx]) => {
      return acc + (questions[idx].correctIndex === ansIdx ? 1 : 0);
    }, 0);
    const percentage = Math.round((score / questions.length) * 100);

    return (
      <div className="max-w-2xl mx-auto text-center space-y-8 animate-in zoom-in-95 duration-500">
        <div className="relative inline-block">
          <div className="absolute inset-0 bg-blue-500 blur-3xl opacity-20 rounded-full" />
          <div className="relative bg-white dark:bg-slate-800 p-12 rounded-full border-8 border-blue-500 shadow-2xl inline-flex items-center justify-center w-64 h-64">
            <div>
              <div className="text-6xl font-black text-slate-900 dark:text-white leading-none">{percentage}%</div>
              <div className="text-sm font-bold text-slate-500 mt-2 uppercase tracking-widest">Aproveitamento</div>
            </div>
          </div>
          <Trophy className="absolute -top-4 -right-4 w-16 h-16 text-yellow-500 drop-shadow-lg" />
        </div>

        <div className="space-y-4">
          <h2 className="text-3xl font-extrabold">
            {percentage >= 70 ? 'Parabéns, Futuro Dev! 🎉' : 'Quase lá! Vamos revisar? 📚'}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Você acertou <strong>{score}</strong> de <strong>{questions.length}</strong> questões de <strong>{config.subject}</strong> no nível <strong>{config.difficulty}</strong>.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button 
            onClick={() => setStep('home')}
            className="flex items-center justify-center gap-2 px-8 py-4 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 rounded-2xl font-bold transition-all"
          >
            <RefreshCcw className="w-5 h-5" /> Início
          </button>
          <button 
            onClick={generateQuestions}
            className="flex items-center justify-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold shadow-lg shadow-blue-200 dark:shadow-none transition-all"
          >
            Refazer este Desafio
          </button>
        </div>
      </div>
    );
  };

  const Loading = () => (
    <div className="flex flex-col items-center justify-center min-h-[400px] space-y-6">
      <div className="relative">
        <Loader2 className="w-16 h-16 text-blue-600 animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-ping" />
        </div>
      </div>
      <div className="text-center space-y-2">
        <p className="text-xl font-bold animate-pulse">{loadingStatus}</p>
        <p className="text-sm text-slate-500">Isso pode levar alguns segundos enquanto o Gemini pensa...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-12 font-sans selection:bg-blue-200 selection:text-blue-900">
      <div className="max-w-5xl mx-auto">
        {step === 'home' && <Home />}
        {step === 'loading' && <Loading />}
        {step === 'quiz' && <Quiz />}
        {step === 'results' && <Results />}
      </div>
      
      <footer className="mt-12 text-center text-xs text-slate-400 font-medium">
        Desenvolvido para alunos UniSales • Baseado no Plano de Ensino 2026/1
      </footer>
    </div>
  );
}