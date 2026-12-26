import React, { useCallback, useState } from 'react';
import { Crown, Shield, Swords } from 'lucide-react';
import { TwoPlayerShell } from '../TwoPlayerShell';
import { use2PGame } from '../use2PGame';

/* ============================================================================
 * 1. CHECKERS (8x8 Forced-Capture Draughts)
 * ========================================================================== */
interface CheckerPiece {
  owner: 1 | 2;
  king: boolean;
}
type CheckersBoard = (CheckerPiece | null)[][];

function initCheckers(): CheckersBoard {
  const b: CheckersBoard = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = { owner: 2, king: false };
        else if (r > 4) b[r][c] = { owner: 1, king: false };
      }
    }
  }
  return b;
}

function getCheckerJumps(b: CheckersBoard, r: number, c: number): [number, number, number, number][] {
  const p = b[r][c];
  if (!p) return [];
  const dirs = p.king
    ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
    : p.owner === 1
    ? [[-1, -1], [-1, 1]]
    : [[1, -1], [1, 1]];
  const out: [number, number, number, number][] = [];
  for (const [dr, dc] of dirs) {
    const mr = r + dr;
    const mc = c + dc;
    const tr = r + dr * 2;
    const tc = c + dc * 2;
    if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
      const mid = b[mr][mc];
      if (mid && mid.owner !== p.owner && !b[tr][tc]) {
        out.push([tr, tc, mr, mc]);
      }
    }
  }
  return out;
}

function getCheckerSteps(b: CheckersBoard, r: number, c: number): [number, number][] {
  const p = b[r][c];
  if (!p) return [];
  const dirs = p.king
    ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
    : p.owner === 1
    ? [[-1, -1], [-1, 1]]
    : [[1, -1], [1, 1]];
  const out: [number, number][] = [];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && !b[nr][nc]) {
      out.push([nr, nc]);
    }
  }
  return out;
}

function hasAnyCheckerMove(b: CheckersBoard, owner: 1 | 2): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (b[r][c]?.owner === owner) {
        if (getCheckerJumps(b, r, c).length > 0 || getCheckerSteps(b, r, c).length > 0) return true;
      }
    }
  }
  return false;
}

function hasAnyCheckerJump(b: CheckersBoard, owner: 1 | 2): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (b[r][c]?.owner === owner && getCheckerJumps(b, r, c).length > 0) return true;
    }
  }
  return false;
}

export const CheckersGame: React.FC = () => {
  const init = useCallback(() => ({ grid: initCheckers(), chain: null as [number, number] | null }), []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('checkers', init);
  const [selected, setSelected] = useState<[number, number] | null>(null);

  const { grid, chain } = state.board;
  const activeSel = chain ?? selected;
  const forcedJump = hasAnyCheckerJump(grid, state.turn);

  const handleCell = (r: number, c: number) => {
    if (state.winner !== null) return;
    if (activeSel) {
      const [sr, sc] = activeSel;
      const jumps = getCheckerJumps(grid, sr, sc);
      const jump = jumps.find(([tr, tc]) => tr === r && tc === c);
      if (jump) {
        const [tr, tc, mr, mc] = jump;
        applyTurn((b, turn) => {
          const next = b.grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
          const piece = { ...next[sr][sc]! };
          next[sr][sc] = null;
          next[mr][mc] = null;
          const crowned = !piece.king && ((turn === 1 && tr === 0) || (turn === 2 && tr === 7));
          if (crowned) piece.king = true;
          next[tr][tc] = piece;

          const followUp = !crowned && getCheckerJumps(next, tr, tc).length > 0;
          if (followUp) {
            return {
              nextBoard: { grid: next, chain: [tr, tc] },
              nextTurn: turn,
              statusNote: 'Multi-jump! Continue capturing with the same piece',
            };
          }
          const opp: 1 | 2 = turn === 1 ? 2 : 1;
          const oppAlive = hasAnyCheckerMove(next, opp);
          return {
            nextBoard: { grid: next, chain: null },
            nextTurn: opp,
            winner: oppAlive ? null : turn,
            winnerDetail: oppAlive ? '' : 'Opponent has no legal moves remaining',
          };
        });
        setSelected(null);
        return;
      }

      if (!forcedJump && !chain) {
        const steps = getCheckerSteps(grid, sr, sc);
        if (steps.some(([nr, nc]) => nr === r && nc === c)) {
          applyTurn((b, turn) => {
            const next = b.grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
            const piece = { ...next[sr][sc]! };
            next[sr][sc] = null;
            if ((turn === 1 && r === 0) || (turn === 2 && r === 7)) piece.king = true;
            next[r][c] = piece;
            const opp: 1 | 2 = turn === 1 ? 2 : 1;
            const oppAlive = hasAnyCheckerMove(next, opp);
            return {
              nextBoard: { grid: next, chain: null },
              nextTurn: opp,
              winner: oppAlive ? null : turn,
              winnerDetail: oppAlive ? '' : 'Opponent blocked with no moves',
            };
          });
          setSelected(null);
          return;
        }
      }
    }

    if (!chain && grid[r][c]?.owner === state.turn) {
      if (forcedJump && getCheckerJumps(grid, r, c).length === 0) return;
      setSelected([r, c]);
    } else if (!chain) {
      setSelected(null);
    }
  };

  const validTargets = new Set<string>();
  if (activeSel) {
    for (const [tr, tc] of getCheckerJumps(grid, activeSel[0], activeSel[1])) {
      validTargets.add(`${tr},${tc}`);
    }
    if (!forcedJump && !chain) {
      for (const [nr, nc] of getCheckerSteps(grid, activeSel[0], activeSel[1])) {
        validTargets.add(`${nr},${nc}`);
      }
    }
  }

  return (
    <TwoPlayerShell
      title="Checkers (Draughts)"
      rules="Move diagonally forward onto dark squares. Capturing is mandatory! Multi-jump chains continue automatically until no jump remains. Reach the far row to crown a King (moves backward & forward)."
      p1Label="Amber"
      p2Label="Sky"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={forcedJump ? 'Forced capture available!' : state.statusNote}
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
      <div className="w-full max-w-[500px] aspect-square p-2.5 rounded-2xl bg-[#161920] border border-white/[0.11] shadow-2xl grid grid-cols-8 grid-rows-8">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const dark = (r + c) % 2 === 1;
            const isSel = activeSel?.[0] === r && activeSel?.[1] === c;
            const isTarget = validTargets.has(`${r},${c}`);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => dark && handleCell(r, c)}
                className={`relative flex items-center justify-center ${
                  dark ? 'bg-[#1d212b]' : 'bg-amber-100/15'
                } ${isSel ? 'ring-2 ring-inset ring-amber-400 bg-amber-500/20' : ''} ${
                  isTarget ? 'cursor-pointer bg-emerald-500/20' : dark ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {isTarget && (
                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-400/75 ring-2 ring-emerald-200/50" />
                )}
                {cell && (
                  <span
                    className={`w-[76%] h-[76%] rounded-full border-2 flex items-center justify-center shadow-lg ${
                      cell.owner === 1
                        ? 'bg-gradient-to-br from-amber-300 to-amber-600 border-amber-200 text-slate-950'
                        : 'bg-gradient-to-br from-sky-300 to-sky-600 border-sky-200 text-slate-950'
                    }`}
                  >
                    {cell.king && <Crown className="w-4 h-4" />}
                  </span>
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
 * 2. NINE MEN'S MORRIS (24-Node Mill Board)
 * ========================================================================== */
const MORRIS_COORDS: [number, number][] = [
  // Outer square (0..7)
  [10, 10], [50, 10], [90, 10], [90, 50], [90, 90], [50, 90], [10, 90], [10, 50],
  // Middle square (8..15)
  [23, 23], [50, 23], [77, 23], [77, 50], [77, 77], [50, 77], [23, 77], [23, 50],
  // Inner square (16..23)
  [36, 36], [50, 36], [64, 36], [64, 50], [64, 64], [50, 64], [36, 64], [36, 50],
];

const MORRIS_ADJ: number[][] = [
  [1, 7], [0, 2, 9], [1, 3], [2, 4, 11], [3, 5], [4, 6, 13], [5, 7], [0, 6, 15],
  [9, 15], [1, 8, 10, 17], [9, 11], [3, 10, 12, 19], [11, 13], [5, 12, 14, 21], [13, 15], [7, 8, 14, 23],
  [17, 23], [9, 16, 18], [17, 19], [11, 18, 20], [19, 21], [13, 20, 22], [21, 23], [15, 16, 22],
];

const MORRIS_MILLS: [number, number, number][] = [
  [0, 1, 2], [2, 3, 4], [4, 5, 6], [6, 7, 0],
  [8, 9, 10], [10, 11, 12], [12, 13, 14], [14, 15, 8],
  [16, 17, 18], [18, 19, 20], [20, 21, 22], [22, 23, 16],
  [1, 9, 17], [3, 11, 19], [5, 13, 21], [7, 15, 23],
];

function isInMill(nodes: (1 | 2 | null)[], idx: number, player: 1 | 2): boolean {
  return MORRIS_MILLS.some(
    (m) => m.includes(idx) && m.every((n) => nodes[n] === player)
  );
}

interface MorrisState {
  nodes: (1 | 2 | null)[];
  pools: { p1: number; p2: number };
  mustRemove: boolean;
}

export const NineMensMorrisGame: React.FC = () => {
  const init = useCallback(
    (): MorrisState => ({
      nodes: Array(24).fill(null),
      pools: { p1: 9, p2: 9 },
      mustRemove: false,
    }),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('nine-mens-morris', init);
  const [selected, setSelected] = useState<number | null>(null);

  const { nodes, pools, mustRemove } = state.board;
  const p1Count = nodes.filter((n) => n === 1).length;
  const p2Count = nodes.filter((n) => n === 2).length;
  const activePool = state.turn === 1 ? pools.p1 : pools.p2;
  const activeOnBoard = state.turn === 1 ? p1Count : p2Count;

  const canPlayerMove = (nArr: (1 | 2 | null)[], pl: 1 | 2, plPool: number) => {
    if (plPool > 0) return true;
    const count = nArr.filter((x) => x === pl).length;
    if (count < 3) return false;
    if (count === 3) return nArr.some((x) => x === null);
    return nArr.some((x, i) => x === pl && MORRIS_ADJ[i].some((adj) => nArr[adj] === null));
  };

  const handleNodeClick = (idx: number) => {
    if (state.winner !== null) return;

    if (mustRemove) {
      const opp: 1 | 2 = state.turn === 1 ? 2 : 1;
      if (nodes[idx] !== opp) return;
      const oppNonMillExists = nodes.some((v, i) => v === opp && !isInMill(nodes, i, opp));
      if (oppNonMillExists && isInMill(nodes, idx, opp)) return;

      applyTurn((b, turn) => {
        const nextNodes = [...b.nodes];
        nextNodes[idx] = null;
        const nextOpp: 1 | 2 = turn === 1 ? 2 : 1;
        const oppPool = nextOpp === 1 ? b.pools.p1 : b.pools.p2;
        const oppPiecesLeft = nextNodes.filter((x) => x === nextOpp).length + oppPool;
        const oppHasMove = oppPiecesLeft >= 3 && canPlayerMove(nextNodes, nextOpp, oppPool);
        return {
          nextBoard: { ...b, nodes: nextNodes, mustRemove: false },
          nextTurn: nextOpp,
          winner: oppHasMove ? null : turn,
          winnerDetail: oppHasMove ? '' : 'Opponent reduced below 3 pieces or trapped',
          soundType: 'flip',
        };
      });
      return;
    }

    // Placement phase
    if (activePool > 0) {
      if (nodes[idx] !== null) return;
      applyTurn((b, turn) => {
        const nextNodes = [...b.nodes];
        nextNodes[idx] = turn;
        const nextPools = {
          p1: turn === 1 ? b.pools.p1 - 1 : b.pools.p1,
          p2: turn === 2 ? b.pools.p2 - 1 : b.pools.p2,
        };
        if (isInMill(nextNodes, idx, turn)) {
          return {
            nextBoard: { nodes: nextNodes, pools: nextPools, mustRemove: true },
            nextTurn: turn,
            statusNote: 'Mill formed! Click an opponent piece to remove',
          };
        }
        const opp: 1 | 2 = turn === 1 ? 2 : 1;
        const oppPool = opp === 1 ? nextPools.p1 : nextPools.p2;
        const oppCanMove = canPlayerMove(nextNodes, opp, oppPool);
        return {
          nextBoard: { nodes: nextNodes, pools: nextPools, mustRemove: false },
          nextTurn: opp,
          winner: oppCanMove ? null : turn,
          winnerDetail: oppCanMove ? '' : 'Opponent has no legal moves',
        };
      });
      return;
    }

    // Movement / Flying phase
    if (selected === null) {
      if (nodes[idx] === state.turn) setSelected(idx);
      return;
    }
    if (idx === selected) {
      setSelected(null);
      return;
    }
    if (nodes[idx] === state.turn) {
      setSelected(idx);
      return;
    }
    const isFlying = activeOnBoard === 3;
    if (nodes[idx] === null && (isFlying || MORRIS_ADJ[selected].includes(idx))) {
      const fromIdx = selected;
      setSelected(null);
      applyTurn((b, turn) => {
        const nextNodes = [...b.nodes];
        nextNodes[fromIdx] = null;
        nextNodes[idx] = turn;
        if (isInMill(nextNodes, idx, turn)) {
          return {
            nextBoard: { ...b, nodes: nextNodes, mustRemove: true },
            nextTurn: turn,
            statusNote: 'Mill formed! Remove an enemy piece',
          };
        }
        const opp: 1 | 2 = turn === 1 ? 2 : 1;
        const oppPool = opp === 1 ? b.pools.p1 : b.pools.p2;
        const oppCanMove = canPlayerMove(nextNodes, opp, oppPool);
        return {
          nextBoard: { ...b, nodes: nextNodes, mustRemove: false },
          nextTurn: opp,
          winner: oppCanMove ? null : turn,
          winnerDetail: oppCanMove ? '' : 'Opponent blocked',
        };
      });
    }
  };

  return (
    <TwoPlayerShell
      title="Nine Men's Morris"
      rules="Phase 1: Place 9 men each. Phase 2: Slide men to adjacent points (or fly anywhere when down to 3 men). Align 3 in a row (a Mill) to capture an opponent piece!"
      p1Label={`Amber (${pools.p1} left)`}
      p2Label={`Sky (${pools.p2} left)`}
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={
        mustRemove
          ? 'MILL! Select an opponent piece to capture'
          : activePool > 0
          ? `Place a stone (${activePool} remaining)`
          : activeOnBoard === 3
          ? 'Flying enabled (3 pieces left)!'
          : 'Slide a piece to an adjacent empty point'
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
      <div className="w-full max-w-[480px] aspect-square rounded-3xl bg-[#161920] border border-white/[0.11] p-4 shadow-2xl">
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {/* Concentric squares & crossbars */}
          {[10, 23, 36].map((pad) => (
            <rect
              key={pad}
              x={pad}
              y={pad}
              width={100 - pad * 2}
              height={100 - pad * 2}
              fill="none"
              stroke="#475569"
              strokeWidth="1.2"
            />
          ))}
          <line x1="50" y1="10" x2="50" y2="36" stroke="#475569" strokeWidth="1.2" />
          <line x1="50" y1="64" x2="50" y2="90" stroke="#475569" strokeWidth="1.2" />
          <line x1="10" y1="50" x2="36" y2="50" stroke="#475569" strokeWidth="1.2" />
          <line x1="64" y1="50" x2="90" y2="50" stroke="#475569" strokeWidth="1.2" />

          {MORRIS_COORDS.map(([x, y], idx) => {
            const val = nodes[idx];
            const isSel = selected === idx;
            return (
              <g key={idx} onClick={() => handleNodeClick(idx)} className="cursor-pointer">
                <circle
                  cx={x}
                  cy={y}
                  r={val ? 4.4 : 2.8}
                  fill={val === 1 ? '#f59e0b' : val === 2 ? '#38bdf8' : '#1e293b'}
                  stroke={isSel ? '#fef08a' : val ? '#ffffff' : '#64748b'}
                  strokeWidth={isSel ? 1.5 : 0.9}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 3. FOX & HOUNDS (Asymmetric 8x8 Hunt)
 * ========================================================================== */
interface FoxHoundsState {
  fox: [number, number];
  hounds: [number, number][];
}

function getFoxMoves(b: FoxHoundsState): [number, number][] {
  const [fr, fc] = b.fox;
  const occupied = new Set(b.hounds.map(([r, c]) => `${r},${c}`));
  const out: [number, number][] = [];
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const nr = fr + dr;
    const nc = fc + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && !occupied.has(`${nr},${nc}`)) {
      out.push([nr, nc]);
    }
  }
  return out;
}

function getHoundMoves(b: FoxHoundsState, idx: number): [number, number][] {
  const [hr, hc] = b.hounds[idx];
  const occupied = new Set([`${b.fox[0]},${b.fox[1]}`, ...b.hounds.map(([r, c]) => `${r},${c}`)]);
  const out: [number, number][] = [];
  for (const dc of [-1, 1]) {
    const nr = hr + 1;
    const nc = hc + dc;
    if (nr < 8 && nc >= 0 && nc < 8 && !occupied.has(`${nr},${nc}`)) {
      out.push([nr, nc]);
    }
  }
  return out;
}

export const FoxAndHoundsGame: React.FC = () => {
  const init = useCallback(
    (): FoxHoundsState => ({
      fox: [7, 4],
      hounds: [[0, 1], [0, 3], [0, 5], [0, 7]],
    }),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('fox-and-hounds', init);
  const [selHound, setSelHound] = useState<number | null>(null);

  const b = state.board;
  const foxMoves = state.turn === 1 ? getFoxMoves(b) : [];
  const houndMoves = state.turn === 2 && selHound !== null ? getHoundMoves(b, selHound) : [];

  const handleCell = (r: number, c: number) => {
    if (state.winner !== null) return;
    if (state.turn === 1) {
      if (foxMoves.some(([mr, mc]) => mr === r && mc === c)) {
        applyTurn((prev) => {
          const next: FoxHoundsState = { fox: [r, c], hounds: prev.hounds };
          const foxEscaped = r === 0;
          const houndsTrapped = !next.hounds.some((_, i) => getHoundMoves(next, i).length > 0);
          return {
            nextBoard: next,
            nextTurn: 2,
            winner: foxEscaped || houndsTrapped ? 1 : null,
            winnerDetail: foxEscaped ? 'The Fox reached the top edge!' : '',
          };
        });
      }
      return;
    }

    const hIdx = b.hounds.findIndex(([hr, hc]) => hr === r && hc === c);
    if (hIdx !== -1) {
      setSelHound(hIdx);
      return;
    }
    if (selHound !== null && houndMoves.some(([mr, mc]) => mr === r && mc === c)) {
      const idx = selHound;
      setSelHound(null);
      applyTurn((prev) => {
        const nextHounds = prev.hounds.map((h, i) => (i === idx ? ([r, c] as [number, number]) : h));
        const next: FoxHoundsState = { fox: prev.fox, hounds: nextHounds };
        const foxTrapped = getFoxMoves(next).length === 0;
        return {
          nextBoard: next,
          nextTurn: 1,
          winner: foxTrapped ? 2 : null,
          winnerDetail: foxTrapped ? 'Hounds cornered the Fox!' : '',
        };
      });
    }
  };

  const targetSet = new Set(
    (state.turn === 1 ? foxMoves : houndMoves).map(([r, c]) => `${r},${c}`)
  );

  return (
    <TwoPlayerShell
      title="Fox & Hounds"
      rules="Player 1 controls the single Fox (moves diagonally in all 4 directions) trying to reach the top row (row 1). Player 2 controls 4 Hounds (move diagonally downward only) trying to trap the Fox."
      p1Label="Fox"
      p2Label="Hounds"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={
        state.turn === 1
          ? 'Move the Fox to a highlighted diagonal square'
          : selHound === null
          ? 'Select a Hound to move downward'
          : 'Click a highlighted square to herd the Fox'
      }
      canUndo={canUndo}
      onUndo={() => {
        setSelHound(null);
        undo();
      }}
      onReset={() => {
        setSelHound(null);
        reset();
      }}
    >
      <div className="w-full max-w-[480px] aspect-square p-2 rounded-2xl bg-[#161920] border border-white/[0.11] grid grid-cols-8 grid-rows-8">
        {Array.from({ length: 8 }).map((_, r) =>
          Array.from({ length: 8 }).map((__, c) => {
            const dark = (r + c) % 2 === 1;
            const isFox = b.fox[0] === r && b.fox[1] === c;
            const hIdx = b.hounds.findIndex(([hr, hc]) => hr === r && hc === c);
            const isTarget = targetSet.has(`${r},${c}`);
            const isSel = hIdx !== -1 && hIdx === selHound;

            return (
              <button
                key={`${r}-${c}`}
                onClick={() => dark && handleCell(r, c)}
                className={`relative flex items-center justify-center ${
                  dark ? 'bg-[#1d212b]' : 'bg-amber-100/15'
                } ${r === 0 && dark ? 'border-t-2 border-amber-500/50' : ''} ${
                  isSel ? 'ring-2 ring-inset ring-sky-400' : ''
                } ${isTarget ? 'bg-emerald-500/20 cursor-pointer' : dark ? 'cursor-pointer' : ''}`}
              >
                {isTarget && <span className="w-3 h-3 rounded-full bg-emerald-400" />}
                {isFox && (
                  <span className="w-[74%] h-[74%] rounded-full bg-gradient-to-br from-rose-400 to-amber-600 border-2 border-amber-200 flex items-center justify-center text-[11px] font-bold text-slate-950 shadow">
                    FOX
                  </span>
                )}
                {hIdx !== -1 && (
                  <span className="w-[74%] h-[74%] rounded-full bg-gradient-to-br from-sky-300 to-sky-600 border-2 border-sky-100 flex items-center justify-center text-[11px] font-bold text-slate-950 shadow">
                    H
                  </span>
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
 * 4. KONANE (Hawaiian Checkers 6x6)
 * ========================================================================== */
interface KonaneState {
  grid: (1 | 2 | null)[][];
  step: number; // 0 = P1 removes center, 1 = P2 removes adjacent, 2+ = jumping
}

function initKonane(): KonaneState {
  const grid = Array.from({ length: 6 }, (_, r) =>
    Array.from({ length: 6 }, (__, c) => (((r + c) % 2 === 0 ? 1 : 2) as 1 | 2 | null))
  );
  return { grid, step: 0 };
}

function getKonaneJumps(grid: (1 | 2 | null)[][], r: number, c: number): [number, number, number, number][] {
  const p = grid[r][c];
  if (!p) return [];
  const opp = p === 1 ? 2 : 1;
  const out: [number, number, number, number][] = [];
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const mr = r + dr;
    const mc = c + dc;
    const tr = r + dr * 2;
    const tc = c + dc * 2;
    if (tr >= 0 && tr < 6 && tc >= 0 && tc < 6 && grid[mr][mc] === opp && grid[tr][tc] === null) {
      out.push([tr, tc, mr, mc]);
    }
  }
  return out;
}

function hasAnyKonaneJump(grid: (1 | 2 | null)[][], player: 1 | 2): boolean {
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if (grid[r][c] === player && getKonaneJumps(grid, r, c).length > 0) return true;
    }
  }
  return false;
}

export const KonaneGame: React.FC = () => {
  const init = useCallback(initKonane, []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('konane', init);
  const [selected, setSelected] = useState<[number, number] | null>(null);

  const { grid, step } = state.board;

  const handleCell = (r: number, c: number) => {
    if (state.winner !== null) return;
    if (step === 0) {
      if ((r === 2 && c === 2) || (r === 3 && c === 3)) {
        applyTurn((b) => {
          const next = b.grid.map((row) => [...row]);
          next[r][c] = null;
          return { nextBoard: { grid: next, step: 1 }, nextTurn: 2, soundType: 'flip' };
        });
      }
      return;
    }
    if (step === 1) {
      const hasAdjEmpty = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(
        ([dr, dc]) => grid[r + dr]?.[c + dc] === null
      );
      if (grid[r][c] === 2 && hasAdjEmpty) {
        applyTurn((b) => {
          const next = b.grid.map((row) => [...row]);
          next[r][c] = null;
          return { nextBoard: { grid: next, step: 2 }, nextTurn: 1, soundType: 'flip' };
        });
      }
      return;
    }

    if (selected) {
      const jumps = getKonaneJumps(grid, selected[0], selected[1]);
      const match = jumps.find(([tr, tc]) => tr === r && tc === c);
      if (match) {
        const [sr, sc] = selected;
        const [tr, tc, mr, mc] = match;
        setSelected(null);
        applyTurn((b, turn) => {
          const next = b.grid.map((row) => [...row]);
          next[sr][sc] = null;
          next[mr][mc] = null;
          next[tr][tc] = turn;
          const opp: 1 | 2 = turn === 1 ? 2 : 1;
          const oppCanJump = hasAnyKonaneJump(next, opp);
          return {
            nextBoard: { grid: next, step: b.step + 1 },
            nextTurn: opp,
            winner: oppCanJump ? null : turn,
            winnerDetail: oppCanJump ? '' : 'Opponent has no orthogonal jumps remaining',
          };
        });
        return;
      }
    }

    if (grid[r][c] === state.turn && getKonaneJumps(grid, r, c).length > 0) {
      setSelected([r, c]);
    } else {
      setSelected(null);
    }
  };

  const jumpTargets = new Set(
    selected ? getKonaneJumps(grid, selected[0], selected[1]).map(([tr, tc]) => `${tr},${tc}`) : []
  );

  return (
    <TwoPlayerShell
      title="Konane (Hawaiian Checkers)"
      rules="First, Player 1 removes one center Amber stone; Player 2 removes an adjacent Sky stone. Then take turns jumping orthogonally over an enemy stone into an empty space. Whoever cannot jump loses!"
      p1Label="Amber"
      p2Label="Sky"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={
        step === 0
          ? 'Opening: Click one of the two center Amber stones to remove'
          : step === 1
          ? 'Opening: Remove a Sky stone adjacent to the empty space'
          : 'Jump orthogonally over an opponent stone'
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
      <div className="w-full max-w-[440px] aspect-square p-2.5 rounded-2xl bg-[#161920] border border-white/[0.11] grid grid-cols-6 grid-rows-6 gap-1.5">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isTarget = jumpTargets.has(`${r},${c}`);
            const isOpenHint =
              (step === 0 && ((r === 2 && c === 2) || (r === 3 && c === 3))) ||
              (step === 1 &&
                cell === 2 &&
                [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dr, dc]) => grid[r + dr]?.[c + dc] === null));

            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                className={`rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                  isSel
                    ? 'bg-amber-500/20 border-amber-400'
                    : isTarget
                    ? 'bg-emerald-500/20 border-emerald-400'
                    : isOpenHint
                    ? 'bg-[#1d212b] border-amber-400/60 animate-pulse'
                    : 'bg-[#101216]/90 border-white/[0.08] hover:border-white/[0.15]'
                }`}
              >
                {cell && (
                  <span
                    className={`w-[72%] h-[72%] rounded-full border-2 shadow ${
                      cell === 1
                        ? 'bg-gradient-to-br from-amber-300 to-amber-600 border-amber-200'
                        : 'bg-gradient-to-br from-sky-300 to-sky-600 border-sky-200'
                    }`}
                  />
                )}
                {isTarget && <span className="w-3 h-3 rounded-full bg-emerald-400" />}
              </button>
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 5. BREAKTHROUGH (8x8 Pawn Army Race)
 * ========================================================================== */
function initBreakthrough(): (1 | 2 | null)[][] {
  return Array.from({ length: 8 }, (_, r) =>
    Array.from({ length: 8 }, () => (r <= 1 ? 2 : r >= 6 ? 1 : null))
  );
}

export const BreakthroughGame: React.FC = () => {
  const init = useCallback(initBreakthrough, []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('breakthrough', init);
  const [selected, setSelected] = useState<[number, number] | null>(null);

  const grid = state.board;
  const dir = state.turn === 1 ? -1 : 1;

  const getTargets = (r: number, c: number): [number, number][] => {
    const out: [number, number][] = [];
    const nr = r + dir;
    if (nr < 0 || nr >= 8) return out;
    if (grid[nr][c] === null) out.push([nr, c]);
    for (const dc of [-1, 1]) {
      const nc = c + dc;
      if (nc >= 0 && nc < 8 && grid[nr][nc] !== state.turn) {
        out.push([nr, nc]);
      }
    }
    return out;
  };

  const handleCell = (r: number, c: number) => {
    if (state.winner !== null) return;
    if (selected) {
      const targets = getTargets(selected[0], selected[1]);
      if (targets.some(([tr, tc]) => tr === r && tc === c)) {
        const [sr, sc] = selected;
        setSelected(null);
        applyTurn((b, turn) => {
          const next = b.map((row) => [...row]);
          next[sr][sc] = null;
          next[r][c] = turn;
          const opp: 1 | 2 = turn === 1 ? 2 : 1;
          const reachedHome = (turn === 1 && r === 0) || (turn === 2 && r === 7);
          const oppHasPieces = next.some((row) => row.some((v) => v === opp));
          return {
            nextBoard: next,
            nextTurn: opp,
            winner: reachedHome || !oppHasPieces ? turn : null,
            winnerDetail: reachedHome ? 'Broke through to enemy home rank!' : 'All opponent pawns captured!',
          };
        });
        return;
      }
    }
    if (grid[r][c] === state.turn) setSelected([r, c]);
    else setSelected(null);
  };

  const targetSet = new Set(selected ? getTargets(selected[0], selected[1]).map(([r, c]) => `${r},${c}`) : []);

  return (
    <TwoPlayerShell
      title="Breakthrough (8×8)"
      rules="Pawns move 1 step straight forward (to empty) or diagonally forward (empty or capture). First player to land a pawn on the opponent's back rank wins!"
      p1Label="Amber Army"
      p2Label="Sky Army"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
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
      <div className="w-full max-w-[480px] aspect-square p-2 rounded-2xl bg-[#161920] border border-white/[0.11] grid grid-cols-8 grid-rows-8 gap-0.5">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const dark = (r + c) % 2 === 1;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isTarget = targetSet.has(`${r},${c}`);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                className={`relative flex items-center justify-center rounded-sm cursor-pointer ${
                  dark ? 'bg-[#1d212b]' : 'bg-[#161920]'
                } ${isSel ? 'ring-2 ring-amber-400 bg-amber-500/20' : ''} ${
                  isTarget ? 'bg-emerald-500/20 ring-1 ring-emerald-400/70' : ''
                }`}
              >
                {cell && (
                  <span
                    className={`w-[72%] h-[72%] rounded-full border-2 flex items-center justify-center shadow ${
                      cell === 1
                        ? 'bg-gradient-to-br from-amber-300 to-amber-600 border-amber-100 text-slate-950'
                        : 'bg-gradient-to-br from-sky-300 to-sky-600 border-sky-100 text-slate-950'
                    }`}
                  >
                    <Swords className="w-3.5 h-3.5" />
                  </span>
                )}
                {isTarget && !cell && <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />}
              </button>
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 6. FANORONA (5x5 Approach & Withdrawal Line Captures)
 * ========================================================================== */
function initFanorona(): (1 | 2 | null)[][] {
  const b: (1 | 2 | null)[][] = Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 5 }, () => (r < 2 ? 2 : r > 2 ? 1 : null))
  );
  b[2][0] = 2;
  b[2][1] = 1;
  b[2][2] = null;
  b[2][3] = 2;
  b[2][4] = 1;
  return b;
}

function fanoronaNeighbors(r: number, c: number): [number, number][] {
  const dirs =
    (r + c) % 2 === 0
      ? [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
      : [[-1, 0], [0, -1], [0, 1], [1, 0]];
  return dirs
    .map(([dr, dc]) => [r + dr, c + dc] as [number, number])
    .filter(([nr, nc]) => nr >= 0 && nr < 5 && nc >= 0 && nc < 5);
}

function collectLineCaptures(
  grid: (1 | 2 | null)[][],
  startR: number,
  startC: number,
  dr: number,
  dc: number,
  opp: 1 | 2
): [number, number][] {
  const out: [number, number][] = [];
  let r = startR + dr;
  let c = startC + dc;
  while (r >= 0 && r < 5 && c >= 0 && c < 5 && grid[r][c] === opp) {
    out.push([r, c]);
    r += dr;
    c += dc;
  }
  return out;
}

export const FanoronaGame: React.FC = () => {
  const init = useCallback(initFanorona, []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('fanorona', init);
  const [selected, setSelected] = useState<[number, number] | null>(null);

  const grid = state.board;

  const handleCell = (r: number, c: number) => {
    if (state.winner !== null) return;
    if (selected) {
      const [sr, sc] = selected;
      const isAdj = fanoronaNeighbors(sr, sc).some(([nr, nc]) => nr === r && nc === c);
      if (isAdj && grid[r][c] === null) {
        setSelected(null);
        applyTurn((b, turn) => {
          const next = b.map((row) => [...row]);
          next[sr][sc] = null;
          next[r][c] = turn;
          const opp: 1 | 2 = turn === 1 ? 2 : 1;
          const dr = r - sr;
          const dc = c - sc;
          const approach = collectLineCaptures(next, r, c, dr, dc, opp);
          const withdraw = collectLineCaptures(next, sr, sc, -dr, -dc, opp);
          const captured = approach.length >= withdraw.length ? approach : withdraw;
          for (const [cr, cc] of captured) next[cr][cc] = null;

          const oppRemaining = next.some((row) => row.some((v) => v === opp));
          return {
            nextBoard: next,
            nextTurn: opp,
            winner: oppRemaining ? null : turn,
            winnerDetail: oppRemaining ? '' : 'Captured all enemy stones!',
            statusNote: captured.length > 0 ? `Line capture! Removed ${captured.length} stone(s)` : null,
            soundType: captured.length > 0 ? 'flip' : 'move',
          };
        });
        return;
      }
    }

    if (grid[r][c] === state.turn) setSelected([r, c]);
    else setSelected(null);
  };

  const validTargets = new Set(
    selected
      ? fanoronaNeighbors(selected[0], selected[1])
          .filter(([nr, nc]) => grid[nr][nc] === null)
          .map(([nr, nc]) => `${nr},${nc}`)
      : []
  );

  return (
    <TwoPlayerShell
      title="Fanorona (5×5)"
      rules="Slide a stone 1 step along any connected line to an empty point. Moving toward or away from a contiguous line of opponent stones sweeps and captures the entire line!"
      p1Label="Amber"
      p2Label="Sky"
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
      <div className="w-full max-w-[440px] aspect-square p-4 rounded-3xl bg-[#161920] border border-white/[0.11] grid grid-cols-5 grid-rows-5 gap-2">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isTarget = validTargets.has(`${r},${c}`);
            const isDiagNode = (r + c) % 2 === 0;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                className={`relative rounded-2xl border flex items-center justify-center cursor-pointer transition-all ${
                  isSel
                    ? 'bg-amber-500/20 border-amber-400'
                    : isTarget
                    ? 'bg-emerald-500/20 border-emerald-400'
                    : isDiagNode
                    ? 'bg-[#1d212b]/90 border-white/[0.11]'
                    : 'bg-[#101216]/90 border-white/[0.08]'
                }`}
              >
                {cell && (
                  <span
                    className={`w-[70%] h-[70%] rounded-full border-2 shadow ${
                      cell === 1
                        ? 'bg-gradient-to-br from-amber-300 to-amber-600 border-amber-100'
                        : 'bg-gradient-to-br from-sky-300 to-sky-600 border-sky-100'
                    }`}
                  />
                )}
                {isTarget && <span className="w-3 h-3 rounded-full bg-emerald-400" />}
              </button>
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 7. ALQUERQUE (5x5 Medieval Jump-Capture Ancestor of Checkers)
 * ========================================================================== */
function initAlquerque(): (1 | 2 | null)[][] {
  const b: (1 | 2 | null)[][] = Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 5 }, () => (r < 2 ? 2 : r > 2 ? 1 : null))
  );
  b[2][0] = 2;
  b[2][1] = 2;
  b[2][2] = null;
  b[2][3] = 1;
  b[2][4] = 1;
  return b;
}

function getAlquerqueJumps(grid: (1 | 2 | null)[][], r: number, c: number): [number, number, number, number][] {
  const p = grid[r][c];
  if (!p) return [];
  const opp = p === 1 ? 2 : 1;
  const out: [number, number, number, number][] = [];
  for (const [nr, nc] of fanoronaNeighbors(r, c)) {
    const dr = nr - r;
    const dc = nc - c;
    const tr = nr + dr;
    const tc = nc + dc;
    if (tr >= 0 && tr < 5 && tc >= 0 && tc < 5 && grid[nr][nc] === opp && grid[tr][tc] === null) {
      out.push([tr, tc, nr, nc]);
    }
  }
  return out;
}

export const AlquerqueGame: React.FC = () => {
  const init = useCallback(
    () => ({ grid: initAlquerque(), chain: null as [number, number] | null }),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('alquerque', init);
  const [selected, setSelected] = useState<[number, number] | null>(null);

  const { grid, chain } = state.board;
  const activeSel = chain ?? selected;
  const anyJump = grid.some((row, r) =>
    row.some((v, c) => v === state.turn && getAlquerqueJumps(grid, r, c).length > 0)
  );

  const handleCell = (r: number, c: number) => {
    if (state.winner !== null) return;
    if (activeSel) {
      const [sr, sc] = activeSel;
      const jump = getAlquerqueJumps(grid, sr, sc).find(([tr, tc]) => tr === r && tc === c);
      if (jump) {
        const [tr, tc, mr, mc] = jump;
        setSelected(null);
        applyTurn((b, turn) => {
          const next = b.grid.map((row) => [...row]);
          next[sr][sc] = null;
          next[mr][mc] = null;
          next[tr][tc] = turn;
          if (getAlquerqueJumps(next, tr, tc).length > 0) {
            return {
              nextBoard: { grid: next, chain: [tr, tc] },
              nextTurn: turn,
              statusNote: 'Multi-jump! Continue capturing',
            };
          }
          const opp: 1 | 2 = turn === 1 ? 2 : 1;
          const oppAlive = next.some((row) => row.some((v) => v === opp));
          return {
            nextBoard: { grid: next, chain: null },
            nextTurn: opp,
            winner: oppAlive ? null : turn,
            winnerDetail: oppAlive ? '' : 'Captured all opponent stones!',
          };
        });
        return;
      }

      if (!anyJump && !chain && grid[r][c] === null && fanoronaNeighbors(sr, sc).some(([nr, nc]) => nr === r && nc === c)) {
        setSelected(null);
        applyTurn((b, turn) => {
          const next = b.grid.map((row) => [...row]);
          next[sr][sc] = null;
          next[r][c] = turn;
          const opp: 1 | 2 = turn === 1 ? 2 : 1;
          return { nextBoard: { grid: next, chain: null }, nextTurn: opp };
        });
        return;
      }
    }

    if (!chain && grid[r][c] === state.turn) {
      if (anyJump && getAlquerqueJumps(grid, r, c).length === 0) return;
      setSelected([r, c]);
    } else if (!chain) {
      setSelected(null);
    }
  };

  const validTargets = new Set<string>();
  if (activeSel) {
    for (const [tr, tc] of getAlquerqueJumps(grid, activeSel[0], activeSel[1])) {
      validTargets.add(`${tr},${tc}`);
    }
    if (!anyJump && !chain) {
      for (const [nr, nc] of fanoronaNeighbors(activeSel[0], activeSel[1])) {
        if (grid[nr][nc] === null) validTargets.add(`${nr},${nc}`);
      }
    }
  }

  return (
    <TwoPlayerShell
      title="Alquerque (5×5)"
      rules="Move 1 step along grid lines or jump over an adjacent enemy stone to capture it. Jumps are mandatory and multi-jump chains continue automatically."
      p1Label="Amber"
      p2Label="Sky"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={anyJump ? 'Forced jump capture available!' : state.statusNote}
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
      <div className="w-full max-w-[440px] aspect-square p-4 rounded-3xl bg-[#161920] border border-white/[0.11] grid grid-cols-5 grid-rows-5 gap-2">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const isSel = activeSel?.[0] === r && activeSel?.[1] === c;
            const isTarget = validTargets.has(`${r},${c}`);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                className={`rounded-2xl border flex items-center justify-center cursor-pointer transition-all ${
                  isSel
                    ? 'bg-amber-500/20 border-amber-400'
                    : isTarget
                    ? 'bg-emerald-500/20 border-emerald-400'
                    : 'bg-[#101216]/90 border-white/[0.08] hover:border-white/[0.15]'
                }`}
              >
                {cell && (
                  <span
                    className={`w-[70%] h-[70%] rounded-full border-2 shadow ${
                      cell === 1
                        ? 'bg-gradient-to-br from-amber-300 to-amber-600 border-amber-100'
                        : 'bg-gradient-to-br from-sky-300 to-sky-600 border-sky-100'
                    }`}
                  />
                )}
                {isTarget && <span className="w-3 h-3 rounded-full bg-emerald-400" />}
              </button>
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 8. VIKING HNEFATAFL (7x7 Brandubh King's Escape)
 * ========================================================================== */
type HnefPiece = 'K' | 'D' | 'A' | null;

function initHnefatafl(): HnefPiece[][] {
  const b: HnefPiece[][] = Array.from({ length: 7 }, () => Array<HnefPiece>(7).fill(null));
  b[3][3] = 'K';
  b[3][2] = 'D';
  b[3][4] = 'D';
  b[2][3] = 'D';
  b[4][3] = 'D';
  const attackers: [number, number][] = [
    [0, 3], [1, 3], [5, 3], [6, 3], [3, 0], [3, 1], [3, 5], [3, 6],
  ];
  for (const [r, c] of attackers) b[r][c] = 'A';
  return b;
}

function isRestrictedSquare(r: number, c: number): boolean {
  return (r === 3 && c === 3) || ((r === 0 || r === 6) && (c === 0 || c === 6));
}

function getRookMoves(b: HnefPiece[][], r: number, c: number): [number, number][] {
  const piece = b[r][c];
  if (!piece) return [];
  const out: [number, number][] = [];
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 7 && nc >= 0 && nc < 7 && b[nr][nc] === null) {
      if (piece === 'K' || !isRestrictedSquare(nr, nc)) {
        out.push([nr, nc]);
      }
      nr += dr;
      nc += dc;
    }
  }
  return out;
}

export const HnefataflGame: React.FC = () => {
  const init = useCallback(initHnefatafl, []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('hnefatafl', init);
  const [selected, setSelected] = useState<[number, number] | null>(null);

  const grid = state.board;
  const isTurnPiece = (p: HnefPiece, turn: 1 | 2) =>
    turn === 1 ? p === 'K' || p === 'D' : p === 'A';

  const handleCell = (r: number, c: number) => {
    if (state.winner !== null) return;
    if (selected) {
      const [sr, sc] = selected;
      const moves = getRookMoves(grid, sr, sc);
      if (moves.some(([mr, mc]) => mr === r && mc === c)) {
        setSelected(null);
        applyTurn((b, turn) => {
          const next = b.map((row) => [...row]);
          const moved = next[sr][sc];
          next[sr][sc] = null;
          next[r][c] = moved;

          // Custodian capture checks around (r, c)
          const isHostile = (rr: number, cc: number, attackerTurn: 1 | 2): boolean => {
            if (rr < 0 || rr >= 7 || cc < 0 || cc >= 7) return false;
            const p = next[rr][cc];
            if (attackerTurn === 1) return p === 'D' || p === 'K' || (p === null && isRestrictedSquare(rr, cc));
            return p === 'A' || (p === null && isRestrictedSquare(rr, cc));
          };

          for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const ar = r + dr;
            const ac = c + dc;
            const br = r + dr * 2;
            const bc = c + dc * 2;
            if (ar < 0 || ar >= 7 || ac < 0 || ac >= 7) continue;
            const adj = next[ar][ac];
            if (turn === 1 && adj === 'A' && isHostile(br, bc, 1)) {
              next[ar][ac] = null;
            } else if (turn === 2 && adj === 'D' && isHostile(br, bc, 2)) {
              next[ar][ac] = null;
            }
          }

          // Check King escape to corner (P1 wins)
          if (moved === 'K' && (r === 0 || r === 6) && (c === 0 || c === 6)) {
            return {
              nextBoard: next,
              nextTurn: 2,
              winner: 1,
              winnerDetail: 'The Viking King escaped to the corner!',
            };
          }

          // Check King capture (surrounded on all 4 orthogonal sides by Attackers or throne/edge)
          let kr = -1;
          let kc = -1;
          for (let i = 0; i < 7; i++) {
            for (let j = 0; j < 7; j++) {
              if (next[i][j] === 'K') {
                kr = i;
                kc = j;
              }
            }
          }
          const kingCaptured =
            kr === -1 ||
            [[-1, 0], [1, 0], [0, -1], [0, 1]].every(([dr, dc]) => {
              const nr = kr + dr;
              const nc = kc + dc;
              if (nr < 0 || nr >= 7 || nc < 0 || nc >= 7) return true;
              return next[nr][nc] === 'A' || isRestrictedSquare(nr, nc);
            });

          return {
            nextBoard: next,
            nextTurn: turn === 1 ? 2 : 1,
            winner: kingCaptured ? 2 : null,
            winnerDetail: kingCaptured ? 'Raiders surrounded and captured the King!' : '',
          };
        });
        return;
      }
    }

    if (isTurnPiece(grid[r][c], state.turn)) setSelected([r, c]);
    else setSelected(null);
  };

  const validTargets = new Set(
    selected ? getRookMoves(grid, selected[0], selected[1]).map(([r, c]) => `${r},${c}`) : []
  );

  return (
    <TwoPlayerShell
      title="Viking Hnefatafl (7×7)"
      rules="All pieces slide orthogonally like Chess Rooks. Defenders (Player 1) try to escort the Golden King to any corner square. Raiders (Player 2) capture by sandwiching Defenders between two Raiders, and win by surrounding the King on all 4 orthogonal sides."
      p1Label="King & Defenders"
      p2Label="Raiders"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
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
      <div className="w-full max-w-[480px] aspect-square p-2.5 rounded-2xl bg-[#161920] border border-white/[0.11] grid grid-cols-7 grid-rows-7 gap-1">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const restricted = isRestrictedSquare(r, c);
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isTarget = validTargets.has(`${r},${c}`);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                className={`relative rounded-lg border flex items-center justify-center cursor-pointer transition-all ${
                  isSel
                    ? 'bg-amber-500/20 border-amber-400'
                    : isTarget
                    ? 'bg-emerald-500/20 border-emerald-400'
                    : restricted
                    ? 'bg-amber-950/50 border-amber-600/40'
                    : 'bg-slate-950/75 border-white/[0.08] hover:border-white/[0.15]'
                }`}
              >
                {cell === 'K' && (
                  <span className="w-[78%] h-[78%] rounded-full bg-gradient-to-br from-amber-300 to-amber-500 border-2 border-white flex items-center justify-center text-slate-950 shadow-lg">
                    <Crown className="w-4 h-4" />
                  </span>
                )}
                {cell === 'D' && (
                  <span className="w-[68%] h-[68%] rounded-full bg-amber-500/80 border-2 border-amber-200 flex items-center justify-center text-slate-950">
                    <Shield className="w-3.5 h-3.5" />
                  </span>
                )}
                {cell === 'A' && (
                  <span className="w-[68%] h-[68%] rounded-full bg-sky-600 border-2 border-sky-200 flex items-center justify-center text-white">
                    <Swords className="w-3.5 h-3.5" />
                  </span>
                )}
                {isTarget && <span className="w-3 h-3 rounded-full bg-emerald-400" />}
              </button>
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};
