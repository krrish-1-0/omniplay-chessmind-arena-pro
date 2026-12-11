import React, { useEffect, useState } from 'react';
import {
  Brain,
  CircleDot,
  Crown,
  Gamepad2,
  Gem,
  Grid2X2,
  Hexagon,
  MessageSquare,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChessArena } from './components/chess/ChessArena';
import { QuartoGame } from './components/mindgames/QuartoGame';
import { OthelloGame } from './components/mindgames/OthelloGame';
import { MancalaGame } from './components/mindgames/MancalaGame';
import { GomokuGame } from './components/mindgames/GomokuGame';
import { HexGame } from './components/mindgames/HexGame';
import {
  AlquerqueGame,
  BreakthroughGame,
  CheckersGame,
  FanoronaGame,
  FoxAndHoundsGame,
  HnefataflGame,
  KonaneGame,
  NineMensMorrisGame,
} from './components/mindgames/packs/ClassicBoardPack';
import {
  BridgItGame,
  ChompGame,
  ConnectFiveGame,
  ConnectFourGame,
  DotsAndBoxesGame,
  GobbletGame,
  MisereTTTGame,
  NotaktoGame,
  OrderAndChaosGame,
  PenteGame,
  SlideFiveGame,
  UltimateTTTGame,
} from './components/mindgames/packs/GridAlignmentPack';
import {
  ClassicNimGame,
  CramGame,
  EuclidGame,
  GrundyGame,
  KaylesGame,
  MisereNimGame,
  Race100Game,
  Sub21Game,
  Sum31Game,
  WythoffGame,
} from './components/mindgames/packs/NimMathPack';
import {
  AmazonsGame,
  AtaxxGame,
  ColGame,
  DomineeringGame,
  IsolaGame,
  PathSnakeGame,
  SnortGame,
  TronGame,
} from './components/mindgames/packs/TerritoryDuelsPack';
import {
  BattleshipGame,
  BullsCowsGame,
  Magic15Game,
  MemoryDuelGame,
  MinesweeperDuelGame,
  WordChainGame,
} from './components/mindgames/packs/LogicMemoryPack';
import { GameLibraryModal } from './components/lobby/GameLibraryModal';
import { ChatRoom } from './components/chat/ChatRoom';
import { GAME_CATALOG, GAME_MAP, isValidGameId, type GameId } from './types/games';
import { sound } from './utils/sound';
import { useSyncedState } from './utils/syncedStorage';

interface AppPreferencesState {
  activeGame: GameId;
  soundEnabled: boolean;
}

const DEFAULT_PREFS = (): AppPreferencesState => ({
  activeGame: 'chess',
  soundEnabled: true,
});

function isValidPrefs(candidate: unknown): candidate is AppPreferencesState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  return isValidGameId(obj.activeGame) && typeof obj.soundEnabled === 'boolean';
}

const QUICK_TABS: {
  id: GameId;
  label: string;
  activeClass: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'chess', label: 'Chess', activeClass: 'bg-amber-500 text-slate-950 shadow', icon: Crown },
  { id: 'quarto', label: 'Quarto', activeClass: 'bg-amber-500 text-slate-950 shadow', icon: Brain },
  { id: 'othello', label: 'Othello', activeClass: 'bg-emerald-500 text-slate-950 shadow', icon: Grid2X2 },
  { id: 'mancala', label: 'Mancala', activeClass: 'bg-amber-500 text-slate-950 shadow', icon: Gem },
  { id: 'gomoku', label: 'Gomoku', activeClass: 'bg-violet-500 text-white shadow', icon: CircleDot },
  { id: 'hex', label: 'Hex', activeClass: 'bg-rose-500 text-white shadow', icon: Hexagon },
];

const GAME_COMPONENTS: Record<GameId, React.ComponentType> = {
  chess: ChessArena,
  quarto: QuartoGame,
  othello: OthelloGame,
  mancala: MancalaGame,
  gomoku: GomokuGame,
  hex: HexGame,
  checkers: CheckersGame,
  'nine-mens-morris': NineMensMorrisGame,
  'fox-and-hounds': FoxAndHoundsGame,
  konane: KonaneGame,
  breakthrough: BreakthroughGame,
  fanorona: FanoronaGame,
  alquerque: AlquerqueGame,
  hnefatafl: HnefataflGame,
  'connect-four': ConnectFourGame,
  'connect-five': ConnectFiveGame,
  'ultimate-ttt': UltimateTTTGame,
  'misere-ttt': MisereTTTGame,
  notakto: NotaktoGame,
  'order-and-chaos': OrderAndChaosGame,
  'slide-five': SlideFiveGame,
  pente: PenteGame,
  gobblet: GobbletGame,
  'dots-and-boxes': DotsAndBoxesGame,
  'bridg-it': BridgItGame,
  chomp: ChompGame,
  nim: ClassicNimGame,
  'misere-nim': MisereNimGame,
  wythoff: WythoffGame,
  grundy: GrundyGame,
  kayles: KaylesGame,
  'sub-21': Sub21Game,
  'race-100': Race100Game,
  'sum-31': Sum31Game,
  euclid: EuclidGame,
  cram: CramGame,
  isola: IsolaGame,
  amazons: AmazonsGame,
  tron: TronGame,
  snort: SnortGame,
  col: ColGame,
  domineering: DomineeringGame,
  ataxx: AtaxxGame,
  'path-snake': PathSnakeGame,
  'bulls-cows': BullsCowsGame,
  'memory-duel': MemoryDuelGame,
  'word-chain': WordChainGame,
  battleship: BattleshipGame,
  'minesweeper-duel': MinesweeperDuelGame,
  'magic-15': Magic15Game,
};

export const App: React.FC = () => {
  const { state: prefs, setSyncedState: setPrefs } = useSyncedState<AppPreferencesState>(
    'cma:app-prefs:v1',
    DEFAULT_PREFS,
    isValidPrefs
  );

  const [chatOpen, setChatOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const { activeGame, soundEnabled } = prefs;

  useEffect(() => {
    sound.enabled = soundEnabled;
  }, [soundEnabled]);

  const setActiveGame = (game: GameId) => {
    setPrefs((prev) => ({ ...prev, activeGame: game }));
  };

  const toggleSound = () => {
    setPrefs((prev) => {
      const next = !prev.soundEnabled;
      sound.enabled = next;
      return { ...prev, soundEnabled: next };
    });
  };

  const ActiveComponent = GAME_COMPONENTS[activeGame] ?? ChessArena;
  const activeMeta = GAME_MAP[activeGame] ?? GAME_MAP.chess;
  const isPinnedTab = QUICK_TABS.some((t) => t.id === activeGame);

  return (
    <div className="min-h-screen bg-[#080b12] text-slate-100 relative overflow-x-hidden flex flex-col">
      {/* Subtle Ambient Radial Glow */}
      <div
        className="pointer-events-none fixed inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(circle at 18% 12%, rgba(245, 158, 11, 0.12), transparent 42%), radial-gradient(circle at 82% 85%, rgba(16, 185, 129, 0.10), transparent 45%)',
        }}
      />

      {/* Top Navigation Header */}
      <header className="relative z-20 border-b border-slate-800/80 bg-[#080b12]/85 backdrop-blur-xl sticky top-0">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-16 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 sm:gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.35)] shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-extrabold tracking-wide text-white truncate">
                GRANDMASTER <span className="text-amber-400">MIND ARENA</span>
              </h1>
              <p className="text-[10px] sm:text-[11px] text-slate-400 hidden xl:block">
                {GAME_CATALOG.length} Synced 2-Player Mind &amp; Strategy Games
              </p>
            </div>
          </div>

          {/* Quick Tabs + All 50 Games Launcher */}
          <nav className="order-3 lg:order-2 w-full lg:w-auto flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 overflow-x-auto">
            {QUICK_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeGame === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveGame(tab.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                    isActive
                      ? tab.activeClass
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}

            {!isPinnedTab && (
              <span className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950 shrink-0 whitespace-nowrap">
                {activeMeta.shortTitle}
              </span>
            )}

            <button
              onClick={() => setLibraryOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-amber-500/20 to-emerald-500/20 border border-amber-400/40 text-amber-200 hover:border-amber-300 transition-all cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-amber-400" />
              <span>All {GAME_CATALOG.length} Games</span>
            </button>
          </nav>

          {/* Sync Status, Chat Room & Audio Toggle */}
          <div className="order-2 lg:order-3 flex items-center gap-2 shrink-0">
            <div
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-medium text-emerald-300"
              title="Game progress & chat are saved in your browser and auto-refresh across all open tabs every 2 seconds"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Saved • Sync 2s</span>
            </div>

            <button
              onClick={() => setChatOpen((o) => !o)}
              className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                chatOpen
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow'
                  : 'bg-slate-900 border-slate-800 text-slate-200 hover:text-amber-300 hover:border-slate-700'
              }`}
              title="Toggle Player Chat Room"
              aria-label="Toggle Player Chat Room"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Chat</span>
              {!chatOpen && unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-bold flex items-center justify-center shadow">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={toggleSound}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-300 hover:border-slate-700 transition-colors cursor-pointer"
              title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>
          </div>
        </div>
      </header>

      {/* Active Arena Content */}
      <main className="relative z-10 flex-1">
        <ActiveComponent />
      </main>

      {/* 50-Game Library Modal */}
      <GameLibraryModal
        isOpen={libraryOpen}
        activeGame={activeGame}
        onSelectGame={setActiveGame}
        onClose={() => setLibraryOpen(false)}
      />

      {/* Live Synced Player Chat Room */}
      <ChatRoom
        activeGame={activeGame}
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        onUnreadCountChange={setUnreadCount}
      />
    </div>
  );
};

export default App;
