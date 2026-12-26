import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bot, HelpCircle, RotateCcw, Trophy, Undo2, Users } from 'lucide-react';
import { sound } from '../../utils/sound';
import { useSyncedState } from '../../utils/syncedStorage';

type Disc = 'B' | 'W' | null;
type Player = 'B' | 'W';

const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

// Classic Othello positional value matrix
const POSITION_WEIGHTS = [
  [120, -20, 20,  5,  5, 20, -20, 120],
  [-20, -40, -5, -5, -5, -5, -40, -20],
  [ 20,  -5, 15,  3,  3, 15,  -5,  20],
  [  5,  -5,  3,  3,  3,  3,  -5,   5],
  [  5,  -5,  3,  3,  3,  3,  -5,   5],
  [ 20,  -5, 15,  3,  3, 15,  -5,  20],
  [-20, -40, -5, -5, -5, -5, -40, -20],
  [120, -20, 20,  5,  5, 20, -20, 120],
];

function createInitialBoard(): Disc[][] {
  const b: Disc[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
  b[3][3] = 'W';
  b[3][4] = 'B';
  b[4][3] = 'B';
  b[4][4] = 'W';
  return b;
}

function getFlipsForMove(board: Disc[][], row: number, col: number, player: Player): [number, number][] {
  if (board[row][col] !== null) return [];
  const opp: Player = player === 'B' ? 'W' : 'B';
  const allFlips: [number, number][] = [];

  for (const [dr, dc] of DIRS) {
    let r = row + dr;
    let c = col + dc;
    const line: [number, number][] = [];

    while (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r][c] === opp) {
      line.push([r, c]);
      r += dr;
      c += dc;
    }

    if (line.length > 0 && r >= 0 && r < 8 && c >= 0 && c < 8 && board[r][c] === player) {
      allFlips.push(...line);
    }
  }
  return allFlips;
}

function getLegalMoves(board: Disc[][], player: Player): Map<string, [number, number][]> {
  const map = new Map<string, [number, number][]>();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const flips = getFlipsForMove(board, r, c, player);
      if (flips.length > 0) {
        map.set(`${r},${c}`, flips);
      }
    }
  }
  return map;
}

function applyMove(board: Disc[][], row: number, col: number, player: Player, flips: [number, number][]): Disc[][] {
  const next = board.map((r) => [...r]);
  next[row][col] = player;
  for (const [fr, fc] of flips) {
    next[fr][fc] = player;
  }
  return next;
}

function chooseBestOthelloMove(board: Disc[][], aiPlayer: Player): { row: number; col: number; flips: [number, number][] } | null {
  const moves = getLegalMoves(board, aiPlayer);
  if (moves.size === 0) return null;

  const opp: Player = aiPlayer === 'B' ? 'W' : 'B';
  let bestKey = '';
  let bestScore = -Infinity;

  for (const [key, flips] of moves.entries()) {
    const [r, c] = key.split(',').map(Number);
    const next = applyMove(board, r, c, aiPlayer, flips);
    const oppMoves = getLegalMoves(next, opp).size;

    let positional = 0;
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        if (next[i][j] === aiPlayer) positional += POSITION_WEIGHTS[i][j];
        else if (next[i][j] === opp) positional -= POSITION_WEIGHTS[i][j];
      }
    }

    const score = positional - oppMoves * 8 + flips.length * 2;
    if (score > bestScore) {
      bestScore = score;
      bestKey = key;
    }
  }

  const [row, col] = bestKey.split(',').map(Number);
  return { row, col, flips: moves.get(bestKey)! };
}

interface OthelloHistoryEntry {
  board: Disc[][];
  turn: Player;
  lastMoveKey: string | null;
  passNotice: string | null;
}

interface OthelloSyncedState {
  vsAI: boolean;
  board: Disc[][];
  turn: Player;
  history: OthelloHistoryEntry[];
  lastMoveKey: string | null;
  passNotice: string | null;
}

const DEFAULT_OTHELLO_STATE = (): OthelloSyncedState => ({
  vsAI: false,
  board: createInitialBoard(),
  turn: 'B',
  history: [],
  lastMoveKey: null,
  passNotice: null,
});

function isValidOthelloState(candidate: unknown): candidate is OthelloSyncedState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  if (typeof obj.vsAI !== 'boolean') return false;
  if (!Array.isArray(obj.board) || obj.board.length !== 8) return false;
  if (obj.turn !== 'B' && obj.turn !== 'W') return false;
  if (!Array.isArray(obj.history)) return false;
  if (obj.lastMoveKey !== null && typeof obj.lastMoveKey !== 'string') return false;
  if (obj.passNotice !== null && typeof obj.passNotice !== 'string') return false;
  return true;
}

export const OthelloGame: React.FC = () => {
  const {
    state: othelloState,
    setSyncedState: setOthelloState,
    isCurrentTabActor,
  } = useSyncedState<OthelloSyncedState>(
    'cma:othello:v1',
    DEFAULT_OTHELLO_STATE,
    isValidOthelloState
  );

  const { vsAI, board, turn, history, lastMoveKey, passNotice } = othelloState;
  const [showRules, setShowRules] = useState(false);

  const legalMoves = useMemo(() => getLegalMoves(board, turn), [board, turn]);

  const counts = useMemo(() => {
    let black = 0;
    let white = 0;
    let blackCorners = 0;
    let whiteCorners = 0;
    const corners = [
      [0, 0],
      [0, 7],
      [7, 0],
      [7, 7],
    ];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] === 'B') black++;
        else if (board[r][c] === 'W') white++;
      }
    }
    for (const [cr, cc] of corners) {
      if (board[cr][cc] === 'B') blackCorners++;
      else if (board[cr][cc] === 'W') whiteCorners++;
    }
    return { black, white, blackCorners, whiteCorners };
  }, [board]);

  const gameOver = useMemo(() => {
    if (counts.black + counts.white === 64) return true;
    const bMoves = getLegalMoves(board, 'B').size;
    const wMoves = getLegalMoves(board, 'W').size;
    return bMoves === 0 && wMoves === 0;
  }, [board, counts]);

  const executeValidatedMove = useCallback(
    (
      row: number,
      col: number,
      flips: [number, number][],
      expectedTurn?: Player,
      expectedHistoryLen?: number
    ) => {
      const previewBoard = applyMove(board, row, col, turn, flips);
      const previewOpp: Player = turn === 'B' ? 'W' : 'B';
      const previewGameOver =
        getLegalMoves(previewBoard, previewOpp).size === 0 &&
        getLegalMoves(previewBoard, turn).size === 0;

      setOthelloState((prev) => {
        if (expectedTurn !== undefined && prev.turn !== expectedTurn) return prev;
        if (expectedHistoryLen !== undefined && prev.history.length !== expectedHistoryLen) {
          return prev;
        }
        const liveFlips = getFlipsForMove(prev.board, row, col, prev.turn);
        if (liveFlips.length === 0) return prev;

        const nextBoard = applyMove(prev.board, row, col, prev.turn, liveFlips);
        const opp: Player = prev.turn === 'B' ? 'W' : 'B';
        const oppMoves = getLegalMoves(nextBoard, opp);
        const selfMoves = getLegalMoves(nextBoard, prev.turn);

        let nextTurn: Player = prev.turn;
        let nextPassNotice: string | null = null;
        if (oppMoves.size > 0) {
          nextTurn = opp;
        } else if (selfMoves.size > 0) {
          nextTurn = prev.turn;
          nextPassNotice = `${opp === 'B' ? 'Obsidian' : 'Ivory'} has no legal moves — turn passes!`;
        }

        return {
          ...prev,
          history: [
            ...prev.history,
            {
              board: prev.board,
              turn: prev.turn,
              lastMoveKey: prev.lastMoveKey,
              passNotice: prev.passNotice,
            },
          ],
          board: nextBoard,
          turn: nextTurn,
          lastMoveKey: `${row},${col}`,
          passNotice: nextPassNotice,
        };
      });

      sound.playFlip();
      if (previewGameOver) {
        sound.playGameOver();
      }
    },
    [board, turn, setOthelloState]
  );

  const playCell = (row: number, col: number) => {
    if (gameOver) return;
    if (vsAI && turn === 'W') return;
    const flips = legalMoves.get(`${row},${col}`);
    if (!flips) return;

    executeValidatedMove(row, col, flips);
  };

  // AI turn (plays Ivory 'W'; actor tab executes quickly, others have 2.2s fallback)
  useEffect(() => {
    if (!vsAI || gameOver || turn !== 'W') return;

    const expectedHistoryLen = history.length;
    const delay = isCurrentTabActor ? 450 : 2200;

    const timer = window.setTimeout(() => {
      const move = chooseBestOthelloMove(board, 'W');
      if (move) {
        executeValidatedMove(move.row, move.col, move.flips, 'W', expectedHistoryLen);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [vsAI, gameOver, turn, board, history.length, isCurrentTabActor, executeValidatedMove]);

  const resetGame = (nextVsAI?: boolean) => {
    setOthelloState((prev) => ({
      ...prev,
      vsAI: nextVsAI !== undefined ? nextVsAI : prev.vsAI,
      board: createInitialBoard(),
      turn: 'B',
      history: [],
      lastMoveKey: null,
      passNotice: null,
    }));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    setOthelloState((prev) => {
      if (prev.history.length === 0) return prev;
      const steps = prev.vsAI && prev.turn === 'B' && prev.history.length >= 2 ? 2 : 1;
      const idx = Math.max(0, prev.history.length - steps);
      const target = prev.history[idx];
      return {
        ...prev,
        board: target.board,
        turn: target.turn,
        history: prev.history.slice(0, idx),
        lastMoveKey: target.lastMoveKey ?? null,
        passNotice: target.passNotice ?? null,
      };
    });
  };

  const winnerText = useMemo(() => {
    if (!gameOver) return null;
    if (counts.black > counts.white) return 'Obsidian Wins!';
    if (counts.white > counts.black) return `${vsAI ? 'Othello AI' : 'Ivory'} Wins!`;
    return 'Exact Tie Game!';
  }, [gameOver, counts, vsAI]);

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 p-3 rounded-2xl bg-[#161920]/85 border border-white/[0.08]">
        <div className="inline-flex rounded-xl bg-[#101216] p-1 border border-white/[0.08]">
          <button
            onClick={() => resetGame(false)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              !vsAI ? 'bg-emerald-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />2 Players (Pass & Play)
          </button>
          <button
            onClick={() => resetGame(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              vsAI ? 'bg-emerald-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            vs AI
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowRules((r) => !r)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#101216] border border-white/[0.08] text-slate-300 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-emerald-400" />
            Strategy Guide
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
            onClick={() => resetGame()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Game
          </button>
        </div>
      </div>

      {showRules && (
        <div className="mb-5 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p className="font-display font-bold text-emerald-300 mb-1">
            Othello (Reversi) — A Minute to Learn, A Lifetime to Master
          </p>
          Place a disc to bracket one or more opponent discs horizontally, vertically, or
          diagonally — every bracketed disc flips to your color! <strong>Mind Game Tip:</strong>{' '}
          Having <em>more</em> discs early is often a trap; control the <strong>4 Corners</strong>{' '}
          (they can never be flipped) and limit your opponent&apos;s legal moves.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
        {/* Left: Board */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-[540px] aspect-square p-2.5 sm:p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950 to-slate-950 border border-emerald-700/40 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
            <div className="w-full h-full grid grid-cols-8 grid-rows-8 gap-1 bg-emerald-950/90 p-1 rounded-xl">
              {board.map((rowArr, r) =>
                rowArr.map((cell, c) => {
                  const key = `${r},${c}`;
                  const flips = legalMoves.get(key);
                  const isLegal = Boolean(flips) && !gameOver && !(vsAI && turn === 'W');
                  const isLast = lastMoveKey === key;
                  const isCorner = (r === 0 || r === 7) && (c === 0 || c === 7);

                  return (
                    <button
                      key={key}
                      onClick={() => playCell(r, c)}
                      disabled={!isLegal}
                      className={`relative rounded-md flex items-center justify-center transition-all ${
                        isLast
                          ? 'bg-emerald-600/80 ring-2 ring-amber-400'
                          : isCorner
                          ? 'bg-emerald-700/85'
                          : 'bg-emerald-800/85'
                      } ${isLegal ? 'hover:bg-emerald-600/90 cursor-pointer group' : 'cursor-default'}`}
                    >
                      {cell && (
                        <div
                          className={`w-[78%] h-[78%] rounded-full animate-disc-pop shadow-[0_4px_10px_rgba(0,0,0,0.6)] border-2 ${
                            cell === 'B'
                              ? 'bg-gradient-to-br from-slate-700 via-slate-900 to-black border-white/[0.15]'
                              : 'bg-gradient-to-br from-white via-slate-100 to-slate-300 border-white'
                          }`}
                        />
                      )}

                      {isLegal && flips && (
                        <div className="w-[46%] h-[46%] rounded-full border-2 border-dashed border-amber-300/70 flex items-center justify-center text-[10px] font-mono-code font-bold text-amber-200 group-hover:scale-110 transition-transform">
                          +{flips.length}
                        </div>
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
          {winnerText ? (
            <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-500/20 to-slate-900 border border-emerald-400/50 text-center">
              <Trophy className="w-5 h-5 text-amber-300 mx-auto mb-1" />
              <p className="font-display text-lg font-bold text-white">{winnerText}</p>
              <p className="text-xs text-slate-300 mt-1">
                Final Score: Obsidian {counts.black} — Ivory {counts.white}
              </p>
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
                  {turn === 'B'
                    ? 'Player 1 (Obsidian)'
                    : vsAI
                    ? 'Othello AI (Ivory)'
                    : 'Player 2 (Ivory)'}
                </span>
              </div>
              {passNotice && (
                <p className="text-xs text-amber-300 mt-2 font-medium">{passNotice}</p>
              )}
            </div>
          )}

          {/* Disc Counters */}
          <div className="grid grid-cols-2 gap-3">
            <div
              className={`p-3.5 rounded-xl border ${
                turn === 'B' && !gameOver
                  ? 'bg-[#1d212b]/95 border-amber-400/60'
                  : 'bg-[#101216]/85 border-white/[0.08]'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="w-3.5 h-3.5 rounded-full bg-[#101216] border border-slate-500" />
                <span className="text-xs font-semibold text-slate-300">Obsidian</span>
              </div>
              <div className="font-mono-code text-2xl font-bold text-white">{counts.black}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Corners: {counts.blackCorners}
              </div>
            </div>

            <div
              className={`p-3.5 rounded-xl border ${
                turn === 'W' && !gameOver
                  ? 'bg-[#1d212b]/95 border-emerald-400/60'
                  : 'bg-[#101216]/85 border-white/[0.08]'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="w-3.5 h-3.5 rounded-full bg-white border border-slate-300" />
                <span className="text-xs font-semibold text-slate-300">
                  {vsAI ? 'Ivory AI' : 'Ivory'}
                </span>
              </div>
              <div className="font-mono-code text-2xl font-bold text-white">{counts.white}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Corners: {counts.whiteCorners}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#101216]/80 border border-white/[0.08] text-xs text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>Legal moves available</span>
              <span className="font-mono-code font-bold text-slate-200">{legalMoves.size}</span>
            </div>
            <div className="flex justify-between">
              <span>Board filled</span>
              <span className="font-mono-code font-bold text-slate-200">
                {counts.black + counts.white} / 64
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
