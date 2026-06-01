
import React, { useState } from 'react';

interface ChessGameProps {
  agiMode: boolean;
}

const ChessGame: React.FC<ChessGameProps> = ({ agiMode }) => {
  const [board, setBoard] = useState(Array(8).fill(null).map(() => Array(8).fill(null)));
  
  // Minimal representation for UI demo
  const initialSetup = () => {
    // Just a placeholder to show a board
  };

  return (
    <div className="flex flex-col items-center p-4">
      <div className="mb-4 flex items-center gap-4">
         <div className="px-3 py-1 bg-white/10 border border-white/10 rounded text-xs font-tech">LEVEL: GRANDMASTER</div>
         <div className="px-3 py-1 bg-pink-600/20 border border-pink-500/30 rounded text-xs font-tech text-pink-400">AGI ADVISOR: {agiMode ? 'READY' : 'STANDBY'}</div>
      </div>
      
      <div className="grid grid-cols-8 grid-rows-8 w-[320px] h-[320px] sm:w-[400px] sm:h-[400px] border-4 border-gray-800 shadow-2xl bg-gray-900">
        {[...Array(64)].map((_, i) => {
          const row = Math.floor(i / 8);
          const col = i % 8;
          const isDark = (row + col) % 2 === 1;
          
          return (
            <div 
              key={i} 
              className={`flex items-center justify-center text-2xl sm:text-3xl ${isDark ? 'bg-gray-800' : 'bg-gray-700'} relative transition-all hover:bg-pink-500/20 cursor-pointer`}
            >
                {/* Simulated Pieces */}
                {row === 1 && <span className="text-gray-400">♟</span>}
                {row === 6 && <span className="text-white">♙</span>}
                {row === 0 && col === 4 && <span className="text-gray-400">♚</span>}
                {row === 7 && col === 4 && <span className="text-white">♔</span>}

                {/* AGI Suggestion Highlight */}
                {agiMode && row === 5 && col === 2 && (
                    <div className="absolute inset-0 bg-pink-500/40 animate-pulse flex items-center justify-center">
                        <div className="w-4 h-4 rounded-full bg-white shadow-[0_0_10px_white]"></div>
                    </div>
                )}
            </div>
          );
        })}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 w-full text-[10px] font-code text-gray-500">
        <div className="bg-black/40 p-2 border border-white/5 rounded">ENGINE: Stockfish_v16_SIM</div>
        <div className="bg-black/40 p-2 border border-white/5 rounded">MOVE_HIST: E2-E4 ...</div>
      </div>
    </div>
  );
};

export default ChessGame;
