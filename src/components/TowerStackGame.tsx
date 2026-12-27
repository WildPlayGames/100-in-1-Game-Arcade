import React, { useState, useEffect, useRef } from "react";
import { playRetroBeep, playCoinSound, playExplosionSound, playUpgradeSound } from "../utils/audio";

interface TowerStackProps {
  onGameOver: (score: number) => void;
}

interface StackBlock {
  y: number;
  x: number;
  width: number;
  color: string;
}

const BLOCK_COLORS = [
  "#f43f5e", // Rose
  "#ec4899", // Pink
  "#8b5cf6", // Purple
  "#3b82f6", // Blue
  "#06b6d4", // Cyan
  "#10b981", // Emerald
  "#f59e0b"  // Golden orange
];

export default function TowerStackGame({ onGameOver }: TowerStackProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [stackHeight, setStackHeight] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loopRef = useRef<number | null>(null);

  const gameStateRef = useRef({
    score: 0,
    stack: [] as StackBlock[],
    currentBlockX: 0,
    currentBlockWidth: 100,
    currentBlockSpeed: 2,
    direction: 1, // 1 is right, -1 is left
    blockHeight: 18,
    activeY: 170
  });

  const startGame = () => {
    gameStateRef.current = {
      score: 0,
      stack: [
        { y: 190, x: 100, width: 100, color: "#475569" } // base block
      ],
      currentBlockX: 0,
      currentBlockWidth: 100,
      currentBlockSpeed: 2.2,
      direction: 1,
      blockHeight: 16,
      activeY: 190 - 16
    };
    setScore(0);
    setStackHeight(0);
    setIsPlaying(true);
    playCoinSound();
  };

  const placeBlock = () => {
    if (!isPlaying) return;
    const state = gameStateRef.current;
    const stack = state.stack;
    const lastBlock = stack[stack.length - 1];

    // Determine overlapping coordinates
    const leftBound = Math.max(state.currentBlockX, lastBlock.x);
    const rightBound = Math.min(state.currentBlockX + state.currentBlockWidth, lastBlock.x + lastBlock.width);
    const overlapWidth = rightBound - leftBound;

    if (overlapWidth <= 0) {
      // Completely missed the stack!
      playExplosionSound();
      setIsPlaying(false);
      onGameOver(state.score);
      return;
    }

    // Perfect alignment bonus check
    const alignmentDifference = Math.abs(state.currentBlockX - lastBlock.x);
    let scoreAdd = 50;
    if (alignmentDifference < 3.5) {
      scoreAdd += 50; // Double points for perfect stack!
      playUpgradeSound();
      // Snap it to perfect alignments
      state.currentBlockX = lastBlock.x;
    } else {
      playRetroBeep(420, "sine", 0.08);
    }

    // Add block to the permanent stack
    const newBlock: StackBlock = {
      y: state.activeY,
      x: leftBound,
      width: overlapWidth,
      color: BLOCK_COLORS[stack.length % BLOCK_COLORS.length]
    };
    stack.push(newBlock);

    state.score += scoreAdd;
    setScore(state.score);
    setStackHeight(stack.length - 1);

    // Setup next block rolling
    state.currentBlockWidth = overlapWidth;
    state.currentBlockX = 0;
    state.currentBlockSpeed = Math.min(6, 2.2 + stack.length * 0.16); // progressive speed
    state.direction = 1;

    // Shift camera down when stack gets tall (keep activeY within game view viewport bounds)
    if (state.activeY <= 60) {
      // shift all blocks downwards!
      stack.forEach((b) => (b.y += state.blockHeight));
    } else {
      state.activeY -= state.blockHeight;
    }
  };

  // Spacebar listener handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Spacebar" || e.key === "Enter") {
        e.preventDefault();
        placeBlock();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying]);

  // Main canvas animation loop
  useEffect(() => {
    if (!isPlaying) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const run = () => {
      const state = gameStateRef.current;

      // Update current block position
      state.currentBlockX += state.direction * state.currentBlockSpeed;
      if (state.currentBlockX + state.currentBlockWidth > canvas.width) {
        state.currentBlockX = canvas.width - state.currentBlockWidth;
        state.direction = -1;
      } else if (state.currentBlockX < 0) {
        state.currentBlockX = 0;
        state.direction = 1;
      }

      // Draw Screen
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw background guidelines grid
      ctx.fillStyle = "#1e293b";
      for (let i = 0; i < canvas.height; i += 16) {
        ctx.fillRect(0, i, canvas.width, 0.5);
      }

      // Draw stack
      state.stack.forEach((block) => {
        ctx.fillStyle = block.color;
        ctx.fillRect(block.x, block.y, block.width, state.blockHeight - 1);
        ctx.strokeStyle = "rgba(255,255,255,0.2)";
        ctx.strokeRect(block.x, block.y, block.width, state.blockHeight - 1);
      });

      // Draw Active rolling Block
      ctx.fillStyle = BLOCK_COLORS[state.stack.length % BLOCK_COLORS.length];
      ctx.fillRect(state.currentBlockX, state.activeY, state.currentBlockWidth, state.blockHeight - 1);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.strokeRect(state.currentBlockX, state.activeY, state.currentBlockWidth, state.blockHeight - 1);

      loopRef.current = requestAnimationFrame(run);
    };

    loopRef.current = requestAnimationFrame(run);

    return () => {
      if (loopRef.current) cancelAnimationFrame(loopRef.current);
    };
  }, [isPlaying]);

  return (
    <div className="flex flex-col items-center bg-slate-950 text-white p-5 rounded-2xl w-full max-w-sm mx-auto font-mono text-center select-none relative">
      <h3 className="text-xs font-black text-rose-400 tracking-wider mb-1 uppercase">🧱 NEON STACK TOWER</h3>

      {isPlaying ? (
        <div className="w-full">
          <div className="flex justify-between items-center text-[10px] text-slate-400 px-1 mb-2">
            <span>Score: <b className="text-white font-extrabold">{score}</b></span>
            <span>Blocks stacked: <b className="text-rose-400 font-extrabold">{stackHeight}</b></span>
          </div>

          <canvas
            ref={canvasRef}
            width={300}
            height={200}
            onClick={placeBlock}
            className="w-full h-48 bg-slate-900 border-2 border-slate-800 rounded-xl block cursor-pointer"
          />

          <p className="text-[9px] text-zinc-400 mt-2.5">
            Press SPACEBAR or CLICK canvas to place active block on top of stack!
          </p>

          <button
            onClick={placeBlock}
            className="w-full py-2 bg-rose-600 active:bg-rose-500 font-black text-xs rounded-xl mt-3 shadow select-none"
          >
            DROP BLOCK 🧱
          </button>
        </div>
      ) : (
        <div className="py-8">
          <p className="text-xs text-slate-400 mb-6 px-4">
            Align moving glowing blocks right on top of each other! Missed parts get cut off.
          </p>
          <button
            id="stack-start-btn"
            onClick={startGame}
            className="px-8 py-3 bg-rose-500 hover:bg-rose-400 text-slate-950 font-black rounded-xl cursor-pointer transition border-b-4 border-rose-800 active:border-b-0"
          >
            LAUNCH MISSION
          </button>
        </div>
      )}
    </div>
  );
}
