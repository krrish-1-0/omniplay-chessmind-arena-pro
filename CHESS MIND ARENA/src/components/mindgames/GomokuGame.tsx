import React, { useMemo, useState } from 'react';
import { HelpCircle, RotateCcw, Trophy, Undo2, Users } from 'lucide-react';
import { sound } from '../../utils/sound';
import { useSyncedState } from '../../utils/syncedStorage';

const BOARD_SIZE = 15;
type Stone = 'B' | 'W' | null;
type Player = 'B' | 'W';

const DIRS: [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

const STAR_POINTS = new Set(['3,3', '3,11', '7,7', '11,3', '11,11']);

function createEmptyBoard(): Stone[][] {
  return Array.from({ length: BOARD_SIZE }, () => Array<Stone>(BOARD_SIZE).fill(null));
}

function findFiveInARow(board: Stone[][]): { winner: Player; line: [number, number][] } | null {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const stone = board[r][c];
      if (!stone) continue;

      for (const [dr, dc] of DIRS) {
        const line: [number, number][] = [[r, c]];
        let nr = r + dr;
        let nc = c + dc;
        while (
          nr >= 0 &&
          nr < BOARD_SIZE &&
          nc >= 0 &&
          nc < BOARD_SIZE &&
          board[nr][nc] === stone
        ) {
          line.push([nr, nc]);
          if (line.length === 5) {
            return { winner: stone, line };
          }
          nr += dr;
          nc += dc;
        }
      }
    }
  }
  return null;
}

interface GomokuHistoryEntry {
  row: number;
  col: number;
  player: Player;
}

interface GomokuSyncedState {
  board: Stone[][];
  turn: Player;
  history: GomokuHistoryEntry[];
  scores: { p1: number; p2: number; draws: number };
  scoredThisRound: boolean;
}

const DEFAULT_GOMOKU_STATE = (): GomokuSyncedState => ({
  board: createEmptyBoard(),
  turn: 'B',
  history: [],
  scores: { p1: 0, p2: 0, draws: 0 },
  scoredThisRound: false,
});

function isValidGomokuState(candidate: unknown): candidate is GomokuSyncedState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  if (!Array.isArray(obj.board) || obj.board.length !== BOARD_SIZE) return false;
  if (obj.turn !== 'B' && obj.turn !== 'W') return false;
  if (!Array.isArray(obj.history)) return false;
  if (!obj.scores || typeof obj.scores !== 'object') return false;
  if (typeof obj.scoredThisRound !== 'boolean') return false;
  return true;
}

export const GomokuGame: React.FC = () => {
  const { state, setSyncedState } = useSyncedState<GomokuSyncedState>(
    'cma:gomoku:v1',
    DEFAULT_GOMOKU_STATE,
    isValidGomokuState
  );

  const { board, turn, history, scores } = state;
  const [showRules, setShowRules] = useState(false);

  const winInfo = useMemo(() => findFiveInARow(board), [board]);
  const isDraw = !winInfo && history.length === BOARD_SIZE * BOARD_SIZE;
  const isGameOver = Boolean(winInfo || isDraw);

  const winCellSet = useMemo(() => {
    const s = new Set<string>();
    if (winInfo) {
      for (const [r, c] of winInfo.line) s.add(`${r},${c}`);
    }
    return s;
  }, [winInfo]);

  const lastMove = history.length > 0 ? history[history.length - 1] : null;

  const placeStone = (row: number, col: number) => {
    if (isGameOver || board[row][col] !== null) return;

    const preview = board.map((r) => [...r]);
    preview[row][col] = turn;
    const previewWin = findFiveInARow(preview);
    const previewDraw = !previewWin && history.length + 1 === BOARD_SIZE * BOARD_SIZE;

    setSyncedState((prev) => {
      if (prev.board[row][col] !== null) return prev;
      if (findFiveInARow(prev.board)) return prev;

      const nextBoard = prev.board.map((r) => [...r]);
      nextBoard[row][col] = prev.turn;
      const nextHistory = [...prev.history, { row, col, player: prev.turn }];

      const won = findFiveInARow(nextBoard);
      const draw = !won && nextHistory.length === BOARD_SIZE * BOARD_SIZE;

      let nextScores = prev.scores;
      let nextScored = prev.scoredThisRound;
      if ((won || draw) && !prev.scoredThisRound) {
        nextScored = true;
        if (won) {
          nextScores = {
            ...prev.scores,
            p1: won.winner === 'B' ? prev.scores.p1 + 1 : prev.scores.p1,
            p2: won.winner === 'W' ? prev.scores.p2 + 1 : prev.scores.p2,
          };
        } else {
          nextScores = { ...prev.scores, draws: prev.scores.draws + 1 };
        }
      }

      return {
        board: nextBoard,
        turn: prev.turn === 'B' ? 'W' : 'B',
        history: nextHistory,
        scores: nextScores,
        scoredThisRound: nextScored,
      };
    });

    sound.playMove();
    if (previewWin || previewDraw) {
      sound.playGameOver();
    }
  };

  const resetRound = () => {
    setSyncedState((prev) => ({
      ...prev,
      board: createEmptyBoard(),
      turn: 'B',
      history: [],
      scoredThisRound: false,
    }));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    setSyncedState((prev) => {
      if (prev.history.length === 0) return prev;
      const last = prev.history[prev.history.length - 1];
      const nextBoard = prev.board.map((r) => [...r]);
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

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 p-3 rounded-2xl bg-[#161920]/85 border border-white/[0.08]">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-300">
          <Users className="w-3.5 h-3.5" />
          <span>Gomoku (15×15 Five-in-a-Row) • 2-Player Only Mind Duel</span>
        </div>

        <div className="flex items-center gap-2">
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
        <div className="mb-5 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p className="font-display font-bold text-amber-300 mb-1">
            Gomoku — Spatial Threats &amp; Double-Attack Forks
          </p>
          Obsidian (Player 1) and Pearl (Player 2) alternate placing stones on the 15×15 grid.
          First player to align <strong>5 consecutive stones</strong> horizontally, vertically, or
          diagonally wins! Build <em>open fours</em> and <em>double threes</em> to force an
          unstoppable win.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
        {/* 15x15 Grid Board */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-[560px] aspect-square p-2.5 sm:p-3.5 rounded-2xl bg-gradient-to-br from-[#3b2917] via-[#271b0f] to-slate-950 border border-amber-700/40 shadow-[0_24px_60px_rgba(0,0,0,0.8)]">
            <div
              className="w-full h-full grid bg-[#cfa368] rounded-xl p-1 relative shadow-inner"
              style={{
                gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
                gridTemplateRows: 'repeat(15, minmax(0, 1fr))',
              }}
            >
              {board.map((rowArr, r) =>
                rowArr.map((cell, c) => {
                  const key = `${r},${c}`;
                  const isWinCell = winCellSet.has(key);
                  const isLast = lastMove?.row === r && lastMove?.col === c;
                  const isStar = STAR_POINTS.has(key);
                  const canPlace = !isGameOver && cell === null;

                  return (
                    <button
                      key={key}
                      onClick={() => placeStone(r, c)}
                      disabled={!canPlace}
                      className={`relative flex items-center justify-center ${
                        canPlace ? 'cursor-pointer group' : 'cursor-default'
                      }`}
                      aria-label={`Row ${r + 1} Col ${c + 1}`}
                    >
                      {/* Grid crosshairs */}
                      <span
                        className={`absolute h-[1px] bg-amber-950/60 pointer-events-none ${
                          c === 0
                            ? 'left-1/2 right-0'
                            : c === BOARD_SIZE - 1
                            ? 'left-0 right-1/2'
                            : 'inset-x-0'
                        }`}
                      />
                      <span
                        className={`absolute w-[1px] bg-amber-950/60 pointer-events-none ${
                          r === 0
                            ? 'top-1/2 bottom-0'
                            : r === BOARD_SIZE - 1
                            ? 'top-0 bottom-1/2'
                            : 'inset-y-0'
                        }`}
                      />

                      {/* Traditional star point */}
                      {isStar && !cell && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-950/80 z-0 pointer-events-none" />
                      )}

                      {/* Hover ghost stone */}
                      {canPlace && (
                        <span
                          className={`w-[74%] h-[74%] rounded-full opacity-0 group-hover:opacity-45 transition-opacity z-10 ${
                            turn === 'B' ? 'bg-[#101216]' : 'bg-white'
                          }`}
                        />
                      )}

                      {/* Placed stone */}
                      {cell && (
                        <span
                          className={`w-[84%] h-[84%] rounded-full z-20 animate-disc-pop shadow-[0_3px_6px_rgba(0,0,0,0.55)] border flex items-center justify-center ${
                            cell === 'B'
                              ? 'bg-gradient-to-br from-slate-700 via-slate-900 to-black border-white/[0.15]'
                              : 'bg-gradient-to-br from-white via-slate-100 to-slate-300 border-slate-200'
                          } ${isWinCell ? 'ring-2 ring-amber-400 scale-105' : ''}`}
                        >
                          {isLast && (
                            <span
                              className={`w-2 h-2 rounded-full ${
                                cell === 'B' ? 'bg-amber-400' : 'bg-amber-600'
                              }`}
                            />
                          )}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right: Scoreboard & Status */}
        <div className="bg-slate-900/75 border border-white/[0.08] rounded-2xl p-5 flex flex-col gap-4">
          {winInfo ? (
            <div className="p-4 rounded-xl bg-gradient-to-br from-amber-500/20 to-slate-900 border border-amber-400/60 text-center">
              <Trophy className="w-5 h-5 text-amber-300 mx-auto mb-1" />
              <p className="font-display text-lg font-bold text-white">
                {winInfo.winner === 'B' ? 'Player 1 (Obsidian)' : 'Player 2 (Pearl)'} Wins!
              </p>
              <p className="text-xs text-slate-300 mt-1">Five stones aligned in {history.length} moves</p>
            </div>
          ) : isDraw ? (
            <div className="p-4 rounded-xl bg-[#101216] border border-white/[0.11] text-center">
              <p className="font-display text-lg font-bold text-slate-200">Board Full — Draw!</p>
            </div>
          ) : (
            <div className="px-4 py-3 rounded-xl bg-[#101216]/90 border border-white/[0.08]">
              <div className="text-xs uppercase tracking-wider text-slate-400 mb-1">Active Turn</div>
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-4 h-4 rounded-full border ${
                    turn === 'B'
                      ? 'bg-[#161920] border-slate-500'
                      : 'bg-slate-100 border-white'
                  }`}
                />
                <span className="font-semibold text-sm text-white">
                  {turn === 'B' ? 'Player 1 (Obsidian)' : 'Player 2 (Pearl)'}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <div
              className={`p-3 rounded-xl border text-center ${
                !isGameOver && turn === 'B'
                  ? 'bg-amber-500/15 border-amber-400'
                  : 'bg-[#101216]/85 border-white/[0.08]'
              }`}
            >
              <div className="text-[11px] uppercase tracking-wider text-slate-400">P1 Wins</div>
              <div className="font-mono-code text-xl font-bold text-amber-300">{scores.p1}</div>
            </div>
            <div className="p-3 rounded-xl border bg-[#101216]/85 border-white/[0.08] text-center">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Draws</div>
              <div className="font-mono-code text-xl font-bold text-slate-300">{scores.draws}</div>
            </div>
            <div
              className={`p-3 rounded-xl border text-center ${
                !isGameOver && turn === 'W'
                  ? 'bg-sky-500/15 border-sky-400'
                  : 'bg-[#101216]/85 border-white/[0.08]'
              }`}
            >
              <div className="text-[11px] uppercase tracking-wider text-slate-400">P2 Wins</div>
              <div className="font-mono-code text-xl font-bold text-sky-300">{scores.p2}</div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#101216]/80 border border-white/[0.08] text-xs text-slate-400 space-y-1.5">
            <div className="flex justify-between">
              <span>Moves played</span>
              <span className="font-mono-code font-bold text-slate-200">{history.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Remaining intersections</span>
              <span className="font-mono-code font-bold text-slate-200">
                {BOARD_SIZE * BOARD_SIZE - history.length}
              </span>
            </div>
            {lastMove && (
              <div className="flex justify-between">
                <span>Last stone</span>
                <span className="font-mono-code font-bold text-amber-300">
                  {String.fromCharCode(65 + lastMove.col)}
                  {BOARD_SIZE - lastMove.row}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
