// Web Worker wrapper for ChessMind Arena AI (prevents main-thread UI freeze)
import { findBestMove, type ChessDifficulty } from './chessAI';

export interface ChessAIRequest {
  id: number;
  fen: string;
  difficulty: ChessDifficulty;
}

export interface ChessAIResponse {
  id: number;
  move: ReturnType<typeof findBestMove>;
  elapsedMs: number;
}

self.onmessage = (event: MessageEvent<ChessAIRequest>) => {
  const { id, fen, difficulty } = event.data;
  const start = performance.now();
  const move = findBestMove(fen, difficulty);
  const response: ChessAIResponse = {
    id,
    move,
    elapsedMs: Math.round(performance.now() - start),
  };
  self.postMessage(response);
};
