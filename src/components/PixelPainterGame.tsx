import React, { useState } from "react";
import { playRetroBeep, playCoinSound } from "../utils/audio";

interface PixelPainterProps {
  onGameOver: (score: number) => void;
}

const COLORS = [
  "#2563eb", // blue
  "#dc2626", // red
  "#16a34a", // green
  "#eab308", // yellow
  "#ec4899", // pink
  "#8b5cf6", // purple
  "#000000", // black
  "#ffffff"  // white
];

const TEMPLATES = [
  {
    name: "RED HEARTH",
    points: 100,
    pixels: [
      { r: 4, c: 6, color: "#dc2626" }, { r: 4, c: 7, color: "#dc2626" }, { r: 4, c: 9, color: "#dc2626" }, { r: 4, c: 10, color: "#dc2626" },
      { r: 5, c: 5, color: "#dc2626" }, { r: 5, c: 6, color: "#dc2626" }, { r: 5, c: 7, color: "#dc2626" }, { r: 5, c: 8, color: "#dc2626" }, { r: 5, c: 9, color: "#dc2626" }, { r: 5, c: 10, color: "#dc2626" }, { r: 5, c: 11, color: "#dc2626" },
      { r: 6, c: 5, color: "#dc2626" }, { r: 6, c: 6, color: "#dc2626" }, { r: 6, c: 7, color: "#dc2626" }, { r: 6, c: 8, color: "#dc2626" }, { r: 6, c: 9, color: "#dc2626" }, { r: 6, c: 10, color: "#dc2626" }, { r: 6, c: 11, color: "#dc2626" },
      { r: 7, c: 6, color: "#dc2626" }, { r: 7, c: 7, color: "#dc2626" }, { r: 7, c: 8, color: "#dc2626" }, { r: 7, c: 9, color: "#dc2626" }, { r: 7, c: 10, color: "#dc2626" },
      { r: 8, c: 7, color: "#dc2626" }, { r: 8, c: 8, color: "#dc2626" }, { r: 8, c: 9, color: "#dc2626" },
      { r: 9, c: 8, color: "#dc2626" }
    ]
  },
  {
    name: "ALIEN SHIELD",
    points: 120,
    pixels: [
      { r: 5, c: 5, color: "#16a34a" }, { r: 5, c: 11, color: "#16a34a" },
      { r: 6, c: 6, color: "#16a34a" }, { r: 6, c: 10, color: "#16a34a" },
      { r: 7, c: 5, color: "#16a34a" }, { r: 7, c: 6, color: "#16a34a" }, { r: 7, c: 7, color: "#16a34a" }, { r: 7, c: 8, color: "#16a34a" }, { r: 7, c: 9, color: "#16a34a" }, { r: 7, c: 10, color: "#16a34a" }, { r: 7, c: 11, color: "#16a34a" },
      { r: 8, c: 4, color: "#16a34a" }, { r: 8, c: 6, color: "#16a34a" }, { r: 8, c: 8, color: "#16a34a" }, { r: 8, c: 10, color: "#16a34a" }, { r: 8, c: 12, color: "#16a34a" },
      { r: 9, c: 4, color: "#16a34a" }, { r: 9, c: 5, color: "#16a34a" }, { r: 9, c: 6, color: "#16a34a" }, { r: 9, c: 7, color: "#16a34a" }, { r: 9, c: 8, color: "#16a34a" }, { r: 9, c: 9, color: "#16a34a" }, { r: 9, c: 10, color: "#16a34a" }, { r: 9, c: 11, color: "#16a34a" }, { r: 9, c: 12, color: "#16a34a" },
      { r: 10, c: 6, color: "#16a34a" }, { r: 10, c: 10, color: "#16a34a" }
    ]
  }
];

export default function PixelPainterGame({ onGameOver }: PixelPainterProps) {
  const [selectedColor, setSelectedColor] = useState(COLORS[1]); // Red
  const [grid, setGrid] = useState<string[][]>(Array(16).fill(null).map(() => Array(16).fill("#ffffff")));
  const [templateIdx, setTemplateIdx] = useState(0);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  const handleCellClick = (r: number, c: number) => {
    const nextGrid = grid.map((row, ri) => 
      row.map((val, ci) => (ri === r && ci === c ? selectedColor : val))
    );
    setGrid(nextGrid);
    playRetroBeep(650, "sine", 0.05);
  };

  const loadTemplate = (idx: number) => {
    setTemplateIdx(idx);
    setRewardClaimed(false);
    // Clear back to white
    setGrid(Array(16).fill(null).map(() => Array(16).fill("#ffffff")));
    playRetroBeep(520, "sine", 0.1);
  };

  const handleVerify = () => {
    if (rewardClaimed) return;
    const currentTemplate = TEMPLATES[templateIdx];
    let matching = true;
    
    currentTemplate.pixels.forEach((pixel) => {
      const activeColorInGrid = grid[pixel.r]?.[pixel.c];
      if (activeColorInGrid !== pixel.color) {
        matching = false;
      }
    });

    if (matching) {
      playCoinSound();
      setRewardClaimed(true);
      onGameOver(currentTemplate.points);
    } else {
      playRetroBeep(180, "sawtooth", 0.35);
      alert("Verification failed! Match the design shown in the instructions.");
    }
  };

  const handleClear = () => {
    setGrid(Array(16).fill(null).map(() => Array(16).fill("#ffffff")));
    setRewardClaimed(false);
    playRetroBeep(330, "triangle", 0.1);
  };

  return (
    <div className="flex flex-col items-center bg-slate-900/90 text-white p-5 rounded-2xl w-full max-w-sm mx-auto font-mono text-center">
      <h3 className="text-sm font-black text-rose-300 tracking-wider mb-1 uppercase">🎨 PIXEL CANVAS PAINTER</h3>
      <p className="text-[10px] text-slate-400 mb-4 leading-normal">
        Match the template schema below or build freely!
      </p>

      {/* Grid Canvas */}
      <div 
        className="grid gap-0.5 border-4 border-slate-700 bg-slate-800 p-1 mb-4 select-none"
        style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}
      >
        {grid.map((row, ri) =>
          row.map((cellColor, ci) => (
            <div
              key={`${ri}-${ci}`}
              onClick={() => handleCellClick(ri, ci)}
              className="w-3.5 h-3.5 cursor-crosshair border border-slate-200/5 transition hover:scale-110"
              style={{ backgroundColor: cellColor }}
            />
          ))
        )}
      </div>

      {/* Colors Row */}
      <div className="flex justify-center gap-2 mb-4">
        {COLORS.map((color) => (
          <button
            key={color}
            onClick={() => { setSelectedColor(color); playRetroBeep(450, "sine", 0.05); }}
            className={`w-6 h-6 rounded-full border-2 transition ${selectedColor === color ? "border-yellow-400 scale-120 shadow-md" : "border-transparent"}`}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>

      {/* Options Controls */}
      <div className="w-full space-y-3 pt-2 text-left bg-slate-800/40 p-3 rounded-xl border border-slate-700/50 mb-3 text-[10px]">
        <p className="font-bold text-pink-400 text-center uppercase tracking-wide">📦 TARGET: {TEMPLATES[templateIdx].name}</p>
        <p className="text-slate-300 leading-normal text-center">
          Paint template pixels at matching grid index coordinates. Reward: {TEMPLATES[templateIdx].points} score coins.
        </p>
      </div>

      <div className="flex justify-between w-full gap-2">
        <button
          onClick={() => loadTemplate((templateIdx + 1) % TEMPLATES.length)}
          className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 font-bold text-[9px] rounded-lg transition"
        >
          NEXT DESIGN
        </button>
        <button
          onClick={handleClear}
          className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 font-bold text-[9px] rounded-lg transition"
        >
          CLEAR ALL
        </button>
        <button
          onClick={handleVerify}
          disabled={rewardClaimed}
          className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 font-bold text-[9px] rounded-lg transition text-white"
        >
          {rewardClaimed ? "CLAIMED" : "VERIFY"}
        </button>
      </div>
    </div>
  );
}
