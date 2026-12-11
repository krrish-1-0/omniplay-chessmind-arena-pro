import React, { useMemo, useState } from 'react';
import { HelpCircle, RotateCcw, Sparkles, Trophy, Undo2, Users } from 'lucide-react';
import { sound } from '../../utils/sound';
import { useSyncedState } from '../../utils/syncedStorage';

// Indices 0..5 = Player 1 (bottom L->R), 6 = P1 Store,
// 7..12 = Player 2 (top R->L), 13 = P2 Store.
const INITIAL_PITS = (): number[] => [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0];

interface MancalaSnapshot {
  pits: number[];
  turn: 1 | 2;
  lastPit: number | null;
  statusBanner: string | null;
}

interface MancalaSyncedState {
  pits: number[];
  turn: 1 | 2;
  lastPit: number | null;
  sownTrail: number[];
  statusBanner: string | null;
  snapshots: MancalaSnapshot[];
  scores: { p1: number; p2: number; draws: number };
  scoredThisRound: boolean;
}

const DEFAULT_MANCALA_STATE = (): MancalaSyncedState => ({
  pits: INITIAL_PITS(),
  turn: 1,
  lastPit: null,
  sownTrail: [],
  statusBanner: null,
  snapshots: [],
  scores: { p1: 0, p2: 0, draws: 0 },
  scoredThisRound: false,
});

function isValidMancalaState(candidate: unknown): candidate is MancalaSyncedState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  if (!Array.isArray(obj.pits) || obj.pits.length !== 14) return false;
  if (obj.turn !== 1 && obj.turn !== 2) return false;
  if (!Array.isArray(obj.snapshots)) return false;
  if (!obj.scores || typeof obj.scores !== 'object') return false;
  if (typeof obj.scoredThisRound !== 'boolean') return false;
  return true;
}

function isSideEmpty(pits: number[], player: 1 | 2): boolean {
  const start = player === 1 ? 0 : 7;
  for (let i = start; i < start + 6; i++) {
    if (pits[i] > 0) return false;
  }
  return true;
}

export const MancalaGame: React.FC = () => {
  const { state, setSyncedState } = useSyncedState<MancalaSyncedState>(
    'cma:mancala:v1',
    DEFAULT_MANCALA_STATE,
    isValidMancalaState
  );

  const { pits, turn, lastPit, sownTrail, statusBanner, snapshots, scores } = state;
  const [showRules, setShowRules] = useState(false);

  const isGameOver = useMemo(
    () => isSideEmpty(pits, 1) && isSideEmpty(pits, 2),
    [pits]
  );

  const winnerText = useMemo(() => {
    if (!isGameOver) return null;
    if (pits[6] > pits[13]) return 'Player 1 (Amber) Wins!';
    if (pits[13] > pits[6]) return 'Player 2 (Sky) Wins!';
    return 'Exact 24–24 Draw!';
  }, [isGameOver, pits]);

  const sowFromPit = (pitIndex: number) => {
    if (isGameOver) return;
    if (turn === 1 && (pitIndex < 0 || pitIndex > 5)) return;
    if (turn === 2 && (pitIndex < 7 || pitIndex > 12)) return;
    if (pits[pitIndex] === 0) return;

    let endedRound = false;

    setSyncedState((prev) => {
      if (prev.turn === 1 && (pitIndex < 0 || pitIndex > 5)) return prev;
      if (prev.turn === 2 && (pitIndex < 7 || pitIndex > 12)) return prev;
      const seeds = prev.pits[pitIndex];
      if (seeds === 0) return prev;

      const nextPits = [...prev.pits];
      nextPits[pitIndex] = 0;

      const oppStore = prev.turn === 1 ? 13 : 6;
      const ownStore = prev.turn === 1 ? 6 : 13;
      const trail: number[] = [];

      let idx = pitIndex;
      for (let s = 0; s < seeds; s++) {
        idx = (idx + 1) % 14;
        if (idx === oppStore) {
          idx = (idx + 1) % 14;
        }
        nextPits[idx] += 1;
        trail.push(idx);
      }

      let nextTurn: 1 | 2 = prev.turn === 1 ? 2 : 1;
      let banner: string | null = null;

      // Extra turn if last seed lands in own store
      if (idx === ownStore) {
        nextTurn = prev.turn;
        banner = `Player ${prev.turn} landed in Store — Free Extra Turn!`;
      } else {
        // Capture if last seed lands in an empty pit on own side & opposite pit has seeds
        const landedOnOwnSide =
          prev.turn === 1 ? idx >= 0 && idx <= 5 : idx >= 7 && idx <= 12;
        if (landedOnOwnSide && nextPits[idx] === 1) {
          const oppositeIdx = 12 - idx;
          if (nextPits[oppositeIdx] > 0) {
            const captured = nextPits[oppositeIdx] + nextPits[idx];
            nextPits[ownStore] += captured;
            nextPits[oppositeIdx] = 0;
            nextPits[idx] = 0;
            banner = `Capture! Player ${prev.turn} sweeps +${captured} seeds!`;
          }
        }
      }

      // Check end-of-game sweep
      let nextScores = prev.scores;
      let nextScored = prev.scoredThisRound;
      if (isSideEmpty(nextPits, 1) || isSideEmpty(nextPits, 2)) {
        for (let i = 0; i <= 5; i++) {
          nextPits[6] += nextPits[i];
          nextPits[i] = 0;
        }
        for (let i = 7; i <= 12; i++) {
          nextPits[13] += nextPits[i];
          nextPits[i] = 0;
        }
        endedRound = true;
        if (!prev.scoredThisRound) {
          nextScored = true;
          if (nextPits[6] > nextPits[13]) {
            nextScores = { ...prev.scores, p1: prev.scores.p1 + 1 };
          } else if (nextPits[13] > nextPits[6]) {
            nextScores = { ...prev.scores, p2: prev.scores.p2 + 1 };
          } else {
            nextScores = { ...prev.scores, draws: prev.scores.draws + 1 };
          }
        }
      }

      return {
        pits: nextPits,
        turn: nextTurn,
        lastPit: idx,
        sownTrail: trail,
        statusBanner: banner,
        snapshots: [
          ...prev.snapshots,
          {
            pits: prev.pits,
            turn: prev.turn,
            lastPit: prev.lastPit,
            statusBanner: prev.statusBanner,
          },
        ],
        scores: nextScores,
        scoredThisRound: nextScored,
      };
    });

    sound.playMove();
    if (endedRound) {
      sound.playGameOver();
    }
  };

  const resetRound = () => {
    setSyncedState((prev) => ({
      ...prev,
      pits: INITIAL_PITS(),
      turn: 1,
      lastPit: null,
      sownTrail: [],
      statusBanner: null,
      snapshots: [],
      scoredThisRound: false,
    }));
  };

  const handleUndo = () => {
    if (snapshots.length === 0) return;
    setSyncedState((prev) => {
      if (prev.snapshots.length === 0) return prev;
      const target = prev.snapshots[prev.snapshots.length - 1];
      return {
        ...prev,
        pits: target.pits,
        turn: target.turn,
        lastPit: target.lastPit,
        sownTrail: [],
        statusBanner: target.statusBanner,
        snapshots: prev.snapshots.slice(0, -1),
        scoredThisRound: false,
      };
    });
  };

  const renderSeeds = (count: number, owner: 1 | 2) => {
    const shown = Math.min(count, 12);
    return (
      <div className="flex flex-wrap items-center justify-center gap-1 max-w-[54px] min-h-[26px]">
        {Array.from({ length: shown }).map((_, i) => (
          <span
            key={i}
            className={`w-2 h-2 rounded-full shadow-sm ${
              owner === 1
                ? 'bg-gradient-to-br from-amber-200 to-amber-500'
                : 'bg-gradient-to-br from-sky-200 to-sky-500'
            }`}
          />
        ))}
      </div>
    );
  };

  // Top row displays P2 pits right-to-left: 12, 11, 10, 9, 8, 7
  const topRowIndices = [12, 11, 10, 9, 8, 7];
  // Bottom row displays P1 pits left-to-right: 0, 1, 2, 3, 4, 5
  const bottomRowIndices = [0, 1, 2, 3, 4, 5];

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 p-3 rounded-2xl bg-slate-900/70 border border-slate-800">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-300">
          <Users className="w-3.5 h-3.5" />
          <span>Mancala (Kalah) • 2-Player Only Mind Duel</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowRules((r) => !r)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-950 border border-slate-800 text-slate-300 hover:border-amber-500/40 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
            How to Play
          </button>
          <button
            onClick={handleUndo}
            disabled={snapshots.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
          <button
            onClick={resetRound}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Round
          </button>
        </div>
      </div>

      {showRules && (
        <div className="mb-5 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p className="font-display font-bold text-amber-300 mb-1">
            Mancala (Kalah) — Calculation &amp; Capture
          </p>
          Pick any non-empty pit on your row to sow all seeds counter-clockwise (skipping your
          opponent&apos;s Store). <strong>Free Turn:</strong> land your last seed in your own Store
          to move again immediately! <strong>Capture:</strong> land your last seed in an empty pit
          on your side to sweep both it and the opposite opponent pit into your Store.
        </div>
      )}

      {/* Scoreboard & Turn Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        <div
          className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
            !isGameOver && turn === 1
              ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.15)]'
              : 'bg-slate-900/70 border-slate-800'
          }`}
        >
          <div>
            <div className="text-[11px] uppercase tracking-wider text-amber-300 font-bold">
              Player 1 (Bottom Row)
            </div>
            <div className="text-xs text-slate-400">Wins: {scores.p1}</div>
          </div>
          <div className="font-mono-code text-2xl font-bold text-white">{pits[6]}</div>
        </div>

        <div className="p-3.5 rounded-2xl border bg-slate-900/80 border-slate-800 flex flex-col items-center justify-center text-center">
          {winnerText ? (
            <>
              <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase">
                <Trophy className="w-4 h-4" />
                Game Complete
              </div>
              <div className="font-display text-base font-bold text-white mt-0.5">
                {winnerText}
              </div>
            </>
          ) : (
            <>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Player {turn}&apos;s Turn ({turn === 1 ? 'Bottom' : 'Top'})
              </div>
              {statusBanner && (
                <div className="text-xs font-medium text-amber-300 mt-1">{statusBanner}</div>
              )}
            </>
          )}
        </div>

        <div
          className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
            !isGameOver && turn === 2
              ? 'bg-sky-500/15 border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.15)]'
              : 'bg-slate-900/70 border-slate-800'
          }`}
        >
          <div>
            <div className="text-[11px] uppercase tracking-wider text-sky-300 font-bold">
              Player 2 (Top Row)
            </div>
            <div className="text-xs text-slate-400">Wins: {scores.p2} • Draws: {scores.draws}</div>
          </div>
          <div className="font-mono-code text-2xl font-bold text-white">{pits[13]}</div>
        </div>
      </div>

      {/* Mancala Wooden Board */}
      <div className="p-4 sm:p-6 rounded-3xl bg-gradient-to-br from-[#2a1b10] via-[#1b120b] to-slate-950 border border-amber-800/40 shadow-[0_28px_70px_rgba(0,0,0,0.8)]">
        <div className="grid grid-cols-[76px_1fr_76px] sm:grid-cols-[100px_1fr_100px] gap-3 sm:gap-5 items-stretch">
          {/* Player 2 Store (Left Bank, index 13) */}
          <div
            className={`rounded-2xl p-3 flex flex-col items-center justify-between border transition-all ${
              lastPit === 13
                ? 'bg-sky-500/20 border-sky-400 ring-2 ring-sky-400/50'
                : 'bg-slate-950/75 border-sky-500/30'
            }`}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300 text-center">
              P2 Store
            </span>
            {renderSeeds(pits[13], 2)}
            <span className="font-mono-code text-2xl font-bold text-sky-200">{pits[13]}</span>
          </div>

          {/* Center 2x6 Pits */}
          <div className="flex flex-col gap-3 sm:gap-4">
            {/* Player 2 Row (Top: 12 -> 7) */}
            <div className="grid grid-cols-6 gap-2 sm:gap-3">
              {topRowIndices.map((pitIdx) => {
                const count = pits[pitIdx];
                const canPlay = !isGameOver && turn === 2 && count > 0;
                const isLast = lastPit === pitIdx;
                const inTrail = sownTrail.includes(pitIdx);

                return (
                  <button
                    key={pitIdx}
                    onClick={() => sowFromPit(pitIdx)}
                    disabled={!canPlay}
                    className={`aspect-square rounded-2xl p-2 flex flex-col items-center justify-between border transition-all ${
                      isLast
                        ? 'bg-sky-500/25 border-sky-400 ring-2 ring-sky-400/50'
                        : inTrail
                        ? 'bg-sky-900/35 border-sky-500/50'
                        : canPlay
                        ? 'bg-slate-900/90 border-sky-500/40 hover:border-sky-300 hover:bg-sky-500/15 hover:-translate-y-0.5 cursor-pointer'
                        : 'bg-slate-950/70 border-slate-800/80 opacity-75 cursor-default'
                    }`}
                    aria-label={`Player 2 Pit ${13 - pitIdx}: ${count} seeds`}
                  >
                    <span className="font-mono-code text-sm sm:text-base font-bold text-sky-200">
                      {count}
                    </span>
                    {renderSeeds(count, 2)}
                  </button>
                );
              })}
            </div>

            {/* Player 1 Row (Bottom: 0 -> 5) */}
            <div className="grid grid-cols-6 gap-2 sm:gap-3">
              {bottomRowIndices.map((pitIdx) => {
                const count = pits[pitIdx];
                const canPlay = !isGameOver && turn === 1 && count > 0;
                const isLast = lastPit === pitIdx;
                const inTrail = sownTrail.includes(pitIdx);

                return (
                  <button
                    key={pitIdx}
                    onClick={() => sowFromPit(pitIdx)}
                    disabled={!canPlay}
                    className={`aspect-square rounded-2xl p-2 flex flex-col items-center justify-between border transition-all ${
                      isLast
                        ? 'bg-amber-500/25 border-amber-400 ring-2 ring-amber-400/50'
                        : inTrail
                        ? 'bg-amber-900/35 border-amber-500/50'
                        : canPlay
                        ? 'bg-slate-900/90 border-amber-500/40 hover:border-amber-300 hover:bg-amber-500/15 hover:-translate-y-0.5 cursor-pointer'
                        : 'bg-slate-950/70 border-slate-800/80 opacity-75 cursor-default'
                    }`}
                    aria-label={`Player 1 Pit ${pitIdx + 1}: ${count} seeds`}
                  >
                    {renderSeeds(count, 1)}
                    <span className="font-mono-code text-sm sm:text-base font-bold text-amber-200">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Player 1 Store (Right Bank, index 6) */}
          <div
            className={`rounded-2xl p-3 flex flex-col items-center justify-between border transition-all ${
              lastPit === 6
                ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/50'
                : 'bg-slate-950/75 border-amber-500/30'
            }`}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 text-center">
              P1 Store
            </span>
            {renderSeeds(pits[6], 1)}
            <span className="font-mono-code text-2xl font-bold text-amber-200">{pits[6]}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
