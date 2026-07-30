export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert';

export interface TargetWord {
  word: string;
  clue: string;
  row?: number;
  col?: number;
  direction?: 'across' | 'down';
  number?: number;
  found?: boolean;
}

export interface ChamomileLevel {
  id: string;
  title: string;
  difficulty: DifficultyLevel;
  centerLetter: string; // The required core center letter
  petals: string[];     // Array of outer petal letters
  targetWords: TargetWord[];
  timeLimitSeconds: number; // Time limit per task as requested
  minScoreToPass: number;
}

export interface WordValidationRequest {
  word: string;
  levelId: string;
  centerLetter: string;
  allowedLetters: string[]; // Center + Petals
}

export interface WordValidationResponse {
  word: string;
  status: 'valid_target' | 'already_found' | 'valid_bonus' | 'invalid_rule' | 'not_a_word';
  message: string;
  scoreGained: number;
  definition?: string;
  ruleViolationReason?: string;
}

export interface LevelProgress {
  levelId: string;
  completed: boolean;
  stars: number; // 1 to 3 stars
  score: number;
  timeSpentSeconds: number;
  foundWords: string[];
  bonusWords: string[];
}

export interface UserProfile {
  id: string;
  name: string;
  avatarEmoji: string;
  totalScore: number;
  completedLevels: Record<string, LevelProgress>;
  settings: {
    soundFxEnabled: boolean;
    musicEnabled: boolean;
    sfxVolume: number;   // 0.0 to 1.0
    musicVolume: number; // 0.0 to 1.0
    zenMode: boolean;    // Option for unlimited time if desired, though default has timer
  };
}

export interface LeaderboardRecord {
  id: string;
  name: string;
  avatarEmoji: string;
  totalScore: number;
  levelsCompleted: number;
  totalStars: number;
  timestamp: number;
  isCurrentUser?: boolean;
}

export interface HintRequest {
  levelId: string;
  unsolvedWords: string[];
}

export interface HintResponse {
  targetWord?: string;
  definition?: string;
  cost: number;
}
