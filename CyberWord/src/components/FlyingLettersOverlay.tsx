import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

export interface FlyingLetter {
  id: string;
  letter: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  delay: number;
}

interface FlyingLettersOverlayProps {
  flyingLetters: FlyingLetter[];
}

export const FlyingLettersOverlay: React.FC<FlyingLettersOverlayProps> = ({ flyingLetters }) => {
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      <AnimatePresence>
        {flyingLetters.map((fl) => (
          <motion.div
            key={fl.id}
            initial={{
              x: fl.startX,
              y: fl.startY,
              scale: 1,
              opacity: 1,
            }}
            animate={{
              x: fl.endX,
              y: fl.endY,
              scale: [1, 1.35, 1],
              opacity: [1, 1, 0.95],
              rotate: [0, -8, 0],
            }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{
              duration: 0.55,
              delay: fl.delay,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="fixed top-0 left-0 w-8 h-9 rounded-lg bg-gradient-to-br from-cyan-300 via-cyan-400 to-purple-500 border-2 border-white text-slate-950 font-black font-mono flex items-center justify-center text-base shadow-[0_0_25px_rgba(6,182,212,0.95)] z-50 pointer-events-none"
          >
            {fl.letter}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
