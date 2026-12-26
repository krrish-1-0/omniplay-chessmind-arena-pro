import React, { useCallback, useState } from 'react';
import { TwoPlayerShell } from '../TwoPlayerShell';
import { use2PGame } from '../use2PGame';

/* ============================================================================
 * 1 & 2. CLASSIC NIM & MISERE NIM (1-3-5-7 Heaps)
 * ========================================================================== */
const NimEngine: React.FC<{ gameId: string; title: string; misere: boolean }> = ({
  gameId,
  title,
  misere,
}) => {
  const init = useCallback(() => [1, 3, 5, 7], []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame(gameId, init);
  const heaps = state.board;

  const takeFromHeap = (heapIdx: number, count: number) => {
    applyTurn((b, turn) => {
      if (b[heapIdx] < count || count <= 0) return null;
      const next = [...b];
      next[heapIdx] -= count;
      const allEmpty = next.every((n) => n === 0);
      const opp: 1 | 2 = turn === 1 ? 2 : 1;
      const winner = allEmpty ? (misere ? opp : turn) : null;
      return {
        nextBoard: next,
        nextTurn: opp,
        winner,
        winnerDetail: allEmpty
          ? misere
            ? `Player ${turn} took the last stone and lost!`
            : `Player ${turn} claimed the final stone!`
          : '',
      };
    });
  };

  return (
    <TwoPlayerShell
      title={title}
      rules={
        misere
          ? 'On your turn, click any stone in a heap to remove it AND all stones to its right (1 or more from a single row). Whoever is forced to take the VERY LAST stone LOSES!'
          : 'On your turn, click any stone in a heap to remove it AND all stones to its right (1 or more from a single row). Whoever takes the final stone WINS!'
      }
      p1Label="Player 1"
      p2Label="Player 2"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-lg p-5 rounded-3xl bg-[#161920] border border-white/[0.11] space-y-4">
        {heaps.map((count, hIdx) => (
          <div
            key={hIdx}
            className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#101216]/90 border border-white/[0.08]"
          >
            <span className="text-xs font-mono-code font-bold text-slate-400 w-16">
              Row {hIdx + 1} ({count})
            </span>
            <div className="flex flex-wrap gap-2 flex-1 justify-center">
              {Array.from({ length: count }).map((_, sIdx) => {
                const takeCount = count - sIdx;
                return (
                  <button
                    key={sIdx}
                    onClick={() => takeFromHeap(hIdx, takeCount)}
                    disabled={state.winner !== null}
                    title={`Take ${takeCount} from Row ${hIdx + 1}`}
                    className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-300 to-amber-600 border border-amber-100 hover:scale-110 hover:ring-2 hover:ring-rose-400 transition-all cursor-pointer shadow"
                  />
                );
              })}
              {count === 0 && <span className="text-xs text-slate-600 italic">Empty</span>}
            </div>
          </div>
        ))}
      </div>
    </TwoPlayerShell>
  );
};

export const ClassicNimGame: React.FC = () => (
  <NimEngine gameId="nim" title="Classic Nim (1-3-5-7)" misere={false} />
);
export const MisereNimGame: React.FC = () => (
  <NimEngine gameId="misere-nim" title="Misère Nim (1-3-5-7)" misere={true} />
);

/* ============================================================================
 * 3. WYTHOFF'S GAME (Two Piles: 7 and 11)
 * ========================================================================== */
export const WythoffGame: React.FC = () => {
  const init = useCallback(() => ({ a: 7, b: 11 }), []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('wythoff', init);
  const [amount, setAmount] = useState(1);
  const { a, b } = state.board;

  const playMove = (mode: 'a' | 'b' | 'both') => {
    applyTurn((prev, turn) => {
      if (mode === 'a' && prev.a < amount) return null;
      if (mode === 'b' && prev.b < amount) return null;
      if (mode === 'both' && (prev.a < amount || prev.b < amount)) return null;
      const next = {
        a: mode === 'b' ? prev.a : prev.a - amount,
        b: mode === 'a' ? prev.b : prev.b - amount,
      };
      const done = next.a === 0 && next.b === 0;
      return {
        nextBoard: next,
        nextTurn: turn === 1 ? 2 : 1,
        winner: done ? turn : null,
        winnerDetail: done ? 'Cleared both piles!' : '',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Wythoff's Game (7, 11)"
      rules="Choose an amount (1..max), then remove that amount from Pile A, Pile B, OR the EXACT SAME amount from BOTH piles simultaneously. Taking the last stone wins!"
      p1Label="Player 1"
      p2Label="Player 2"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-lg p-6 rounded-3xl bg-[#161920] border border-white/[0.11] space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-[#101216] border border-white/[0.08] text-center">
            <div className="text-xs text-slate-400 uppercase">Pile A</div>
            <div className="font-mono-code text-4xl font-extrabold text-amber-400 my-2">{a}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[#101216] border border-white/[0.08] text-center">
            <div className="text-xs text-slate-400 uppercase">Pile B</div>
            <div className="font-mono-code text-4xl font-extrabold text-sky-400 my-2">{b}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {Array.from({ length: Math.max(1, Math.max(a, b)) }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => setAmount(n)}
              className={`w-9 h-9 rounded-lg font-mono-code text-xs font-bold border cursor-pointer ${
                amount === n
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-[#101216] text-slate-300 border-white/[0.08]'
              }`}
            >
              {n}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => playMove('a')}
            disabled={state.winner !== null || a < amount}
            className="py-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs font-bold disabled:opacity-35 cursor-pointer"
          >
            Take {amount} from A
          </button>
          <button
            onClick={() => playMove('both')}
            disabled={state.winner !== null || a < amount || b < amount}
            className="py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold disabled:opacity-35 cursor-pointer"
          >
            Take {amount} from Both
          </button>
          <button
            onClick={() => playMove('b')}
            disabled={state.winner !== null || b < amount}
            className="py-2.5 rounded-xl bg-sky-500/20 border border-sky-500/40 text-sky-200 text-xs font-bold disabled:opacity-35 cursor-pointer"
          >
            Take {amount} from B
          </button>
        </div>
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 4. GRUNDY'S GAME (Split Pile 11 into Unequal Halves)
 * ========================================================================== */
export const GrundyGame: React.FC = () => {
  const init = useCallback(() => [11], []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('grundy', init);
  const piles = state.board;

  const splitPile = (idx: number, part1: number) => {
    applyTurn((b, turn) => {
      const size = b[idx];
      const part2 = size - part1;
      if (part1 <= 0 || part2 <= 0 || part1 === part2) return null;
      const next = [...b.slice(0, idx), part1, part2, ...b.slice(idx + 1)].sort((x, y) => y - x);
      const anyCanSplit = next.some((n) => n >= 3);
      return {
        nextBoard: next,
        nextTurn: turn === 1 ? 2 : 1,
        winner: anyCanSplit ? null : turn,
        winnerDetail: anyCanSplit ? '' : 'No piles can be split into unequal sizes anymore!',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Grundy's Split (Start: 11)"
      rules="On your turn, choose any pile of size 3+ and split it into TWO UNEQUAL non-empty piles (for example, 6 → 4 + 2, never 3 + 3). The last player able to make a split wins!"
      p1Label="Player 1"
      p2Label="Player 2"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-xl p-5 rounded-3xl bg-[#161920] border border-white/[0.11] space-y-3">
        {piles.map((size, idx) => {
          const splits: [number, number][] = [];
          for (let a = 1; a < size / 2; a++) {
            splits.push([a, size - a]);
          }
          return (
            <div
              key={`${idx}-${size}`}
              className="p-3.5 rounded-2xl bg-[#101216] border border-white/[0.08] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-lg bg-violet-500/20 border border-violet-400/40 font-mono-code font-bold text-violet-200">
                  Pile: {size}
                </span>
                {splits.length === 0 && (
                  <span className="text-xs text-slate-500">Locked (cannot split unequally)</span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {splits.map(([p1, p2]) => (
                  <button
                    key={`${p1}-${p2}`}
                    onClick={() => splitPile(idx, p1)}
                    disabled={state.winner !== null}
                    className="px-2.5 py-1.5 rounded-lg bg-[#1d212b] hover:bg-amber-500 hover:text-slate-950 text-xs font-mono-code font-bold text-slate-200 cursor-pointer transition-colors"
                  >
                    {p1} + {p2}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 5. KAYLES (13 Bowling Pins: Knock 1 or 2 Adjacent Pins)
 * ========================================================================== */
export const KaylesGame: React.FC = () => {
  const init = useCallback(() => Array(13).fill(true) as boolean[], []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('kayles', init);
  const pins = state.board;

  const knock = (idx: number, twoAdjacent: boolean) => {
    applyTurn((b, turn) => {
      if (!b[idx]) return null;
      if (twoAdjacent && (idx + 1 >= b.length || !b[idx + 1])) return null;
      const next = [...b];
      next[idx] = false;
      if (twoAdjacent) next[idx + 1] = false;
      const empty = next.every((v) => !v);
      return {
        nextBoard: next,
        nextTurn: turn === 1 ? 2 : 1,
        winner: empty ? turn : null,
        winnerDetail: empty ? 'Knocked down the final pin!' : '',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Kayles (13 Pins)"
      rules="Knock down either 1 standing pin OR 2 adjacent standing pins (click the gap button between two pins). Whoever knocks down the very last pin wins!"
      p1Label="Player 1"
      p2Label="Player 2"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-2xl p-6 rounded-3xl bg-[#161920] border border-white/[0.11] flex flex-wrap items-center justify-center gap-1.5">
        {pins.map((standing, i) => (
          <React.Fragment key={i}>
            <button
              onClick={() => knock(i, false)}
              disabled={!standing || state.winner !== null}
              className={`w-9 h-16 rounded-full border flex flex-col items-center justify-center font-mono-code text-xs font-bold transition-all ${
                standing
                  ? 'bg-gradient-to-b from-slate-100 to-slate-300 border-white text-slate-900 hover:bg-amber-300 cursor-pointer shadow'
                  : 'bg-slate-950/30 border-white/[0.08] text-slate-700 opacity-30 cursor-default'
              }`}
              title={`Knock pin #${i + 1}`}
            >
              {i + 1}
            </button>
            {i < pins.length - 1 && (
              <button
                onClick={() => knock(i, true)}
                disabled={!standing || !pins[i + 1] || state.winner !== null}
                className={`px-1 py-2 rounded-md text-[10px] font-bold border transition-all ${
                  standing && pins[i + 1] && state.winner === null
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 cursor-pointer'
                    : 'opacity-15 border-transparent cursor-default'
                }`}
                title={`Knock pins #${i + 1} & #${i + 2}`}
              >
                2
              </button>
            )}
          </React.Fragment>
        ))}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 6 & 7. RACE TO 21 (Add 1..3) & RACE TO 100 (Add 1..10)
 * ========================================================================== */
const TargetAddGame: React.FC<{
  gameId: string;
  title: string;
  target: number;
  maxStep: number;
}> = ({ gameId, title, target, maxStep }) => {
  const init = useCallback(() => ({ total: 0, log: [] as { p: 1 | 2; add: number; sum: number }[] }), []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame(gameId, init);
  const { total, log } = state.board;

  const addValue = (n: number) => {
    applyTurn((b, turn) => {
      if (b.total + n > target) return null;
      const nextTotal = b.total + n;
      const nextLog = [...b.log, { p: turn, add: n, sum: nextTotal }];
      return {
        nextBoard: { total: nextTotal, log: nextLog },
        nextTurn: turn === 1 ? 2 : 1,
        winner: nextTotal === target ? turn : null,
        winnerDetail: nextTotal === target ? `Reached exactly ${target}!` : '',
      };
    });
  };

  return (
    <TwoPlayerShell
      title={title}
      rules={`Starting from 0, take turns adding between 1 and ${maxStep} to the shared total without exceeding ${target}. Whoever hits ${target} wins!`}
      p1Label="Player 1"
      p2Label="Player 2"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-lg p-6 rounded-3xl bg-[#161920] border border-white/[0.11] space-y-5 text-center">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400">Shared Total / {target}</div>
          <div className="font-mono-code text-5xl font-extrabold text-amber-400 my-2">{total}</div>
          <div className="w-full h-3 rounded-full bg-[#101216] overflow-hidden border border-white/[0.08]">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
              style={{ width: `${(total / target) * 100}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {Array.from({ length: maxStep }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => addValue(n)}
              disabled={state.winner !== null || total + n > target}
              className="w-12 h-12 rounded-xl bg-[#101216] border border-white/[0.11] hover:border-amber-400 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-30 font-mono-code text-base font-bold text-white cursor-pointer transition-all"
            >
              +{n}
            </button>
          ))}
        </div>

        {log.length > 0 && (
          <div className="flex flex-wrap gap-1.5 justify-center pt-2 border-t border-white/[0.08] max-h-28 overflow-y-auto">
            {log.map((entry, i) => (
              <span
                key={i}
                className={`px-2 py-0.5 rounded text-[11px] font-mono-code ${
                  entry.p === 1 ? 'bg-amber-500/15 text-amber-300' : 'bg-sky-500/15 text-sky-300'
                }`}
              >
                P{entry.p}: +{entry.add}→{entry.sum}
              </span>
            ))}
          </div>
        )}
      </div>
    </TwoPlayerShell>
  );
};

export const Sub21Game: React.FC = () => (
  <TargetAddGame gameId="sub-21" title="Race to 21 (Add 1–3)" target={21} maxStep={3} />
);
export const Race100Game: React.FC = () => (
  <TargetAddGame gameId="race-100" title="Race to 100 (Add 1–10)" target={100} maxStep={10} />
);

/* ============================================================================
 * 8. 31-CARD TRICK (Shared Pool of Cards 1..6, 4 copies each)
 * ========================================================================== */
export const Sum31Game: React.FC = () => {
  const init = useCallback(() => ({ total: 0, counts: [4, 4, 4, 4, 4, 4] }), []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('sum-31', init);
  const { total, counts } = state.board;

  const pickCard = (val: number) => {
    applyTurn((b, turn) => {
      const idx = val - 1;
      if (b.counts[idx] <= 0 || b.total + val > 31) return null;
      const nextCounts = [...b.counts];
      nextCounts[idx] -= 1;
      const nextTotal = b.total + val;
      const oppCanPlay = nextCounts.some((cnt, i) => cnt > 0 && nextTotal + (i + 1) <= 31);
      return {
        nextBoard: { total: nextTotal, counts: nextCounts },
        nextTurn: turn === 1 ? 2 : 1,
        winner: oppCanPlay ? null : turn,
        winnerDetail: oppCanPlay ? '' : `Reached ${nextTotal}; opponent cannot play without exceeding 31!`,
      };
    });
  };

  return (
    <TwoPlayerShell
      title="31-Card Trick"
      rules="There are 4 cards of each rank 1–6. Take turns adding one available card to the running total without going over 31. The last player able to make a legal play wins!"
      p1Label="Player 1"
      p2Label="Player 2"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-lg p-6 rounded-3xl bg-[#161920] border border-white/[0.11] space-y-5 text-center">
        <div>
          <div className="text-xs uppercase text-slate-400">Running Sum / 31</div>
          <div className="font-mono-code text-5xl font-extrabold text-rose-400 mt-1">{total}</div>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {counts.map((left, idx) => {
            const val = idx + 1;
            const legal = state.winner === null && left > 0 && total + val <= 31;
            return (
              <button
                key={val}
                onClick={() => pickCard(val)}
                disabled={!legal}
                className="p-3 rounded-2xl bg-[#101216] border border-white/[0.11] hover:border-rose-400 hover:-translate-y-0.5 disabled:opacity-30 flex flex-col items-center cursor-pointer transition-all"
              >
                <span className="font-display text-2xl font-bold text-white">{val}</span>
                <span className="text-[10px] font-mono-code text-slate-400 mt-1">{left} left</span>
              </button>
            );
          })}
        </div>
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 9. EUCLID'S GAME (Subtract Multiples of Smaller from Larger)
 * ========================================================================== */
export const EuclidGame: React.FC = () => {
  const init = useCallback(() => ({ a: 55, b: 34 }), []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('euclid', init);
  const { a, b } = state.board;

  const large = Math.max(a, b);
  const small = Math.min(a, b);
  const maxK = small > 0 ? Math.floor(large / small) : 0;

  const subtractK = (k: number) => {
    applyTurn((prev, turn) => {
      const hi = Math.max(prev.a, prev.b);
      const lo = Math.min(prev.a, prev.b);
      if (lo === 0 || k < 1 || k * lo > hi) return null;
      const rem = hi - k * lo;
      return {
        nextBoard: { a: lo, b: rem },
        nextTurn: turn === 1 ? 2 : 1,
        winner: rem === 0 ? turn : null,
        winnerDetail: rem === 0 ? 'Reduced a number cleanly to 0!' : '',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Euclid's Game"
      rules="Start with (55, 34). On your turn, subtract ANY positive multiple (k × smaller) from the larger number without going negative. Reaching 0 wins!"
      p1Label="Player 1"
      p2Label="Player 2"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-md p-6 rounded-3xl bg-[#161920] border border-white/[0.11] space-y-5 text-center">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-[#101216] border border-white/[0.08]">
            <div className="text-xs text-slate-400">Larger</div>
            <div className="font-mono-code text-4xl font-bold text-violet-300 mt-1">{large}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[#101216] border border-white/[0.08]">
            <div className="text-xs text-slate-400">Smaller</div>
            <div className="font-mono-code text-4xl font-bold text-amber-300 mt-1">{small}</div>
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {Array.from({ length: maxK }, (_, i) => i + 1).map((k) => (
            <button
              key={k}
              onClick={() => subtractK(k)}
              disabled={state.winner !== null}
              className="px-3.5 py-2 rounded-xl bg-[#101216] border border-white/[0.11] hover:border-violet-400 hover:bg-violet-500/20 text-xs font-mono-code font-bold text-white cursor-pointer"
            >
              − {k}×{small} (= {large - k * small})
            </button>
          ))}
        </div>
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 10. CRAM (6x6 Impartial Domino Placement)
 * ========================================================================== */
function hasAnyCramMove(grid: (1 | 2 | null)[][]): boolean {
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if (grid[r][c] !== null) continue;
      if (c + 1 < 6 && grid[r][c + 1] === null) return true;
      if (r + 1 < 6 && grid[r + 1][c] === null) return true;
    }
  }
  return false;
}

export const CramGame: React.FC = () => {
  const init = useCallback(
    () => Array.from({ length: 6 }, () => Array<1 | 2 | null>(6).fill(null)),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('cram', init);
  const [orient, setOrient] = useState<'H' | 'V'>('H');
  const grid = state.board;

  const placeDomino = (r: number, c: number) => {
    applyTurn((b, turn) => {
      const r2 = orient === 'V' ? r + 1 : r;
      const c2 = orient === 'H' ? c + 1 : c;
      if (r2 >= 6 || c2 >= 6 || b[r][c] !== null || b[r2][c2] !== null) return null;
      const next = b.map((row) => [...row]);
      next[r][c] = turn;
      next[r2][c2] = turn;
      const oppCanPlay = hasAnyCramMove(next);
      return {
        nextBoard: next,
        nextTurn: turn === 1 ? 2 : 1,
        winner: oppCanPlay ? null : turn,
        winnerDetail: oppCanPlay ? '' : 'No space for any 1×2 domino remains!',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Cram (6×6 Dominoes)"
      rules="Choose Horizontal (1×2) or Vertical (2×1) domino orientation and click the top/left anchor square to place it. The last player able to place a domino wins!"
      p1Label="Player 1"
      p2Label="Player 2"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      extraControls={
        <div className="inline-flex rounded-xl bg-[#101216] p-1 border border-white/[0.08]">
          {(['H', 'V'] as const).map((o) => (
            <button
              key={o}
              onClick={() => setOrient(o)}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                orient === o ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
              }`}
            >
              {o === 'H' ? 'Horizontal 1×2' : 'Vertical 2×1'}
            </button>
          ))}
        </div>
      }
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-[400px] aspect-square grid grid-cols-6 gap-1.5 p-3 rounded-3xl bg-[#161920] border border-white/[0.11]">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const r2 = orient === 'V' ? r + 1 : r;
            const c2 = orient === 'H' ? c + 1 : c;
            const legal =
              state.winner === null &&
              r2 < 6 &&
              c2 < 6 &&
              cell === null &&
              grid[r2][c2] === null;

            return (
              <button
                key={`${r}-${c}`}
                onClick={() => placeDomino(r, c)}
                disabled={!legal}
                className={`rounded-xl border transition-all ${
                  cell === 1
                    ? 'bg-amber-500/80 border-amber-300'
                    : cell === 2
                    ? 'bg-sky-500/80 border-sky-300'
                    : legal
                    ? 'bg-[#101216] border-white/[0.11] hover:border-emerald-400 hover:bg-emerald-500/20 cursor-pointer'
                    : 'bg-[#101216]/70 border-slate-800/60 cursor-default'
                }`}
              />
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};
