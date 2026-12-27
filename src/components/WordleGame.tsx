import React, { useState, useEffect } from "react";
import { playRetroBeep, playCoinSound, playExplosionSound, playUpgradeSound } from "../utils/audio";

interface WordleProps {
  onGameOver: (score: number) => void;
}

const GAMER_WORDS = [
  "PIXEL", "SPACE", "LASER", "LEVEL", "BOARD", "RETRO", "GAMES", "CHIPS", 
  "AUDIO", "SNAKE", "MONEY", "QUEST", "FIGHT", "MOLES", "BRICK", "PADDL"
];

const MAX_GUESSES = 6;

export default function WordleGame({ onGameOver }: WordleProps) {
  const [targetWord, setTargetWord] = useState("");
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState("");
  const [statusText, setStatusText] = useState("GUESS THE 5-LETTER GAMER WORD");
  const [isDone, setIsDone] = useState(false);
  const [won, setWon] = useState(false);

  const initGame = () => {
    const word = GAMER_WORDS[Math.floor(Math.random() * GAMER_WORDS.length)];
    setTargetWord(word);
    setGuesses([]);
    setCurrentGuess("");
    setStatusText("GUESS THE 5-LETTER GAMER WORD");
    setIsDone(false);
    setWon(false);
    playUpgradeSound();
  };

  useEffect(() => {
    initGame();
  }, []);

  const handleKeyPress = (char: string) => {
    if (isDone || currentGuess.length >= 5) return;
    playRetroBeep(450, "sine", 0.04);
    setCurrentGuess((g) => g + char.toUpperCase());
  };

  const handleDelete = () => {
    if (isDone || currentGuess.length === 0) return;
    playRetroBeep(330, "sine", 0.04);
    setCurrentGuess((g) => g.slice(0, -1));
  };

  const handleSubmit = () => {
    if (isDone) return;

    if (currentGuess.length < 5) {
      setStatusText("MUST BE EXACTLY 5 LETTERS");
      playExplosionSound();
      return;
    }

    const newGuesses = [...guesses, currentGuess];
    setGuesses(newGuesses);
    setCurrentGuess("");

    // Check hit
    if (currentGuess === targetWord) {
      // WON!
      playUpgradeSound();
      setStatusText("🎉 AMAZING! YOU DECODED THE TERMINAL CHIP!");
      setIsDone(true);
      setWon(true);
      // Give points based on speed
      onGameOver((MAX_GUESSES - guesses.length) * 150);
    } else if (newGuesses.length >= MAX_GUESSES) {
      // LOSE
      playExplosionSound();
      setStatusText(`💥 BOOT CRASHED. THE WORD WAS: ${targetWord}`);
      setIsDone(true);
      onGameOver(50); // small participation points
    } else {
      playCoinSound();
      setStatusText(`GUESS ${newGuesses.length + 1}/${MAX_GUESSES}`);
    }
  };

  // Keyboard support
  useEffect(() => {
    const handlePhysicalKey = (e: KeyboardEvent) => {
      if (isDone) return;
      if (e.key === "Backspace") {
        handleDelete();
      } else if (e.key === "Enter") {
        handleSubmit();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        handleKeyPress(e.key);
      }
    };
    window.addEventListener("keydown", handlePhysicalKey);
    return () => window.removeEventListener("keydown", handlePhysicalKey);
  }, [currentGuess, guesses, isDone, targetWord]);

  // Color rendering evaluation
  const getLetterStatus = (letter: string, index: number, guess: string) => {
    if (targetWord[index] === letter) return "bg-emerald-600 text-white border-emerald-500 shadow-emerald-500/30"; // Green
    if (targetWord.includes(letter)) {
      // Simple occurrence verification
      return "bg-yellow-600 text-white border-yellow-500 shadow-yellow-500/30"; // Yellow
    }
    return "bg-slate-800 text-slate-400 border-slate-700"; // Gray
  };

  return (
    <div className="flex flex-col items-center bg-slate-900/60 p-4 rounded-xl border border-teal-500/30 shadow-2xl max-w-sm mx-auto">
      {/* Title info */}
      <p className="text-[10px] font-mono text-teal-400 font-bold mb-4 animate-pulse text-center tracking-widest bg-teal-950/40 py-1 px-3 border border-teal-500/20 rounded-md w-full">
        {statusText}
      </p>

      {/* Grid container */}
      <div className="grid grid-rows-6 gap-1.5 bg-slate-950 p-3 rounded-lg border border-slate-750 w-full mb-4">
        {Array.from({ length: MAX_GUESSES }).map((_, rowIndex) => {
          const guess = guesses[rowIndex];
          const isCurrent = rowIndex === guesses.length;

          return (
            <div key={rowIndex} className="grid grid-cols-5 gap-1.5 h-10">
              {Array.from({ length: 5 }).map((_, colIndex) => {
                let letter = "";
                let statusClasses = "bg-slate-950 text-emerald-400 border-slate-800";

                if (guess) {
                  letter = guess[colIndex];
                  statusClasses = getLetterStatus(letter, colIndex, guess);
                } else if (isCurrent && currentGuess[colIndex]) {
                  letter = currentGuess[colIndex];
                  statusClasses = "bg-slate-900 text-white border-teal-400 shadow-sm";
                }

                return (
                  <div
                    key={colIndex}
                    className={`flex items-center justify-center border-2 rounded-md font-mono font-extrabold text-sm shadow-inner transition-all duration-300 ${statusClasses}`}
                  >
                    {letter}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Custom virtual keyboard layout for portable devices */}
      <div className="w-full flex flex-col gap-1.5 select-none">
        {["QW_ER_TY_UI_OP".split("_"), "AS_DF_GH_JK_L".split("_"), "ZX_CV_BN_M".split("_")].map((row, idx) => (
          <div key={idx} className="flex justify-center gap-1">
            {idx === 2 && (
              <button
                id="wordle-btn-submit"
                onClick={handleSubmit}
                className="px-2 py-2 bg-teal-600 hover:bg-teal-500 text-slate-100 font-mono text-xs font-bold rounded cursor-pointer min-w-10 active:bg-teal-700"
              >
                SUB
              </button>
            )}
            {row.flatMap((pair) => pair.split("")).map((char) => (
              <button
                id={`kbd-char-${char}`}
                key={char}
                onClick={() => handleKeyPress(char)}
                className="w-6.5 h-8 bg-slate-800 hover:bg-slate-700 text-white font-mono text-xs rounded flex items-center justify-center cursor-pointer active:bg-slate-600"
              >
                {char}
              </button>
            ))}
            {idx === 2 && (
              <button
                id="wordle-btn-del"
                onClick={handleDelete}
                className="px-2 py-2 bg-red-800 hover:bg-red-700 text-red-100 font-mono text-xs font-bold rounded cursor-pointer min-w-10 active:bg-red-900"
              >
                DEL
              </button>
            )}
          </div>
        ))}
      </div>

      {isDone && (
        <button
          id="wordle-btn-reset-bottom"
          onClick={initGame}
          className="mt-4 w-full py-2 bg-teal-600 hover:bg-teal-500 text-black font-bold font-mono text-xs rounded cursor-pointer"
        >
          GENERATE NEXT CHIP WORD
        </button>
      )}
    </div>
  );
}
