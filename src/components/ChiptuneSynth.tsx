import React, { useState } from "react";
import { playRetroBeep, playCoinSound } from "../utils/audio";

interface ChiptuneProps {
  onGameOver: (score: number) => void;
}

const KEYS = [
  { note: "C4", freq: 261.63, color: "bg-white text-slate-800" },
  { note: "D4", freq: 293.66, color: "bg-white text-slate-800" },
  { note: "E4", freq: 329.63, color: "bg-white text-slate-800" },
  { note: "F4", freq: 349.23, color: "bg-white text-slate-800" },
  { note: "G4", freq: 392.00, color: "bg-white text-slate-800" },
  { note: "A4", freq: 440.00, color: "bg-white text-slate-800" },
  { note: "B4", freq: 493.88, color: "bg-white text-slate-800" },
  { note: "C5", freq: 523.25, color: "bg-white text-slate-800" }
];

export default function ChiptuneSynth({ onGameOver }: ChiptuneProps) {
  const [wave, setWave] = useState<OscillatorType>("square");
  const [recordedList, setRecordedList] = useState<number[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [playbackActive, setPlaybackActive] = useState(false);
  const [goldEarned, setGoldEarned] = useState(0);

  const handleKeyPress = (freq: number) => {
    // Play synthesizer bleep
    playRetroBeep(freq, wave, 0.25);
    
    if (isRecording) {
      if (recordedList.length < 8) {
        const nextList = [...recordedList, freq];
        setRecordedList(nextList);
        
        // When exactly 8 notes recorded, award score coins
        if (nextList.length === 8) {
          setIsRecording(false);
          const scoreGained = 120;
          setGoldEarned((prev) => prev + scoreGained);
          playCoinSound();
          onGameOver(scoreGained);
        }
      }
    }
  };

  const handlePlayback = () => {
    if (recordedList.length === 0 || playbackActive) return;
    setPlaybackActive(true);
    
    let counter = 0;
    const interval = setInterval(() => {
      if (counter < recordedList.length) {
        playRetroBeep(recordedList[counter], wave, 0.2);
        counter++;
      } else {
        clearInterval(interval);
        setPlaybackActive(false);
      }
    }, 350);
  };

  const startNewRecording = () => {
    setRecordedList([]);
    setIsRecording(true);
    playRetroBeep(440, "sine", 0.05);
  };

  const handleClear = () => {
    setRecordedList([]);
    setIsRecording(false);
    playRetroBeep(180, "sawtooth", 0.1);
  };

  return (
    <div className="flex flex-col items-center bg-slate-900 text-white p-5 rounded-2xl w-full max-w-sm mx-auto font-mono text-center">
      <h3 className="text-xs font-black text-indigo-400 tracking-wider mb-1 uppercase">🎹 CHIPTUNE PIANO SYNTH</h3>
      <p className="text-[9px] text-slate-400 mb-4 uppercase">
        8-Bit Audio Synth module
      </p>

      {/* Wave Selectors */}
      <div className="flex justify-center gap-1.5 w-full mb-5">
        {(["square", "sawtooth", "triangle", "sine"] as OscillatorType[]).map((type) => (
          <button
            key={type}
            onClick={() => { setWave(type); playRetroBeep(450, "sine", 0.05); }}
            className={`flex-1 py-1 px-1 text-[8px] font-black uppercase rounded border transition ${
              wave === type ? "bg-indigo-600 text-white border-indigo-400" : "bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200"
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {/* Recorded note dots visualizer */}
      <div className="w-full bg-slate-950 p-2.5 rounded-xl border border-slate-800 mb-5 flex justify-center items-center gap-1.5 h-10 select-none">
        {recordedList.length === 0 ? (
          <span className="text-[10px] text-slate-500 font-bold uppercase">
            {isRecording ? "RECORDING NOTES..." : "EMPTY CART"}
          </span>
        ) : (
          recordedList.map((note, idx) => (
            <span
              key={idx}
              className={`w-3.5 h-3.5 rounded-full border border-indigo-400 block animate-bounce`}
              style={{
                backgroundColor: `#${Math.floor((note * 12345) % 16777215).toString(16)}`,
                animationDelay: `${idx * 0.1}s`
              }}
            />
          ))
        )}
      </div>

      {/* Simulated Key deck */}
      <div className="flex justify-center w-full h-24 mb-5 border-4 border-indigo-950 bg-indigo-950 rounded-xl overflow-hidden select-none">
        {KEYS.map((keyObj, idx) => (
          <button
            key={idx}
            id={`synth-key-${keyObj.note}`}
            onClick={() => handleKeyPress(keyObj.freq)}
            className={`flex-1 flex flex-col justify-end pb-3 text-center transition border-r last:border-0 border-slate-300 font-bold text-[10px] cursor-pointer hover:bg-slate-100 active:bg-indigo-200 active:pt-1 active:pb-2.5`}
            style={{ backgroundColor: "#ffffff" }}
          >
            <span className="text-indigo-950 font-black">{keyObj.note}</span>
          </button>
        ))}
      </div>

      {/* Rec options */}
      <div className="flex justify-between w-full gap-2">
        <button
          onClick={startNewRecording}
          disabled={isRecording}
          className={`flex-1 py-2 font-bold text-[9px] rounded-lg transition ${
            isRecording ? "bg-red-700 text-red-100" : "bg-indigo-600 hover:bg-indigo-500 text-white"
          }`}
        >
          {isRecording ? "REC ACTIVE..." : "🔴 RECORD 8"}
        </button>
        <button
          onClick={handlePlayback}
          disabled={recordedList.length === 0 || playbackActive}
          className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600 font-bold text-[9px] rounded-lg transition"
        >
          {playbackActive ? "PLAYING..." : "▶ PLAYBACK"}
        </button>
        <button
          onClick={handleClear}
          className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 font-bold text-[9px] rounded-lg transition text-slate-300"
        >
          CLEAR
        </button>
      </div>

      {goldEarned > 0 && (
        <p className="text-[10px] text-yellow-400 font-bold mt-4">RECORD GOLD REWARDED: +{goldEarned} COINS!</p>
      )}
    </div>
  );
}
