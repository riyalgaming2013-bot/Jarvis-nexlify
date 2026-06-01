
import React, { useState, useEffect } from 'react';
import { Gamepad2, ArrowLeft, Zap, Bot, MessageSquare, Send, Trophy, Cpu } from 'lucide-react';
import FlappyBird from './FlappyBird';
import ChessGame from './ChessGame';

interface GamePortalProps {
  onBack: () => void;
}

const GamePortal: React.FC<GamePortalProps> = ({ onBack }) => {
  const [activeGame, setActiveGame] = useState<'none' | 'flappy' | 'chess'>('none');
  const [agiEnabled, setAgiEnabled] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [gameLogs, setGameLogs] = useState<{role: 'user' | 'agi', text: string}[]>([]);
  const [agiShouldPlay, setAgiShouldPlay] = useState(false);

  const speak = (text: string) => {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    let hiVoice = voices.find(v => v.lang.startsWith('hi'));
    if (hiVoice) utt.voice = hiVoice;
    window.speechSynthesis.speak(utt);
  };

  const handleToggleAgi = () => {
    const newState = !agiEnabled;
    setAgiEnabled(newState);
    if (newState) {
      // MANDATORY TEXT AS PER USER REQUEST
      const msg = "I am powerful game agi made by yash";
      setGameLogs(prev => [...prev, { role: 'agi', text: msg }]);
      speak(msg);
    } else {
      setAgiShouldPlay(false);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userText = chatInput.toLowerCase();
    setGameLogs(prev => [...prev, { role: 'user', text: chatInput }]);
    
    if (agiEnabled) {
      if (userText.includes('tu khel') || userText.includes('agi play') || userText.includes('start playing') || userText.includes('help')) {
        setAgiShouldPlay(true);
        const resp = "Theek hai sir, main game control sambhaal raha hoon. Dekhiye Yash sir ka kamaal!";
        setGameLogs(prev => [...prev, { role: 'agi', text: resp }]);
        speak(resp);
      } else {
        const resp = "Main taiyaar hoon sir. Kya aap chahte hain ki main game khelun ya strategy bataun?";
        setGameLogs(prev => [...prev, { role: 'agi', text: resp }]);
        speak(resp);
      }
    } else {
      setGameLogs(prev => [...prev, { role: 'agi', text: "Pehle Game AGI ko ON kijiye sir." }]);
      speak("Pehle Game AGI ko ON kijiye sir.");
    }
    setChatInput('');
  };

  return (
    <div className="fixed inset-0 bg-[#000000] z-50 flex flex-col overflow-hidden text-gray-100">
      <header className="px-8 py-6 border-b border-pink-500/20 bg-black/80 backdrop-blur-3xl flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-3 text-pink-500 hover:text-pink-400 transition-all group active:scale-95">
          <ArrowLeft size={24} className="group-hover:-translate-x-1 transition-transform" /> 
          <span className="font-tech font-black tracking-widest text-lg">EXIT_ARCADE</span>
        </button>
        <div className="flex items-center gap-6">
            <div className={`flex items-center gap-3 px-6 py-3 rounded-2xl border transition-all duration-500 ${agiEnabled ? 'border-pink-500 bg-pink-500/10 shadow-[0_0_20px_rgba(236,72,153,0.3)]' : 'border-gray-800 bg-white/5'}`}>
                <Bot size={22} className={agiEnabled ? 'text-pink-500 animate-pulse' : 'text-gray-600'} />
                <span className="text-xs font-tech font-black tracking-[0.2em]">AGI_SYSTEM: {agiEnabled ? 'ACTIVE' : 'OFFLINE'}</span>
                <button 
                    onClick={handleToggleAgi}
                    className={`ml-3 w-12 h-6 rounded-full relative transition-all duration-500 ${agiEnabled ? 'bg-pink-600 shadow-[0_0_15px_rgba(236,72,153,0.5)]' : 'bg-gray-700'}`}
                >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-500 ${agiEnabled ? 'left-7' : 'left-1'}`} />
                </button>
            </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row p-8 gap-8 overflow-hidden">
        <div className="flex-[2] bg-gradient-to-br from-gray-900/40 to-black rounded-[3.5rem] border border-white/5 p-6 relative overflow-hidden shadow-[0_30px_100px_rgba(0,0,0,0.8)] flex items-center justify-center">
            {activeGame === 'none' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 w-full max-w-4xl px-4 animate-[fadeIn_0.5s_ease-out]">
                    <button 
                        onClick={() => setActiveGame('flappy')}
                        className="bg-black/60 border border-white/10 p-12 rounded-[3rem] flex flex-col items-center hover:scale-105 transition-all group shadow-2xl relative overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-blue-500/5 group-hover:bg-blue-500/10 transition-colors"></div>
                        <div className="w-24 h-24 bg-blue-500/20 rounded-[2rem] flex items-center justify-center mb-8 text-blue-400 shadow-xl group-hover:rotate-12 transition-transform">
                            <Zap size={48} />
                        </div>
                        <h2 className="text-3xl font-tech font-black mb-3 tracking-widest text-white">FLAPPY_NEURAL</h2>
                        <p className="text-xs text-gray-500 text-center font-code tracking-widest">MASTER SCORE: 99,999+</p>
                    </button>
                    <button 
                        onClick={() => setActiveGame('chess')}
                        className="bg-black/60 border border-white/10 p-12 rounded-[3rem] flex flex-col items-center hover:scale-105 transition-all group shadow-2xl relative overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-purple-500/5 group-hover:bg-purple-500/10 transition-colors"></div>
                        <div className="w-24 h-24 bg-purple-500/20 rounded-[2rem] flex items-center justify-center mb-8 text-purple-400 shadow-xl group-hover:-rotate-12 transition-transform">
                            <Trophy size={48} />
                        </div>
                        <h2 className="text-3xl font-tech font-black mb-3 tracking-widest text-white">QUANTUM_CHESS</h2>
                        <p className="text-xs text-gray-500 text-center font-code tracking-widest">BEAT_GM_V8.4 ENGINE</p>
                    </button>
                </div>
            )}

            {activeGame === 'flappy' && (
                <div className="w-full h-full flex flex-col items-center animate-[fadeIn_0.3s_ease-out]">
                    <button onClick={() => { setActiveGame('none'); setAgiShouldPlay(false); }} className="absolute top-6 left-6 p-3 text-gray-500 hover:text-white bg-white/5 rounded-2xl transition-all"><ArrowLeft size={24} /></button>
                    <FlappyBird agiMode={agiEnabled && agiShouldPlay} />
                </div>
            )}

            {activeGame === 'chess' && (
                <div className="w-full h-full flex flex-col items-center animate-[fadeIn_0.3s_ease-out]">
                     <button onClick={() => { setActiveGame('none'); setAgiShouldPlay(false); }} className="absolute top-6 left-6 p-3 text-gray-500 hover:text-white bg-white/5 rounded-2xl transition-all"><ArrowLeft size={24} /></button>
                     <ChessGame agiMode={agiEnabled && agiShouldPlay} />
                </div>
            )}
        </div>

        <div className="flex-1 bg-black/80 border border-white/10 rounded-[3.5rem] flex flex-col overflow-hidden shadow-2xl">
            <div className="bg-pink-900/10 p-6 border-b border-white/5 flex items-center gap-4">
                <div className="w-12 h-12 bg-pink-600/20 border border-pink-500/30 rounded-2xl flex items-center justify-center shadow-lg">
                    <Cpu size={24} className="text-pink-500 animate-pulse" />
                </div>
                <div>
                    <h3 className="font-tech text-sm font-black tracking-[0.3em] text-pink-400">AGI_ASSIST_CORE</h3>
                    <p className="text-[10px] text-gray-600 font-code font-bold">MODE: STRATEGIC_ANALYSIS</p>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
                {gameLogs.map((log, i) => (
                    <div key={i} className={`flex ${log.role === 'user' ? 'justify-end' : 'justify-start'} animate-[fadeIn_0.2s_ease-out]`}>
                        <div className={`max-w-[85%] p-4 rounded-3xl text-sm font-medium leading-relaxed ${log.role === 'user' ? 'bg-gray-800 text-gray-100 rounded-tr-none' : 'bg-gradient-to-br from-pink-900/30 to-black text-pink-50 border border-pink-500/20 rounded-tl-none shadow-xl'}`}>
                            {log.text}
                        </div>
                    </div>
                ))}
            </div>

            <form onSubmit={handleSendMessage} className="p-6 border-t border-white/5 bg-black/60">
                <div className="flex gap-3">
                    <input 
                        type="text" 
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Type command for AGI..."
                        className="flex-1 bg-gray-900/50 border border-white/5 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-pink-500/50 transition-all placeholder:text-gray-700"
                    />
                    <button className="bg-pink-600 p-4 rounded-2xl text-white hover:bg-pink-500 transition-all shadow-xl active:scale-95">
                        <Send size={24} />
                    </button>
                </div>
            </form>
        </div>
      </main>
    </div>
  );
};

export default GamePortal;
