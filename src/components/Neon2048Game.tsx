import React, { useState, useEffect } from "react";
import { playRetroBeep, playCoinSound } from "../utils/audio";

interface Neon2048Props {
  onGameOver: (score: number) => void;
}

export default function Neon2048Game({ onGameOver }: Neon2048Props) {
  const [board, setBoard] = useState<number[][]>(() => createInitialBoard());
  const [score, setScore] = useState(0);
  const [isGameOverState, setIsGameOverState] = useState(false);

  function createInitialBoard() {
    let initial = Array(4).fill(null).map(() => Array(4).fill(0));
    addRandomTile(initial);
    addRandomTile(initial);
    return initial;
  }

  function addRandomTile(grid: number[][]) {
    let emptyCells = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (grid[r][c] === 0) {
          emptyCells.push({ r, c });
        }
      }
    }
    if (emptyCells.length > 0) {
      const { r, c } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
      grid[r][c] = Math.random() > 0.9 ? 4 : 2;
    }
  }

  const startGame = () => {
    setBoard(createInitialBoard());
    setScore(0);
    setIsGameOverState(false);
    playCoinSound();
  };

  const slideLeft = (grid: number[][]): { next: number[][], points: number } => {
    let points = 0;
    let nextGrid = grid.map((row) => {
      // 1. Shift non-zero to left
      let shifted = row.filter((v) => v !== 0);
      // 2. Merge identical adjacent
      let merged: number[] = [];
      for (let i = 0; i < shifted.length; i++) {
        if (shifted[i] === shifted[i + 1]) {
          merged.push(shifted[i] * 2);
          points += shifted[i] * 2;
          i++; // skip next merged
        } else {
          merged.push(shifted[i]);
        }
      }
      // 3. Fill up back with zeros
      while (merged.length < 4) {
        merged.push(0);
      }
      return merged;
    });
    return { next: nextGrid, points };
  };

  const rotateGridRight = (grid: number[][]): number[][] => {
    let rotated = Array(4).fill(null).map(() => Array(4).fill(0));
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        rotated[c][3 - r] = grid[r][c];
      }
    }
    return rotated;
  };

  const handleMove = (dir: "LEFT" | "RIGHT" | "UP" | "DOWN") => {
    if (isGameOverState) return;

    let current = board.map(row => [...row]);
    let movesToRotate = 0;

    if (dir === "LEFT") movesToRotate = 0;
    else if (dir === "DOWN") movesToRotate = 1;
    else if (dir === "RIGHT") movesToRotate = 2;
    else if (dir === "UP") movesToRotate = 3;

    // Rotate to make moving LEFT reuse slideLeft math
    for (let i = 0; i < movesToRotate; i++) {
      current = rotateGridRight(current);
    }

    const { next, points } = slideLeft(current);
    let finalGrid = next;

    // Re-rotate back
    const restoreRotations = (4 - movesToRotate) % 4;
    for (let i = 0; i < restoreRotations; i++) {
      finalGrid = rotateGridRight(finalGrid);
    }

    // Verify grid actually changed!
    let changed = JSON.stringify(finalGrid) !== JSON.stringify(board);

    if (changed) {
      addRandomTile(finalGrid);
      setBoard(finalGrid);
      const nextScore = score + points;
      setScore(nextScore);
      playRetroBeep(440, "sine", 0.05);

      // Verify if moves left
      if (checkIsGameOver(finalGrid)) {
        setIsGameOverState(true);
        onGameOver(nextScore);
      }
    }
  };

  const checkIsGameOver = (grid: number[][]): boolean => {
    // Has empty cell?
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (grid[r][c] === 0) return false;
      }
    }
    // Has merge-able adjacents?
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = grid[r][c];
        if (r < 3 && val === grid[r + 1][c]) return false;
        if (c < 3 && val === grid[r][c + 1]) return false;
      }
    }
    return true;
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === "ArrowLeft" || e.key === "a") handleMove("LEFT");
      if (e.key === "ArrowRight" || e.key === "d") handleMove("RIGHT");
      if (e.key === "ArrowUp" || e.key === "w") handleMove("UP");
      if (e.key === "ArrowDown" || e.key === "s") handleMove("DOWN");
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [board, score, isGameOverState]);

  const getTileColor = (val: number): string => {
    switch (val) {
      case 2: return "bg-indigo-950/85 text-indigo-400 border-indigo-500/30";
      case 4: return "bg-sky-950/85 text-sky-400 border-sky-500/30";
      case 8: return "bg-teal-950/85 text-teal-400 border-teal-500/30";
      case 16: return "bg-emerald-950/85 text-emerald-400 border-emerald-500/30";
      case 32: return "bg-yellow-950/85 text-yellow-400 border-yellow-500/30";
      case 64: return "bg-orange-950/85 text-orange-400 border-orange-500/30";
      case 128: return "bg-red-950/85 text-red-400 border-red-500/30";
      case 256: return "bg-fuchsia-950/85 text-fuchsia-400 border-fuchsia-500/30";
      case 512: return "bg-purple-950/85 text-purple-400 border-purple-500/30";
      case 1024: return "bg-pink-950/85 text-pink-400 border-pink-500/30";
      case 2048: return "bg-purple-900 border-purple-400 text-yellow-300";
      default: return "bg-slate-900 text-transparent border-slate-800/20";
    }
  };

  return (
    <div className="flex flex-col items-center bg-slate-950 text-white p-5 rounded-2xl w-full max-w-sm mx-auto font-mono text-center select-none relative">
      <h3 className="text-xs font-black text-indigo-300 tracking-wider mb-2 uppercase">🔢 NEON SWIPE 2048</h3>

      <div className="flex justify-between items-center text-[10px] text-slate-400 w-full px-1 mb-3">
        <span>Score: <b className="text-[#38bdf8] font-extrabold">{score}</b></span>
        <span>Moves: <b className="text-indigo-400">Arrow keys</b></span>
      </div>

      {/* Grid container */}
      <div className="grid grid-cols-4 gap-2 bg-slate-900 p-2.5 rounded-xl border border-slate-800 w-64 h-64 mb-4">
        {board.flat().map((tileVal, idx) => (
          <div
            key={idx}
            className={`flex items-center justify-center text-xs font-black rounded-lg border-2 transition-all duration-150 ${getTileColor(tileVal)}`}
          >
            {tileVal > 0 ? tileVal : ""}
          </div>
        ))}
      </div>

      {isGameOverState ? (
        <div className="space-y-3 pt-2">
          <p className="text-rose-500 font-bold text-xs uppercase animate-pulse">☠️ MATRIC GRID UNSTABLE (DEADLOCK)</p>
          <button
            onClick={startGame}
            className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl cursor-pointer shadow border-b-4 border-indigo-800 active:border-b-0"
          >
            PLAY AGAIN
          </button>
        </div>
      ) : (
        <div className="w-full space-y-4">
          <p className="text-[9px] text-slate-400 uppercase leading-normal">
            Use keyboard arrows / WASD or taps below to merge tiles!
          </p>

          <div className="flex justify-center gap-1.5 max-w-[180px] mx-auto">
            <button
              onClick={() => handleMove("LEFT")}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-[10px] font-bold"
            >
              ◀
            </button>
            <div className="flex flex-col gap-1.5">
              <button
                onClick={() => handleMove("UP")}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-[10px] font-bold"
              >
                ▲
              </button>
              <button
                onClick={() => handleMove("DOWN")}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-[10px] font-bold"
              >
                ▼
              </button>
            </div>
            <button
              onClick={() => handleMove("RIGHT")}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-[10px] font-bold"
              >
              ▶
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
