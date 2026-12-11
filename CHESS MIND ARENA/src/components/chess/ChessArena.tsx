import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import {
  Bot,
  Check,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Flag,
  Handshake,
  Lightbulb,
  Palette,
  RotateCcw,
  Sparkles,
  Swords,
  Undo2,
  Upload,
  Users,
} from 'lucide-react';
import {
  BOARD_THEMES,
  ChessBoard,
  type BoardThemeKey,
} from './ChessBoard';
import { ChessPiece } from './ChessPiece';
import {
  evaluateBoard,
  findBestMove,
  PIECE_VALUES,
  type ChessDifficulty,
} from '../../engine/chessAI';
import { sound } from '../../utils/sound';
import { useSyncedState } from '../../utils/syncedStorage';

type GameMode = 'ai' | '2p';

interface TimeControlOption {
  id: string;
  label: string;
  baseSeconds: number;
  incrementSeconds: number;
}

const TIME_CONTROLS: TimeControlOption[] = [
  { id: 'untimed', label: 'Untimed', baseSeconds: 0, incrementSeconds: 0 },
  { id: 'bullet', label: '1+0 Bullet', baseSeconds: 60, incrementSeconds: 0 },
  { id: 'blitz', label: '3+2 Blitz', baseSeconds: 180, incrementSeconds: 2 },
  { id: 'rapid', label: '10+0 Rapid', baseSeconds: 600, incrementSeconds: 0 },
  { id: 'classical', label: '30+0 Classical', baseSeconds: 1800, incrementSeconds: 0 },
];

interface HistoryEntry {
  san: string;
  fen: string;
  from: Square;
  to: Square;
  color: Color;
}

interface ChessSyncedState {
  mode: GameMode;
  playerColor: Color;
  difficulty: ChessDifficulty;
  theme: BoardThemeKey;
  flipped: boolean;
  showEvalBar: boolean;
  timeControlId: string;
  fen: string;
  history: HistoryEntry[];
  manualResult: {
    winner: Color | 'draw';
    reason: string;
  } | null;
  whiteTime: number;
  blackTime: number;
  clockRunning: boolean;
  turnStartedAt: number | null;
}

const DEFAULT_CHESS_STATE = (): ChessSyncedState => ({
  mode: 'ai',
  playerColor: 'w',
  difficulty: 'club',
  theme: 'walnut',
  flipped: false,
  showEvalBar: true,
  timeControlId: TIME_CONTROLS[3].id,
  fen: new Chess().fen(),
  history: [],
  manualResult: null,
  whiteTime: TIME_CONTROLS[3].baseSeconds,
  blackTime: TIME_CONTROLS[3].baseSeconds,
  clockRunning: false,
  turnStartedAt: null,
});

function isValidChessState(candidate: unknown): candidate is ChessSyncedState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  if (obj.mode !== 'ai' && obj.mode !== '2p') return false;
  if (obj.playerColor !== 'w' && obj.playerColor !== 'b') return false;
  if (
    obj.difficulty !== 'casual' &&
    obj.difficulty !== 'club' &&
    obj.difficulty !== 'master' &&
    obj.difficulty !== 'grandmaster'
  ) {
    return false;
  }
  if (typeof obj.theme !== 'string' || !(obj.theme in BOARD_THEMES)) return false;
  if (typeof obj.flipped !== 'boolean' || typeof obj.showEvalBar !== 'boolean') return false;
  if (typeof obj.timeControlId !== 'string') return false;
  if (typeof obj.fen !== 'string') return false;
  try {
    new Chess(obj.fen);
  } catch {
    return false;
  }
  if (!Array.isArray(obj.history)) return false;
  if (typeof obj.whiteTime !== 'number' || typeof obj.blackTime !== 'number') return false;
  if (typeof obj.clockRunning !== 'boolean') return false;
  if (obj.turnStartedAt !== null && typeof obj.turnStartedAt !== 'number') return false;
  return true;
}

const STARTING_COUNTS: Record<Exclude<PieceSymbol, 'k'>, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const PIECE_ORDER: Exclude<PieceSymbol, 'k'>[] = ['q', 'r', 'b', 'n', 'p'];

function formatClock(seconds: number): string {
  const s = seconds <= 0 ? 0 : Math.ceil(seconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getCapturedAndMaterial(chess: Chess) {
  const board = chess.board();
  const presentW: Record<Exclude<PieceSymbol, 'k'>, number> = { q: 0, r: 0, b: 0, n: 0, p: 0 };
  const presentB: Record<Exclude<PieceSymbol, 'k'>, number> = { q: 0, r: 0, b: 0, n: 0, p: 0 };
  let matW = 0;
  let matB = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.type === 'k') continue;
      if (p.color === 'w') {
        presentW[p.type]++;
        matW += PIECE_VALUES[p.type];
      } else {
        presentB[p.type]++;
        matB += PIECE_VALUES[p.type];
      }
    }
  }

  const capturedByWhite: Exclude<PieceSymbol, 'k'>[] = [];
  const capturedByBlack: Exclude<PieceSymbol, 'k'>[] = [];

  for (const t of PIECE_ORDER) {
    const missingBlack = Math.max(0, STARTING_COUNTS[t] - presentB[t]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(t);

    const missingWhite = Math.max(0, STARTING_COUNTS[t] - presentW[t]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(t);
  }

  const diffPawns = Math.round((matW - matB) / 100);
  return { capturedByWhite, capturedByBlack, diffPawns };
}

function findKingSquare(chess: Chess, color: Color): Square | null {
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type === 'k' && p.color === color) {
        return p.square;
      }
    }
  }
  return null;
}

export const ChessArena: React.FC = () => {
  const {
    state: chessState,
    setSyncedState: setChessState,
    isCurrentTabActor,
  } = useSyncedState<ChessSyncedState>(
    'cma:chess:v1',
    DEFAULT_CHESS_STATE,
    isValidChessState
  );

  const {
    mode,
    playerColor,
    difficulty,
    theme,
    flipped,
    showEvalBar,
    timeControlId,
    fen,
    history,
    manualResult,
    whiteTime: storedWhiteTime,
    blackTime: storedBlackTime,
    clockRunning,
    turnStartedAt,
  } = chessState;

  const timeControl = useMemo(
    () => TIME_CONTROLS.find((t) => t.id === timeControlId) ?? TIME_CONTROLS[3],
    [timeControlId]
  );

  const [viewIndex, setViewIndex] = useState<number | null>(null); // null = live board
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
    color: Color;
  } | null>(null);
  const [hintMove, setHintMove] = useState<{ from: Square; to: Square } | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const [fenModalOpen, setFenModalOpen] = useState(false);
  const [fenInput, setFenInput] = useState('');
  const [fenError, setFenError] = useState('');
  const [copiedType, setCopiedType] = useState<'fen' | 'pgn' | null>(null);

  const aiTimeoutRef = useRef<number | null>(null);

  const liveChess = useMemo(() => new Chess(fen), [fen]);
  const displayFen =
    viewIndex !== null && history[viewIndex] ? history[viewIndex].fen : fen;
  const displayChess = useMemo(() => new Chess(displayFen), [displayFen]);

  const isViewingHistory = viewIndex !== null && viewIndex < history.length - 1;

  // Clear stale local board selections whenever live position changes (including from other tabs)
  useEffect(() => {
    setSelectedSquare(null);
    setPendingPromotion(null);
    setHintMove(null);
  }, [fen]);

  // Reset history scrubber if history shrinks (e.g. undo/new game from another tab)
  useEffect(() => {
    if (viewIndex !== null && viewIndex >= history.length) {
      setViewIndex(null);
    }
  }, [history.length, viewIndex]);

  // Determine game over state (board rules OR resignation/draw/timeout)
  const gameResult = useMemo(() => {
    if (manualResult) return manualResult;
    if (liveChess.isCheckmate()) {
      const winner: Color = liveChess.turn() === 'w' ? 'b' : 'w';
      return {
        winner,
        reason: `Checkmate! ${winner === 'w' ? 'White' : 'Black'} wins`,
      };
    }
    if (liveChess.isStalemate()) {
      return { winner: 'draw' as const, reason: 'Draw by Stalemate' };
    }
    if (liveChess.isThreefoldRepetition()) {
      return { winner: 'draw' as const, reason: 'Draw by Threefold Repetition' };
    }
    if (liveChess.isInsufficientMaterial()) {
      return { winner: 'draw' as const, reason: 'Draw by Insufficient Material' };
    }
    if (liveChess.isDraw()) {
      return { winner: 'draw' as const, reason: 'Draw by 50-Move Rule' };
    }
    return null;
  }, [liveChess, manualResult]);

  const isGameOver = gameResult !== null;

  // Compute live clocks locally from persisted turnStartedAt so all tabs stay synchronized without spamming storage
  const { whiteTime, blackTime } = useMemo(() => {
    if (!clockRunning || turnStartedAt === null || timeControl.baseSeconds === 0 || isGameOver) {
      return { whiteTime: storedWhiteTime, blackTime: storedBlackTime };
    }
    const elapsedSec = Math.max(0, (nowMs - turnStartedAt) / 1000);
    if (liveChess.turn() === 'w') {
      return {
        whiteTime: Math.max(0, storedWhiteTime - elapsedSec),
        blackTime: storedBlackTime,
      };
    }
    return {
      whiteTime: storedWhiteTime,
      blackTime: Math.max(0, storedBlackTime - elapsedSec),
    };
  }, [
    clockRunning,
    turnStartedAt,
    timeControl.baseSeconds,
    isGameOver,
    storedWhiteTime,
    storedBlackTime,
    nowMs,
    liveChess,
  ]);

  const isHumanTurn = useMemo(() => {
    if (isGameOver || isViewingHistory) return false;
    if (mode === '2p') return true;
    return liveChess.turn() === playerColor && !aiThinking;
  }, [isGameOver, isViewingHistory, mode, liveChess, playerColor, aiThinking]);

  const legalTargets = useMemo<Move[]>(() => {
    if (!selectedSquare || !isHumanTurn) return [];
    return liveChess.moves({ square: selectedSquare, verbose: true });
  }, [selectedSquare, isHumanTurn, liveChess]);

  const checkSquare = useMemo(() => {
    if (!displayChess.inCheck()) return null;
    return findKingSquare(displayChess, displayChess.turn());
  }, [displayChess]);

  const lastMove = useMemo(() => {
    if (viewIndex !== null && history[viewIndex]) {
      return { from: history[viewIndex].from, to: history[viewIndex].to };
    }
    if (history.length === 0) return null;
    const last = history[history.length - 1];
    return { from: last.from, to: last.to };
  }, [history, viewIndex]);

  const { capturedByWhite, capturedByBlack, diffPawns } = useMemo(
    () => getCapturedAndMaterial(displayChess),
    [displayChess]
  );

  const evalCp = useMemo(() => evaluateBoard(displayChess), [displayChess]);
  const whitePercent = useMemo(() => {
    if (evalCp > 50000) return 100;
    if (evalCp < -50000) return 0;
    const pct = 50 + 50 * (2 / (1 + Math.exp(-0.0038 * evalCp)) - 1);
    return Math.min(97, Math.max(3, pct));
  }, [evalCp]);

  const evalLabel = useMemo(() => {
    if (displayChess.isCheckmate()) {
      return displayChess.turn() === 'w' ? '-M' : '+M';
    }
    const pawns = evalCp / 100;
    if (Math.abs(pawns) < 0.05) return '0.0';
    return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
  }, [evalCp, displayChess]);

  // Execute a validated move on the live board
  const commitMove = useCallback(
    (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n', expectedFen?: string) => {
      const targetFen = expectedFen ?? fen;
      const preview = new Chess(targetFen);
      let previewMove: Move | null = null;
      try {
        previewMove = preview.move({ from, to, promotion });
      } catch {
        return false;
      }
      if (!previewMove) return false;

      const now = Date.now();

      setChessState((prev) => {
        if (expectedFen && prev.fen !== expectedFen) {
          return prev;
        }
        const next = new Chess(prev.fen);
        let move: Move | null = null;
        try {
          move = next.move({ from, to, promotion });
        } catch {
          return prev;
        }
        if (!move) return prev;

        const tc = TIME_CONTROLS.find((t) => t.id === prev.timeControlId) ?? TIME_CONTROLS[3];
        let nextWhiteTime = prev.whiteTime;
        let nextBlackTime = prev.blackTime;

        if (tc.baseSeconds > 0) {
          const elapsed =
            prev.clockRunning && prev.turnStartedAt !== null
              ? Math.max(0, (now - prev.turnStartedAt) / 1000)
              : 0;
          if (move.color === 'w') {
            nextWhiteTime = Math.max(0, prev.whiteTime - elapsed);
            if (tc.incrementSeconds > 0 && prev.history.length > 0) {
              nextWhiteTime += tc.incrementSeconds;
            }
          } else {
            nextBlackTime = Math.max(0, prev.blackTime - elapsed);
            if (tc.incrementSeconds > 0 && prev.history.length > 0) {
              nextBlackTime += tc.incrementSeconds;
            }
          }
        }

        const newEntry: HistoryEntry = {
          san: move.san,
          fen: next.fen(),
          from: move.from,
          to: move.to,
          color: move.color,
        };

        const ended = next.isGameOver();
        return {
          ...prev,
          fen: next.fen(),
          history: [...prev.history, newEntry],
          whiteTime: nextWhiteTime,
          blackTime: nextBlackTime,
          clockRunning: tc.baseSeconds > 0 && !ended,
          turnStartedAt: tc.baseSeconds > 0 && !ended ? now : null,
        };
      });

      setViewIndex(null);
      setSelectedSquare(null);
      setPendingPromotion(null);
      setHintMove(null);

      // Sound feedback on initiating tab
      if (preview.isGameOver()) {
        sound.playGameOver();
      } else if (preview.inCheck()) {
        sound.playCheck();
      } else if (previewMove.promotion) {
        sound.playPromote();
      } else if (previewMove.flags.includes('k') || previewMove.flags.includes('q')) {
        sound.playCastle();
      } else if (previewMove.captured) {
        sound.playCapture();
      } else {
        sound.playMove();
      }

      return true;
    },
    [fen, setChessState]
  );

  // Handle AI turn automatically (actor tab executes quickly; other tabs hold a 2.2s fallback in case actor tab closes)
  useEffect(() => {
    if (mode !== 'ai' || isGameOver || isViewingHistory) return;
    if (liveChess.turn() === playerColor) return;

    setAiThinking(true);
    const baseDelay = difficulty === 'casual' ? 260 : 320;
    const delay = isCurrentTabActor ? baseDelay : 2200;
    const targetFen = fen;

    aiTimeoutRef.current = window.setTimeout(() => {
      const result = findBestMove(targetFen, difficulty);
      setAiThinking(false);
      if (result) {
        commitMove(
          result.move.from,
          result.move.to,
          result.move.promotion as 'q' | 'r' | 'b' | 'n' | undefined,
          targetFen
        );
      }
    }, delay);

    return () => {
      if (aiTimeoutRef.current !== null) {
        clearTimeout(aiTimeoutRef.current);
        aiTimeoutRef.current = null;
      }
      setAiThinking(false);
    };
  }, [mode, isGameOver, isViewingHistory, liveChess, playerColor, difficulty, fen, commitMove, isCurrentTabActor]);

  // Live chess clock tick & synchronized timeout detection
  useEffect(() => {
    if (!clockRunning || timeControl.baseSeconds === 0 || isGameOver) return;

    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);

    return () => clearInterval(timer);
  }, [clockRunning, timeControl.baseSeconds, isGameOver]);

  useEffect(() => {
    if (!clockRunning || turnStartedAt === null || timeControl.baseSeconds === 0 || isGameOver) {
      return;
    }

    const activeTurn = liveChess.turn();
    const activeRemaining = activeTurn === 'w' ? whiteTime : blackTime;
    if (activeRemaining > 0) return;

    const delay = isCurrentTabActor ? 0 : 1200;
    const timeoutId = window.setTimeout(() => {
      setChessState((prev) => {
        if (prev.manualResult || !prev.clockRunning || prev.turnStartedAt === null) return prev;
        const winner: Color = activeTurn === 'w' ? 'b' : 'w';
        return {
          ...prev,
          whiteTime: activeTurn === 'w' ? 0 : prev.whiteTime,
          blackTime: activeTurn === 'b' ? 0 : prev.blackTime,
          clockRunning: false,
          turnStartedAt: null,
          manualResult: {
            winner,
            reason: `${winner === 'w' ? 'White' : 'Black'} wins on time`,
          },
        };
      });
      sound.playGameOver();
    }, delay);

    return () => clearTimeout(timeoutId);
  }, [
    clockRunning,
    turnStartedAt,
    timeControl.baseSeconds,
    isGameOver,
    liveChess,
    whiteTime,
    blackTime,
    isCurrentTabActor,
    setChessState,
  ]);

  const tryMoveOrPromote = useCallback(
    (from: Square, to: Square) => {
      if (!isHumanTurn) return;
      const legal = liveChess.moves({ square: from, verbose: true });
      const candidates = legal.filter((m) => m.to === to);
      if (candidates.length === 0) return;

      const needsPromotion = candidates.some((m) => m.promotion);
      if (needsPromotion) {
        setPendingPromotion({ from, to, color: liveChess.turn() });
        return;
      }
      commitMove(from, to);
    },
    [isHumanTurn, liveChess, commitMove]
  );

  const handleSquareClick = useCallback(
    (square: Square) => {
      if (!isHumanTurn) return;

      if (selectedSquare === square) {
        setSelectedSquare(null);
        return;
      }

      if (selectedSquare) {
        const isLegalTarget = legalTargets.some((m) => m.to === square);
        if (isLegalTarget) {
          tryMoveOrPromote(selectedSquare, square);
          return;
        }
      }

      const piece = liveChess.get(square);
      if (piece && piece.color === liveChess.turn()) {
        setSelectedSquare(square);
        sound.playSelect();
      } else {
        setSelectedSquare(null);
      }
    },
    [isHumanTurn, selectedSquare, legalTargets, tryMoveOrPromote, liveChess]
  );

  const handlePieceDrop = useCallback(
    (from: Square, to: Square) => {
      if (!isHumanTurn) return;
      const piece = liveChess.get(from);
      if (!piece || piece.color !== liveChess.turn()) return;
      tryMoveOrPromote(from, to);
    },
    [isHumanTurn, liveChess, tryMoveOrPromote]
  );

  const startNewGame = useCallback(
    (nextMode = mode, nextColor = playerColor, nextTc = timeControl) => {
      if (aiTimeoutRef.current !== null) {
        clearTimeout(aiTimeoutRef.current);
      }
      const fresh = new Chess();
      setChessState((prev) => ({
        ...prev,
        mode: nextMode,
        playerColor: nextColor,
        timeControlId: nextTc.id,
        fen: fresh.fen(),
        history: [],
        manualResult: null,
        whiteTime: nextTc.baseSeconds,
        blackTime: nextTc.baseSeconds,
        clockRunning: false,
        turnStartedAt: null,
        flipped: nextMode === 'ai' ? nextColor === 'b' : prev.flipped,
      }));
      setViewIndex(null);
      setSelectedSquare(null);
      setPendingPromotion(null);
      setHintMove(null);
      setAiThinking(false);
    },
    [mode, playerColor, timeControl, setChessState]
  );

  const handleUndo = () => {
    if (history.length === 0 || aiThinking) return;
    setChessState((prev) => {
      if (prev.history.length === 0) return prev;
      const currentChess = new Chess(prev.fen);
      const stepsBack =
        prev.mode === 'ai' &&
        currentChess.turn() === prev.playerColor &&
        prev.history.length >= 2
          ? 2
          : 1;
      const nextLen = Math.max(0, prev.history.length - stepsBack);
      const nextHistory = prev.history.slice(0, nextLen);
      const targetFen = nextLen === 0 ? new Chess().fen() : nextHistory[nextLen - 1].fen;
      return {
        ...prev,
        history: nextHistory,
        fen: targetFen,
        manualResult: null,
        clockRunning: nextLen > 0 && prev.clockRunning,
        turnStartedAt: nextLen > 0 && prev.clockRunning ? Date.now() : null,
      };
    });
    setViewIndex(null);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setHintMove(null);
  };

  const handleHint = () => {
    if (!isHumanTurn || isGameOver) return;
    const result = findBestMove(fen, 'master');
    if (result) {
      setHintMove({ from: result.move.from, to: result.move.to });
    }
  };

  const handleLoadFen = () => {
    try {
      const test = new Chess(fenInput.trim());
      setChessState((prev) => ({
        ...prev,
        fen: test.fen(),
        history: [],
        manualResult: null,
        clockRunning: false,
        turnStartedAt: null,
      }));
      setViewIndex(null);
      setSelectedSquare(null);
      setPendingPromotion(null);
      setHintMove(null);
      setFenError('');
      setFenModalOpen(false);
    } catch {
      setFenError('Invalid FEN string. Please verify piece placement and turn fields.');
    }
  };

  const copyToClipboard = (type: 'fen' | 'pgn') => {
    let text = fen;
    if (type === 'pgn') {
      try {
        const pgnChess = new Chess();
        for (const h of history) {
          pgnChess.move(h.san);
        }
        text = pgnChess.pgn() || `[FEN "${fen}"]\n*`;
      } catch {
        text = `[SetUp "1"]\n[FEN "${fen}"]\n\n${history.map((h, i) => (i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ${h.san}` : h.san)).join(' ')} *`;
      }
    }
    navigator.clipboard.writeText(text).then(() => {
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1600);
    });
  };

  // Group history into pairs for standard two-column SAN table
  const movePairs = useMemo(() => {
    const pairs: { moveNumber: number; white?: HistoryEntry & { idx: number }; black?: HistoryEntry & { idx: number } }[] = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: { ...history[i], idx: i },
        black: history[i + 1] ? { ...history[i + 1], idx: i + 1 } : undefined,
      });
    }
    return pairs;
  }, [history]);

  const topColor: Color = flipped ? 'w' : 'b';
  const bottomColor: Color = flipped ? 'b' : 'w';

  const renderPlayerBar = (side: Color) => {
    const isWhiteSide = side === 'w';
    const isActive = !isGameOver && liveChess.turn() === side;
    const isAI = mode === 'ai' && side !== playerColor;
    const label =
      mode === '2p'
        ? isWhiteSide
          ? 'Player 1 (White)'
          : 'Player 2 (Black)'
        : isAI
        ? `Grandmaster AI (${difficulty})`
        : `You (${isWhiteSide ? 'White' : 'Black'})`;
    const captured = isWhiteSide ? capturedByWhite : capturedByBlack;
    const advantage = isWhiteSide ? diffPawns : -diffPawns;
    const timeRemaining = isWhiteSide ? whiteTime : blackTime;

    return (
      <div
        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-all ${
          isActive
            ? 'bg-slate-900/95 border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.12)]'
            : 'bg-slate-900/60 border-slate-800/80'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
              isWhiteSide
                ? 'bg-amber-50 text-slate-900 border-amber-200'
                : 'bg-slate-800 text-slate-100 border-slate-600'
            }`}
          >
            {isAI ? <Bot className="w-4 h-4" /> : <Users className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-slate-100 truncate">{label}</span>
              {isActive && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
              )}
              {isAI && aiThinking && (
                <span className="text-[11px] text-amber-400 font-medium animate-pulse">
                  thinking...
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 min-h-[18px] flex-wrap">
              {captured.map((p, idx) => (
                <div key={`${p}-${idx}`} className="w-4 h-4 -ml-0.5 first:ml-0">
                  <ChessPiece type={p} color={isWhiteSide ? 'b' : 'w'} />
                </div>
              ))}
              {advantage > 0 && (
                <span className="text-[11px] font-mono-code font-bold text-amber-400 ml-1">
                  +{advantage}
                </span>
              )}
            </div>
          </div>
        </div>

        {timeControl.baseSeconds > 0 && (
          <div
            className={`px-3 py-1.5 rounded-lg font-mono-code text-base font-bold tracking-tight border shrink-0 ${
              isActive
                ? timeRemaining <= 15
                  ? 'bg-rose-950/80 border-rose-500 text-rose-300'
                  : 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                : 'bg-slate-950/70 border-slate-800 text-slate-400'
            }`}
          >
            {formatClock(timeRemaining)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      {/* Top Mode & Settings Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 p-3 rounded-2xl bg-slate-900/70 border border-slate-800/80 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          {/* Play Mode Switch */}
          <div className="inline-flex rounded-xl bg-slate-950/90 p-1 border border-slate-800">
            <button
              onClick={() => startNewGame('ai', playerColor, timeControl)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === 'ai'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              vs AI
            </button>
            <button
              onClick={() => startNewGame('2p', playerColor, timeControl)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === '2p'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              2 Players (Local)
            </button>
          </div>

          {mode === 'ai' && (
            <>
              <select
                value={playerColor}
                onChange={(e) => {
                  const c = e.target.value as Color;
                  startNewGame('ai', c, timeControl);
                }}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer"
                aria-label="Play as color"
              >
                <option value="w">Play White</option>
                <option value="b">Play Black</option>
              </select>

              <select
                value={difficulty}
                onChange={(e) =>
                  setChessState((prev) => ({
                    ...prev,
                    difficulty: e.target.value as ChessDifficulty,
                  }))
                }
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer"
                aria-label="AI Difficulty"
              >
                <option value="casual">AI: Casual</option>
                <option value="club">AI: Club</option>
                <option value="master">AI: Master</option>
                <option value="grandmaster">AI: Grandmaster</option>
              </select>
            </>
          )}

          {/* Time Control */}
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <select
              value={timeControl.id}
              onChange={(e) => {
                const tc = TIME_CONTROLS.find((t) => t.id === e.target.value) ?? TIME_CONTROLS[0];
                startNewGame(mode, playerColor, tc);
              }}
              className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none cursor-pointer"
              aria-label="Time control"
            >
              {TIME_CONTROLS.map((tc) => (
                <option key={tc.id} value={tc.id} className="bg-slate-900">
                  {tc.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5">
            <Palette className="w-3.5 h-3.5 text-amber-400" />
            <select
              value={theme}
              onChange={(e) =>
                setChessState((prev) => ({
                  ...prev,
                  theme: e.target.value as BoardThemeKey,
                }))
              }
              className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none cursor-pointer"
              aria-label="Board theme"
            >
              {Object.entries(BOARD_THEMES).map(([key, val]) => (
                <option key={key} value={key} className="bg-slate-900">
                  {val.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() =>
              setChessState((prev) => ({ ...prev, showEvalBar: !prev.showEvalBar }))
            }
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              showEvalBar
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Eval Bar
          </button>

          <button
            onClick={() =>
              setChessState((prev) => ({ ...prev, flipped: !prev.flipped }))
            }
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-600 transition-all cursor-pointer"
            title="Flip board"
          >
            Flip Board
          </button>
        </div>
      </div>

      {/* Main Two-Column Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] gap-6 items-start">
        {/* Left: Eval Bar + Player Bars + Board */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-[600px] flex items-stretch gap-3">
            {/* Evaluation Bar */}
            {showEvalBar && (
              <div className="hidden sm:flex flex-col items-center justify-between w-7 rounded-xl overflow-hidden border border-slate-800 bg-slate-900 shrink-0 relative">
                <div
                  className="w-full transition-all duration-300 bg-slate-950"
                  style={{
                    height: `${flipped ? whitePercent : 100 - whitePercent}%`,
                  }}
                />
                <div
                  className="w-full flex-1 transition-all duration-300 bg-amber-100"
                />
                <span className="absolute top-1/2 -translate-y-1/2 text-[9px] font-mono-code font-bold px-0.5 py-0.5 rounded bg-slate-900/90 text-amber-300 border border-slate-700/80">
                  {evalLabel}
                </span>
              </div>
            )}

            <div className="flex-1 flex flex-col gap-2.5 items-center">
              <div className="w-full max-w-[min(86vw,560px)]">{renderPlayerBar(topColor)}</div>

              <ChessBoard
                board={displayChess.board()}
                turn={displayChess.turn()}
                flipped={flipped}
                theme={theme}
                interactive={isHumanTurn}
                selectedSquare={selectedSquare}
                legalTargets={legalTargets}
                lastMove={lastMove}
                checkSquare={checkSquare}
                hintMove={hintMove}
                pendingPromotion={pendingPromotion}
                onSquareClick={handleSquareClick}
                onPieceDrop={handlePieceDrop}
                onSelectPromotion={(promo) => {
                  if (pendingPromotion) {
                    commitMove(pendingPromotion.from, pendingPromotion.to, promo);
                  }
                }}
                onCancelPromotion={() => setPendingPromotion(null)}
              />

              <div className="w-full max-w-[min(86vw,560px)]">{renderPlayerBar(bottomColor)}</div>
            </div>
          </div>
        </div>

        {/* Right: Tactical Console */}
        <div className="bg-slate-900/75 border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col gap-4 backdrop-blur-md">
          {/* Status Banner */}
          {gameResult ? (
            <div className="p-4 rounded-xl bg-gradient-to-br from-amber-500/20 via-amber-500/10 to-slate-900 border border-amber-500/50 text-center">
              <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase tracking-widest mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                Game Complete
              </div>
              <p className="font-display text-lg font-bold text-white">{gameResult.reason}</p>
              <button
                onClick={() => startNewGame()}
                className="mt-3 w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Play Rematch
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-950/75 border border-slate-800">
              <div className="flex items-center gap-2">
                <Swords className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-semibold text-slate-200">
                  {liveChess.turn() === 'w' ? 'White to move' : 'Black to move'}
                </span>
              </div>
              {liveChess.inCheck() && (
                <span className="px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold uppercase">
                  Check!
                </span>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => startNewGame()}
              className="col-span-2 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New Game
            </button>
            <button
              onClick={handleUndo}
              disabled={history.length === 0 || aiThinking}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-100 font-semibold text-xs transition-colors cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
            <button
              onClick={handleHint}
              disabled={!isHumanTurn || isGameOver}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-sky-300 font-semibold text-xs transition-colors cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              Best Hint
            </button>
            <button
              onClick={() => {
                if (!isGameOver) {
                  setChessState((prev) => ({
                    ...prev,
                    clockRunning: false,
                    turnStartedAt: null,
                    manualResult: { winner: 'draw', reason: 'Draw by Mutual Agreement' },
                  }));
                  sound.playGameOver();
                }
              }}
              disabled={isGameOver}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 font-semibold text-xs transition-colors cursor-pointer"
            >
              <Handshake className="w-3.5 h-3.5" />
              Agree Draw
            </button>
            <button
              onClick={() => {
                if (!isGameOver) {
                  const resigningColor: Color = mode === 'ai' ? playerColor : liveChess.turn();
                  const winner: Color = resigningColor === 'w' ? 'b' : 'w';
                  setChessState((prev) => ({
                    ...prev,
                    clockRunning: false,
                    turnStartedAt: null,
                    manualResult: {
                      winner,
                      reason: `${winner === 'w' ? 'White' : 'Black'} wins by Resignation`,
                    },
                  }));
                  sound.playGameOver();
                }
              }}
              disabled={isGameOver}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-rose-950/70 hover:text-rose-200 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 font-semibold text-xs transition-colors cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              Resign
            </button>
          </div>

          {/* Move History Table */}
          <div className="flex flex-col rounded-xl bg-slate-950/80 border border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800/80 bg-slate-900/50">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Move Notation ({history.length} ply)
              </span>
              {isViewingHistory && (
                <button
                  onClick={() => setViewIndex(null)}
                  className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 underline cursor-pointer"
                >
                  Back to Live
                </button>
              )}
            </div>

            <div className="h-56 overflow-y-auto p-2 font-mono-code text-xs">
              {movePairs.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-500 text-center px-4">
                  Make your opening move on the board (drag & drop or click).
                </div>
              ) : (
                <div className="space-y-0.5">
                  {movePairs.map((pair) => (
                    <div
                      key={pair.moveNumber}
                      className="grid grid-cols-[36px_1fr_1fr] items-center rounded-md hover:bg-slate-900/60 px-1 py-0.5"
                    >
                      <span className="text-slate-500">{pair.moveNumber}.</span>
                      {pair.white && (
                        <button
                          onClick={() =>
                            setViewIndex(
                              pair.white!.idx === history.length - 1 ? null : pair.white!.idx
                            )
                          }
                          className={`text-left px-2 py-1 rounded transition-colors cursor-pointer ${
                            (viewIndex === null && pair.white.idx === history.length - 1) ||
                            viewIndex === pair.white.idx
                              ? 'bg-amber-500/25 text-amber-200 font-bold'
                              : 'text-slate-200 hover:bg-slate-800'
                          }`}
                        >
                          {pair.white.san}
                        </button>
                      )}
                      {pair.black ? (
                        <button
                          onClick={() =>
                            setViewIndex(
                              pair.black!.idx === history.length - 1 ? null : pair.black!.idx
                            )
                          }
                          className={`text-left px-2 py-1 rounded transition-colors cursor-pointer ${
                            (viewIndex === null && pair.black.idx === history.length - 1) ||
                            viewIndex === pair.black.idx
                              ? 'bg-amber-500/25 text-amber-200 font-bold'
                              : 'text-slate-200 hover:bg-slate-800'
                          }`}
                        >
                          {pair.black.san}
                        </button>
                      ) : (
                        <span />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* History Scrubbing Bar */}
            <div className="grid grid-cols-4 border-t border-slate-800/80 bg-slate-900/40">
              <button
                onClick={() => history.length > 0 && setViewIndex(0)}
                disabled={history.length === 0}
                className="py-2 flex justify-center text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                title="First move"
              >
                <ChevronFirst className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  if (history.length === 0) return;
                  if (viewIndex === null) {
                    setViewIndex(Math.max(0, history.length - 2));
                  } else {
                    setViewIndex(Math.max(0, viewIndex - 1));
                  }
                }}
                disabled={history.length === 0 || viewIndex === 0}
                className="py-2 flex justify-center text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                title="Previous move"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  if (viewIndex === null) return;
                  if (viewIndex + 1 >= history.length - 1) {
                    setViewIndex(null);
                  } else {
                    setViewIndex(viewIndex + 1);
                  }
                }}
                disabled={viewIndex === null}
                className="py-2 flex justify-center text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                title="Next move"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewIndex(null)}
                disabled={viewIndex === null}
                className="py-2 flex justify-center text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                title="Live position"
              >
                <ChevronLast className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* FEN / PGN Tools */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => copyToClipboard('fen')}
              className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-600 text-[11px] font-medium text-slate-300 cursor-pointer"
            >
              {copiedType === 'fen' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedType === 'fen' ? 'Copied' : 'Copy FEN'}
            </button>
            <button
              onClick={() => copyToClipboard('pgn')}
              className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-600 text-[11px] font-medium text-slate-300 cursor-pointer"
            >
              {copiedType === 'pgn' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedType === 'pgn' ? 'Copied' : 'Copy PGN'}
            </button>
            <button
              onClick={() => {
                setFenInput(fen);
                setFenError('');
                setFenModalOpen(true);
              }}
              className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-600 text-[11px] font-medium text-slate-300 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Load FEN
            </button>
          </div>
        </div>
      </div>

      {/* Load FEN Modal */}
      {fenModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setFenModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-amber-300 mb-2">
              Load Custom FEN Position
            </h3>
            <p className="text-xs text-slate-400 mb-3">
              Paste any standard Forsyth-Edwards Notation (FEN) string to analyze or play from that position.
            </p>
            <input
              type="text"
              value={fenInput}
              onChange={(e) => setFenInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono-code text-slate-100 focus:outline-none focus:border-amber-500"
              placeholder="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
            />
            {fenError && <p className="text-xs text-rose-400 mt-2">{fenError}</p>}
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setFenModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleLoadFen}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                Load Board
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
