import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

// Body parser
app.use(express.json());

// Initialize Gemini SDK with telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Fallback offline game generator if Gemini API completely fails or is unavailable
function generateFallbackGame(topic: string) {
  console.log(`Generating a high-quality offline cartridge fallback for topic: "${topic}"...`);
  let themeColor = "#6366f1"; // Indigo/cool blue
  let genre = "RPG Text-Adventure";
  const lowerTopic = topic.toLowerCase();
  
  if (lowerTopic.includes("zombie") || lowerTopic.includes("horror") || lowerTopic.includes("infection") || lowerTopic.includes("vampire") || lowerTopic.includes("monster") || lowerTopic.includes("ghost") || lowerTopic.includes("undead")) {
    themeColor = "#dc2626"; // Crimson
    genre = "Survival Horror RPG";
  } else if (lowerTopic.includes("space") || lowerTopic.includes("cyber") || lowerTopic.includes("mainframe") || lowerTopic.includes("sci-fi") || lowerTopic.includes("laser") || lowerTopic.includes("robot") || lowerTopic.includes("galaxy")) {
    themeColor = "#ec4899"; // Cyber Neon Pink
    genre = "Cyberpunk Neo-Adventure";
  } else if (lowerTopic.includes("wizard") || lowerTopic.includes("temple") || lowerTopic.includes("alchemy") || lowerTopic.includes("medieval") || lowerTopic.includes("magic") || lowerTopic.includes("spell") || lowerTopic.includes("castle")) {
    themeColor = "#8b5cf6"; // Wizard Purple
    genre = "Retro Sorcery RPG";
  } else if (lowerTopic.includes("sub") || lowerTopic.includes("sea") || lowerTopic.includes("ocean") || lowerTopic.includes("water") || lowerTopic.includes("fish") || lowerTopic.includes("deep") || lowerTopic.includes("kraken")) {
    themeColor = "#06b6d4"; // Cyan Wave
    genre = "Deep Blue Aqua-Sim";
  } else if (lowerTopic.includes("ninja") || lowerTopic.includes("samurai") || lowerTopic.includes("anime") || lowerTopic.includes("fight") || lowerTopic.includes("karate") || lowerTopic.includes("sword")) {
    themeColor = "#f59e0b"; // Golden Samurai
    genre = "Martial Arts Action";
  } else if (lowerTopic.includes("detective") || lowerTopic.includes("noir") || lowerTopic.includes("crime") || lowerTopic.includes("murder") || lowerTopic.includes("mystery") || lowerTopic.includes("clue")) {
    themeColor = "#4b5563"; // Dark Charcoal Noir
    genre = "Noir Investigator";
  }

  return {
    title: `${topic.length > 32 ? topic.substring(0, 32) + "..." : topic} [Offline Retro Mode]`,
    genre: genre,
    description: `A custom-themed offline cartridge procedurally generated for: "${topic}". Simulated in local resilience mode.`,
    themeColor: themeColor,
    steps: [
      {
        id: "start",
        title: "State 0: The Grid Entrance",
        description: `Your custom scenario starts right now: you have entered the world of "${topic}". Standard AI endpoints are heavily throttled, but our robust procedural engine has compiled this emergency storyline. The area is dense with mystery and hazards. What is your initial move?`,
        artDetail: "🧬 MATRIX ACTIVE 🧬",
        options: [
          {
            text: "Take the risky path of high-tech exploration",
            nextStepId: "risk_path",
            effects: ["score:+25", "health:-15", "item:Uncommon Catalyst"]
          },
          {
            text: "Analyze the layout and scan for tools",
            nextStepId: "intel_nexus",
            effects: ["score:+10", "item:Analyzer Device", "health:+5"]
          }
        ]
      },
      {
        id: "risk_path",
        title: "State 1: The Core Abyss",
        description: `You venture deeper into the hazards of "${topic}". Alarms start ringing, warning lights flash overhead, and a massive mechanical wall blocks your backtrack route. You must act fast or be crushed!`,
        artDetail: "⚠️ WARNING PROTOCOL ⚠️",
        options: [
          {
            text: "Hotwire the control bypass",
            nextStepId: "victory_end",
            effects: ["score:+120", "item:Elite Access Key"]
          },
          {
            text: "Panic and make a dash for the heavy seal door",
            nextStepId: "defeat_end",
            effects: ["health:-85", "score:-40"]
          }
        ]
      },
      {
        id: "intel_nexus",
        title: "State 2: Engineering Deck",
        description: "Using your Analyzer Device, you locate an unshielded power conduit emitting glowing energy waves. A heavy vault door seals the emergency escape pod, but you spot a rusted kinetic repair hammer on a nearby diagnostic bench.",
        artDetail: "🛠️ UTILITY HUB 🛠️",
        options: [
          {
            text: "Overload the conduit to force open the exit door",
            nextStepId: "victory_end",
            effects: ["score:+100", "health:-5", "item:Quantum Charge"]
          },
          {
            text: "Attempt to smash the heavy vault hinges with pure force",
            nextStepId: "defeat_end",
            effects: ["health:-100"]
          }
        ]
      },
      {
        id: "victory_end",
        title: "Scenario Victory!",
        description: `Victory achieved! You successfully navigated through all obstacles and emerged triumphant in your quest for: "${topic}". Your score is updated, and your legendary record is written to the arcade archive! Try playing again!`,
        artDetail: "🌟 EXCELLENT 🌟",
        options: []
      },
      {
        id: "defeat_end",
        title: "Scenario Defeat",
        description: `Mission failed. Your vitals flatlined and your virtual avatar dissolved. Re-align your tactical sensors, review your strategies, and compile a brand new code cartridge to conquer this scenario!`,
        artDetail: "☠️ OUT OF LIVES ☠️",
        options: []
      }
    ]
  };
}

// AI custom game generator API with multi-model robust retries and fallback
app.post("/api/generate_game", async (req, res) => {
  const { topic } = req.body;
  if (!topic || typeof topic !== "string") {
    res.status(400).json({ error: "Missing game prompt/topic parameter." });
    return;
  }

  // Model hierarchy to try if primary fails
  const candidateModels = [
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-flash-latest"
  ];

  let lastError: any = null;
  let successGameData: any = null;

  const systemInstruction = `You are an expert retro game systems emulator. Your job is to compile a user-specified text-adventure, interactive retro story, or simulation micro-game into an exact, complete JSON data-structure.
You MUST output a rich, engaging, multi-option text action game. It must contain:
1. A descriptive title and genre fitting the prompt.
2. A list of 4 to 8 unique narrative steps/states including:
   - A starting step with id "start" (this is the entrance step).
   - At least 1 victory scenario step (e.g. state id contains "victory" or "win") that has a rewarding text without generic loop options.
   - At least 1 defeat scenario step (e.g. state id contains "defeat" or "game_over" or "die") that explains the failure.
   - Branching intermediate steps (e.g. "room_1", "explore", "encounter_monster", "solve_puzzle").
3. Each step has distinct interactive choices/options transitioning to another step ID.
4. Each step can include optional visual layout symbols and retro status modifications inside 'effects' (such as 'score:+10', 'health:-20', 'item:Laser Gun', 'energy:-10', 'gold:+100').

The theme of the game should strictly match: ${topic}.`;

  const prompt = `Create a solid retro game with branching choices, a cool storyline, win and loss conditions, and stats effects about this idea: "${topic}". Make it hilarious or heroic. Ensure there's a clear 'start' step.`;

  // Try sequentially through candidate models
  for (const model of candidateModels) {
    let attempts = 2; // We try up to 2 times per model with a small delay
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        console.log(`[AI Compiler] Requesting game compilation from "${model}" [Attempt ${attempt}/${attempts}]...`);
        const apiResponse = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                genre: { type: Type.STRING },
                description: { type: Type.STRING },
                themeColor: { type: Type.STRING, description: "Hex code for styling theme, e.g. '#2563eb' or '#16a34a' or '#dc2626'" },
                steps: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING, description: "Unique identifier for this game state, must include 'start', plus others like 'defeat', 'victory_end', 'room_a'" },
                      title: { type: Type.STRING, description: "Title of the current location/situation" },
                      description: { type: Type.STRING, description: "What is happening, the prompt, danger, puzzle, or choice description" },
                      artDetail: { type: Type.STRING, description: "Small structural layout or icon layout suggestions or simple retro icon to draw like '[🔑 Key]', '[🌲 Tree]'" },
                      options: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            text: { type: Type.STRING, description: "Text description of the action choice" },
                            nextStepId: { type: Type.STRING, description: "The ID of the state to transition to" },
                            effects: {
                              type: Type.ARRAY,
                              items: { type: Type.STRING },
                              description: "Modifications to include in player logs/HUD, e.g. 'health:-20' or 'score:+50' or 'item:Mystic Key'"
                            }
                          },
                          required: ["text", "nextStepId"]
                        }
                      }
                    },
                    required: ["id", "title", "description", "options"]
                  }
                }
              },
              required: ["title", "genre", "description", "themeColor", "steps"]
            }
          }
        });

        const textOutput = apiResponse.text || "{}";
        const parsedData = JSON.parse(textOutput);
        
        if (parsedData && parsedData.steps && parsedData.steps.length > 0) {
          successGameData = parsedData;
          console.log(`[AI Compiler] Successfully created custom game with model "${model}"!`);
          break;
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`[AI Compiler] Model "${model}" failed (attempt ${attempt}):`, err.message || err);
        
        // If it's a 4xx bad request or validation error, don't keep retrying this model
        if (err.status && err.status >= 400 && err.status < 500) {
          break;
        }

        // Wait with a small jitter backoff
        if (attempt < attempts) {
          await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
        }
      }
    }

    if (successGameData) {
      break;
    }
  }

  // If a game was successfully generated via AI, return it
  if (successGameData) {
    res.json(successGameData);
    return;
  }

  // If all AI models failed, we perform a brilliant and functional offline procedural fallback
  console.error("All Gemini API candidate models were exhausted or returned errors. Activating procedural cartridge compiler fallback...", lastError);
  try {
    const backupGame = generateFallbackGame(topic);
    res.json(backupGame);
  } catch (fallbackErr: any) {
    res.status(500).json({ error: "Failed to generate fallback game code: " + (fallbackErr.message || "Unknown error") });
  }
});

// Configure Vite or serve static assets depending on environment
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Vite development middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving production static files from dist...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
}

setupServer();
