import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, HelpCircle, RotateCcw, Trophy, Undo2, Users } from 'lucide-react';
import { sound } from '../../utils/sound';
import { useSyncedState } from '../../utils/syncedStorage';

const HEX_SIZE = 11;
type HexCell = 'R' | 'B' | null;
type HexPlayer = 'R' | 'B';

const HEX_DIRS: [number, number][] = [
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
];

function createEmptyHexBoard(): HexCell[][] {
  return Array.from({ length: HEX_SIZE }, () => Array<HexCell>(HEX_SIZE).fill(null));
}

function findHexWinningPath(
  board: HexCell[][],
  player: HexPlayer
): [number, number][] | null {
  const queue: [number, number][] = [];
  const parent = new Map<string, string | null>();

  for (let i = 0; i < HEX_SIZE; i++) {
    const r = player === 'R' ? 0 : i;
    const c = player === 'R' ? i : 0;
    if (board[r][c] === player) {
      const k = `${r},${c}`;
      queue.push([r, c]);
      parent.set(k, null);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const [r, c] = queue[head++];
    const reachedGoal = player === 'R' ? r === HEX_SIZE - 1 : c === HEX_SIZE - 1;
    if (reachedGoal) {
      const path: [number, number][] = [];
      let cur: string | null = `${r},${c}`;
      while (cur !== null) {
        const [pr, pc] = cur.split(',').map(Number);
        path.push([pr, pc]);
        cur = parent.get(cur) ?? null;
      }
      return path;
    }

    for (const [dr, dc] of HEX_DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= HEX_SIZE || nc < 0 || nc >= HEX_SIZE) continue;
      if (board[nr][nc] !== player) continue;
      const nk = `${nr},${nc}`;
      if (!parent.has(nk)) {
        parent.set(nk, `${r},${c}`);
        queue.push([nr, nc]);
      }
    }
  }

  return null;
}

interface HexHistoryEntry {
  row: number;
  col: number;
  player: HexPlayer;
  wasPieSwap?: boolean;
  prevRow?: number;
  prevCol?: number;
}

interface HexSyncedState {
  board: HexCell[][];
  turn: HexPlayer;
  history: HexHistoryEntry[];
  pieSwapped: boolean;
  scores: { p1: number; p2: number };
  scoredThisRound: boolean;
}

const DEFAULT_HEX_STATE = (): HexSyncedState => ({
  board: createEmptyHexBoard(),
  turn: 'R',
  history: [],
  pieSwapped: false,
  scores: { p1: 0, p2: 0 },
  scoredThisRound: false,
});

function isValidHexState(candidate: unknown): candidate is HexSyncedState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  if (!Array.isArray(obj.board) || obj.board.length !== HEX_SIZE) return false;
  if (obj.turn !== 'R' && obj.turn !== 'B') return false;
  if (!Array.isArray(obj.history)) return false;
  if (typeof obj.pieSwapped !== 'boolean') return false;
  if (!obj.scores || typeof obj.scores !== 'object') return false;
  if (typeof obj.scoredThisRound !== 'boolean') return false;
  return true;
}

// Pointy-top hexagon SVG geometry
const R = 18;
const W = Math.sqrt(3) * R;
const PAD_X = 36;
const PAD_Y = 34;

function hexCenter(r: number, c: number): { x: number; y: number } {
  return {
    x: PAD_X + c * W + r * (W / 2),
    y: PAD_Y + r * 1.5 * R,
  };
}

function hexPoints(cx: number, cy: number, radius = R - 1.2): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = ((60 * i - 90) * Math.PI) / 180;
    pts.push(`${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

export const HexGame: React.FC = () => {
  const { state, setSyncedState } = useSyncedState<HexSyncedState>(
    'cma:hex:v1',
    DEFAULT_HEX_STATE,
    isValidHexState
  );

  const { board, turn, history, pieSwapped, scores } = state;
  const [showRules, setShowRules] = useState(false);

  const winInfo = useMemo(() => {
    const redPath = findHexWinningPath(board, 'R');
    if (redPath) return { winner: 'R' as HexPlayer, path: redPath };
    const bluePath = findHexWinningPath(board, 'B');
    if (bluePath) return { winner: 'B' as HexPlayer, path: bluePath };
    return null;
  }, [board]);

  const isGameOver = winInfo !== null;

  const winSet = useMemo(() => {
    const s = new Set<string>();
    if (winInfo) {
      for (const [r, c] of winInfo.path) s.add(`${r},${c}`);
    }
    return s;
  }, [winInfo]);

  const lastMove = history.length > 0 ? history[history.length - 1] : null;
  const canPieSwap = !isGameOver && history.length === 1 && turn === 'B' && !pieSwapped;

  const playHex = (row: number, col: number) => {
    if (isGameOver || board[row][col] !== null) return;

    const preview = board.map((r) => [...r]);
    preview[row][col] = turn;
    const previewWin = findHexWinningPath(preview, turn);

    setSyncedState((prev) => {
      if (prev.board[row][col] !== null) return prev;
      if (findHexWinningPath(prev.board, 'R') || findHexWinningPath(prev.board, 'B')) return prev;

      const nextBoard = prev.board.map((r) => [...r]);
      nextBoard[row][col] = prev.turn;
      const nextHistory = [...prev.history, { row, col, player: prev.turn }];
      const won = findHexWinningPath(nextBoard, prev.turn);

      let nextScores = prev.scores;
      let nextScored = prev.scoredThisRound;
      if (won && !prev.scoredThisRound) {
        nextScored = true;
        nextScores = {
          p1: prev.turn === 'R' ? prev.scores.p1 + 1 : prev.scores.p1,
          p2: prev.turn === 'B' ? prev.scores.p2 + 1 : prev.scores.p2,
        };
      }

      return {
        board: nextBoard,
        turn: prev.turn === 'R' ? 'B' : 'R',
        history: nextHistory,
        pieSwapped: prev.pieSwapped,
        scores: nextScores,
        scoredThisRound: nextScored,
      };
    });

    sound.playMove();
    if (previewWin) {
      sound.playGameOver();
    }
  };

  // Official Hex Pie Rule: Player 2 swaps Player 1's opening stone across the main diagonal as Blue
  const handlePieSwap = () => {
    if (!canPieSwap) return;
    setSyncedState((prev) => {
      if (prev.history.length !== 1 || prev.turn !== 'B' || prev.pieSwapped) return prev;
      const first = prev.history[0];
      const nextBoard = createEmptyHexBoard();
      const mirroredRow = first.col;
      const mirroredCol = first.row;
      nextBoard[mirroredRow][mirroredCol] = 'B';
      return {
        ...prev,
        board: nextBoard,
        turn: 'R',
        pieSwapped: true,
        history: [
          ...prev.history,
          {
            row: mirroredRow,
            col: mirroredCol,
            player: 'B',
            wasPieSwap: true,
            prevRow: first.row,
            prevCol: first.col,
          },
        ],
      };
    });
    sound.playFlip();
  };

  const resetRound = () => {
    setSyncedState((prev) => ({
      ...prev,
      board: createEmptyHexBoard(),
      turn: 'R',
      history: [],
      pieSwapped: false,
      scoredThisRound: false,
    }));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    setSyncedState((prev) => {
      if (prev.history.length === 0) return prev;
      const last = prev.history[prev.history.length - 1];
      const nextBoard = prev.board.map((r) => [...r]);

      if (last.wasPieSwap && last.prevRow !== undefined && last.prevCol !== undefined) {
        nextBoard[last.row][last.col] = null;
        nextBoard[last.prevRow][last.prevCol] = 'R';
        return {
          ...prev,
          board: nextBoard,
          turn: 'B',
          pieSwapped: false,
          history: prev.history.slice(0, -1),
          scoredThisRound: false,
        };
      }

      nextBoard[last.row][last.col] = null;
      return {
        ...prev,
        board: nextBoard,
        turn: last.player,
        history: prev.history.slice(0, -1),
        scoredThisRound: false,
      };
    });
  };

  const svgWidth = PAD_X * 2 + (HEX_SIZE - 1) * W + ((HEX_SIZE - 1) * W) / 2;
  const svgHeight = PAD_Y * 2 + (HEX_SIZE - 1) * 1.5 * R;

  // Border guide lines for Top/Bottom (Red) & Left/Right (Blue)
  const topStart = hexCenter(0, 0);
  const topEnd = hexCenter(0, HEX_SIZE - 1);
  const botStart = hexCenter(HEX_SIZE - 1, 0);
  const botEnd = hexCenter(HEX_SIZE - 1, HEX_SIZE - 1);

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 p-3 rounded-2xl bg-[#161920]/85 border border-white/[0.08]">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-300">
          <Users className="w-3.5 h-3.5" />
          <span>Hex (11×11 Connection) • 2-Player Only Mind Duel</span>
        </div>

        <div className="flex items-center gap-2">
          {canPieSwap && (
            <button
              onClick={handlePieSwap}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer shadow"
              title="Official Hex Pie Rule: claim Player 1's opening move as Blue"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Pie Rule Swap
            </button>
          )}
          <button
            onClick={() => setShowRules((r) => !r)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#101216] border border-white/[0.08] text-slate-300 hover:border-amber-500/40 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
            How to Play
          </button>
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#1d212b] hover:bg-[#2a3040] disabled:opacity-40 text-slate-100 cursor-pointer"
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
        <div className="mb-5 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p className="font-display font-bold text-rose-300 mb-1">
            Hex — Pure Topological Connection (Draws Are Impossible!)
          </p>
          <strong>Crimson (Player 1)</strong> wins by building an unbroken chain connecting the{' '}
          <span className="text-rose-300 font-semibold">Top &amp; Bottom</span> edges.{' '}
          <strong>Azure (Player 2)</strong> wins by connecting the{' '}
          <span className="text-sky-300 font-semibold">Left &amp; Right</span> edges. On turn 2,
          Azure may use the <strong>Pie Rule Swap</strong> to steal Crimson&apos;s opening stone.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
        {/* Hex Rhombus SVG Board */}
        <div className="p-3 sm:p-5 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-950 border border-white/[0.08] shadow-[0_24px_60px_rgba(0,0,0,0.8)] flex flex-col items-center">
          <div className="w-full max-w-[660px]">
            <svg viewBox={`0 0 ${svgWidth.toFixed(1)} ${svgHeight.toFixed(1)}`} className="w-full h-auto select-none">
              {/* Edge connection guide bars */}
              <line
                x1={topStart.x - W * 0.5}
                y1={topStart.y - R * 1.15}
                x2={topEnd.x + W * 0.5}
                y2={topEnd.y - R * 1.15}
                stroke="#f43f5e"
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.85"
              />
              <line
                x1={botStart.x - W * 0.5}
                y1={botStart.y + R * 1.15}
                x2={botEnd.x + W * 0.5}
                y2={botEnd.y + R * 1.15}
                stroke="#f43f5e"
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.85"
              />
              <line
                x1={topStart.x - W * 0.72}
                y1={topStart.y - R * 0.5}
                x2={botStart.x - W * 0.72}
                y2={botStart.y + R * 0.5}
                stroke="#38bdf8"
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.85"
              />
              <line
                x1={topEnd.x + W * 0.72}
                y1={topEnd.y - R * 0.5}
                x2={botEnd.x + W * 0.72}
                y2={botEnd.y + R * 0.5}
                stroke="#38bdf8"
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.85"
              />

              {/* 11x11 Hex Cells */}
              {board.map((rowArr, r) =>
                rowArr.map((cell, c) => {
                  const { x, y } = hexCenter(r, c);
                  const isWin = winSet.has(`${r},${c}`);
                  const isLast = lastMove?.row === r && lastMove?.col === c;
                  const canPlay = !isGameOver && cell === null;

                  let fill = '#162033';
                  let stroke = '#334155';
                  if (cell === 'R') {
                    fill = isWin ? '#fb7185' : '#e11d48';
                    stroke = isWin ? '#fef08a' : '#fda4af';
                  } else if (cell === 'B') {
                    fill = isWin ? '#38bdf8' : '#0284c7';
                    stroke = isWin ? '#fef08a' : '#bae6fd';
                  }

                  return (
                    <g
                      key={`${r}-${c}`}
                      onClick={() => canPlay && playHex(r, c)}
                      className={canPlay ? 'cursor-pointer group' : 'cursor-default'}
                    >
                      <polygon
                        points={hexPoints(x, y)}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isWin || isLast ? 2.4 : 1.3}
                        className={
                          canPlay
                            ? turn === 'R'
                              ? 'hover:fill-rose-500/45 transition-colors'
                              : 'hover:fill-sky-500/45 transition-colors'
                            : 'transition-colors'
                        }
                      />
                      {isLast && cell && (
                        <circle
                          cx={x}
                          cy={y}
                          r={4}
                          fill="#fef08a"
                          className="pointer-events-none"
                        />
                      )}
                    </g>
                  );
                })
              )}
            </svg>
          </div>
          <div className="flex items-center justify-center gap-6 text-[11px] font-semibold mt-2">
            <span className="flex items-center gap-1.5 text-rose-300">
              <span className="w-3 h-1.5 rounded-full bg-rose-500" />
              Crimson: Top ↔ Bottom
            </span>
            <span className="flex items-center gap-1.5 text-sky-300">
              <span className="w-3 h-1.5 rounded-full bg-sky-400" />
              Azure: Left ↔ Right
            </span>
          </div>
        </div>

        {/* Right: Scoreboard & Status */}
        <div className="bg-slate-900/75 border border-white/[0.08] rounded-2xl p-5 flex flex-col gap-4">
          {winInfo ? (
            <div className="p-4 rounded-xl bg-gradient-to-br from-amber-500/20 to-slate-900 border border-amber-400/60 text-center">
              <Trophy className="w-5 h-5 text-amber-300 mx-auto mb-1" />
              <p className="font-display text-lg font-bold text-white">
                {winInfo.winner === 'R' ? 'Player 1 (Crimson)' : 'Player 2 (Azure)'} Wins!
              </p>
              <p className="text-xs text-slate-300 mt-1">
                {winInfo.winner === 'R' ? 'Top–Bottom' : 'Left–Right'} bridge completed!
              </p>
            </div>
          ) : (
            <div className="px-4 py-3 rounded-xl bg-[#101216]/90 border border-white/[0.08]">
              <div className="text-xs uppercase tracking-wider text-slate-400 mb-1">Active Turn</div>
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-4 h-4 rounded-full border ${
                    turn === 'R'
                      ? 'bg-rose-600 border-rose-300'
                      : 'bg-sky-500 border-sky-200'
                  }`}
                />
                <span className="font-semibold text-sm text-white">
                  {turn === 'R'
                    ? 'Player 1 (Crimson • Top–Bottom)'
                    : 'Player 2 (Azure • Left–Right)'}
                </span>
              </div>
              {pieSwapped && (
                <p className="text-[11px] text-sky-300 mt-1.5">Pie Rule Swap was invoked!</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div
              className={`p-3.5 rounded-xl border text-center ${
                !isGameOver && turn === 'R'
                  ? 'bg-rose-500/15 border-rose-400'
                  : 'bg-[#101216]/85 border-white/[0.08]'
              }`}
            >
              <div className="text-[11px] uppercase tracking-wider text-rose-300">Crimson P1</div>
              <div className="font-mono-code text-2xl font-bold text-white">{scores.p1}</div>
            </div>
            <div
              className={`p-3.5 rounded-xl border text-center ${
                !isGameOver && turn === 'B'
                  ? 'bg-sky-500/15 border-sky-400'
                  : 'bg-[#101216]/85 border-white/[0.08]'
              }`}
            >
              <div className="text-[11px] uppercase tracking-wider text-sky-300">Azure P2</div>
              <div className="font-mono-code text-2xl font-bold text-white">{scores.p2}</div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#101216]/80 border border-white/[0.08] text-xs text-slate-400 space-y-1.5">
            <div className="flex justify-between">
              <span>Board size</span>
              <span className="font-mono-code font-bold text-slate-200">11 × 11 (121 hexes)</span>
            </div>
            <div className="flex justify-between">
              <span>Moves played</span>
              <span className="font-mono-code font-bold text-slate-200">{history.length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
