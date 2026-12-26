import React, { useCallback, useState } from 'react';
import { TwoPlayerShell } from '../TwoPlayerShell';
import { use2PGame } from '../use2PGame';

/* Shared N-in-a-row checker for rectangular grids */
function findLineWin(
  grid: (1 | 2 | null)[][],
  needed: number
): { winner: 1 | 2; line: [number, number][] } | null {
  const rows = grid.length;
  const cols = grid[0].length;
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = grid[r][c];
      if (!p) continue;
      for (const [dr, dc] of dirs) {
        const line: [number, number][] = [[r, c]];
        for (let k = 1; k < needed; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr][nc] !== p) break;
          line.push([nr, nc]);
        }
        if (line.length === needed) return { winner: p, line };
      }
    }
  }
  return null;
}

/* ============================================================================
 * 1 & 2. CONNECT FOUR (7x6) & CONNECT FIVE (9x7)
 * ========================================================================== */
const GravityConnectGame: React.FC<{
  gameId: string;
  title: string;
  rows: number;
  cols: number;
  needed: number;
}> = ({ gameId, title, rows, cols, needed }) => {
  const init = useCallback(
    () => Array.from({ length: rows }, () => Array<1 | 2 | null>(cols).fill(null)),
    [rows, cols]
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame(gameId, init);
  const grid = state.board;
  const winInfo = findLineWin(grid, needed);
  const winSet = new Set(winInfo ? winInfo.line.map(([r, c]) => `${r},${c}`) : []);

  const dropCol = (c: number) => {
    applyTurn((b, turn) => {
      let targetRow = -1;
      for (let r = rows - 1; r >= 0; r--) {
        if (b[r][c] === null) {
          targetRow = r;
          break;
        }
      }
      if (targetRow === -1) return null;
      const next = b.map((row) => [...row]);
      next[targetRow][c] = turn;
      const w = findLineWin(next, needed);
      const full = next[0].every((v) => v !== null);
      return {
        nextBoard: next,
        nextTurn: turn === 1 ? 2 : 1,
        winner: w ? w.winner : full ? 'draw' : null,
        winnerDetail: w ? `${needed} in a row!` : full ? 'All columns filled' : '',
      };
    });
  };

  return (
    <TwoPlayerShell
      title={title}
      rules={`Take turns dropping colored discs into any non-full column. Discs fall to the lowest open slot. First player to connect ${needed} discs horizontally, vertically, or diagonally wins!`}
      p1Label="Crimson"
      p2Label="Sky"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="p-3 sm:p-4 rounded-3xl bg-[#161920] border border-white/[0.11] shadow-2xl">
        <div
          className="grid gap-1.5 sm:gap-2"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {grid.map((row, r) =>
            row.map((cell, c) => {
              const isWin = winSet.has(`${r},${c}`);
              return (
                <button
                  key={`${r}-${c}`}
                  onClick={() => dropCol(c)}
                  disabled={state.winner !== null || grid[0][c] !== null}
                  className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-[#101216] border border-white/[0.08] flex items-center justify-center cursor-pointer hover:border-amber-400/60 transition-all"
                  aria-label={`Column ${c + 1} Row ${r + 1}`}
                >
                  {cell && (
                    <span
                      className={`w-[82%] h-[82%] rounded-full shadow-inner ${
                        cell === 1
                          ? 'bg-gradient-to-br from-rose-400 to-rose-600'
                          : 'bg-gradient-to-br from-sky-300 to-sky-600'
                      } ${isWin ? 'ring-2 ring-amber-300 scale-105' : ''}`}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </TwoPlayerShell>
  );
};

export const ConnectFourGame: React.FC = () => (
  <GravityConnectGame gameId="connect-four" title="Connect Four (7×6)" rows={6} cols={7} needed={4} />
);

export const ConnectFiveGame: React.FC = () => (
  <GravityConnectGame gameId="connect-five" title="Connect Five (9×7)" rows={7} cols={9} needed={5} />
);

/* ============================================================================
 * 3. ULTIMATE TIC-TAC-TOE (9 Nested 3x3 Boards)
 * ========================================================================== */
const TTT_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function checkMiniTTT(cells: (1 | 2 | null)[]): 1 | 2 | 'draw' | null {
  for (const [a, b, c] of TTT_LINES) {
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) return cells[a];
  }
  return cells.every((x) => x !== null) ? 'draw' : null;
}

interface UltimateTTTState {
  boards: (1 | 2 | null)[][];
  macro: (1 | 2 | 'draw' | null)[];
  targetBoard: number | null; // null = free choice of any non-finished board
}

export const UltimateTTTGame: React.FC = () => {
  const init = useCallback(
    (): UltimateTTTState => ({
      boards: Array.from({ length: 9 }, () => Array<1 | 2 | null>(9).fill(null)),
      macro: Array<1 | 2 | 'draw' | null>(9).fill(null),
      targetBoard: null,
    }),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('ultimate-ttt', init);
  const { boards, macro, targetBoard } = state.board;

  const playCell = (bIdx: number, cIdx: number) => {
    applyTurn((b, turn) => {
      if (b.macro[bIdx] !== null) return null;
      if (b.targetBoard !== null && b.targetBoard !== bIdx) return null;
      if (b.boards[bIdx][cIdx] !== null) return null;

      const nextBoards = b.boards.map((sub, i) => (i === bIdx ? [...sub] : sub));
      nextBoards[bIdx][cIdx] = turn;

      const nextMacro = [...b.macro];
      nextMacro[bIdx] = checkMiniTTT(nextBoards[bIdx]);

      const macroClean = nextMacro.map((m) => (m === 1 || m === 2 ? m : null));
      let overallWinner: 1 | 2 | 'draw' | null = checkMiniTTT(macroClean);
      if (overallWinner === null && nextMacro.every((m) => m !== null)) {
        overallWinner = 'draw';
      }

      const nextTarget = nextMacro[cIdx] === null ? cIdx : null;
      return {
        nextBoard: { boards: nextBoards, macro: nextMacro, targetBoard: nextTarget },
        nextTurn: turn === 1 ? 2 : 1,
        winner: overallWinner,
        winnerDetail:
          overallWinner && overallWinner !== 'draw'
            ? 'Claimed 3 macro boards in a row!'
            : overallWinner === 'draw'
            ? 'All macro boards resolved'
            : '',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Ultimate Tic-Tac-Toe"
      rules="Win 3 mini-boards in a row on the 3×3 macro grid. Your cell choice inside a mini-board sends your opponent to that corresponding mini-board (unless already won/full, granting a free board choice)."
      p1Label="Player 1 (X)"
      p2Label="Player 2 (O)"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={
        targetBoard !== null
          ? `Must play inside highlighted Board #${targetBoard + 1}`
          : 'Free choice: play in any open mini-board'
      }
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-[500px] aspect-square grid grid-cols-3 gap-2.5 p-3 rounded-3xl bg-[#161920] border border-white/[0.11]">
        {boards.map((sub, bIdx) => {
          const macroResult = macro[bIdx];
          const isTarget =
            state.winner === null &&
            macroResult === null &&
            (targetBoard === null || targetBoard === bIdx);

          return (
            <div
              key={bIdx}
              className={`relative rounded-2xl p-1.5 grid grid-cols-3 gap-1 border transition-all ${
                macroResult === 1
                  ? 'bg-amber-500/20 border-amber-400'
                  : macroResult === 2
                  ? 'bg-sky-500/20 border-sky-400'
                  : isTarget
                  ? 'bg-slate-800/95 border-emerald-400/70 ring-1 ring-emerald-400/40'
                  : 'bg-[#101216]/85 border-white/[0.08] opacity-65'
              }`}
            >
              {sub.map((cell, cIdx) => (
                <button
                  key={cIdx}
                  onClick={() => playCell(bIdx, cIdx)}
                  disabled={!isTarget || cell !== null}
                  className={`aspect-square rounded-md bg-[#101216]/95 border border-white/[0.08] flex items-center justify-center font-bold text-xs sm:text-sm ${
                    isTarget && cell === null ? 'hover:bg-[#1d212b] cursor-pointer' : 'cursor-default'
                  } ${cell === 1 ? 'text-amber-400' : 'text-sky-400'}`}
                >
                  {cell === 1 ? 'X' : cell === 2 ? 'O' : ''}
                </button>
              ))}
              {macroResult !== null && (
                <div className="absolute inset-0 rounded-2xl bg-slate-950/65 flex items-center justify-center font-display text-3xl font-extrabold pointer-events-none">
                  <span className={macroResult === 1 ? 'text-amber-400' : macroResult === 2 ? 'text-sky-400' : 'text-slate-400'}>
                    {macroResult === 1 ? 'X' : macroResult === 2 ? 'O' : '—'}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 4. MISERE TIC-TAC-TOE (3x3 Reverse: 3-in-a-row LOSES)
 * ========================================================================== */
export const MisereTTTGame: React.FC = () => {
  const init = useCallback(() => Array<1 | 2 | null>(9).fill(null), []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('misere-ttt', init);
  const cells = state.board;

  const playCell = (idx: number) => {
    applyTurn((b, turn) => {
      if (b[idx] !== null) return null;
      const next = [...b];
      next[idx] = turn;
      const lineMaker = checkMiniTTT(next);
      const opp: 1 | 2 = turn === 1 ? 2 : 1;
      return {
        nextBoard: next,
        nextTurn: opp,
        winner: lineMaker === 1 || lineMaker === 2 ? opp : lineMaker === 'draw' ? 'draw' : null,
        winnerDetail:
          lineMaker === 1 || lineMaker === 2
            ? `Player ${turn} made 3-in-a-row and lost!`
            : lineMaker === 'draw'
            ? 'Board full with no 3-in-a-row'
            : '',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Misère Tic-Tac-Toe"
      rules="Reverse Tic-Tac-Toe! Place X (Player 1) or O (Player 2). Whoever completes 3-in-a-row of their OWN symbol LOSES!"
      p1Label="Player 1 (X)"
      p2Label="Player 2 (O)"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-[340px] aspect-square grid grid-cols-3 gap-2.5 p-3.5 rounded-3xl bg-[#161920] border border-white/[0.11]">
        {cells.map((cell, idx) => (
          <button
            key={idx}
            onClick={() => playCell(idx)}
            disabled={state.winner !== null || cell !== null}
            className="rounded-2xl bg-[#101216] border border-white/[0.08] hover:border-amber-400/50 flex items-center justify-center font-display text-4xl font-extrabold cursor-pointer disabled:cursor-default"
          >
            <span className={cell === 1 ? 'text-amber-400' : 'text-sky-400'}>
              {cell === 1 ? 'X' : cell === 2 ? 'O' : ''}
            </span>
          </button>
        ))}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 5. NOTAKTO (3-Board Shared X: Last to complete 3-in-a-row LOSES)
 * ========================================================================== */
function isBoardDead(cells: boolean[]): boolean {
  return TTT_LINES.some(([a, b, c]) => cells[a] && cells[b] && cells[c]);
}

export const NotaktoGame: React.FC = () => {
  const init = useCallback(
    () => [Array(9).fill(false), Array(9).fill(false), Array(9).fill(false)] as boolean[][],
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('notakto', init);
  const boards = state.board;

  const playCell = (bIdx: number, cIdx: number) => {
    applyTurn((b, turn) => {
      if (isBoardDead(b[bIdx]) || b[bIdx][cIdx]) return null;
      const next = b.map((arr, i) => (i === bIdx ? [...arr] : arr));
      next[bIdx][cIdx] = true;
      const allDead = next.every((arr) => isBoardDead(arr));
      const opp: 1 | 2 = turn === 1 ? 2 : 1;
      return {
        nextBoard: next,
        nextTurn: opp,
        winner: allDead ? opp : null,
        winnerDetail: allDead ? `Player ${turn} killed the last live board!` : '',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Notakto (3-Board Shared X)"
      rules="Both players place the SAME 'X' piece across 3 boards. Whenever a board gets 3 X's in a row, that board dies. Whoever is forced to kill the LAST remaining board LOSES!"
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-3xl">
        {boards.map((sub, bIdx) => {
          const dead = isBoardDead(sub);
          return (
            <div
              key={bIdx}
              className={`p-3 rounded-2xl border grid grid-cols-3 gap-1.5 transition-all ${
                dead
                  ? 'bg-rose-950/30 border-rose-500/40 opacity-50'
                  : 'bg-[#161920] border-white/[0.11]'
              }`}
            >
              {sub.map((hasX, cIdx) => (
                <button
                  key={cIdx}
                  onClick={() => playCell(bIdx, cIdx)}
                  disabled={dead || hasX || state.winner !== null}
                  className="aspect-square rounded-lg bg-[#101216] border border-white/[0.08] hover:border-amber-400/50 flex items-center justify-center font-display text-2xl font-bold text-amber-400 cursor-pointer disabled:cursor-default"
                >
                  {hasX ? 'X' : ''}
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 6. ORDER & CHAOS (6x6 Asymmetric Mind Game)
 * ========================================================================== */
function hasFiveOfSameSymbol(grid: ('X' | 'O' | null)[][]): boolean {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      const sym = grid[r][c];
      if (!sym) continue;
      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let k = 1; k < 5; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr >= 0 && nr < 6 && nc >= 0 && nc < 6 && grid[nr][nc] === sym) count++;
          else break;
        }
        if (count === 5) return true;
      }
    }
  }
  return false;
}

export const OrderAndChaosGame: React.FC = () => {
  const init = useCallback(
    () => Array.from({ length: 6 }, () => Array<'X' | 'O' | null>(6).fill(null)),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('order-and-chaos', init);
  const [chosenSym, setChosenSym] = useState<'X' | 'O'>('X');
  const grid = state.board;

  const playCell = (r: number, c: number) => {
    applyTurn((b, turn) => {
      if (b[r][c] !== null) return null;
      const next = b.map((row) => [...row]);
      next[r][c] = chosenSym;
      const orderWins = hasFiveOfSameSymbol(next);
      const full = next.every((row) => row.every((v) => v !== null));
      return {
        nextBoard: next,
        nextTurn: turn === 1 ? 2 : 1,
        winner: orderWins ? 1 : full ? 2 : null,
        winnerDetail: orderWins
          ? 'Order aligned 5 matching symbols!'
          : full
          ? 'Chaos prevented every 5-in-a-row!'
          : '',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Order & Chaos (6×6)"
      rules="Both players may choose to place EITHER an X or an O on any empty cell! Player 1 (Order) wins if 5 X's or 5 O's align in a row. Player 2 (Chaos) wins if the 6×6 board fills without any 5-in-a-row."
      p1Label="Order"
      p2Label="Chaos"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      extraControls={
        <div className="inline-flex rounded-xl bg-[#101216] p-1 border border-white/[0.08]">
          {(['X', 'O'] as const).map((sym) => (
            <button
              key={sym}
              onClick={() => setChosenSym(sym)}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                chosenSym === sym ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
              }`}
            >
              Place {sym}
            </button>
          ))}
        </div>
      }
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-[420px] aspect-square grid grid-cols-6 gap-1.5 p-3 rounded-2xl bg-[#161920] border border-white/[0.11]">
        {grid.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              onClick={() => playCell(r, c)}
              disabled={state.winner !== null || cell !== null}
              className="rounded-lg bg-[#101216] border border-white/[0.08] hover:border-emerald-400/50 flex items-center justify-center font-display text-xl font-bold cursor-pointer disabled:cursor-default"
            >
              <span className={cell === 'X' ? 'text-amber-400' : 'text-sky-400'}>
                {cell ?? ''}
              </span>
            </button>
          ))
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 7. SLIDE FIVE (5x5 Quixo-style Outer Border Slide)
 * ========================================================================== */
export const SlideFiveGame: React.FC = () => {
  const init = useCallback(
    () => Array.from({ length: 5 }, () => Array<1 | 2 | null>(5).fill(null)),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('slide-five', init);
  const [picked, setPicked] = useState<[number, number] | null>(null);
  const grid = state.board;

  const isBorder = (r: number, c: number) => r === 0 || r === 4 || c === 0 || c === 4;

  const slideTargets = (r: number, c: number): [number, number][] => {
    const out: [number, number][] = [];
    if (r !== 0) out.push([0, c]);
    if (r !== 4) out.push([4, c]);
    if (c !== 0) out.push([r, 0]);
    if (c !== 4) out.push([r, 4]);
    return out;
  };

  const handleCell = (r: number, c: number) => {
    if (state.winner !== null) return;
    if (picked) {
      const [pr, pc] = picked;
      const targets = slideTargets(pr, pc);
      if (targets.some(([tr, tc]) => tr === r && tc === c)) {
        setPicked(null);
        applyTurn((b, turn) => {
          const next = b.map((row) => [...row]);
          if (r === pr) {
            if (c === 0) {
              for (let col = pc; col > 0; col--) next[pr][col] = next[pr][col - 1];
              next[pr][0] = turn;
            } else {
              for (let col = pc; col < 4; col++) next[pr][col] = next[pr][col + 1];
              next[pr][4] = turn;
            }
          } else {
            if (r === 0) {
              for (let row = pr; row > 0; row--) next[row][pc] = next[row - 1][pc];
              next[0][pc] = turn;
            } else {
              for (let row = pr; row < 4; row++) next[row][pc] = next[row + 1][pc];
              next[4][pc] = turn;
            }
          }
          const w = findLineWin(next, 5);
          return {
            nextBoard: next,
            nextTurn: turn === 1 ? 2 : 1,
            winner: w ? w.winner : null,
            winnerDetail: w ? 'Aligned 5 in a row!' : '',
          };
        });
        return;
      }
    }

    if (isBorder(r, c) && (grid[r][c] === null || grid[r][c] === state.turn)) {
      setPicked([r, c]);
    } else {
      setPicked(null);
    }
  };

  const targetSet = new Set(picked ? slideTargets(picked[0], picked[1]).map(([r, c]) => `${r},${c}`) : []);

  return (
    <TwoPlayerShell
      title="Slide Five (5×5)"
      rules="Step 1: Pick any outer-edge tile that is blank or shows YOUR symbol. Step 2: Click an opposite end of that same row or column to push your tile in and shift the line! First to align 5 wins."
      p1Label="Player 1 (X)"
      p2Label="Player 2 (O)"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={picked ? 'Now click a glowing green end of the row/column to slide in' : 'Select an outer-edge blank or friendly tile'}
      canUndo={canUndo}
      onUndo={() => {
        setPicked(null);
        undo();
      }}
      onReset={() => {
        setPicked(null);
        reset();
      }}
    >
      <div className="w-full max-w-[400px] aspect-square grid grid-cols-5 gap-2 p-3 rounded-3xl bg-[#161920] border border-white/[0.11]">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const border = isBorder(r, c);
            const isPicked = picked?.[0] === r && picked?.[1] === c;
            const isTarget = targetSet.has(`${r},${c}`);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                className={`rounded-xl border flex items-center justify-center font-display text-2xl font-bold transition-all ${
                  isPicked
                    ? 'bg-amber-500/25 border-amber-400'
                    : isTarget
                    ? 'bg-emerald-500/25 border-emerald-400 animate-pulse cursor-pointer'
                    : border
                    ? 'bg-[#101216] border-white/[0.11] hover:border-amber-400/50 cursor-pointer'
                    : 'bg-[#101216]/70 border-slate-800/70 cursor-default'
                }`}
              >
                <span className={cell === 1 ? 'text-amber-400' : 'text-sky-400'}>
                  {cell === 1 ? 'X' : cell === 2 ? 'O' : ''}
                </span>
              </button>
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 8. PENTE (13x13 Five-in-a-Row OR 5 Pair Captures)
 * ========================================================================== */
interface PenteState {
  grid: (1 | 2 | null)[][];
  captures: { p1: number; p2: number }; // pairs captured
}

export const PenteGame: React.FC = () => {
  const init = useCallback(
    (): PenteState => ({
      grid: Array.from({ length: 13 }, () => Array<1 | 2 | null>(13).fill(null)),
      captures: { p1: 0, p2: 0 },
    }),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('pente', init);
  const { grid, captures } = state.board;

  const placeStone = (r: number, c: number) => {
    applyTurn((b, turn) => {
      if (b.grid[r][c] !== null) return null;
      const next = b.grid.map((row) => [...row]);
      next[r][c] = turn;
      const opp: 1 | 2 = turn === 1 ? 2 : 1;
      let capturedPairs = 0;

      for (const [dr, dc] of [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]) {
        const r1 = r + dr;
        const c1 = c + dc;
        const r2 = r + dr * 2;
        const c2 = c + dc * 2;
        const r3 = r + dr * 3;
        const c3 = c + dc * 3;
        if (
          r3 >= 0 && r3 < 13 && c3 >= 0 && c3 < 13 &&
          next[r1][c1] === opp && next[r2][c2] === opp && next[r3][c3] === turn
        ) {
          next[r1][c1] = null;
          next[r2][c2] = null;
          capturedPairs++;
        }
      }

      const nextCaps = {
        p1: turn === 1 ? b.captures.p1 + capturedPairs : b.captures.p1,
        p2: turn === 2 ? b.captures.p2 + capturedPairs : b.captures.p2,
      };
      const lineWin = findLineWin(next, 5);
      const capWin = nextCaps.p1 >= 5 || nextCaps.p2 >= 5;
      return {
        nextBoard: { grid: next, captures: nextCaps },
        nextTurn: opp,
        winner: lineWin ? lineWin.winner : capWin ? turn : null,
        winnerDetail: lineWin
          ? 'Aligned 5 stones in a row!'
          : capWin
          ? 'Captured 5 pairs (10 enemy stones)!'
          : '',
        statusNote: capturedPairs > 0 ? `Flank capture! +${capturedPairs} pair(s)` : null,
        soundType: capturedPairs > 0 ? 'flip' : 'move',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Pente (13×13)"
      rules="Win by placing 5 stones in a row OR capturing 5 pairs of enemy stones! Sandwich exactly TWO enemy stones between two of yours (X-O-O-X) along any line to capture them."
      p1Label={`Emerald (${captures.p1}/5 pairs)`}
      p2Label={`Amber (${captures.p2}/5 pairs)`}
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={state.statusNote}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div
        className="w-full max-w-[520px] aspect-square grid p-2.5 rounded-2xl bg-[#272219] border border-emerald-700/40 shadow-2xl"
        style={{
          gridTemplateColumns: 'repeat(13, minmax(0, 1fr))',
          gridTemplateRows: 'repeat(13, minmax(0, 1fr))',
        }}
      >
        {grid.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              onClick={() => placeStone(r, c)}
              disabled={state.winner !== null || cell !== null}
              className="relative flex items-center justify-center cursor-pointer disabled:cursor-default"
            >
              <span className="absolute inset-x-0 h-[1px] bg-amber-200/20 pointer-events-none" />
              <span className="absolute inset-y-0 w-[1px] bg-amber-200/20 pointer-events-none" />
              {cell && (
                <span
                  className={`w-[82%] h-[82%] rounded-full z-10 shadow ${
                    cell === 1
                      ? 'bg-gradient-to-br from-emerald-300 to-emerald-600'
                      : 'bg-gradient-to-br from-amber-200 to-amber-500'
                  }`}
                />
              )}
            </button>
          ))
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 9. GOBBLET GOBBLERS (3x3 Nested Size-Stacking)
 * ========================================================================== */
interface GobbletPiece {
  owner: 1 | 2;
  size: 1 | 2 | 3; // 1=S, 2=M, 3=L
}
interface GobbletState {
  stacks: GobbletPiece[][]; // 9 cells
  reserves: { p1: [number, number, number]; p2: [number, number, number] }; // counts of S,M,L
}

function checkGobbletWin(stacks: GobbletPiece[][]): 1 | 2 | null {
  const tops = stacks.map((st) => (st.length > 0 ? st[st.length - 1].owner : null));
  const res = checkMiniTTT(tops);
  return res === 1 || res === 2 ? res : null;
}

export const GobbletGame: React.FC = () => {
  const init = useCallback(
    (): GobbletState => ({
      stacks: Array.from({ length: 9 }, () => []),
      reserves: { p1: [2, 2, 2], p2: [2, 2, 2] },
    }),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('gobblet', init);
  const [selectedSize, setSelectedSize] = useState<1 | 2 | 3>(3);
  const [moveFromCell, setMoveFromCell] = useState<number | null>(null);

  const { stacks, reserves } = state.board;
  const activeRes = state.turn === 1 ? reserves.p1 : reserves.p2;

  const handleCell = (idx: number) => {
    if (state.winner !== null) return;
    const cellStack = stacks[idx];
    const top = cellStack[cellStack.length - 1];

    if (moveFromCell !== null) {
      if (moveFromCell === idx) {
        setMoveFromCell(null);
        return;
      }
      const fromStack = stacks[moveFromCell];
      const movingPiece = fromStack[fromStack.length - 1];
      if (!movingPiece || (top && top.size >= movingPiece.size)) return;

      const src = moveFromCell;
      setMoveFromCell(null);
      applyTurn((b, turn) => {
        const nextStacks = b.stacks.map((s) => [...s]);
        const piece = nextStacks[src].pop()!;
        nextStacks[idx].push(piece);
        const w = checkGobbletWin(nextStacks);
        return {
          nextBoard: { ...b, stacks: nextStacks },
          nextTurn: turn === 1 ? 2 : 1,
          winner: w,
          winnerDetail: w ? 'Aligned 3 visible top pieces!' : '',
        };
      });
      return;
    }

    // Place from reserve if selectedSize available, or pick up own piece on board
    if (top && top.owner === state.turn && activeRes[selectedSize - 1] === 0) {
      setMoveFromCell(idx);
      return;
    }

    if (activeRes[selectedSize - 1] > 0 && (!top || top.size < selectedSize)) {
      applyTurn((b, turn) => {
        const res = turn === 1 ? [...b.reserves.p1] : [...b.reserves.p2];
        if (res[selectedSize - 1] <= 0) return null;
        const targetTop = b.stacks[idx][b.stacks[idx].length - 1];
        if (targetTop && targetTop.size >= selectedSize) return null;

        res[selectedSize - 1] -= 1;
        const nextStacks = b.stacks.map((s) => [...s]);
        nextStacks[idx].push({ owner: turn, size: selectedSize });
        const w = checkGobbletWin(nextStacks);
        return {
          nextBoard: {
            stacks: nextStacks,
            reserves: {
              p1: turn === 1 ? (res as [number, number, number]) : b.reserves.p1,
              p2: turn === 2 ? (res as [number, number, number]) : b.reserves.p2,
            },
          },
          nextTurn: turn === 1 ? 2 : 1,
          winner: w,
          winnerDetail: w ? 'Aligned 3 visible top pieces!' : '',
        };
      });
    } else if (top && top.owner === state.turn) {
      setMoveFromCell(idx);
    }
  };

  return (
    <TwoPlayerShell
      title="Gobblet Stack (3×3)"
      rules="Each player has 2 Small, 2 Medium, and 2 Large pieces. Place a piece from reserve or move your visible piece on the board. Larger pieces can gobble (cover) smaller ones! Align 3 visible tops to win."
      p1Label="Amber"
      p2Label="Sky"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      extraControls={
        <div className="inline-flex rounded-xl bg-[#101216] p-1 border border-white/[0.08] gap-1">
          {([1, 2, 3] as const).map((sz) => (
            <button
              key={sz}
              onClick={() => {
                setMoveFromCell(null);
                setSelectedSize(sz);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                selectedSize === sz ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              {sz === 1 ? 'S' : sz === 2 ? 'M' : 'L'} ({activeRes[sz - 1]})
            </button>
          ))}
        </div>
      }
      canUndo={canUndo}
      onUndo={() => {
        setMoveFromCell(null);
        undo();
      }}
      onReset={() => {
        setMoveFromCell(null);
        reset();
      }}
    >
      <div className="w-full max-w-[360px] aspect-square grid grid-cols-3 gap-2.5 p-3.5 rounded-3xl bg-[#161920] border border-white/[0.11]">
        {stacks.map((st, idx) => {
          const top = st[st.length - 1];
          const isSrc = moveFromCell === idx;
          const dim = top?.size === 1 ? 'w-8 h-8' : top?.size === 2 ? 'w-12 h-12' : 'w-16 h-16';
          return (
            <button
              key={idx}
              onClick={() => handleCell(idx)}
              className={`rounded-2xl bg-[#101216] border flex items-center justify-center cursor-pointer transition-all ${
                isSrc ? 'border-amber-400 ring-2 ring-amber-400/50' : 'border-white/[0.08] hover:border-white/[0.15]'
              }`}
            >
              {top && (
                <span
                  className={`${dim} rounded-full border-2 flex items-center justify-center font-bold text-xs text-slate-950 shadow-lg ${
                    top.owner === 1
                      ? 'bg-gradient-to-br from-amber-300 to-amber-600 border-amber-100'
                      : 'bg-gradient-to-br from-sky-300 to-sky-600 border-sky-100'
                  }`}
                >
                  {top.size === 1 ? 'S' : top.size === 2 ? 'M' : 'L'}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 10. DOTS & BOXES (5x5 Boxes)
 * ========================================================================== */
const DB_N = 5; // 5x5 boxes => 6x6 dots
interface DotsBoxesState {
  hEdges: boolean[][]; // 6 rows x 5 cols
  vEdges: boolean[][]; // 5 rows x 6 cols
  boxes: (1 | 2 | null)[][]; // 5 x 5
}

export const DotsAndBoxesGame: React.FC = () => {
  const init = useCallback(
    (): DotsBoxesState => ({
      hEdges: Array.from({ length: DB_N + 1 }, () => Array(DB_N).fill(false)),
      vEdges: Array.from({ length: DB_N }, () => Array(DB_N + 1).fill(false)),
      boxes: Array.from({ length: DB_N }, () => Array<1 | 2 | null>(DB_N).fill(null)),
    }),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('dots-and-boxes', init);
  const { hEdges, vEdges, boxes } = state.board;

  const p1Boxes = boxes.flat().filter((x) => x === 1).length;
  const p2Boxes = boxes.flat().filter((x) => x === 2).length;

  const claimEdge = (kind: 'h' | 'v', r: number, c: number) => {
    applyTurn((b, turn) => {
      if (kind === 'h' && b.hEdges[r][c]) return null;
      if (kind === 'v' && b.vEdges[r][c]) return null;

      const nextH = b.hEdges.map((row) => [...row]);
      const nextV = b.vEdges.map((row) => [...row]);
      const nextBoxes = b.boxes.map((row) => [...row]);

      if (kind === 'h') nextH[r][c] = true;
      else nextV[r][c] = true;

      let closed = 0;
      for (let br = 0; br < DB_N; br++) {
        for (let bc = 0; bc < DB_N; bc++) {
          if (
            nextBoxes[br][bc] === null &&
            nextH[br][bc] &&
            nextH[br + 1][bc] &&
            nextV[br][bc] &&
            nextV[br][bc + 1]
          ) {
            nextBoxes[br][bc] = turn;
            closed++;
          }
        }
      }

      const totalClaimed = nextBoxes.flat().filter((x) => x !== null).length;
      const done = totalClaimed === DB_N * DB_N;
      const c1 = nextBoxes.flat().filter((x) => x === 1).length;
      const c2 = nextBoxes.flat().filter((x) => x === 2).length;

      return {
        nextBoard: { hEdges: nextH, vEdges: nextV, boxes: nextBoxes },
        nextTurn: closed > 0 ? turn : turn === 1 ? 2 : 1,
        winner: done ? (c1 > c2 ? 1 : c2 > c1 ? 2 : 'draw') : null,
        winnerDetail: done ? `Final Boxes: ${c1} — ${c2}` : '',
        statusNote: closed > 0 ? `Closed ${closed} box(es)! Extra turn!` : null,
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Dots & Boxes (5×5)"
      rules="Click between two dots to draw an edge. Completing the 4th side of any 1×1 box claims that box and grants a FREE extra turn!"
      p1Label={`Amber (${p1Boxes})`}
      p2Label={`Sky (${p2Boxes})`}
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={state.statusNote}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="p-4 sm:p-5 rounded-3xl bg-[#161920] border border-white/[0.11] shadow-2xl">
        <div className="flex flex-col">
          {Array.from({ length: DB_N + 1 }).map((_, r) => (
            <React.Fragment key={r}>
              {/* Dot + Horizontal edges row */}
              <div className="flex items-center">
                {Array.from({ length: DB_N }).map((__, c) => (
                  <React.Fragment key={c}>
                    <span className="w-3.5 h-3.5 rounded-full bg-slate-300 shrink-0" />
                    <button
                      onClick={() => claimEdge('h', r, c)}
                      disabled={state.winner !== null || hEdges[r][c]}
                      className={`w-11 sm:w-14 h-3 mx-0.5 rounded-full transition-colors ${
                        hEdges[r][c]
                          ? 'bg-amber-400 cursor-default'
                          : 'bg-[#1d212b] hover:bg-emerald-400/70 cursor-pointer'
                      }`}
                      aria-label={`H edge ${r}-${c}`}
                    />
                  </React.Fragment>
                ))}
                <span className="w-3.5 h-3.5 rounded-full bg-slate-300 shrink-0" />
              </div>

              {/* Vertical edges + Boxes row */}
              {r < DB_N && (
                <div className="flex items-center">
                  {Array.from({ length: DB_N }).map((__, c) => (
                    <React.Fragment key={c}>
                      <button
                        onClick={() => claimEdge('v', r, c)}
                        disabled={state.winner !== null || vEdges[r][c]}
                        className={`w-3 h-11 sm:h-14 my-0.5 rounded-full transition-colors ${
                          vEdges[r][c]
                            ? 'bg-amber-400 cursor-default'
                            : 'bg-[#1d212b] hover:bg-emerald-400/70 cursor-pointer'
                        }`}
                        aria-label={`V edge ${r}-${c}`}
                      />
                      <div
                        className={`w-11 sm:w-14 h-11 sm:h-14 mx-0.5 rounded-lg flex items-center justify-center font-display font-bold text-base ${
                          boxes[r][c] === 1
                            ? 'bg-amber-500/25 text-amber-300'
                            : boxes[r][c] === 2
                            ? 'bg-sky-500/25 text-sky-300'
                            : 'bg-slate-950/40'
                        }`}
                      >
                        {boxes[r][c] === 1 ? 'P1' : boxes[r][c] === 2 ? 'P2' : ''}
                      </div>
                    </React.Fragment>
                  ))}
                  <button
                    onClick={() => claimEdge('v', r, DB_N)}
                    disabled={state.winner !== null || vEdges[r][DB_N]}
                    className={`w-3 h-11 sm:h-14 my-0.5 rounded-full transition-colors ${
                      vEdges[r][DB_N]
                        ? 'bg-amber-400 cursor-default'
                        : 'bg-[#1d212b] hover:bg-emerald-400/70 cursor-pointer'
                    }`}
                    aria-label={`V edge ${r}-${DB_N}`}
                  />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 11. BRIDG-IT (Gale 5x5 Non-Crossing Bridge Connection)
 * ========================================================================== */
// 9x9 interleaved grid:
// Player 1 (Rose): dots at (even r, odd c)? Wait: classic 5x5 dots for each:
// On 9x9 (indices 0..8):
// Red dots at (r odd?): Let's put Red (L<->R) dots at (r even: 0,2,4,6,8? No, 4 rows x 5 cols or 9x9):
// Standard 5x5 Bridg-It on 9x9 cells (0..8):
// - Red dots at (odd r: 1,3,5,7, even c: 0,2,4,6,8) -> Red connects left c=0 to right c=8!
// - Blue dots at (even r: 0,2,4,6,8, odd c: 1,3,5,7) -> Blue connects top r=0 to bottom r=8!
// Playable bridge cells are (even r, even c) and (odd r, odd c) (where a bridge links two same-color dots)!
function checkBridgItWin(grid: (1 | 2 | null)[][], player: 1 | 2): boolean {
  const visited = new Set<string>();
  const queue: [number, number][] = [];

  if (player === 1) {
    // Red dots at (r in {1,3,5,7}, c in {0,2,4,6,8}); start from c=0
    for (const r of [1, 3, 5, 7]) {
      queue.push([r, 0]);
      visited.add(`${r},0`);
    }
    while (queue.length > 0) {
      const [r, c] = queue.shift()!;
      if (c === 8) return true;
      // Bridges connecting Red dots:
      // Horizontal bridge at (r, c+1) connects (r, c) <-> (r, c+2)
      if (c + 2 <= 8 && grid[r][c + 1] === 1 && !visited.has(`${r},${c + 2}`)) {
        visited.add(`${r},${c + 2}`);
        queue.push([r, c + 2]);
      }
      if (c - 2 >= 0 && grid[r][c - 1] === 1 && !visited.has(`${r},${c - 2}`)) {
        visited.add(`${r},${c - 2}`);
        queue.push([r, c - 2]);
      }
      // Vertical bridge at (r+1, c) connects (r, c) <-> (r+2, c)
      if (r + 2 <= 7 && grid[r + 1][c] === 1 && !visited.has(`${r + 2},${c}`)) {
        visited.add(`${r + 2},${c}`);
        queue.push([r + 2, c]);
      }
      if (r - 2 >= 1 && grid[r - 1][c] === 1 && !visited.has(`${r - 2},${c}`)) {
        visited.add(`${r - 2},${c}`);
        queue.push([r - 2, c]);
      }
    }
  } else {
    // Blue dots at (r in {0,2,4,6,8}, c in {1,3,5,7}); start from r=0
    for (const c of [1, 3, 5, 7]) {
      queue.push([0, c]);
      visited.add(`0,${c}`);
    }
    while (queue.length > 0) {
      const [r, c] = queue.shift()!;
      if (r === 8) return true;
      if (r + 2 <= 8 && grid[r + 1][c] === 2 && !visited.has(`${r + 2},${c}`)) {
        visited.add(`${r + 2},${c}`);
        queue.push([r + 2, c]);
      }
      if (r - 2 >= 0 && grid[r - 1][c] === 2 && !visited.has(`${r - 2},${c}`)) {
        visited.add(`${r - 2},${c}`);
        queue.push([r - 2, c]);
      }
      if (c + 2 <= 7 && grid[r][c + 1] === 2 && !visited.has(`${r},${c + 2}`)) {
        visited.add(`${r},${c + 2}`);
        queue.push([r, c + 2]);
      }
      if (c - 2 >= 1 && grid[r][c - 1] === 2 && !visited.has(`${r},${c - 2}`)) {
        visited.add(`${r},${c - 2}`);
        queue.push([r, c - 2]);
      }
    }
  }
  return false;
}

export const BridgItGame: React.FC = () => {
  const init = useCallback(
    () => Array.from({ length: 9 }, () => Array<1 | 2 | null>(9).fill(null)),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('bridg-it', init);
  const grid = state.board;

  const isPlayableBridge = (r: number, c: number) =>
    (r % 2 === 1 && c % 2 === 1) || (r % 2 === 0 && c % 2 === 0 && r > 0 && r < 8 && c > 0 && c < 8);

  const playBridge = (r: number, c: number) => {
    if (!isPlayableBridge(r, c)) return;
    applyTurn((b, turn) => {
      if (b[r][c] !== null) return null;
      const next = b.map((row) => [...row]);
      next[r][c] = turn;
      const won = checkBridgItWin(next, turn);
      return {
        nextBoard: next,
        nextTurn: turn === 1 ? 2 : 1,
        winner: won ? turn : null,
        winnerDetail: won
          ? turn === 1
            ? 'Rose bridged Left to Right!'
            : 'Sky bridged Top to Bottom!'
          : '',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Bridg-It (Gale)"
      rules="Click any open bridge slot between two dots of your color to connect them (crossing bridges are blocked automatically). Rose (P1) tries to bridge Left ↔ Right; Sky (P2) tries to bridge Top ↔ Bottom."
      p1Label="Rose (Left–Right)"
      p2Label="Sky (Top–Bottom)"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-[420px] aspect-square grid grid-cols-9 grid-rows-9 gap-1 p-3.5 rounded-3xl bg-[#161920] border border-white/[0.11]">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const isRedDot = r % 2 === 1 && c % 2 === 0;
            const isBlueDot = r % 2 === 0 && c % 2 === 1;
            const playable = isPlayableBridge(r, c);

            if (isRedDot) {
              return (
                <div key={`${r}-${c}`} className="flex items-center justify-center">
                  <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-rose-500 ring-2 ring-rose-300/60" />
                </div>
              );
            }
            if (isBlueDot) {
              return (
                <div key={`${r}-${c}`} className="flex items-center justify-center">
                  <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-sky-400 ring-2 ring-sky-200/60" />
                </div>
              );
            }
            if (!playable) {
              return <div key={`${r}-${c}`} />;
            }

            // Determine orientation for visual bridge bar
            const horizontalForRed = r % 2 === 1;
            const bridgeIsHoriz = cell === 1 ? horizontalForRed : cell === 2 ? !horizontalForRed : state.turn === 1 ? horizontalForRed : !horizontalForRed;

            return (
              <button
                key={`${r}-${c}`}
                onClick={() => playBridge(r, c)}
                disabled={state.winner !== null || cell !== null}
                className="flex items-center justify-center rounded-md bg-[#101216]/85 hover:bg-[#1d212b] border border-white/[0.08] cursor-pointer disabled:cursor-default"
                aria-label={`Bridge ${r}-${c}`}
              >
                {cell ? (
                  <span
                    className={`rounded-full ${
                      bridgeIsHoriz ? 'w-full h-2.5' : 'w-2.5 h-full'
                    } ${cell === 1 ? 'bg-rose-500' : 'bg-sky-400'}`}
                  />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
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
 * 12. CHOMP (6x4 Poison Chocolate Grid)
 * ========================================================================== */
export const ChompGame: React.FC = () => {
  const init = useCallback(
    () => Array.from({ length: 4 }, () => Array(6).fill(true) as boolean[]),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('chomp', init);
  const grid = state.board;

  const bite = (r: number, c: number) => {
    applyTurn((b, turn) => {
      if (!b[r][c]) return null;
      const next = b.map((row, rr) => row.map((v, cc) => (rr >= r && cc >= c ? false : v)));
      const atePoison = r === 0 && c === 0;
      const opp: 1 | 2 = turn === 1 ? 2 : 1;
      return {
        nextBoard: next,
        nextTurn: opp,
        winner: atePoison ? opp : null,
        winnerDetail: atePoison ? `Player ${turn} was forced to eat the Poison square!` : '',
        soundType: 'flip',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Chomp (6×4 Poison Grid)"
      rules="Click any remaining chocolate square to eat it AND all squares below and to its right. Whoever is forced to eat the top-left Poison square (☠) LOSES!"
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
      <div className="w-full max-w-[460px] p-4 rounded-3xl bg-[#161920] border border-white/[0.11] grid grid-cols-6 gap-2">
        {grid.map((row, r) =>
          row.map((alive, c) => {
            const isPoison = r === 0 && c === 0;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => bite(r, c)}
                disabled={!alive || state.winner !== null}
                className={`aspect-square rounded-xl border flex items-center justify-center font-bold text-lg transition-all ${
                  !alive
                    ? 'bg-slate-950/25 border-slate-900 opacity-20 cursor-default'
                    : isPoison
                    ? 'bg-rose-950/80 border-rose-500 text-rose-300 hover:bg-rose-900 cursor-pointer'
                    : 'bg-gradient-to-br from-amber-700 to-amber-900 border-amber-500/40 hover:border-amber-300 hover:scale-105 cursor-pointer shadow'
                }`}
              >
                {alive ? (isPoison ? '☠' : '🍫') : ''}
              </button>
            );
          })
        )}
      </div>
    </TwoPlayerShell>
  );
};
