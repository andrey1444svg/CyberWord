import { ChamomileLevel, LeaderboardRecord, WordValidationResponse } from '../types';
import { PREMADE_LEVELS } from '../data/premadeLevels';

const STORAGE_KEY_LEADERBOARD = 'chamomile_leaderboard_v1';

export const DEFAULT_LEADERBOARD: LeaderboardRecord[] = [
  {
    id: '1',
    name: 'Елена В.',
    avatarEmoji: '🌸',
    totalScore: 1840,
    levelsCompleted: 10,
    totalStars: 30,
    timestamp: Date.now() - 3600000,
  },
  {
    id: '2',
    name: 'Александр',
    avatarEmoji: '🐝',
    totalScore: 1420,
    levelsCompleted: 8,
    totalStars: 24,
    timestamp: Date.now() - 7200000,
  },
  {
    id: '3',
    name: 'Мария П.',
    avatarEmoji: '🌼',
    totalScore: 1100,
    levelsCompleted: 6,
    totalStars: 18,
    timestamp: Date.now() - 14400000,
  },
  {
    id: '4',
    name: 'Дмитрий',
    avatarEmoji: '🌿',
    totalScore: 850,
    levelsCompleted: 5,
    totalStars: 14,
    timestamp: Date.now() - 28800000,
  },
  {
    id: '5',
    name: 'Анна К.',
    avatarEmoji: '🦋',
    totalScore: 620,
    levelsCompleted: 3,
    totalStars: 9,
    timestamp: Date.now() - 50000000,
  },
];

export function getLocalLeaderboard(): LeaderboardRecord[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_LEADERBOARD);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Error loading leaderboard from localStorage:', e);
  }
  return DEFAULT_LEADERBOARD;
}

export function saveLocalLeaderboard(leaderboard: LeaderboardRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_LEADERBOARD, JSON.stringify(leaderboard));
  } catch (e) {
    console.error('Error saving leaderboard to localStorage:', e);
  }
}

export function updatePlayerInLeaderboard(
  playerName: string,
  avatarEmoji: string,
  totalScore: number,
  levelsCompleted: number,
  totalStars: number
): LeaderboardRecord[] {
  const current = getLocalLeaderboard();
  const existingIdx = current.findIndex(
    (item) => item.name.toLowerCase() === playerName.toLowerCase()
  );

  const newRecord: LeaderboardRecord = {
    id: existingIdx >= 0 ? current[existingIdx].id : 'user-' + Date.now(),
    name: playerName,
    avatarEmoji: avatarEmoji,
    totalScore: totalScore,
    levelsCompleted: levelsCompleted,
    totalStars: totalStars,
    timestamp: Date.now(),
  };

  let updatedList: LeaderboardRecord[];
  if (existingIdx >= 0) {
    updatedList = [...current];
    updatedList[existingIdx] = newRecord;
  } else {
    updatedList = [...current, newRecord];
  }

  // Sort descending by total score
  updatedList.sort((a, b) => b.totalScore - a.totalScore);
  saveLocalLeaderboard(updatedList);
  return updatedList;
}

// Helper to count character frequencies
function getCharCounts(str: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const char of str.toUpperCase()) {
    counts[char] = (counts[char] || 0) + 1;
  }
  return counts;
}

// Helper to verify if candidate word can be formed from allowed letters
function canFormWord(candidate: string, allowedLetters: string[]): boolean {
  const allowedCounts = getCharCounts(allowedLetters.join(''));
  const candidateCounts = getCharCounts(candidate);

  for (const [char, count] of Object.entries(candidateCounts)) {
    if ((allowedCounts[char] || 0) < count) {
      return false;
    }
  }
  return true;
}

// Common dictionary of extra bonus Russian words for offline validation
const KNOWN_BONUS_WORDS: Record<string, string> = {
  'РОСА': 'Капли влаги на растениях утром',
  'СРОК': 'Определенный период времени',
  'СОРА': 'Мусор, сор',
  'КОС': 'Заплетённые волосы или мыс',
  'РОК': 'Судьба или музыкальный жанр',
  'ЗОБ': 'Расширение пищевода у птиц',
  'ЛАМПА': 'Осветительный прибор',
  'ЛАПА': 'Нога животного',
  'МУЛА': 'Гибрид осла и кобылы',
  'ЛЕС': 'Массив деревьев',
  'РОСТ': 'Высота человека или предмета',
  'СТОК': 'Слив воды',
  'ЛОК': 'Замок или прическа',
  'ЛИС': 'Хитрое лесное животное',
  'СИЛА': 'Физическая энергия',
  'САН': 'Высокое звание или чин',
  'КЛАН': 'Родовая община',
  'АКТ': 'Действие или документ',
  'ДАР': 'Подарок или способность',
  'РАД': 'Испытывающий радость',
  'РОД': 'Ряд поколений',
  'ГОД': '365 дней',
  'БАР': 'Заведение или единица давления',
  'РАБ': 'Несвободный человек',
  'ЛОТ': 'Прибор для измерения глубины',
  'МЕЛ': 'Белый мягкий камень',
  'ЧЕК': 'Талон на оплату',
  'КЕПКА': 'Головной убор',
  'РЕКА': 'Водный поток',
  'ВОР': 'Человек совершающий кражу',
  'РОТ': 'Орган речи и приема пищи',
  'ТОН': 'Оттенок цвета или звука',
  'КОТ': 'Домашнее животное',
  'СОК': 'Напиток из плодов',
  'ТОК': 'Движение электрических зарядов',
  'ВЕС': 'Тяжесть предмета',
  'СЕНА': 'Река во Франции или сухая трава',
  'САЛО': 'Жировой продукт',
  'ВЕНА': 'Кровеносный сосуд',
  'СЛОВО': 'Единица речи',
  'ЛЕТО': 'Теплое время года',
  'ТЕЛО': 'Организм',
  'ПЛОТ': 'Скрепленный настил из бревен',
  'СТОЛ': 'Предмет мебели',
  'СКОТ': 'Домашние животные',
  'КЛОП': 'Насекомое',
};

export function validateWordOffline(
  word: string,
  level: ChamomileLevel,
  allowedLetters: string[]
): WordValidationResponse {
  if (!word || typeof word !== 'string') {
    return {
      word: '',
      status: 'invalid_rule',
      message: 'Слово не указано',
      scoreGained: 0,
    };
  }

  const cleanWord = word.trim().toUpperCase().replace(/Ё/g, 'Е');
  const rawWordWithYo = word.trim().toUpperCase();

  // 1. Must be formable from allowed letters
  const fullAllowedLetters = allowedLetters.map((l) => l.toUpperCase());
  if (
    !canFormWord(rawWordWithYo, fullAllowedLetters) &&
    !canFormWord(cleanWord, fullAllowedLetters.map((l) => l.replace(/Ё/g, 'Е')))
  ) {
    return {
      word: rawWordWithYo,
      status: 'invalid_rule',
      message: 'Слово содержит буквы, которых нет на поле!',
      scoreGained: 0,
      ruleViolationReason: 'unallowed_letters',
    };
  }

  // 3. Minimum length
  if (rawWordWithYo.length < 3) {
    return {
      word: rawWordWithYo,
      status: 'invalid_rule',
      message: 'Слово должно состоять минимум из 3 букв',
      scoreGained: 0,
      ruleViolationReason: 'too_short',
    };
  }

  // 4. Check target words
  const targetMatch = level.targetWords.find(
    (tw) =>
      tw.word.toUpperCase() === rawWordWithYo ||
      tw.word.toUpperCase().replace(/Ё/g, 'Е') === cleanWord
  );

  if (targetMatch) {
    const points = rawWordWithYo.length * 15;
    return {
      word: targetMatch.word,
      status: 'valid_target',
      message: `Отлично! Слово отгадано: "${targetMatch.word}"`,
      scoreGained: points,
      definition: targetMatch.clue,
    };
  }

  // 5. Bonus word validation offline
  const definition = KNOWN_BONUS_WORDS[rawWordWithYo] || KNOWN_BONUS_WORDS[cleanWord] || 'Дополнительное слово';
  const points = rawWordWithYo.length * 10;

  return {
    word: rawWordWithYo,
    status: 'valid_bonus',
    message: `Дополнительное слово найдено! (+${points} очков)`,
    scoreGained: points,
    definition: definition,
  };
}
