
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
    GoogleGenAI, 
    LiveServerMessage, 
    Modality,
    FunctionDeclaration, 
    Type 
} from '@google/genai';
import { Mic, MicOff, Power, Activity, Terminal, Sun, Gamepad2, ShieldAlert, Cpu, Zap, Settings, Info, Box, Waves, AlertTriangle, Command, Hand, Save, LogIn, LogOut, Brain } from 'lucide-react';

import { auth, db, handleFirestoreError, googleProvider, OperationType } from './services/firebase';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

import AudioVisualizer from './components/AudioVisualizer';
import ActionLog from './components/ActionLog';
import ChatInterface from './components/ChatInterface';
import PermissionsModal from './components/PermissionsModal';
import LandingPage from './components/LandingPage';
import GamePortal from './components/GamePortal';
import GestureHUD from './components/GestureHUD'; 
import StealthLoader from './components/StealthLoader'; 

import { createPcmBlob, decodeAudioData, base64ToUint8Array } from './services/audioUtils';
import { LogEntry, ConnectionState, ChatMessage, GeminiVoice, MOCK_ENV } from './types';
import { SYSTEM_INSTRUCTION, GEMINI_MODEL } from './constants';
import { DetectedGesture } from './services/gestureLogic';

const executeActionTool: FunctionDeclaration = {
  name: 'execute_action',
  description: 'Executes device hardware or media actions like playing music or setting brightness.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: { type: Type.STRING, description: 'Action type: toggle_flashlight, search_app, set_brightness, play_music' },
      device_id: { type: Type.STRING, description: 'Target device ID' },
      appName: { type: Type.STRING, description: 'App name (e.g., youtube)' },
      query: { type: Type.STRING, description: 'Music name or search query' },
      state: { type: Type.STRING, description: 'on/off' },
      level: { type: Type.STRING, description: 'Value for brightness (0-100)' }
    },
    required: ['action', 'device_id']
  }
};

const saveUserFactTool: FunctionDeclaration = {
  name: 'save_user_fact',
  description: 'Saves or updates a permanent personal fact about the user (e.g., name, favorite color, favorite food, location, birthday, pet_name, hobby, etc.) so JARVIS can remember it persistently across sessions. Always call this whenever the user shares facts about themselves.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      key: { 
        type: Type.STRING, 
        description: 'The key of the fact being stored, in lowercase_snake_case (e.g. "name", "favorite_color", "pet_name", "location", "birthday", "hobby", "language_preference").' 
      },
      value: { 
        type: Type.STRING, 
        description: 'The value of the fact being stored (e.g. "Rahul", "blue", "german shepherd named Rocky", "mumbai", "december 15", "painting").' 
      }
    },
    required: ['key', 'value']
  }
};

const App: React.FC = () => {
    // SYSTEM STATES
    const [isSystemAwake, setIsSystemAwake] = useState(false); // Controls Black Screen vs UI
    const [shouldAutoConnect, setShouldAutoConnect] = useState(false);

    const [view, setView] = useState<'landing' | 'main' | 'games'>('landing');
    const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [hasPermissions, setHasPermissions] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [brightness, setBrightness] = useState(100); 
    const [showDebug, setShowDebug] = useState(false);
    const [isGestureMode, setIsGestureMode] = useState(false);
    
    // Auth & Cloud State
    const [user, setUser] = useState<FirebaseUser | null>(null);
    const [isAuthReady, setIsAuthReady] = useState(false);
    const [userMemory, setUserMemory] = useState<Record<string, string>>({});

    const addLog = useCallback((type: LogEntry['type'], text: string, payload?: any) => {
        setLogs(prev => [...prev.slice(-49), {
            id: Math.random().toString(36).substring(7),
            timestamp: new Date().toISOString(),
            type,
            text,
            payload
        }]);
    }, []);

    const updateUserMemory = useCallback(async (key: string, value: string) => {
        const cleanKey = key.trim().toLowerCase();
        const cleanValue = value.trim();
        setUserMemory(prev => {
            const updated = { ...prev, [cleanKey]: cleanValue };
            // Auto-save user memory immediately to Firestore
            if (auth.currentUser) {
                const ref = doc(db, 'users', auth.currentUser.uid);
                updateDoc(ref, {
                    updatedAt: serverTimestamp(),
                    'savedState.memory': updated
                }).then(() => {
                    addLog('system', `Memory updated inside Cloud Cortex: ${cleanKey} = ${cleanValue}`);
                }).catch((e) => {
                    console.error('Error auto-saving memory: ', e);
                });
            }
            return updated;
        });
    }, [addLog]);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (u) => {
            setUser(u);
            setIsAuthReady(true);
            if (u) {
                loadUserProfile(u);
            }
        });
        return () => unsubscribe();
    }, []);

    const loadUserProfile = async (u: FirebaseUser) => {
        try {
            const ref = doc(db, 'users', u.uid);
            const userDoc = await getDoc(ref);
            if (userDoc.exists()) {
                const userData = userDoc.data();
                if (userData.preferences) {
                    if (userData.preferences.brightness !== undefined) setBrightness(userData.preferences.brightness);
                    if (userData.preferences.isMuted !== undefined) setIsMuted(userData.preferences.isMuted);
                    if (userData.preferences.isGestureMode !== undefined) setIsGestureMode(userData.preferences.isGestureMode);
                }
                if (userData.savedState) {
                    if (userData.savedState.chatMessages) setChatMessages(userData.savedState.chatMessages);
                    if (userData.savedState.logs) setLogs(userData.savedState.logs);
                    if (userData.savedState.memory) setUserMemory(userData.savedState.memory);
                }
                addLog('system', 'Cloud profile loaded successfully');
            } else {
                await setDoc(ref, {
                    email: u.email,
                    displayName: u.displayName,
                    photoURL: u.photoURL || null,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                    preferences: { brightness, isMuted, isGestureMode },
                    savedState: {}
                });
                addLog('system', 'New cloud profile created');
            }
        } catch (e) {
            console.error(e);
            handleFirestoreError(e, OperationType.GET, `users/${u.uid}`);
        }
    };

    const saveSession = async () => {
        if (!user) {
            addLog('system', 'Cloud saving requires an active session. Please log in.');
            alert("Please log in to save your session.");
            return;
        }
        addLog('system', 'Saving session to cloud...');
        try {
            const ref = doc(db, 'users', user.uid);
            const userDoc = await getDoc(ref);
            if (!userDoc.exists()) throw new Error("Document does not exist");
            await updateDoc(ref, {
                updatedAt: serverTimestamp(),
                preferences: { brightness, isMuted, isGestureMode },
                savedState: { chatMessages, logs, memory: userMemory }
            });
            addLog('system', 'Session successfully saved to cloud');
        } catch (e) {
            console.error(e);
            if (e instanceof Error && e.message === "Document does not exist") {
                // Ignore missing auth mapping inside this try-catch
            } else {
                handleFirestoreError(e, OperationType.UPDATE, `users/${user.uid}`);
            }
        }
    };

    const handleLogin = async () => {
        try {
            await signInWithPopup(auth, googleProvider);
        } catch (e: any) {
            console.error(e);
            handleFirestoreError(e, OperationType.GET, 'login');
        }
    };

    const handleLogout = async () => {
        await signOut(auth);
        setChatMessages([]);
        setLogs([]);
        setUserMemory({});
        addLog('system', 'User logged out. State re-initialized.');
    };
    
    // Refs for resources
    const audioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const sessionPromiseRef = useRef<Promise<any> | null>(null);
    const sessionRef = useRef<any>(null);
    const outputAnalyserRef = useRef<AnalyserNode | null>(null);
    const nextStartTimeRef = useRef<number>(0);
    const torchTrackRef = useRef<MediaStreamTrack | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    
    // Reconnection & Stability logic
    const isUserManualDisconnect = useRef<boolean>(false);
    const retryCount = useRef<number>(0);
    const maxRetries = 3;

    // --- AUTO CONNECT EFFECT ---
    useEffect(() => {
        if (isSystemAwake && shouldAutoConnect && connectionState === ConnectionState.DISCONNECTED) {
            // Small delay to ensure mic is released by StealthLoader
            const timer = setTimeout(() => {
                connectToGemini();
            }, 500); 
            setShouldAutoConnect(false);
            return () => clearTimeout(timer);
        }
    }, [isSystemAwake, shouldAutoConnect]);

    // HANDLER FOR CLAP WAKE UP
    const handleSystemWake = () => {
        setIsSystemAwake(true);
        setShouldAutoConnect(true);
        
        // REMOVED LOCAL TTS ("Welcome back Sir...")
        // We now rely on Gemini sending the audio after connection
        addLog('system', 'SYSTEM WAKE INITIATED VIA AUDIO TRIGGER');
    };

    const addChatMessage = useCallback((role: 'user' | 'ai', text: string, isFinal = true) => {
        setChatMessages(prev => {
            const lastMsg = prev[prev.length - 1];
            if (lastMsg && lastMsg.role === role && !lastMsg.isFinal) {
                return [...prev.slice(0, -1), { ...lastMsg, text: lastMsg.text + text, isFinal }];
            }
            return [...prev, { id: Math.random().toString(36).substring(7), role, text, timestamp: new Date(), isFinal }];
        });
    }, []);

    // GESTURE ACTION HANDLER
    const handleGesture = (gesture: DetectedGesture) => {
        if (gesture === 'NONE') return;

        addLog('action', `Hand Gesture Detected: ${gesture}`);
        
        switch (gesture) {
            case 'OPEN_PALM':
                setIsMuted(true);
                addLog('system', 'Gesture Action: Mute Engaged');
                break;
            case 'FIST':
                setIsMuted(false);
                addLog('system', 'Gesture Action: Mute Disengaged');
                break;
            case 'THUMB_UP':
                setBrightness(100);
                addLog('system', 'Gesture Action: Max Brightness');
                break;
            case 'THUMB_DOWN':
                setBrightness(0);
                addLog('system', 'Gesture Action: Zero Brightness');
                break;
            case 'VICTORY':
                if (view === 'main') setView('games');
                else if (view === 'games') setView('main');
                addLog('system', 'Gesture Action: Switched View');
                break;
        }
    };

    const handleToolAction = async (toolName: string, actionData: any) => {
        addLog('action', `Executing: ${toolName}`, actionData);
        if (toolName === 'save_user_fact') {
            const { key, value } = actionData;
            if (key && value) {
                await updateUserMemory(key, value);
                return { status: 'success', saved: { [key]: value } };
            }
            return { status: 'error', reason: 'Missing key or value' };
        }

        switch (actionData.action) {
            case 'play_music':
                const song = (actionData.query || '').toLowerCase();
                if (song.includes('blue')) {
                    const blueMusicUrl = "https://youtu.be/4adZ7AguVcw?si=_4TlubksjYzThIrO1";
                    addLog('system', `Accessing Secure Music Database: ${blueMusicUrl}`);
                    window.open(blueMusicUrl, '_blank');
                } else {
                    addLog('system', `Routing to YouTube: ${actionData.query}`);
                    window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(actionData.query + " music")}`, '_blank');
                }
                break;
            case 'set_brightness':
                if (actionData.level === '100') setBrightness(100);
                else if (actionData.level === '0') setBrightness(0);
                break;
            case 'toggle_flashlight':
                if (actionData.state === 'on') {
                    try {
                        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                        const track = stream.getVideoTracks()[0];
                        await track.applyConstraints({ advanced: [{ torch: true } as any] });
                        torchTrackRef.current = track;
                    } catch (e) { addLog('system', 'Hardware torch error - Hardware inaccessible'); }
                } else {
                    torchTrackRef.current?.stop();
                    torchTrackRef.current = null;
                }
                break;
            case 'search_app':
                window.open(actionData.appName === 'youtube' ? `https://youtube.com/results?search_query=${actionData.query}` : `https://google.com/search?q=${actionData.query}`, '_blank');
                break;
        }
        return { status: 'success' };
    };

    const cleanup = (fromUser: boolean = false) => {
        isUserManualDisconnect.current = fromUser;
        
        mediaStreamRef.current?.getTracks().forEach(t => t.stop());
        torchTrackRef.current?.stop();
        
        if (processorRef.current) {
            processorRef.current.disconnect();
            processorRef.current.onaudioprocess = null;
            processorRef.current = null;
        }

        if (audioContextRef.current?.state !== 'closed') {
            audioContextRef.current?.close();
        }
        
        if (sessionRef.current) {
            try { sessionRef.current.close(); } catch(e) {}
        }
        
        sessionRef.current = null;
        sessionPromiseRef.current = null;
        audioContextRef.current = null;
        
        if (fromUser) {
            setConnectionState(ConnectionState.DISCONNECTED);
            addLog('system', 'Uplink Terminated by User.');
        }
    };

    const attemptReconnect = async () => {
        if (retryCount.current < maxRetries) {
            retryCount.current += 1;
            addLog('system', `Connection lost. Attempting Reconnect (${retryCount.current}/${maxRetries})...`);
            setConnectionState(ConnectionState.CONNECTING);
            setTimeout(() => connectToGemini(), 2000); // Wait 2s before retry
        } else {
            setConnectionState(ConnectionState.ERROR);
            addLog('system', 'Critical: Connection unstable. Manual restart required.');
            retryCount.current = 0;
        }
    };

    const connectToGemini = async () => {
        if (window.aistudio && !(await window.aistudio.hasSelectedApiKey())) {
            await window.aistudio.openSelectKey();
        }

        try {
            setConnectionState(ConnectionState.CONNECTING);
            addLog('system', 'Initializing Neural Uplink...');

            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            const ctx = new AudioContextClass({ sampleRate: 24000 });
            
            if (ctx.state === 'suspended') await ctx.resume();
            audioContextRef.current = ctx;

            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            analyser.connect(ctx.destination);
            outputAnalyserRef.current = analyser;

            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                } 
            });
            mediaStreamRef.current = stream;

            const currentMemories = userMemory;
            const memoryText = Object.keys(currentMemories).length > 0
                ? `Here are the currently remembered facts about the user:\n${Object.entries(currentMemories).map(([k, v]) => `- ${k}: ${v}`).join('\n')}\nUse these facts in the conversation where appropriate (e.g., call them by their name, or refer back to their interests/preferences). Do not sound like a template; connect naturally.`
                : "No prior memories are saved of the user yet.";

            const dynamicInstruction = `${SYSTEM_INSTRUCTION}\n\n[USER cortex memory]\n${memoryText}\n\nCRITICAL WORKFLOW: When the user shares personal facts about themselves, dynamically call the 'save_user_fact' tool to store them! Do not ask for confirmation; always execute save_user_fact automatically.`;

            const sessionPromise = ai.live.connect({
                model: GEMINI_MODEL,
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: { 
                        voiceConfig: { 
                            prebuiltVoiceConfig: { 
                                // 'Fenrir' is typically the deeper, more masculine voice option
                                voiceName: 'Fenrir' 
                            } 
                        } 
                    },
                    systemInstruction: dynamicInstruction,
                    tools: [{ functionDeclarations: [executeActionTool, saveUserFactTool] }]
                },
                callbacks: {
                    onopen: () => {
                        setConnectionState(ConnectionState.CONNECTED);
                        addLog('system', 'Neural Uplink Stable.');
                        retryCount.current = 0;
                        
                        const inputCtx = new AudioContextClass({ sampleRate: 16000 });
                        const source = inputCtx.createMediaStreamSource(stream);
                        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
                        processorRef.current = processor;
                        
                        processor.onaudioprocess = (e) => {
                            if (isMuted || !sessionPromiseRef.current) return;
                            sessionPromiseRef.current.then((session) => {
                                try {
                                    session.sendRealtimeInput({ media: createPcmBlob(e.inputBuffer.getChannelData(0)) });
                                } catch (err) {}
                            });
                        };
                        
                        source.connect(processor);
                        processor.connect(inputCtx.destination);
                    },
                    onmessage: async (msg) => {
                        try {
                            if (msg.serverContent?.inputTranscription) addChatMessage('user', msg.serverContent.inputTranscription.text, false);
                            if (msg.serverContent?.outputTranscription) addChatMessage('ai', msg.serverContent.outputTranscription.text, false);
                            
                            if (msg.serverContent?.turnComplete) {
                                 setChatMessages(prev => prev.map(m => m.isFinal ? m : { ...m, isFinal: true }));
                            }

                            if (msg.toolCall) {
                                for (const fc of msg.toolCall.functionCalls) {
                                    const response = await handleToolAction(fc.name, fc.args);
                                    sessionPromiseRef.current?.then(session => {
                                        session.sendToolResponse({ functionResponses: { id: fc.id, name: fc.name, response } });
                                    });
                                }
                            }
                            
                            const audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                            if (audio && audioContextRef.current) {
                                const b = await decodeAudioData(base64ToUint8Array(audio), audioContextRef.current);
                                const s = audioContextRef.current.createBufferSource();
                                s.buffer = b; s.connect(outputAnalyserRef.current!);
                                s.start(nextStartTimeRef.current = Math.max(nextStartTimeRef.current, audioContextRef.current.currentTime));
                                nextStartTimeRef.current += b.duration;
                            }
                        } catch (msgErr) {
                            console.error("Message Processing Error", msgErr);
                        }
                    },
                    onclose: (e) => {
                        console.log("Session Closed", e);
                        if (!isUserManualDisconnect.current) {
                            attemptReconnect();
                        } else {
                            cleanup(true);
                        }
                    },
                    onerror: (e: any) => {
                        console.error('Session Error:', e);
                        addLog('system', `Error: ${e.message || 'Network Glitch'}`);
                        if (!isUserManualDisconnect.current) {
                             attemptReconnect();
                        }
                    }
                }
            });
            sessionPromiseRef.current = sessionPromise;
            sessionRef.current = await sessionPromise;

            // FORCE INITIAL GREETING VIA GEMINI VOICE
            // Sending text input to the model to prompt the welcome message in its own voice
            setTimeout(() => {
                sessionRef.current.sendRealtimeInput({ 
                    text: "System initialization complete. Say exactly: 'Welcome back Sir. Systems are online.'" 
                });
            }, 500);

        } catch (e: any) { 
            setConnectionState(ConnectionState.ERROR); 
            addLog('system', 'Critical: Connection Failed. Retrying...');
            attemptReconnect();
        }
    };

    const toggleConnection = () => {
        if (connectionState === ConnectionState.CONNECTED || connectionState === ConnectionState.CONNECTING) {
            cleanup(true); 
        } else {
            isUserManualDisconnect.current = false;
            connectToGemini();
        }
    };

    return (
        <div className="min-h-screen bg-[#020202] text-gray-100 flex flex-col relative overflow-hidden font-sans">
            {/* IRON MAN STEALTH LOADER */}
            {!isSystemAwake && (
                <StealthLoader onWake={handleSystemWake} />
            )}

            <div className="fixed inset-0 pointer-events-none z-[9999] bg-black transition-opacity duration-1000" style={{ opacity: 1 - (brightness / 100) }} />
            <PermissionsModal isOpen={!hasPermissions && isSystemAwake} onRequestPermissions={() => setHasPermissions(true)} />

            {/* GESTURE HUD OVERLAY */}
            <GestureHUD isActive={isGestureMode && isSystemAwake} onGesture={handleGesture} />

            {view === 'landing' ? (
                <LandingPage onEnter={() => setView('main')} onGameEnter={() => setView('games')} />
            ) : view === 'games' ? (
                <GamePortal onBack={() => setView('landing')} />
            ) : (
                <>
                    <header className="w-full max-w-6xl mx-auto px-6 py-4 z-20 flex items-center justify-between animate-[fadeIn_0.5s_ease-out]">
                         <div className="flex items-center gap-3 group cursor-pointer" onClick={() => setView('landing')}>
                            <div className="w-9 h-9 rounded-xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(236,72,153,0.2)] transition-all group-hover:scale-105">
                                <Command size={18} className="text-pink-500 animate-pulse" />
                            </div>
                            <div>
                                <h1 className="font-tech text-base font-black text-white tracking-widest leading-tight uppercase">JARVIS<span className="text-pink-600">.</span></h1>
                                <p className="text-[8px] text-pink-500/50 font-code tracking-[0.4em] uppercase font-bold">STARK_INDUSTRIES_V3.5</p>
                            </div>
                         </div>
                         <div className="flex items-center gap-3">
                            {/* GESTURE TOGGLE BUTTON */}
                            <button onClick={() => setIsGestureMode(!isGestureMode)} className={`flex items-center gap-2 px-3 py-1.5 border rounded-xl transition-all text-[10px] font-tech font-bold tracking-[0.2em] uppercase ${isGestureMode ? 'bg-pink-500/20 border-pink-500 text-pink-400 shadow-[0_0_10px_rgba(236,72,153,0.3)]' : 'bg-white/5 border-white/10 text-gray-400'}`}>
                                <Hand size={14} className={isGestureMode ? 'animate-pulse' : ''} /> VISION
                            </button>

                            <button onClick={() => setView('games')} className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-[10px] font-tech font-bold tracking-[0.2em] uppercase">
                                <Gamepad2 size={14} className="text-pink-500" /> ARCADE
                            </button>
                            {user ? (
                                <>
                                    <button onClick={saveSession} className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-[10px] font-tech font-bold tracking-[0.2em] uppercase text-pink-400">
                                        <Save size={14} /> SAVE
                                    </button>
                                    <button onClick={handleLogout} className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-[10px] font-tech font-bold tracking-[0.2em] uppercase text-gray-400">
                                        <LogOut size={14} /> LOGOUT
                                    </button>
                                </>
                            ) : (
                                <button onClick={handleLogin} className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-[10px] font-tech font-bold tracking-[0.2em] uppercase text-pink-500">
                                    <LogIn size={14} /> LOGIN
                                </button>
                            )}
                            <button onClick={() => setShowDebug(!showDebug)} className={`p-2 rounded-xl border transition-all ${showDebug ? 'bg-pink-500/20 border-pink-500 text-pink-500 shadow-md' : 'bg-gray-900 border-gray-800 text-gray-500 hover:text-white'}`}>
                                <Terminal size={16} />
                            </button>
                            <div className={`px-3 py-1.5 rounded-xl border font-tech font-bold text-[9px] tracking-[0.2em] flex items-center gap-2 ${connectionState === ConnectionState.CONNECTED ? 'border-green-500/50 text-green-400 bg-green-500/5' : connectionState === ConnectionState.CONNECTING ? 'border-yellow-500/50 text-yellow-400' : 'border-gray-800 text-gray-500 bg-black/40'}`}>
                                <div className={`w-1.5 h-1.5 rounded-full ${connectionState === ConnectionState.CONNECTED ? 'bg-green-500 animate-pulse' : connectionState === ConnectionState.CONNECTING ? 'bg-yellow-500 animate-bounce' : 'bg-gray-700'}`} />
                                {connectionState}
                            </div>
                         </div>
                    </header>

                    <main className="flex-1 w-full max-w-6xl mx-auto px-6 pb-6 grid grid-cols-1 lg:grid-cols-12 gap-6 z-10 overflow-hidden">
                        <div className={`flex flex-col gap-6 ${showDebug ? 'lg:col-span-4' : 'lg:col-span-5'} transition-all duration-700`}>
                            <div className="flex-1 bg-gradient-to-br from-gray-900/30 to-black border border-white/5 rounded-[2rem] p-6 flex flex-col items-center justify-center relative overflow-hidden group shadow-2xl min-h-[300px]">
                                <AudioVisualizer analyser={outputAnalyserRef.current} isActive={connectionState === ConnectionState.CONNECTED} />
                                <div className="mt-6 text-center space-y-2 relative z-20">
                                    <div className="flex items-center justify-center gap-2">
                                        <div className="flex items-center gap-2 px-3 py-1 bg-black/60 backdrop-blur-2xl rounded-lg border border-white/5 shadow-2xl">
                                            <Sun size={12} className="text-yellow-500" />
                                            <span className="text-[9px] font-bold text-gray-400 tracking-widest uppercase">{brightness}% LIGHT</span>
                                        </div>
                                    </div>
                                    <p className="text-pink-500 font-code text-[9px] tracking-[0.4em] uppercase font-black animate-pulse">
                                        {connectionState === ConnectionState.CONNECTED ? 'SYSTEM_LOCKED' : connectionState === ConnectionState.CONNECTING ? 'ESTABLISHING_UPLINK...' : 'CORE_AWAITING'}
                                    </p>
                                </div>
                            </div>
                            
                            <div className="bg-black/50 backdrop-blur-3xl border border-white/5 rounded-[1.5rem] p-3 flex items-center justify-between shadow-2xl">
                                <button onClick={() => setIsMuted(!isMuted)} className={`p-2.5 rounded-xl border transition-all duration-300 ${isMuted ? 'bg-red-500/10 border-red-500/30 text-red-400' : 'bg-gray-900 border-gray-800 text-gray-500 hover:text-white'}`}>
                                    {isMuted ? <MicOff size={18} /> : <Mic size={18} />}
                                </button>
                                <button onClick={toggleConnection} className={`px-6 py-2.5 rounded-xl font-tech font-black text-xs tracking-[0.2em] transition-all duration-500 flex items-center gap-3 shadow-xl active:scale-95 group ${connectionState === ConnectionState.CONNECTED ? 'bg-pink-600 text-white hover:bg-pink-500 shadow-pink-900/30' : connectionState === ConnectionState.CONNECTING ? 'bg-yellow-600/20 text-yellow-500 border border-yellow-500/50' : 'bg-white/10 text-white border border-white/5 hover:bg-white/20'}`}>
                                    <Power size={18} /> {connectionState === ConnectionState.CONNECTED ? 'TERMINATE' : connectionState === ConnectionState.CONNECTING ? 'CONNECTING...' : 'INITIATE'}
                                </button>
                            </div>

                            {/* JARVIS SYNAPTIC MEMORY INDEX */}
                            {user && (
                                <div className="bg-gradient-to-br from-gray-950 to-black border border-pink-500/15 rounded-[1.5rem] p-5 flex flex-col gap-3 shadow-2xl backdrop-blur-md animate-[fadeIn_0.5s_ease-out]">
                                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                                        <div className="flex items-center gap-2">
                                            <Brain size={13} className="text-pink-500 animate-pulse" />
                                            <h3 className="font-tech text-[10px] font-black text-gray-200 tracking-widest uppercase">SYNAPTIC_MEMORY_INDEX</h3>
                                        </div>
                                        <span className="text-[8px] font-code text-pink-500 bg-pink-500/10 border border-pink-500/20 px-1.5 py-0.5 rounded uppercase font-bold">{Object.keys(userMemory).length} RECORDS</span>
                                    </div>
                                    
                                    {Object.keys(userMemory).length > 0 ? (
                                        <div className="max-h-[160px] overflow-y-auto space-y-1.5 pr-1 text-[10px] font-mono">
                                            {Object.entries(userMemory).map(([k, v]) => (
                                                <div key={k} className="flex items-center justify-between gap-4 bg-white/[0.01] hover:bg-white/[0.03] p-2 rounded-lg border border-white/5 transition-all text-[10px] font-mono">
                                                    <span className="text-gray-400 capitalize font-medium">{k.replace(/_/g, ' ')}:</span>
                                                    <span className="text-pink-400 text-right font-semibold break-all">{v}</span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="py-4 text-center text-[10px] text-gray-500 font-mono leading-relaxed bg-white/[0.01] rounded-lg border border-dashed border-white/5 p-4">
                                            <p>Cortex storage is currently empty.</p>
                                            <p className="text-[8px] text-pink-500/40 mt-1 uppercase">Say: "Mera naam Rahul hai" or color preference to bind records</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className={`h-[500px] lg:h-auto ${showDebug ? 'lg:col-span-4' : 'lg:col-span-7'} transition-all duration-700`}>
                            <ChatInterface messages={chatMessages} disabled={connectionState !== ConnectionState.CONNECTED} onSendMessage={(txt) => {
                                addChatMessage('user', txt, true);
                                if (connectionState === ConnectionState.CONNECTED && sessionPromiseRef.current) {
                                    sessionPromiseRef.current.then(session => session.sendRealtimeInput({ text: txt }));
                                }
                            }} onClearMessages={() => setChatMessages([])} />
                        </div>

                        {showDebug && (
                            <div className="lg:col-span-4 flex flex-col h-[500px] lg:h-auto animate-[slideInRight_0.4s_ease-out]">
                                <ActionLog logs={logs} />
                            </div>
                        )}
                    </main>
                </>
            )}
            <style dangerouslySetInnerHTML={{ __html: `
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slideInRight { from { transform: translateX(20px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
            `}} />
        </div>
    );
};

export default App;
