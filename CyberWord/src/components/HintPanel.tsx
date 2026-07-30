import React from 'react';
import { Eye, Cpu } from 'lucide-react';
import { audioEngine } from '../audio';

interface HintPanelProps {
  hintsUsedThisRound: number;
  maxHintsPerRound?: number;
  onRequestRandomWordHint: () => void;
  disabled?: boolean;
}

export const HintPanel: React.FC<HintPanelProps> = ({
  hintsUsedThisRound,
  maxHintsPerRound = 1,
  onRequestRandomWordHint,
  disabled = false,
}) => {
  const remainingHints = Math.max(0, maxHintsPerRound - hintsUsedThisRound);
  const isAvailable = remainingHints > 0 && !disabled;

  const handleHintClick = () => {
    if (!isAvailable) return;
    audioEngine.playHintSound();
    onRequestRandomWordHint();
  };

  return (
    <div className="w-full max-w-sm mx-auto bg-slate-950/85 backdrop-blur-xl rounded-2xl px-3.5 py-2.5 border border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.15)] flex items-center justify-between gap-2 font-mono">
      <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 shrink-0">
        <Cpu className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
        <span className="tracking-wider uppercase text-[11px]">ПОДСКАЗКА (1 НА РАУНД):</span>
      </div>

      <div className="flex items-center gap-2 flex-1 justify-end">
        <button
          onClick={handleHintClick}
          disabled={!isAvailable}
          className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold font-mono flex items-center gap-1.5 transition-all cursor-pointer ${
            isAvailable
              ? 'bg-purple-950/80 border-purple-400 text-purple-200 hover:bg-purple-900 shadow-[0_0_12px_rgba(168,85,247,0.3)]'
              : 'bg-slate-900/60 border-slate-800 text-slate-500 hover:bg-slate-900 opacity-50 cursor-not-allowed'
          }`}
          title={isAvailable ? `Открыть случайное слово (${remainingHints}/${maxHintsPerRound})` : 'Подсказка на этот раунд использована'}
        >
          <Eye className="w-3.5 h-3.5 text-purple-400" />
          <span>СЛУЧАЙНОЕ СЛОВО ({remainingHints}/{maxHintsPerRound})</span>
        </button>
      </div>
    </div>
  );
};
