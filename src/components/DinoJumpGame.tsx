import React, { useState, useEffect, useRef } from "react";
import { playRetroBeep, playCoinSound, playExplosionSound } from "../utils/audio";

interface DinoProps {
  onGameOver: (score: number) => void;
}

interface Obstacle {
  x: number;
  width: number;
  height: number;
}

export default function DinoJumpGame({ onGameOver }: DinoProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loopRef = useRef<number | null>(null);

  const stateRef = useRef({
    dinoY: 150, // ground is at 150 (dino height 20 means y 130 to 150)
    velocity: 0,
    isJumping: false,
    obstacles: [] as Obstacle[],
    score: 0,
    tick: 0,
    speed: 2.2
  });

  const triggerJump = () => {
    if (!isPlaying) return;
    const state = stateRef.current;
    if (!state.isJumping) {
      state.velocity = -5.8;
      state.isJumping = true;
      playRetroBeep(380, "triangle", 0.08);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Spacebar" || e.key === "ArrowUp") {
        e.preventDefault();
        triggerJump();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying]);

  const startGame = () => {
    stateRef.current = {
      dinoY: 155,
      velocity: 0,
      isJumping: false,
      obstacles: [],
      score: 0,
      tick: 0,
      speed: 2.3
    };
    setScore(0);
    setIsPlaying(true);
    playCoinSound();
  };

  useEffect(() => {
    if (!isPlaying) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const run = () => {
      const state = stateRef.current;
      state.tick++;

      // Gravity updates
      if (state.isJumping) {
        state.velocity += 0.22; // gravity pull
        state.dinoY += state.velocity;
        if (state.dinoY >= 155) {
          state.dinoY = 155;
          state.velocity = 0;
          state.isJumping = false;
        }
      }

      // Spawn random cacti obstacles
      if (state.obstacles.length === 0 || (state.tick % 110 === 0 && Math.random() > 0.4)) {
        const h = Math.floor(Math.random() * 15) + 14; // height 14-29
        state.obstacles.push({
          x: 310,
          width: 8,
          height: h
        });
      }

      // Move obstacles and verify safety collisions
      state.obstacles.forEach((obs) => {
        obs.x -= state.speed;

        // Collision Check: Dino is at constant x=50, width 14, height 20. ground y=155.
        // dinosaur box: x left=50, right=64. dinoY bottom=155, top=dinoY-20.
        const dinoLeft = 50;
        const dinoRight = 64;
        const dinoBottom = state.dinoY;
        const dinoTop = state.dinoY - 18;

        const obsLeft = obs.x;
        const obsRight = obs.x + obs.width;
        const obsBottom = 155;
        const obsTop = 155 - obs.height;

        if (dinoRight > obsLeft && dinoLeft < obsRight) {
          // Inside horizontal overlap
          if (dinoBottom > obsTop) {
            // Smash cactus!
            playExplosionSound();
            setIsPlaying(false);
            onGameOver(state.score);
            return;
          }
        }
      });

      // Clear off-screen cacti and earn points
      const initialCount = state.obstacles.length;
      state.obstacles = state.obstacles.filter((obs) => obs.x > -15);
      const clearedAmount = initialCount - state.obstacles.length;
      if (clearedAmount > 0) {
        state.score += 30;
        setScore(state.score);
        playRetroBeep(600, "sine", 0.05);

        // Accelerate
        state.speed += 0.12;
      }

      // Draw View
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Floor line
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 155, canvas.width, 2);

      // Moving floor ground dots
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      for (let i = 0; i < canvas.width; i += 30) {
        const shiftX = (i - (state.tick * state.speed) % 30);
        ctx.fillRect(shiftX, 159, 2, 2);
      }

      // Draw T-Rex Dino
      ctx.fillStyle = "#10b981"; // Emerald green
      const dy = state.dinoY;
      ctx.fillRect(50, dy - 18, 14, 18); // Main body
      ctx.fillStyle = "#047857";
      ctx.fillRect(56, dy - 18, 8, 6); // head jaws
      ctx.fillRect(50, dy, 3, 3); // front foot
      ctx.fillRect(58, dy, 3, 3); // back foot

      // Draw Obstacles (cacti)
      ctx.fillStyle = "#f43f5e"; // Rose glowing hazard cacti
      state.obstacles.forEach((obs) => {
        ctx.fillRect(obs.x, 155 - obs.height, obs.width, obs.height);
        // little side branch structures
        ctx.fillRect(obs.x - 3, 155 - Math.floor(obs.height * 0.7), 3, 3);
        ctx.fillRect(obs.x + obs.width, 155 - Math.floor(obs.height * 0.5), 3, 3);
      });

      loopRef.current = requestAnimationFrame(run);
    };

    loopRef.current = requestAnimationFrame(run);

    return () => {
      if (loopRef.current) cancelAnimationFrame(loopRef.current);
    };
  }, [isPlaying]);

  return (
    <div className="flex flex-col items-center bg-slate-950 text-white p-5 rounded-2xl w-full max-w-sm mx-auto font-mono text-center select-none relative">
      <h3 className="text-xs font-black text-emerald-400 tracking-wider mb-1 uppercase">🦖 DINO DASH RUNNER</h3>

      {isPlaying ? (
        <div className="w-full">
          <div className="flex justify-between items-center text-[10px] text-slate-400 px-1 mb-2">
            <span>Score: <b className="text-white font-extrabold">{score}</b></span>
            <span>Speed: <b className="text-emerald-400">⚡ ACTIVE</b></span>
          </div>

          <div onClick={triggerJump} className="cursor-pointer active:scale-98">
            <canvas
              ref={canvasRef}
              width={300}
              height={200}
              className="w-full h-48 bg-slate-900 border-2 border-slate-800 rounded-xl block"
            />
          </div>

          <p className="text-[9px] text-[#4ade80] mt-2.5">
            Press SPACEBAR / UP ARROW or CLICK canvas to Jump!
          </p>

          <button
            onClick={triggerJump}
            className="w-full py-2 bg-emerald-600 active:bg-emerald-500 font-black text-xs rounded-xl mt-3 shadow select-none"
          >
            UP JUMP 🦖
          </button>
        </div>
      ) : (
        <div className="py-8">
          <p className="text-xs text-slate-400 mb-6 px-4">
            Jump over the radioactive rose cacti obstacles to secure maximum pilot score logs!
          </p>
          <button
            id="dino-start-btn"
            onClick={startGame}
            className="px-8 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl cursor-pointer transition border-b-4 border-emerald-800 active:border-b-0"
          >
            LAUNCH MISSION
          </button>
        </div>
      )}
    </div>
  );
}
