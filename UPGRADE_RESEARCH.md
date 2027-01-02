# Deep Competitor Research & Upgrade Plan — `omniplay-chessmind-arena-pro`

**Brand Family:** Fitness & Strategy Arena  
**Purpose:** Zero-latency online chess arena and 2-player strategy game studio.  
**Branch:** `upgrade` (branched fresh from `main`; `main` untouched)

## 1. Top 5 Competitors Studied
1. **Lichess.org**
2. **Chess.com**
3. **Chess24**
4. **Board Game Arena**
5. **PlayOK**

## 2. Key Patterns Adopted (Original Implementation)
- **Keyboard-first velocity** (inspired by Linear, Raycast, Excalidraw): Instant `Ctrl+K` / `Cmd+K` Command Palette with action search and cross-studio app switching.
- **Distraction-free focus** (inspired by Readwise Reader, Lichess, Calm): One-tap / `Alt+F` Fullscreen Zen Mode and clean viewport ergonomics.
- **Resilient local-first feedback** (inspired by LocalSend, PairDrop, Obsidian): Automatic online/offline status notifications so users know local data stays safe.
- **Accessibility & Technical SEO** (WCAG 2.2 AA): Skip-to-content navigation, high-contrast `:focus-visible` rings, `prefers-reduced-motion`, canonical tags, OpenGraph/Twitter metadata, JSON-LD schema, `robots.txt`, `sitemap.xml`, and HSTS + tailored `Permissions-Policy` headers.

## 3. Upgrades Shipped in This Repo
- Instant Fullscreen Arena Stage Mode
- Tabular-nums move clocks & counters
- Ctrl+K Game & Hub Switcher
- SEO + HSTS + WCAG 2.2 AA
