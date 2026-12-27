import React, { useState, useEffect, useRef } from "react";
import { playRetroBeep, playCoinSound, playExplosionSound } from "../utils/audio";

interface FlappyPixelProps {
  onGameOver: (score: number) => void;
}

interface Obstacle {
  x: number;
  gapY: number;
  gapSize: number;
  width: number;
  passed: boolean;
}

export default function FlappyPixelGame({ onGameOver }: FlappyPixelProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loopRef = useRef<number | null>(null);

  // Use state refs to run inside requestAnimationFrame
  const gameRef = useRef({
    birdY: 100,
    velocity: 0,
    gravity: 0.15,
    lift: -3.5,
    obstacles: [] as Obstacle[],
    score: 0,
    speed: 1.5,
    tick: 0
  });

  const triggerFly = () => {
    if (!isPlaying) return;
    gameRef.current.velocity = gameRef.current.lift;
    playRetroBeep(480, "triangle", 0.05);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        triggerFly();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying]);

  const startGame = () => {
    gameRef.current = {
      birdY: 100,
      velocity: 0,
      gravity: 0.18,
      lift: -3.8,
      obstacles: [],
      score: 0,
      speed: 1.6,
      tick: 0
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
      const state = gameRef.current;
      state.tick++;

      // Apply physics to bird
      state.velocity += state.gravity;
      state.birdY += state.velocity;

      // Bound checking
      if (state.birdY < 5) {
        state.birdY = 5;
        state.velocity = 0;
      }
      if (state.birdY > 195) {
        // Crash
        playExplosionSound();
        setIsPlaying(false);
        onGameOver(state.score);
        return;
      }

      // Span obstacles
      if (state.tick % 100 === 0 || state.obstacles.length === 0) {
        const gapY = 40 + Math.random() * 80; // center Y of gap 40 to 120
        const gapSize = 55;
        state.obstacles.push({
          x: 310,
          gapY,
          gapSize,
          width: 25,
          passed: false
        });
      }

      // Move and check collision
      state.obstacles.forEach((obs) => {
        obs.x -= state.speed;

        // Collision Check (Bird is hardcoded at x=60 with radius 6)
        const bx = 60;
        const by = state.birdY;
        const radius = 6;

        if (bx + radius > obs.x && bx - radius < obs.x + obs.width) {
          // Inside columns X range
          if (by - radius < obs.gapY - obs.gapSize / 2 || by + radius > obs.gapY + obs.gapSize / 2) {
            // Impact!
            playExplosionSound();
            setIsPlaying(false);
            onGameOver(state.score);
            return;
          }
        }

        // Passed score increment
        if (!obs.passed && obs.x + obs.width < 60) {
          obs.passed = true;
          state.score += 25;
          setScore(state.score);
          playRetroBeep(620, "sine", 0.08);

          // Speed up the game slowly
          if (state.score % 100 === 0) {
            state.speed += 0.35;
          }
        }
      });

      // Filter passed columns
      state.obstacles = state.obstacles.filter((obs) => obs.x > -40);

      // Render
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Background lines pattern
      ctx.fillStyle = "#1e293b";
      for (let i = 0; i < canvas.width; i += 25) {
        ctx.fillRect(i, 0, 1, canvas.height);
      }

      // Draw obstacles columns
      state.obstacles.forEach((obs) => {
        ctx.fillStyle = "#4ade80"; // green column
        // Top column
        ctx.fillRect(obs.x, 0, obs.width, obs.gapY - obs.gapSize / 2);
        // Bottom column
        ctx.fillRect(obs.x, obs.gapY + obs.gapSize / 2, obs.width, canvas.height - (obs.gapY + obs.gapSize / 2));
        
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(obs.x, obs.gapY - obs.gapSize / 2 - 4, obs.width, 4);
        ctx.fillRect(obs.x, obs.gapY + obs.gapSize / 2, obs.width, 4);
      });

      // Draw Flappy Pixel Bird
      ctx.fillStyle = "#facc15"; // yellow bird
      ctx.beginPath();
      ctx.arc(60, state.birdY, 6, 0, Math.PI * 2);
      ctx.fill();

      // Wing indicator
      ctx.fillStyle = "#eab308";
      ctx.fillRect(54, state.birdY - 2, 4, 4);

      // Eye
      ctx.fillStyle = "#000000";
      ctx.fillRect(62, state.birdY - 3, 2, 2);

      loopRef.current = requestAnimationFrame(run);
    };

    loopRef.current = requestAnimationFrame(run);

    return () => {
      if (loopRef.current) cancelAnimationFrame(loopRef.current);
    };
  }, [isPlaying]);

  return (
    <div className="flex flex-col items-center bg-slate-950 text-white p-5 rounded-2xl w-full max-w-sm mx-auto font-mono text-center relative overflow-hidden select-none">
      <h3 className="text-xs font-black text-yellow-400 tracking-wider mb-1 uppercase">🎈 FLAPPY PIXEL WING</h3>
      
      {isPlaying ? (
        <div className="w-full">
          <div className="flex justify-between items-center text-[10px] text-slate-400 px-1 mb-2">
            <span>Score: <b className="text-white font-extrabold">{score}</b></span>
            <span>Target: <b className="text-pink-400 font-extrabold">Reach 200+</b></span>
          </div>

          <div
            onClick={triggerFly}
            className="cursor-pointer active:scale-98"
          >
            <canvas
              ref={canvasRef}
              width={300}
              height={200}
              className="w-full h-48 bg-slate-900 border-2 border-slate-800 rounded-xl block"
            />
          </div>

          <p className="text-[9px] text-yellow-300 mt-2.5">
            TAP / CLICK directly on the screen or keyboard spacebar to ascend!
          </p>

          <button
            onClick={triggerFly}
            className="w-full py-2.5 bg-yellow-500 active:bg-yellow-400 text-slate-950 font-black text-xs rounded-xl mt-3 shadow select-none"
          >
            FLAP LEAP! 🚀
          </button>
        </div>
      ) : (
        <div className="py-8">
          <p className="text-xs text-slate-400 mb-6 px-4">
            Glide between green hazard pipe barriers without touching them. Speed climbs!
          </p>
          <button
            id="flappy-start-btn"
            onClick={startGame}
            className="px-8 py-3 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black rounded-xl cursor-pointer transition border-b-4 border-yellow-700 active:border-b-0"
          >
            LAUNCH MISSION
          </button>
        </div>
      )}
    </div>
  );
}
