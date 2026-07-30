import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, AlertCircle, CheckCircle2, XCircle, X, ShieldAlert } from 'lucide-react';
import { audioEngine } from '../audio';

interface RulesModalProps {
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xl animate-in fade-in">
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        className="w-full max-w-lg bg-slate-950/95 backdrop-blur-2xl rounded-3xl p-5 sm:p-7 shadow-[0_0_50px_rgba(6,182,212,0.25)] border border-cyan-500/40 flex flex-col max-h-[90vh] overflow-hidden font-mono"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-cyan-500/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-950/80 border border-cyan-500/50 flex items-center justify-center text-xl shadow-[0_0_12px_rgba(6,182,212,0.4)]">
              📜
            </div>
            <div>
              <h2 className="text-lg font-bold font-mono text-cyan-200 tracking-wider uppercase">
                ПРОТОКОЛ ИГРЫ
              </h2>
              <p className="text-xs text-cyan-400/70 font-mono">Правила дешифровки матрицы</p>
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

        {/* Content Rules Body */}
        <div className="flex-1 overflow-y-auto space-y-4 my-4 pr-1 text-xs sm:text-sm text-slate-300 leading-relaxed font-mono">
          {/* Main Objective */}
          <div className="p-3.5 bg-slate-900/90 rounded-2xl border border-cyan-500/30 shadow-[0_0_12px_rgba(6,182,212,0.1)]">
            <h3 className="font-bold text-cyan-200 flex items-center gap-1.5 mb-1 uppercase tracking-wider">
              <BookOpen className="w-4 h-4 text-cyan-400" /> ЦЕЛЬ МИССИИ
            </h3>
            <p className="text-slate-300">
              Соединяйте буквы на поле лазерным лучом для разгадки всех слов кроссворда. Чем быстрее отгаданы слова, тем больше звезд вы получаете!
            </p>
          </div>

          {/* Strict Linguistic Rules */}
          <div className="space-y-2">
            <h3 className="font-bold text-cyan-200 flex items-center gap-1.5 uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4 text-cyan-400" /> СТРОГИЕ ПРАВИЛА КОДИРОВАНИЯ:
            </h3>

            <div className="p-3 rounded-2xl bg-cyan-950/60 border border-cyan-500/40 text-cyan-100 space-y-1">
              <div className="flex items-center gap-2 font-bold text-cyan-300">
                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>РАЗРЕШЕНО:</span>
              </div>
              <p className="pl-6 text-xs text-cyan-200/90">
                Только русские <b>нарицательные существительные</b> в <b>именительном падеже единственного числа</b> (например: <i>РОЗА</i>, <i>ЛИСТ</i>, <i>СВЕТ</i>).
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-pink-950/40 border border-pink-500/40 text-pink-100 space-y-1">
              <div className="flex items-center gap-2 font-bold text-pink-300">
                <XCircle className="w-4 h-4 text-pink-400 shrink-0" />
                <span>СТРОГО ЗАПРЕЩЕНО:</span>
              </div>
              <ul className="pl-6 space-y-1 list-disc text-xs text-pink-200/80">
                <li>Местоимения (<i>я, ты, он, мой, свой...</i>)</li>
                <li>Имена собственные и города (<i>Москва, Анна...</i>)</li>
                <li>Множественное число (<i>столы, дома...</i>)</li>
                <li>Глаголы, прилагательные и косвенные падежи (<i>столу, бежал...</i>)</li>
              </ul>
            </div>
          </div>

          {/* Additional Features */}
          <div className="p-3.5 bg-slate-900/60 rounded-2xl border border-slate-800 space-y-1.5 text-slate-400">
            <h4 className="font-bold text-cyan-300 uppercase">💡 ПОДСКАЗКИ И РЕЙТИНГ:</h4>
            <p>
              • ⭐ <b>Система звёзд:</b> До 1 минуты — 3★, до 2 минут — 2★, более 2 минут — 1★.
            </p>
            <p>
              • В каждом раунде вы можете использовать <b>1 подсказку</b>, которая открывает случайное еще не угаданное слово в кроссворде.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            audioEngine.playClick();
            onClose();
          }}
          className="w-full py-3 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-bold font-mono text-sm rounded-2xl transition-all shadow-[0_0_20px_rgba(6,182,212,0.4)] uppercase tracking-wider"
        >
          ПРОТОКОЛ ПРИНЯТ! НАЧАТЬ
        </button>
      </motion.div>
    </div>
  );
};

