import React, { useState } from 'react';
import { Volume2, VolumeX, Music, Trophy, HelpCircle, Sparkles, Grid, Cpu, Download } from 'lucide-react';
import { UserProfile } from '../types';
import { audioEngine } from '../audio';

interface HeaderProps {
  userProfile: UserProfile;
  onUpdateProfile: (updated: UserProfile) => void;
  onOpenLeaderboard: () => void;
  onOpenRules: () => void;
  currentLevelTitle: string;
  onGenerateRandomLevel?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  userProfile,
  onUpdateProfile,
  onOpenLeaderboard,
  onOpenRules,
  currentLevelTitle,
  onGenerateRandomLevel,
}) => {
  const [showVolumePopover, setShowVolumePopover] = useState(false);

  const toggleSfx = () => {
    const nextState = !userProfile.settings.soundFxEnabled;
    audioEngine.toggleSfx(nextState);
    audioEngine.playClick();
    onUpdateProfile({
      ...userProfile,
      settings: { ...userProfile.settings, soundFxEnabled: nextState },
    });
  };

  const toggleMusic = () => {
    const nextState = !userProfile.settings.musicEnabled;
    audioEngine.toggleMusic(nextState);
    if (nextState) audioEngine.playClick();
    onUpdateProfile({
      ...userProfile,
      settings: { ...userProfile.settings, musicEnabled: nextState },
    });
  };

  const handleSfxVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    audioEngine.setSfxVolume(val);
    onUpdateProfile({
      ...userProfile,
      settings: { ...userProfile.settings, sfxVolume: val },
    });
  };

  const handleMusicVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    audioEngine.setMusicVolume(val);
    onUpdateProfile({
      ...userProfile,
      settings: { ...userProfile.settings, musicVolume: val },
    });
  };

  return (
    <header className="sticky top-0 z-30 bg-slate-950/85 backdrop-blur-xl border-b border-cyan-500/30 shadow-[0_4px_20px_rgba(6,182,212,0.15)] px-3 sm:px-6 py-2.5 transition-all">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Cyber Logo & Current Level */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 p-1.5 text-left">
            <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-cyan-900/80 to-purple-900/80 border border-cyan-400/50 flex items-center justify-center text-xl shadow-[0_0_12px_rgba(6,182,212,0.4)]">
              <Cpu className="w-5 h-5 text-cyan-300 animate-pulse-ring" />
            </div>
            <div className="hidden min-[400px]:block">
              <h1 className="text-sm sm:text-base font-bold text-cyan-200 leading-tight flex items-center gap-1.5 tracking-wider uppercase">
                <span>КиберВорд</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 font-mono tracking-widest shadow-[0_0_8px_rgba(6,182,212,0.3)]">
                  CYBER
                </span>
              </h1>
              <p className="text-xs text-slate-400 font-mono truncate max-w-[140px] sm:max-w-[200px]">
                {currentLevelTitle}
              </p>
            </div>
          </div>
        </div>

        {/* Center: Score HUD */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Total Score / Cyber Energy */}
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-950/40 border border-purple-500/50 text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.2)] font-mono"
            title="Общая квантовая энергия"
          >
            <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" />
            <span className="text-xs sm:text-sm font-bold tracking-wider">{userProfile.totalScore} очков</span>
          </div>
        </div>

        {/* Right Controls: Audio, Leaderboard, Help */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Audio Controls Popover Toggle */}
          <div className="relative">
            <button
              onClick={() => {
                audioEngine.playClick();
                setShowVolumePopover(!showVolumePopover);
              }}
              className="p-2 rounded-xl bg-slate-900/90 hover:bg-cyan-950/60 text-cyan-400 border border-cyan-500/30 transition-all flex items-center justify-center shadow-[0_0_8px_rgba(6,182,212,0.15)]"
              title="Аудио матрицы"
            >
              {userProfile.settings.soundFxEnabled || userProfile.settings.musicEnabled ? (
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
              ) : (
                <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500" />
              )}
            </button>

            {/* Audio Settings Dropdown */}
            {showVolumePopover && (
              <div className="absolute right-0 mt-2 w-64 p-4 bg-slate-900/95 backdrop-blur-2xl rounded-2xl shadow-[0_0_25px_rgba(6,182,212,0.3)] border border-cyan-500/50 z-50 text-xs space-y-3.5 animate-in fade-in zoom-in-95 font-mono">
                <div className="flex items-center justify-between pb-2 border-b border-cyan-500/20">
                  <span className="font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Аудио модуль
                  </span>
                  <button
                    onClick={() => setShowVolumePopover(false)}
                    className="text-slate-400 hover:text-cyan-400 font-bold"
                  >
                    ✕
                  </button>
                </div>

                {/* SFX Toggle & Slider */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300 flex items-center gap-1.5 font-medium">
                      <Volume2 className="w-3.5 h-3.5 text-cyan-400" /> Спецэффекты
                    </span>
                    <button
                      onClick={toggleSfx}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-all border ${
                        userProfile.settings.soundFxEnabled
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/60 shadow-[0_0_8px_rgba(6,182,212,0.3)]'
                          : 'bg-slate-800 text-slate-500 border-slate-700'
                      }`}
                    >
                      {userProfile.settings.soundFxEnabled ? 'ВКЛ' : 'ВЫКЛ'}
                    </button>
                  </div>
                  {userProfile.settings.soundFxEnabled && (
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={userProfile.settings.sfxVolume}
                      onChange={handleSfxVolumeChange}
                      className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                    />
                  )}
                </div>

                {/* Music Toggle & Slider */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300 flex items-center gap-1.5 font-medium">
                      <Music className="w-3.5 h-3.5 text-purple-400" /> Кибер-эмбиент
                    </span>
                    <button
                      onClick={toggleMusic}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-all border ${
                        userProfile.settings.musicEnabled
                          ? 'bg-purple-500/20 text-purple-300 border-purple-400/60 shadow-[0_0_8px_rgba(168,85,247,0.3)]'
                          : 'bg-slate-800 text-slate-500 border-slate-700'
                      }`}
                    >
                      {userProfile.settings.musicEnabled ? 'ВКЛ' : 'ВЫКЛ'}
                    </button>
                  </div>
                  {userProfile.settings.musicEnabled && (
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={userProfile.settings.musicVolume}
                      onChange={handleMusicVolumeChange}
                      className="w-full accent-purple-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Leaderboard Button */}
          <button
            onClick={() => {
              audioEngine.playClick();
              onOpenLeaderboard();
            }}
            className="p-2 rounded-xl bg-amber-950/40 hover:bg-amber-900/60 text-amber-300 border border-amber-500/40 transition-all flex items-center justify-center shadow-[0_0_8px_rgba(245,158,11,0.2)]"
            title="Таблица лидеров"
          >
            <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
          </button>

          {/* Generator Button */}
          {onGenerateRandomLevel && (
            <button
              onClick={() => {
                audioEngine.playClick();
                onGenerateRandomLevel();
              }}
              className="px-2 sm:px-3 py-1.5 rounded-xl bg-purple-950/60 hover:bg-purple-900/80 text-purple-300 border border-purple-500/50 transition-all flex items-center gap-1.5 text-xs font-mono font-bold shadow-[0_0_10px_rgba(168,85,247,0.3)] cursor-pointer shrink-0"
              title="Сгенерировать случайный раунд на 9 слов"
            >
              <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" />
              <span className="hidden sm:inline">Генератор</span>
            </button>
          )}

          {/* Rules Button */}
          <button
            onClick={() => {
              audioEngine.playClick();
              onOpenRules();
            }}
            className="p-2 rounded-xl bg-slate-900/90 hover:bg-cyan-950/60 text-slate-300 border border-slate-700 hover:border-cyan-500/40 transition-all flex items-center justify-center shadow-[0_0_8px_rgba(6,182,212,0.1)]"
            title="Инструкция матрицы"
          >
            <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-slate-300" />
          </button>
        </div>
      </div>
    </header>
  );
};

