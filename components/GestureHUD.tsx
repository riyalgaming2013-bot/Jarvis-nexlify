
import React, { useEffect, useRef, useState } from 'react';
import { initializeHandDetector } from '../services/vision';
import { detectGesture, DetectedGesture } from '../services/gestureLogic';
import { HandLandmarker } from '@mediapipe/tasks-vision';
import { Scan, Loader2, AlertCircle } from 'lucide-react';

interface GestureHUDProps {
  onGesture: (gesture: DetectedGesture) => void;
  isActive: boolean;
}

const GestureHUD: React.FC<GestureHUDProps> = ({ onGesture, isActive }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [detector, setDetector] = useState<HandLandmarker | null>(null);
  const [lastGesture, setLastGesture] = useState<DetectedGesture>('NONE');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const requestRef = useRef<number>();
  const lastGestureTimeRef = useRef<number>(0);
  const gestureDebounceMs = 1000;

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        setStatus('loading');
        const det = await initializeHandDetector();
        if (mounted) {
          setDetector(det);
          setStatus('ready');
          startCamera();
        }
      } catch (e) {
        console.error("Vision init failed", e);
        if (mounted) setStatus('error');
      }
    };

    if (isActive) {
      init();
    } else {
      stopCamera();
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }

    return () => {
       mounted = false;
       stopCamera();
       if(requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isActive]);

  const startCamera = async () => {
    if (!videoRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
            facingMode: 'user', 
            width: { ideal: 640 }, 
            height: { ideal: 480 },
            frameRate: { ideal: 30 }
        } 
      });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      requestRef.current = requestAnimationFrame(predict);
    } catch (e) {
      console.error("Camera access denied", e);
      setStatus('error');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      videoRef.current.srcObject = null;
    }
  };

  const predict = async () => {
    if (!detector || !videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (video.readyState === 4 && video.videoWidth > 0) {
        // Detect gestures
        const startTimeMs = performance.now();
        const results = detector.detectForVideo(video, startTimeMs);
        
        // 1. Clear Canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 2. Draw Video Feed (Mirrored)
        // We use context transformation to mirror the video and hand skeleton
        // but RESTORE it for text so text is readable.
        ctx.save();
        ctx.scale(-1, 1);
        ctx.translate(-canvas.width, 0);
        
        // Draw the video frame
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // 3. Draw Landmarks (in mirrored context)
        if (results.landmarks && results.landmarks.length > 0) {
            const landmarks = results.landmarks[0];
            const gesture = detectGesture(landmarks);
            
            drawHand(ctx, landmarks, canvas.width, canvas.height);
            
            // Process Gesture
            if (gesture !== 'NONE' && gesture !== lastGesture) {
                const now = Date.now();
                if (now - lastGestureTimeRef.current > gestureDebounceMs) {
                    setLastGesture(gesture);
                    onGesture(gesture);
                    lastGestureTimeRef.current = now;
                }
            } else if (gesture === 'NONE') {
                 // Keep last gesture for a bit or reset? Resetting usually feels snappier
                 setLastGesture('NONE');
            }
        }
        ctx.restore(); // Restore context to normal (non-mirrored)

        // 4. Draw HUD Text (Normal orientation)
        if (lastGesture !== 'NONE') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.fillRect(5, canvas.height - 30, 140, 25);
            
            ctx.font = 'bold 14px Orbitron';
            ctx.fillStyle = '#ec4899';
            ctx.shadowColor = 'black';
            ctx.shadowBlur = 2;
            ctx.fillText(`DETECT: ${lastGesture}`, 10, canvas.height - 12);
        }
    }
    
    requestRef.current = requestAnimationFrame(predict);
  };

  const drawHand = (ctx: CanvasRenderingContext2D, landmarks: any[], width: number, height: number) => {
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ec4899'; // Pink
      ctx.fillStyle = 'white';

      const connections = [
          [0,1], [1,2], [2,3], [3,4], // Thumb
          [0,5], [5,6], [6,7], [7,8], // Index
          [5,9], [9,10], [10,11], [11,12], // Middle
          [9,13], [13,14], [14,15], [15,16], // Ring
          [13,17], [17,18], [18,19], [19,20], [0,17] // Pinky & Wrist
      ];

      // Draw Connections
      connections.forEach(([start, end]) => {
          const p1 = landmarks[start];
          const p2 = landmarks[end];
          ctx.beginPath();
          ctx.moveTo(p1.x * width, p1.y * height);
          ctx.lineTo(p2.x * width, p2.y * height);
          ctx.stroke();
      });

      // Draw Points
      landmarks.forEach((p: any) => {
          ctx.beginPath();
          ctx.arc(p.x * width, p.y * height, 3, 0, 2 * Math.PI);
          ctx.fill();
      });
  };

  if (!isActive) return null;

  return (
    <div className="fixed top-20 right-4 w-48 h-36 bg-black border border-pink-500/50 rounded-xl overflow-hidden shadow-[0_0_20px_rgba(236,72,153,0.3)] z-50 animate-[slideInRight_0.5s_ease-out]">
        <video ref={videoRef} playsInline muted className="hidden" />
        {/* Removed CSS mirroring, handled in Canvas context */}
        <canvas ref={canvasRef} width={320} height={240} className="w-full h-full object-cover" />
        
        {/* Status Indicators */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
            {status === 'loading' && (
                <div className="flex flex-col items-center justify-center h-full bg-black/80 backdrop-blur-sm">
                    <Loader2 className="animate-spin text-pink-500" size={24} />
                    <span className="text-[9px] font-tech text-pink-400 mt-2">INIT_VISION...</span>
                </div>
            )}
            
            {status === 'error' && (
                <div className="flex flex-col items-center justify-center h-full bg-black/80">
                    <AlertCircle className="text-red-500" size={24} />
                    <span className="text-[9px] font-tech text-red-400 mt-2">CAM_ERR</span>
                </div>
            )}

            {/* HUD Overlay */}
            {status === 'ready' && (
                <>
                    <div className="absolute top-2 left-2 flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-full">
                        <Scan size={10} className="text-pink-500 animate-pulse" />
                        <span className="text-[8px] font-tech text-pink-400">LIVE_FEED</span>
                    </div>
                    {/* Scanlines Effect */}
                    <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] opacity-20 pointer-events-none"></div>
                </>
            )}
        </div>
    </div>
  );
};

export default GestureHUD;
