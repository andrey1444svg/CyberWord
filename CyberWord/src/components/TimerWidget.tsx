import React from 'react';
import { Clock, Infinity, Pause, Play } from 'lucide-react';
import { audioEngine } from '../audio';

interface TimerWidgetProps {
  timeSpentSeconds: number;
  isPaused: boolean;
  onTogglePause: () => void;
  zenMode: boolean;
}

export const TimerWidget: React.FC<TimerWidgetProps> = ({
  timeSpentSeconds,
  isPaused,
  onTogglePause,
  zenMode,
}) => {
  const minutes = Math.floor(Math.max(0, timeSpentSeconds) / 60);
  const seconds = Math.max(0, timeSpentSeconds) % 60;
  const timeFormatted = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  return (
    <div
      className={`flex items-center gap-2 px-3.5 py-1.5 rounded-2xl border font-mono transition-all ${
        zenMode
          ? 'bg-purple-950/80 border-purple-500/50 text-purple-200 shadow-[0_0_12px_rgba(168,85,247,0.3)]'
          : 'bg-slate-900/90 border-cyan-500/40 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.2)]'
      }`}
    >
      <Clock className={`w-4 h-4 ${zenMode ? 'text-purple-400' : 'text-cyan-400'}`} />

      {zenMode ? (
        <span className="text-xs font-bold font-mono flex items-center gap-1 text-purple-300 uppercase tracking-wider">
          <Infinity className="w-4 h-4 text-purple-400" /> РЕЛАКС
        </span>
      ) : (
        <span className="text-xs sm:text-sm font-bold tracking-widest font-mono drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]">
          {timeFormatted}
        </span>
      )}

      {!zenMode && (
        <button
          onClick={() => {
            audioEngine.playClick();
            onTogglePause();
          }}
          className="p-1 hover:bg-slate-800 rounded-lg text-cyan-400 hover:text-cyan-200 transition-colors cursor-pointer"
          title={isPaused ? 'Продолжить' : 'Пауза'}
        >
          {isPaused ? (
            <Play className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400" />
          ) : (
            <Pause className="w-3.5 h-3.5 text-pink-400" />
          )}
        </button>
      )}
    </div>
  );
};
