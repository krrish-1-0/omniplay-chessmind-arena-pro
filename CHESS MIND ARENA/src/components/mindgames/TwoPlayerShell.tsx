import React, { useState } from 'react';
import { HelpCircle, RotateCcw, Sparkles, Trophy, Undo2, Users } from 'lucide-react';

interface TwoPlayerShellProps {
  title: string;
  subtitle?: string;
  rules: string;
  p1Label: string;
  p2Label: string;
  scores: { p1: number; p2: number; draws: number };
  activeTurn: 1 | 2;
  winner: 1 | 2 | 'draw' | null;
  winnerDetail?: string;
  statusNote?: string | null;
  canUndo: boolean;
  onUndo: () => void;
  onReset: () => void;
  extraControls?: React.ReactNode;
  children: React.ReactNode;
}

export const TwoPlayerShell: React.FC<TwoPlayerShellProps> = ({
  title,
  subtitle,
  rules,
  p1Label,
  p2Label,
  scores,
  activeTurn,
  winner,
  winnerDetail,
  statusNote,
  canUndo,
  onUndo,
  onReset,
  extraControls,
  children,
}) => {
  const [showRules, setShowRules] = useState(false);

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 p-3 rounded-2xl bg-slate-900/70 border border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-300">
            <Users className="w-3.5 h-3.5" />
            <span>{title} • 2-Player Only</span>
          </div>
          {subtitle && <span className="text-xs text-slate-400 hidden sm:inline">{subtitle}</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {extraControls}
          <button
            onClick={() => setShowRules((r) => !r)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-950 border border-slate-800 text-slate-300 hover:border-amber-500/40 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
            Rules
          </button>
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
          <button
            onClick={onReset}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Round
          </button>
        </div>
      </div>

      {showRules && (
        <div className="mb-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs sm:text-sm text-slate-200 leading-relaxed">
          {rules}
        </div>
      )}

      {/* Scoreboard & Status Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
        <div
          className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
            winner === null && activeTurn === 1
              ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.14)]'
              : 'bg-slate-900/70 border-slate-800'
          }`}
        >
          <div>
            <div className="text-[11px] uppercase tracking-wider text-amber-300 font-bold">
              {p1Label}
            </div>
            <div className="text-[11px] text-slate-400">Player 1</div>
          </div>
          <div className="font-mono-code text-2xl font-bold text-white">{scores.p1}</div>
        </div>

        <div className="p-3 rounded-2xl border bg-slate-900/80 border-slate-800 flex flex-col items-center justify-center text-center">
          {winner !== null ? (
            <>
              <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase">
                <Trophy className="w-4 h-4" />
                {winner === 'draw' ? 'Draw Game' : winner === 1 ? `${p1Label} Wins!` : `${p2Label} Wins!`}
              </div>
              {winnerDetail && (
                <div className="text-xs text-slate-300 mt-0.5">{winnerDetail}</div>
              )}
            </>
          ) : (
            <>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                {activeTurn === 1 ? `${p1Label}'s Turn` : `${p2Label}'s Turn`}
              </div>
              {statusNote && (
                <div className="text-xs font-medium text-amber-300 mt-0.5">{statusNote}</div>
              )}
            </>
          )}
        </div>

        <div
          className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
            winner === null && activeTurn === 2
              ? 'bg-sky-500/15 border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.14)]'
              : 'bg-slate-900/70 border-slate-800'
          }`}
        >
          <div>
            <div className="text-[11px] uppercase tracking-wider text-sky-300 font-bold">
              {p2Label}
            </div>
            <div className="text-[11px] text-slate-400">Player 2 • Draws: {scores.draws}</div>
          </div>
          <div className="font-mono-code text-2xl font-bold text-white">{scores.p2}</div>
        </div>
      </div>

      {/* Game Body */}
      <div className="flex flex-col items-center">{children}</div>
    </div>
  );
};
