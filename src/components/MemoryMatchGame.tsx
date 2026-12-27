import React, { useState, useEffect } from "react";
import { playRetroBeep, playCoinSound, playExplosionSound, playUpgradeSound } from "../utils/audio";

interface MemoryProps {
  onGameOver: (score: number) => void;
}

interface Card {
  id: number;
  symbol: string;
  isFlipped: boolean;
  isMatched: boolean;
}

const EMOJIS = ["👾", "🚀", "🛸", "⭐️", "🍕", "🎮", "🕹️", "⚡️"];

export default function MemoryMatchGame({ onGameOver }: MemoryProps) {
  const [cards, setCards] = useState<Card[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [matchesCount, setMatchesCount] = useState(0);
  const [isWon, setIsWon] = useState(false);

  // Initialize and shuffle deck
  const initGame = () => {
    // Create pairs
    const deck = [...EMOJIS, ...EMOJIS].map((symbol, index) => ({
      id: index,
      symbol,
      isFlipped: false,
      isMatched: false,
    }));

    // Knuth shuffle algorithm
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    setCards(deck);
    setSelected([]);
    setMoves(0);
    setScore(1000); // starts with 1000 and decays with each move taken
    setMatchesCount(0);
    setIsWon(false);
  };

  useEffect(() => {
    initGame();
  }, []);

  const handleCardClick = (id: number) => {
    // Stop click if 2 are already flipped or already flipped/matched
    if (selected.length >= 2) return;
    const clickedCard = cards.find((c) => c.id === id);
    if (!clickedCard || clickedCard.isFlipped || clickedCard.isMatched) return;

    playRetroBeep(400, "sine", 0.06);

    // Flip card
    const updatedCards = cards.map((c) =>
      c.id === id ? { ...c, isFlipped: true } : c
    );
    setCards(updatedCards);

    const nextSelected = [...selected, id];
    setSelected(nextSelected);

    // Check match if 2 are active
    if (nextSelected.length === 2) {
      setMoves((prev) => prev + 1);
      setScore((prev) => Math.max(100, prev - 35)); // Decay points slightly

      const first = cards.find((c) => c.id === nextSelected[0])!;
      const second = cards.find((c) => c.id === id)!;

      if (first.symbol === second.symbol) {
        // MATCHED!
        setTimeout(() => {
          playCoinSound();
          const matchedSet = updatedCards.map((c) =>
            c.id === nextSelected[0] || c.id === id
              ? { ...c, isMatched: true }
              : c
          );
          setCards(matchedSet);
          setSelected([]);
          
          const nextMatches = matchesCount + 1;
          setMatchesCount(nextMatches);

          if (nextMatches === EMOJIS.length) {
            playUpgradeSound();
            setIsWon(true);
            onGameOver(Math.max(100, score - 35));
          }
        }, 500);
      } else {
        // NOT MATCHED
        setTimeout(() => {
          playExplosionSound();
          const closedSet = updatedCards.map((c) =>
            c.id === nextSelected[0] || c.id === id
              ? { ...c, isFlipped: false }
              : c
          );
          setCards(closedSet);
          setSelected([]);
        }, 900);
      }
    }
  };

  return (
    <div className="flex flex-col items-center bg-slate-900/60 p-5 rounded-xl border border-yellow-500/30 shadow-2xl max-w-sm mx-auto">
      {/* Game Header HUD */}
      <div className="flex justify-between w-full mb-4 text-xs font-mono text-yellow-400">
        <div>MOVES: <span className="text-white font-bold">{moves}</span></div>
        <div>MATCHES: <span className="text-yellow-300 font-bold">{matchesCount}/8</span></div>
        <div>SCORE: <span className="text-white font-bold">{Math.max(100, score)}</span></div>
      </div>

      {/* 4x4 Grid Board */}
      <div className="grid grid-cols-4 gap-2.5 bg-slate-950 p-3 rounded-lg border border-slate-700 shadow-inner w-full aspect-square">
        {cards.map((card) => {
          const isOpen = card.isFlipped || card.isMatched;
          return (
            <button
              id={`card-${card.id}`}
              key={card.id}
              onClick={() => handleCardClick(card.id)}
              disabled={isOpen || isWon}
              className={`relative overflow-hidden aspect-square flex items-center justify-center rounded-md border-2 text-2xl font-bold cursor-pointer transition-all duration-300 ${
                isOpen
                  ? "bg-slate-800 border-yellow-400 text-white scale-95"
                  : "bg-gradient-to-br from-slate-700 to-slate-800 border-slate-600 hover:border-yellow-500/50 hover:from-slate-650"
              }`}
            >
              <div
                className={`transition-all duration-300 ${
                  isOpen ? "opacity-100 rotate-0 scale-100" : "opacity-0 rotate-90 scale-50"
                }`}
              >
                {card.symbol}
              </div>
              {!isOpen && (
                <div className="absolute inset-0 flex items-center justify-center font-mono opacity-40 text-sm text-yellow-500 font-bold">
                  ?
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Button Reset Controls / Win screen */}
      <div className="mt-4 flex w-full gap-3">
        {isWon ? (
          <div className="w-full text-center">
            <p className="text-yellow-400 text-sm font-mono mb-2 animate-bounce font-bold">
              🎉 MATCH COMPLETE! STALWART WORK!
            </p>
            <button
              id="match-restart-won"
              onClick={initGame}
              className="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-slate-950 rounded font-bold font-mono text-xs w-full cursor-pointer shadow-md"
            >
              PLAY AGAIN
            </button>
          </div>
        ) : (
          <button
            id="match-reset-btn"
            onClick={initGame}
            className="w-full py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-slate-200 font-mono text-xs cursor-pointer"
          >
            RESET GRID
          </button>
        )}
      </div>
    </div>
  );
}
