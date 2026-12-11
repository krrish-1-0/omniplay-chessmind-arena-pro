import { useCallback } from 'react';
import { sound } from '../../utils/sound';
import { useSyncedState } from '../../utils/syncedStorage';

export interface RoundHistoryEntry<T> {
  board: T;
  turn: 1 | 2;
  statusNote: string | null;
}

export interface Synced2PRound<T> {
  board: T;
  turn: 1 | 2;
  winner: 1 | 2 | 'draw' | null;
  winnerDetail: string;
  statusNote: string | null;
  history: RoundHistoryEntry<T>[];
  scores: { p1: number; p2: number; draws: number };
  scoredThisRound: boolean;
}

export interface MoveOutcome<T> {
  nextBoard: T;
  nextTurn: 1 | 2;
  winner?: 1 | 2 | 'draw' | null;
  winnerDetail?: string;
  statusNote?: string | null;
  soundType?: 'move' | 'flip' | 'select';
}

export function use2PGame<T>(
  gameId: string,
  createInitialBoard: () => T,
  validateBoard?: (b: unknown) => b is T
) {
  const storageKey = `cma:${gameId}:v1`;

  const initialFactory = useCallback(
    (): Synced2PRound<T> => ({
      board: createInitialBoard(),
      turn: 1,
      winner: null,
      winnerDetail: '',
      statusNote: null,
      history: [],
      scores: { p1: 0, p2: 0, draws: 0 },
      scoredThisRound: false,
    }),
    [createInitialBoard]
  );

  const validate = useCallback(
    (candidate: unknown): candidate is Synced2PRound<T> => {
      if (!candidate || typeof candidate !== 'object') return false;
      const obj = candidate as Record<string, unknown>;
      if (obj.turn !== 1 && obj.turn !== 2) return false;
      if (!Array.isArray(obj.history)) return false;
      if (!obj.scores || typeof obj.scores !== 'object') return false;
      if (typeof obj.scoredThisRound !== 'boolean') return false;
      if (validateBoard && !validateBoard(obj.board)) return false;
      return true;
    },
    [validateBoard]
  );

  const { state, setSyncedState } = useSyncedState<Synced2PRound<T>>(
    storageKey,
    initialFactory,
    validate
  );

  const applyTurn = useCallback(
    (compute: (board: T, turn: 1 | 2) => MoveOutcome<T> | null) => {
      const meta: {
        played: boolean;
        won: boolean;
        sound: 'move' | 'flip' | 'select';
      } = { played: false, won: false, sound: 'move' };

      setSyncedState((prev) => {
        if (prev.winner !== null) return prev;
        const outcome = compute(prev.board, prev.turn);
        if (!outcome) return prev;

        meta.played = true;
        meta.sound = outcome.soundType ?? 'move';
        const nextWinner = outcome.winner ?? null;
        meta.won = nextWinner !== null;

        let nextScores = prev.scores;
        let nextScored = prev.scoredThisRound;
        if (nextWinner !== null && !prev.scoredThisRound) {
          nextScored = true;
          nextScores = {
            p1: nextWinner === 1 ? prev.scores.p1 + 1 : prev.scores.p1,
            p2: nextWinner === 2 ? prev.scores.p2 + 1 : prev.scores.p2,
            draws: nextWinner === 'draw' ? prev.scores.draws + 1 : prev.scores.draws,
          };
        }

        return {
          board: outcome.nextBoard,
          turn: outcome.nextTurn,
          winner: nextWinner,
          winnerDetail: outcome.winnerDetail ?? '',
          statusNote: outcome.statusNote ?? null,
          history: [
            ...prev.history,
            { board: prev.board, turn: prev.turn, statusNote: prev.statusNote },
          ],
          scores: nextScores,
          scoredThisRound: nextScored,
        };
      });

      if (meta.played) {
        if (meta.won) {
          sound.playGameOver();
        } else if (meta.sound === 'flip') {
          sound.playFlip();
        } else if (meta.sound === 'select') {
          sound.playSelect();
        } else {
          sound.playMove();
        }
      }
    },
    [setSyncedState]
  );

  const undo = useCallback(() => {
    setSyncedState((prev) => {
      if (prev.history.length === 0 || prev.winner !== null) return prev;
      const last = prev.history[prev.history.length - 1];
      return {
        ...prev,
        board: last.board,
        turn: last.turn,
        statusNote: last.statusNote,
        history: prev.history.slice(0, -1),
      };
    });
  }, [setSyncedState]);

  const reset = useCallback(() => {
    setSyncedState((prev) => ({
      ...prev,
      board: createInitialBoard(),
      turn: 1,
      winner: null,
      winnerDetail: '',
      statusNote: null,
      history: [],
      scoredThisRound: false,
    }));
  }, [createInitialBoard, setSyncedState]);

  return {
    state,
    applyTurn,
    undo,
    reset,
    canUndo: state.history.length > 0 && state.winner === null,
  };
}
