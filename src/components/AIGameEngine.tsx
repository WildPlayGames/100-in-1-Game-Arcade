import React, { useState, useEffect } from "react";
import { playRetroBeep, playCoinSound, playExplosionSound, playUpgradeSound } from "../utils/audio";

interface AIGameEngineProps {
  onGameOver: (score: number) => void;
}

interface AIGameChoice {
  text: string;
  nextStepId: string;
  effects?: string[];
}

interface AIGameStep {
  id: string;
  title: string;
  description: string;
  artDetail?: string;
  options: AIGameChoice[];
}

interface AICustomGame {
  title: string;
  genre: string;
  description: string;
  themeColor: string;
  steps: AIGameStep[];
}

const DEFAULT_POPULAR_PROMPTS = [
  "Zombie Hospital Infection Rescue",
  "Cyberpunk Mainframe Database Breach",
  "Deep Space Cabin Oxygen Salvage",
  "Indiana Jones Lost Temple Maze",
  "Medieval Alchemy Wizard Class Duel",
  "Sinking Submarine Deep Ocean Breach"
];

export default function AIGameEngine({ onGameOver }: AIGameEngineProps) {
  const [promptInput, setPromptInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeGame, setActiveGame] = useState<AICustomGame | null>(null);
  const [currentStepId, setCurrentStepId] = useState("start");
  const [gameLogs, setGameLogs] = useState<string[]>([]);
  const [errMsg, setErrMsg] = useState("");

  // Game active RPG stats
  const [health, setHealth] = useState(100);
  const [score, setScore] = useState(0);
  const [inventory, setInventory] = useState<string[]>([]);

  const handleCreateCustomGame = async (topic: string) => {
    if (!topic.trim()) return;
    setIsLoading(true);
    setErrMsg("");
    setActiveGame(null);
    setGameLogs(["Initializing cartridge compiler...", "Sending prompt to AI Forge..."]);
    playRetroBeep(600, "sawtooth", 0.15);

    try {
      const response = await fetch("/api/generate_game", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic }),
      });

      if (!response.ok) {
        let errMessage = "Failure creating sandbox cartridge. Ensure server is active.";
        try {
          const errData = await response.json();
          if (errData && errData.error) {
            errMessage = `Compiler Error - ${errData.error}`;
          }
        } catch (_) {}
        throw new Error(errMessage);
      }

      const parsedGame: AICustomGame = await response.json();
      
      if (!parsedGame.steps || parsedGame.steps.length === 0) {
        throw new Error("Invalid compiled code. Please try again.");
      }

      playUpgradeSound();
      setActiveGame(parsedGame);
      setCurrentStepId("start");
      setHealth(100);
      setScore(0);
      setInventory([]);
      setGameLogs([`System bootstrapped: "${parsedGame.title}" (${parsedGame.genre})`]);
    } catch (error: any) {
      console.error(error);
      playExplosionSound();
      setErrMsg(error.message || "Boot connection failed.");
      setGameLogs([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectOption = (choice: AIGameChoice) => {
    const nextId = choice.nextStepId;
    setCurrentStepId(nextId);
    playRetroBeep(380, "sine", 0.08);

    // Apply stats effects
    const parsedLogs: string[] = [];
    if (choice.effects && choice.effects.length > 0) {
      choice.effects.forEach((eff) => {
        if (eff.toLowerCase().startsWith("health:")) {
          const val = parseInt(eff.split(":")[1]);
          if (!isNaN(val)) {
            setHealth((prev) => {
              const next = Math.max(0, Math.min(100, prev + val));
              parsedLogs.push(val < 0 ? `💥 DAMAGED: ${val} HP!` : `❤️ HEALED: +${val} HP!`);
              if (next <= 0) {
                // Out of health, transition will happen but we signal hazard
                playExplosionSound();
              }
              return next;
            });
          }
        } else if (eff.toLowerCase().startsWith("score:")) {
          const val = parseInt(eff.split(":")[1]);
          if (!isNaN(val)) {
            setScore((prev) => {
              const next = prev + val;
              parsedLogs.push(`🪙 SCORE: +${val}`);
              onGameOver(next);
              return next;
            });
          }
        } else if (eff.toLowerCase().startsWith("item:")) {
          const item = eff.split(":")[1];
          if (item) {
            setInventory((prev) => [...prev, item]);
            parsedLogs.push(`🎒 LOOT: Obtained "${item}"`);
            playCoinSound();
          }
        }
      });
    }

    setGameLogs((old) => [`Moved to: ${choice.text}`, ...parsedLogs, ...old]);

    // Check if destiny scenario reached
    const lowercaseId = nextId.toLowerCase();
    if (lowercaseId.includes("defeat") || lowercaseId.includes("game_over") || health <= 0) {
      playExplosionSound();
    } else if (lowercaseId.includes("victory") || lowercaseId.includes("win")) {
      playUpgradeSound();
      onGameOver(score + 500); // 500 pt bonus on finish
    }
  };

  // Find step from steps list
  const currentStep = activeGame?.steps.find((s) => s.id === currentStepId);

  return (
    <div className="flex flex-col bg-white p-6 rounded-3xl border-2 border-indigo-100 shadow-xl max-w-lg mx-auto w-full text-slate-800 font-sans">
      {activeGame ? (
        // Playable Emulated Game State Screen
        <div className="flex flex-col h-full font-mono">
          {/* Header HUD stats */}
          <div className="grid grid-cols-3 gap-2 py-1 px-3 bg-slate-950 border border-slate-800 rounded mb-4 text-[10px]">
            <div className="text-red-500 font-bold flex items-center gap-1">
              ❤️ HP: <span className="text-white">{health}%</span>
            </div>
            <div className="text-yellow-400 font-bold flex items-center gap-1">
              🪙 PTS: <span className="text-white">{score}</span>
            </div>
            <div className="text-violet-400 font-bold truncate">
              🎒 INV: <span className="text-white">{inventory.length > 0 ? inventory.join(", ") : "Empty"}</span>
            </div>
          </div>

          {/* Active Screen Frame */}
          <div
            className="flex-1 flex flex-col justify-between bg-slate-950 p-4 rounded-lg border-2 border-slate-800 min-h-[180px] shadow-inner mb-4 overflow-hidden relative"
            style={{ borderLeftColor: activeGame.themeColor || "#8b5cf6" }}
          >
            {/* Ambient retro scanlines Overlay */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90.15deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] pointer-events-none z-10" />

            <div>
              {/* Game header inside CRT frame */}
              <div className="flex justify-between items-center text-[10px] text-slate-500 tracking-widest uppercase border-b border-slate-900 pb-2 mb-3">
                <span>{activeGame.title}</span>
                <span>{activeGame.genre}</span>
              </div>

              {currentStep ? (
                <>
                  <p className="text-xs text-white uppercase font-bold tracking-wide mb-2">
                    {currentStep.title}
                  </p>
                  
                  {currentStep.artDetail && (
                    <div className="inline-block py-1 px-2.5 bg-slate-900 border border-slate-800 text-slate-400 text-[10px] mb-3 rounded shadow">
                      {currentStep.artDetail}
                    </div>
                  )}

                  <p className="text-slate-300 text-[11px] leading-relaxed mb-4 whitespace-pre-wrap">
                    {currentStep.description}
                  </p>
                </>
              ) : (
                <div className="text-center py-6 text-red-500 font-bold">
                  💥 CRITICAL SYSTEM FAULT
                  <p className="text-slate-500 text-[10px] uppercase font-normal mt-1">
                    Failed to locate step "{currentStepId}"
                  </p>
                </div>
              )}
            </div>

            {/* Options actions list inside CRT frame */}
            <div className="flex flex-col gap-2 mt-4">
              {currentStep?.options && currentStep.options.length > 0 ? (
                currentStep.options.map((opt, id) => (
                  <button
                    id={`game-choice-${id}`}
                    key={id}
                    onClick={() => handleSelectOption(opt)}
                    className="w-full text-left py-2 px-3 bg-slate-900 border border-slate-800 hover:border-violet-500/50 hover:bg-slate-850 rounded text-[10px] text-violet-300 font-mono active:bg-slate-800 transition-all cursor-pointer shadow-sm relative group flex justify-between"
                  >
                    <span>🎯 {opt.text}</span>
                    {opt.effects && opt.effects.length > 0 && (
                      <span className="text-slate-500 text-[8px] group-hover:text-amber-500 select-none">
                        [{opt.effects.join(", ")}]
                      </span>
                    )}
                  </button>
                ))
              ) : (
                <div className="w-full text-center">
                  <p className="text-[10px] text-slate-400 mb-2">
                    {health <= 0 ? "GAME OVER! YOU PERISHED." : "END SCENARIO REACHED."}
                  </p>
                  <button
                    id="ai-game-exit-btn"
                    onClick={() => setActiveGame(null)}
                    className="px-4 py-1.5 bg-violet-600 hover:bg-violet-500 text-white rounded font-bold text-[10px] cursor-pointer"
                  >
                    CLOSE CARTRIDGE
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Action Log Console ticker */}
          <div className="bg-slate-950 p-2 text-[9px] text-teal-400/80 border border-slate-800 rounded font-mono max-h-24 overflow-y-auto w-full">
            <span className="text-slate-500">CONSOL_LOG:</span>
            {gameLogs.map((log, idx) => (
              <div key={idx} className="truncate">
                &gt; {log}
              </div>
            ))}
          </div>
        </div>
      ) : (
        // Compile Cartridge Prompt screen for Vibrant theme
        <div className="flex flex-col items-center">
          <p className="text-sm text-indigo-900 font-black uppercase tracking-wider text-center mb-1">
            🤖 AI CUSTOM GAME COMPILER
          </p>
          <p className="text-xs text-slate-500 text-center mb-5 leading-relaxed">
            Type whatever game you envision, and Gemini will instantly build a custom branching retro RPG cartridge!
          </p>

          <div className="flex gap-2 w-full mb-4">
            <input
              id="ai-prompt-input"
              type="text"
              placeholder="e.g. Alien spaceship engineer repair simulation..."
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              disabled={isLoading}
              className="flex-1 bg-slate-50 border-2 border-indigo-50 focus:border-indigo-450 focus:outline-none text-slate-800 text-xs py-2.5 px-3.5 rounded-xl text-left shadow-inner placeholder-slate-400 font-sans"
            />
            <button
              id="ai-compile-btn"
              onClick={() => handleCreateCustomGame(promptInput)}
              disabled={isLoading || !promptInput.trim()}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-100 disabled:text-slate-400 text-white font-extrabold text-xs rounded-xl border-b-4 border-indigo-800 active:border-b-0 cursor-pointer shadow transition"
            >
              COMPILE
            </button>
          </div>

          {/* Preset templates options inline style */}
          <div className="w-full">
            <p className="text-[10px] font-sans font-extrabold text-indigo-900/70 mb-2 uppercase text-left tracking-wide">
              📦 DEPLOY FROM PRESETS:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEFAULT_POPULAR_PROMPTS.map((preset, idx) => (
                <button
                  id={`ai-preset-${idx}`}
                  key={idx}
                  onClick={() => { setPromptInput(preset); handleCreateCustomGame(preset); }}
                  disabled={isLoading}
                  className="py-2.5 px-3 text-left bg-indigo-50/50 hover:bg-indigo-100/60 hover:border-indigo-300 border-2 border-indigo-50 rounded-xl font-mono text-[10px] text-[#312e81] active:bg-indigo-100 cursor-pointer text-ellipsis overflow-hidden"
                >
                  📡 {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Loading status screen */}
          {isLoading && (
            <div className="fixed inset-0 bg-slate-950/90 flex flex-col items-center justify-center font-mono z-50 p-6">
              <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-violet-400 text-sm font-bold animate-pulse uppercase">
                ⚙️ Emulating Sandboxed Environment...
              </p>
              <p className="text-slate-500 text-[10px] uppercase mt-2 text-center max-w-xs leading-normal">
                Generating storyline, branching routes, effects schemas, and configuring RPG status registers!
              </p>
            </div>
          )}

          {errMsg && (
            <div className="w-full bg-red-955/30 border border-red-500/20 text-red-500 p-2.5 mt-4 text-[10px] rounded-xl select-text">
              ⚠️ {errMsg}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
