import React, { useState, useEffect, useRef } from "react";
import { playRetroBeep, playCoinSound, playExplosionSound } from "../utils/audio";

interface InvadersProps {
  onGameOver: (score: number) => void;
}

interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
}

interface Invader {
  x: number;
  y: number;
  width: number;
  height: number;
  active: boolean;
}

interface Projectile {
  x: number;
  y: number;
  active: boolean;
}

export default function InvadersGame({ onGameOver }: InvadersProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [playerX, setPlayerX] = useState(50); // percentage 0-100
  const [health, setHealth] = useState(100);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loopRef = useRef<number | null>(null);

  // Use refs for the state variables to use in requestAnimationFrame loop cleanly
  const stateRef = useRef({
    playerX: 50,
    projectiles: [] as Projectile[],
    invaders: [] as Invader[],
    stars: [] as Star[],
    score: 0,
    health: 100,
    keys: {} as Record<string, boolean>
  });

  // Handle keyboard inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "Space", " "].includes(e.key)) {
        e.preventDefault();
      }
      stateRef.current.keys[e.key] = true;

      if (e.key === " " || e.key === "Spacebar") {
        triggerFire();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      stateRef.current.keys[e.key] = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isPlaying]);

  const triggerFire = () => {
    if (!isPlaying) return;
    const { playerX, projectiles } = stateRef.current;
    projectiles.push({ x: playerX, y: 90, active: true });
    playRetroBeep(720, "sawtooth", 0.05);
  };

  const startGame = () => {
    stateRef.current = {
      playerX: 50,
      projectiles: [],
      invaders: [],
      stars: Array.from({ length: 15 }, () => ({
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 2 + 1,
        speed: Math.random() * 1 + 0.5
      })),
      score: 0,
      health: 100,
      keys: {}
    };
    setScore(0);
    setHealth(100);
    setIsPlaying(true);
    spawnInvaders();
    playCoinSound();
  };

  const spawnInvaders = () => {
    const nextInvaders: Invader[] = [];
    const rows = 3;
    const cols = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        nextInvaders.push({
          x: 15 + c * 17,
          y: 15 + r * 12,
          width: 8,
          height: 6,
          active: true
        });
      }
    }
    stateRef.current.invaders = nextInvaders;
  };

  // Main loop
  useEffect(() => {
    if (!isPlaying) return;

    let invaderDirection = 1;
    let tick = 0;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const run = () => {
      tick++;
      const speed = 1.2;
      const state = stateRef.current;

      // 1. Move Player
      if (state.keys["ArrowLeft"] || state.keys["a"]) {
        state.playerX = Math.max(5, state.playerX - speed);
      }
      if (state.keys["ArrowRight"] || state.keys["d"]) {
        state.playerX = Math.min(95, state.playerX + speed);
      }
      setPlayerX(state.playerX);

      // 2. Move Stars background
      state.stars.forEach(star => {
        star.y += star.speed;
        if (star.y > 100) {
          star.y = 0;
          star.x = Math.random() * 100;
        }
      });

      // 3. Move Projectiles
      state.projectiles.forEach(p => {
        p.y -= 2.5;
        if (p.y < 0) p.active = false;
      });
      state.projectiles = state.projectiles.filter(p => p.active);

      // 4. Move Invaders descending
      let changeDirection = false;
      state.invaders.forEach(inv => {
        if (!inv.active) return;
        inv.x += invaderDirection * 0.15;
        if (inv.x > 90 || inv.x < 10) changeDirection = true;
      });

      if (changeDirection) {
        invaderDirection *= -1;
        state.invaders.forEach(inv => {
          if (inv.active) inv.y += 3.5;
        });
      }

      // 5. Hit Collisions Projectile vs Invader
      state.projectiles.forEach(p => {
        state.invaders.forEach(inv => {
          if (!inv.active || !p.active) return;
          // check distance
          const dx = Math.abs(p.x - inv.x);
          const dy = Math.abs(p.y - inv.y);
          if (dx < 5 && dy < 4) {
            inv.active = false;
            p.active = false;
            state.score += 20;
            playRetroBeep(400, "square", 0.08);
          }
        });
      });
      setScore(state.score);

      // 6. Impact with Player
      state.invaders.forEach(inv => {
        if (!inv.active) return;
        if (inv.y > 83 && Math.abs(inv.x - state.playerX) < 8) {
          inv.active = false;
          state.health = Math.max(0, state.health - 25);
          playExplosionSound();
        }
        // Invaders reached bottom line
        if (inv.y >= 90) {
          inv.active = false;
          state.health = Math.max(0, state.health - 20);
          playExplosionSound();
        }
      });
      setHealth(state.health);

      // Clean up dead projectiles / level completion
      if (state.invaders.every(i => !i.active)) {
        spawnInvaders();
        state.score += 100;
        playRetroBeep(880, "sawtooth", 0.2);
      }

      if (state.health <= 0) {
        setIsPlaying(false);
        onGameOver(state.score);
        return;
      }

      // Render
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw background stars
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      state.stars.forEach(star => {
        ctx.fillRect(star.x * 3, star.y * 2, star.size, star.size);
      });

      // Draw Player ship
      ctx.fillStyle = "#22d3ee"; // Cyann neon
      ctx.strokeStyle = "#0891b2";
      ctx.lineWidth = 2;
      const px = state.playerX * 3;
      ctx.beginPath();
      ctx.moveTo(px, 175);
      ctx.lineTo(px - 10, 192);
      ctx.lineTo(px + 10, 192);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Draw Projectiles
      ctx.fillStyle = "#fb7185"; // Pink neon laser
      state.projectiles.forEach(p => {
        ctx.fillRect(p.x * 3 - 1.5, p.y * 2, 3, 7);
      });

      // Draw Invaders
      state.invaders.forEach(inv => {
        if (!inv.active) return;
        ctx.fillStyle = "#818cf8"; // Light Indigo alien
        ctx.fillRect(inv.x * 3 - 8, inv.y * 2 - 4, 16, 10);
        // draw eyes
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(inv.x * 3 - 5, inv.y * 2 - 2, 3, 3);
        ctx.fillRect(inv.x * 3 + 2, inv.y * 2 - 2, 3, 3);
      });

      loopRef.current = requestAnimationFrame(run);
    };

    loopRef.current = requestAnimationFrame(run);

    return () => {
      if (loopRef.current) cancelAnimationFrame(loopRef.current);
    };
  }, [isPlaying]);

  return (
    <div className="flex flex-col items-center bg-slate-950 text-white p-5 rounded-2xl w-full max-w-sm mx-auto font-mono text-center relative overflow-hidden select-none">
      <h3 className="text-xs font-black text-cyan-400 tracking-wider mb-1 uppercase">🛸 NEON GALAXY SHIP</h3>
      
      {isPlaying ? (
        <div className="w-full">
          <div className="flex justify-between items-center text-[10px] text-slate-400 px-1 mb-2">
            <span>Score: <b className="text-white font-extrabold">{score}</b></span>
            <span>Health: <b className="text-emerald-400 font-extrabold">{health}%</b></span>
          </div>

          <canvas
            ref={canvasRef}
            width={300}
            height={200}
            className="w-full h-48 bg-slate-900 border-2 border-slate-800 rounded-xl block"
          />

          <p className="text-[9px] text-indigo-300 mt-2.5">
            USE keyboard Left/Right arrows & Space key to laser-shoot!
          </p>

          <div className="flex justify-center gap-4 mt-3">
            <button
              onMouseDown={() => { stateRef.current.keys["ArrowLeft"] = true; }}
              onMouseUp={() => { stateRef.current.keys["ArrowLeft"] = false; }}
              className="px-4 py-2 bg-slate-800 active:bg-slate-700 text-xs rounded-xl border border-slate-700 select-none"
            >
              ◀ LEFT
            </button>
            <button
              onClick={triggerFire}
              className="px-6 py-2 bg-rose-600 active:bg-rose-500 font-black text-xs rounded-xl border border-rose-800 select-none"
            >
              🔥 LASER FIRE
            </button>
            <button
              onMouseDown={() => { stateRef.current.keys["ArrowRight"] = true; }}
              onMouseUp={() => { stateRef.current.keys["ArrowRight"] = false; }}
              className="px-4 py-2 bg-slate-800 active:bg-slate-700 text-xs rounded-xl border border-slate-700 select-none"
            >
              RIGHT ▶
            </button>
          </div>
        </div>
      ) : (
        <div className="py-8">
          <p className="text-xs text-slate-400 mb-6 px-4">
            Evade space invaders, protect the galaxy line, and earn higher pilot scores.
          </p>
          <button
            id="invaders-start-btn"
            onClick={startGame}
            className="px-8 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-xl cursor-pointer transition border-b-4 border-cyan-800 active:border-b-0"
          >
            LAUNCH MISSION
          </button>
        </div>
      )}
    </div>
  );
}
