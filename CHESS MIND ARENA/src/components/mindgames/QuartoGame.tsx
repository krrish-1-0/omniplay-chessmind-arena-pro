import React, { useEffect, useMemo, useState } from 'react';
import { Bot, HelpCircle, RotateCcw, Sparkles, Trophy, Undo2, Users } from 'lucide-react';
import { sound } from '../../utils/sound';
import { useSyncedState } from '../../utils/syncedStorage';

export interface QuartoPiece {
  id: number;
  dark: boolean;   // false = Gold, true = Obsidian
  tall: boolean;   // false = Short, true = Tall
  round: boolean;  // false = Square, true = Round
  hollow: boolean; // false = Solid, true = Hollow
}

const ALL_PIECES: QuartoPiece[] = Array.from({ length: 16 }, (_, id) => ({
  id,
  dark: Boolean(id & 1),
  tall: Boolean(id & 2),
  round: Boolean(id & 4),
  hollow: Boolean(id & 8),
}));

const STANDARD_LINES: number[][] = [
  // Rows
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
  [12, 13, 14, 15],
  // Cols
  [0, 4, 8, 12],
  [1, 5, 9, 13],
  [2, 6, 10, 14],
  [3, 7, 11, 15],
  // Diagonals
  [0, 5, 10, 15],
  [3, 6, 9, 12],
];

const SQUARE_2X2_LINES: number[][] = [
  [0, 1, 4, 5],
  [1, 2, 5, 6],
  [2, 3, 6, 7],
  [4, 5, 8, 9],
  [5, 6, 9, 10],
  [6, 7, 10, 11],
  [8, 9, 12, 13],
  [9, 10, 13, 14],
  [10, 11, 14, 15],
];

function findWinningLine(
  board: (number | null)[],
  include2x2: boolean
): { line: number[]; trait: string } | null {
  const lines = include2x2 ? [...STANDARD_LINES, ...SQUARE_2X2_LINES] : STANDARD_LINES;

  for (const line of lines) {
    const ids = line.map((idx) => board[idx]);
    if (ids.some((id) => id === null)) continue;
    const pieces = ids.map((id) => ALL_PIECES[id!]);

    if (pieces.every((p) => p.dark)) return { line, trait: 'All Obsidian' };
    if (pieces.every((p) => !p.dark)) return { line, trait: 'All Gold' };
    if (pieces.every((p) => p.tall)) return { line, trait: 'All Tall' };
    if (pieces.every((p) => !p.tall)) return { line, trait: 'All Short' };
    if (pieces.every((p) => p.round)) return { line, trait: 'All Round' };
    if (pieces.every((p) => !p.round)) return { line, trait: 'All Square' };
    if (pieces.every((p) => p.hollow)) return { line, trait: 'All Hollow' };
    if (pieces.every((p) => !p.hollow)) return { line, trait: 'All Solid' };
  }
  return null;
}

function getTraitLabels(p: QuartoPiece): string[] {
  return [
    p.tall ? 'Tall' : 'Short',
    p.dark ? 'Obsidian' : 'Gold',
    p.round ? 'Round' : 'Square',
    p.hollow ? 'Hollow' : 'Solid',
  ];
}

// Smart AI helper: picks placement + safe piece to give opponent
function chooseAiPlacement(
  board: (number | null)[],
  pieceId: number,
  include2x2: boolean
): number {
  const emptyCells = board
    .map((val, idx) => (val === null ? idx : -1))
    .filter((idx) => idx !== -1);

  // 1. Immediate winning square
  for (const cell of emptyCells) {
    const copy = [...board];
    copy[cell] = pieceId;
    if (findWinningLine(copy, include2x2)) return cell;
  }

  // 2. Otherwise prefer center cells or random
  const centerPriority = [5, 6, 9, 10, 0, 3, 12, 15, 1, 2, 4, 7, 8, 11, 13, 14];
  const ordered = centerPriority.filter((c) => emptyCells.includes(c));
  return ordered[Math.floor(Math.random() * Math.min(3, ordered.length))] ?? emptyCells[0];
}

function chooseAiPieceToGive(
  board: (number | null)[],
  availableIds: number[],
  include2x2: boolean
): number {
  const emptyCells = board
    .map((val, idx) => (val === null ? idx : -1))
    .filter((idx) => idx !== -1);

  // Filter out pieces that let the opponent win immediately on the next move
  const safePieces = availableIds.filter((pid) => {
    for (const cell of emptyCells) {
      const copy = [...board];
      copy[cell] = pid;
      if (findWinningLine(copy, include2x2)) {
        return false;
      }
    }
    return true;
  });

  const pool = safePieces.length > 0 ? safePieces : availableIds;
  return pool[Math.floor(Math.random() * pool.length)];
}

const QuartoGlyph: React.FC<{ piece: QuartoPiece; size?: 'sm' | 'md' | 'lg' }> = ({
  piece,
  size = 'md',
}) => {
  const dim =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11 sm:w-12 sm:h-12';
  const scale = piece.tall ? 'scale-100' : 'scale-[0.70]';

  const fill = piece.dark ? '#1e293b' : '#f59e0b';
  const stroke = piece.dark ? '#38bdf8' : '#fef3c7';
  const innerBg = '#0f172a';

  return (
    <div className={`${dim} flex items-center justify-center relative`}>
      <svg
        viewBox="0 0 64 64"
        className={`w-full h-full transition-transform ${scale} drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]`}
      >
        {piece.round ? (
          <circle
            cx="32"
            cy="32"
            r="25"
            fill={fill}
            stroke={stroke}
            strokeWidth={piece.tall ? 4 : 3.2}
          />
        ) : (
          <rect
            x="9"
            y="9"
            width="46"
            height="46"
            rx="7"
            fill={fill}
            stroke={stroke}
            strokeWidth={piece.tall ? 4 : 3.2}
          />
        )}

        {/* Tall indicator ring */}
        {piece.tall &&
          (piece.round ? (
            <circle
              cx="32"
              cy="32"
              r="18"
              fill="none"
              stroke={stroke}
              strokeOpacity="0.45"
              strokeWidth="2"
            />
          ) : (
            <rect
              x="16"
              y="16"
              width="32"
              height="32"
              rx="4"
              fill="none"
              stroke={stroke}
              strokeOpacity="0.45"
              strokeWidth="2"
            />
          ))}

        {/* Hollow center vs Solid dot */}
        {piece.hollow ? (
          piece.round ? (
            <circle cx="32" cy="32" r="10" fill={innerBg} stroke={stroke} strokeWidth="2.5" />
          ) : (
            <rect
              x="22"
              y="22"
              width="20"
              height="20"
              rx="3"
              fill={innerBg}
              stroke={stroke}
              strokeWidth="2.5"
            />
          )
        ) : (
          <circle cx="32" cy="32" r="4" fill={stroke} fillOpacity="0.5" />
        )}
      </svg>
      <span
        className={`absolute -bottom-1 right-0 px-1 rounded text-[9px] font-bold leading-tight border ${
          piece.tall
            ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
            : 'bg-slate-800 text-slate-400 border-slate-700'
        }`}
      >
        {piece.tall ? 'T' : 'S'}
      </span>
    </div>
  );
};

interface QuartoSnapshot {
  board: (number | null)[];
  selectedPieceId: number | null;
  activePlayer: 1 | 2;
  phase: 'pick' | 'place';
}

interface QuartoSyncedState {
  vsAI: boolean;
  include2x2: boolean;
  board: (number | null)[];
  selectedPieceId: number | null;
  activePlayer: 1 | 2;
  phase: 'pick' | 'place';
  snapshots: QuartoSnapshot[];
  scores: { p1: number; p2: number; draws: number };
  scoredThisRound: boolean;
}

const DEFAULT_QUARTO_STATE = (): QuartoSyncedState => ({
  vsAI: false,
  include2x2: false,
  board: Array(16).fill(null),
  selectedPieceId: null,
  activePlayer: 1,
  phase: 'pick',
  snapshots: [],
  scores: { p1: 0, p2: 0, draws: 0 },
  scoredThisRound: false,
});

function isValidQuartoState(candidate: unknown): candidate is QuartoSyncedState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  if (typeof obj.vsAI !== 'boolean' || typeof obj.include2x2 !== 'boolean') return false;
  if (!Array.isArray(obj.board) || obj.board.length !== 16) return false;
  if (obj.selectedPieceId !== null && typeof obj.selectedPieceId !== 'number') return false;
  if (obj.activePlayer !== 1 && obj.activePlayer !== 2) return false;
  if (obj.phase !== 'pick' && obj.phase !== 'place') return false;
  if (!Array.isArray(obj.snapshots)) return false;
  if (!obj.scores || typeof obj.scores !== 'object') return false;
  if (typeof obj.scoredThisRound !== 'boolean') return false;
  return true;
}

export const QuartoGame: React.FC = () => {
  const {
    state: quartoState,
    setSyncedState: setQuartoState,
    isCurrentTabActor,
  } = useSyncedState<QuartoSyncedState>(
    'cma:quarto:v1',
    DEFAULT_QUARTO_STATE,
    isValidQuartoState
  );

  const {
    vsAI,
    include2x2,
    board,
    selectedPieceId,
    activePlayer,
    phase,
    snapshots,
    scores,
  } = quartoState;

  const [hoveredPieceId, setHoveredPieceId] = useState<number | null>(null);
  const [showRules, setShowRules] = useState(false);

  const usedPieceIds = useMemo(
    () => new Set(board.filter((id): id is number => id !== null)),
    [board]
  );

  const availablePieces = useMemo(
    () => ALL_PIECES.filter((p) => !usedPieceIds.has(p.id) && p.id !== selectedPieceId),
    [usedPieceIds, selectedPieceId]
  );

  const winInfo = useMemo(() => findWinningLine(board, include2x2), [board, include2x2]);
  const isDraw = !winInfo && board.every((c) => c !== null);
  const isGameOver = Boolean(winInfo || isDraw);

  // AI turn (Player 2 when vsAI is enabled; actor tab runs first, others have 2.2s fallback)
  useEffect(() => {
    if (!vsAI || isGameOver || activePlayer !== 2) return;

    const expectedPhase = phase;
    const expectedPieceId = selectedPieceId;
    const expectedSnapshotCount = snapshots.length;
    const delay = isCurrentTabActor ? 450 : 2200;

    const timer = window.setTimeout(() => {
      if (expectedPhase === 'place' && expectedPieceId !== null) {
        const cell = chooseAiPlacement(board, expectedPieceId, include2x2);
        const previewBoard = [...board];
        previewBoard[cell] = expectedPieceId;
        const previewWon = findWinningLine(previewBoard, include2x2);
        const previewFilled = previewBoard.every((c) => c !== null);

        setQuartoState((prev) => {
          if (
            !prev.vsAI ||
            prev.activePlayer !== 2 ||
            prev.phase !== 'place' ||
            prev.selectedPieceId !== expectedPieceId ||
            prev.snapshots.length !== expectedSnapshotCount ||
            prev.board[cell] !== null
          ) {
            return prev;
          }

          const nextBoard = [...prev.board];
          nextBoard[cell] = prev.selectedPieceId;
          const won = findWinningLine(nextBoard, prev.include2x2);
          const filled = nextBoard.every((c) => c !== null);

          let nextScores = prev.scores;
          let nextScored = prev.scoredThisRound;
          if ((won || filled) && !prev.scoredThisRound) {
            nextScored = true;
            if (won) {
              nextScores = { ...prev.scores, p2: prev.scores.p2 + 1 };
            } else {
              nextScores = { ...prev.scores, draws: prev.scores.draws + 1 };
            }
          }

          return {
            ...prev,
            snapshots: [
              ...prev.snapshots,
              {
                board: prev.board,
                selectedPieceId: prev.selectedPieceId,
                activePlayer: prev.activePlayer,
                phase: prev.phase,
              },
            ],
            board: nextBoard,
            selectedPieceId: null,
            phase: !won && !filled ? 'pick' : prev.phase,
            scores: nextScores,
            scoredThisRound: nextScored,
          };
        });

        sound.playMove();
        if (previewWon || previewFilled) {
          sound.playGameOver();
        }
      } else if (expectedPhase === 'pick') {
        const remainingIds = ALL_PIECES.filter((p) => !usedPieceIds.has(p.id)).map((p) => p.id);
        if (remainingIds.length > 0) {
          const giftId = chooseAiPieceToGive(board, remainingIds, include2x2);
          setQuartoState((prev) => {
            if (
              !prev.vsAI ||
              prev.activePlayer !== 2 ||
              prev.phase !== 'pick' ||
              prev.snapshots.length !== expectedSnapshotCount
            ) {
              return prev;
            }
            return {
              ...prev,
              snapshots: [
                ...prev.snapshots,
                {
                  board: prev.board,
                  selectedPieceId: prev.selectedPieceId,
                  activePlayer: prev.activePlayer,
                  phase: prev.phase,
                },
              ],
              selectedPieceId: giftId,
              activePlayer: 1,
              phase: 'place',
            };
          });
          sound.playSelect();
        }
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [
    vsAI,
    isGameOver,
    activePlayer,
    phase,
    selectedPieceId,
    snapshots.length,
    board,
    include2x2,
    usedPieceIds,
    isCurrentTabActor,
    setQuartoState,
  ]);

  const handleSelectPieceForOpponent = (pieceId: number) => {
    if (isGameOver || phase !== 'pick') return;
    if (vsAI && activePlayer === 2) return;

    setQuartoState((prev) => {
      if (prev.phase !== 'pick') return prev;
      if (prev.board.includes(pieceId)) return prev;
      return {
        ...prev,
        snapshots: [
          ...prev.snapshots,
          {
            board: prev.board,
            selectedPieceId: prev.selectedPieceId,
            activePlayer: prev.activePlayer,
            phase: prev.phase,
          },
        ],
        selectedPieceId: pieceId,
        activePlayer: prev.activePlayer === 1 ? 2 : 1,
        phase: 'place',
      };
    });
    sound.playSelect();
  };

  const handlePlaceOnCell = (cellIndex: number) => {
    if (isGameOver || phase !== 'place' || selectedPieceId === null) return;
    if (vsAI && activePlayer === 2) return;
    if (board[cellIndex] !== null) return;

    const previewBoard = [...board];
    previewBoard[cellIndex] = selectedPieceId;
    const previewWon = findWinningLine(previewBoard, include2x2);
    const previewFilled = previewBoard.every((c) => c !== null);

    setQuartoState((prev) => {
      if (
        prev.phase !== 'place' ||
        prev.selectedPieceId === null ||
        prev.board[cellIndex] !== null
      ) {
        return prev;
      }

      const nextBoard = [...prev.board];
      nextBoard[cellIndex] = prev.selectedPieceId;
      const won = findWinningLine(nextBoard, prev.include2x2);
      const filled = nextBoard.every((c) => c !== null);

      let nextScores = prev.scores;
      let nextScored = prev.scoredThisRound;
      if ((won || filled) && !prev.scoredThisRound) {
        nextScored = true;
        if (won) {
          nextScores = {
            ...prev.scores,
            p1: prev.activePlayer === 1 ? prev.scores.p1 + 1 : prev.scores.p1,
            p2: prev.activePlayer === 2 ? prev.scores.p2 + 1 : prev.scores.p2,
          };
        } else {
          nextScores = { ...prev.scores, draws: prev.scores.draws + 1 };
        }
      }

      return {
        ...prev,
        snapshots: [
          ...prev.snapshots,
          {
            board: prev.board,
            selectedPieceId: prev.selectedPieceId,
            activePlayer: prev.activePlayer,
            phase: prev.phase,
          },
        ],
        board: nextBoard,
        selectedPieceId: null,
        phase: !won && !filled ? 'pick' : prev.phase,
        scores: nextScores,
        scoredThisRound: nextScored,
      };
    });

    sound.playMove();
    if (previewWon || previewFilled) {
      sound.playGameOver();
    }
  };

  const resetRound = (nextVsAI?: boolean) => {
    setQuartoState((prev) => ({
      ...prev,
      vsAI: nextVsAI !== undefined ? nextVsAI : prev.vsAI,
      board: Array(16).fill(null),
      selectedPieceId: null,
      activePlayer: 1,
      phase: 'pick',
      snapshots: [],
      scoredThisRound: false,
    }));
  };

  const handleUndo = () => {
    if (snapshots.length === 0) return;
    setQuartoState((prev) => {
      if (prev.snapshots.length === 0) return prev;
      const target = prev.snapshots[prev.snapshots.length - 1];
      return {
        ...prev,
        board: target.board,
        selectedPieceId: target.selectedPieceId,
        activePlayer: target.activePlayer,
        phase: target.phase,
        snapshots: prev.snapshots.slice(0, -1),
        scoredThisRound: false,
      };
    });
  };

  const inspectedPiece =
    hoveredPieceId !== null
      ? ALL_PIECES[hoveredPieceId]
      : selectedPieceId !== null
      ? ALL_PIECES[selectedPieceId]
      : null;

  const player1Name = 'Player 1';
  const player2Name = vsAI ? 'Quarto AI' : 'Player 2';

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 p-3 rounded-2xl bg-slate-900/70 border border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              onClick={() => resetRound(false)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                !vsAI ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />2 Players (Mind Duel)
            </button>
            <button
              onClick={() => resetRound(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                vsAI ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              vs AI
            </button>
          </div>

          <button
            onClick={() =>
              setQuartoState((prev) => ({ ...prev, include2x2: !prev.include2x2 }))
            }
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              include2x2
                ? 'bg-sky-500/15 border-sky-400/50 text-sky-300'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            title="Allow winning with any 2x2 square of 4 matching traits"
          >
            Pro 2×2 Squares: {include2x2 ? 'ON' : 'OFF'}
          </button>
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
            onClick={() => resetRound()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Round
          </button>
        </div>
      </div>

      {showRules && (
        <div className="mb-5 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-sm text-slate-200">
          <p className="font-display font-bold text-amber-300 mb-1">
            Quarto — The Psychological Mind Trap
          </p>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Every piece has <strong>4 traits</strong>: Tall/Short, Gold/Obsidian, Round/Square, and
            Hollow/Solid. The twist: <strong>you NEVER pick your own piece</strong>! On your turn,
            first place the piece your opponent handed you onto the 4×4 board, then pick a piece from
            the pool for your opponent to place. Win by completing any line of 4 sharing at least ONE
            trait!
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_390px] gap-6 items-start">
        {/* Left: 4x4 Board + Active Status */}
        <div className="flex flex-col items-center gap-4">
          {/* Scoreboard + Turn Prompt */}
          <div className="w-full max-w-[460px] grid grid-cols-3 gap-2">
            <div
              className={`p-3 rounded-xl border text-center transition-all ${
                !isGameOver && activePlayer === 1
                  ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.15)]'
                  : 'bg-slate-900/70 border-slate-800'
              }`}
            >
              <div className="text-[11px] uppercase tracking-wider text-slate-400">{player1Name}</div>
              <div className="font-mono-code text-xl font-bold text-amber-300">{scores.p1}</div>
            </div>
            <div className="p-3 rounded-xl border bg-slate-900/70 border-slate-800 text-center">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Draws</div>
              <div className="font-mono-code text-xl font-bold text-slate-300">{scores.draws}</div>
            </div>
            <div
              className={`p-3 rounded-xl border text-center transition-all ${
                !isGameOver && activePlayer === 2
                  ? 'bg-sky-500/15 border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.15)]'
                  : 'bg-slate-900/70 border-slate-800'
              }`}
            >
              <div className="text-[11px] uppercase tracking-wider text-slate-400">{player2Name}</div>
              <div className="font-mono-code text-xl font-bold text-sky-300">{scores.p2}</div>
            </div>
          </div>

          {/* Instruction Banner */}
          {winInfo ? (
            <div className="w-full max-w-[460px] p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-sky-500/15 border border-amber-400/60 text-center">
              <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-amber-300 font-bold mb-1">
                <Trophy className="w-4 h-4" />
                Quarto!
              </div>
              <p className="font-display text-lg font-bold text-white">
                {activePlayer === 1 ? player1Name : player2Name} Wins — {winInfo.trait}!
              </p>
            </div>
          ) : isDraw ? (
            <div className="w-full max-w-[460px] p-4 rounded-2xl bg-slate-900 border border-slate-700 text-center">
              <p className="font-display text-lg font-bold text-slate-200">
                Standoff! Board Full — Draw
              </p>
            </div>
          ) : (
            <div className="w-full max-w-[460px] px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  {activePlayer === 1 ? player1Name : player2Name}&apos;s Turn
                </div>
                <div className="text-sm font-medium text-slate-200">
                  {phase === 'pick'
                    ? `Choose a piece to hand to ${activePlayer === 1 ? player2Name : player1Name}`
                    : 'Place the handed piece onto any empty square'}
                </div>
              </div>
              {selectedPieceId !== null && (
                <div className="shrink-0 p-1.5 rounded-xl bg-amber-500/15 border border-amber-400/50">
                  <QuartoGlyph piece={ALL_PIECES[selectedPieceId]} size="sm" />
                </div>
              )}
            </div>
          )}

          {/* 4x4 Board */}
          <div className="w-full max-w-[460px] aspect-square p-3 sm:p-4 rounded-3xl bg-gradient-to-br from-slate-800/90 to-slate-950 border border-slate-700/70 shadow-[0_24px_60px_rgba(0,0,0,0.7)]">
            <div className="w-full h-full grid grid-cols-4 grid-rows-4 gap-2.5 sm:gap-3">
              {board.map((pieceId, idx) => {
                const isWinningCell = winInfo?.line.includes(idx);
                const canPlace = !isGameOver && phase === 'place' && pieceId === null;

                return (
                  <button
                    key={idx}
                    onClick={() => handlePlaceOnCell(idx)}
                    onMouseEnter={() => pieceId !== null && setHoveredPieceId(pieceId)}
                    onMouseLeave={() => setHoveredPieceId(null)}
                    disabled={!canPlace && pieceId === null}
                    className={`relative rounded-2xl flex items-center justify-center transition-all border ${
                      isWinningCell
                        ? 'bg-amber-500/25 border-amber-400 ring-2 ring-amber-400/60 scale-[1.03]'
                        : pieceId !== null
                        ? 'bg-slate-900/95 border-slate-700'
                        : canPlace
                        ? 'bg-slate-900/60 border-dashed border-amber-500/40 hover:bg-amber-500/10 hover:border-amber-400 cursor-pointer'
                        : 'bg-slate-950/60 border-slate-800/80'
                    }`}
                  >
                    {pieceId !== null ? (
                      <div className="animate-disc-pop">
                        <QuartoGlyph piece={ALL_PIECES[pieceId]} size="lg" />
                      </div>
                    ) : (
                      canPlace && (
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400/35" />
                      )
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Piece Tray & Trait Inspector */}
        <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-100">
                Piece Pool ({availablePieces.length} left)
              </h3>
              <p className="text-xs text-slate-400">
                {phase === 'pick' && !isGameOver
                  ? 'Click a piece to force your opponent to play it'
                  : 'Waiting for placement on board'}
              </p>
            </div>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>

          {/* Trait Legend / Inspector */}
          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 min-h-[62px] flex flex-col justify-center">
            {inspectedPiece ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {getTraitLabels(inspectedPiece).map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-800 text-amber-200 border border-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <span className="text-[10px] font-mono-code text-slate-500">
                  #{inspectedPiece.id + 1}
                </span>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Hover any piece to inspect its 4 traits (Tall/Short, Gold/Obsidian, Round/Square,
                Hollow/Solid).
              </p>
            )}
          </div>

          {/* Remaining Pieces Grid */}
          <div className="grid grid-cols-4 gap-2.5">
            {ALL_PIECES.map((piece) => {
              const isPlaced = usedPieceIds.has(piece.id);
              const isCurrentGift = selectedPieceId === piece.id;
              const canPick =
                !isGameOver &&
                phase === 'pick' &&
                !isPlaced &&
                !isCurrentGift &&
                !(vsAI && activePlayer === 2);

              return (
                <button
                  key={piece.id}
                  onClick={() => canPick && handleSelectPieceForOpponent(piece.id)}
                  onMouseEnter={() => setHoveredPieceId(piece.id)}
                  onMouseLeave={() => setHoveredPieceId(null)}
                  disabled={!canPick}
                  className={`aspect-square rounded-xl flex items-center justify-center border transition-all ${
                    isCurrentGift
                      ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/50'
                      : isPlaced
                      ? 'bg-slate-950/40 border-slate-900 opacity-20 cursor-not-allowed'
                      : canPick
                      ? 'bg-slate-950/85 border-slate-700 hover:border-amber-400 hover:bg-amber-500/10 hover:scale-105 cursor-pointer'
                      : 'bg-slate-950/60 border-slate-800/80 opacity-65 cursor-default'
                  }`}
                >
                  <QuartoGlyph piece={piece} size="md" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
