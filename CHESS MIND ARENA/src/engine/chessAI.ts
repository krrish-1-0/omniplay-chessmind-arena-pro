import { Chess, type Move, type PieceSymbol } from 'chess.js';

export type ChessDifficulty = 'casual' | 'club' | 'master' | 'grandmaster';

export const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (row 0 = rank 8, row 7 = rank 1)
const PAWN_PST = [
  0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5,  5, 10, 27, 27, 10,  5,  5,
  0,  0,  0, 24, 24,  0,  0,  0,
  5, -5,-10,  0,  0,-10, -5,  5,
  5, 10, 10,-22,-22, 10, 10,  5,
  0,  0,  0,  0,  0,  0,  0,  0,
];

const KNIGHT_PST = [
  -50,-40,-30,-30,-30,-30,-40,-50,
  -40,-20,  0,  0,  0,  0,-20,-40,
  -30,  0, 12, 16, 16, 12,  0,-30,
  -30,  5, 16, 20, 20, 16,  5,-30,
  -30,  0, 16, 20, 20, 16,  0,-30,
  -30,  5, 12, 16, 16, 12,  5,-30,
  -40,-20,  0,  5,  5,  0,-20,-40,
  -50,-40,-30,-30,-30,-30,-40,-50,
];

const BISHOP_PST = [
  -20,-10,-10,-10,-10,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  8, 12, 12,  8,  0,-10,
  -10,  6,  6, 12, 12,  6,  6,-10,
  -10,  0, 12, 12, 12, 12,  0,-10,
  -10, 10, 10, 10, 10, 10, 10,-10,
  -10,  6,  0,  0,  0,  0,  6,-10,
  -20,-10,-10,-10,-10,-10,-10,-20,
];

const ROOK_PST = [
   0,  0,  0,  0,  0,  0,  0,  0,
   8, 14, 14, 14, 14, 14, 14,  8,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
   0,  0,  0,  6,  6,  0,  0,  0,
];

const QUEEN_PST = [
  -20,-10,-10, -5, -5,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  5,  5,  5,  5,  0,-10,
   -5,  0,  5,  5,  5,  5,  0, -5,
    0,  0,  5,  5,  5,  5,  0, -5,
  -10,  5,  5,  5,  5,  5,  0,-10,
  -10,  0,  5,  0,  0,  0,  0,-10,
  -20,-10,-10, -5, -5,-10,-10,-20,
];

const KING_MID_PST = [
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -20,-30,-30,-40,-40,-30,-30,-20,
  -10,-20,-20,-20,-20,-20,-20,-10,
   20, 20,  0,  0,  0,  0, 20, 20,
   20, 30, 10,  0,  0, 10, 30, 20,
];

const KING_END_PST = [
  -50,-40,-30,-20,-20,-30,-40,-50,
  -30,-20,-10,  0,  0,-10,-20,-30,
  -30,-10, 20, 30, 30, 20,-10,-30,
  -30,-10, 30, 40, 40, 30,-10,-30,
  -30,-10, 30, 40, 40, 30,-10,-30,
  -30,-10, 20, 30, 30, 20,-10,-30,
  -30,-30,  0,  0,  0,  0,-30,-30,
  -50,-30,-30,-30,-30,-30,-30,-50,
];

const PST_MAP: Record<PieceSymbol, number[]> = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
  k: KING_MID_PST,
};

/**
 * Static board evaluation in centipawns from White's perspective (+ = White better).
 */
export function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw()) {
    return 0;
  }

  const board = chess.board();
  let whiteQueens = 0;
  let blackQueens = 0;
  let whiteMinorsMajors = 0;
  let blackMinorsMajors = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      if (piece.type === 'q') {
        if (piece.color === 'w') whiteQueens++;
        else blackQueens++;
      } else if (piece.type !== 'p' && piece.type !== 'k') {
        if (piece.color === 'w') whiteMinorsMajors++;
        else blackMinorsMajors++;
      }
    }
  }

  const isEndgame =
    (whiteQueens === 0 && blackQueens === 0) ||
    (whiteQueens <= 1 && whiteMinorsMajors <= 1 && blackQueens <= 1 && blackMinorsMajors <= 1);

  let score = 0;
  let whiteBishops = 0;
  let blackBishops = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;

      const base = PIECE_VALUES[piece.type];
      const pst = piece.type === 'k' && isEndgame ? KING_END_PST : PST_MAP[piece.type];
      const idx = piece.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
      const total = base + pst[idx];

      if (piece.color === 'w') {
        score += total;
        if (piece.type === 'b') whiteBishops++;
      } else {
        score -= total;
        if (piece.type === 'b') blackBishops++;
      }
    }
  }

  // Bishop pair bonus
  if (whiteBishops >= 2) score += 30;
  if (blackBishops >= 2) score -= 30;

  return score;
}

function scoreMoveForOrdering(move: Move): number {
  let score = 0;
  if (move.captured) {
    // MVV-LVA: prioritize capturing high-value pieces with low-value pieces
    score += 10 * PIECE_VALUES[move.captured] - PIECE_VALUES[move.piece] + 1000;
  }
  if (move.promotion) {
    score += PIECE_VALUES[move.promotion] + 800;
  }
  if (move.san.includes('+')) {
    score += 120;
  }
  if (move.flags.includes('k') || move.flags.includes('q')) {
    score += 80;
  }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return moves.sort((a, b) => scoreMoveForOrdering(b) - scoreMoveForOrdering(a));
}

function quiescence(
  chess: Chess,
  alpha: number,
  beta: number,
  maximizing: boolean,
  qDepth: number,
  deadline: number
): number {
  if (Date.now() > deadline) {
    return evaluateBoard(chess);
  }

  const standPat = evaluateBoard(chess);
  if (qDepth <= 0 || chess.isGameOver()) {
    return standPat;
  }

  if (maximizing) {
    if (standPat >= beta) return beta;
    if (alpha < standPat) alpha = standPat;

    const captures = orderMoves(
      chess.moves({ verbose: true }).filter((m) => m.captured || m.promotion)
    );

    for (const move of captures) {
      chess.move(move);
      const score = quiescence(chess, alpha, beta, false, qDepth - 1, deadline);
      chess.undo();
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  } else {
    if (standPat <= alpha) return alpha;
    if (beta > standPat) beta = standPat;

    const captures = orderMoves(
      chess.moves({ verbose: true }).filter((m) => m.captured || m.promotion)
    );

    for (const move of captures) {
      chess.move(move);
      const score = quiescence(chess, alpha, beta, true, qDepth - 1, deadline);
      chess.undo();
      if (score <= alpha) return alpha;
      if (score < beta) beta = score;
    }
    return beta;
  }
}

function alphaBeta(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  useQuiescence: boolean,
  deadline: number
): number {
  if (chess.isCheckmate()) {
    // Prefer faster mates
    return maximizing ? -90000 - depth * 100 : 90000 + depth * 100;
  }
  if (chess.isDraw()) {
    return 0;
  }
  if (depth <= 0 || Date.now() > deadline) {
    return useQuiescence
      ? quiescence(chess, alpha, beta, maximizing, 3, deadline)
      : evaluateBoard(chess);
  }

  const moves = orderMoves(chess.moves({ verbose: true }));

  if (maximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = alphaBeta(chess, depth - 1, alpha, beta, false, useQuiescence, deadline);
      chess.undo();
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
      if (Date.now() > deadline) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = alphaBeta(chess, depth - 1, alpha, beta, true, useQuiescence, deadline);
      chess.undo();
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
      if (Date.now() > deadline) break;
    }
    return minEval;
  }
}

export interface SearchResult {
  move: Move;
  scoreCp: number;
}

export function findBestMove(fen: string, difficulty: ChessDifficulty): SearchResult | null {
  const chess = new Chess(fen);
  const moves = orderMoves(chess.moves({ verbose: true }));
  if (moves.length === 0) return null;

  const maximizing = chess.turn() === 'w';

  const config: Record<
    ChessDifficulty,
    { depth: number; quiescence: boolean; randomness: number; timeMs: number }
  > = {
    casual: { depth: 1, quiescence: false, randomness: 75, timeMs: 300 },
    club: { depth: 2, quiescence: true, randomness: 16, timeMs: 600 },
    master: { depth: 3, quiescence: true, randomness: 4, timeMs: 1100 },
    grandmaster: { depth: 4, quiescence: true, randomness: 0, timeMs: 1800 },
  };

  const { depth, quiescence: useQ, randomness, timeMs } = config[difficulty];
  const deadline = Date.now() + timeMs;

  let bestMove = moves[0];
  let bestScore = maximizing ? -Infinity : Infinity;
  const scoredMoves: { move: Move; score: number }[] = [];

  for (const move of moves) {
    chess.move(move);
    const score = alphaBeta(
      chess,
      depth - 1,
      -Infinity,
      Infinity,
      !maximizing,
      useQ,
      deadline
    );
    chess.undo();

    const noisyScore =
      randomness > 0 ? score + (Math.random() - 0.5) * randomness : score;
    scoredMoves.push({ move, score });

    if (maximizing) {
      if (noisyScore > bestScore) {
        bestScore = noisyScore;
        bestMove = move;
      }
    } else {
      if (noisyScore < bestScore) {
        bestScore = noisyScore;
        bestMove = move;
      }
    }

    if (Date.now() > deadline) break;
  }

  const exact = scoredMoves.find((m) => m.move.san === bestMove.san)?.score ?? bestScore;
  return { move: bestMove, scoreCp: exact };
}
