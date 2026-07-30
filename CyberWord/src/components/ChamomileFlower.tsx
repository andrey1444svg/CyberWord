import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Delete, RotateCcw, Sparkles } from 'lucide-react';
import { audioEngine } from '../audio';

interface ChamomileFlowerProps {
  centerLetter: string;
  petals: string[];
  currentInput: string;
  onInputChange: (value: string) => void;
  onSubmitWord: () => void;
  disabled?: boolean;
  feedback?: {
    text: string;
    type: 'success' | 'bonus' | 'error' | 'info';
  } | null;
}

interface SelectedNode {
  index: number;
  letter: string;
  x: number;
  y: number;
}

export const ChamomileFlower: React.FC<ChamomileFlowerProps> = ({
  centerLetter,
  petals,
  currentInput,
  onInputChange,
  onSubmitWord,
  disabled = false,
  feedback = null,
}) => {
  const [activePetalIdx, setActivePetalIdx] = useState<number | null>(null);

  // Combine center letter + petals into a single circle of letters
  const allLetters = [centerLetter, ...petals];
  const totalLetters = allLetters.length;
  const radius = totalLetters >= 7 ? 110 : 100;

  // Swiping / Dragging state
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragPath, setDragPath] = useState<SelectedNode[]>([]);
  const dragPathRef = useRef<SelectedNode[]>([]);

  const updateDragPath = (newPath: SelectedNode[]) => {
    dragPathRef.current = newPath;
    setDragPath(newPath);
  };
  const [currentPointerPos, setCurrentPointerPos] = useState<{ x: number; y: number } | null>(null);

  // Calculate node relative coordinates around outer circle
  const getNodeCoords = (idx: number): { x: number; y: number } => {
    const angle = (idx * (360 / totalLetters) - 90) * (Math.PI / 180);
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    };
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;

      if (
        document.activeElement &&
        (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')
      ) {
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (currentInput.length >= 3) {
          onSubmitWord();
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        if (currentInput.length > 0) {
          audioEngine.playKeyTap(0);
          onInputChange(currentInput.slice(0, -1));
        }
      } else {
        const keyUpper = e.key.toUpperCase();
        const foundIdx = allLetters.findIndex(
          (p) => p.toUpperCase() === keyUpper || (keyUpper === 'Е' && p.toUpperCase() === 'Ё')
        );
        if (foundIdx >= 0) {
          audioEngine.playKeyTap(foundIdx + 1);
          setActivePetalIdx(foundIdx);
          setTimeout(() => setActivePetalIdx(null), 200);
          onInputChange(currentInput + allLetters[foundIdx]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [allLetters, currentInput, disabled, onInputChange, onSubmitWord]);

  // Pointer Down on a specific letter node (only starts dragging if initiated on a letter button)
  const handleNodePointerDown = (e: React.PointerEvent, index: number, letter: string) => {
    if (disabled) return;
    // Prevent scrolling ONLY when pointer starts directly on a letter button
    e.stopPropagation();

    if (containerRef.current) {
      try {
        containerRef.current.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if unavailable
      }
    }

    const coords = getNodeCoords(index);
    const firstNode: SelectedNode = { index, letter, x: coords.x, y: coords.y };

    setIsDragging(true);
    updateDragPath([firstNode]);
    onInputChange(letter);
    audioEngine.playKeyTap(index + 1);
    setActivePetalIdx(index);

    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setCurrentPointerPos({
        x: e.clientX - rect.left - rect.width / 2,
        y: e.clientY - rect.top - rect.height / 2,
      });
    }
  };

  // Global pointer move during swiping drag
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !containerRef.current || disabled) return;

    const rect = containerRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left - rect.width / 2;
    const py = e.clientY - rect.top - rect.height / 2;
    setCurrentPointerPos({ x: px, y: py });

    // Check hit test against all outer petal nodes
    for (let i = 0; i < totalLetters; i++) {
      const coords = getNodeCoords(i);
      const dist = Math.hypot(px - coords.x, py - coords.y);
      if (dist <= 36) {
        tryAddNodeToPath({ index: i, letter: allLetters[i], x: coords.x, y: coords.y });
        break;
      }
    }
  };

  // Try adding/undoing a node in the swipe path
  const tryAddNodeToPath = (node: SelectedNode) => {
    const prevPath = dragPathRef.current;
    if (prevPath.length === 0) {
      updateDragPath([node]);
      onInputChange(node.letter);
      return;
    }

    const last = prevPath[prevPath.length - 1];
    const secondLast = prevPath.length >= 2 ? prevPath[prevPath.length - 2] : null;

    // Backtrack / Undo step
    if (secondLast && secondLast.index === node.index) {
      const newPath = prevPath.slice(0, -1);
      updateDragPath(newPath);
      onInputChange(newPath.map((n) => n.letter).join(''));
      audioEngine.playKeyTap(0);
      return;
    }

    // Append new unselected letter node
    const alreadyInPath = prevPath.some((n) => n.index === node.index);
    if (!alreadyInPath && last.index !== node.index) {
      const newPath = [...prevPath, node];
      const newWord = newPath.map((n) => n.letter).join('');
      updateDragPath(newPath);
      onInputChange(newWord);

      audioEngine.playKeyTap(node.index + 1);
      setActivePetalIdx(node.index);
    }
  };

  // Handle pointer up (submit word if >= 3 letters)
  const handlePointerUp = (e?: React.PointerEvent) => {
    if (containerRef.current && e) {
      try {
        containerRef.current.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }

    if (!isDragging) return;
    setIsDragging(false);
    setCurrentPointerPos(null);
    setActivePetalIdx(null);

    // If formed word is >= 3 letters, auto-submit!
    if (currentInput.length >= 3) {
      onSubmitWord();
    }

    // Reset path after feedback
    setTimeout(() => {
      updateDragPath([]);
    }, 200);
  };

  const handleClear = () => {
    audioEngine.playClick();
    updateDragPath([]);
    onInputChange('');
  };

  const handleDeleteLast = () => {
    if (currentInput.length > 0) {
      audioEngine.playKeyTap(0);
      onInputChange(currentInput.slice(0, -1));
      const prev = dragPathRef.current;
      if (prev.length > 0) {
        updateDragPath(prev.slice(0, -1));
      }
    }
  };

  // SVG path string for connected nodes (Box 300x300, Center at 150, 150)
  const getSvgPathD = (): string => {
    if (dragPath.length === 0) return '';

    const cx = 150;
    const cy = 150;

    let d = `M ${cx + dragPath[0].x} ${cy + dragPath[0].y}`;
    for (let i = 1; i < dragPath.length; i++) {
      d += ` L ${cx + dragPath[i].x} ${cy + dragPath[i].y}`;
    }

    if (currentPointerPos && isDragging) {
      d += ` L ${cx + currentPointerPos.x} ${cy + currentPointerPos.y}`;
    }

    return d;
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-xs mx-auto select-none">
      {/* Current Word Input Display Bar */}
      <div className="w-full flex items-center justify-between gap-2 px-3 bg-slate-900/90 backdrop-blur-xl rounded-xl border border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.2)] mb-1 h-10 sm:h-11 shrink-0 overflow-hidden">
        <div className="flex-1 flex items-center justify-center gap-1 overflow-hidden h-8 font-mono">
          <AnimatePresence mode="popLayout">
            {currentInput.length === 0 ? (
              feedback ? (
                <motion.span
                  key={feedback.text}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`text-xs font-mono font-bold tracking-wide flex items-center justify-center gap-1.5 text-center px-1 truncate max-w-full ${
                    feedback.type === 'success'
                      ? 'text-emerald-300'
                      : feedback.type === 'bonus'
                      ? 'text-amber-300'
                      : feedback.type === 'error'
                      ? 'text-pink-400'
                      : 'text-cyan-300'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{feedback.text}</span>
                </motion.span>
              ) : (
                <motion.span
                  key="default-placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.7 }}
                  exit={{ opacity: 0 }}
                  className="text-cyan-400/70 text-xs font-mono tracking-wider italic flex items-center gap-1.5 truncate"
                >
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" /> Соединяйте буквы...
                </motion.span>
              )
            ) : (
              currentInput.split('').map((char, i) => (
                <motion.span
                  id={`input-letter-${i}`}
                  key={`${char}-${i}`}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="w-7 h-8 flex items-center justify-center rounded-lg text-sm font-extrabold font-mono shadow-[0_0_10px_rgba(6,182,212,0.3)] bg-cyan-950/80 text-cyan-200 border border-cyan-400/80 shrink-0"
                >
                  {char}
                </motion.span>
              ))
            )}
          </AnimatePresence>
        </div>

        {/* Quick Clear / Backspace controls */}
        <div className="flex items-center gap-1">
          {currentInput.length > 0 && (
            <>
              <button
                onClick={handleDeleteLast}
                className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition-colors border border-transparent hover:border-cyan-500/30"
                title="Удалить букву"
              >
                <Delete className="w-4 h-4" />
              </button>
              <button
                onClick={handleClear}
                className="p-1.5 rounded-lg text-amber-400 hover:text-amber-300 hover:bg-amber-950/50 transition-colors border border-transparent hover:border-amber-500/40"
                title="Сбросить"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Interactive Flower Container */}
      {/* touchAction is intentionally NOT set to 'none' on container to allow screen swiping/scrolling if not clicking on a letter node */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-[250px] h-[250px] sm:w-[280px] sm:h-[280px] flex items-center justify-center select-none my-0 overflow-visible"
      >
        {/* Holographic Matrix Rings */}
        <div className="absolute w-56 h-56 sm:w-64 sm:h-64 rounded-full border border-cyan-500/20 animate-hologram-spin pointer-events-none -z-10" />
        <div className="absolute w-48 h-48 sm:w-52 sm:h-52 rounded-full border border-dashed border-purple-500/25 animate-reverse-spin pointer-events-none -z-10" />
        <div className="absolute w-52 h-52 sm:w-60 sm:h-60 rounded-full bg-gradient-to-tr from-cyan-900/30 via-purple-900/30 to-pink-900/20 blur-2xl -z-10 animate-pulse-gentle" />

        {/* Empty Center Decorative Core Ring (leaves center free & easy to navigate) */}
        <div className="absolute w-16 h-16 sm:w-18 sm:h-18 rounded-full border border-cyan-500/30 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center pointer-events-none z-0 shadow-[inset_0_0_15px_rgba(6,182,212,0.15)]">
          <div className="w-4 h-4 rounded-full border border-dashed border-purple-400/40 animate-spin-slow" />
        </div>

        {/* SVG Laser Connection Layer */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-20 overflow-visible"
          viewBox="0 0 300 300"
        >
          <defs>
            <linearGradient id="cyberLaserGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#c084fc" />
              <stop offset="100%" stopColor="#f472b6" />
            </linearGradient>
            <filter id="cyberGlowEffect" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Connection Laser Path */}
          {dragPath.length > 0 && (
            <path
              d={getSvgPathD()}
              stroke="url(#cyberLaserGrad)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              filter="url(#cyberGlowEffect)"
            />
          )}
        </svg>

        {/* Flower Petals Layout */}
        <div className="relative w-full h-full flex items-center justify-center">
          {allLetters.map((letter, idx) => {
            const angle = (idx * (360 / totalLetters) - 90) * (Math.PI / 180);
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;

            const isPathActive = dragPath.some((n) => n.index === idx);
            const isActive = activePetalIdx === idx || isPathActive;

            return (
              <div
                key={`petal-wrapper-${letter}-${idx}`}
                onPointerDown={(e) => handleNodePointerDown(e, idx, letter)}
                className="absolute flex items-center justify-center pointer-events-auto"
                style={{
                  left: `calc(50% + ${x}px)`,
                  top: `calc(50% + ${y}px)`,
                  transform: 'translate(-50%, -50%)',
                  touchAction: 'none', // touchAction: none ONLY on actual letter buttons to allow drag-connecting
                }}
              >
                <div
                  className={`w-12 h-14 sm:w-13 sm:h-15 rounded-2xl flex items-center justify-center text-lg sm:text-xl font-bold font-mono transition-colors cursor-pointer border-2 select-none backdrop-blur-md ${
                    isActive
                      ? 'bg-cyan-500/40 border-cyan-300 text-cyan-100 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                      : 'bg-slate-900/90 border-slate-700/80 text-slate-200 hover:border-cyan-400/70 hover:bg-slate-800/90 shadow-sm'
                  }`}
                >
                  <span>{letter}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
