export interface HighScore {
  gameId: string;
  score: number;
  date: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  icon: string;
}

export interface AIGameState {
  id: string;
  title: string;
  description: string;
  artDetail?: string;
  options: {
    text: string;
    nextStepId: string;
    effects?: string[];
  }[];
}

export interface AIGame {
  title: string;
  genre: string;
  description: string;
  themeColor: string;
  steps: AIGameState[];
}

export interface GameCatalogItem {
  id: string;
  title: string;
  genre: string;
  description: string;
  difficulty: "Easy" | "Medium" | "Hard" | "Infinite";
  controls: string;
  color: string;
  bgGlow: string;
}
