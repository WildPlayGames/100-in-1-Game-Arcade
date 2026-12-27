import React, { useState, useEffect, useRef } from "react";
import { playRetroBeep, playUpgradeSound, playDefeatSound } from "../utils/audio";

interface SimonProps {
  onGameOver: (score: number) => void;
}

const BUTTON_CONFIGS = [
  { id: 0, color: "bg-emerald-600 hover:bg-emerald-500", activeColor: "bg-emerald-400 brightness-150 border-emerald-300", freq: 330, name: "GREEN" }, // E4
  { id: 1, color: "bg-rose-600 hover:bg-rose-500", activeColor: "bg-rose-400 brightness-150 border-rose-300", freq: 261.63, name: "RED" }, // C4
  { id: 2, color: "bg-yellow-600 hover:bg-yellow-500", activeColor: "bg-yellow-400 brightness-150 border-yellow-300", freq: 392, name: "YELLOW" }, // G4
  { id: 3, color: "bg-blue-600 hover:bg-blue-500", activeColor: "bg-blue-400 brightness-150 border-blue-300", freq: 523.25, name: "BLUE" } // C5
];

export default function SimonGame({ onGameOver }: SimonProps) {
  const [sequence, setSequence] = useState<number[]>([]);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [gameState, setGameState] = useState<"Menu" | "Showing" | "PlayerTurn" | "GameOver">("Menu");
  const [round, setRound] = useState(0);
  
  const showSequenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const startNewGame = () => {
    setSequence([Math.floor(Math.random() * 4)]);
    setRound(1);
    setPlayerIndex(0);
    setGameState("Showing");
    playUpgradeSound();
  };

  // Play a single color bleep/glow
  const flashColor = (id: number, duration = 300) => {
    const config = BUTTON_CONFIGS[id];
    playRetroBeep(config.freq, "sine", duration / 1000);
    setActiveIndex(id);
    setTimeout(() => {
      setActiveIndex(null);
    }, duration - 50);
  };

  // Sequence playback engine
  useEffect(() => {
    if (gameState !== "Showing" || sequence.length === 0) return;

    let seqCounter = 0;
    
    const playNext = () => {
      flashColor(sequence[seqCounter], 400);
      seqCounter++;

      if (seqCounter < sequence.length) {
        showSequenceTimerRef.current = setTimeout(playNext, 600);
      } else {
        // Handover to player
        showSequenceTimerRef.current = setTimeout(() => {
          setGameState("PlayerTurn");
          setPlayerIndex(0);
        }, 500);
      }
    };

    // Delay start of sequence presentation to let player focus
    showSequenceTimerRef.current = setTimeout(playNext, 1000);

    return () => {
      if (showSequenceTimerRef.current) clearTimeout(showSequenceTimerRef.current);
    };
  }, [gameState, sequence]);

  const handlePadClick = (id: number) => {
    if (gameState !== "PlayerTurn") return;

    // Show flash immediately
    flashColor(id, 250);

    // Verify correct index
    if (id === sequence[playerIndex]) {
      // CORRECT
      const nextIndex = playerIndex + 1;
      if (nextIndex === sequence.length) {
        // Complete sequence matched!
        setRound((r) => r + 1);
        setPlayerIndex(0);
        // Add random pad to series
        const newSequence = [...sequence, Math.floor(Math.random() * 4)];
        setSequence(newSequence);
        // Re-show system pattern
        setGameState("Showing");
      } else {
        setPlayerIndex(nextIndex);
      }
    } else {
      // INCORRECT / CRASH
      playDefeatSound();
      setGameState("GameOver");
      onGameOver(round * 50); // 50 points per completed round
    }
  };

  return (
    <div className="flex flex-col items-center bg-slate-900/60 p-4 rounded-xl border border-amber-500/30 shadow-2xl max-w-sm mx-auto">
      {/* Turn count HUD */}
      <div className="flex justify-between w-full mb-3 text-xs font-mono text-amber-400">
        <div>ROUND: <span className="text-white font-bold">{round}</span></div>
        <div className="text-amber-500">
          {gameState === "Showing" && "🤖 WATCH SIMON..."}
          {gameState === "PlayerTurn" && `👤 REPEAT STEP ${playerIndex + 1}/${sequence.length}`}
        </div>
      </div>

      <div className="relative border-4 border-slate-700 bg-slate-950 p-4 rounded-full aspect-square w-64 flex items-center justify-center overflow-hidden">
        {/* The 2x2 multi-color circle disk */}
        <div className="grid grid-cols-2 gap-3 rotate-45 w-full h-full p-2">
          {BUTTON_CONFIGS.map((btn) => {
            const isActive = activeIndex === btn.id;
            return (
              <button
                id={`simon-pad-${btn.id}`}
                key={btn.id}
                onClick={() => handlePadClick(btn.id)}
                disabled={gameState !== "PlayerTurn"}
                className={`w-full aspect-square border-2 border-slate-950 rounded-tl-[64px] transition-all cursor-pointer ${
                  isActive ? btn.activeColor : btn.color
                } ${btn.id === 1 ? "-rotate-90" : ""} ${btn.id === 2 ? "rotate-90" : ""} ${btn.id === 3 ? "rotate-180" : ""}`}
                title={btn.name}
              />
            );
          })}
        </div>

        {/* Center hub panel containing logo/scores */}
        <div className="absolute w-20 h-20 bg-slate-900 border-4 border-slate-700 rounded-full flex flex-col items-center justify-center z-10 shadow-lg">
          <p className="text-slate-300 font-mono text-[10px] font-bold tracking-widest text-center">
            SIMON
          </p>
          <p className="text-amber-400 font-mono text-xs font-bold leading-none">
            {gameState === "Menu" ? "00" : round}
          </p>
        </div>

        {/* Overlay screens */}
        {(gameState === "Menu" || gameState === "GameOver") && (
          <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center font-mono p-4 text-center z-30">
            {gameState === "Menu" ? (
              <>
                <p className="text-amber-500 text-md mb-2 tracking-wide font-bold">
                  SIMON PATTERNS
                </p>
                <p className="text-slate-400 text-[10px] mb-3 max-w-[180px]">
                  Memorize and repeat the musical chord sequence!
                </p>
                <button
                  id="simon-start-btn"
                  onClick={startNewGame}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded font-bold cursor-pointer text-xs"
                >
                  START TRAINER
                </button>
              </>
            ) : (
              <>
                <p className="text-rose-500 text-sm mb-1 font-bold">SEQUENCE WRONG!</p>
                <p className="text-slate-400 text-xs mb-3 font-bold">Final Round: {round}</p>
                <button
                  id="simon-retry-btn"
                  onClick={startNewGame}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded font-bold cursor-pointer text-xs"
                >
                  RETRY SEQUENCE
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <p className="text-[10px] font-mono text-slate-500 mt-3 text-center">
         Use audio pitches to assist your recall.
      </p>
    </div>
  );
}
