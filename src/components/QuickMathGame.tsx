import React, { useState, useEffect, useRef } from "react";
import { playRetroBeep, playCoinSound } from "../utils/audio";

interface QuickMathProps {
  onGameOver: (score: number) => void;
}

interface Question {
  text: string;
  answer: number;
  options: number[];
}

export default function QuickMathGame({ onGameOver }: QuickMathProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(100); // percentage 0-100
  const [round, setRound] = useState(1);

  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const stateRef = useRef({
    score: 0,
    round: 1
  });

  const generateQuestion = (currentRound: number): Question => {
    const operators = ["+", "-", "*"];
    const op = operators[Math.floor(Math.random() * (currentRound > 3 ? 3 : 2))]; // Only add multiplication after round 3
    let num1 = 0;
    let num2 = 0;
    let answer = 0;

    if (op === "+") {
      num1 = Math.floor(Math.random() * (15 + currentRound * 2)) + 5;
      num2 = Math.floor(Math.random() * (15 + currentRound * 2)) + 5;
      answer = num1 + num2;
    } else if (op === "-") {
      num1 = Math.floor(Math.random() * (20 + currentRound * 3)) + 10;
      num2 = Math.floor(Math.random() * num1) + 2; // avoid negatives for simplicity
      answer = num1 - num2;
    } else {
      num1 = Math.floor(Math.random() * 8) + 2;
      num2 = Math.floor(Math.random() * 8) + 2;
      answer = num1 * num2;
    }

    // Generate option distractors
    const optionsSet = new Set<number>();
    optionsSet.add(answer);
    while (optionsSet.size < 4) {
      const offset = (Math.floor(Math.random() * 7) + 1) * (Math.random() > 0.5 ? 1 : -1);
      const opt = answer + offset;
      if (opt >= 0) {
        optionsSet.add(opt);
      }
    }

    const options = Array.from(optionsSet).sort(() => Math.random() - 0.5);

    return {
      text: `${num1} ${op} ${num2} = ?`,
      answer,
      options
    };
  };

  const startGame = () => {
    stateRef.current = { score: 0, round: 1 };
    setScore(0);
    setRound(1);
    setIsPlaying(true);
    playCoinSound();
    nextRound(1);
  };

  const nextRound = (r: number) => {
    stateRef.current.round = r;
    setRound(r);
    const q = generateQuestion(r);
    setCurrentQuestion(q);
    setTimeLeft(100);

    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    timerIntervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - (2.5 + r * 0.15); // rate of decay builds with rounds
        if (next <= 0) {
          handleFailure();
          return 0;
        }
        return next;
      });
    }, 100);
  };

  const handleAnswerSubmit = (optionSelected: number) => {
    if (!currentQuestion) return;

    if (optionSelected === currentQuestion.answer) {
      // Correct!
      playRetroBeep(880, "sine", 0.08);
      const nextScore = stateRef.current.score + 20;
      stateRef.current.score = nextScore;
      setScore(nextScore);
      nextRound(stateRef.current.round + 1);
    } else {
      // Wrong!
      handleFailure();
    }
  };

  const handleFailure = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    playRetroBeep(180, "sawtooth", 0.35);
    setIsPlaying(false);
    onGameOver(stateRef.current.score);
  };

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, []);

  return (
    <div className="flex flex-col items-center bg-slate-900 text-white p-5 rounded-2xl w-full max-w-sm mx-auto font-mono text-center">
      <h3 className="text-xs font-black text-amber-400 tracking-wider mb-2 uppercase">🧮 Terminal Quick Math</h3>

      {isPlaying && currentQuestion ? (
        <div className="w-full">
          <div className="flex justify-between items-center text-[10px] text-slate-400 px-1 mb-3">
            <span>Score: <b className="text-[#34d399]">{score}</b></span>
            <span>Equation: <b className="text-white">#{round}</b></span>
          </div>

          {/* Time Limit bar */}
          <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden mb-5">
            <div
              className={`h-full transition-all duration-100 ${timeLeft < 30 ? "bg-red-500 animate-pulse" : "bg-indigo-500"}`}
              style={{ width: `${timeLeft}%` }}
            />
          </div>

          {/* Question text */}
          <div className="bg-slate-950/80 border-2 border-slate-800 p-5 rounded-xl font-black text-xl mb-5 text-indigo-100 tracking-widest select-none">
            {currentQuestion.text}
          </div>

          {/* Answers buttons options */}
          <div className="grid grid-cols-2 gap-3">
            {currentQuestion.options.map((option, idx) => (
              <button
                key={idx}
                id={`math-option-btn-${idx}`}
                onClick={() => handleAnswerSubmit(option)}
                className="py-3 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 font-extrabold text-[#38bdf8] text-sm rounded-xl cursor-pointer shadow transition"
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="py-8">
          <p className="text-xs text-slate-400 mb-6 px-4">
            Solve rapidly decaying terminal math equations correctly before your time matrix discharges!
          </p>
          <button
            id="math-start-btn"
            onClick={startGame}
            className="px-8 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl cursor-pointer transition border-b-4 border-amber-800 active:border-b-0"
          >
            INITIALIZE CHASER
          </button>
        </div>
      )}
    </div>
  );
}
