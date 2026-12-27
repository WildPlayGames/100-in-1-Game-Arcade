import React, { useState, useEffect, useRef } from "react";
import { playRetroBeep, playCoinSound, playExplosionSound } from "../utils/audio";

interface SnakeGameProps {
  onGameOver: (score: number) => void;
}

export default function SnakeGame({ onGameOver }: SnakeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [highScore, setHighScore] = useState(() => {
    return Number(localStorage.getItem("retro_arcade_snake_hs") || "0");
  });

  const GRID_SIZE = 15;
  const CELL_COUNT = 20; // 20x20 cell board on a 300x300 canvas

  // Game level state refs to prevent re-renders on game loops
  const snakeRef = useRef<{ x: number; y: number }[]>([
    { x: 10, y: 10 },
    { x: 10, y: 11 },
    { x: 10, y: 12 },
  ]);
  const directionRef = useRef<{ x: number; y: number }>({ x: 0, y: -1 });
  const foodRef = useRef<{ x: number; y: number }>({ x: 5, y: 5 });
  const gameIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Generate new food location not inside snake
  const spawnFood = () => {
    let newFood;
    while (!newFood) {
      const fx = Math.floor(Math.random() * CELL_COUNT);
      const fy = Math.floor(Math.random() * CELL_COUNT);
      const onSnake = snakeRef.current.some((c) => c.x === fx && c.y === fy);
      if (!onSnake) {
        newFood = { x: fx, y: fy };
      }
    }
    foodRef.current = newFood;
  };

  const resetGame = () => {
    snakeRef.current = [
      { x: 10, y: 10 },
      { x: 10, y: 11 },
      { x: 10, y: 12 },
    ];
    directionRef.current = { x: 0, y: -1 };
    spawnFood();
    setScore(0);
    setHasStarted(true);
    setIsPaused(false);
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault(); // prevent page scrolling
      }

      if (isPaused || !hasStarted) {
        if (e.key === " ") {
          resetGame();
        }
        return;
      }

      const dir = directionRef.current;
      switch (e.key) {
        case "ArrowUp":
          if (dir.y === 0) {
            directionRef.current = { x: 0, y: -1 };
            playRetroBeep(350, "square", 0.05);
          }
          break;
        case "ArrowDown":
          if (dir.y === 0) {
            directionRef.current = { x: 0, y: 1 };
            playRetroBeep(350, "square", 0.05);
          }
          break;
        case "ArrowLeft":
          if (dir.x === 0) {
            directionRef.current = { x: -1, y: 0 };
            playRetroBeep(350, "square", 0.05);
          }
          break;
        case "ArrowRight":
          if (dir.x === 0) {
            directionRef.current = { x: 1, y: 0 };
            playRetroBeep(350, "square", 0.05);
          }
          break;
        case "p":
        case "P":
          setIsPaused(true);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPaused, hasStarted]);

  // On Screen controls for handheld feel
  const changeDirection = (x: number, y: number) => {
    if (isPaused || !hasStarted) return;
    const dir = directionRef.current;
    if (x !== 0 && dir.x === 0) {
      directionRef.current = { x, y: 0 };
      playRetroBeep(320, "square", 0.04);
    } else if (y !== 0 && dir.y === 0) {
      directionRef.current = { x: 0, y };
      playRetroBeep(320, "square", 0.04);
    }
  };

  // Main game ticks
  useEffect(() => {
    if (isPaused || !hasStarted) {
      if (gameIntervalRef.current) clearInterval(gameIntervalRef.current);
      return;
    }

    const gameTick = () => {
      const head = snakeRef.current[0];
      const dir = directionRef.current;
      const nextHead = { x: head.x + dir.x, y: head.y + dir.y };

      // Check wall crash
      if (
        nextHead.x < 0 ||
        nextHead.x >= CELL_COUNT ||
        nextHead.y < 0 ||
        nextHead.y >= CELL_COUNT
      ) {
        handleDeath();
        return;
      }

      // Check self crash
      const selfBite = snakeRef.current.some(
        (c) => c.x === nextHead.x && c.y === nextHead.y
      );
      if (selfBite) {
        handleDeath();
        return;
      }

      // Move snake
      const newSnake = [nextHead, ...snakeRef.current];

      // Check eat food
      const food = foodRef.current;
      if (nextHead.x === food.x && nextHead.y === food.y) {
        playCoinSound();
        spawnFood();
        setScore((prev) => {
          const nextScore = prev + 10;
          if (nextScore > highScore) {
            setHighScore(nextScore);
            localStorage.setItem("retro_arcade_snake_hs", String(nextScore));
          }
          return nextScore;
        });
      } else {
        newSnake.pop();
      }

      snakeRef.current = newSnake;
      drawCanvas();
    };

    const handleDeath = () => {
      playExplosionSound();
      setIsPaused(true);
      setHasStarted(false);
      onGameOver(score);
    };

    // Game interval gets faster as user score grows
    const intervalSpeed = Math.max(70, 150 - Math.floor(score / 50) * 8);
    gameIntervalRef.current = setInterval(gameTick, intervalSpeed);

    return () => {
      if (gameIntervalRef.current) clearInterval(gameIntervalRef.current);
    };
  }, [isPaused, hasStarted, score, highScore]);

  // Initial and constant rendering loop
  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear board with LCD retro green tint background
    ctx.fillStyle = "#1e293b"; // Charcoal grid back
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw coordinate grids subtly
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 0.5;
    for (let i = 0; i < CELL_COUNT; i++) {
      ctx.beginPath();
      ctx.moveTo(i * GRID_SIZE, 0);
      ctx.lineTo(i * GRID_SIZE, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * GRID_SIZE);
      ctx.lineTo(canvas.width, i * GRID_SIZE);
      ctx.stroke();
    }

    // Draw food
    ctx.fillStyle = "#f43f5e"; // bright rose red retro cherry
    ctx.shadowBlur = 8;
    ctx.shadowColor = "#f43f5e";
    ctx.fillRect(
      foodRef.current.x * GRID_SIZE + 2,
      foodRef.current.y * GRID_SIZE + 2,
      GRID_SIZE - 4,
      GRID_SIZE - 4
    );

    // Draw snake body with glowing retro green color
    ctx.shadowBlur = 10;
    ctx.shadowColor = "#22c55e";
    snakeRef.current.forEach((part, index) => {
      ctx.fillStyle = index === 0 ? "#4ade80" : "#16a34a"; // lighter green head
      ctx.fillRect(
        part.x * GRID_SIZE + 1,
        part.y * GRID_SIZE + 1,
        GRID_SIZE - 2,
        GRID_SIZE - 2
      );
    });

    // Reset shadow
    ctx.shadowBlur = 0;
  };

  useEffect(() => {
    drawCanvas();
  }, []);

  return (
    <div className="flex flex-col items-center bg-slate-900/60 p-4 rounded-xl border border-emerald-500/30 shadow-2xl">
      {/* Game HUD */}
      <div className="flex justify-between w-full max-w-[300px] mb-3 text-xs font-mono text-emerald-400">
        <div>SCORE: <span className="text-white font-bold">{score}</span></div>
        <div>HI-SCORE: <span className="text-emerald-300 font-bold">{highScore}</span></div>
      </div>

      <div className="relative border-4 border-slate-700 bg-slate-950 rounded-md overflow-hidden">
        <canvas
          ref={canvasRef}
          width={GRID_SIZE * CELL_COUNT}
          height={GRID_SIZE * CELL_COUNT}
          className="block max-w-full"
        />

        {/* Start / Pause overlay */}
        {(!hasStarted || isPaused) && (
          <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center font-mono p-4 text-center">
            {!hasStarted ? (
              <>
                <p className="text-emerald-400 text-lg mb-2 tracking-wide animate-pulse font-bold">
                  SNAKE CLASSIC
                </p>
                <p className="text-slate-400 text-xs mb-4 max-w-[200px]">
                  Eat the cherries, avoid the walls and eating yourself!
                </p>
                <button
                  id="snake-start-btn"
                  onClick={resetGame}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold border-b-4 border-emerald-800 active:border-b-0 cursor-pointer text-xs"
                >
                  START GAME [SPACE]
                </button>
              </>
            ) : (
              <>
                <p className="text-yellow-400 text-lg mb-4 font-bold">GAME PAUSED</p>
                <button
                  id="snake-resume-btn"
                  onClick={() => setIsPaused(false)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold border-b-4 border-emerald-800 active:border-b-0 cursor-pointer text-xs"
                >
                  RESUME GAME
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* On-screen control pad for handheld emulation look */}
      <div className="mt-5 select-none touch-none">
        <div className="grid grid-cols-3 gap-2 w-32 mx-auto">
          <div />
          <button
            id="control-up"
            onClick={() => changeDirection(0, -1)}
            type="button"
            className="h-10 w-10 flex items-center justify-center bg-slate-800 text-white border-2 border-slate-700 rounded-md active:bg-slate-700 hover:bg-slate-750 font-bold cursor-pointer text-sm"
          >
            ▲
          </button>
          <div />

          <button
            id="control-left"
            onClick={() => changeDirection(-1, 0)}
            type="button"
            className="h-10 w-10 flex items-center justify-center bg-slate-800 text-white border-2 border-slate-700 rounded-md active:bg-slate-700 hover:bg-slate-750 font-bold cursor-pointer text-sm"
          >
            ◀
          </button>
          <button
            id="control-reset"
            onClick={() => isPaused && hasStarted ? setIsPaused(false) : resetGame()}
            type="button"
            className="h-10 w-10 flex items-center justify-center bg-red-800 hover:bg-red-700 text-white text-[10px] uppercase font-bold border-2 border-red-900 rounded-full cursor-pointer"
          >
            Go
          </button>
          <button
            id="control-right"
            onClick={() => changeDirection(1, 0)}
            type="button"
            className="h-10 w-10 flex items-center justify-center bg-slate-800 text-white border-2 border-slate-700 rounded-md active:bg-slate-700 hover:bg-slate-750 font-bold cursor-pointer text-sm"
          >
            ▶
          </button>

          <div />
          <button
            id="control-down"
            onClick={() => changeDirection(0, 1)}
            type="button"
            className="h-10 w-10 flex items-center justify-center bg-slate-800 text-white border-2 border-slate-700 rounded-md active:bg-slate-700 hover:bg-slate-750 font-bold cursor-pointer text-sm"
          >
            ▼
          </button>
          <div />
        </div>
      </div>
    </div>
  );
}
