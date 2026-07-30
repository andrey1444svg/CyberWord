import { ChamomileLevel, TargetWord } from '../types';
import { PREMADE_LEVELS } from '../data/premadeLevels';
import { WORD_BANK, isValidWordForGame } from '../data/wordBank';
import { buildCrosswordGrid } from './crosswordLayout';

// Helper to count character frequencies in a string
function getCharCounts(str: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const char of str.toUpperCase()) {
    counts[char] = (counts[char] || 0) + 1;
  }
  return counts;
}

// Helper to check if a word can be formed from allowed letters
function canFormWordFromLetters(word: string, allowedLetters: string[]): boolean {
  if (!isValidWordForGame(word)) return false;
  const allowedCounts = getCharCounts(allowedLetters.join(''));
  const wordCounts = getCharCounts(word);

  for (const [char, count] of Object.entries(wordCounts)) {
    if ((allowedCounts[char] || 0) < count) {
      return false;
    }
  }
  return true;
}

// Seed templates for dynamic procedural generator (centerLetter + petals)
const SEED_TEMPLATES = [
  { centerLetter: 'О', petals: ['К', 'Р', 'Н', 'А', 'С', 'Т', 'В', 'А'] },
  { centerLetter: 'О', petals: ['П', 'Л', 'А', 'Т', 'Н', 'У', 'М'] },
  { centerLetter: 'О', petals: ['Д', 'Р', 'Г', 'А', 'В', 'Т', 'И'] },
  { centerLetter: 'А', petals: ['К', 'Р', 'Т', 'И', 'Н', 'А', 'О'] },
  { centerLetter: 'Е', petals: ['В', 'С', 'Т', 'Н', 'И', 'К', 'А'] },
  { centerLetter: 'Е', petals: ['П', 'А', 'К', 'Т', 'Р', 'О', 'С'] },
  { centerLetter: 'У', petals: ['С', 'Л', 'Т', 'А', 'Н', 'О', 'К'] },
  { centerLetter: 'О', petals: ['Ф', 'Р', 'М', 'А', 'Т', 'С', 'К'] },
  { centerLetter: 'И', petals: ['М', 'А', 'Г', 'Н', 'Т', 'О', 'Р'] },
  { centerLetter: 'А', petals: ['С', 'М', 'О', 'В', 'Р', 'Т', 'К'] },
  { centerLetter: 'Я', petals: ['С', 'В', 'Е', 'Т', 'Л', 'К', 'А'] },
  { centerLetter: 'И', petals: ['П', 'Р', 'Б', 'О', 'К', 'Т', 'А'] },
  { centerLetter: 'О', petals: ['Б', 'Л', 'А', 'К', 'О', 'Т', 'Р'] },
  { centerLetter: 'И', petals: ['О', 'Т', 'К', 'Л', 'К', 'А', 'Р'] },
  { centerLetter: 'А', petals: ['Ф', 'Б', 'Р', 'И', 'К', 'О', 'Т'] },
  { centerLetter: 'Е', petals: ['А', 'Р', 'Г', 'У', 'М', 'Н', 'Т'] },
  { centerLetter: 'О', petals: ['К', 'Н', 'Т', 'А', 'К', 'Т', 'С'] },
  { centerLetter: 'А', petals: ['П', 'Л', 'Т', 'Ф', 'О', 'Р', 'М'] },
  { centerLetter: 'А', petals: ['К', 'С', 'К', 'Д', 'О', 'Р', 'Т'] },
  { centerLetter: 'О', petals: ['Т', 'Р', 'А', 'К', 'Т', 'С', 'И'] },
  { centerLetter: 'А', petals: ['П', 'Л', 'И', 'С', 'Д', 'О', 'К'] },
  { centerLetter: 'И', petals: ['К', 'О', 'Р', 'Н', 'З', 'А', 'Т'] },
  { centerLetter: 'И', petals: ['П', 'Р', 'А', 'М', 'Д', 'О', 'К'] },
  { centerLetter: 'О', petals: ['С', 'Т', 'А', 'Д', 'И', 'Н', 'К'] },
  { centerLetter: 'А', petals: ['К', 'П', 'И', 'Т', 'Н', 'О', 'Р'] },
  { centerLetter: 'О', petals: ['К', 'С', 'М', 'Н', 'А', 'В', 'Т'] },
  { centerLetter: 'И', petals: ['К', 'Р', 'С', 'Т', 'А', 'Л', 'О'] },
  { centerLetter: 'И', petals: ['П', 'А', 'Л', 'Т', 'Р', 'О', 'К'] },
  { centerLetter: 'Е', petals: ['О', 'Р', 'К', 'С', 'Т', 'А', 'В'] },
];

// Simple pseudo-random generator based on seed
function pseudoRandom(seed: number) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

// Helper to shuffle array with PRNG
function shuffleArray<T>(array: T[], rng: () => number): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Generates a procedural 9-word Chamomile Level
 */
export function generateProceduralLevel(levelIndex: number): ChamomileLevel {
  // If it's one of the 30 premade levels, return premade
  if (levelIndex < PREMADE_LEVELS.length) {
    return PREMADE_LEVELS[levelIndex];
  }

  const rng = pseudoRandom((levelIndex + 1) * 99991 + 12345);

  let selectedTargetWords: TargetWord[] = [];
  let chosenTemplate = SEED_TEMPLATES[(levelIndex - PREMADE_LEVELS.length) % SEED_TEMPLATES.length];

  // Attempt across seed templates and word permutations to guarantee 9 fully connected words
  const templateOffset = Math.floor(rng() * SEED_TEMPLATES.length);
  for (let t = 0; t < SEED_TEMPLATES.length; t++) {
    const currentTpl = SEED_TEMPLATES[(templateOffset + t) % SEED_TEMPLATES.length];
    const allowedLetters = [currentTpl.centerLetter, ...currentTpl.petals];

    const formable = WORD_BANK.filter((item) =>
      canFormWordFromLetters(item.word, allowedLetters)
    );

    const shuffledFormable = shuffleArray(formable, rng);
    const shortWords = shuffledFormable.filter((w) => w.word.length <= 4);
    const longWords = shuffledFormable.filter((w) => w.word.length >= 5);

    // Try up to 15 word combinations per template
    for (let attempt = 0; attempt < 15; attempt++) {
      const attemptRng = pseudoRandom((levelIndex + 1) * 100 + t * 20 + attempt);
      const randShort = shuffleArray(shortWords, attemptRng);
      const randLong = shuffleArray(longWords, attemptRng);

      // Pick 3 short and 6 long, or best mix up to 9
      const candidateShort = randShort.slice(0, 3);
      const candidateLong = randLong.slice(0, 6);
      let candidates = [...candidateLong, ...candidateShort];

      if (candidates.length < 9) {
        const existing = new Set(candidates.map((c) => c.word));
        for (const item of shuffledFormable) {
          if (!existing.has(item.word)) {
            candidates.push(item);
            existing.add(item.word);
            if (candidates.length === 9) break;
          }
        }
      }

      if (candidates.length === 9) {
        const targetWordsCandidate: TargetWord[] = candidates.map((c) => ({
          word: c.word,
          clue: c.clue,
        }));

        const testBoard = buildCrosswordGrid(targetWordsCandidate, []);
        if (testBoard.placedWords.length === 9) {
          selectedTargetWords = targetWordsCandidate;
          chosenTemplate = currentTpl;
          break;
        }
      }
    }

    if (selectedTargetWords.length === 9) {
      break;
    }
  }

  // Guaranteed fallback if no 9-word combo fits dynamically
  if (selectedTargetWords.length < 9) {
    const fallbackPremade = PREMADE_LEVELS[(levelIndex - PREMADE_LEVELS.length) % PREMADE_LEVELS.length];
    selectedTargetWords = fallbackPremade.targetWords;
    chosenTemplate = {
      centerLetter: fallbackPremade.centerLetter,
      petals: fallbackPremade.petals,
    };
  }

  const difficulties: ('easy' | 'medium' | 'hard' | 'expert')[] = [
    'easy',
    'medium',
    'hard',
    'expert',
  ];

  return {
    id: `lvl-gen-${levelIndex + 1}`,
    title: `Уровень ${levelIndex + 1}`,
    difficulty: difficulties[levelIndex % 4],
    centerLetter: chosenTemplate.centerLetter,
    petals: chosenTemplate.petals,
    timeLimitSeconds: 300,
    minScoreToPass: 80,
    targetWords: selectedTargetWords.slice(0, 9),
  };
}
