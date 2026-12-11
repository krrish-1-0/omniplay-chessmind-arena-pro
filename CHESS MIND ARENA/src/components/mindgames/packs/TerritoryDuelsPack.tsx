import React, { useCallback, useState } from 'react';
import { TwoPlayerShell } from '../TwoPlayerShell';
import { use2PGame } from '../use2PGame';

/* ============================================================================
 * 1. ISOLA (7x7 Move 1 Step + Destroy Square)
 * ========================================================================== */
interface IsolaState {
  destroyed: boolean[][];
  p1: [number, number];
  p2: [number, number];
  phase: 'move' | 'destroy';
}

function getIsolaMoves(b: IsolaState, pl: 1 | 2): [number, number][] {
  const [pr, pc] = pl === 1 ? b.p1 : b.p2;
  const [or, oc] = pl === 1 ? b.p2 : b.p1;
  const out: [number, number][] = [];
  for (const [dr, dc] of [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]) {
    const nr = pr + dr;
    const nc = pc + dc;
    if (nr >= 0 && nr < 7 && nc >= 0 && nc < 7 && !b.destroyed[nr][nc] && !(nr === or && nc === oc)) {
      out.push([nr, nc]);
    }
  }
  return out;
}

export const IsolaGame: React.FC = () => {
  const init = useCallback(
    (): IsolaState => ({
      destroyed: Array.from({ length: 7 }, () => Array(7).fill(false) as boolean[]),
      p1: [6, 3],
      p2: [0, 3],
      phase: 'move',
    }),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('isola', init);
  const b = state.board;
  const validMoves = new Set(
    b.phase === 'move' ? getIsolaMoves(b, state.turn).map(([r, c]) => `${r},${c}`) : []
  );

  const handleCell = (r: number, c: number) => {
    if (state.winner !== null) return;
    if (b.phase === 'move') {
      if (!validMoves.has(`${r},${c}`)) return;
      applyTurn((prev, turn) => ({
        nextBoard: {
          ...prev,
          p1: turn === 1 ? [r, c] : prev.p1,
          p2: turn === 2 ? [r, c] : prev.p2,
          phase: 'destroy',
        },
        nextTurn: turn,
        statusNote: 'Now click any empty square to shatter it!',
      }));
    } else {
      const isOccupied = (b.p1[0] === r && b.p1[1] === c) || (b.p2[0] === r && b.p2[1] === c);
      if (isOccupied || b.destroyed[r][c]) return;
      applyTurn((prev, turn) => {
        const nextDest = prev.destroyed.map((row) => [...row]);
        nextDest[r][c] = true;
        const nextState: IsolaState = { ...prev, destroyed: nextDest, phase: 'move' };
        const opp: 1 | 2 = turn === 1 ? 2 : 1;
        const oppCanMove = getIsolaMoves(nextState, opp).length > 0;
        return {
          nextBoard: nextState,
          nextTurn: opp,
          winner: oppCanMove ? null : turn,
          winnerDetail: oppCanMove ? '' : 'Opponent is completely marooned!',
          soundType: 'flip',
        };
      });
    }
  };

  return (
    <TwoPlayerShell
      title="Isola (7×7 Trap)"
      rules="Each turn has 2 steps: (1) Move your pawn 1 square in any direction (including diagonals), then (2) Click any empty square to shatter it permanently. Maroon your opponent with 0 moves to win!"
      p1Label="Amber"
      p2Label="Sky"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={
        b.phase === 'move'
          ? 'Step 1: Move your pawn to a highlighted adjacent square'
          : 'Step 2: Shatter any empty square on the grid'
      }
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-[440px] aspect-square grid grid-cols-7 gap-1.5 p-3 rounded-3xl bg-slate-900 border border-slate-700">
        {b.destroyed.map((row, r) =>
          row.map((dead, c) => {
            const isP1 = b.p1[0] === r && b.p1[1] === c;
            const isP2 = b.p2[0] === r && b.p2[1] === c;
            const isMove = validMoves.has(`${r},${c}`);
            const canShatter = b.phase === 'destroy' && !dead && !isP1 && !isP2;

            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                disabled={state.winner !== null || (!isMove && !canShatter)}
                className={`rounded-xl border flex items-center justify-center transition-all ${
                  dead
                    ? 'bg-slate-950/20 border-slate-900 opacity-20 cursor-default'
                    : isMove
                    ? 'bg-emerald-500/20 border-emerald-400 cursor-pointer'
                    : canShatter
                    ? 'bg-slate-950 border-slate-800 hover:border-rose-400 hover:bg-rose-500/15 cursor-pointer'
                    : 'bg-slate-950 border-slate-800 cursor-default'
                }`}
              >
                {isP1 && <span className="w-7 h-7 rounded-full bg-amber-400 border-2 border-white shadow" />}
                {isP2 && <span className="w-7 h-7 rounded-full bg-sky-400 border-2 border-white shadow" />}
                {isMove && <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />}
              </button>
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 2. AMAZONS (6x6 Mini Queen Move + Arrow Shot)
 * ========================================================================== */
type AmazonCell = 1 | 2 | 'X' | null;
interface AmazonsState {
  grid: AmazonCell[][];
  phase: 'move' | 'shoot';
  shooter: [number, number] | null;
}

function initAmazons(): AmazonsState {
  const grid: AmazonCell[][] = Array.from({ length: 6 }, () => Array<AmazonCell>(6).fill(null));
  grid[0][1] = 2;
  grid[0][4] = 2;
  grid[5][1] = 1;
  grid[5][4] = 1;
  return { grid, phase: 'move', shooter: null };
}

function getQueenRays(grid: AmazonCell[][], r: number, c: number): [number, number][] {
  const out: [number, number][] = [];
  for (const [dr, dc] of [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]) {
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 6 && nc >= 0 && nc < 6 && grid[nr][nc] === null) {
      out.push([nr, nc]);
      nr += dr;
      nc += dc;
    }
  }
  return out;
}

function hasAnyAmazonMove(grid: AmazonCell[][], pl: 1 | 2): boolean {
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if (grid[r][c] === pl && getQueenRays(grid, r, c).length > 0) return true;
    }
  }
  return false;
}

export const AmazonsGame: React.FC = () => {
  const init = useCallback(initAmazons, []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('amazons', init);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const { grid, phase, shooter } = state.board;

  const activeOrigin = phase === 'shoot' ? shooter : selected;
  const rays = new Set(
    activeOrigin ? getQueenRays(grid, activeOrigin[0], activeOrigin[1]).map(([r, c]) => `${r},${c}`) : []
  );

  const handleCell = (r: number, c: number) => {
    if (state.winner !== null) return;
    if (phase === 'shoot') {
      if (!rays.has(`${r},${c}`)) return;
      applyTurn((b, turn) => {
        const next = b.grid.map((row) => [...row]);
        next[r][c] = 'X';
        const opp: 1 | 2 = turn === 1 ? 2 : 1;
        const oppAlive = hasAnyAmazonMove(next, opp);
        return {
          nextBoard: { grid: next, phase: 'move', shooter: null },
          nextTurn: opp,
          winner: oppAlive ? null : turn,
          winnerDetail: oppAlive ? '' : 'Opponent Amazons are completely boxed in!',
          soundType: 'flip',
        };
      });
      return;
    }

    if (selected && rays.has(`${r},${c}`)) {
      const [sr, sc] = selected;
      setSelected(null);
      applyTurn((b, turn) => {
        const next = b.grid.map((row) => [...row]);
        next[sr][sc] = null;
        next[r][c] = turn;
        return {
          nextBoard: { grid: next, phase: 'shoot', shooter: [r, c] },
          nextTurn: turn,
          statusNote: 'Now shoot a blocking arrow along any Queen line!',
        };
      });
      return;
    }

    if (grid[r][c] === state.turn) setSelected([r, c]);
    else setSelected(null);
  };

  return (
    <TwoPlayerShell
      title="Amazons (6×6 Arrows)"
      rules="Each player has 2 Queen Amazons. On your turn: (1) Slide one Amazon like a Chess Queen, then (2) Shoot a flaming arrow from that Amazon along any Queen line to permanently burn a square. Last player able to move wins!"
      p1Label="Amber Queens"
      p2Label="Sky Queens"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={
        phase === 'shoot'
          ? 'Step 2: Click a highlighted square to shoot a blocking arrow'
          : 'Step 1: Select and move one of your Queens'
      }
      canUndo={canUndo}
      onUndo={() => {
        setSelected(null);
        undo();
      }}
      onReset={() => {
        setSelected(null);
        reset();
      }}
    >
      <div className="w-full max-w-[440px] aspect-square grid grid-cols-6 gap-1.5 p-3 rounded-3xl bg-slate-900 border border-slate-700">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const isSel = activeOrigin?.[0] === r && activeOrigin?.[1] === c;
            const isRay = rays.has(`${r},${c}`);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                className={`rounded-xl border flex items-center justify-center cursor-pointer transition-all ${
                  cell === 'X'
                    ? 'bg-rose-950/60 border-rose-800/50 text-rose-400 cursor-default'
                    : isSel
                    ? 'bg-amber-500/25 border-amber-400'
                    : isRay
                    ? phase === 'shoot'
                      ? 'bg-rose-500/20 border-rose-400'
                      : 'bg-emerald-500/20 border-emerald-400'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                }`}
              >
                {cell === 1 && <span className="w-8 h-8 rounded-full bg-amber-400 border-2 border-white shadow" />}
                {cell === 2 && <span className="w-8 h-8 rounded-full bg-sky-400 border-2 border-white shadow" />}
                {cell === 'X' && <span className="font-bold text-sm">🔥</span>}
                {isRay && !cell && (
                  <span className={`w-2.5 h-2.5 rounded-full ${phase === 'shoot' ? 'bg-rose-400' : 'bg-emerald-400'}`} />
                )}
              </button>
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 3. LIGHTCYCLE GRID (11x11 Turn-Based Tron Trail)
 * ========================================================================== */
interface TronState {
  grid: (1 | 2 | null)[][];
  p1: [number, number];
  p2: [number, number];
}

function initTron(): TronState {
  const grid = Array.from({ length: 11 }, () => Array<1 | 2 | null>(11).fill(null));
  grid[5][1] = 1;
  grid[5][9] = 2;
  return { grid, p1: [5, 1], p2: [5, 9] };
}

function getTronMoves(b: TronState, pl: 1 | 2): [number, number][] {
  const [r, c] = pl === 1 ? b.p1 : b.p2;
  return ([[-1, 0], [1, 0], [0, -1], [0, 1]] as [number, number][])
    .map(([dr, dc]) => [r + dr, c + dc] as [number, number])
    .filter(([nr, nc]) => nr >= 0 && nr < 11 && nc >= 0 && nc < 11 && b.grid[nr][nc] === null);
}

export const TronGame: React.FC = () => {
  const init = useCallback(initTron, []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('tron', init);
  const b = state.board;
  const legalSet = new Set(getTronMoves(b, state.turn).map(([r, c]) => `${r},${c}`));

  const stepTo = (r: number, c: number) => {
    if (!legalSet.has(`${r},${c}`)) return;
    applyTurn((prev, turn) => {
      const nextGrid = prev.grid.map((row) => [...row]);
      nextGrid[r][c] = turn;
      const next: TronState = {
        grid: nextGrid,
        p1: turn === 1 ? [r, c] : prev.p1,
        p2: turn === 2 ? [r, c] : prev.p2,
      };
      const opp: 1 | 2 = turn === 1 ? 2 : 1;
      const oppAlive = getTronMoves(next, opp).length > 0;
      return {
        nextBoard: next,
        nextTurn: opp,
        winner: oppAlive ? null : turn,
        winnerDetail: oppAlive ? '' : 'Opponent lightcycle crashed with no open path!',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Lightcycle Grid (11×11)"
      rules="Extend your neon trail 1 square orthogonally into any open cell. Every cell you pass becomes a permanent energy wall. Box your opponent in!"
      p1Label="Amber Cycle"
      p2Label="Sky Cycle"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div
        className="w-full max-w-[460px] aspect-square grid gap-1 p-3 rounded-3xl bg-slate-900 border border-slate-700"
        style={{ gridTemplateColumns: 'repeat(11, minmax(0, 1fr))' }}
      >
        {b.grid.map((row, r) =>
          row.map((cell, c) => {
            const isHead1 = b.p1[0] === r && b.p1[1] === c;
            const isHead2 = b.p2[0] === r && b.p2[1] === c;
            const isLegal = state.winner === null && legalSet.has(`${r},${c}`);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => stepTo(r, c)}
                disabled={!isLegal}
                className={`rounded-md border flex items-center justify-center transition-all ${
                  isHead1
                    ? 'bg-amber-400 border-white shadow-[0_0_12px_rgba(251,191,36,0.8)]'
                    : isHead2
                    ? 'bg-sky-400 border-white shadow-[0_0_12px_rgba(56,189,248,0.8)]'
                    : cell === 1
                    ? 'bg-amber-600/60 border-amber-500/40'
                    : cell === 2
                    ? 'bg-sky-600/60 border-sky-500/40'
                    : isLegal
                    ? 'bg-emerald-500/25 border-emerald-400 cursor-pointer hover:bg-emerald-500/40'
                    : 'bg-slate-950 border-slate-800/70'
                }`}
              />
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 4 & 5. SNORT (No Enemy Neighbors) & COL (No Friendly Neighbors) — 5x5
 * ========================================================================== */
const NeighborRuleGrid: React.FC<{
  gameId: string;
  title: string;
  forbidFriendly: boolean;
}> = ({ gameId, title, forbidFriendly }) => {
  const init = useCallback(
    () => Array.from({ length: 5 }, () => Array<1 | 2 | null>(5).fill(null)),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame(gameId, init);
  const grid = state.board;

  const isCellLegal = (b: (1 | 2 | null)[][], r: number, c: number, turn: 1 | 2) => {
    if (b[r][c] !== null) return false;
    const forbidden = forbidFriendly ? turn : turn === 1 ? 2 : 1;
    return ![[-1, 0], [1, 0], [0, -1], [0, 1]].some(
      ([dr, dc]) => b[r + dr]?.[c + dc] === forbidden
    );
  };

  const playCell = (r: number, c: number) => {
    applyTurn((b, turn) => {
      if (!isCellLegal(b, r, c, turn)) return null;
      const next = b.map((row) => [...row]);
      next[r][c] = turn;
      const opp: 1 | 2 = turn === 1 ? 2 : 1;
      const oppHasMove = next.some((row, rr) => row.some((_, cc) => isCellLegal(next, rr, cc, opp)));
      return {
        nextBoard: next,
        nextTurn: opp,
        winner: oppHasMove ? null : turn,
        winnerDetail: oppHasMove ? '' : 'Opponent has no legal squares remaining!',
      };
    });
  };

  return (
    <TwoPlayerShell
      title={title}
      rules={
        forbidFriendly
          ? 'Color any empty square your color — EXCEPT you may NEVER place orthogonally adjacent to your OWN color! Last legal play wins.'
          : 'Color any empty square your color — EXCEPT you may NEVER place orthogonally adjacent to an OPPONENT square! Last legal play wins.'
      }
      p1Label="Rose"
      p2Label="Violet"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-[380px] aspect-square grid grid-cols-5 gap-2 p-3 rounded-3xl bg-slate-900 border border-slate-700">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const legal = state.winner === null && isCellLegal(grid, r, c, state.turn);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => playCell(r, c)}
                disabled={!legal}
                className={`rounded-2xl border transition-all ${
                  cell === 1
                    ? 'bg-rose-500 border-rose-300'
                    : cell === 2
                    ? 'bg-violet-500 border-violet-300'
                    : legal
                    ? 'bg-slate-950 border-slate-700 hover:border-emerald-400 hover:bg-emerald-500/15 cursor-pointer'
                    : 'bg-slate-950/35 border-slate-900 opacity-35 cursor-not-allowed'
                }`}
              />
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};

export const SnortGame: React.FC = () => (
  <NeighborRuleGrid gameId="snort" title="Snort (5×5)" forbidFriendly={false} />
);
export const ColGame: React.FC = () => (
  <NeighborRuleGrid gameId="col" title="Col (5×5)" forbidFriendly={true} />
);

/* ============================================================================
 * 6. DOMINEERING (6x6 Vertical P1 vs Horizontal P2)
 * ========================================================================== */
function hasDomineeringMove(grid: (1 | 2 | null)[][], turn: 1 | 2): boolean {
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if (grid[r][c] !== null) continue;
      if (turn === 1 && r + 1 < 6 && grid[r + 1][c] === null) return true;
      if (turn === 2 && c + 1 < 6 && grid[r][c + 1] === null) return true;
    }
  }
  return false;
}

export const DomineeringGame: React.FC = () => {
  const init = useCallback(
    () => Array.from({ length: 6 }, () => Array<1 | 2 | null>(6).fill(null)),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('domineering', init);
  const grid = state.board;

  const place = (r: number, c: number) => {
    applyTurn((b, turn) => {
      const r2 = turn === 1 ? r + 1 : r;
      const c2 = turn === 2 ? c + 1 : c;
      if (r2 >= 6 || c2 >= 6 || b[r][c] !== null || b[r2][c2] !== null) return null;
      const next = b.map((row) => [...row]);
      next[r][c] = turn;
      next[r2][c2] = turn;
      const opp: 1 | 2 = turn === 1 ? 2 : 1;
      const oppAlive = hasDomineeringMove(next, opp);
      return {
        nextBoard: next,
        nextTurn: opp,
        winner: oppAlive ? null : turn,
        winnerDetail: oppAlive
          ? ''
          : `Player ${opp} has no ${opp === 1 ? 'vertical' : 'horizontal'} space left!`,
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Domineering (V vs H)"
      rules="Player 1 places ONLY Vertical (2×1) dominoes; Player 2 places ONLY Horizontal (1×2) dominoes. Click the top/left anchor cell to place. Last player able to move wins!"
      p1Label="Vertical (P1)"
      p2Label="Horizontal (P2)"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-[400px] aspect-square grid grid-cols-6 gap-1.5 p-3 rounded-3xl bg-slate-900 border border-slate-700">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const r2 = state.turn === 1 ? r + 1 : r;
            const c2 = state.turn === 2 ? c + 1 : c;
            const legal =
              state.winner === null &&
              r2 < 6 &&
              c2 < 6 &&
              cell === null &&
              grid[r2][c2] === null;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => place(r, c)}
                disabled={!legal}
                className={`rounded-xl border transition-all ${
                  cell === 1
                    ? 'bg-emerald-500/80 border-emerald-300'
                    : cell === 2
                    ? 'bg-sky-500/80 border-sky-300'
                    : legal
                    ? 'bg-slate-950 border-slate-700 hover:border-amber-400 cursor-pointer'
                    : 'bg-slate-950/40 border-slate-800/60 cursor-default'
                }`}
              />
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 7. ATAXX (7x7 Microbe Clone & Jump Infection)
 * ========================================================================== */
function initAtaxx(): (1 | 2 | null)[][] {
  const b = Array.from({ length: 7 }, () => Array<1 | 2 | null>(7).fill(null));
  b[0][0] = 1;
  b[6][6] = 1;
  b[0][6] = 2;
  b[6][0] = 2;
  return b;
}

function getAtaxxTargets(grid: (1 | 2 | null)[][], r: number, c: number): [number, number][] {
  const out: [number, number][] = [];
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 7 && nc >= 0 && nc < 7 && grid[nr][nc] === null) {
        out.push([nr, nc]);
      }
    }
  }
  return out;
}

function hasAtaxxMove(grid: (1 | 2 | null)[][], pl: 1 | 2): boolean {
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      if (grid[r][c] === pl && getAtaxxTargets(grid, r, c).length > 0) return true;
    }
  }
  return false;
}

export const AtaxxGame: React.FC = () => {
  const init = useCallback(initAtaxx, []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('ataxx', init);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const grid = state.board;

  const p1Count = grid.flat().filter((v) => v === 1).length;
  const p2Count = grid.flat().filter((v) => v === 2).length;
  const targetSet = new Set(
    selected ? getAtaxxTargets(grid, selected[0], selected[1]).map(([r, c]) => `${r},${c}`) : []
  );

  const handleCell = (r: number, c: number) => {
    if (state.winner !== null) return;
    if (selected && targetSet.has(`${r},${c}`)) {
      const [sr, sc] = selected;
      setSelected(null);
      applyTurn((b, turn) => {
        const next = b.map((row) => [...row]);
        const isJump = Math.max(Math.abs(r - sr), Math.abs(c - sc)) === 2;
        if (isJump) next[sr][sc] = null;
        next[r][c] = turn;

        const opp: 1 | 2 = turn === 1 ? 2 : 1;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < 7 && nc >= 0 && nc < 7 && next[nr][nc] === opp) {
              next[nr][nc] = turn;
            }
          }
        }

        const c1 = next.flat().filter((v) => v === 1).length;
        const c2 = next.flat().filter((v) => v === 2).length;
        const oppHas = hasAtaxxMove(next, opp);
        const selfHas = hasAtaxxMove(next, turn);
        const ended = c1 === 0 || c2 === 0 || (!oppHas && !selfHas);

        let nextTurn: 1 | 2 = opp;
        let note: string | null = null;
        if (!ended && !oppHas) {
          nextTurn = turn;
          note = `Player ${opp} has no moves — turn passes!`;
        }

        return {
          nextBoard: next,
          nextTurn,
          winner: ended ? (c1 > c2 ? 1 : c2 > c1 ? 2 : 'draw') : null,
          winnerDetail: ended ? `Final Microbes: ${c1} — ${c2}` : '',
          statusNote: note,
          soundType: 'flip',
        };
      });
      return;
    }

    if (grid[r][c] === state.turn) setSelected([r, c]);
    else setSelected(null);
  };

  return (
    <TwoPlayerShell
      title="Ataxx (7×7 Infection)"
      rules="Select your microbe and move 1 square (clones itself!) or jump 2 squares (moves without cloning). Landing next to enemy microbes infects and converts all adjacent enemies to your color!"
      p1Label={`Emerald (${p1Count})`}
      p2Label={`Rose (${p2Count})`}
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={state.statusNote}
      canUndo={canUndo}
      onUndo={() => {
        setSelected(null);
        undo();
      }}
      onReset={() => {
        setSelected(null);
        reset();
      }}
    >
      <div className="w-full max-w-[440px] aspect-square grid grid-cols-7 gap-1.5 p-3 rounded-3xl bg-slate-900 border border-slate-700">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isTarget = targetSet.has(`${r},${c}`);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                className={`rounded-xl border flex items-center justify-center cursor-pointer transition-all ${
                  isSel
                    ? 'bg-amber-500/20 border-amber-400'
                    : isTarget
                    ? 'bg-emerald-500/20 border-emerald-400'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                }`}
              >
                {cell && (
                  <span
                    className={`w-[74%] h-[74%] rounded-full border-2 shadow ${
                      cell === 1
                        ? 'bg-gradient-to-br from-emerald-300 to-emerald-600 border-emerald-100'
                        : 'bg-gradient-to-br from-rose-300 to-rose-600 border-rose-100'
                    }`}
                  />
                )}
                {isTarget && <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />}
              </button>
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 8. PATH SNAKE (7x7 Shared Growing Snake Head)
 * ========================================================================== */
interface PathSnakeState {
  visited: boolean[][];
  head: [number, number];
}

function getSnakeMoves(b: PathSnakeState): [number, number][] {
  const [r, c] = b.head;
  return ([[-1, 0], [1, 0], [0, -1], [0, 1]] as [number, number][])
    .map(([dr, dc]) => [r + dr, c + dc] as [number, number])
    .filter(([nr, nc]) => nr >= 0 && nr < 7 && nc >= 0 && nc < 7 && !b.visited[nr][nc]);
}

export const PathSnakeGame: React.FC = () => {
  const init = useCallback((): PathSnakeState => {
    const visited = Array.from({ length: 7 }, () => Array(7).fill(false) as boolean[]);
    visited[3][3] = true;
    return { visited, head: [3, 3] };
  }, []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('path-snake', init);
  const b = state.board;
  const legalSet = new Set(getSnakeMoves(b).map(([r, c]) => `${r},${c}`));

  const extendHead = (r: number, c: number) => {
    if (!legalSet.has(`${r},${c}`)) return;
    applyTurn((prev, turn) => {
      const nextVis = prev.visited.map((row) => [...row]);
      nextVis[r][c] = true;
      const next: PathSnakeState = { visited: nextVis, head: [r, c] };
      const nextHasMoves = getSnakeMoves(next).length > 0;
      return {
        nextBoard: next,
        nextTurn: turn === 1 ? 2 : 1,
        winner: nextHasMoves ? null : turn,
        winnerDetail: nextHasMoves ? '' : 'No unvisited neighbor cells remain!',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Path Snake (7×7)"
      rules="Both players share ONE growing snake starting at the center. Take turns extending the glowing head 1 step orthogonally onto any unvisited square. Whoever leaves the opponent with 0 moves wins!"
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
      <div className="w-full max-w-[420px] aspect-square grid grid-cols-7 gap-1.5 p-3 rounded-3xl bg-slate-900 border border-slate-700">
        {b.visited.map((row, r) =>
          row.map((vis, c) => {
            const isHead = b.head[0] === r && b.head[1] === c;
            const isLegal = state.winner === null && legalSet.has(`${r},${c}`);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => extendHead(r, c)}
                disabled={!isLegal}
                className={`rounded-xl border flex items-center justify-center transition-all ${
                  isHead
                    ? 'bg-amber-400 border-white shadow-[0_0_16px_rgba(251,191,36,0.75)]'
                    : vis
                    ? 'bg-amber-600/45 border-amber-500/40'
                    : isLegal
                    ? 'bg-emerald-500/25 border-emerald-400 cursor-pointer hover:bg-emerald-500/40'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                {isHead && <span className="w-3 h-3 rounded-full bg-slate-950" />}
              </button>
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};
