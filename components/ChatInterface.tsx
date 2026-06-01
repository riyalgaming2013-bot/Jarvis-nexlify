
import React, { useEffect, useRef, useState } from 'react';
import { ChatMessage } from '../types';
import { Bot, User, Send, Trash2, Zap } from 'lucide-react';

interface ChatInterfaceProps {
  messages: ChatMessage[];
  onSendMessage?: (text: string) => void;
  onClearMessages?: () => void;
  disabled?: boolean;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, onSendMessage, onClearMessages, disabled }) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [inputText, setInputText] = useState('');

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim() && onSendMessage) {
      onSendMessage(inputText);
      setInputText('');
    }
  };

  return (
    <div className="flex flex-col h-full bg-black/40 backdrop-blur-3xl border border-white/5 rounded-[1.5rem] overflow-hidden shadow-2xl relative">
      {/* HUD Header */}
      <div className="bg-white/5 px-5 py-3 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-1.5 h-1.5 rounded-full ${disabled ? 'bg-gray-700' : 'bg-pink-500 animate-pulse shadow-[0_0_8px_#ec4899]'}`} />
          <span className="font-tech text-[10px] font-black text-white tracking-[0.3em] uppercase opacity-70">NEURAL_FEED</span>
        </div>
        {messages.length > 0 && (
          <button onClick={onClearMessages} className="text-gray-600 hover:text-red-500 transition-colors p-1 hover:bg-white/5 rounded-lg">
            <Trash2 size={14} />
          </button>
        )}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 scroll-smooth custom-scrollbar">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3 opacity-5">
             <Bot size={48} />
             <p className="font-code text-[10px] tracking-[0.2em] uppercase font-black italic">Awaiting Sequence...</p>
          </div>
        )}
        
        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 shadow-lg ${
              msg.role === 'ai' ? 'bg-pink-600 text-white' : 'bg-gray-800 text-gray-400'
            }`}>
              {msg.role === 'ai' ? <Bot size={14} /> : <User size={14} />}
            </div>

            <div className={`flex flex-col max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`px-3.5 py-2.5 rounded-xl text-[12px] font-medium leading-relaxed shadow-xl transition-all duration-300 ${
                msg.role === 'ai'
                  ? 'bg-gradient-to-br from-pink-900/20 to-black text-pink-50 border border-pink-500/10 rounded-tl-none'
                  : 'bg-gray-900/60 text-gray-100 border border-white/5 rounded-tr-none'
              }`}>
                {msg.text}
                {!msg.isFinal && msg.role === 'ai' && <span className="inline-block w-1 h-3 ml-2 bg-pink-500 animate-pulse rounded-full shadow-pink-500"/>}
              </div>
              <span className="text-[7px] text-gray-600 mt-1 font-code uppercase tracking-[0.2em] font-bold">
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Futuristic Input Dock - MEDIUM SIZE */}
      <div className="p-3.5 bg-black/40 border-t border-white/5 backdrop-blur-3xl">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input 
            type="text" 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={disabled ? "OFFLINE..." : "Direct Neural Command..."}
            disabled={disabled}
            className="flex-1 bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-xs text-gray-200 focus:outline-none focus:border-pink-500/30 transition-all disabled:opacity-30 placeholder:text-gray-700"
          />
          <button 
            type="submit" 
            disabled={disabled || !inputText.trim()}
            className="bg-pink-600 text-white px-4 rounded-xl hover:bg-pink-500 disabled:opacity-30 transition-all shadow-xl active:scale-95"
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;
