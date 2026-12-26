import React, { useMemo, useState } from 'react';
import { Gamepad2, Search, Sparkles, Users, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  GAME_CATALOG,
  type GameCategory,
  type GameId,
} from '../../types/games';

interface GameLibraryModalProps {
  isOpen: boolean;
  activeGame: GameId;
  onSelectGame: (id: GameId) => void;
  onClose: () => void;
}


const CATEGORIES: (GameCategory | 'all')[] = [
  'all',
  'featured',
  'classic-board',
  'grid-alignment',
  'nim-math',
  'territory-duel',
  'logic-memory',
];

export const GameLibraryModal: React.FC<GameLibraryModalProps> = ({
  isOpen,
  activeGame,
  onSelectGame,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<GameCategory | 'all'>('all');
  const [only2PMode, setOnly2PMode] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GAME_CATALOG.filter((g) => {
      if (selectedCat !== 'all' && g.category !== selectedCat) return false;
      if (only2PMode && !g.is2POnly) return false;
      if (
        q &&
        !g.title.toLowerCase().includes(q) &&
        !g.tagline.toLowerCase().includes(q) &&
        !CATEGORY_LABELS[g.category].toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [query, selectedCat, only2PMode]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-xl bg-[#161920] border border-white/[0.1] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-white/[0.08] flex items-center justify-between gap-3 bg-[#101216]/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#d99b43] text-[#101216] flex items-center justify-center">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#eef0f4]">
                50 Two-Player Mind &amp; Strategy Games
              </h2>
              <p className="text-xs text-[#8b93a4]">
                Every game saves in your browser &amp; auto-syncs across open tabs every 2s
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close game library"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Filters */}
        <div className="p-4 border-b border-slate-800/80 space-y-3 bg-slate-900/40">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any of the 50 mind games..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              onClick={() => setOnly2PMode((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                only2PMode
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              2P-Only ({GAME_CATALOG.filter((g) => g.is2POnly).length})
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCat(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  selectedCat === cat
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        {/* Grid of Games */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((game, idx) => {
            const isActive = activeGame === game.id;
            return (
              <button
                key={game.id}
                onClick={() => {
                  onSelectGame(game.id);
                  onClose();
                }}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  isActive
                    ? 'bg-[#d99b43]/12 border-[#d99b43] ring-1 ring-[#d99b43]/40'
                    : 'bg-[#101216] border-white/[0.08] hover:border-white/[0.16] hover:bg-[#1d212b]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-mono-code text-slate-500">
                      #{idx + 1} • {CATEGORY_LABELS[game.category]}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        game.is2POnly
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                      }`}
                    >
                      {game.is2POnly ? '2P Only' : '2P + AI'}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                    <span>{game.title}</span>
                    {isActive && <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-snug">{game.tagline}</p>
                </div>

                <div className="text-[11px] font-semibold text-amber-300">
                  {isActive ? 'Currently Playing' : 'Play Now →'}
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full py-12 text-center text-sm text-slate-500">
              No games match &ldquo;{query}&rdquo;. Try another keyword!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
