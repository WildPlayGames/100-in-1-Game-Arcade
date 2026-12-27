import React, { useState } from "react";
import { playRetroBeep, playCoinSound } from "../utils/audio";

interface BlackjackProps {
  onGameOver: (score: number) => void;
}

interface Card {
  suit: string;
  value: string;
  score: number;
}

const SUITS = ["♠", "♥", "♦", "♣"];
const VALUES = [
  { value: "2", score: 2 }, { value: "3", score: 3 }, { value: "4", score: 4 },
  { value: "5", score: 5 }, { value: "6", score: 6 }, { value: "7", score: 7 },
  { value: "8", score: 8 }, { value: "9", score: 9 }, { value: "10", score: 10 },
  { value: "J", score: 10 }, { value: "Q", score: 10 }, { value: "K", score: 10 },
  { value: "A", score: 11 }
];

export default function BlackjackGame({ onGameOver }: BlackjackProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [deck, setDeck] = useState<Card[]>([]);
  const [playerCards, setPlayerCards] = useState<Card[]>([]);
  const [dealerCards, setDealerCards] = useState<Card[]>([]);
  const [gameResult, setGameResult] = useState<string | null>(null);
  const [scoreCoinsEarned, setScoreCoinsEarned] = useState(0);

  const createDeck = (): Card[] => {
    let nextDeck: Card[] = [];
    SUITS.forEach((suit) => {
      VALUES.forEach((v) => {
        nextDeck.push({ suit, value: v.value, score: v.score });
      });
    });
    return nextDeck.sort(() => Math.random() - 0.5);
  };

  const getHandTotal = (cards: Card[]): number => {
    let total = cards.reduce((sum, card) => sum + card.score, 0);
    let aces = cards.filter((card) => card.value === "A").length;
    while (total > 21 && aces > 0) {
      total -= 10;
      aces -= 1;
    }
    return total;
  };

  const startGame = () => {
    const freshDeck = createDeck();
    const p1 = freshDeck.pop()!;
    const d1 = freshDeck.pop()!;
    const p2 = freshDeck.pop()!;
    const d2 = freshDeck.pop()!;

    setPlayerCards([p1, p2]);
    setDealerCards([d1, d2]);
    setDeck(freshDeck);
    setGameResult(null);
    setScoreCoinsEarned(0);
    setIsPlaying(true);
    playCoinSound();

    // Check natural blackjack
    const pTotal = getHandTotal([p1, p2]);
    if (pTotal === 21) {
      setIsPlaying(false);
      const winCoins = 250;
      setScoreCoinsEarned(winCoins);
      setGameResult("🎉 NATURAL BLACKJACK (+250)!");
      playCoinSound();
      onGameOver(winCoins);
    }
  };

  const handleHit = () => {
    if (playerCards.length === 0 || gameResult) return;
    const nextDeck = [...deck];
    const newCard = nextDeck.pop()!;
    const nextPlayerCards = [...playerCards, newCard];

    setPlayerCards(nextPlayerCards);
    setDeck(nextDeck);
    playRetroBeep(580, "sine", 0.08);

    const total = getHandTotal(nextPlayerCards);
    if (total > 21) {
      // BUSTED
      setIsPlaying(false);
      setGameResult("💀 BUSTED! DEFEAT TRIPPED (OVER 21).");
      playRetroBeep(180, "sawtooth", 0.35);
      onGameOver(0);
    }
  };

  const handleStand = () => {
    if (playerCards.length === 0 || gameResult) return;
    setIsPlaying(false);

    let nextDeck = [...deck];
    let nextDealerCards = [...dealerCards];

    // Dealer hits until soft 17 (total >= 17)
    while (getHandTotal(nextDealerCards) < 17) {
      const card = nextDeck.pop()!;
      nextDealerCards.push(card);
      playRetroBeep(450, "triangle", 0.08);
    }

    setDealerCards(nextDealerCards);
    setDeck(nextDeck);

    const dealerTotal = getHandTotal(nextDealerCards);
    const playerTotal = getHandTotal(playerCards);

    let result = "";
    let earnings = 0;

    if (dealerTotal > 21) {
      result = "🎉 DEALER BUSTED! YOU WIN +150 COINS!";
      earnings = 150;
      playCoinSound();
    } else if (playerTotal > dealerTotal) {
      result = "🎉 VICTORY! HIGHER SCORE HAND +150 COINS!";
      earnings = 150;
      playCoinSound();
    } else if (playerTotal === dealerTotal) {
      result = "🤝 DRAW MATCH! PUSH RETURN +50 COINS.";
      earnings = 50;
      playRetroBeep(440, "sine", 0.1);
    } else {
      result = "💀 DEALER WINS! RETRY COMPILING.";
      earnings = 0;
      playRetroBeep(180, "sawtooth", 0.3);
    }

    setScoreCoinsEarned(earnings);
    setGameResult(result);
    onGameOver(earnings);
  };

  return (
    <div className="flex flex-col items-center bg-slate-900 border-2 border-slate-800 text-white p-5 rounded-2xl w-full max-w-sm mx-auto font-mono text-center">
      <h3 className="text-xs font-black text-emerald-400 tracking-wider mb-2 uppercase">♠ BLACKJACK 21 RETRO ♥</h3>

      {isPlaying || gameResult ? (
        <div className="w-full space-y-4">
          
          {/* DEALER FIELD HAND */}
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <p className="text-[9px] text-slate-500 mb-2 uppercase text-left">💾 Dealer Hand: {gameResult ? getHandTotal(dealerCards) : "?"}</p>
            <div className="flex justify-center gap-2">
              {dealerCards.map((card, idx) => {
                const showHidden = idx === 1 && !gameResult; // Hide second card during active play
                return (
                  <div
                    key={idx}
                    className={`w-10 h-14 rounded-lg flex flex-col justify-between p-1.5 font-bold border-2 ${
                      showHidden
                        ? "bg-indigo-950 border-indigo-700 text-transparent"
                        : "bg-white text-slate-900 border-slate-200"
                    }`}
                  >
                    {!showHidden && (
                      <>
                        <span className="text-left text-xs leading-none">{card.value}</span>
                        <span className={`text-center text-lg leading-none ${["♥","♦"].includes(card.suit) ? "text-red-500" : "text-black"}`}>{card.suit}</span>
                      </>
                    )}
                    {showHidden && <span className="text-center font-black text-indigo-400 text-xs">?</span>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* PLAYER FIELD HAND */}
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <p className="text-[9px] text-slate-500 mb-2 uppercase text-left">👤 Your Hand: {getHandTotal(playerCards)}</p>
            <div className="flex justify-center gap-2">
              {playerCards.map((card, idx) => (
                <div
                  key={idx}
                  className="w-10 h-14 rounded-lg bg-white text-slate-900 border-2 border-slate-200 flex flex-col justify-between p-1.5 font-bold"
                >
                  <span className="text-left text-xs leading-none">{card.value}</span>
                  <span className={`text-center text-lg leading-none ${["♥","♦"].includes(card.suit) ? "text-red-500" : "text-black"}`}>{card.suit}</span>
                </div>
              ))}
            </div>
          </div>

          {gameResult ? (
            <div className="space-y-3">
              <p className="text-yellow-400 text-xs font-bold leading-normal">{gameResult}</p>
              <button
                id="bj-replay-btn"
                onClick={startGame}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl cursor-pointer transition border-b-4 border-emerald-800 active:border-b-0"
              >
                DEAL CARDS AGAIN
              </button>
            </div>
          ) : (
            <div className="flex justify-center gap-4 pt-1">
              <button
                id="bj-hit-btn"
                onClick={handleHit}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 hover:scale-102 text-white font-black text-xs rounded-xl cursor-pointer shadow-lg active:scale-98 transition"
              >
                💥 HIT (CARD)
              </button>
              <button
                id="bj-stand-btn"
                onClick={handleStand}
                className="px-6 py-2 bg-pink-600 hover:bg-pink-500 hover:scale-102 text-white font-black text-xs rounded-xl cursor-pointer shadow-lg active:scale-98 transition"
              >
                🛑 STAND (HOLD)
              </button>
            </div>
          )}

        </div>
      ) : (
        <div className="py-8">
          <p className="text-xs text-slate-400 mb-6 px-4">
            Test card prediction tactics against artificial micro-dealer intelligence standing on soft 21 limits!
          </p>
          <button
            id="bj-start-btn"
            onClick={startGame}
            className="px-8 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl cursor-pointer transition border-b-4 border-emerald-800 active:border-b-0"
          >
            DEAL RETRO-21
          </button>
        </div>
      )}
    </div>
  );
}
