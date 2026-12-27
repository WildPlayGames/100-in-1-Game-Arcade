import React, { useState } from "react";
import { playRetroBeep, playCoinSound } from "../utils/audio";

interface TicTacToeProps {
  onGameOver: (score: number) => void;
}

export default function TicTacToeGame({ onGameOver }: TicTacToeProps) {
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [winner, setWinner] = useState<string | "Draw" | null>(null);
  const [scoreEarned, setScoreEarned] = useState(0);

  const checkWinner = (squares: (string | null)[]) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
      [0, 4, 8], [2, 4, 6]             // diagonals
    ];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
        return squares[a];
      }
    }
    if (squares.every(s => s !== null)) {
      return "Draw";
    }
    return null;
  };

  const getBestMove = (squares: (string | null)[]) => {
    // 1. Can AI win immediately?
    for (let i = 0; i < 9; i++) {
      if (squares[i] === null) {
        const testBoard = [...squares];
        testBoard[i] = "O";
        if (checkWinner(testBoard) === "O") return i;
      }
    }
    // 2. Can AI block player winning?
    for (let i = 0; i < 9; i++) {
      if (squares[i] === null) {
        const testBoard = [...squares];
        testBoard[i] = "X";
        if (checkWinner(testBoard) === "X") return i;
      }
    }
    // 3. Take center if available
    if (squares[4] === null) return 4;
    // 4. Take random available corner
    const corners = [0, 2, 6, 8].filter(c => squares[c] === null);
    if (corners.length > 0) return corners[Math.floor(Math.random() * corners.length)];
    // 5. Take any open spot
    const available = squares.map((s, idx) => s === null ? idx : null).filter(v => v !== null) as number[];
    return available[Math.floor(Math.random() * available.length)];
  };

  const handleCellClick = (index: number) => {
    if (board[index] || !isPlayerTurn || winner) return;

    // Player Turn
    const nextBoard = [...board];
    nextBoard[index] = "X";
    setBoard(nextBoard);
    playRetroBeep(450, "sine", 0.08);

    const matchWinner = checkWinner(nextBoard);
    if (matchWinner) {
      endGame(matchWinner);
      return;
    }

    // AI Turn delay
    setIsPlayerTurn(false);
    setTimeout(() => {
      const aiMove = getBestMove(nextBoard);
      if (aiMove !== undefined && aiMove !== null) {
        nextBoard[aiMove] = "O";
        setBoard(nextBoard);
        playRetroBeep(320, "triangle", 0.1);
        
        const postAiWinner = checkWinner(nextBoard);
        if (postAiWinner) {
          endGame(postAiWinner);
        } else {
          setIsPlayerTurn(true);
        }
      }
    }, 450);
  };

  const endGame = (res: string) => {
    setWinner(res);
    setIsPlayerTurn(false);
    let score = 0;
    if (res === "X") {
      score = 150;
      playCoinSound();
    } else if (res === "Draw") {
      score = 50;
      playRetroBeep(440, "sine", 0.15);
    } else {
      score = 0;
      playRetroBeep(180, "sawtooth", 0.3);
    }
    setScoreEarned(score);
    onGameOver(score);
  };

  const resetGame = () => {
    setBoard(Array(9).fill(null));
    setIsPlayerTurn(true);
    setWinner(null);
    setScoreEarned(0);
    playRetroBeep(520, "sine", 0.1);
  };

  return (
    <div className="flex flex-col items-center bg-indigo-950/90 text-white p-6 rounded-2xl w-full max-w-sm mx-auto font-mono text-center">
      <h3 className="text-sm font-black text-indigo-300 tracking-wider mb-2 uppercase">❌ TIC-TAC-TOE NEON ⭕</h3>
      <p className="text-[10px] text-slate-400 mb-4 h-5">
        {winner ? (winner === "Draw" ? "🤝 DRAW MATCH!" : winner === "X" ? "🎉 VICTORY! +150 COINS" : "💀 DEFEAT! AI SCORES") : (isPlayerTurn ? "YOUR TURN (X)" : "AI DECIDING (O)...")}
      </p>

      {/* Grid */}
      <div className="grid grid-cols-3 gap-3 w-64 h-64 mb-5">
        {board.map((cell, idx) => (
          <button
            key={idx}
            id={`ttt-cell-${idx}`}
            onClick={() => handleCellClick(idx)}
            className="flex items-center justify-center bg-indigo-900 border-2 border-indigo-700/80 hover:border-indigo-400 text-3xl font-black rounded-xl transition duration-150 focus:outline-none"
          >
            <span className={`${cell === "X" ? "text-cyan-400" : "text-rose-400"}`}>{cell}</span>
          </button>
        ))}
      </div>

      <div className="mt-2 space-y-3">
        {winner && (
          <p className="text-yellow-400 text-xs font-bold">REWARDED: {scoreEarned} COINS</p>
        )}
        <button
          id="ttt-reset-btn"
          onClick={resetGame}
          className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl cursor-pointer transition border-b-4 border-indigo-800 active:border-b-0"
        >
          {winner ? "PLAY AGAIN" : "RESET MATCH"}
        </button>
      </div>
    </div>
  );
}
