import React, { useState, useEffect, useRef } from "react";
import { playLaserSound, playCoinSound, playExplosionSound } from "../utils/audio";

interface BrickBreakerProps {
  onGameOver: (score: number) => void;
}

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  points: number;
  health: number;
}

export default function BrickBreakerGame({ onGameOver }: BrickBreakerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [isPaused, setIsPaused] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [highScore, setHighScore] = useState(() => {
    return Number(localStorage.getItem("retro_arcade_breaker_hs") || "0");
  });

  const paddleWidth = 60;
  const paddleHeight = 10;
  const ballRadius = 6;

  // Track position inputs
  const paddleX = useRef(120);
  const ballPos = useRef({ x: 150, y: 220 });
  const ballSpeed = useRef({ x: 3, y: -3 });
  const bricks = useRef<Brick[]>([]);
  const animationFrameId = useRef<number | null>(null);

  const initBricks = () => {
    const rows = 4;
    const cols = 6;
    const brickW = 42;
    const brickH = 15;
    const gap = 5;
    const offsetTop = 35;
    const offsetLeft = 11;

    const colors = ["#f43f5e", "#f59e0b", "#10b981", "#3b82f6"];
    const points = [40, 30, 20, 10];

    const tempBricks: Brick[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        tempBricks.push({
          x: offsetLeft + c * (brickW + gap),
          y: offsetTop + r * (brickH + gap),
          w: brickW,
          h: brickH,
          color: colors[r],
          points: points[r],
          health: 1,
        });
      }
    }
    bricks.current = tempBricks;
  };

  const resetBall = () => {
    ballPos.current = { x: 150, y: 200 };
    ballSpeed.current = { x: (Math.random() > 0.5 ? 2.5 : -2.5), y: -3.5 };
  };

  const startNewGame = () => {
    setScore(0);
    setLives(3);
    initBricks();
    resetBall();
    setHasStarted(true);
    setIsPaused(false);
    paddleX.current = 120;
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === " ") {
        if (!hasStarted) {
          startNewGame();
        } else {
          setIsPaused(!isPaused);
        }
        return;
      }

      if (isPaused) return;

      if (e.key === "ArrowLeft") {
        paddleX.current = Math.max(0, paddleX.current - 20);
      } else if (e.key === "ArrowRight") {
        paddleX.current = Math.min(300 - paddleWidth, paddleX.current + 20);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPaused, hasStarted]);

  // Touch and Mouse movement inside the Canvas frame
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isPaused || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const relativeX = e.clientX - rect.left;
    paddleX.current = Math.min(300 - paddleWidth, Math.max(0, relativeX - paddleWidth / 2));
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (isPaused || !canvasRef.current || e.touches.length === 0) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const relativeX = e.touches[0].clientX - rect.left;
    paddleX.current = Math.min(300 - paddleWidth, Math.max(0, relativeX - paddleWidth / 2));
  };

  // Main game loop using RequestAnimationFrame for top-grade smoothness
  useEffect(() => {
    if (isPaused || !hasStarted) {
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
      return;
    }

    const update = () => {
      const ball = ballPos.current;
      const speed = ballSpeed.current;

      // Update position
      ball.x += speed.x;
      ball.y += speed.y;

      // Wall bounce: left / right
      if (ball.x - ballRadius <= 0) {
        ball.x = ballRadius;
        speed.x = -speed.x;
        playLaserSound();
      } else if (ball.x + ballRadius >= 300) {
        ball.x = 300 - ballRadius;
        speed.x = -speed.x;
        playLaserSound();
      }

      // Wall bounce: ceiling
      if (ball.y - ballRadius <= 0) {
        ball.y = ballRadius;
        speed.y = -speed.y;
        playLaserSound();
      }

      // Collision with paddle
      const paddle = paddleX.current;
      if (
        ball.y + ballRadius >= 265 &&
        ball.y - ballRadius <= 275 &&
        ball.x >= paddle - 2 &&
        ball.x <= paddle + paddleWidth + 2
      ) {
        // Find hit point to adjust angle of return bounce
        const hitPoint = (ball.x - (paddle + paddleWidth / 2)) / (paddleWidth / 2);
        speed.y = -Math.abs(speed.y); // always bounce up
        speed.x = hitPoint * 4.5; // vary angle
        playLaserSound();
      }

      // Fall below paddle
      if (ball.y + ballRadius >= 300) {
        playExplosionSound();
        setLives((prev) => {
          if (prev <= 1) {
            handleGameOver();
            return 0;
          } else {
            resetBall();
            return prev - 1;
          }
        });
      }

      // Brick collisions
      for (let i = 0; i < bricks.current.length; i++) {
        const bk = bricks.current[i];
        if (bk.health > 0) {
          if (
            ball.x + ballRadius >= bk.x &&
            ball.x - ballRadius <= bk.x + bk.w &&
            ball.y + ballRadius >= bk.y &&
            ball.y - ballRadius <= bk.y + bk.h
          ) {
            bk.health--;
            speed.y = -speed.y;
            playCoinSound();
            setScore((prev) => {
              const freshScore = prev + bk.points;
              if (freshScore > highScore) {
                setHighScore(freshScore);
                localStorage.setItem("retro_arcade_breaker_hs", String(freshScore));
              }
              return freshScore;
            });

            // Win check: are all bricks cleared?
            const allCleared = bricks.current.every((b) => b.health <= 0);
            if (allCleared) {
              setScore((s) => s + 500); // 500 points clear bonus
              initBricks();
              resetBall();
            }
            break;
          }
        }
      }

      draw();
      animationFrameId.current = requestAnimationFrame(update);
    };

    const handleGameOver = () => {
      setIsPaused(true);
      setHasStarted(false);
      onGameOver(score);
    };

    animationFrameId.current = requestAnimationFrame(update);

    return () => {
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    };
  }, [isPaused, hasStarted, score, highScore]);

  // Canvas drawing routine
  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#0f172a"; // deep slate background
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle neon grid
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1;
    for (let i = 0; i < 300; i += 30) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 300);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(300, i);
      ctx.stroke();
    }

    // Draw active bricks
    bricks.current.forEach((bk) => {
      if (bk.health > 0) {
        ctx.fillStyle = bk.color;
        ctx.strokeStyle = "#111827";
        ctx.lineWidth = 1.5;
        // Glow effect
        ctx.shadowBlur = 6;
        ctx.shadowColor = bk.color;
        ctx.fillRect(bk.x, bk.y, bk.w, bk.h);
        ctx.strokeRect(bk.x, bk.y, bk.w, bk.h);
      }
    });

    // Reset shadow
    ctx.shadowBlur = 0;

    // Draw paddle
    ctx.fillStyle = "#38bdf8"; // cyan paddle
    ctx.shadowBlur = 10;
    ctx.shadowColor = "#38bdf8";
    ctx.fillRect(paddleX.current, 265, paddleWidth, paddleHeight);

    // Draw ball
    ctx.fillStyle = "#ffffff";
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#ffffff";
    ctx.beginPath();
    ctx.arc(ballPos.current.x, ballPos.current.y, ballRadius, 0, Math.PI * 2);
    ctx.fill();

    // Reset shadow
    ctx.shadowBlur = 0;
  };

  useEffect(() => {
    initBricks();
    draw();
  }, []);

  return (
    <div className="flex flex-col items-center bg-slate-900/60 p-4 rounded-xl border border-sky-500/30 shadow-2xl">
      {/* Lives & Score */}
      <div className="flex justify-between w-full max-w-[300px] mb-3 text-xs font-mono text-sky-400">
        <div>SCORE: <span className="text-white font-bold">{score}</span></div>
        <div className="flex gap-1 text-rose-500 font-bold">
          {"♥".repeat(Math.max(0, lives))}
          {"♡".repeat(Math.max(0, 3 - lives))}
        </div>
        <div>HI: <span className="text-sky-300 font-bold">{highScore}</span></div>
      </div>

      <div className="relative border-4 border-slate-700 bg-slate-950 rounded-md overflow-hidden cursor-crosshair">
        <canvas
          ref={canvasRef}
          width={300}
          height={300}
          onMouseMove={handleMouseMove}
          onTouchMove={handleTouchMove}
          className="block max-w-full"
        />

        {/* Start / Pause overlay */}
        {(!hasStarted || isPaused) && (
          <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center font-mono p-4 text-center">
            {!hasStarted ? (
              <>
                <p className="text-sky-400 text-lg mb-2 tracking-wide animate-pulse font-bold">
                  BRICK BREAKER
                </p>
                <p className="text-slate-400 text-xs mb-4 max-w-[210px]">
                  Bounce the ball to destroy the bricks! Slide your finger/mouse to guide the paddle.
                </p>
                <button
                  id="breaker-start-btn"
                  onClick={startNewGame}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded font-bold border-b-4 border-sky-800 active:border-b-0 cursor-pointer text-xs"
                >
                  START GAME [SPACE]
                </button>
              </>
            ) : (
              <>
                <p className="text-yellow-400 text-lg mb-4 font-bold">GAME PAUSED</p>
                <button
                  id="breaker-resume"
                  onClick={() => setIsPaused(false)}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded font-bold border-b-4 border-sky-800 active:border-b-0 cursor-pointer text-xs"
                >
                  RESUME GAME
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Manual buttons for users without keyboard/mouse drag */}
      <div className="flex gap-4 mt-4 w-full max-w-[300px]">
        <button
          id="breaker-left"
          onMouseDown={() => { paddleX.current = Math.max(0, paddleX.current - 30); draw(); }}
          onTouchStart={() => { paddleX.current = Math.max(0, paddleX.current - 30); draw(); }}
          className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-mono rounded border border-slate-700 active:bg-slate-600 cursor-pointer text-xs"
        >
          ◀ LEFT
        </button>
        <button
          id="breaker-right"
          onMouseDown={() => { paddleX.current = Math.min(240, paddleX.current + 30); draw(); }}
          onTouchStart={() => { paddleX.current = Math.min(240, paddleX.current + 30); draw(); }}
          className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-mono rounded border border-slate-700 active:bg-slate-600 cursor-pointer text-xs"
        >
          RIGHT ▶
        </button>
      </div>
    </div>
  );
}
