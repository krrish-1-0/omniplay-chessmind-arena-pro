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
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 p-2.5 rounded-xl bg-[#161920] border border-white/[0.08]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#d99b43]/12 border border-[#d99b43]/30 text-xs font-semibold text-[#d99b43]">
            <Users className="w-3.5 h-3.5" />
            <span>{title} · 2-Player Only</span>
          </div>
          {subtitle && <span className="text-xs text-[#8b93a4] hidden sm:inline">{subtitle}</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {extraControls}
          <button
            onClick={() => setShowRules((r) => !r)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#101216] border border-white/[0.08] text-slate-300 hover:border-amber-500/40 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
            Rules
          </button>
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#1d212b] hover:bg-[#2a3040] disabled:opacity-40 text-slate-100 cursor-pointer"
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
          className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
            winner === null && activeTurn === 1
              ? 'bg-[#d99b43]/12 border-[#d99b43]/60'
              : 'bg-[#161920] border-white/[0.08]'
          }`}
        >
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#d99b43] font-semibold">
              {p1Label}
            </div>
            <div className="text-[11px] text-[#8b93a4]">Player 1</div>
          </div>
          <div className="font-mono-code text-2xl font-semibold text-[#eef0f4]">{scores.p1}</div>
        </div>

        <div className="p-3 rounded-xl border bg-[#161920] border-white/[0.08] flex flex-col items-center justify-center text-center">
          {winner !== null ? (
            <>
              <div className="inline-flex items-center gap-1.5 text-[#d99b43] text-xs font-semibold uppercase">
                <Trophy className="w-4 h-4" />
                {winner === 'draw' ? 'Draw Game' : winner === 1 ? `${p1Label} Wins!` : `${p2Label} Wins!`}
              </div>
              {winnerDetail && (
                <div className="text-xs text-[#8b93a4] mt-0.5">{winnerDetail}</div>
              )}
            </>
          ) : (
            <>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#eef0f4]">
                <Sparkles className="w-3.5 h-3.5 text-[#d99b43]" />
                {activeTurn === 1 ? `${p1Label}'s Turn` : `${p2Label}'s Turn`}
              </div>
              {statusNote && (
                <div className="text-xs font-medium text-[#d99b43] mt-0.5">{statusNote}</div>
              )}
            </>
          )}
        </div>

        <div
          className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
            winner === null && activeTurn === 2
              ? 'bg-[#4f8cff]/12 border-[#4f8cff]/60'
              : 'bg-[#161920] border-white/[0.08]'
          }`}
        >
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#7aa8ff] font-semibold">
              {p2Label}
            </div>
            <div className="text-[11px] text-[#8b93a4]">Player 2 · Draws: {scores.draws}</div>
          </div>
          <div className="font-mono-code text-2xl font-semibold text-[#eef0f4]">{scores.p2}</div>
        </div>
      </div>

      {/* Game Body */}
      <div className="flex flex-col items-center">{children}</div>
    </div>
  );
};
