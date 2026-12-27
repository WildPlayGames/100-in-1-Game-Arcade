import React, { useState, useEffect, useRef } from "react";
import { playRetroBeep, playCoinSound, playExplosionSound, playUpgradeSound } from "../utils/audio";

interface ClickerProps {
  onGameOver: (score: number) => void;
}

interface UpgradeItem {
  id: string;
  name: string;
  cost: number;
  multiplier: number;
  type: "click" | "dps";
  count: number;
  icon: string;
}

const INITIAL_UPGRADES: UpgradeItem[] = [
  { id: "sword", name: "Bronze Dagger", cost: 15, multiplier: 1, type: "click", count: 0, icon: "🗡️" },
  { id: "broadsword", name: "Iron Broadsword", cost: 100, multiplier: 8, type: "click", count: 0, icon: "⚔️" },
  { id: "scroll", name: "Alchemy Scroll", cost: 50, multiplier: 2, type: "dps", count: 0, icon: "📜" },
  { id: "helper", name: "Goblin Squire", cost: 250, multiplier: 15, type: "dps", count: 0, icon: "🧙‍♂️" },
  { id: "laser", name: "Hyper Blaster", cost: 1200, multiplier: 90, type: "dps", count: 0, icon: "📡" }
];

const MONSTERS = [
  { name: "Sewer Slime", hp: 10, maxHp: 10, icon: "🦠", bg: "from-emerald-950" },
  { name: "Rabid Bat", hp: 25, maxHp: 25, icon: "🦇", bg: "from-purple-950" },
  { name: "Crypt Skeleton", hp: 50, maxHp: 50, icon: "💀", bg: "from-slate-900" },
  { name: "Cursed Wizard", hp: 120, maxHp: 120, icon: "🧙‍♂️", bg: "from-blue-950" },
  { name: "Crimson Dragon", hp: 400, maxHp: 400, icon: "🐉", bg: "from-rose-950" }
];

export default function ClickerGame({ onGameOver }: ClickerProps) {
  const [gold, setGold] = useState(0);
  const [level, setLevel] = useState(1);
  const [monsterIndex, setMonsterIndex] = useState(0);
  const [monsterHp, setMonsterHp] = useState(10);
  const [maxMonsterHp, setMaxMonsterHp] = useState(10);
  const [upgrades, setUpgrades] = useState<UpgradeItem[]>(INITIAL_UPGRADES);

  // Active dps calculation ref
  const dpsTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Derive total Stats
  const clickPower = 1 + upgrades
    .filter((u) => u.type === "click")
    .reduce((sum, u) => sum + u.multiplier * u.count, 0);

  const dps = upgrades
    .filter((u) => u.type === "dps")
    .reduce((sum, u) => sum + u.multiplier * u.count, 0);

  // Run auto DPS ticks
  useEffect(() => {
    if (dps <= 0) return;

    dpsTimerRef.current = setInterval(() => {
      setMonsterHp((hp) => {
        const nextHp = hp - dps;
        if (nextHp <= 0) {
          handleMonsterDefeated();
          return 0;
        }
        return nextHp;
      });
    }, 1000);

    return () => {
      if (dpsTimerRef.current) clearInterval(dpsTimerRef.current);
    };
  }, [dps, monsterIndex]);

  const handleMonsterDefeated = () => {
    playCoinSound();
    
    // Gold formula based on level and monster
    const activeMonster = MONSTERS[monsterIndex];
    const goldLoot = Math.floor(level * 3 + Math.random() * 4 + activeMonster.maxHp / 5);
    setGold((g) => g + goldLoot);
    setLevel((l) => {
      const nextLevel = l + 1;
      // Report score based on furthest level achieved
      onGameOver(nextLevel * 300 + gold);
      return nextLevel;
    });

    // Cycle to next monster or scale hp
    const nextMonsterIdx = (monsterIndex + 1) % MONSTERS.length;
    setMonsterIndex(nextMonsterIdx);

    const baseMonster = MONSTERS[nextMonsterIdx];
    const newMaxHp = Math.floor(baseMonster.maxHp * Math.pow(1.32, level / 3));
    setMonsterHp(newMaxHp);
    setMaxMonsterHp(newMaxHp);
  };

  const handleMonsterClick = () => {
    playRetroBeep(280, "sawtooth", 0.05);
    const nextHp = monsterHp - clickPower;
    if (nextHp <= 0) {
      handleMonsterDefeated();
    } else {
      setMonsterHp(nextHp);
    }
  };

  const buyUpgrade = (upgradeId: string) => {
    const item = upgrades.find((u) => u.id === upgradeId);
    if (!item || gold < item.cost) {
      playExplosionSound();
      return;
    }

    playUpgradeSound();
    setGold((g) => g - item.cost);
    setUpgrades((prev) =>
      prev.map((u) => {
        if (u.id === upgradeId) {
          return {
            ...u,
            count: u.count + 1,
            cost: Math.floor(u.cost * 1.28) // Cost increments exponentially
          };
        }
        return u;
      })
    );
  };

  const activeMonster = MONSTERS[monsterIndex];

  return (
    <div className="flex flex-col md:flex-row gap-4 bg-slate-900/60 p-4 rounded-xl border border-rose-500/30 shadow-2xl max-w-xl mx-auto w-full">
      {/* Click Stage Section */}
      <div className="flex-1 flex flex-col items-center justify-between p-3 bg-slate-950 rounded-lg border border-slate-800">
        <div className="text-center font-mono w-full">
          <p className="text-rose-500 text-xs font-bold">LEVEL {level} DUNGEON</p>
          <p className="text-slate-400 text-[10px] uppercase tracking-wider">{activeMonster.name}</p>
        </div>

        {/* Big click monster target */}
        <button
          id="monster-target-btn"
          onClick={handleMonsterClick}
          className={`group relative my-4 w-32 h-32 flex items-center justify-center rounded-full bg-gradient-to-b ${activeMonster.bg} to-slate-950 border-4 border-rose-500/50 shadow-xl cursor-crosshair transform active:scale-95 transition-all hover:border-rose-400`}
        >
          <span className="text-6xl select-none group-hover:scale-110 transition-transform">{activeMonster.icon}</span>
          <div className="absolute -top-1 right-2 bg-rose-500 text-black text-[10px] font-extrabold px-1.5 rounded-full shadow font-mono">
            HIT
          </div>
        </button>

        {/* Life Bar */}
        <div className="w-full font-mono">
          <div className="flex justify-between text-[10px] text-slate-400 mb-1">
            <span>HP: {monsterHp}/{maxMonsterHp}</span>
            <span>DPS: {dps}</span>
          </div>
          <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
            <div
              className="h-full bg-red-600 transition-all duration-75"
              style={{ width: `${Math.max(0, (monsterHp / maxMonsterHp) * 100)}%` }}
            />
          </div>
        </div>

        <div className="flex justify-between w-full mt-3 border-t border-slate-800 pt-2 font-mono text-xs">
          <div className="text-yellow-400">🪙 {gold} GOLD</div>
          <div className="text-teal-400">💪 +{clickPower} CLICK</div>
        </div>
      </div>

      {/* Upgrades Menu Section */}
      <div className="w-full md:w-56 flex flex-col justify-between bg-slate-950 p-3 rounded-lg border border-slate-800">
        <p className="text-slate-200 font-mono text-center text-xs pb-2 border-b border-slate-800 font-bold">
          ⚙️ RECRUITS & ARMORY
        </p>

        <div className="flex flex-col gap-2 mt-2 max-h-56 overflow-y-auto pr-1">
          {upgrades.map((item) => {
            const canAfford = gold >= item.cost;
            return (
              <button
                id={`upgrade-armory-${item.id}`}
                key={item.id}
                onClick={() => buyUpgrade(item.id)}
                disabled={!canAfford}
                className={`flex items-center gap-2.5 p-2 rounded text-left border cursor-pointer transition-all ${
                  canAfford
                    ? "bg-slate-900 border-yellow-500/30 hover:bg-slate-850 active:scale-97"
                    : "bg-slate-950 border-slate-800 opacity-60 cursor-not-allowed"
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center">
                    <span className="text-white text-[11px] font-bold truncate">{item.name}</span>
                    <span className="text-[10px] font-mono text-slate-400">x{item.count}</span>
                  </div>
                  <div className="flex justify-between items-center text-[9px] font-mono mt-0.5">
                    <span className="text-yellow-400">🪙 {item.cost}</span>
                    <span className="text-rose-400">
                      {item.type === "click" ? `+${item.multiplier} Click` : `+${item.multiplier} DPS`}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
