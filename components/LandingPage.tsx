
import React, { useState, useEffect } from 'react';
import { Power, Cpu, Fingerprint, Code, Zap, Globe, Gamepad2, Activity, ShieldCheck, Scan, Target, BrainCircuit, Shield, Command } from 'lucide-react';

interface LandingPageProps {
  onEnter: () => void;
  onGameEnter: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onEnter, onGameEnter }) => {
  const [isExiting, setIsExiting] = useState(false);
  const [bootProgress, setBootProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setBootProgress(prev => (prev < 100 ? prev + 1 : 100));
    }, 12);
    return () => clearInterval(interval);
  }, []);

  const handleAction = (callback: () => void) => {
    setIsExiting(true);
    setTimeout(() => callback(), 600);
  };

  return (
    <div className={`fixed inset-0 bg-[#020202] flex flex-col items-center overflow-hidden z-50 transition-all duration-700 ${isExiting ? 'opacity-0 scale-110 blur-3xl' : 'opacity-100 scale-100'}`}>
      
      {/* PROFESSIONAL CINEMATIC BACKDROP */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(236,72,153,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(236,72,153,0.02)_1px,transparent_1px)] bg-[size:40px_40px] opacity-20"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[100%] h-[100%] bg-[radial-gradient(circle,rgba(236,72,153,0.08)_0%,transparent_70%)] animate-pulse"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#020202_90%)]"></div>
      </div>

      <div className="relative z-20 w-full max-w-6xl mx-auto px-6 py-8 flex flex-col items-center min-h-screen justify-center">
        
        {/* HUD TELEMETRY BAR */}
        <div className="absolute top-6 w-full max-w-5xl px-8 flex justify-between items-center opacity-60">
            <div className="flex items-center gap-2 text-[9px] font-tech tracking-[0.4em] text-pink-500 uppercase font-black">
                <Shield size={12} className="animate-pulse" /> SEC_LAYER: ALPHA_9
            </div>
            <div className="flex items-center gap-2 text-[9px] font-tech tracking-[0.4em] text-pink-500 uppercase font-black">
                CORE_BOOT: {bootProgress}% <Activity size={12} className="text-pink-400" />
            </div>
        </div>

        {/* JARVIS CORE - MULTI-LAYERED ROTATION */}
        <div className="relative mb-8 group cursor-pointer" onClick={() => handleAction(onEnter)}>
           <div className="absolute inset-[-60px] border border-pink-500/10 rounded-full animate-[spin_40s_linear_infinite]"></div>
           <div className="absolute inset-[-40px] border-2 border-dashed border-pink-500/20 rounded-full animate-[spin_20s_linear_infinite_reverse]"></div>
           <div className="absolute inset-[-20px] border border-pink-500/30 rounded-full blur-[2px] animate-[pulse_4s_ease-in-out_infinite]"></div>
           
           <div className="w-48 h-48 md:w-56 md:h-56 bg-black border-[1px] border-white/5 rounded-full flex flex-col items-center justify-center shadow-[0_0_100px_rgba(236,72,153,0.15)] relative transition-all duration-700 group-hover:shadow-[0_0_150px_rgba(236,72,153,0.4)] group-hover:border-pink-500/40">
              <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(236,72,153,0.2)_0%,transparent_70%)] opacity-40 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative z-30 flex flex-col items-center">
                 <Command size={64} className="text-pink-500 animate-[pulse_2s_ease-in-out_infinite] mb-2 drop-shadow-[0_0_15px_rgba(236,72,153,0.8)]" />
                 <div className="font-tech text-[10px] tracking-[0.6em] text-pink-400 font-black uppercase">CORE_INIT</div>
              </div>
           </div>
        </div>

        {/* TYPOGRAPHY */}
        <div className="text-center space-y-4 mb-10 px-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pink-500/5 border border-pink-500/10 text-pink-400 text-[9px] font-tech font-black tracking-[0.5em] uppercase backdrop-blur-xl shadow-inner">
                <Target size={12} className="text-pink-500" /> DESIGNED BY YASH // CODE FREE MOBILE
            </div>
            
            <h1 className="text-5xl md:text-8xl font-tech font-black text-white tracking-tighter leading-none select-none drop-shadow-[0_0_30px_rgba(236,72,153,0.3)]">
                JARVIS<span className="text-pink-600">.</span>
            </h1>
            
            <p className="text-gray-400 font-code text-xs md:text-[13px] max-w-xl mx-auto leading-relaxed opacity-60 tracking-[0.2em] uppercase font-bold">
                Sentient AGI Interface V3.5
                <br />
                <span className="text-pink-500/80 mt-1 block">Optimal Performance Secured.</span>
            </p>
        </div>

        {/* ACTION INTERFACE - MEDIUM SIZED BUTTONS */}
        <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md mb-12">
            <button 
                onClick={() => handleAction(onEnter)}
                className="flex-1 group relative overflow-hidden bg-white text-black px-6 py-3.5 rounded-xl font-tech font-black text-xs tracking-[0.2em] transition-all active:scale-95 flex items-center justify-center gap-3 hover:shadow-[0_0_30px_rgba(255,255,255,0.25)]"
            >
                BOOT_CORE <Fingerprint size={18} />
            </button>
            <button 
                onClick={() => handleAction(onGameEnter)}
                className="flex-1 group relative overflow-hidden bg-pink-600/10 text-pink-500 px-6 py-3.5 rounded-xl font-tech font-black text-xs tracking-[0.2em] transition-all active:scale-95 border border-pink-500/30 flex items-center justify-center gap-3 hover:bg-pink-600/20 hover:shadow-[0_0_30px_rgba(236,72,153,0.2)]"
            >
                ARCADE <Gamepad2 size={18} />
            </button>
        </div>

        {/* HUD FOOTER STATS */}
        <div className="grid grid-cols-4 gap-6 w-full max-w-3xl text-center border-t border-white/5 pt-8 opacity-60">
            {[
              { val: "24.0", label: "NEURAL_HZ" },
              { val: "ALPHA", label: "ACCESS" },
              { val: "YASH", label: "CREATOR" },
              { val: "ONLINE", label: "STATUS" }
            ].map((stat, i) => (
              <div key={i} className="space-y-1">
                <div className="text-pink-500 font-tech text-lg font-black tracking-tight">{stat.val}</div>
                <div className="text-[7px] text-gray-500 font-code uppercase tracking-[0.3em] font-black">{stat.label}</div>
              </div>
            ))}
        </div>

        <div className="absolute bottom-6 text-[8px] text-gray-700 font-tech tracking-[0.8em] uppercase opacity-40">
            CODE_FREE_MOBILE_LABS // 2025_EDITION
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
