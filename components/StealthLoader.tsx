
import React, { useEffect, useRef, useState } from 'react';
import { Fingerprint, AlertTriangle } from 'lucide-react';

interface StealthLoaderProps {
  onWake: () => void;
}

const StealthLoader: React.FC<StealthLoaderProps> = ({ onWake }) => {
  const [isPrimed, setIsPrimed] = useState(false);
  const [micVolume, setMicVolume] = useState(0); 
  const [permissionError, setPermissionError] = useState(false);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const streamRef = useRef<MediaStream | null>(null); 
  const rafId = useRef<number | null>(null);
  const lastClapTime = useRef<number>(0);

  const CLAP_THRESHOLD = 30; 

  const startListening = async () => {
    setPermissionError(false);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Media API not supported in this browser");
      }

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      audioContextRef.current = audioCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream; 

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);
      
      analyserRef.current = analyser;
      dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);

      setIsPrimed(true);
      detectClap();
    } catch (err) {
      console.error("Mic Access Denied for Stealth Mode", err);
      // Do not enter primed state if mic fails, instead show error state
      setPermissionError(true);
      // Cleanup any partial setup
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
    }
  };

  const detectClap = () => {
    if (!analyserRef.current || !dataArrayRef.current) return;

    analyserRef.current.getByteFrequencyData(dataArrayRef.current);
    
    // Calculate volume
    let sum = 0;
    const length = dataArrayRef.current.length;
    for (let i = 0; i < length; i++) {
      sum += dataArrayRef.current[i];
    }
    const average = sum / length;

    setMicVolume(average);

    if (average > CLAP_THRESHOLD) {
      const now = Date.now();
      if (now - lastClapTime.current > 1500) { 
        lastClapTime.current = now;
        triggerWakeSequence();
        return; 
      }
    }

    rafId.current = requestAnimationFrame(detectClap);
  };

  const triggerWakeSequence = () => {
    if (rafId.current) {
        cancelAnimationFrame(rafId.current);
        rafId.current = null;
    }
    
    if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
    }

    if (audioContextRef.current) {
        if (audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close().catch(e => console.error("Error closing AudioContext:", e));
        }
        audioContextRef.current = null;
    }
    
    onWake();
  };

  useEffect(() => {
    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current);
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
          audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  if (permissionError) {
    return (
        <div 
          onClick={triggerWakeSequence}
          className="fixed inset-0 bg-black z-[100] flex flex-col items-center justify-center transition-all duration-1000 select-none cursor-pointer"
        >
             <div className="w-20 h-20 rounded-full border border-red-500/30 flex items-center justify-center shadow-[0_0_30px_rgba(239,68,68,0.2)] animate-pulse">
                <AlertTriangle size={40} className="text-red-500" />
             </div>
             <div className="text-center space-y-2 mt-6">
                <h2 className="text-red-500 font-tech tracking-[0.3em] text-sm font-bold">ACCESS DENIED</h2>
                <p className="text-red-500/60 font-code text-[10px] tracking-widest uppercase">AUDIO SENSORS OFFLINE</p>
                <div className="mt-8 px-4 py-2 border border-red-500/50 rounded-lg text-red-400 text-[10px] font-tech tracking-widest hover:bg-red-500/10 transition-colors">
                    TAP TO BYPASS SECURITY
                </div>
             </div>
        </div>
    );
  }

  return (
    <div 
      className="fixed inset-0 bg-black z-[100] flex flex-col items-center justify-center transition-all duration-1000 select-none"
    >
      {!isPrimed ? (
        // STATE 1: WAITING FOR USER PERMISSION
        <div 
            onClick={startListening}
            className="flex flex-col items-center gap-6 animate-pulse cursor-pointer p-10"
        >
           <div className="w-20 h-20 rounded-full border border-pink-500/30 flex items-center justify-center shadow-[0_0_30px_rgba(236,72,153,0.2)] hover:scale-110 transition-transform">
              <Fingerprint size={40} className="text-pink-600" />
           </div>
           <div className="text-center space-y-2">
              <h2 className="text-white font-tech tracking-[0.3em] text-sm font-bold">STARK SECURE SERVER</h2>
              <p className="text-pink-500/60 font-code text-[10px] tracking-widest uppercase">TAP TO PRIME SYSTEMS</p>
           </div>
        </div>
      ) : (
        // STATE 2: BLACK SCREEN (LISTENING MODE)
        <div 
            className="w-full h-full flex items-center justify-center relative cursor-pointer"
            onClick={triggerWakeSequence} 
        >
             {/* Visual Feedback Circle */}
            <div 
                className="rounded-full bg-red-600/20 blur-2xl transition-all duration-75 ease-out"
                style={{
                    width: `${60 + micVolume * 5}px`,
                    height: `${60 + micVolume * 5}px`,
                    opacity: Math.min(micVolume / 40, 0.6)
                }}
            />
            
            {/* Center Core */}
            <div className="absolute w-2 h-2 rounded-full bg-red-500/50 animate-pulse shadow-[0_0_15px_rgba(255,0,0,0.5)]"></div>
            
            <p className="absolute bottom-10 text-[10px] text-gray-800 font-code tracking-widest uppercase opacity-30">
                System Standby... (Tap to Bypass)
            </p>
        </div>
      )}
    </div>
  );
};

export default StealthLoader;
