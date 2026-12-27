import React, { useState, useEffect } from "react";
import { Gamepad2, Trophy, Search, Activity, Volume2, VolumeX, Sparkles, FolderHeart } from "lucide-react";
import { playRetroBeep, playCoinSound, playUpgradeSound } from "./utils/audio";
import SnakeGame from "./components/SnakeGame";
import BrickBreakerGame from "./components/BrickBreakerGame";
import PongGame from "./components/PongGame";
import MemoryMatchGame from "./components/MemoryMatchGame";
import WhackAMoleGame from "./components/WhackAMoleGame";
import SimonGame from "./components/SimonGame";
import WordleGame from "./components/WordleGame";
import ClickerGame from "./components/ClickerGame";
import AIGameEngine from "./components/AIGameEngine";
import TicTacToeGame from "./components/TicTacToeGame";
import PixelPainterGame from "./components/PixelPainterGame";
import InvadersGame from "./components/InvadersGame";
import FlappyPixelGame from "./components/FlappyPixelGame";
import QuickMathGame from "./components/QuickMathGame";
import TowerStackGame from "./components/TowerStackGame";
import ChiptuneSynth from "./components/ChiptuneSynth";
import DinoJumpGame from "./components/DinoJumpGame";
import Neon2048Game from "./components/Neon2048Game";
import MazeEscapeGame from "./components/MazeEscapeGame";
import BlackjackGame from "./components/BlackjackGame";
import { GameCatalogItem, Achievement } from "./types";

const BUILT_IN_CATALOG: GameCatalogItem[] = [
  { id: "snake", title: "Snake Classics", genre: "Arcade / Survival", description: "Eat fruit, grow long, and evade crash hazards.", difficulty: "Easy", controls: "Keyboard arrows / On Screen D-Pad", color: "text-emerald-400 border-emerald-500", bgGlow: "shadow-emerald-500/10 hover:shadow-emerald-500/20" },
  { id: "maker", title: "AI Custom Sandbox", genre: "Branching RPG / Sandbox", description: "Compile literally any text-adventure, quiz or simulation game instantly using Gemini.", difficulty: "Infinite", controls: "Type prompts / Select options", color: "text-violet-400 border-violet-500", bgGlow: "shadow-violet-500/10 hover:shadow-violet-500/20" },
  { id: "breaker", title: "Brick Breaker Strike", genre: "Arcade / Physics", description: "Bounce the ball and clear colored bricks. Avoid dropping below paddle.", difficulty: "Medium", controls: "Mouse slide / touchscreen drag / Arrows", color: "text-sky-400 border-sky-500", bgGlow: "shadow-sky-500/10 hover:shadow-sky-500/20" },
  { id: "pong", title: "Neon Pong Arena", genre: "PvE Sport", description: "Test reflex defense against variable AI paddle.", difficulty: "Medium", controls: "Mouse slide / touchscreen vertical drag", color: "text-indigo-400 border-indigo-500", bgGlow: "shadow-indigo-500/10 hover:shadow-indigo-500/20" },
  { id: "memory", title: "Memory Tile Matcher", genre: "Grid Mind Trainer", description: "Flip cards and match couples under minimal actions.", difficulty: "Medium", controls: "Click tiles", color: "text-yellow-400 border-yellow-500", bgGlow: "shadow-yellow-500/10 hover:shadow-yellow-500/20" },
  { id: "whack", title: "Pipe Whack-A-Mole", genre: "Action Reflex", description: "Tap the fast sunglasses moles as they spawn.", difficulty: "Hard", controls: "Quick click / tap holes", color: "text-rose-400 border-rose-500", bgGlow: "shadow-rose-500/10 hover:shadow-rose-500/20" },
  { id: "simon", title: "Simon Sound Sequencer", genre: "Mind Musical Match", description: "Memorize and repeat progressive tone sound sequences.", difficulty: "Hard", controls: "Repeat sequence bleeps", color: "text-amber-400 border-amber-500", bgGlow: "shadow-amber-400/10 hover:shadow-amber-400/20" },
  { id: "wordle", title: "Terminal Wordle Guess", genre: "Mind Crypt Decrypter", description: "Decode 5-letter gaming/terminal terms inside 6 attempts.", difficulty: "Medium", controls: "Type letters / Virtual keyboard", color: "text-teal-400 border-teal-500", bgGlow: "shadow-teal-500/10 hover:shadow-teal-500/20" },
  { id: "clicker", title: "Dungeon Clicker Quest", genre: "RPG Clicker", description: "Tap monsters, claim endless gold, level up, buy weapons and assistants.", difficulty: "Infinite", controls: "Click targets / Buy upgrades", color: "text-red-400 border-red-500", bgGlow: "shadow-red-500/10 hover:shadow-red-500/20" },
  { id: "tic_tac_toe", title: "Tic-Tac-Toe Arena", genre: "PvE Grid Strategy", description: "Challenge the grid master AI in a classic game of noughts and crosses.", difficulty: "Easy", controls: "Click cell to place X", color: "text-cyan-400 border-cyan-500", bgGlow: "shadow-cyan-500/10 hover:shadow-cyan-500/20" },
  { id: "pixel_painter", title: "Pixel Canvas Art", genre: "Creative Sandbox", description: "Paint 16x16 pixel retro designs matching the predefined blueprints.", difficulty: "Easy", controls: "Select color and tap pixels", color: "text-pink-400 border-pink-500", bgGlow: "shadow-pink-500/10 hover:shadow-pink-500/20" },
  { id: "invaders", title: "Neon Space Invader", genre: "Action Space Shooter", description: "Defend against row-based alien fleets descending from space warp corridors.", difficulty: "Hard", controls: "Left/Right arrows / Space to Fire", color: "text-indigo-400 border-indigo-500", bgGlow: "shadow-indigo-500/10 hover:shadow-indigo-500/20" },
  { id: "flappy", title: "Flappy Pixel Wing", genre: "Survival Physics", description: "Maneuver a flying pixel dot safely through vertical obstacles.", difficulty: "Medium", controls: "Click screen / Keyboard Spacebar", color: "text-amber-300 border-amber-400", bgGlow: "shadow-amber-400/10 hover:shadow-amber-400/20" },
  { id: "quick_math", title: "Terminal Math Chaser", genre: "Arithmetic Speed Solver", description: "Decode progressive mental equations before active time-bar drains.", difficulty: "Hard", controls: "Click corresponding option", color: "text-yellow-400 border-yellow-500", bgGlow: "shadow-yellow-500/10 hover:shadow-yellow-500/20" },
  { id: "tower_stack", title: "Neon Stack Tower", genre: "Focus Precision Stacker", description: "Drop aligned blocks on top of each other to stack the tallest spire.", difficulty: "Medium", controls: "Spacebar / Click canvas", color: "text-rose-400 border-rose-500", bgGlow: "shadow-rose-500/10 hover:shadow-rose-500/20" },
  { id: "chiptune_synth", title: "Chiptune Synth Piano", genre: "Audio Tone Synth", description: "Synthesize beautiful 8-bit tracks in recorded key arrays.", difficulty: "Easy", controls: "Select wave and play piano keys", color: "text-purple-400 border-purple-500", bgGlow: "shadow-purple-500/10 hover:shadow-purple-500/20" },
  { id: "dino_dash", title: "Dino Dash Runner", genre: "Action Survival Jumper", description: "Sprint across desert ground dodging dangerous radioactive cacti.", difficulty: "Medium", controls: "Up arrow / Spacebar / Click", color: "text-emerald-400 border-emerald-500", bgGlow: "shadow-emerald-500/10 hover:shadow-emerald-500/20" },
  { id: "neon_2048", title: "Neon Swipe 2048", genre: "Swipe Block Register", description: "Slide identical numeric blocks across 4x4 matrix indices to merge them.", difficulty: "Hard", controls: "Arrow Keys / Tap swipe pads", color: "text-sky-300 border-sky-400", bgGlow: "shadow-sky-400/10 hover:shadow-sky-400/20" },
  { id: "maze_escape", title: "Cyber Maze Escape", genre: "Layout Grid Path", description: "Escape complex layout arrays before nuclear radiation leaks trigger.", difficulty: "Medium", controls: "Arrow keys / Navigation pads", color: "text-pink-400 border-pink-500", bgGlow: "shadow-pink-500/10 hover:shadow-pink-500/20" },
  { id: "blackjack_21", title: "Retro Blackjack 21", genre: "PvE Dealer Casino", description: "Deal card hand predictions against artificial dealer totals with Push returns.", difficulty: "Medium", controls: "Click Deal / Hit / Stand buttons", color: "text-green-400 border-green-500", bgGlow: "shadow-green-500/10 hover:shadow-green-500/20" }
];

const ALL_100_CARTRIDGES = BUILT_IN_CATALOG;

export default function App() {
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [genreTab, setGenreTab] = useState<"All" | "Easy" | "Medium" | "Hard" | "Infinite">("All");
  const [userTag, setUserTag] = useState(() => localStorage.getItem("retro_arcade_tag") || "ARC_PILOT_5");
  const [showTagEdit, setShowTagEdit] = useState(false);
  const [totalAccumScore, setTotalAccumScore] = useState(0);

  // Pre-fill prompt when entering Custom Game Maker
  const [aiCustomPrefill, setAiCustomPrefill] = useState("");

  const [achievements, setAchievements] = useState<Achievement[]>([
    { id: "first_coin", title: "Insert Coin", description: "Sign in and set your retro pilot tag.", unlocked: true, icon: "🪙" },
    { id: "score_hundred", title: "Pixel Pioneer", description: "Score over 200 points in any single game session.", unlocked: false, icon: "👾" },
    { id: "score_thousand", title: "Cabinet Champion", description: "Score total arcade points exceeding 1000.", unlocked: false, icon: "🏆" },
    { id: "ai_composer", title: "Custom Compiler", description: "Boot any dynamic AI custom RPG sandbox card.", unlocked: false, icon: "📡" }
  ]);

  // Handle stats updates from completed games
  const handleScoreReporting = (score: number) => {
    setTotalAccumScore((prev) => {
      const nextTotal = prev + score;
      
      // Update Achievements checking
      setAchievements((ach) =>
        ach.map((a) => {
          if (a.id === "score_hundred" && score >= 200 && !a.unlocked) {
            playUpgradeSound();
            return { ...a, unlocked: true };
          }
          if (a.id === "score_thousand" && nextTotal >= 1000 && !a.unlocked) {
            playUpgradeSound();
            return { ...a, unlocked: true };
          }
          return a;
        })
      );

      return nextTotal;
    });
  };

  const handleDynamicCartridgeLaunch = (item: GameCatalogItem) => {
    playRetroBeep(520, "triangle", 0.08);
    if (item.genre === "AI Emulated ROM") {
      // Direct boot to Sandbox with prompt loaded!
      setAiCustomPrefill(item.title);
      setSelectedGameId("maker");
      
      // Trigger dynamic compose achievement
      setAchievements((ach) =>
        ach.map((a) => {
          if (a.id === "ai_composer" && !a.unlocked) {
            return { ...a, unlocked: true };
          }
          return a;
        })
      );
    } else {
      setSelectedGameId(item.id);
    }
  };

  const handleSaveTag = (text: string) => {
    if (!text.trim()) return;
    setUserTag(text.trim());
    localStorage.setItem("retro_arcade_tag", text.trim());
    setShowTagEdit(false);
    playCoinSound();
  };

  // Filter lists based on search grid
  const filteredCartridges = ALL_100_CARTRIDGES.filter((g) => {
    const matchesSearch =
      g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.description.toLowerCase().includes(searchQuery.toLowerCase());

    if (genreTab !== "All") {
      return matchesSearch && g.difficulty === genreTab;
    }
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#F0F4FF] text-slate-800 font-sans overflow-x-hidden pb-12 relative">
      
      {/* High-end clean grid pattern matching the tech-vibrant theme */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(99,102,241,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(99,102,241,0.03)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none z-0" />

      {/* Top Header - White with Indigo bottom border & shadow */}
      <header className="h-20 bg-white border-b-4 border-indigo-600 flex items-center justify-between px-6 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-4">
          
          {/* Logo Arcade Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-2xl shadow-lg hover:scale-105 active:animate-ping transition cursor-pointer">
              <Gamepad2 className="w-5 h-5 text-white stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-indigo-900 tracking-tight flex items-center gap-1.5 uppercase">
                ARCADE<span className="text-indigo-600">BLAST</span>
              </h1>
              <p className="text-[9px] font-mono tracking-widest text-slate-400 uppercase">
                20-in-1 Retro Emulator System
              </p>
            </div>
          </div>

          {/* Player stats bar & Gamer Tag changer in Vibrant style */}
          <div className="flex items-center gap-3 sm:gap-4 text-xs font-sans">
            
            {/* Accumulator points badge */}
            <div className="flex items-center bg-yellow-100 px-3 py-2 sm:px-4 rounded-full border-2 border-yellow-400 text-yellow-800 font-bold shadow-sm">
              <span className="text-yellow-600 font-bold mr-1.5">🪙</span>
              <span>TAG SCOR: <strong className="font-black text-yellow-950">{totalAccumScore}</strong></span>
            </div>

            {/* Editing input tags inside custom vibrant badge */}
            <div className="relative">
              {showTagEdit ? (
                <div className="flex gap-1 bg-indigo-50 p-1 border-2 border-indigo-400 rounded-xl max-w-[150px] shadow-sm">
                  <input
                    id="tag-editor-input"
                    type="text"
                    defaultValue={userTag}
                    maxLength={10}
                    className="bg-transparent text-slate-900 px-2 py-0.5 text-xs text-center border-0 focus:outline-none w-16 uppercase font-bold"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleSaveTag((e.target as HTMLInputElement).value);
                      }
                    }}
                    autoFocus
                  />
                  <button
                    id="save-tag-btn"
                    onClick={(e) => {
                      const input = (e.currentTarget.previousSibling as HTMLInputElement);
                      handleSaveTag(input.value);
                    }}
                    className="px-2 py-0.5 bg-emerald-600 text-white font-bold rounded-lg text-[10px] hover:bg-emerald-500"
                  >
                    OK
                  </button>
                </div>
              ) : (
                <button
                  id="edit-tag-btn"
                  onClick={() => { playRetroBeep(400, "sine", 0.05); setShowTagEdit(true); }}
                  className="flex items-center bg-indigo-100 px-3 py-2 sm:px-4 rounded-full border-2 border-indigo-400 text-indigo-700 font-bold cursor-pointer shadow-sm hover:scale-102 transition"
                >
                  <span className="text-indigo-600 mr-1.5">⚡</span>
                  PILOT: <strong className="text-indigo-900 underline decoration-indigo-400">{userTag}</strong>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 relative z-10">
        {selectedGameId ? (
          /* ACTIVE PLAY STAGE MODE */
          <div className="flex flex-col items-center">
            
            {/* Header Return Controls bar */}
            <div className="flex justify-between items-center w-full max-w-xl pb-3 border-b-2 border-indigo-100 mb-6 font-sans text-xs">
              <button
                id="back-to-lobby-btn"
                onClick={() => { playRetroBeep(250, "sine", 0.1); setSelectedGameId(null); setAiCustomPrefill(""); }}
                className="px-4 py-2 bg-white text-indigo-600 hover:bg-indigo-50 border-2 border-indigo-200 rounded-xl font-bold flex items-center gap-2 cursor-pointer transition shadow-sm"
              >
                ◀ RETRACT CARTRIDGE
              </button>
              <div className="text-indigo-900 flex items-center gap-2 font-bold bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
                ACTIVE EMULATION STATE
              </div>
            </div>

            {/* Screen layout casing frame matching vibrant styling */}
            <div className="w-full relative py-8 px-4 sm:px-8 bg-gradient-to-b from-indigo-500 to-purple-600 rounded-3xl border-8 border-indigo-900 shadow-2xl max-w-2xl overflow-hidden mb-8">
              
              {/* Retro console top bezel panel accents */}
              <div className="absolute top-3 left-6 text-[10px] font-mono text-indigo-200 font-bold">ARC_CHIP_SLOT_01</div>
              <div className="absolute top-3 right-6 text-[10px] font-mono text-indigo-200 font-bold">G5_SENS_ACTIVE</div>

              {/* CRT Monitor screen box container with amazing scanlines */}
              <div className="relative rounded-2xl bg-black border-4 border-indigo-950 p-4 shadow-inner text-white">
                {/* Visual scanline glare mask overlay */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03),transparent)] pointer-events-none" />

                {selectedGameId === "snake" && (
                  <SnakeGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "breaker" && (
                  <BrickBreakerGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "pong" && (
                  <PongGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "memory" && (
                  <MemoryMatchGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "whack" && (
                  <WhackAMoleGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "simon" && (
                  <SimonGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "wordle" && (
                  <WordleGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "clicker" && (
                  <ClickerGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "maker" && (
                  <AIGameEngine onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "tic_tac_toe" && (
                  <TicTacToeGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "pixel_painter" && (
                  <PixelPainterGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "invaders" && (
                  <InvadersGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "flappy" && (
                  <FlappyPixelGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "quick_math" && (
                  <QuickMathGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "tower_stack" && (
                  <TowerStackGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "chiptune_synth" && (
                  <ChiptuneSynth onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "dino_dash" && (
                  <DinoJumpGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "neon_2048" && (
                  <Neon2048Game onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "maze_escape" && (
                  <MazeEscapeGame onGameOver={handleScoreReporting} />
                )}
                {selectedGameId === "blackjack_21" && (
                  <BlackjackGame onGameOver={handleScoreReporting} />
                )}
              </div>
            </div>

          </div>
        ) : (
          /* CART SELECTION HUB GRID */
          <div className="space-y-8">
            
            {/* Vibrant Hero Section with custom borders and background */}
            <section className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-500 rounded-3xl p-8 flex flex-col md:flex-row justify-between items-center gap-6 relative shadow-2xl border-b-8 border-indigo-800 text-white overflow-hidden">
              <div className="space-y-3 max-w-xl text-center md:text-left z-10">
                <span className="bg-yellow-400 text-black font-black px-3 py-1 rounded-md text-xs uppercase tracking-wider inline-block">
                  <Sparkles className="w-3.5 h-3.5 inline mr-1 animate-spin text-indigo-600" />
                  INFINITE ROM COMPILER ACTIVE
                </span>
                <h2 className="text-3xl sm:text-4xl font-black text-white leading-tight uppercase">
                  NEON STRIKE G5 CABINET
                </h2>
                <p className="text-[#e0e7ff] text-xs sm:text-sm leading-relaxed font-medium">
                  Alongside our 20 core classic built-in visual game titles, compile literally *any* custom visual game cartridge below instantly! Generate full branching RPG storylines, actions, loot, and custom pixel-art scenarios with Gemini!
                </p>
              </div>

              {/* Central launcher key action */}
              <div className="w-full md:w-auto flex flex-col items-center gap-2 select-none z-10 flex-shrink-0">
                <button
                  id="launcher-hero-maker"
                  onClick={() => { playRetroBeep(520, "triangle", 0.08); setSelectedGameId("maker"); }}
                  className="bg-white hover:bg-orange-50 text-indigo-900 font-extrabold px-8 py-3.5 rounded-2xl shadow-lg hover:scale-105 active:scale-98 cursor-pointer font-mono tracking-wide transition border-b-4 border-indigo-200"
                >
                  🚀 AI ACTION MAKER LAB
                </button>
                <span className="text-[10px] font-mono font-bold text-indigo-200 uppercase">SANDBOX CARTRIDGE WRITER</span>
              </div>

              {/* Decorative design cards */}
              <div className="hidden lg:flex gap-2 absolute right-8 bottom-[-20px] opacity-20 pointer-events-none select-none">
                 <div className="w-32 h-32 bg-white rounded-2xl rotate-12 border-2 border-white/30"></div>
                 <div className="w-32 h-32 bg-white rounded-2xl -rotate-6 border-2 border-white/30"></div>
              </div>
            </section>

            {/* Dashboard Search & filters in Vibrant palette white/indigo */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 bg-white border-2 border-indigo-50 rounded-2xl shadow-sm">
              
              {/* Category tabs */}
              <div className="flex flex-wrap gap-2 p-1 bg-slate-100 border-2 border-indigo-50 rounded-xl w-full md:w-auto">
                <button
                  id="tab-genre-all"
                  onClick={() => { playRetroBeep(330, "sine", 0.05); setGenreTab("All"); }}
                  className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase rounded-lg transition ${
                    genreTab === "All" ? "bg-indigo-600 text-white shadow-md font-black" : "text-indigo-950/60 hover:text-indigo-600 hover:bg-slate-50"
                  }`}
                >
                  All 20 Games
                </button>
                <button
                  id="tab-genre-easy"
                  onClick={() => { playRetroBeep(330, "sine", 0.05); setGenreTab("Easy"); }}
                  className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase rounded-lg transition ${
                    genreTab === "Easy" ? "bg-emerald-600 text-white shadow-md font-black" : "text-slate-500 hover:text-emerald-600"
                  }`}
                >
                  🟢 Easy
                </button>
                <button
                  id="tab-genre-medium"
                  onClick={() => { playRetroBeep(330, "sine", 0.05); setGenreTab("Medium"); }}
                  className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase rounded-lg transition ${
                    genreTab === "Medium" ? "bg-yellow-600 text-white shadow-md font-black" : "text-slate-500 hover:text-yellow-600"
                  }`}
                >
                  🟡 Medium
                </button>
                <button
                  id="tab-genre-hard"
                  onClick={() => { playRetroBeep(330, "sine", 0.05); setGenreTab("Hard"); }}
                  className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase rounded-lg transition ${
                    genreTab === "Hard" ? "bg-rose-600 text-white shadow-md font-black" : "text-slate-500 hover:text-rose-600"
                  }`}
                >
                  🔴 Hard
                </button>
                <button
                  id="tab-genre-infinite"
                  onClick={() => { playRetroBeep(330, "sine", 0.05); setGenreTab("Infinite"); }}
                  className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase rounded-lg transition ${
                    genreTab === "Infinite" ? "bg-violet-600 text-white shadow-md font-black" : "text-slate-500 hover:text-violet-600"
                  }`}
                >
                  ⚡ Infinite
                </button>
              </div>

              {/* Search text input */}
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-indigo-500 absolute left-3.5 top-3.5" />
                <input
                  id="search-cartridges"
                  type="text"
                  placeholder="Filter 20 cartridges..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-indigo-50 focus:border-indigo-400 text-slate-800 text-xs font-mono py-2.5 pl-10 pr-3.5 rounded-xl placeholder-slate-400 focus:outline-none shadow-inner transition"
                />
              </div>

            </div>

            {/* Achievements scorecard in beautiful light palette box */}
            <div className="bg-white p-6 rounded-3xl border-2 border-indigo-50 shadow-sm">
              <p className="text-xs text-indigo-950 tracking-wider font-extrabold mb-4 flex items-center gap-1.5 uppercase">
                <Trophy className="w-4 h-4 text-yellow-500" />
                PILOT ACHIEVEMENT SCORECARD
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {achievements.map((ach) => (
                  <div
                    key={ach.id}
                    className={`p-3 rounded-2xl border-2 flex items-center gap-3 transition-all duration-300 ${
                      ach.unlocked
                        ? "bg-indigo-50/40 border-indigo-100 text-slate-800 shadow-sm hover:bg-indigo-50/70"
                        : "bg-slate-50/50 border-dashed border-slate-200 text-slate-400"
                    }`}
                  >
                    <span className={`text-2xl ${ach.unlocked ? "" : "grayscale opacity-40"}`}>{ach.icon}</span>
                    <div className="min-w-0">
                      <p className={`text-[10px] font-black truncate leading-snug ${ach.unlocked ? "text-indigo-950" : "text-slate-400"}`}>
                        {ach.title}
                      </p>
                      <p className="text-[9px] text-slate-500 leading-normal truncate">
                        {ach.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Main Cards Grid catalog styled with top games of Vibrant UI */}
            <div>
              <div className="flex justify-between items-center mb-4">
                <p className="text-xs text-indigo-950 font-black uppercase tracking-wider">
                  📂 ROM SELECTOR GRID ({filteredCartridges.length} / 20 ROMs matching)
                </p>
                <span className="text-[10px] font-mono text-indigo-400 font-bold">VIBRANT_SYS_5.0</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredCartridges.map((item, idx) => {
                  const isCore = BUILT_IN_CATALOG.some((bc) => bc.id === item.id);
                  // Find index inside all cartridges
                  const cartNumber = ALL_100_CARTRIDGES.findIndex((c) => c.title === item.title) + 1;

                  return (
                    <button
                      id={`cart-load-btn-${item.id}`}
                      key={item.id}
                      onClick={() => handleDynamicCartridgeLaunch(item)}
                      className="group max-w-full text-left p-5 bg-white border-2 border-indigo-50 rounded-3xl shadow-sm hover:shadow-md hover:border-indigo-400 transition-all duration-300 relative overflow-hidden focus:outline-none focus:ring-2 focus:ring-indigo-300 cursor-pointer flex flex-col justify-between text-slate-800 min-h-[160px]"
                    >
                      {/* Cartridge index watermark bar */}
                      <div className="absolute top-3 right-3 px-2 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-600 font-mono text-[9px] font-black rounded-lg z-10 transition-colors group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600">
                        ROM #{cartNumber}
                      </div>

                      <div className="w-full">
                        {/* Genre strip in vibrant color based on type */}
                        <p className={`text-[10px] font-mono tracking-wider font-extrabold uppercase mb-1 ${
                          isCore ? "text-pink-500" : "text-purple-500"
                        }`}>
                          {item.genre}
                        </p>

                        <h3 className="text-slate-900 text-xs sm:text-sm font-mono font-black tracking-tight mb-2 uppercase flex items-center gap-1.5 transition-colors group-hover:text-indigo-600 group-hover:underline">
                          🕹️ {item.title}
                        </h3>

                        <p className="text-slate-500 text-[11px] leading-relaxed line-clamp-2 h-9 mb-2">
                          {item.description}
                        </p>
                      </div>

                      {/* Metadata specs footer on cart */}
                      <div className="flex items-center justify-between border-t border-indigo-50 pt-2.5 text-[9px] font-mono text-slate-400 mt-auto w-full">
                        <div>
                          DIFF: <span className="text-orange-500 font-bold uppercase">{item.difficulty}</span>
                        </div>
                        <div className="truncate max-w-[130px] pr-1">
                          CTRL: <span className="text-slate-500">{item.controls}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {filteredCartridges.length === 0 && (
                <div className="text-center py-12 text-indigo-900/60 font-mono border-2 border-dashed border-indigo-100 rounded-3xl bg-white space-y-3 p-6.5">
                  <FolderHeart className="w-8 h-8 mx-auto text-indigo-300 animate-pulse" />
                  <p className="text-xs">No cartridges matched your search terms inside the 20-in-1 register.</p>
                  <button
                    id="search-clear-btn"
                    onClick={() => { setSearchQuery(""); setGenreTab("All"); }}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold font-sans text-xs cursor-pointer shadow transition-all"
                  >
                    RESET HUB SELECTOR
                  </button>
                </div>
              )}
            </div>

          </div>
        )}
      </main>

      {/* Retro bottom layout signatures styled precisely matching footer of Vibrant palette */}
      <footer className="bg-indigo-900 text-indigo-300 text-xs font-bold py-6 px-8 flex flex-col sm:flex-row items-center justify-between gap-4 mt-16 max-w-full rounded-t-3xl border-t-4 border-indigo-950">
        <div className="flex items-center gap-4 flex-wrap justify-center font-sans">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-green-400 rounded-full animate-ping" />
            14,209 Online Players
          </span>
          <span>|</span>
          <span>Server Emulator Core: Healthy</span>
        </div>
        <div className="flex gap-6 uppercase tracking-widest text-[10px] font-mono">
          <span>AI Forge v1.2</span>
          <span>•</span>
          <span>Sound module ready</span>
        </div>
      </footer>
    </div>
  );
}
