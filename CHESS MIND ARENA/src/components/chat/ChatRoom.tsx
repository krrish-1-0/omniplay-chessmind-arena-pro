import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, Trash2, User, X } from 'lucide-react';
import { GAME_MAP, type GameId } from '../../types/games';
import { TAB_ID, useSyncedState } from '../../utils/syncedStorage';

export type ChatGameTag = GameId;

export interface ChatMessage {
  id: string;
  senderName: string;
  senderTabId: string;
  text: string;
  game: ChatGameTag;
  createdAt: number;
}

interface ChatRoomSyncedState {
  messages: ChatMessage[];
}

const MAX_CHAT_MESSAGES = 200;
const NICKNAME_SESSION_KEY = 'cma:chat-nickname:v1';

const QUICK_CHIPS = ['Good luck!', 'Nice move!', 'Watch out!', 'GG!', 'Rematch?'];

const DEFAULT_CHAT_STATE = (): ChatRoomSyncedState => ({
  messages: [],
});

function isValidChatState(candidate: unknown): candidate is ChatRoomSyncedState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  if (!Array.isArray(obj.messages)) return false;
  return obj.messages.every(
    (m) =>
      m &&
      typeof m === 'object' &&
      typeof (m as ChatMessage).id === 'string' &&
      typeof (m as ChatMessage).senderName === 'string' &&
      typeof (m as ChatMessage).senderTabId === 'string' &&
      typeof (m as ChatMessage).text === 'string' &&
      typeof (m as ChatMessage).createdAt === 'number'
  );
}

function formatMessageTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

const ACCENT_BADGE: Record<string, string> = {
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  sky: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  rose: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  violet: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
};

function getGameBadge(game: string): { label: string; cls: string } {
  const entry = GAME_MAP[game as GameId];
  if (!entry) {
    return { label: 'Arena', cls: ACCENT_BADGE.amber };
  }
  return {
    label: entry.shortTitle,
    cls: ACCENT_BADGE[entry.accent] ?? ACCENT_BADGE.amber,
  };
}

interface ChatRoomProps {
  activeGame: ChatGameTag;
  isOpen: boolean;
  onClose: () => void;
  onUnreadCountChange?: (count: number) => void;
}

export const ChatRoom: React.FC<ChatRoomProps> = ({
  activeGame,
  isOpen,
  onClose,
  onUnreadCountChange,
}) => {
  const { state: chatState, setSyncedState: setChatState } = useSyncedState<ChatRoomSyncedState>(
    'cma:chat:v1',
    DEFAULT_CHAT_STATE,
    isValidChatState
  );

  const [nickname, setNickname] = useState<string>(() => {
    if (typeof window === 'undefined') return 'Player 1';
    try {
      return window.sessionStorage.getItem(NICKNAME_SESSION_KEY) || 'Player 1';
    } catch {
      return 'Player 1';
    }
  });
  const [draft, setDraft] = useState('');
  const [lastSeenCount, setLastSeenCount] = useState<number>(() => chatState.messages.length);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const { messages } = chatState;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(NICKNAME_SESSION_KEY, nickname);
    } catch {
      // Ignore sessionStorage errors
    }
  }, [nickname]);

  // Track unread messages while drawer is closed
  useEffect(() => {
    if (isOpen) {
      setLastSeenCount(messages.length);
      onUnreadCountChange?.(0);
    } else {
      if (messages.length < lastSeenCount) {
        setLastSeenCount(messages.length);
        onUnreadCountChange?.(0);
      } else {
        onUnreadCountChange?.(Math.max(0, messages.length - lastSeenCount));
      }
    }
  }, [isOpen, messages.length, lastSeenCount, onUnreadCountChange]);

  // Auto-scroll to latest message when opened or when new message arrives
  useEffect(() => {
    if (!isOpen) return;
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [isOpen, messages.length]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  const sendMessage = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;

    const cleanName = nickname.trim() || 'Player';
    const newMessage: ChatMessage = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      senderName: cleanName,
      senderTabId: TAB_ID,
      text: text.slice(0, 400),
      game: activeGame,
      createdAt: Date.now(),
    };

    setChatState((prev) => ({
      messages: [...prev.messages, newMessage].slice(-MAX_CHAT_MESSAGES),
    }));
    setDraft('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(draft);
  };

  const handleClearChat = () => {
    setChatState({ messages: [] });
    setLastSeenCount(0);
    onUnreadCountChange?.(0);
  };

  if (!isOpen) return null;

  return (
    <aside
      aria-label="Player Chat Room"
      className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] sm:w-[380px] h-[520px] max-h-[calc(100vh-5.5rem)] flex flex-col rounded-2xl bg-slate-900/95 border border-slate-700/80 shadow-[0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/75">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-white truncate">
              Player Chat Room
            </h2>
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Saved &amp; Live Sync (2s)</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleClearChat}
            disabled={messages.length === 0}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-slate-800 disabled:opacity-30 transition-colors cursor-pointer"
            title="Clear chat history across all tabs"
            aria-label="Clear chat history"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close chat"
            aria-label="Close chat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Player Identity Bar */}
      <div className="px-3.5 py-2.5 border-b border-slate-800/80 bg-slate-950/40 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <User className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value.slice(0, 24))}
            placeholder="Your name..."
            aria-label="Player chat nickname"
            className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-100 focus:outline-none focus:border-amber-500"
          />
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {(['Player 1', 'Player 2'] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setNickname(preset)}
              className={`px-2 py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                nickname === preset
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {preset === 'Player 1' ? 'P1' : 'P2'}
            </button>
          ))}
        </div>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 text-slate-500">
            <MessageSquare className="w-8 h-8 mb-2 opacity-40 text-amber-400" />
            <p className="text-xs font-medium text-slate-400">No messages yet</p>
            <p className="text-[11px] mt-1">
              Chat here with another player tab — messages save in your browser and update across all open tabs.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf = msg.senderTabId === TAB_ID;
            const badge = getGameBadge(msg.game);

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-0.5 px-1">
                  <span className="text-[11px] font-semibold text-slate-300">
                    {msg.senderName}
                  </span>
                  <span
                    className={`px-1.5 py-0 rounded text-[9px] font-semibold border ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono-code">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed break-words border ${
                    isSelf
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-50 rounded-tr-sm'
                      : 'bg-slate-800/90 border-slate-700/80 text-slate-100 rounded-tl-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* Quick Banter Chips */}
      <div className="px-3 py-1.5 border-t border-slate-800/70 bg-slate-950/40 flex items-center gap-1.5 overflow-x-auto">
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => sendMessage(chip)}
            className="shrink-0 px-2.5 py-1 rounded-full bg-slate-800/90 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-500/40 text-[10px] font-medium text-slate-300 hover:text-amber-200 transition-colors cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-slate-800 bg-slate-950/75 flex items-center gap-2"
      >
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Message opponent..."
          maxLength={400}
          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="p-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 transition-colors cursor-pointer shrink-0"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
};
