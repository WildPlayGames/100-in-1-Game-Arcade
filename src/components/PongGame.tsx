import React, { useState, useEffect, useRef } from "react";
import { playLaserSound, playCoinSound, playExplosionSound } from "../utils/audio";

interface PongProps {
  onGameOver: (score: number) => void;
}

export default function PongGame({ onGameOver }: PongProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [isPaused, setIsPaused] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);

  const paddleHeight = 45;
  const paddleWidth = 8;
  const ballRadius = 5;

  const playerY = useRef(125);
  const aiY = useRef(125);
  const ballPos = useRef({ x: 150, y: 150 });
  const ballSpeed = useRef({ x: 3, y: 1.5 });
  const animationFrameId = useRef<number | null>(null);

  const resetBall = (direction: number) => {
    ballPos.current = { x: 150, y: 150 };
    ballSpeed.current = {
      x: direction * 2.8,
      y: (Math.random() * 2 - 1) * 2,
    };
  };

  const startNewGame = () => {
    setPlayerScore(0);
    setAiScore(0);
    resetBall(Math.random() > 0.5 ? 1 : -1);
    setHasStarted(true);
    setIsPaused(false);
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === " ") {
        if (!hasStarted) startNewGame();
        else setIsPaused(!isPaused);
        return;
      }

      if (isPaused) return;

      if (e.key === "ArrowUp") {
        playerY.current = Math.max(0, playerY.current - 18);
      } else if (e.key === "ArrowDown") {
        playerY.current = Math.min(300 - paddleHeight, playerY.current + 18);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPaused, hasStarted]);

  // Touch and mouse movement tracking
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isPaused || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const relativeY = e.clientY - rect.top;
    playerY.current = Math.min(300 - paddleHeight, Math.max(0, relativeY - paddleHeight / 2));
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (isPaused || !canvasRef.current || e.touches.length === 0) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const relativeY = e.touches[0].clientY - rect.top;
    playerY.current = Math.min(300 - paddleHeight, Math.max(0, relativeY - paddleHeight / 2));
  };

  // Main high-speed game engine tick loop
  useEffect(() => {
    if (isPaused || !hasStarted) {
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
      return;
    }

    const update = () => {
      const ball = ballPos.current;
      const speed = ballSpeed.current;

      // Update positions
      ball.x += speed.x;
      ball.y += speed.y;

      // AI Paddle Movement (Smooth chase with delay simulating error)
      const targetY = ball.y - paddleHeight / 2;
      const diff = targetY - aiY.current;
      const aiSpeedLimit = 1.95 + playerScore * 0.1; // AI gets faster as player scores
      aiY.current += Math.max(-aiSpeedLimit, Math.min(aiSpeedLimit, diff * 0.08));
      aiY.current = Math.max(0, Math.min(300 - paddleHeight, aiY.current));

      // Ceiling and floor bounce
      if (ball.y - ballRadius <= 0) {
        ball.y = ballRadius;
        speed.y = -speed.y;
        playLaserSound();
      } else if (ball.y + ballRadius >= 300) {
        ball.y = 300 - ballRadius;
        speed.y = -speed.y;
        playLaserSound();
      }

      // Hit Player Paddle (Left, x=15)
      if (
        ball.x - ballRadius <= 15 + paddleWidth &&
        ball.x + ballRadius >= 15 &&
        ball.y >= playerY.current &&
        ball.y <= playerY.current + paddleHeight
      ) {
        speed.x = Math.abs(speed.x) * 1.05; // speed up slightly after hit
        const relativeHit = (ball.y - (playerY.current + paddleHeight / 2)) / (paddleHeight / 2);
        speed.y = relativeHit * 3;
        playLaserSound();
      }

      // Hit AI Paddle (Right, x=277)
      if (
        ball.x + ballRadius >= 277 &&
        ball.x - ballRadius <= 277 + paddleWidth &&
        ball.y >= aiY.current &&
        ball.y <= aiY.current + paddleHeight
      ) {
        speed.x = -Math.abs(speed.x) * 1.05;
        const relativeHit = (ball.y - (aiY.current + paddleHeight / 2)) / (paddleHeight / 2);
        speed.y = relativeHit * 3;
        playLaserSound();
      }

      // Player Scores (Left side ball goes past AI right wall)
      if (ball.x + ballRadius >= 300) {
        playCoinSound();
        setPlayerScore((prev) => {
          const fresh = prev + 1;
          if (fresh >= 10) {
            handleEnd(true, fresh);
          } else {
            resetBall(-1);
          }
          return fresh;
        });
      }

      // Computer Scores (Ball goes past player left wall)
      if (ball.x - ballRadius <= 0) {
        playExplosionSound();
        setAiScore((prev) => {
          const fresh = prev + 1;
          if (fresh >= 10) {
            handleEnd(false, playerScore);
          } else {
            resetBall(1);
          }
          return fresh;
        });
      }

      draw();
      animationFrameId.current = requestAnimationFrame(update);
    };

    const handleEnd = (playerWon: boolean, finalPlayerScore: number) => {
      setIsPaused(true);
      setHasStarted(false);
      onGameOver(finalPlayerScore * 100); // 100 points per point scored
    };

    animationFrameId.current = requestAnimationFrame(update);

    return () => {
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    };
  }, [isPaused, hasStarted, playerScore, aiScore]);

  // Main drawing routine
  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear board
    ctx.fillStyle = "#020617"; // neon dark
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid center line
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(150, 0);
    ctx.lineTo(150, 300);
    ctx.stroke();
    ctx.setLineDash([]); // clear dash

    // Left Paddle (Player) - glowing violet
    ctx.fillStyle = "#8b5cf6";
    ctx.shadowBlur = 8;
    ctx.shadowColor = "#8b5cf6";
    ctx.fillRect(15, playerY.current, paddleWidth, paddleHeight);

    // Right Paddle (AI) - glowing red
    ctx.fillStyle = "#f43f5e";
    ctx.shadowBlur = 8;
    ctx.shadowColor = "#f43f5e";
    ctx.fillRect(277, aiY.current, paddleWidth, paddleHeight);

    // Ball
    ctx.fillStyle = "#ffffff";
    ctx.shadowBlur = 8;
    ctx.shadowColor = "#ffffff";
    ctx.beginPath();
    ctx.arc(ballPos.current.x, ballPos.current.y, ballRadius, 0, Math.PI * 2);
    ctx.fill();

    // Reset shadow
    ctx.shadowBlur = 0;
  };

  useEffect(() => {
    draw();
  }, []);

  return (
    <div className="flex flex-col items-center bg-slate-900/60 p-4 rounded-xl border border-violet-500/30 shadow-2xl">
      {/* Heads Up score */}
      <div className="flex justify-between w-full max-w-[300px] mb-3 text-xs font-mono">
        <div className="text-violet-400">PLAYER: <span className="text-white font-bold">{playerScore}</span></div>
        <div className="text-slate-500">FIRST TO 10</div>
        <div className="text-rose-400">CPU: <span className="text-white font-bold">{aiScore}</span></div>
      </div>

      <div className="relative border-4 border-slate-700 bg-slate-950 rounded-md overflow-hidden cursor-ns-resize">
        <canvas
          ref={canvasRef}
          width={300}
          height={300}
          onMouseMove={handleMouseMove}
          onTouchMove={handleTouchMove}
          className="block max-w-full"
        />

        {/* HUD over start/stop */}
        {(!hasStarted || isPaused) && (
          <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center font-mono p-4 text-center">
            {!hasStarted ? (
              <>
                <p className="text-violet-400 text-lg mb-2 tracking-wide animate-pulse font-bold">
                  NEON PONG
                </p>
                <p className="text-slate-400 text-xs mb-4 max-w-[210px]">
                  Sweep paddle to defend and bounce! Move cursor/drag finger up and down.
                </p>
                <button
                  id="pong-start-btn"
                  onClick={startNewGame}
                  className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded font-bold border-b-4 border-violet-800 active:border-b-0 cursor-pointer text-xs"
                >
                  START GAME [SPACE]
                </button>
              </>
            ) : (
              <>
                <p className="text-yellow-400 text-lg mb-4 font-bold">GAME PAUSED</p>
                <button
                  id="pong-resume-btn"
                  onClick={() => setIsPaused(false)}
                  className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded font-bold border-b-4 border-violet-800 active:border-b-0 cursor-pointer text-xs"
                >
                  RESUME GAME
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Control explanation */}
      <p className="text-[10px] font-mono text-slate-500 mt-3 text-center">
        💡 Move your pointer up & down over the board to slide your paddle.
      </p>
    </div>
  );
}
