export type GameCategory =
  | 'featured'
  | 'classic-board'
  | 'grid-alignment'
  | 'nim-math'
  | 'territory-duel'
  | 'logic-memory';

export type GameId =
  // Existing 6
  | 'chess'
  | 'quarto'
  | 'othello'
  | 'mancala'
  | 'gomoku'
  | 'hex'
  // Classic Board & Capture (8)
  | 'checkers'
  | 'nine-mens-morris'
  | 'fox-and-hounds'
  | 'konane'
  | 'breakthrough'
  | 'fanorona'
  | 'alquerque'
  | 'hnefatafl'
  // Grid Alignment & Territory (12)
  | 'connect-four'
  | 'connect-five'
  | 'ultimate-ttt'
  | 'misere-ttt'
  | 'notakto'
  | 'order-and-chaos'
  | 'slide-five'
  | 'pente'
  | 'gobblet'
  | 'dots-and-boxes'
  | 'bridg-it'
  | 'chomp'
  // Nim & Math Mind Games (10)
  | 'nim'
  | 'misere-nim'
  | 'wythoff'
  | 'grundy'
  | 'kayles'
  | 'sub-21'
  | 'race-100'
  | 'sum-31'
  | 'euclid'
  | 'cram'
  // Territory & Movement Duels (8)
  | 'isola'
  | 'amazons'
  | 'tron'
  | 'snort'
  | 'col'
  | 'domineering'
  | 'ataxx'
  | 'path-snake'
  // Logic, Code & Memory Duels (6)
  | 'bulls-cows'
  | 'memory-duel'
  | 'word-chain'
  | 'battleship'
  | 'minesweeper-duel'
  | 'magic-15';

export interface GameCatalogEntry {
  id: GameId;
  title: string;
  shortTitle: string;
  category: GameCategory;
  tagline: string;
  is2POnly: boolean;
  accent: 'amber' | 'emerald' | 'sky' | 'rose' | 'violet';
}

export const CATEGORY_LABELS: Record<GameCategory | 'all', string> = {
  all: 'All 50 Games',
  featured: 'Featured Originals',
  'classic-board': 'Classic Board & Capture',
  'grid-alignment': 'Grid & Alignment',
  'nim-math': 'Nim & Math Strategy',
  'territory-duel': 'Territory & Blocking',
  'logic-memory': 'Logic, Code & Memory',
};

export const GAME_CATALOG: GameCatalogEntry[] = [
  // Featured Originals (6)
  { id: 'chess', title: 'Real Chess (FIDE)', shortTitle: 'Real Chess', category: 'featured', tagline: 'Official FIDE chess with clocks, eval bar & 2P local mode', is2POnly: false, accent: 'amber' },
  { id: 'quarto', title: 'Quarto', shortTitle: 'Quarto', category: 'featured', tagline: 'Hand your opponent the piece they must play on a 4×4 grid', is2POnly: false, accent: 'amber' },
  { id: 'othello', title: 'Othello (Reversi)', shortTitle: 'Othello', category: 'featured', tagline: 'Flank and flip opponent discs across an 8×8 board', is2POnly: false, accent: 'emerald' },
  { id: 'mancala', title: 'Mancala (Kalah)', shortTitle: 'Mancala', category: 'featured', tagline: 'Sow seeds counter-clockwise for free turns & captures', is2POnly: true, accent: 'amber' },
  { id: 'gomoku', title: 'Gomoku (15×15)', shortTitle: 'Gomoku', category: 'featured', tagline: 'Align five consecutive stones before your rival does', is2POnly: true, accent: 'violet' },
  { id: 'hex', title: 'Hex (11×11)', shortTitle: 'Hex', category: 'featured', tagline: 'Connect opposite rhombus edges with Pie Rule Swap', is2POnly: true, accent: 'rose' },

  // Classic Board & Capture (8)
  { id: 'checkers', title: 'Checkers (Draughts)', shortTitle: 'Checkers', category: 'classic-board', tagline: 'Forced diagonal jumps, multi-captures & King crowning', is2POnly: true, accent: 'amber' },
  { id: 'nine-mens-morris', title: "Nine Men's Morris", shortTitle: 'Morris', category: 'classic-board', tagline: 'Form 3-in-a-row mills to capture enemy pieces', is2POnly: true, accent: 'amber' },
  { id: 'fox-and-hounds', title: 'Fox & Hounds', shortTitle: 'Fox & Hounds', category: 'classic-board', tagline: '4 Hounds herd forward to trap 1 agile escaping Fox', is2POnly: true, accent: 'rose' },
  { id: 'konane', title: 'Konane (Hawaiian)', shortTitle: 'Konane', category: 'classic-board', tagline: 'Orthogonal jump-capture duel on a 6×6 stone grid', is2POnly: true, accent: 'emerald' },
  { id: 'breakthrough', title: 'Breakthrough (8×8)', shortTitle: 'Breakthrough', category: 'classic-board', tagline: 'Race a pawn army across the 8×8 board to enemy base', is2POnly: true, accent: 'sky' },
  { id: 'fanorona', title: 'Fanorona (5×5)', shortTitle: 'Fanorona', category: 'classic-board', tagline: 'Approach & withdrawal line captures on star grid', is2POnly: true, accent: 'amber' },
  { id: 'alquerque', title: 'Alquerque (5×5)', shortTitle: 'Alquerque', category: 'classic-board', tagline: 'Medieval jump-capture ancestor of modern Checkers', is2POnly: true, accent: 'violet' },
  { id: 'hnefatafl', title: 'Viking Hnefatafl (7×7)', shortTitle: 'Hnefatafl', category: 'classic-board', tagline: 'Escort the Viking King to a corner vs surrounding raiders', is2POnly: true, accent: 'sky' },

  // Grid & Alignment (12)
  { id: 'connect-four', title: 'Connect Four (7×6)', shortTitle: 'Connect 4', category: 'grid-alignment', tagline: 'Drop discs into gravity columns to align four', is2POnly: true, accent: 'rose' },
  { id: 'connect-five', title: 'Connect Five (9×7)', shortTitle: 'Connect 5', category: 'grid-alignment', tagline: 'Deep 9×7 gravity arena requiring five in a row', is2POnly: true, accent: 'sky' },
  { id: 'ultimate-ttt', title: 'Ultimate Tic-Tac-Toe', shortTitle: 'Ultimate TTT', category: 'grid-alignment', tagline: 'Each move dictates the sub-board your rival must play in', is2POnly: true, accent: 'violet' },
  { id: 'misere-ttt', title: 'Misère Tic-Tac-Toe', shortTitle: 'Misère TTT', category: 'grid-alignment', tagline: 'Force your opponent to make 3-in-a-row to win', is2POnly: true, accent: 'rose' },
  { id: 'notakto', title: 'Notakto (3-Board X)', shortTitle: 'Notakto', category: 'grid-alignment', tagline: 'Shared X pieces across 3 boards — last to kill a board loses', is2POnly: true, accent: 'amber' },
  { id: 'order-and-chaos', title: 'Order & Chaos (6×6)', shortTitle: 'Order & Chaos', category: 'grid-alignment', tagline: 'Order builds 5-in-a-row of either color; Chaos blocks all', is2POnly: true, accent: 'emerald' },
  { id: 'slide-five', title: 'Slide Five (5×5)', shortTitle: 'Slide Five', category: 'grid-alignment', tagline: 'Shift outer edge rows & columns to align five stones', is2POnly: true, accent: 'sky' },
  { id: 'pente', title: 'Pente (13×13)', shortTitle: 'Pente', category: 'grid-alignment', tagline: 'Win by 5-in-a-row OR flanking 5 pairs of enemy stones', is2POnly: true, accent: 'emerald' },
  { id: 'gobblet', title: 'Gobblet Stack (3×3)', shortTitle: 'Gobblet', category: 'grid-alignment', tagline: 'Nested Small/Medium/Large pieces can cover smaller rivals', is2POnly: true, accent: 'amber' },
  { id: 'dots-and-boxes', title: 'Dots & Boxes (5×5)', shortTitle: 'Dots & Boxes', category: 'grid-alignment', tagline: 'Claim box edges to close squares & chain extra turns', is2POnly: true, accent: 'sky' },
  { id: 'bridg-it', title: 'Bridg-It (Gale 5×5)', shortTitle: 'Bridg-It', category: 'grid-alignment', tagline: 'Weave non-crossing horizontal vs vertical bridges', is2POnly: true, accent: 'rose' },
  { id: 'chomp', title: 'Chomp (6×4 Poison)', shortTitle: 'Chomp', category: 'grid-alignment', tagline: 'Bite chocolate blocks — whoever eats top-left poison loses', is2POnly: true, accent: 'violet' },

  // Nim & Math Strategy (10)
  { id: 'nim', title: 'Classic Nim (1-3-5-7)', shortTitle: 'Nim', category: 'nim-math', tagline: 'Remove any stones from one heap; take last stone to win', is2POnly: true, accent: 'amber' },
  { id: 'misere-nim', title: 'Misère Nim (1-3-5-7)', shortTitle: 'Misère Nim', category: 'nim-math', tagline: 'Force your opponent to take the very last stone', is2POnly: true, accent: 'rose' },
  { id: 'wythoff', title: "Wythoff's Game (7, 11)", shortTitle: 'Wythoff', category: 'nim-math', tagline: 'Take from one pile or equal amounts from both piles', is2POnly: true, accent: 'sky' },
  { id: 'grundy', title: "Grundy's Split (11)", shortTitle: 'Grundy', category: 'nim-math', tagline: 'Split any pile into two unequal sizes; last split wins', is2POnly: true, accent: 'violet' },
  { id: 'kayles', title: 'Kayles (13 Pins)', shortTitle: 'Kayles', category: 'nim-math', tagline: 'Knock down 1 pin or 2 adjacent pins; last pin wins', is2POnly: true, accent: 'emerald' },
  { id: 'sub-21', title: 'Race to 21 (Add 1–3)', shortTitle: 'Race to 21', category: 'nim-math', tagline: 'Add 1, 2, or 3 each turn — hit exactly 21 to win', is2POnly: true, accent: 'amber' },
  { id: 'race-100', title: 'Race to 100 (Add 1–10)', shortTitle: 'Race to 100', category: 'nim-math', tagline: 'Climb by 1–10 per turn to land on 100 first', is2POnly: true, accent: 'sky' },
  { id: 'sum-31', title: '31-Card Trick', shortTitle: 'Sum 31', category: 'nim-math', tagline: 'Pick cards 1–6 into a shared pile without exceeding 31', is2POnly: true, accent: 'rose' },
  { id: 'euclid', title: "Euclid's Game", shortTitle: 'Euclid', category: 'nim-math', tagline: 'Subtract multiples of the smaller number until reaching 0', is2POnly: true, accent: 'violet' },
  { id: 'cram', title: 'Cram (6×6 Dominoes)', shortTitle: 'Cram', category: 'nim-math', tagline: 'Place 1×2 dominoes anywhere; last legal placement wins', is2POnly: true, accent: 'emerald' },

  // Territory & Blocking Duels (8)
  { id: 'isola', title: 'Isola (7×7 Trap)', shortTitle: 'Isola', category: 'territory-duel', tagline: 'Move 1 step and shatter any square to maroon your rival', is2POnly: true, accent: 'sky' },
  { id: 'amazons', title: 'Amazons (6×6 Arrows)', shortTitle: 'Amazons', category: 'territory-duel', tagline: 'Move a Queen then shoot a blocking arrow across the board', is2POnly: true, accent: 'amber' },
  { id: 'tron', title: 'Lightcycle Grid (11×11)', shortTitle: 'Lightcycle', category: 'territory-duel', tagline: 'Leave solid energy walls behind; box your opponent in', is2POnly: true, accent: 'sky' },
  { id: 'snort', title: 'Snort (No Enemy Neighbors)', shortTitle: 'Snort', category: 'territory-duel', tagline: 'Claim squares that never touch an opponent square', is2POnly: true, accent: 'rose' },
  { id: 'col', title: 'Col (No Friendly Neighbors)', shortTitle: 'Col', category: 'territory-duel', tagline: 'Claim squares that never touch your own color', is2POnly: true, accent: 'violet' },
  { id: 'domineering', title: 'Domineering (V vs H)', shortTitle: 'Domineering', category: 'territory-duel', tagline: 'Vertical vs Horizontal domino placement battle on 6×6', is2POnly: true, accent: 'emerald' },
  { id: 'ataxx', title: 'Ataxx (7×7 Infection)', shortTitle: 'Ataxx', category: 'territory-duel', tagline: 'Clone or leap 2 squares to convert adjacent rival cells', is2POnly: true, accent: 'emerald' },
  { id: 'path-snake', title: 'Path Snake (7×7)', shortTitle: 'Path Snake', category: 'territory-duel', tagline: 'Extend a single shared head without trapping yourself', is2POnly: true, accent: 'amber' },

  // Logic, Code & Memory Duels (6)
  { id: 'bulls-cows', title: 'Bulls & Cows (Secret Code)', shortTitle: 'Bulls & Cows', category: 'logic-memory', tagline: 'Lock hidden 4-digit codes and deduce your rival’s first', is2POnly: true, accent: 'amber' },
  { id: 'memory-duel', title: 'Memory Pair Duel (6×4)', shortTitle: 'Memory Duel', category: 'logic-memory', tagline: 'Flip matching pairs to score points and keep your turn', is2POnly: true, accent: 'violet' },
  { id: 'word-chain', title: 'Word Chain Duel', shortTitle: 'Word Chain', category: 'logic-memory', tagline: 'Chain unique words starting with the previous last letter', is2POnly: true, accent: 'emerald' },
  { id: 'battleship', title: 'Battleship Salvo (7×7)', shortTitle: 'Battleship', category: 'logic-memory', tagline: 'Hide 4 naval ships and sink your rival’s fleet first', is2POnly: true, accent: 'sky' },
  { id: 'minesweeper-duel', title: 'Minesweeper Duel (8×8)', shortTitle: 'Minesweeper', category: 'logic-memory', tagline: 'Sweep safe cells for points while dodging 11 hidden mines', is2POnly: true, accent: 'rose' },
  { id: 'magic-15', title: 'Magic 15 Number Duel', shortTitle: 'Magic 15', category: 'logic-memory', tagline: 'Claim digits 1–9; first to hold 3 digits summing to 15 wins', is2POnly: true, accent: 'amber' },
];

export const GAME_MAP: Record<GameId, GameCatalogEntry> = Object.fromEntries(
  GAME_CATALOG.map((g) => [g.id, g])
) as Record<GameId, GameCatalogEntry>;

export function isValidGameId(id: unknown): id is GameId {
  return typeof id === 'string' && id in GAME_MAP;
}
