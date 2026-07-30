import express from 'express';
import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { PREMADE_LEVELS } from './src/data/premadeLevels';
import { LeaderboardRecord, UserProfile, WordValidationRequest, WordValidationResponse } from './src/types';

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client server-side
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// In-memory persistent store for Leaderboard & Users
let globalLeaderboard: LeaderboardRecord[] = [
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
    avatarEmoji: '⚡',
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

// ================= API ENDPOINTS =================

// GET /api/levels - Return all chamomile levels
app.get('/api/levels', (req, res) => {
  res.json({ success: true, levels: PREMADE_LEVELS });
});

// POST /api/validate-word - Validate user word against strict Russian dictionary & grammar rules
app.post('/api/validate-word', async (req, res) => {
  try {
    const { word, levelId, centerLetter, allowedLetters } = req.body as WordValidationRequest;

    if (!word || typeof word !== 'string') {
      return res.status(400).json({ success: false, message: 'Слово не указано' });
    }

    const cleanWord = word.trim().toUpperCase().replace(/Ё/g, 'Е'); // Standardize Cyrillic
    const rawWordWithYo = word.trim().toUpperCase();

    const level = PREMADE_LEVELS.find((l) => l.id === levelId);
    if (!level) {
      return res.status(404).json({ success: false, message: 'Уровень не найден' });
    }

    // 1. Must contain mandatory center letter
    const reqCenterLetter = centerLetter.toUpperCase();
    if (!rawWordWithYo.includes(reqCenterLetter) && !cleanWord.includes(reqCenterLetter.replace(/Ё/g, 'Е'))) {
      const response: WordValidationResponse = {
        word: rawWordWithYo,
        status: 'invalid_rule',
        message: `Слово должно содержать центральную букву "${centerLetter}"!`,
        scoreGained: 0,
        ruleViolationReason: 'missing_center_letter',
      };
      return res.json(response);
    }

    // 2. Must be formable from allowed letters (center + petals)
    const fullAllowedLetters = allowedLetters.map((l) => l.toUpperCase());
    if (!canFormWord(rawWordWithYo, fullAllowedLetters) && !canFormWord(cleanWord, fullAllowedLetters.map((l) => l.replace(/Ё/g, 'Е')))) {
      const response: WordValidationResponse = {
        word: rawWordWithYo,
        status: 'invalid_rule',
        message: 'Слово содержит буквы, которых нет в ромашке!',
        scoreGained: 0,
        ruleViolationReason: 'unallowed_letters',
      };
      return res.json(response);
    }

    // 3. Minimum length
    if (rawWordWithYo.length < 3) {
      const response: WordValidationResponse = {
        word: rawWordWithYo,
        status: 'invalid_rule',
        message: 'Слово должно состоять минимум из 3 букв',
        scoreGained: 0,
        ruleViolationReason: 'too_short',
      };
      return res.json(response);
    }

    // 4. Check if it's one of the target words for the current level
    const targetMatch = level.targetWords.find(
      (tw) =>
        tw.word.toUpperCase() === rawWordWithYo ||
        tw.word.toUpperCase().replace(/Ё/g, 'Е') === cleanWord
    );

    if (targetMatch) {
      const points = rawWordWithYo.length * 15;
      const response: WordValidationResponse = {
        word: targetMatch.word,
        status: 'valid_target',
        message: `Отлично! Слово отгадано: "${targetMatch.word}"`,
        scoreGained: points,
        definition: targetMatch.clue,
      };
      return res.json(response);
    }

    // 5. If not in target words, verify if it's a valid extra Russian noun (Bonus Honey)
    // We check via Gemini API or strict rule engine
    if (process.env.GEMINI_API_KEY) {
      try {
        const prompt = `Проверь русское слово "${rawWordWithYo}". 
Строгие правила:
1. Должно быть реальным существовавшим словом русского языка.
2. Должно быть НАРИЦАТЕЛЬНЫМ СУЩЕСТВИТЕЛЬНЫМ в ИМЕНИТЕЛЬНОМ ПАДЕЖЕ, ЕДИНСТВЕННОМ ЧИСЛЕ (например: "дом", "тень", "свеча").
3. ЗАПРЕЩЕНЫ: имена собственные (Москва, Анна), местоимения (он, свой), множественные числа (столы, дома), глаголы, прилагательные, косвенные падежи (стола, дому).

Верни результат в формате JSON с полями:
- isValid: boolean (true если слово полностью соответствует всем правилам)
- definition: string (краткое значение слова на русском языке до 100 символов, если isValid=true)
- reason: string (причина отказа, если isValid=false)`;

        const geminiRes = await ai.models.generateContent({
          model: 'gemini-3.6-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isValid: { type: Type.BOOLEAN },
                definition: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
              required: ['isValid'],
            },
          },
        });

        const jsonRes = JSON.parse(geminiRes.text || '{}');
        if (jsonRes.isValid) {
          const points = rawWordWithYo.length * 10;
          const response: WordValidationResponse = {
            word: rawWordWithYo,
            status: 'valid_bonus',
            message: `Бонусное слово найдено! (+${points} очков)`,
            scoreGained: points,
            definition: jsonRes.definition || 'Дополнительное существительное',
          };
          return res.json(response);
        } else {
          const response: WordValidationResponse = {
            word: rawWordWithYo,
            status: 'invalid_rule',
            message: jsonRes.reason || 'Слово не является нарицательным существительным в единственном числе.',
            scoreGained: 0,
            ruleViolationReason: 'grammar_rule_failed',
          };
          return res.json(response);
        }
      } catch (geminiErr) {
        console.error('Gemini word validation error:', geminiErr);
      }
    }

    // Fallback if Gemini key is absent or fails
    const response: WordValidationResponse = {
      word: rawWordWithYo,
      status: 'not_a_word',
      message: 'Такого слова нет в словаре кроссворда',
      scoreGained: 0,
    };
    return res.json(response);
  } catch (err) {
    console.error('Word validation endpoint error:', err);
    res.status(500).json({ success: false, message: 'Ошибка проверки слова' });
  }
});

// POST /api/hint - Request a hint for an unsolved word
app.post('/api/hint', async (req, res) => {
  try {
    const { type, levelId, unsolvedWords } = req.body;
    const level = PREMADE_LEVELS.find((l) => l.id === levelId);

    if (!level || !unsolvedWords || unsolvedWords.length === 0) {
      return res.status(400).json({ success: false, message: 'Нет доступных слов для подсказки' });
    }

    // Pick first unsolved word
    const targetWordStr = unsolvedWords[0];
    const targetMatch = level.targetWords.find((tw) => tw.word === targetWordStr);

    if (!targetMatch) {
      return res.status(404).json({ success: false, message: 'Слово не найдено' });
    }

    if (type === 'definition') {
      return res.json({
        success: true,
        type: 'definition',
        targetWord: targetMatch.word,
        definition: targetMatch.clue,
        cost: 10,
      });
    } else if (type === 'letter') {
      // Pick first unrevealed letter index
      const randomIndex = 0;
      return res.json({
        success: true,
        type: 'letter',
        targetWord: targetMatch.word,
        revealedIndex: randomIndex,
        revealedLetter: targetMatch.word[randomIndex],
        cost: 15,
      });
    } else if (type === 'word') {
      return res.json({
        success: true,
        type: 'word',
        targetWord: targetMatch.word,
        definition: targetMatch.clue,
        cost: 30,
      });
    }

    res.status(400).json({ success: false, message: 'Неизвестный тип подсказки' });
  } catch (err) {
    console.error('Hint API error:', err);
    res.status(500).json({ success: false, message: 'Ошибка получения подсказки' });
  }
});

// GET /api/leaderboard - Return global leaderboard
app.get('/api/leaderboard', (req, res) => {
  // Sort descending by total score
  const sorted = [...globalLeaderboard].sort((a, b) => b.totalScore - a.totalScore);
  res.json({ success: true, leaderboard: sorted });
});

// POST /api/leaderboard - Submit score to leaderboard
app.post('/api/leaderboard', (req, res) => {
  try {
    const { name, avatarEmoji, totalScore, levelsCompleted, totalStars } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Имя не указано' });
    }

    // Check if player already in leaderboard
    const existingIdx = globalLeaderboard.findIndex((r) => r.name.toLowerCase() === name.toLowerCase());
    if (existingIdx >= 0) {
      if (totalScore > globalLeaderboard[existingIdx].totalScore) {
        globalLeaderboard[existingIdx] = {
          ...globalLeaderboard[existingIdx],
          totalScore,
          levelsCompleted,
          totalStars,
          avatarEmoji: avatarEmoji || globalLeaderboard[existingIdx].avatarEmoji,
          timestamp: Date.now(),
        };
      }
    } else {
      globalLeaderboard.push({
        id: Date.now().toString(),
        name,
        avatarEmoji: avatarEmoji || '🌸',
        totalScore: totalScore || 0,
        levelsCompleted: levelsCompleted || 0,
        totalStars: totalStars || 0,
        timestamp: Date.now(),
      });
    }

    const sorted = [...globalLeaderboard].sort((a, b) => b.totalScore - a.totalScore);
    res.json({ success: true, leaderboard: sorted });
  } catch (err) {
    console.error('Leaderboard submit error:', err);
    res.status(500).json({ success: false, message: 'Ошибка обновления таблицы рекордов' });
  }
});

// Endpoint to download single standalone HTML file
app.get(['/api/download-singlefile', '/cyberword.html', '/romashka.html'], (req, res) => {
  try {
    const distFile = path.join(process.cwd(), 'dist', 'index.html');
    if (!fs.existsSync(distFile)) {
      console.log('Building single HTML file...');
      execSync('npx vite build', { stdio: 'inherit' });
    }
    const isDownload = req.query.download === '1' || req.path === '/api/download-singlefile';
    if (isDownload) {
      res.setHeader('Content-Disposition', 'attachment; filename="cyberword_game.html"');
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.sendFile(distFile);
  } catch (err) {
    console.error('Error generating single HTML file:', err);
    res.status(500).send('Ошибка при сборке single HTML файла.');
  }
});

// ================= VITE INTEGRATION =================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`⚡ КиберВорд Word Game Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
