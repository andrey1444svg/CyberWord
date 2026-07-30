import React, { useEffect, useState, useCallback, useRef } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'motion/react';
import { PREMADE_LEVELS } from './data/premadeLevels';
import { generateProceduralLevel } from './utils/levelGenerator';
import {
  getLocalLeaderboard,
  updatePlayerInLeaderboard,
  validateWordOffline,
} from './utils/offlineGameEngine';
import { buildCrosswordGrid } from './utils/crosswordLayout';
import {
  ChamomileLevel,
  LeaderboardRecord,
  UserProfile,
  WordValidationResponse,
} from './types';
import { audioEngine } from './audio';

// Components
import { Header } from './components/Header';
import { ChamomileFlower } from './components/ChamomileFlower';
import { CrosswordGrid } from './components/CrosswordGrid';
import { TimerWidget } from './components/TimerWidget';
import { LeaderboardModal } from './components/LeaderboardModal';
import { RulesModal } from './components/RulesModal';
import { FlyingLettersOverlay, FlyingLetter } from './components/FlyingLettersOverlay';

// Icons
import { Trophy, RefreshCw, ChevronRight, Sparkles } from 'lucide-react';

const STORAGE_KEY_PROFILE = 'chamomile_word_game_profile_v1';

const DEFAULT_PROFILE: UserProfile = {
  id: 'user-' + Math.random().toString(36).substring(2, 9),
  name: 'Игрок',
  avatarEmoji: '🌸',
  totalScore: 0,
  completedLevels: {},
  settings: {
    soundFxEnabled: true,
    musicEnabled: false,
    sfxVolume: 0.7,
    musicVolume: 0.35,
    zenMode: false,
  },
};

// Utility to shuffle an array (Fisher-Yates)
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function App() {
  // Game State
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_PROFILE);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error reading user profile from localStorage:', e);
      }
    }
    return DEFAULT_PROFILE;
  });

  // Levels sequence shuffled in random order for each launch
  const [randomizedLevels, setRandomizedLevels] = useState<ChamomileLevel[]>(() =>
    shuffleArray(PREMADE_LEVELS)
  );
  const [currentLevelIndex, setCurrentLevelIndex] = useState<number>(0);

  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [bonusWords, setBonusWords] = useState<{ word: string; definition?: string }[]>([]);
  const [partiallyRevealedWords, setPartiallyRevealedWords] = useState<Record<string, string[]>>({});
  const [currentInput, setCurrentInput] = useState<string>('');
  const [flyingLetters, setFlyingLetters] = useState<FlyingLetter[]>([]);

  const [shuffledPetals, setShuffledPetals] = useState<string[]>([]);
  const [timeSpentSeconds, setTimeSpentSeconds] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [levelScore, setLevelScore] = useState<number>(0);
  const [hintsUsedThisRound, setHintsUsedThisRound] = useState<number>(0);

  // Modals state
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [showRules, setShowRules] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  // Feedback Message Banner
  const [feedback, setFeedback] = useState<{
    text: string;
    type: 'success' | 'bonus' | 'error' | 'info';
  } | null>(null);
  const feedbackTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Leaderboard data
  const [leaderboard, setLeaderboard] = useState<LeaderboardRecord[]>(() => getLocalLeaderboard());

  // Current Level Object
  const currentLevel = randomizedLevels[currentLevelIndex] || randomizedLevels[0];

  // Save profile to LocalStorage on changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(userProfile));
    const updated = updatePlayerInLeaderboard(
      userProfile.name,
      userProfile.avatarEmoji,
      userProfile.totalScore,
      Object.keys(userProfile.completedLevels).length,
      (Object.values(userProfile.completedLevels) as { stars: number }[]).reduce(
        (a, c) => a + (c.stars || 0),
        0
      )
    );
    setLeaderboard(updated);
  }, [userProfile]);

  // Initialize Level
  const loadLevel = useCallback((lvl: ChamomileLevel) => {
    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current);
      feedbackTimeoutRef.current = null;
    }
    setFoundWords([]);
    setBonusWords([]);
    setPartiallyRevealedWords({});
    setCurrentInput('');
    setFeedback(null);
    setLevelScore(0);
    setHintsUsedThisRound(0);
    setShowVictoryModal(false);
    setIsPaused(false);
    setTimeSpentSeconds(0);

    // Shuffle petal nodes layout
    setShuffledPetals(shuffleArray(lvl.petals));
  }, []);

  useEffect(() => {
    if (currentLevel) {
      loadLevel(currentLevel);
    }
  }, [currentLevelIndex, randomizedLevels, loadLevel]);

  // Count-UP Stopwatch Timer
  useEffect(() => {
    if (userProfile.settings.zenMode || isPaused || showVictoryModal) return;

    const timer = setInterval(() => {
      setTimeSpentSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [userProfile.settings.zenMode, isPaused, showVictoryModal]);

  // Helper to trigger Feedback Banner
  const showFeedback = useCallback((text: string, type: 'success' | 'bonus' | 'error' | 'info') => {
    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current);
      feedbackTimeoutRef.current = null;
    }
    setFeedback({ text, type });
    feedbackTimeoutRef.current = setTimeout(() => {
      setFeedback(null);
      feedbackTimeoutRef.current = null;
    }, 3500);
  }, []);

  // Automatic Victory Trigger when 100% of target words are found
  useEffect(() => {
    if (!currentLevel || !currentLevel.targetWords || currentLevel.targetWords.length === 0) return;
    if (showVictoryModal) return;

    const targetUpperSet = new Set(foundWords.map((w) => w.toUpperCase()));
    const targetFoundCount = currentLevel.targetWords.filter((tw) =>
      targetUpperSet.has(tw.word.toUpperCase())
    ).length;

    if (targetFoundCount >= currentLevel.targetWords.length) {
      handleLevelComplete(targetFoundCount, levelScore);
    }
  }, [foundWords, currentLevel, showVictoryModal, levelScore]);

  // Submit Word Logic (Offline Engine)
  const handleSubmitWord = () => {
    if (!currentInput || currentInput.length < 3) return;

    const wordUpper = currentInput.toUpperCase().trim();

    // Check if already found in target list
    if (foundWords.includes(wordUpper)) {
      audioEngine.playError();
      showFeedback(`Слово "${wordUpper}" уже разгадано!`, 'info');
      setCurrentInput('');
      return;
    }

    // Check if already found in bonus list
    if (bonusWords.some((b) => b.word.toUpperCase() === wordUpper)) {
      audioEngine.playError();
      showFeedback(`Дополнительное слово "${wordUpper}" уже получено!`, 'info');
      setCurrentInput('');
      return;
    }

    const allowedLetters = [currentLevel.centerLetter, ...shuffledPetals];
    const data: WordValidationResponse = validateWordOffline(
      wordUpper,
      currentLevel,
      allowedLetters
    );

    if (data.status === 'valid_target') {
      audioEngine.playWordSuccess();
      const targetW = data.word.toUpperCase();
      if (foundWords.includes(targetW)) {
        showFeedback('Слово уже отгадано!', 'info');
        setCurrentInput('');
        return;
      }

      // Calculate flying letters trajectory before clearing input
      const board = buildCrosswordGrid(currentLevel.targetWords, foundWords, partiallyRevealedWords);
      const placedWord = board.placedWords.find((pw) => pw.word.toUpperCase() === targetW);

      if (placedWord) {
        const newFlying: FlyingLetter[] = [];
        for (let i = 0; i < targetW.length; i++) {
          const inputEl = document.getElementById(`input-letter-${i}`);
          const cellRow = placedWord.direction === 'across' ? placedWord.row : placedWord.row + i;
          const cellCol = placedWord.direction === 'across' ? placedWord.col + i : placedWord.col;
          const cellEl = document.getElementById(`crossword-cell-${cellRow}-${cellCol}`);

          if (inputEl && cellEl) {
            const startRect = inputEl.getBoundingClientRect();
            const endRect = cellEl.getBoundingClientRect();
            newFlying.push({
              id: `fly-${targetW}-${i}-${Date.now()}`,
              letter: targetW[i],
              startX: startRect.left + startRect.width / 2 - 16,
              startY: startRect.top + startRect.height / 2 - 18,
              endX: endRect.left + endRect.width / 2 - 16,
              endY: endRect.top + endRect.height / 2 - 18,
              delay: i * 0.08,
            });
          }
        }
        if (newFlying.length > 0) {
          setFlyingLetters(newFlying);
          setTimeout(() => {
            setFlyingLetters([]);
          }, 1100);
        }
      }

      const newFound = [...foundWords, targetW];
      setFoundWords(newFound);
      const gainedScore = data.scoreGained;

      setLevelScore((prev) => prev + gainedScore);
      setUserProfile((prev) => ({
        ...prev,
        totalScore: prev.totalScore + gainedScore,
      }));

      showFeedback(`✨ Отлично! Слово отгадано: "${targetW}" (+${gainedScore} очков)`, 'success');
      setCurrentInput('');

      // Check if level completed!
      if (newFound.length >= currentLevel.targetWords.length) {
        handleLevelComplete(newFound.length, levelScore + gainedScore);
      }
    } else if (data.status === 'valid_bonus') {
      audioEngine.playBonusWord();
      setBonusWords((prev) => [...prev, { word: data.word, definition: data.definition }]);
      const gainedScore = data.scoreGained;

      setLevelScore((prev) => prev + gainedScore);
      setUserProfile((prev) => ({
        ...prev,
        totalScore: prev.totalScore + gainedScore,
      }));

      showFeedback(`✨ Дополнительное слово "${data.word}" найдено! (+${gainedScore} очков)`, 'bonus');
      setCurrentInput('');
    } else {
      audioEngine.playError();
      showFeedback(data.message || 'Слово не подходит по правилам', 'error');
      setCurrentInput('');
    }
  };

  // Handle Level Complete Celebration & Star Rating based on Count-Up Time
  const handleLevelComplete = (wordsCount: number, finalScore: number) => {
    audioEngine.playVictory();

    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#38BDF8', '#C084FC', '#F472B6', '#A7F3D0'],
    });

    // Star rating system based on speed (Count-up time)
    // Up to 1 min (60s) -> 3 stars; Up to 2 mins (120s) -> 2 stars; After 2 mins -> 1 star
    let stars = 1;
    if (timeSpentSeconds <= 60) {
      stars = 3;
    } else if (timeSpentSeconds <= 120) {
      stars = 2;
    } else {
      stars = 1;
    }

    let nextTotalScore = userProfile.totalScore + finalScore;
    let nextCompletedLevels = { ...userProfile.completedLevels };

    setUserProfile((prev) => {
      const updatedLevels = { ...prev.completedLevels };
      const prevStars = updatedLevels[currentLevel.id]?.stars || 0;

      updatedLevels[currentLevel.id] = {
        levelId: currentLevel.id,
        completed: true,
        stars: Math.max(prevStars, stars),
        score: Math.max(updatedLevels[currentLevel.id]?.score || 0, finalScore),
        timeSpentSeconds,
        foundWords,
        bonusWords: bonusWords.map((b) => b.word),
      };
      nextCompletedLevels = updatedLevels;

      return {
        ...prev,
        completedLevels: updatedLevels,
      };
    });

    const totalStarsCount = (Object.values(nextCompletedLevels) as { stars: number }[]).reduce(
      (a, c) => a + (c.stars || 0),
      0
    );
    const updatedLeaderboard = updatePlayerInLeaderboard(
      userProfile.name,
      userProfile.avatarEmoji,
      nextTotalScore,
      Object.keys(nextCompletedLevels).length,
      totalStarsCount
    );
    setLeaderboard(updatedLeaderboard);

    setShowVictoryModal(true);
  };

  // Hint Request Logic (Word Hint - Max 1 per round)
  const handleRequestRandomWordHint = (targetWordToReveal?: string) => {
    if (hintsUsedThisRound >= 1) {
      audioEngine.playError();
      showFeedback('Достигнут лимит подсказок на этот раунд (макс. 1)!', 'error');
      return;
    }

    const unsolved = currentLevel.targetWords
      .map((tw) => tw.word.toUpperCase())
      .filter((w) => !foundWords.includes(w));

    if (unsolved.length === 0) {
      showFeedback('Все слова уровня уже найдены!', 'info');
      return;
    }

    let targetW = targetWordToReveal ? targetWordToReveal.toUpperCase() : '';
    if (!targetW || !unsolved.includes(targetW)) {
      targetW = unsolved[Math.floor(Math.random() * unsolved.length)];
    }

    const newFound = [...foundWords, targetW];
    setFoundWords(newFound);
    setHintsUsedThisRound((prev) => prev + 1);

    audioEngine.playWordSuccess();
    showFeedback(`💡 Подсказка открыла слово "${targetW}"!`, 'success');

    if (newFound.length >= currentLevel.targetWords.length) {
      setTimeout(() => handleLevelComplete(newFound.length, levelScore + 15), 100);
    }
  };

  // Select next level (randomized order or procedural generation)
  const handleNextLevel = () => {
    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current);
      feedbackTimeoutRef.current = null;
    }
    setFeedback(null);
    if (currentLevelIndex < randomizedLevels.length - 1) {
      setCurrentLevelIndex((prev) => prev + 1);
    } else {
      // Generate a new procedural level on the fly
      const nextGenLvl = generateProceduralLevel(randomizedLevels.length);
      setRandomizedLevels((prev) => [...prev, nextGenLvl]);
      setCurrentLevelIndex((prev) => prev + 1);
    }
  };

  // Generate a random procedural 9-word level on demand
  const handleGenerateRandomLevel = () => {
    const randomLvlIndex = Math.floor(Math.random() * 50) + 30;
    const generatedLvl = generateProceduralLevel(randomLvlIndex);
    
    // Add to level pool and switch to it
    setRandomizedLevels((prev) => [...prev, generatedLvl]);
    const newIdx = randomizedLevels.length;
    setCurrentLevelIndex(newIdx);
    audioEngine.playBonusWord();
    showFeedback('🎲 Сгенерирован новый 9-словный раунд кроссворда!', 'bonus');
  };

  // Calculate victory stars display (<=60s -> 3, <=120s -> 2, >120s -> 1)
  const victoryStars = timeSpentSeconds <= 60 ? 3 : timeSpentSeconds <= 120 ? 2 : 1;

  return (
    <div className="h-screen max-h-screen w-screen bg-slate-950 text-cyan-100 font-mono selection:bg-cyan-500/30 selection:text-cyan-200 relative overflow-hidden flex flex-col justify-between">
      {/* Flying animation overlay */}
      <FlyingLettersOverlay flyingLetters={flyingLetters} />

      {/* Background Cyber Grid & Glow overlays */}
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(6,182,212,0.15),transparent_50%)] pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_80%_80%,rgba(168,85,247,0.1),transparent_40%)] pointer-events-none" />

      {/* Top Header Navigation */}
      <Header
        userProfile={userProfile}
        onUpdateProfile={setUserProfile}
        onOpenLeaderboard={() => setShowLeaderboard(true)}
        onOpenRules={() => setShowRules(true)}
        currentLevelTitle={`Раунд ${currentLevelIndex + 1}`}
        onGenerateRandomLevel={handleGenerateRandomLevel}
      />

      {/* Main Game Layout Stage */}
      <main className="flex-1 max-w-xl w-full mx-auto px-2 sm:px-4 py-1 flex flex-col justify-between items-center overflow-hidden relative z-10">
        {/* Top Status Bar: Level info & Count-Up Timer */}
        <div className="w-full flex items-center justify-between gap-2 bg-slate-900/90 backdrop-blur-xl px-3.5 py-1.5 rounded-xl border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.15)] shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-lg drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]">⚡</span>
            <div>
              <h2 className="text-xs font-bold font-mono text-cyan-100 leading-tight tracking-wider uppercase">
                Раунд {currentLevelIndex + 1}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Timer Widget (Counts UP) */}
            <TimerWidget
              timeSpentSeconds={timeSpentSeconds}
              isPaused={isPaused}
              onTogglePause={() => setIsPaused(!isPaused)}
              zenMode={userProfile.settings.zenMode}
            />
          </div>
        </div>

        {/* VERTICAL GAMEPLAY STAGE: Crossword AT TOP, Chamomile Petals AT BOTTOM */}
        <div className="w-full flex-1 flex flex-col justify-evenly items-center gap-1 min-h-0 overflow-hidden py-1">
          {/* TOP SECTION: Crossword Grid */}
          <div className="w-full shrink-0">
            <CrosswordGrid
              targetWords={currentLevel.targetWords}
              foundWords={foundWords}
              partiallyRevealedWords={partiallyRevealedWords}
              hintsUsedThisRound={hintsUsedThisRound}
              maxHintsPerRound={1}
              onRequestRandomWordHint={handleRequestRandomWordHint}
            />
          </div>

          {/* BOTTOM SECTION: Chamomile Flower with inline non-shifting feedback */}
          <div className="w-full shrink-0 flex flex-col items-center">
            <ChamomileFlower
              centerLetter={currentLevel.centerLetter}
              petals={shuffledPetals}
              currentInput={currentInput}
              onInputChange={setCurrentInput}
              onSubmitWord={handleSubmitWord}
              disabled={isPaused || showVictoryModal}
              feedback={feedback}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-1 text-center text-[9px] text-cyan-500/60 font-mono tracking-widest shrink-0 uppercase border-t border-cyan-500/10 bg-slate-950/80">
        ⚡ CYBER MATRIX WORD CORE // OFFLINE SYSTEM RUNTIME ⚡
      </footer>

      {/* Modals */}
      {showLeaderboard && (
        <LeaderboardModal
          leaderboard={leaderboard}
          userProfile={userProfile}
          onUpdateNameAndAvatar={(name, avatarEmoji) => {
            setUserProfile((prev) => ({ ...prev, name, avatarEmoji }));
            const updated = updatePlayerInLeaderboard(
              name,
              avatarEmoji,
              userProfile.totalScore,
              Object.keys(userProfile.completedLevels).length,
              (Object.values(userProfile.completedLevels) as { stars: number }[]).reduce(
                (a, c) => a + (c.stars || 0),
                0
              )
            );
            setLeaderboard(updated);
          }}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}

      {/* Victory Celebration Modal */}
      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl animate-in fade-in font-mono">
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            className="w-full max-w-md bg-slate-950/95 backdrop-blur-2xl rounded-3xl p-6 shadow-[0_0_50px_rgba(6,182,212,0.3)] border border-cyan-500/50 text-center flex flex-col items-center space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="w-16 h-16 rounded-3xl bg-cyan-950/80 border border-cyan-400 flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(6,182,212,0.5)] animate-bounce">
              ⚡
            </div>

            <div>
              <h2 className="text-xl font-black font-mono text-cyan-200 uppercase tracking-wider">
                СЕКТОР ДЕКОДИРОВАН НА 100%!
              </h2>
              <p className="text-xs text-cyan-400/80 font-mono mt-1">
                Поздравляем! Все слова матрицы успешно найдены!
              </p>
            </div>

            {/* Stars rating based on time */}
            <div className="flex items-center justify-center gap-1.5 text-2xl py-1">
              <span className={victoryStars >= 1 ? 'drop-shadow-[0_0_10px_rgba(245,158,11,0.8)]' : 'opacity-30'}>⭐</span>
              <span className={victoryStars >= 2 ? 'drop-shadow-[0_0_10px_rgba(245,158,11,0.8)]' : 'opacity-30'}>⭐</span>
              <span className={victoryStars >= 3 ? 'drop-shadow-[0_0_10px_rgba(245,158,11,0.8)]' : 'opacity-30'}>⭐</span>
            </div>

            {/* Detailed Statistics Cards Grid */}
            <div className="grid grid-cols-2 gap-2.5 w-full text-left font-mono">
              <div className="p-3 bg-slate-900/90 rounded-2xl border border-cyan-500/30">
                <span className="text-[10px] font-bold text-cyan-400 block uppercase">ПРОГРЕСС</span>
                <span className="text-sm font-black text-cyan-100 block mt-0.5">
                  100% ({foundWords.length}/{currentLevel.targetWords.length})
                </span>
              </div>

              <div className="p-3 bg-emerald-950/60 rounded-2xl border border-emerald-500/30">
                <span className="text-[10px] font-bold text-emerald-400 block uppercase">НАБРАНО ОЧКОВ</span>
                <span className="text-sm font-black text-emerald-200 block mt-0.5">
                  +{levelScore} PTS
                </span>
              </div>

              <div className="p-3 bg-purple-950/60 rounded-2xl border border-purple-500/30">
                <span className="text-[10px] font-bold text-purple-400 block uppercase">ВРЕМЯ СЕССИИ</span>
                <span className="text-sm font-black text-purple-200 block mt-0.5">
                  {Math.floor(timeSpentSeconds / 60)}м {timeSpentSeconds % 60}с
                </span>
              </div>

              <div className="p-3 bg-amber-950/60 rounded-2xl border border-amber-500/30">
                <span className="text-[10px] font-bold text-amber-400 block uppercase">БОНУСНЫЕ СЛОВА</span>
                <span className="text-sm font-black text-amber-200 block mt-0.5">
                  {bonusWords.length} найдено
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-center gap-2 w-full pt-2 font-mono">
              <button
                onClick={() => {
                  audioEngine.playClick();
                  loadLevel(currentLevel);
                }}
                className="py-2.5 px-3 rounded-2xl bg-slate-900 border border-slate-700 hover:border-cyan-500/50 text-slate-300 font-bold text-xs flex items-center gap-1 transition-colors uppercase cursor-pointer"
                title="Пройти заново"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Заново</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.playClick();
                  setShowLeaderboard(true);
                }}
                className="py-2.5 px-3 rounded-2xl bg-amber-950/80 border border-amber-500/50 hover:bg-amber-900/90 text-amber-300 font-bold text-xs flex items-center gap-1 transition-colors uppercase cursor-pointer"
                title="Посмотреть рейтинг"
              >
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span>Рейтинг</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.playClick();
                  handleNextLevel();
                }}
                className="flex-1 py-2.5 px-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)] uppercase tracking-wider cursor-pointer"
              >
                <span>ДАЛЕЕ</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
