import React, { useState, useEffect, useRef } from "react";
import { playRetroBeep, playCoinSound, playExplosionSound, playUpgradeSound } from "../utils/audio";

interface WhackProps {
  onGameOver: (score: number) => void;
}

export default function WhackAMoleGame({ onGameOver }: WhackProps) {
  const [score, setScore] = useState(0);
  const [activeHole, setActiveHole] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [isPlaying, setIsPlaying] = useState(false);
  const moleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const startNewGame = () => {
    setScore(0);
    setTimeLeft(30);
    setIsPlaying(true);
    setActiveHole(null);
    playUpgradeSound();
  };

  // Turn off game states when time expires
  useEffect(() => {
    if (!isPlaying) return;

    if (timeLeft <= 0) {
      endGame();
      return;
    }

    timerIntervalRef.current = setInterval(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isPlaying, timeLeft]);

  // Handle active mole showing/moving
  useEffect(() => {
    if (!isPlaying) return;

    const showMole = () => {
      const randomHole = Math.floor(Math.random() * 9);
      setActiveHole(randomHole);
      playRetroBeep(480, "triangle", 0.04);

      // Speed increases as score grows!
      const activeDuration = Math.max(500, 1000 - Math.floor(score / 5) * 60);

      moleTimeoutRef.current = setTimeout(() => {
        setActiveHole(null);
        // Queue next mole with small random gap
        const gap = Math.random() * 250 + 150;
        moleTimeoutRef.current = setTimeout(showMole, gap);
      }, activeDuration);
    };

    // First trigger
    showMole();

    return () => {
      if (moleTimeoutRef.current) clearTimeout(moleTimeoutRef.current);
    };
  }, [isPlaying, score]);

  const endGame = () => {
    setIsPlaying(false);
    setActiveHole(null);
    if (moleTimeoutRef.current) clearTimeout(moleTimeoutRef.current);
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    onGameOver(score);
  };

  const handleHoleClick = (index: number) => {
    if (!isPlaying) return;

    if (index === activeHole) {
      // Direct HIT!
      playCoinSound();
      setScore((s) => s + 10);
      setActiveHole(null);
      if (moleTimeoutRef.current) clearTimeout(moleTimeoutRef.current);
    } else {
      // MISS
      playExplosionSound();
      setScore((s) => Math.max(0, s - 5)); // penalty
    }
  };

  return (
    <div className="flex flex-col items-center bg-slate-900/60 p-4 rounded-xl border border-rose-500/30 shadow-2xl max-w-sm mx-auto">
      {/* HUD metrics */}
      <div className="flex justify-between w-full mb-3 text-xs font-mono text-rose-400">
        <div>SCORE: <span className="text-white font-bold">{score}</span></div>
        <div>TIME LEFT: <span className={timeLeft < 10 ? "text-red-500 font-bold animate-pulse" : "text-white"}>{timeLeft}s</span></div>
      </div>

      {/* Grid container */}
      <div className="relative border-4 border-slate-700 bg-emerald-950/40 p-4 rounded-lg w-full aspect-square">
        {isPlaying ? (
          <div className="grid grid-cols-3 gap-3 h-full">
            {Array.from({ length: 9 }).map((_, index) => {
              const isHoleActive = index === activeHole;
              return (
                <button
                  id={`mole-hole-${index}`}
                  key={index}
                  onClick={() => handleHoleClick(index)}
                  className="relative aspect-square flex flex-col justify-end items-center bg-slate-950 border border-emerald-800/40 rounded-full overflow-hidden focus:outline-shadow hover:scale-103 active:scale-97 cursor-pointer shadow-inner"
                >
                  {/* Mole hole pipe top lip rim */}
                  <div className="absolute bottom-0 w-11/12 h-3.5 bg-zinc-800 border-t border-zinc-700 rounded-t-sm z-20" />

                  {/* Active Mole avatar character */}
                  <div
                    className={`transition-all duration-150 absolute bottom-3 z-10 w-9/12 rounded-t-xl bg-orange-700 border-2 border-orange-600 flex flex-col items-center justify-center ${
                      isHoleActive ? "h-4/6 opacity-100" : "h-0 opacity-0 bg-transparent scale-0"
                    }`}
                  >
                    {/* Pink cute mole nose */}
                    <div className="w-2.5 h-1.5 bg-rose-400 rounded-full mt-1.5" />
                    {/* Retro sunglasses eyes */}
                    <div className="flex gap-1.5 mt-1">
                      <div className="w-1.5 h-1.5 bg-black rounded-full" />
                      <div className="w-1.5 h-1.5 bg-black rounded-full" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center font-mono p-4 text-center rounded">
            <p className="text-rose-500 text-lg mb-2 tracking-wide animate-pulse font-bold">
              WHACK-A-MOLE
            </p>
            <p className="text-slate-400 text-xs mb-4 max-w-[210px]">
              Tap the cute moles as they jump from their pipes! Don't miss!
            </p>
            <button
              id="whack-start-btn"
              onClick={startNewGame}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded font-bold border-b-4 border-rose-800 active:border-b-0 cursor-pointer text-xs"
            >
              START GAME
            </button>
          </div>
        )}
      </div>

      <p className="text-[10px] font-mono text-slate-500 mt-3 text-center">
        ⚡️ Reaction test! Speed raises continuously as you whack moles.
      </p>
    </div>
  );
}
