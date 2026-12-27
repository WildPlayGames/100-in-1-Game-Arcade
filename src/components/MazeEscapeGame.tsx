import React, { useState, useEffect } from "react";
import { playRetroBeep, playCoinSound } from "../utils/audio";

interface MazeProps {
  onGameOver: (score: number) => void;
}

// 8x8 Grid Map
// 0: empty, 1: wall
const MAZE_GRID = [
  [0, 0, 1, 0, 0, 0, 0, 0],
  [1, 0, 1, 0, 1, 1, 1, 0],
  [1, 0, 0, 0, 1, 0, 0, 0],
  [0, 1, 1, 0, 1, 0, 1, 1],
  [0, 0, 0, 0, 0, 0, 1, 0],
  [1, 1, 1, 1, 1, 0, 1, 0],
  [0, 0, 0, 0, 1, 0, 0, 0],
  [0, 1, 1, 0, 0, 1, 1, 0] // Start is 0,0, End is 7,7
];

export default function MazeEscapeGame({ onGameOver }: MazeProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerPos, setPlayerPos] = useState({ r: 0, c: 0 });
  const [score, setScore] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(30); // 30 seconds limit

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isPlaying) {
      timer = setInterval(() => {
        setTimeRemaining((time) => {
          if (time <= 1) {
            handleTimeOut();
            return 0;
          }
          return time - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying]);

  const startGame = () => {
    setPlayerPos({ r: 0, c: 0 });
    setTimeRemaining(35);
    setScore(0);
    setIsPlaying(true);
    playCoinSound();
  };

  const handleMove = (dr: number, dc: number) => {
    if (!isPlaying) return;
    const nr = playerPos.r + dr;
    const nc = playerPos.c + dc;

    // Check bounds
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      if (MAZE_GRID[nr][nc] === 0) {
        setPlayerPos({ r: nr, c: nc });
        playRetroBeep(520, "sine", 0.05);

        // Escape Victory!
        if (nr === 7 && nc === 7) {
          handleVictory();
        }
      } else {
        // wall hit feedback
        playRetroBeep(150, "triangle", 0.08);
      }
    }
  };

  const handleVictory = () => {
    setIsPlaying(false);
    const finalScore = 200 + timeRemaining * 8; // bonus points for fast escape!
    setScore(finalScore);
    playCoinSound();
    onGameOver(finalScore);
    alert(`🎉 ESCAPE SUCCESSFUL! Score: ${finalScore} Coins!`);
  };

  const handleTimeOut = () => {
    setIsPlaying(false);
    playRetroBeep(120, "sawtooth", 0.4);
    onGameOver(0);
    alert("💀 SYSTEM TIMEOUT! Maze radiation corrupted your escape pod.");
  };

  // Keyboard support mapping
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === "ArrowUp" || e.key === "w") handleMove(-1, 0);
      if (e.key === "ArrowDown" || e.key === "s") handleMove(1, 0);
      if (e.key === "ArrowLeft" || e.key === "a") handleMove(0, -1);
      if (e.key === "ArrowRight" || e.key === "d") handleMove(0, 1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [playerPos, isPlaying]);

  return (
    <div className="flex flex-col items-center bg-slate-900/90 text-white p-5 rounded-2xl w-full max-w-sm mx-auto font-mono text-center select-none">
      <h3 className="text-xs font-black text-pink-400 tracking-wider mb-2 uppercase">🕸️ CYBER MAZE ESCAPE</h3>

      {isPlaying ? (
        <div className="w-full">
          <div className="flex justify-between items-center text-[10px] text-slate-400 px-1 mb-3">
            <span>START: <b className="text-emerald-400">Green</b>, END: <b className="text-yellow-400">Portal</b></span>
            <span>Time Left: <b className="text-rose-500 font-extrabold">{timeRemaining}s</b></span>
          </div>

          {/* Maze Grid Display */}
          <div className="grid grid-cols-8 gap-1 bg-slate-950 p-2.5 rounded-xl border-2 border-slate-800 w-64 h-64 mx-auto mb-4">
            {MAZE_GRID.map((row, r) =>
              row.map((cell, c) => {
                const isPlayer = playerPos.r === r && playerPos.c === c;
                const isGoal = r === 7 && c === 7;
                return (
                  <div
                    key={`${r}-${c}`}
                    className={`rounded transition-all duration-150 flex items-center justify-center text-[10px] ${
                      isPlayer
                        ? "bg-emerald-400 border-2 border-white text-emerald-950 font-black scale-105 animate-pulse"
                        : isGoal
                        ? "bg-yellow-400 border border-yellow-200 text-slate-950 font-black animate-ping"
                        : cell === 1
                        ? "bg-indigo-950 border border-indigo-700/40"
                        : "bg-slate-900"
                    }`}
                  >
                    {isPlayer ? "🦖" : isGoal ? "🌀" : ""}
                  </div>
                );
              })
            )}
          </div>

          <p className="text-[9px] text-pink-300">Use keyboard ARROW keys or buttons below to travel.</p>

          {/* Controls button layout */}
          <div className="flex justify-center gap-1.5 mt-3 max-w-[160px] mx-auto">
            <button
              onClick={() => handleMove(0, -1)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-xs"
            >
              ◀
            </button>
            <div className="flex flex-col gap-1.5">
              <button
                onClick={() => handleMove(-1, 0)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-xs"
              >
                ▲
              </button>
              <button
                onClick={() => handleMove(1, 0)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-xs"
              >
                ▼
              </button>
            </div>
            <button
              onClick={() => handleMove(0, 1)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-xs"
            >
              ▶
            </button>
          </div>
        </div>
      ) : (
        <div className="py-8">
          <p className="text-xs text-slate-400 mb-6 px-4">
            Navigate the cyber grid starting from top-left, traveling layout paths to escape at the portal (🌀 bottom-right)!
          </p>
          <button
            id="maze-start-btn"
            onClick={startGame}
            className="px-8 py-3 bg-pink-500 hover:bg-pink-400 text-slate-950 font-black rounded-xl cursor-pointer transition border-b-4 border-pink-800 active:border-b-0"
          >
            ESCAPE MATRIX
          </button>
        </div>
      )}
    </div>
  );
}
