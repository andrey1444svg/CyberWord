import React, { useState } from 'react';
import { motion } from 'motion/react';
import { LeaderboardRecord, UserProfile } from '../types';
import { Trophy, Star, Sparkles, UserCheck, X, Cpu } from 'lucide-react';
import { audioEngine } from '../audio';

interface LeaderboardModalProps {
  leaderboard: LeaderboardRecord[];
  userProfile: UserProfile;
  onUpdateNameAndAvatar: (name: string, avatarEmoji: string) => void;
  onClose: () => void;
}

const EMOJI_OPTIONS = ['⚡', '🤖', '👾', '🚀', '🌌', '🛸', '🔋', '🛡️', '💎', '🔥'];

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  leaderboard,
  userProfile,
  onUpdateNameAndAvatar,
  onClose,
}) => {
  const [playerName, setPlayerName] = useState(userProfile.name);
  const [avatarEmoji, setAvatarEmoji] = useState(userProfile.avatarEmoji);
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    audioEngine.playClick();
    if (playerName.trim()) {
      onUpdateNameAndAvatar(playerName.trim(), avatarEmoji);
      setIsEditingProfile(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xl animate-in fade-in">
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        className="w-full max-w-xl bg-slate-950/95 backdrop-blur-2xl rounded-3xl p-5 sm:p-7 shadow-[0_0_50px_rgba(6,182,212,0.25)] border border-cyan-500/40 flex flex-col max-h-[90vh] overflow-hidden font-mono"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-cyan-500/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-950/80 border border-cyan-500/50 flex items-center justify-center text-xl shadow-[0_0_12px_rgba(6,182,212,0.4)]">
              🏆
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold font-mono text-cyan-200 tracking-wider uppercase">
                ТАБЛИЦА ЛИДЕРОВ
              </h2>
              <p className="text-xs text-cyan-400/70 font-mono">
                Рейтинг пилотов кибернетической матрицы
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

        {/* Current User Card & Edit Trigger */}
        <div className="my-4 p-3.5 bg-slate-900/90 rounded-2xl border border-cyan-500/30 flex items-center justify-between gap-3 shadow-[0_0_15px_rgba(6,182,212,0.1)]">
          <div className="flex items-center gap-3">
            <span className="text-2xl p-1.5 bg-slate-950 rounded-xl shadow-inner border border-cyan-500/40">
              {userProfile.avatarEmoji}
            </span>
            <div>
              <div className="text-[10px] text-cyan-400 font-mono font-bold uppercase tracking-widest">
                ВАШ ПРОФИЛЬ
              </div>
              <div className="text-sm sm:text-base font-bold text-cyan-100">{userProfile.name}</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[10px] text-slate-400 font-mono">ВСЕГО ОЧКОВ</div>
              <div className="text-sm font-extrabold text-cyan-300 font-mono">{userProfile.totalScore}</div>
            </div>
            <button
              onClick={() => {
                audioEngine.playClick();
                setIsEditingProfile(!isEditingProfile);
              }}
              className="px-3 py-1.5 rounded-xl bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-400/50 text-xs font-bold transition-all shadow-[0_0_10px_rgba(6,182,212,0.2)]"
            >
              {isEditingProfile ? 'Закрыть' : 'Изменить'}
            </button>
          </div>
        </div>

        {/* Profile Edit Form */}
        {isEditingProfile && (
          <form onSubmit={handleSaveProfile} className="p-4 bg-slate-900/95 rounded-2xl border border-purple-500/40 mb-4 space-y-3 font-mono">
            <div>
              <label className="block text-xs font-mono font-bold text-purple-300 mb-1">
                Позывной в таблице лидеров:
              </label>
              <input
                type="text"
                maxLength={20}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-purple-500/40 text-sm font-semibold text-cyan-200 focus:outline-hidden focus:border-cyan-400"
                placeholder="Введите имя..."
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-purple-300 mb-1">
                Аватар:
              </label>
              <div className="flex flex-wrap gap-2">
                {EMOJI_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setAvatarEmoji(emoji)}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg transition-transform ${
                      avatarEmoji === emoji
                        ? 'bg-cyan-950 border-2 border-cyan-400 scale-110 shadow-[0_0_10px_rgba(6,182,212,0.5)]'
                        : 'bg-slate-950 border border-slate-800 hover:scale-105'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(6,182,212,0.4)]"
            >
              <UserCheck className="w-4 h-4" />
              <span>СОХРАНИТЬ ПРОФИЛЬ</span>
            </button>
          </form>
        )}

        {/* Leaderboard Table List */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 my-1 font-mono">
          {leaderboard.map((item, index) => {
            const rank = index + 1;
            const isMe = item.name.toLowerCase() === userProfile.name.toLowerCase();

            return (
              <div
                key={item.id || index}
                className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                  isMe
                    ? 'bg-cyan-950/60 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)] ring-1 ring-cyan-300/40'
                    : rank === 1
                    ? 'bg-gradient-to-r from-amber-950/60 to-slate-900 border-amber-500/60 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                    : rank === 2
                    ? 'bg-gradient-to-r from-purple-950/40 to-slate-900 border-purple-500/40'
                    : rank === 3
                    ? 'bg-gradient-to-r from-blue-950/40 to-slate-900 border-blue-500/40'
                    : 'bg-slate-900/60 border-slate-800/80'
                }`}
              >
                {/* Left Rank & Avatar */}
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm border ${
                      rank === 1
                        ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                        : rank === 2
                        ? 'bg-purple-500 text-slate-950 border-purple-300'
                        : rank === 3
                        ? 'bg-blue-500 text-slate-950 border-blue-300'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank}
                  </div>

                  <span className="text-xl p-1 bg-slate-950 rounded-lg border border-slate-800">
                    {item.avatarEmoji || '⚡'}
                  </span>

                  <div>
                    <h4 className="text-sm font-bold text-cyan-200 flex items-center gap-1.5">
                      <span>{item.name}</span>
                      {isMe && (
                        <span className="text-[10px] bg-cyan-900 text-cyan-300 border border-cyan-400/50 font-bold px-1.5 py-0.2 rounded-full">
                          Вы
                        </span>
                      )}
                    </h4>
                    <p className="text-[11px] text-slate-400 font-mono">
                      Уровней: {item.levelsCompleted} • Звезд: {item.totalStars || 0}
                    </p>
                  </div>
                </div>

                {/* Score */}
                <div className="flex items-center gap-1.5 text-cyan-300 font-extrabold text-sm sm:text-base font-mono">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <span>{item.totalScore}</span>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};

