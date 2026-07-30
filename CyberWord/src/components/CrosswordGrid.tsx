import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TargetWord } from '../types';
import { buildCrosswordGrid, CrosswordBoard, PlacedWord } from '../utils/crosswordLayout';
import { Info, Lightbulb, Cpu } from 'lucide-react';
import { audioEngine } from '../audio';

interface CrosswordGridProps {
  targetWords: TargetWord[];
  foundWords: string[];
  partiallyRevealedWords?: Record<string, string[]>;
  hintsUsedThisRound?: number;
  maxHintsPerRound?: number;
  onRequestRandomWordHint?: (targetWord?: string) => void;
}

export const CrosswordGrid: React.FC<CrosswordGridProps> = ({
  targetWords,
  foundWords,
  partiallyRevealedWords = {},
  hintsUsedThisRound = 0,
  maxHintsPerRound = 1,
  onRequestRandomWordHint,
}) => {
  const [selectedWord, setSelectedWord] = useState<PlacedWord | null>(null);

  // Reset selected word on level change
  useEffect(() => {
    setSelectedWord(null);
  }, [targetWords]);

  // Auto-dismiss floating clue popover after 4.5 seconds
  useEffect(() => {
    if (!selectedWord) return;
    const timer = setTimeout(() => {
      setSelectedWord(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [selectedWord]);

  // Build 2D grid matrix
  const board: CrosswordBoard = buildCrosswordGrid(targetWords, foundWords, partiallyRevealedWords);

  const foundTargetUpperSet = new Set(foundWords.map((w) => w.toUpperCase()));
  const foundCount = targetWords.filter((tw) => foundTargetUpperSet.has(tw.word.toUpperCase())).length;
  const totalCount = targetWords.length;
  const progressPercent = Math.round((foundCount / Math.max(1, totalCount)) * 100);

  const handleCellClick = (r: number, c: number) => {
    const cell = board.cells[r][c];
    if (!cell || cell.words.length === 0) return;

    audioEngine.playClick();

    // If cell has words, toggle between across/down if already selected
    if (selectedWord) {
      const matchWord = cell.words.find(
        (w) => w.word.toUpperCase() !== selectedWord.word.toUpperCase()
      );
      if (matchWord) {
        const foundPw = board.placedWords.find((pw) => pw.word === matchWord.word);
        if (foundPw) {
          setSelectedWord(foundPw);
          return;
        }
      }
    }

    const firstWordName = cell.words[0].word;
    const match = board.placedWords.find((w) => w.word === firstWordName);
    if (match) {
      setSelectedWord((prev) => (prev?.word === match.word ? null : match));
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-slate-950/85 backdrop-blur-xl rounded-2xl p-2.5 sm:p-3 border border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.15)] flex flex-col gap-2 shrink-0 relative">
      {/* FLOATING HUD CONSOLE CLUE POPOVER - AUTO-DISMISSING */}
      <AnimatePresence>
        {selectedWord && (
          <motion.div
            key="floating-clue-popover"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="absolute top-12 left-3 right-3 z-30 p-3.5 bg-slate-900/95 backdrop-blur-2xl rounded-xl border border-purple-500/60 text-slate-200 text-xs flex flex-col gap-2 shadow-[0_10px_30px_rgba(0,0,0,0.85)] font-mono"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-purple-500/30">
              <div className="flex items-center gap-1.5 font-bold text-purple-300 truncate">
                <Info className="w-4 h-4 text-purple-400 shrink-0" />
                <span className="truncate">
                  #{selectedWord.number} ({selectedWord.direction === 'across' ? 'ГОРИЗОНТАЛЬ' : 'ВЕРТИКАЛЬ'}):
                </span>
                <span className="text-purple-300 bg-purple-950 px-1.5 py-0.5 rounded text-[10px] font-bold border border-purple-400/40 shrink-0">
                  {selectedWord.word.length} БУКВ
                </span>
              </div>
              <button
                onClick={() => setSelectedWord(null)}
                className="text-slate-400 hover:text-cyan-300 font-bold px-1.5 py-0.5 text-xs rounded hover:bg-slate-800 transition-colors shrink-0"
                title="Закрыть подсказку"
              >
                ✕
              </button>
            </div>

            <p className="text-slate-100 leading-relaxed font-mono text-xs whitespace-normal break-words py-0.5">
              "{selectedWord.clue}"
            </p>

            {onRequestRandomWordHint && !foundWords.includes(selectedWord.word.toUpperCase()) && (
              <div className="flex items-center gap-2 pt-1.5 border-t border-purple-500/20">
                <button
                  onClick={() => {
                    audioEngine.playHintSound();
                    onRequestRandomWordHint(selectedWord.word);
                    setSelectedWord(null);
                  }}
                  disabled={hintsUsedThisRound >= maxHintsPerRound}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold font-mono flex items-center gap-1.5 border transition-all ${
                    hintsUsedThisRound < maxHintsPerRound
                      ? 'bg-purple-950/90 hover:bg-purple-900 border-purple-400 text-purple-200 shadow-[0_0_12px_rgba(168,85,247,0.4)] cursor-pointer'
                      : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span>
                    {hintsUsedThisRound < maxHintsPerRound
                      ? `ОТКРЫТЬ СЛОВО (Доступно: ${maxHintsPerRound - hintsUsedThisRound}/${maxHintsPerRound})`
                      : `ПОДСКАЗКА ИСПОЛЬЗОВАНА`}
                  </span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header & Cyber Progress Bar */}
      <div className="flex items-center justify-between gap-2 px-1 h-6 shrink-0">
        <div className="flex items-center gap-1.5 font-mono">
          <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
          <h3 className="text-xs font-bold text-cyan-200 tracking-wider uppercase">
            Матрица ({foundCount}/{totalCount})
          </h3>
        </div>

        {/* Header Cyber Neon Progress Track */}
        <div className="flex items-center gap-2 font-mono">
          <div className="w-20 sm:w-28 h-2 bg-slate-900 rounded-full overflow-hidden border border-cyan-500/30 p-0.5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 rounded-full shadow-[0_0_10px_rgba(6,182,212,0.7)]"
            />
          </div>
          <span className="text-[10px] font-mono font-bold text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded-md border border-cyan-400/40 shadow-[0_0_8px_rgba(6,182,212,0.3)]">
            {progressPercent}%
          </span>
        </div>
      </div>

      {/* 2D Square-Cell Cyber Matrix Board */}
      <div className="p-2 sm:p-3 bg-slate-900/90 rounded-xl border border-cyan-500/30 flex items-center justify-center overflow-x-auto min-h-[175px] shrink-0 select-none shadow-inner">
        <div
          className="grid gap-1 sm:gap-1.5 justify-center max-w-full"
          style={{
            gridTemplateColumns: `repeat(${board.cols}, minmax(24px, 32px))`,
          }}
        >
          {board.cells.map((row, rIdx) =>
            row.map((cell, cIdx) => {
              if (!cell) {
                return (
                  <div
                    key={`empty-${rIdx}-${cIdx}`}
                    className="aspect-square w-full h-full rounded-xs opacity-0"
                  />
                );
              }

              const isCellInSelectedWord =
                selectedWord &&
                cell.words.some((w) => w.word.toUpperCase() === selectedWord.word.toUpperCase());

              return (
                <div
                  id={`crossword-cell-${rIdx}-${cIdx}`}
                  key={`cell-${rIdx}-${cIdx}`}
                  onClick={() => handleCellClick(rIdx, cIdx)}
                  className={`aspect-square w-full h-full rounded-lg relative flex items-center justify-center text-xs sm:text-sm font-black font-mono cursor-pointer transition-all border select-none ${
                    cell.found
                      ? 'bg-cyan-950/90 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.5)] ring-1 ring-cyan-300/40'
                      : isCellInSelectedWord
                      ? 'bg-purple-950/90 border-purple-400 text-purple-200 ring-2 ring-purple-400/70 shadow-[0_0_15px_rgba(168,85,247,0.5)]'
                      : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:border-cyan-400/60 hover:bg-slate-800 shadow-sm'
                  }`}
                >
                  {/* Cyber Cell Number Badge */}
                  {cell.number && (
                    <span className="absolute top-0.5 left-0.5 text-[7px] font-mono font-bold text-cyan-400/80 leading-none">
                      {cell.number}
                    </span>
                  )}

                  {/* Letter content if found or revealed */}
                  {cell.found ? (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="mt-0.5 text-shadow-cyan"
                    >
                      {cell.letter}
                    </motion.span>
                  ) : (
                    <span className="w-1.5 h-1.5 bg-cyan-500/20 rounded-full" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

