# Grandmaster Mind Arena

A modern web arena featuring **Real Chess**, **Quarto**, and **Othello** built with React, TypeScript, Vite, and Tailwind CSS.

## Games Included

- **Real Chess (`ChessArena`)**
  - Powered by `chess.js` for legal move generation and game state validation
  - Single-player vs. AI (`casual`, `club`, `master`, `grandmaster` difficulty levels using piece-square tables and search in `src/engine/chessAI.ts`) and local 2-player mode
  - Time controls: Untimed, `1+0` Bullet, `3+2` Blitz, `10+0` Rapid, and `30+0` Classical
  - Move history navigation, captured material tracking, board themes, sound effects, and FEN/PGN utilities
- **Quarto (`QuartoGame`)**
  - 4x4 abstract strategy game with 16 unique pieces across 4 attributes (color, height, shape, hollowness)
  - Supports AI and local 2-player modes with optional 2x2 square win condition
- **Othello (`OthelloGame`)**
  - Classic 8x8 disc-flipping strategy game with positional evaluation AI and local 2-player mode

## Tech Stack

- **React 19** & **TypeScript**
- **Vite 7**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **chess.js**
- **lucide-react**

## Getting Started

```bash
npm install
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```
