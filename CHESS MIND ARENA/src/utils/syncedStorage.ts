import { useCallback, useEffect, useRef, useState } from 'react';

// Unique identifier per browser tab so tabs can coordinate AI turns and ignore self-echoes.
export const TAB_ID: string =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

export interface SyncEnvelope<T> {
  data: T;
  version: number;
  updatedAt: number;
  actorTabId: string;
}

const CHANNEL_NAME = 'chess-mind-arena-sync-v1';

interface ChannelMessage<T = unknown> {
  key: string;
  envelope: SyncEnvelope<T>;
}

let sharedChannel: BroadcastChannel | null = null;

function getBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!sharedChannel) {
    try {
      sharedChannel = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return sharedChannel;
}

function isEnvelope<T>(raw: unknown): raw is SyncEnvelope<T> {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    'data' in obj &&
    typeof obj.version === 'number' &&
    typeof obj.updatedAt === 'number' &&
    typeof obj.actorTabId === 'string'
  );
}

export function readStoredEnvelope<T>(
  key: string,
  fallback: () => T,
  validate?: (candidate: unknown) => candidate is T
): SyncEnvelope<T> {
  const defaultEnvelope = (): SyncEnvelope<T> => ({
    data: fallback(),
    version: 0,
    updatedAt: 0,
    actorTabId: TAB_ID,
  });

  if (typeof window === 'undefined') return defaultEnvelope();

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return defaultEnvelope();
    const parsed: unknown = JSON.parse(raw);

    if (isEnvelope<unknown>(parsed)) {
      if (!validate || validate(parsed.data)) {
        return {
          data: parsed.data as T,
          version: parsed.version,
          updatedAt: parsed.updatedAt,
          actorTabId: parsed.actorTabId,
        };
      }
    } else if (!validate || validate(parsed)) {
      return {
        data: parsed as T,
        version: 1,
        updatedAt: Date.now(),
        actorTabId: TAB_ID,
      };
    }
  } catch {
    // Ignore corrupted storage entries and fall back safely
  }

  return defaultEnvelope();
}

export function writeStoredEnvelope<T>(key: string, envelope: SyncEnvelope<T>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Storage quota or privacy mode; still broadcast in-memory across open tabs
  }
  const channel = getBroadcastChannel();
  if (channel) {
    try {
      const msg: ChannelMessage<T> = { key, envelope };
      channel.postMessage(msg);
    } catch {
      // Ignore closed channel errors
    }
  }
}

export interface UseSyncedStateResult<T> {
  state: T;
  envelope: SyncEnvelope<T>;
  setSyncedState: (updater: T | ((prev: T) => T)) => void;
  isCurrentTabActor: boolean;
}

/**
 * React hook backed by localStorage + BroadcastChannel + window 'storage' events.
 * Every update persists in the browser and immediately propagates to all other open tabs.
 */
export function useSyncedState<T>(
  storageKey: string,
  initialFactory: () => T,
  validate?: (candidate: unknown) => candidate is T
): UseSyncedStateResult<T> {
  const initialFactoryRef = useRef(initialFactory);
  initialFactoryRef.current = initialFactory;
  const validateRef = useRef(validate);
  validateRef.current = validate;

  const [envelope, setEnvelope] = useState<SyncEnvelope<T>>(() =>
    readStoredEnvelope<T>(storageKey, initialFactoryRef.current, validateRef.current)
  );

  const envelopeRef = useRef(envelope);
  envelopeRef.current = envelope;

  // Persist initial default once if nothing valid is in localStorage yet
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const existing = window.localStorage.getItem(storageKey);
      if (!existing) {
        window.localStorage.setItem(storageKey, JSON.stringify(envelopeRef.current));
      }
    } catch {
      // Ignore storage errors
    }
  }, [storageKey]);

  const applyIncomingEnvelope = useCallback((incoming: SyncEnvelope<T>) => {
    const current = envelopeRef.current;
    // Accept strictly newer versions, or any newer timestamp from another tab
    const isNewer =
      incoming.version > current.version ||
      (incoming.actorTabId !== current.actorTabId && incoming.updatedAt > current.updatedAt);

    if (!isNewer) return;
    if (validateRef.current && !validateRef.current(incoming.data)) return;

    envelopeRef.current = incoming;
    setEnvelope(incoming);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage) return;
      if (event.key !== storageKey) return;

      if (event.newValue === null) {
        const resetEnv: SyncEnvelope<T> = {
          data: initialFactoryRef.current(),
          version: envelopeRef.current.version + 1,
          updatedAt: Date.now(),
          actorTabId: 'storage-reset',
        };
        envelopeRef.current = resetEnv;
        setEnvelope(resetEnv);
        return;
      }

      try {
        const parsed: unknown = JSON.parse(event.newValue);
        if (isEnvelope<T>(parsed)) {
          applyIncomingEnvelope(parsed);
        }
      } catch {
        // Ignore malformed payloads
      }
    };

    const channel = getBroadcastChannel();
    const handleBroadcast = (event: MessageEvent<ChannelMessage<T>>) => {
      const msg = event.data;
      if (!msg || msg.key !== storageKey || !isEnvelope<T>(msg.envelope)) return;
      if (msg.envelope.actorTabId === TAB_ID) return;
      applyIncomingEnvelope(msg.envelope);
    };

    window.addEventListener('storage', handleStorage);
    channel?.addEventListener('message', handleBroadcast);

    // Re-sync when tab regains visibility in case background throttling delayed an event
    const syncFromStorage = () => {
      const latest = readStoredEnvelope<T>(
        storageKey,
        initialFactoryRef.current,
        validateRef.current
      );
      applyIncomingEnvelope(latest);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFromStorage();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Auto-refresh from browser storage every 2 seconds across all open tabs
    const autoRefreshTimer = window.setInterval(syncFromStorage, 2000);

    return () => {
      window.removeEventListener('storage', handleStorage);
      channel?.removeEventListener('message', handleBroadcast);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(autoRefreshTimer);
    };
  }, [storageKey, applyIncomingEnvelope]);

  const setSyncedState = useCallback(
    (updater: T | ((prev: T) => T)) => {
      const prevEnv = envelopeRef.current;
      // Read latest from localStorage to avoid overwriting a newer concurrent tab update
      const storedEnv = readStoredEnvelope<T>(
        storageKey,
        initialFactoryRef.current,
        validateRef.current
      );
      const baseEnv =
        storedEnv.version > prevEnv.version ||
        (storedEnv.actorTabId !== prevEnv.actorTabId && storedEnv.updatedAt > prevEnv.updatedAt)
          ? storedEnv
          : prevEnv;

      const nextData =
        typeof updater === 'function'
          ? (updater as (prev: T) => T)(baseEnv.data)
          : updater;

      const nextEnv: SyncEnvelope<T> = {
        data: nextData,
        version: baseEnv.version + 1,
        updatedAt: Date.now(),
        actorTabId: TAB_ID,
      };

      envelopeRef.current = nextEnv;
      setEnvelope(nextEnv);
      writeStoredEnvelope(storageKey, nextEnv);
    },
    [storageKey]
  );

  return {
    state: envelope.data,
    envelope,
    setSyncedState,
    isCurrentTabActor: envelope.actorTabId === TAB_ID,
  };
}
