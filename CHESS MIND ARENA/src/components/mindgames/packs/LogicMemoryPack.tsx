import React, { useCallback, useState } from 'react';
import { Eye, EyeOff, RefreshCw, ShieldAlert } from 'lucide-react';
import { TwoPlayerShell } from '../TwoPlayerShell';
import { use2PGame } from '../use2PGame';

/* ============================================================================
 * 1. BULLS & COWS (Secret 4-Digit Code Cracking Duel)
 * ========================================================================== */
interface BullsCowsGuess {
  guess: string;
  bulls: number;
  cows: number;
}
interface BullsCowsState {
  phase: 'setup1' | 'setup2' | 'play';
  secret1: string;
  secret2: string;
  guesses1: BullsCowsGuess[]; // P1 guessing P2's secret
  guesses2: BullsCowsGuess[]; // P2 guessing P1's secret
}

function isValidCode(code: string): boolean {
  return /^\d{4}$/.test(code) && new Set(code.split('')).size === 4;
}

function scoreGuess(secret: string, guess: string): { bulls: number; cows: number } {
  let bulls = 0;
  let cows = 0;
  for (let i = 0; i < 4; i++) {
    if (guess[i] === secret[i]) bulls++;
    else if (secret.includes(guess[i])) cows++;
  }
  return { bulls, cows };
}

export const BullsCowsGame: React.FC = () => {
  const init = useCallback(
    (): BullsCowsState => ({
      phase: 'setup1',
      secret1: '',
      secret2: '',
      guesses1: [],
      guesses2: [],
    }),
    []
  );
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('bulls-cows', init);
  const [input, setInput] = useState('');
  const [showInput, setShowInput] = useState(false);
  const [err, setErr] = useState('');

  const b = state.board;

  const submitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const val = input.trim();
    if (!isValidCode(val)) {
      setErr('Enter 4 unique digits (e.g. 4829, no repeats).');
      return;
    }
    setErr('');
    setInput('');

    if (b.phase === 'setup1') {
      applyTurn((prev) => ({
        nextBoard: { ...prev, secret1: val, phase: 'setup2' },
        nextTurn: 2,
        statusNote: 'Player 1 locked secret! Player 2 set your 4-digit secret.',
      }));
    } else if (b.phase === 'setup2') {
      applyTurn((prev) => ({
        nextBoard: { ...prev, secret2: val, phase: 'play' },
        nextTurn: 1,
        statusNote: 'Both secrets locked! Player 1 guess first.',
      }));
    } else {
      applyTurn((prev, turn) => {
        const targetSecret = turn === 1 ? prev.secret2 : prev.secret1;
        const { bulls, cows } = scoreGuess(targetSecret, val);
        const entry: BullsCowsGuess = { guess: val, bulls, cows };
        const nextG1 = turn === 1 ? [...prev.guesses1, entry] : prev.guesses1;
        const nextG2 = turn === 2 ? [...prev.guesses2, entry] : prev.guesses2;
        const won = bulls === 4;
        return {
          nextBoard: { ...prev, guesses1: nextG1, guesses2: nextG2 },
          nextTurn: turn === 1 ? 2 : 1,
          winner: won ? turn : null,
          winnerDetail: won ? `Cracked the secret code (${targetSecret})!` : '',
        };
      });
    }
  };

  return (
    <TwoPlayerShell
      title="Bulls & Cows (Secret Code)"
      rules="Each player locks a hidden 4-unique-digit code (masked on screen). Then alternate guessing! Bull = right digit in right spot; Cow = right digit in wrong spot. First to get 4 Bulls wins!"
      p1Label="Codebreaker 1"
      p2Label="Codebreaker 2"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={
        b.phase === 'setup1'
          ? 'Player 1: Lock your secret 4-unique-digit code'
          : b.phase === 'setup2'
          ? 'Player 2: Lock your secret 4-unique-digit code'
          : state.statusNote
      }
      canUndo={canUndo && b.phase === 'play'}
      onUndo={undo}
      onReset={() => {
        setInput('');
        setErr('');
        reset();
      }}
    >
      <div className="w-full max-w-2xl space-y-4">
        {state.winner === null && (
          <form
            onSubmit={submitForm}
            className="p-4 rounded-2xl bg-[#161920] border border-white/[0.11] flex flex-wrap items-center gap-2"
          >
            <input
              type={b.phase !== 'play' && !showInput ? 'password' : 'text'}
              value={input}
              onChange={(e) => setInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder={
                b.phase === 'play'
                  ? `P${state.turn}: Guess 4 unique digits...`
                  : `P${b.phase === 'setup1' ? 1 : 2}: Enter 4 unique secret digits...`
              }
              className="flex-1 min-w-[180px] bg-[#101216] border border-white/[0.11] rounded-xl px-3.5 py-2.5 font-mono-code text-sm text-white focus:outline-none focus:border-amber-500"
            />
            {b.phase !== 'play' && (
              <button
                type="button"
                onClick={() => setShowInput((v) => !v)}
                className="p-2.5 rounded-xl bg-[#1d212b] text-slate-300 cursor-pointer"
                title={showInput ? 'Hide digits' : 'Show digits'}
              >
                {showInput ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            )}
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              {b.phase === 'play' ? 'Submit Guess' : 'Lock Secret'}
            </button>
            {err && <p className="w-full text-xs text-rose-400">{err}</p>}
          </form>
        )}

        {b.phase === 'play' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { title: 'Player 1 Guesses', list: b.guesses1, color: 'text-amber-300' },
              { title: 'Player 2 Guesses', list: b.guesses2, color: 'text-sky-300' },
            ].map((col, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-[#161920]/90 border border-white/[0.08]">
                <h4 className={`text-xs font-bold uppercase tracking-wider mb-2 ${col.color}`}>
                  {col.title}
                </h4>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {col.list.length === 0 ? (
                    <p className="text-xs text-slate-500">No guesses yet.</p>
                  ) : (
                    col.list.map((g, gi) => (
                      <div
                        key={gi}
                        className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#101216] border border-white/[0.08] text-xs font-mono-code"
                      >
                        <span className="font-bold text-white">{g.guess}</span>
                        <span>
                          <span className="text-emerald-400 font-bold">{g.bulls}B</span>{' '}
                          <span className="text-amber-300 font-bold">{g.cows}C</span>
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 2. MEMORY PAIR DUEL (6x4 Shared Card Match)
 * ========================================================================== */
const MEMORY_SYMBOLS = ['♔', '♕', '♖', '♗', '♘', '♙', '★', '◆', '▲', '●', '✚', '✦'];

interface MemoryState {
  cards: string[]; // 24 shuffled symbols
  matched: boolean[];
  flipped: number[]; // 0, 1, or 2 currently revealed indices
  pts: { p1: number; p2: number };
}

function initMemory(): MemoryState {
  const deck = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return {
    cards: deck,
    matched: Array(24).fill(false),
    flipped: [],
    pts: { p1: 0, p2: 0 },
  };
}

export const MemoryDuelGame: React.FC = () => {
  const init = useCallback(initMemory, []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('memory-duel', init);
  const b = state.board;

  const flipCard = (idx: number) => {
    if (state.winner !== null) return;
    if (b.matched[idx] || b.flipped.includes(idx)) return;

    applyTurn((prev, turn) => {
      if (prev.matched[idx] || prev.flipped.includes(idx)) return null;

      // If 2 unmatched cards were face-up, close them first and flip the newly clicked card
      if (prev.flipped.length === 2) {
        return {
          nextBoard: { ...prev, flipped: [idx] },
          nextTurn: turn,
          soundType: 'select',
        };
      }

      if (prev.flipped.length === 0) {
        return {
          nextBoard: { ...prev, flipped: [idx] },
          nextTurn: turn,
          soundType: 'select',
        };
      }

      // Second card flipped!
      const firstIdx = prev.flipped[0];
      const isMatch = prev.cards[firstIdx] === prev.cards[idx];
      if (isMatch) {
        const nextMatched = [...prev.matched];
        nextMatched[firstIdx] = true;
        nextMatched[idx] = true;
        const nextPts = {
          p1: turn === 1 ? prev.pts.p1 + 1 : prev.pts.p1,
          p2: turn === 2 ? prev.pts.p2 + 1 : prev.pts.p2,
        };
        const allMatched = nextMatched.every(Boolean);
        return {
          nextBoard: { ...prev, matched: nextMatched, flipped: [], pts: nextPts },
          nextTurn: turn, // keep turn on match!
          winner: allMatched
            ? nextPts.p1 > nextPts.p2
              ? 1
              : nextPts.p2 > nextPts.p1
              ? 2
              : 'draw'
            : null,
          winnerDetail: allMatched ? `Pairs: ${nextPts.p1} — ${nextPts.p2}` : '',
          statusNote: `Pair matched (${prev.cards[idx]})! Extra turn!`,
          soundType: 'flip',
        };
      }

      return {
        nextBoard: { ...prev, flipped: [firstIdx, idx] },
        nextTurn: turn === 1 ? 2 : 1,
        statusNote: 'No match — next player flips!',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Memory Pair Duel (6×4)"
      rules="Flip 2 cards on your turn. Matching a pair awards +1 point and grants an extra turn! If they don't match, both stay briefly visible until the next player picks their first card."
      p1Label={`P1 (${b.pts.p1} pairs)`}
      p2Label={`P2 (${b.pts.p2} pairs)`}
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={state.statusNote}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-[500px] grid grid-cols-6 gap-2 p-3.5 rounded-3xl bg-[#161920] border border-white/[0.11]">
        {b.cards.map((sym, idx) => {
          const isMatched = b.matched[idx];
          const isRevealed = isMatched || b.flipped.includes(idx);
          return (
            <button
              key={idx}
              onClick={() => flipCard(idx)}
              disabled={state.winner !== null || isMatched || (b.flipped.length === 1 && b.flipped[0] === idx)}
              className={`aspect-square rounded-2xl border flex items-center justify-center text-2xl font-bold transition-all ${
                isMatched
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300 opacity-75 cursor-default'
                  : isRevealed
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200 cursor-default'
                  : 'bg-[#101216] border-white/[0.11] hover:border-violet-400 text-slate-600 cursor-pointer'
              }`}
            >
              {isRevealed ? sym : '?'}
            </button>
          );
        })}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 3. WORD CHAIN DUEL (Last-Letter Relay)
 * ========================================================================== */
interface WordChainState {
  words: { word: string; player: 1 | 2 }[];
}

export const WordChainGame: React.FC = () => {
  const init = useCallback((): WordChainState => ({ words: [] }), []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('word-chain', init);
  const [draft, setDraft] = useState('');
  const [err, setErr] = useState('');

  const { words } = state.board;
  const lastWord = words.length > 0 ? words[words.length - 1].word : null;
  const requiredLetter = lastWord ? lastWord[lastWord.length - 1].toUpperCase() : null;

  const submitWord = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim().toLowerCase();
    if (!/^[a-z]{3,24}$/.test(clean)) {
      setErr('Enter a valid word (3–24 letters, A–Z only).');
      return;
    }
    if (requiredLetter && clean[0].toUpperCase() !== requiredLetter) {
      setErr(`Word must start with "${requiredLetter}"!`);
      return;
    }
    if (words.some((w) => w.word === clean)) {
      setErr(`"${clean}" was already played!`);
      return;
    }
    setErr('');
    setDraft('');
    applyTurn((b, turn) => ({
      nextBoard: { words: [...b.words, { word: clean, player: turn }] },
      nextTurn: turn === 1 ? 2 : 1,
    }));
  };

  const forfeitRound = () => {
    applyTurn((b, turn) => ({
      nextBoard: b,
      nextTurn: turn === 1 ? 2 : 1,
      winner: turn === 1 ? 2 : 1,
      winnerDetail: `Player ${turn} could not find a matching word!`,
    }));
  };

  return (
    <TwoPlayerShell
      title="Word Chain Duel"
      rules="First player enters any 3+ letter English word. Each next word must start with the LAST letter of the previous word, with zero repeats. If stumped, click Forfeit Turn!"
      p1Label="Wordsmith 1"
      p2Label="Wordsmith 2"
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={
        requiredLetter
          ? `Next word must start with "${requiredLetter}"`
          : 'Play any 3+ letter opening word'
      }
      canUndo={canUndo}
      onUndo={undo}
      onReset={() => {
        setDraft('');
        setErr('');
        reset();
      }}
    >
      <div className="w-full max-w-xl p-5 rounded-3xl bg-[#161920] border border-white/[0.11] space-y-4">
        {state.winner === null && (
          <form onSubmit={submitWord} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                requiredLetter ? `Word starting with ${requiredLetter}...` : 'Opening word...'
              }
              className="flex-1 min-w-[180px] bg-[#101216] border border-white/[0.11] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              Play Word
            </button>
            <button
              type="button"
              onClick={forfeitRound}
              className="px-3.5 py-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 font-bold text-xs cursor-pointer"
            >
              Stumped (Forfeit)
            </button>
            {err && <p className="w-full text-xs text-rose-400">{err}</p>}
          </form>
        )}

        <div className="flex flex-wrap gap-2 min-h-[80px] max-h-60 overflow-y-auto p-3 rounded-2xl bg-[#101216] border border-white/[0.08]">
          {words.length === 0 ? (
            <span className="text-xs text-slate-500 m-auto">Chain is empty — enter the first word!</span>
          ) : (
            words.map((w, idx) => (
              <span
                key={idx}
                className={`px-3 py-1 rounded-xl text-xs font-semibold border ${
                  w.player === 1
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                    : 'bg-sky-500/15 border-sky-500/40 text-sky-200'
                }`}
              >
                {idx + 1}. {w.word.toUpperCase()}
              </span>
            ))
          )}
        </div>
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 4. BATTLESHIP SALVO (7x7 Hidden Fleets)
 * ========================================================================== */
const BS_SIZE = 7;
const SHIP_SIZES = [3, 2, 2, 1]; // 8 ship cells total per player

function generateRandomFleet(): boolean[][] {
  const grid = Array.from({ length: BS_SIZE }, () => Array(BS_SIZE).fill(false) as boolean[]);
  for (const len of SHIP_SIZES) {
    let placed = false;
    for (let attempt = 0; attempt < 200 && !placed; attempt++) {
      const horiz = Math.random() < 0.5;
      const r = Math.floor(Math.random() * (horiz ? BS_SIZE : BS_SIZE - len + 1));
      const c = Math.floor(Math.random() * (horiz ? BS_SIZE - len + 1 : BS_SIZE));
      let clear = true;
      for (let k = 0; k < len; k++) {
        const rr = horiz ? r : r + k;
        const cc = horiz ? c + k : c;
        if (grid[rr][cc]) {
          clear = false;
          break;
        }
      }
      if (clear) {
        for (let k = 0; k < len; k++) {
          const rr = horiz ? r : r + k;
          const cc = horiz ? c + k : c;
          grid[rr][cc] = true;
        }
        placed = true;
      }
    }
  }
  return grid;
}

interface BattleshipState {
  fleet1: boolean[][];
  fleet2: boolean[][];
  shots1: boolean[][]; // P1 shots fired at P2's fleet
  shots2: boolean[][]; // P2 shots fired at P1's fleet
}

function initBattleship(): BattleshipState {
  return {
    fleet1: generateRandomFleet(),
    fleet2: generateRandomFleet(),
    shots1: Array.from({ length: BS_SIZE }, () => Array(BS_SIZE).fill(false) as boolean[]),
    shots2: Array.from({ length: BS_SIZE }, () => Array(BS_SIZE).fill(false) as boolean[]),
  };
}

function countHits(fleet: boolean[][], shots: boolean[][]): number {
  let hits = 0;
  for (let r = 0; r < BS_SIZE; r++) {
    for (let c = 0; c < BS_SIZE; c++) {
      if (fleet[r][c] && shots[r][c]) hits++;
    }
  }
  return hits;
}

export const BattleshipGame: React.FC = () => {
  const init = useCallback(initBattleship, []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('battleship', init);
  const b = state.board;

  const totalShipCells = SHIP_SIZES.reduce((a, x) => a + x, 0);
  const p1Hits = countHits(b.fleet2, b.shots1);
  const p2Hits = countHits(b.fleet1, b.shots2);

  const fireAt = (targetOwner: 1 | 2, r: number, c: number) => {
    if (state.winner !== null) return;
    // P1 fires on P2's grid (targetOwner === 2); P2 fires on P1's grid (targetOwner === 1)
    if (state.turn === 1 && targetOwner !== 2) return;
    if (state.turn === 2 && targetOwner !== 1) return;

    applyTurn((prev, turn) => {
      const targetShots = turn === 1 ? prev.shots1 : prev.shots2;
      const targetFleet = turn === 1 ? prev.fleet2 : prev.fleet1;
      if (targetShots[r][c]) return null;

      const nextShots = targetShots.map((row) => [...row]);
      nextShots[r][c] = true;
      const isHit = targetFleet[r][c];
      const totalHits = countHits(targetFleet, nextShots);
      const sunkAll = totalHits >= totalShipCells;

      return {
        nextBoard: {
          ...prev,
          shots1: turn === 1 ? nextShots : prev.shots1,
          shots2: turn === 2 ? nextShots : prev.shots2,
        },
        nextTurn: isHit && !sunkAll ? turn : turn === 1 ? 2 : 1,
        winner: sunkAll ? turn : null,
        winnerDetail: sunkAll ? `Sunk all enemy fleet segments (${totalShipCells}/${totalShipCells})!` : '',
        statusNote: isHit ? 'DIRECT HIT! Fire again!' : 'Splash! Missed — next player fires.',
        soundType: isHit ? 'flip' : 'move',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Battleship Salvo (7×7)"
      rules="Each fleet has 4 hidden ships (sizes 3, 2, 2, 1 = 8 cells). Fire torpedoes onto your opponent's sea grid! Scoring a HIT lets you fire again immediately. First to sink all 8 segments wins!"
      p1Label={`Admiral 1 (${p1Hits}/${totalShipCells})`}
      p2Label={`Admiral 2 (${p2Hits}/${totalShipCells})`}
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={state.statusNote}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
      extraControls={
        state.history.length === 0 ? (
          <button
            onClick={reset}
            className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#101216] border border-white/[0.08] text-xs text-sky-300 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reshuffle Fleets
          </button>
        ) : undefined
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">
        {[
          { owner: 2 as const, label: "Player 1 Attacks P2's Sea", fleet: b.fleet2, shots: b.shots1, active: state.turn === 1 },
          { owner: 1 as const, label: "Player 2 Attacks P1's Sea", fleet: b.fleet1, shots: b.shots2, active: state.turn === 2 },
        ].map((sea) => (
          <div
            key={sea.owner}
            className={`p-4 rounded-3xl border transition-all ${
              sea.active && state.winner === null
                ? 'bg-[#161920] border-sky-400/70 shadow-lg'
                : 'bg-[#161920]/80 border-white/[0.08] opacity-75'
            }`}
          >
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 text-center">
              {sea.label}
            </div>
            <div className="grid grid-cols-7 gap-1.5 aspect-square">
              {sea.shots.map((row, r) =>
                row.map((shot, c) => {
                  const hit = shot && sea.fleet[r][c];
                  const miss = shot && !sea.fleet[r][c];
                  const canFire = state.winner === null && sea.active && !shot;
                  return (
                    <button
                      key={`${r}-${c}`}
                      onClick={() => fireAt(sea.owner, r, c)}
                      disabled={!canFire}
                      className={`rounded-lg border flex items-center justify-center text-xs font-bold transition-all ${
                        hit
                          ? 'bg-rose-500/80 border-rose-300 text-white'
                          : miss
                          ? 'bg-[#1d212b] border-white/[0.11] text-slate-500'
                          : canFire
                          ? 'bg-sky-950/60 border-sky-700/50 hover:bg-sky-500/25 hover:border-sky-300 cursor-pointer'
                          : 'bg-[#101216] border-slate-800/70'
                      }`}
                    >
                      {hit ? '💥' : miss ? '•' : ''}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        ))}
      </div>
    </TwoPlayerShell>
  );
};

/* ============================================================================
 * 5. MINESWEEPER DUEL (8x8 Shared Safe-Cell Race)
 * ========================================================================== */
const MS_SIZE = 8;
const MS_MINES = 11;

interface MinesweeperState {
  mines: boolean[][];
  revealed: boolean[][];
  pts: { p1: number; p2: number };
}

function initMinesweeper(): MinesweeperState {
  const mines = Array.from({ length: MS_SIZE }, () => Array(MS_SIZE).fill(false) as boolean[]);
  let placed = 0;
  while (placed < MS_MINES) {
    const r = Math.floor(Math.random() * MS_SIZE);
    const c = Math.floor(Math.random() * MS_SIZE);
    if (!mines[r][c]) {
      mines[r][c] = true;
      placed++;
    }
  }
  return {
    mines,
    revealed: Array.from({ length: MS_SIZE }, () => Array(MS_SIZE).fill(false) as boolean[]),
    pts: { p1: 0, p2: 0 },
  };
}

function countAdjMines(mines: boolean[][], r: number, c: number): number {
  let cnt = 0;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (mines[r + dr]?.[c + dc]) cnt++;
    }
  }
  return cnt;
}

export const MinesweeperDuelGame: React.FC = () => {
  const init = useCallback(initMinesweeper, []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('minesweeper-duel', init);
  const b = state.board;

  const safeRemaining = b.mines.reduce(
    (acc, row, r) => acc + row.filter((isMine, c) => !isMine && !b.revealed[r][c]).length,
    0
  );

  const probe = (r: number, c: number) => {
    if (state.winner !== null || b.revealed[r][c]) return;
    applyTurn((prev, turn) => {
      if (prev.revealed[r][c]) return null;
      const nextRev = prev.revealed.map((row) => [...row]);
      let delta = 0;

      if (prev.mines[r][c]) {
        nextRev[r][c] = true;
        delta = -2;
      } else {
        // BFS flood fill zero cells
        const queue: [number, number][] = [[r, c]];
        nextRev[r][c] = true;
        delta = 1;
        while (queue.length > 0) {
          const [cr, cc] = queue.shift()!;
          if (countAdjMines(prev.mines, cr, cc) === 0) {
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = cr + dr;
                const nc = cc + dc;
                if (
                  nr >= 0 && nr < MS_SIZE && nc >= 0 && nc < MS_SIZE &&
                  !nextRev[nr][nc] && !prev.mines[nr][nc]
                ) {
                  nextRev[nr][nc] = true;
                  delta++;
                  queue.push([nr, nc]);
                }
              }
            }
          }
        }
      }

      const nextPts = {
        p1: turn === 1 ? prev.pts.p1 + delta : prev.pts.p1,
        p2: turn === 2 ? prev.pts.p2 + delta : prev.pts.p2,
      };
      const remSafe = prev.mines.reduce(
        (acc, row, rr) => acc + row.filter((m, cc) => !m && !nextRev[rr][cc]).length,
        0
      );
      const done = remSafe === 0;
      const hitMine = prev.mines[r][c];

      return {
        nextBoard: { ...prev, revealed: nextRev, pts: nextPts },
        nextTurn: turn === 1 ? 2 : 1,
        winner: done ? (nextPts.p1 > nextPts.p2 ? 1 : nextPts.p2 > nextPts.p1 ? 2 : 'draw') : null,
        winnerDetail: done ? `Final Score: ${nextPts.p1} — ${nextPts.p2}` : '',
        statusNote: hitMine ? 'BOOM! Hit a mine (−2 pts)!' : `Swept +${delta} safe cell(s)`,
        soundType: hitMine ? 'flip' : 'move',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Minesweeper Duel (8×8)"
      rules="Shared 8×8 grid with 11 hidden mines. Sweeping safe cells scores +1 pt each (0-cells auto-expand!). Hitting a mine deducts −2 pts. Highest score when all 53 safe cells are revealed wins!"
      p1Label={`Sweeper 1 (${b.pts.p1} pts)`}
      p2Label={`Sweeper 2 (${b.pts.p2} pts)`}
      scores={state.scores}
      activeTurn={state.turn}
      winner={state.winner}
      winnerDetail={state.winnerDetail}
      statusNote={`${safeRemaining} safe cells left${state.statusNote ? ` • ${state.statusNote}` : ''}`}
      canUndo={canUndo}
      onUndo={undo}
      onReset={reset}
    >
      <div className="w-full max-w-[440px] aspect-square grid grid-cols-8 gap-1.5 p-3 rounded-3xl bg-[#161920] border border-white/[0.11]">
        {b.revealed.map((row, r) =>
          row.map((rev, c) => {
            const isMine = b.mines[r][c];
            const adj = rev && !isMine ? countAdjMines(b.mines, r, c) : 0;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => probe(r, c)}
                disabled={state.winner !== null || rev}
                className={`rounded-lg border flex items-center justify-center font-mono-code text-xs sm:text-sm font-bold transition-all ${
                  rev && isMine
                    ? 'bg-rose-600/80 border-rose-300 text-white'
                    : rev
                    ? 'bg-[#101216]/85 border-white/[0.08] text-emerald-300'
                    : 'bg-[#1d212b] border-white/[0.15] hover:border-amber-400 cursor-pointer'
                }`}
              >
                {rev ? (
                  isMine ? (
                    <ShieldAlert className="w-4 h-4" />
                  ) : adj > 0 ? (
                    adj
                  ) : (
                    ''
                  )
                ) : (
                  ''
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
 * 6. MAGIC 15 NUMBER DUEL (Claim digits 1..9; any 3 summing to 15 wins!)
 * ========================================================================== */
function findSum15Triple(owners: (1 | 2 | null)[], pl: 1 | 2): number[] | null {
  const held = owners
    .map((o, idx) => (o === pl ? idx + 1 : 0))
    .filter((n) => n > 0);
  for (let i = 0; i < held.length; i++) {
    for (let j = i + 1; j < held.length; j++) {
      for (let k = j + 1; k < held.length; k++) {
        if (held[i] + held[j] + held[k] === 15) return [held[i], held[j], held[k]];
      }
    }
  }
  return null;
}

export const Magic15Game: React.FC = () => {
  const init = useCallback(() => Array<1 | 2 | null>(9).fill(null), []);
  const { state, applyTurn, undo, reset, canUndo } = use2PGame('magic-15', init);
  const owners = state.board;

  const claimDigit = (num: number) => {
    const idx = num - 1;
    applyTurn((b, turn) => {
      if (b[idx] !== null) return null;
      const next = [...b];
      next[idx] = turn;
      const triple = findSum15Triple(next, turn);
      const full = next.every((x) => x !== null);
      return {
        nextBoard: next,
        nextTurn: turn === 1 ? 2 : 1,
        winner: triple ? turn : full ? 'draw' : null,
        winnerDetail: triple ? `Magic 15 achieved: ${triple.join(' + ')} = 15!` : full ? 'All digits claimed' : '',
      };
    });
  };

  return (
    <TwoPlayerShell
      title="Magic 15 Number Duel"
      rules="Players alternate claiming digits from 1 to 9. The first player who holds ANY 3 digits that add up to EXACTLY 15 wins!"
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
      <div className="w-full max-w-xl p-6 rounded-3xl bg-[#161920] border border-white/[0.11] space-y-5">
        <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
            const owner = owners[num - 1];
            return (
              <button
                key={num}
                onClick={() => claimDigit(num)}
                disabled={state.winner !== null || owner !== null}
                className={`h-14 rounded-2xl border font-mono-code text-xl font-extrabold transition-all ${
                  owner === 1
                    ? 'bg-amber-500 border-amber-300 text-slate-950'
                    : owner === 2
                    ? 'bg-sky-500 border-sky-300 text-slate-950'
                    : 'bg-[#101216] border-white/[0.11] text-white hover:border-amber-400 cursor-pointer'
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-4 text-center text-xs">
          <div className="p-3 rounded-xl bg-[#101216] border border-white/[0.08]">
            <div className="text-amber-300 font-bold mb-1">Player 1 Digits</div>
            <div className="font-mono-code text-sm text-white">
              {owners.map((o, i) => (o === 1 ? i + 1 : null)).filter(Boolean).join(', ') || '—'}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#101216] border border-white/[0.08]">
            <div className="text-sky-300 font-bold mb-1">Player 2 Digits</div>
            <div className="font-mono-code text-sm text-white">
              {owners.map((o, i) => (o === 2 ? i + 1 : null)).filter(Boolean).join(', ') || '—'}
            </div>
          </div>
        </div>
      </div>
    </TwoPlayerShell>
  );
};
