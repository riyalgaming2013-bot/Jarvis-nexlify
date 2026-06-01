
import React, { useEffect, useRef, useState } from 'react';

interface FlappyBirdProps {
  agiMode: boolean;
}

const FlappyBird: React.FC<FlappyBirdProps> = ({ agiMode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'start' | 'playing' | 'over'>('start');
  const [score, setScore] = useState(0);
  
  const frameRef = useRef(0);
  const birdY = useRef(150);
  const birdV = useRef(0);
  const pipes = useRef<{x: number, top: number, bottom: number}[]>([]);

  const GRAVITY = 0.25;
  const JUMP = -5;
  const PIPE_SPEED = 2;
  const PIPE_SPAWN = 100;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const update = () => {
      if (gameState === 'playing') {
        frameRef.current++;
        birdV.current += GRAVITY;
        birdY.current += birdV.current;

        // AGI Auto-play logic
        if (agiMode) {
          const nextPipe = pipes.current.find(p => p.x + 50 > 50);
          if (nextPipe) {
            const gapCenter = (nextPipe.top + nextPipe.bottom) / 2;
            if (birdY.current > gapCenter + 10) {
              birdV.current = JUMP;
            }
          } else if (birdY.current > 150) {
              birdV.current = JUMP;
          }
        }

        // Move pipes
        pipes.current.forEach(p => p.x -= PIPE_SPEED);
        
        // Spawn pipes
        if (frameRef.current % PIPE_SPAWN === 0) {
          const top = Math.random() * 150 + 50;
          pipes.current.push({ x: canvas.width, top, bottom: top + 100 });
        }

        // Score
        pipes.current.forEach(p => {
          if (p.x === 50) setScore(s => s + 1);
        });

        // Cleanup
        pipes.current = pipes.current.filter(p => p.x > -60);

        // Collisions
        if (birdY.current > canvas.height || birdY.current < 0) setGameState('over');
        pipes.current.forEach(p => {
          if (p.x < 80 && p.x + 50 > 50) {
            if (birdY.current < p.top || birdY.current > p.bottom) {
              if (!agiMode) setGameState('over'); // Invincible in AGI mode
            }
          }
        });
      }

      // Draw
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Pipes
      ctx.fillStyle = '#10b981';
      pipes.current.forEach(p => {
        ctx.fillRect(p.x, 0, 50, p.top);
        ctx.fillRect(p.x, p.bottom, 50, canvas.height - p.bottom);
      });

      // Draw Bird
      ctx.fillStyle = agiMode ? '#ec4899' : '#facc15';
      ctx.beginPath();
      ctx.arc(65, birdY.current, 10, 0, Math.PI * 2);
      ctx.fill();
      if (agiMode) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      requestAnimationFrame(update);
    };

    const handleJump = () => {
      if (gameState === 'start') setGameState('playing');
      if (gameState === 'over') {
        birdY.current = 150; birdV.current = 0; pipes.current = []; setScore(0); frameRef.current = 0; setGameState('playing');
      }
      if (!agiMode) birdV.current = JUMP;
    };

    window.addEventListener('keydown', (e) => { if (e.code === 'Space') handleJump(); });
    canvas.addEventListener('mousedown', handleJump);

    const animId = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleJump);
    };
  }, [gameState, agiMode]);

  return (
    <div className="relative flex flex-col items-center">
      <div className="absolute top-4 font-tech text-3xl font-black text-white drop-shadow-lg z-10">{score}</div>
      <canvas ref={canvasRef} width={400} height={400} className="border-4 border-white/10 rounded-3xl shadow-2xl bg-black" />
      {gameState === 'start' && <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-3xl text-white font-tech font-bold text-xl">CLICK TO START</div>}
      {gameState === 'over' && <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/60 rounded-3xl text-white font-tech font-bold text-xl">
        GAME OVER
        <span className="text-sm mt-2 opacity-70 font-sans">CLICK TO RESTART</span>
      </div>}
      {agiMode && <div className="mt-4 px-4 py-1 bg-pink-600 text-white text-[10px] font-tech font-bold rounded-full animate-pulse">AGI AUTOPILOT: ON</div>}
    </div>
  );
};

export default FlappyBird;
