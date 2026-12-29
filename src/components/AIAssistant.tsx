import React, { useState } from 'react';
import { Sparkles, Bot, User, CornerDownLeft, RotateCcw } from 'lucide-react';
import { WeatherData } from '../utils/weatherApi';
import { AIMessage, generateWeatherAdvice } from '../utils/aiAssistant';

interface AIAssistantProps {
  weather: WeatherData | null;
}

export const AIAssistant: React.FC<AIAssistantProps> = ({ weather }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AIMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Bonjour ! Je suis votre conseiller météo Atmosphere. Je prends en compte la météo en temps réel à ${
        weather?.cityName ?? 'Tunis'
      } (${weather?.temperature ?? 22}°C, ${
        weather?.weatherDescription ?? 'temps clair'
      }) pour vous guider. Que souhaitez-vous savoir ?`,
      timestamp: 'À l’instant',
      suggestions: [
        'Faut-il un parapluie aujourd’hui ?',
        'Quelle tenue me recommandes-tu ?',
        'Conditions pour courir ou faire du vélo ?',
        'Temps propice pour un barbecue ?',
      ],
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = (textToSend?: string) => {
    const q = textToSend || input;
    if (!q.trim()) return;

    const userMsg: AIMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: q.trim(),
      timestamp: 'À l’instant',
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const response = generateWeatherAdvice(q, weather);
      const assistantMsg: AIMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: response,
        timestamp: 'À l’instant',
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setIsTyping(false);
    }, 450);
  };

  const handleReset = () => {
    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: `Conversation réinitialisée pour ${weather?.cityName ?? 'Tunis'}. Posez votre question ou cliquez sur une suggestion ci-dessous :`,
        timestamp: 'À l’instant',
        suggestions: [
          'Faut-il un parapluie ?',
          'Comment s’habiller aujourd’hui ?',
          'Puis-je organiser une sortie en plein air ?',
        ],
      },
    ]);
  };

  return (
    <section id="assistant" className="py-20 relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Explanatory Column */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400 font-mono">
              <Sparkles className="w-4 h-4" />
              <span>Intelligence Atmosphérique</span>
            </div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-display font-extrabold text-[#0c1e38] dark:text-slate-100 tracking-tight">
              Un assistant IA qui répond à vos vrais besoins
            </h2>
            <p className="mt-4 text-slate-700 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
              Fini les graphiques indéchiffrables. Demandez simplement :{' '}
              <span className="text-sky-700 dark:text-sky-300 font-semibold">
                « Dois-je prendre un manteau chaud ? »
              </span>{' '}
              ou{' '}
              <span className="text-sky-700 dark:text-sky-300 font-semibold">
                « Le vent est-il trop fort pour faire du vélo ? »
              </span>
              .
            </p>

            <div className="mt-6 space-y-3">
              <div className="p-3.5 rounded-2xl glass-card flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-sky-500/15 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </div>
                <div>
                  <h4 className="font-display font-bold text-[#0c1e38] dark:text-slate-100 text-xs">
                    Analyse des données brutes
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Température ressentie, probabilité d’averse, rafales et indice UV.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl glass-card flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-sky-500/15 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </div>
                <div>
                  <h4 className="font-display font-bold text-[#0c1e38] dark:text-slate-100 text-xs">
                    Conseils pratiques personnalisés
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Suggestions de tenue vestimentaire et validation d’activités extérieures.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Chat Glass Window */}
          <div className="lg:col-span-7">
            <div className="glass-panel rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col h-[520px]">
              {/* Chat Header */}
              <div className="p-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-100/90 dark:bg-slate-900/40">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center shadow-md shadow-sky-500/20">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-[#0c1e38] dark:text-slate-100 text-sm">
                      Assistant Atmosphere
                    </h3>
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse" />
                      <span>
                        Connecté · {weather?.cityName ?? 'Tunis'} ({weather?.temperature ?? 22}°C)
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleReset}
                  className="p-2 rounded-xl hover:bg-slate-200/80 dark:hover:bg-white/10 text-slate-600 dark:text-slate-400 hover:text-[#0c1e38] dark:hover:text-white transition-colors cursor-pointer"
                  title="Réinitialiser la conversation"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* Chat Messages Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 scrollbar-thin">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex items-start gap-3 ${
                      m.sender === 'user' ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0 ${
                        m.sender === 'user'
                          ? 'bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950 font-bold'
                          : 'bg-sky-100 dark:bg-white/10 text-sky-700 dark:text-sky-300'
                      }`}
                    >
                      {m.sender === 'user' ? (
                        <User className="w-4 h-4" />
                      ) : (
                        <Bot className="w-4 h-4" />
                      )}
                    </div>

                    <div
                      className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                        m.sender === 'user'
                          ? 'bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950 font-medium shadow-md'
                          : 'bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <p>{m.text}</p>

                      {/* Quick click suggestions if provided */}
                      {m.suggestions && m.suggestions.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap gap-1.5">
                          {m.suggestions.map((s, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleSend(s)}
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-sky-500/15 hover:bg-sky-50 dark:hover:bg-sky-500/25 border border-sky-300/80 dark:border-sky-400/30 text-sky-800 dark:text-sky-200 text-xs font-medium text-left transition-colors cursor-pointer"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-sky-100 dark:bg-white/10 text-sky-700 dark:text-sky-300 flex items-center justify-center">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 px-4 py-3 rounded-2xl flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-sky-500 dark:bg-sky-400 animate-bounce" />
                      <span className="w-2 h-2 rounded-full bg-sky-500 dark:bg-sky-400 animate-bounce delay-100" />
                      <span className="w-2 h-2 rounded-full bg-sky-500 dark:bg-sky-400 animate-bounce delay-200" />
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Input Bar */}
              <div className="p-3.5 border-t border-slate-200 dark:border-white/10 bg-slate-100/90 dark:bg-slate-900/40">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Posez votre question (ex. Faut-il une veste ce soir ?)..."
                    className="flex-1 h-11 px-4 rounded-xl bg-white dark:bg-white/5 border border-slate-300/80 dark:border-white/10 text-xs sm:text-sm text-[#0c1e38] dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400/50 focus:ring-1 focus:ring-sky-400/30 transition-all"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    className="h-11 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 dark:bg-sky-400 dark:hover:bg-sky-300 disabled:opacity-40 text-white dark:text-slate-950 font-semibold text-xs sm:text-sm transition-all flex items-center gap-1.5 shrink-0 shadow-md shadow-sky-500/20 cursor-pointer"
                  >
                    <span>Envoyer</span>
                    <CornerDownLeft className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
