# OmniPlay Club + ChessMind Arena — Pro Upgrade Changelog

## Critical Bugs Fixed
1. **Lobby Join-by-Room-Code (`omniplay-club/apps/server/src/index.ts` & `apps/web/src/App.tsx`)**: Added `GET /api/rooms/:code` querying Colyseus `matchMaker.query({})` and wired `handleJoinRoomCode` to resolve the real `gameId` instead of defaulting to `classic-chess`.
2. **Duplicate `switch_game` Broadcast (`omniplay-club/apps/web/src/components/RoomFrame.tsx`)**: Guarded `handlePickSwitchGame` so `switch_game` is sent once instead of twice.
3. **Dropped Player & Chat Metadata (`omniplay-club/apps/web/src/App.tsx`)**: Preserved `isHost`, `connected`, `color`, and `system` fields in `extractPlayers` and `extractChat`.
4. **Catalog Copy Sync (`LobbyView.tsx`, `RoomFrame.tsx`)**: Updated stale `"100"` copy to reflect the full `200`-game catalog.
5. **PGN Export Crash After Custom FEN (`CHESS MIND ARENA/src/components/chess/ChessArena.tsx`)**: Added safe fallback with `[SetUp "1"]` + `[FEN "..."]` headers when exporting PGN from non-standard starting positions.
6. **Duplicate Invite Button & Double Action Click SFX (`omniplay-club/apps/web/src/components/RoomFrame.tsx` & `apps/web/src/App.tsx`)**: Removed the duplicate "Copy Invite Link" button from the live players connection pill (retaining the single clean top-toolbar button) and removed redundant `sfx.playClick()` calls in `App.tsx`'s `onAddBot`, `onRematch`, and `onSwitchGame` callbacks.
7. **Double `recordRecent()` & `playClick()` on Room Create/Join (`omniplay-club/apps/web/src/components/LobbyView.tsx`)**: Removed duplicate `recordRecent()` and `playClick()` calls in `handleCreatePrivateRoom` and `handleJoinSubmit` so `App.tsx` remains the single owner of click feedback and recent-game recording.
8. **Asymmetric Chess Game Controls (`CHESS MIND ARENA/src/components/chess/ChessArena.tsx`)**: Made both **Agree Draw** and **Resign** available in both AI and 2P modes (with turn-aware resignation in 2P mode and balanced grid layout).
9. **Server TypeScript `TS6059` Build Error (`omniplay-club/apps/server/tsconfig.json`)**: Removed the restrictive `"rootDir": "./src"` constraint and added explicit `"paths"` mapping for `@omniplay/shared` so `tsc` builds cleanly without `TS6059`.

## New Pre-Built Production Modules Added
- `CHESS MIND ARENA/src/engine/chessAI.worker.ts` — Off-thread Web Worker wrapper for non-blocking AI search & Best Move Hints.
- `omniplay-club/apps/web/src/services/unifiedAudio.ts` — Zero-asset procedural Web Audio `UnifiedSoundEngine` with Wood, Arcade, Minimal, and Muted packs + selective haptics.
