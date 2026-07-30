import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ChamomileLevel, DifficultyLevel, UserProfile } from '../types';
import { Star, Clock, Lock, CheckCircle2, Play, Sparkles, X } from 'lucide-react';
import { audioEngine } from '../audio';

interface LevelSelectorModalProps {
  levels: ChamomileLevel[];
  currentLevelId: string;
  userProfile: UserProfile;
  onSelectLevel: (levelId: string) => void;
  onClose: () => void;
  onToggleZenMode: () => void;
}

export const LevelSelectorModal: React.FC<LevelSelectorModalProps> = ({
  levels,
  currentLevelId,
  userProfile,
  onSelectLevel,
  onClose,
  onToggleZenMode,
}) => {
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>('easy');

  const filteredLevels = levels.filter((l) => l.difficulty === selectedDifficulty);

  const difficultyNames: Record<DifficultyLevel, { name: string; color: string; desc: string }> = {
    easy: { name: 'ЛЕГКИЙ', color: 'text-emerald-400', desc: '5 узлов • 3:00 мин' },
    medium: { name: 'СРЕДНИЙ', color: 'text-cyan-400', desc: '6 узлов • 2:30 мин' },
    hard: { name: 'СЛОЖНЫЙ', color: 'text-purple-400', desc: '7 узлов • 2:00 мин' },
    expert: { name: 'ЭКСПЕРТ', color: 'text-pink-400', desc: '8 узлов • 1:30 мин' },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xl animate-in fade-in">
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        className="w-full max-w-2xl bg-slate-950/95 backdrop-blur-2xl rounded-3xl p-5 sm:p-7 shadow-[0_0_50px_rgba(6,182,212,0.25)] border border-cyan-500/40 flex flex-col max-h-[90vh] overflow-hidden font-mono"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-cyan-500/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-950/80 border border-cyan-500/50 flex items-center justify-center text-xl shadow-[0_0_12px_rgba(6,182,212,0.4)]">
              ⚙️
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold font-mono text-cyan-200 tracking-wider uppercase">
                ВЫБОР СЕКТОРА МАТРИЦЫ
              </h2>
              <p className="text-xs text-cyan-400/70 font-mono">
                Подберите сложность уровня протокола
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              audioEngine.playClick();
              onClose();
            }}
            className="p-2 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-slate-400 hover:text-cyan-300 transition-colors font-bold"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Difficulty Tabs */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 my-4 p-1.5 bg-slate-900/90 rounded-2xl border border-cyan-500/20">
          {(['easy', 'medium', 'hard', 'expert'] as DifficultyLevel[]).map((diff) => {
            const isActive = selectedDifficulty === diff;
            return (
              <button
                key={diff}
                onClick={() => {
                  audioEngine.playClick();
                  setSelectedDifficulty(diff);
                }}
                className={`py-2 px-1.5 sm:px-3 rounded-xl text-xs sm:text-sm font-bold font-mono transition-all text-center truncate uppercase tracking-wider ${
                  isActive
                    ? 'bg-cyan-950 border border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                    : 'text-slate-400 hover:text-cyan-300'
                }`}
              >
                {difficultyNames[diff].name}
              </button>
            );
          })}
        </div>

        {/* Difficulty description banner */}
        <div className="text-xs font-mono text-slate-300 bg-slate-900/80 p-3 rounded-xl mb-3 flex items-center justify-between border border-cyan-500/20">
          <span className="font-bold">
            СЛОЖНОСТЬ {difficultyNames[selectedDifficulty].name}: {difficultyNames[selectedDifficulty].desc}
          </span>

          {/* Zen Mode Toggle */}
          <button
            onClick={() => {
              audioEngine.playClick();
              onToggleZenMode();
            }}
            className={`px-3 py-1 rounded-lg text-xs font-bold font-mono flex items-center gap-1.5 transition-all border ${
              userProfile.settings.zenMode
                ? 'bg-purple-950/80 text-purple-200 border-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.4)]'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-purple-500/40'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>{userProfile.settings.zenMode ? 'РЕЛАКС РЕЖИМ (ВКЛ)' : 'ВКЛЮЧИТЬ РЕЛАКС'}</span>
          </button>
        </div>

        {/* Levels List */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-3 my-2 font-mono">
          {filteredLevels.map((lvl, idx) => {
            const prog = userProfile.completedLevels[lvl.id];
            const isCompleted = prog?.completed;
            const isCurrent = lvl.id === currentLevelId;

            // Unlocked if first level or previous level is completed
            const isUnlocked = idx === 0 || isCompleted || isCurrent || Object.keys(userProfile.completedLevels).length > 0;

            const stars = prog?.stars || 0;

            return (
              <motion.div
                key={lvl.id}
                whileHover={isUnlocked ? { scale: 1.01 } : {}}
                className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  isCurrent
                    ? 'bg-cyan-950/60 border-cyan-400 ring-2 ring-cyan-400/50 shadow-[0_0_20px_rgba(6,182,212,0.3)]'
                    : isCompleted
                    ? 'bg-slate-900/90 border-cyan-500/30'
                    : isUnlocked
                    ? 'bg-slate-900/60 border-slate-800 hover:border-cyan-500/40'
                    : 'bg-slate-950 border-slate-900 opacity-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-lg border ${
                      isCompleted
                        ? 'bg-cyan-950 border-cyan-400 text-cyan-200 shadow-[0_0_10px_rgba(6,182,212,0.4)]'
                        : isCurrent
                        ? 'bg-amber-950 border-amber-400 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                        : isUnlocked
                        ? 'bg-slate-900 border-slate-700 text-slate-200'
                        : 'bg-slate-950 border-slate-900 text-slate-600'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-6 h-6 text-cyan-400" />
                    ) : isUnlocked ? (
                      lvl.centerLetter
                    ) : (
                      <Lock className="w-5 h-5 text-slate-600" />
                    )}
                  </div>

                  <div>
                    <h4 className="text-sm sm:text-base font-bold text-cyan-100 flex items-center gap-2 font-mono">
                      <span>{lvl.title}</span>
                      {isCurrent && (
                        <span className="text-[10px] bg-amber-950 text-amber-300 border border-amber-400/50 font-bold px-2 py-0.5 rounded-full">
                          Текущий
                        </span>
                      )}
                    </h4>

                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-400 font-mono">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-cyan-400" />
                        {userProfile.settings.zenMode ? 'Без лимита' : `${Math.floor(lvl.timeLimitSeconds / 60)} мин`}
                      </span>
                      <span>•</span>
                      <span>{lvl.targetWords.length} слов</span>
                    </div>
                  </div>
                </div>

                {/* Right: Stars & Action */}
                <div className="flex items-center gap-3">
                  {/* Star Rating */}
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= stars
                            ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]'
                            : 'text-slate-800 fill-slate-900'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Play Button */}
                  <button
                    onClick={() => {
                      if (isUnlocked) {
                        audioEngine.playClick();
                        onSelectLevel(lvl.id);
                        onClose();
                      }
                    }}
                    disabled={!isUnlocked}
                    className={`py-2 px-3.5 rounded-xl font-bold font-mono text-xs sm:text-sm flex items-center gap-1.5 transition-all border uppercase tracking-wider ${
                      isUnlocked
                        ? 'bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white border-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.4)] cursor-pointer'
                        : 'bg-slate-950 text-slate-700 border-slate-900 cursor-not-allowed'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>СТАРТ</span>
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
