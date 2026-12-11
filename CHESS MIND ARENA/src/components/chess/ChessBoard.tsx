import React, { useState } from 'react';
import type { Color, Move, PieceSymbol, Square } from 'chess.js';
import { ChessPiece } from './ChessPiece';

export type BoardThemeKey = 'walnut' | 'emerald' | 'slate' | 'obsidian';

export const BOARD_THEMES: Record<
  BoardThemeKey,
  { name: string; light: string; dark: string; lightCoord: string; darkCoord: string; border: string }
> = {
  walnut: {
    name: 'Royal Walnut',
    light: '#edd6b0',
    dark: '#b58863',
    lightCoord: '#8b5e3c',
    darkCoord: '#f3e1c3',
    border: '#5c3c24',
  },
  emerald: {
    name: 'Tournament Emerald',
    light: '#eeeed2',
    dark: '#769656',
    lightCoord: '#55703c',
    darkCoord: '#eeeed2',
    border: '#3e542a',
  },
  slate: {
    name: 'Midnight Slate',
    light: '#cbd5e1',
    dark: '#52657d',
    lightCoord: '#334155',
    darkCoord: '#e2e8f0',
    border: '#1e293b',
  },
  obsidian: {
    name: 'Obsidian Gold',
    light: '#d6c6a5',
    dark: '#4a4339',
    lightCoord: '#4a4339',
    darkCoord: '#e7d7b8',
    border: '#785a28',
  },
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export interface BoardCell {
  square: Square;
  type: PieceSymbol;
  color: Color;
}

interface ChessBoardProps {
  board: ({ square: Square; type: PieceSymbol; color: Color } | null)[][];
  turn: Color;
  flipped: boolean;
  theme: BoardThemeKey;
  interactive: boolean;
  selectedSquare: Square | null;
  legalTargets: Move[];
  lastMove: { from: Square; to: Square } | null;
  checkSquare: Square | null;
  hintMove: { from: Square; to: Square } | null;
  pendingPromotion: { from: Square; to: Square; color: Color } | null;
  onSquareClick: (square: Square) => void;
  onPieceDrop: (from: Square, to: Square) => void;
  onSelectPromotion: (piece: 'q' | 'r' | 'b' | 'n') => void;
  onCancelPromotion: () => void;
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  board,
  flipped,
  theme,
  interactive,
  selectedSquare,
  legalTargets,
  lastMove,
  checkSquare,
  hintMove,
  pendingPromotion,
  onSquareClick,
  onPieceDrop,
  onSelectPromotion,
  onCancelPromotion,
}) => {
  const [dragFrom, setDragFrom] = useState<Square | null>(null);
  const [dragOverSquare, setDragOverSquare] = useState<Square | null>(null);

  const palette = BOARD_THEMES[theme];
  const displayRows = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];
  const displayCols = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];

  const legalMap = new Map<Square, Move>();
  for (const m of legalTargets) {
    legalMap.set(m.to, m);
  }

  return (
    <div
      className="relative w-full max-w-[min(86vw,560px)] aspect-square rounded-xl p-1.5 sm:p-2 shadow-[0_20px_60px_rgba(0,0,0,0.75)] select-none"
      style={{
        background: `linear-gradient(145deg, ${palette.border}, #0f172a)`,
        border: `1px solid rgba(255,255,255,0.12)`,
      }}
    >
      <div className="relative w-full h-full grid grid-cols-8 grid-rows-8 rounded-lg overflow-hidden ring-1 ring-black/50">
        {displayRows.map((r, visualRowIdx) =>
          displayCols.map((c, visualColIdx) => {
            const square = `${FILES[c]}${RANKS[r]}` as Square;
            const piece = board[r][c];
            const isLight = (r + c) % 2 === 0;
            const isSelected = selectedSquare === square;
            const legalMove = legalMap.get(square);
            const isLastMove = lastMove?.from === square || lastMove?.to === square;
            const isCheck = checkSquare === square;
            const isHint = hintMove?.from === square || hintMove?.to === square;
            const isDragOver = dragOverSquare === square && !!legalMove;

            const showRankCoord = visualColIdx === 0;
            const showFileCoord = visualRowIdx === 7;

            let bg = isLight ? palette.light : palette.dark;
            if (isSelected) {
              bg = isLight ? '#f6e87c' : '#d2b746';
            } else if (isHint) {
              bg = isLight ? '#93c5fd' : '#3b82f6';
            } else if (isLastMove) {
              bg = isLight ? '#f5e48d' : '#baa344';
            }

            return (
              <div
                key={square}
                onClick={() => interactive && onSquareClick(square)}
                onDragOver={(e) => {
                  if (!interactive) return;
                  e.preventDefault();
                  if (dragOverSquare !== square) setDragOverSquare(square);
                }}
                onDragLeave={() => {
                  if (dragOverSquare === square) setDragOverSquare(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverSquare(null);
                  if (!interactive) return;
                  const fromSq = (e.dataTransfer.getData('text/plain') as Square) || dragFrom;
                  if (fromSq && fromSq !== square) {
                    onPieceDrop(fromSq, square);
                  }
                  setDragFrom(null);
                }}
                style={{ backgroundColor: bg }}
                className={`relative flex items-center justify-center transition-colors duration-100 ${
                  interactive ? 'cursor-pointer' : 'cursor-default'
                } ${isCheck ? 'king-in-check' : ''} ${
                  isDragOver ? 'ring-2 ring-inset ring-amber-300' : ''
                }`}
              >
                {/* Rank coordinate */}
                {showRankCoord && (
                  <span
                    className="absolute top-0.5 left-1 text-[10px] sm:text-[11px] font-bold leading-none pointer-events-none opacity-85"
                    style={{ color: isLight ? palette.lightCoord : palette.darkCoord }}
                  >
                    {RANKS[r]}
                  </span>
                )}

                {/* File coordinate */}
                {showFileCoord && (
                  <span
                    className="absolute bottom-0.5 right-1 text-[10px] sm:text-[11px] font-bold leading-none pointer-events-none opacity-85"
                    style={{ color: isLight ? palette.lightCoord : palette.darkCoord }}
                  >
                    {FILES[c]}
                  </span>
                )}

                {/* Legal move indicator */}
                {legalMove && !piece && (
                  <div className="w-[28%] h-[28%] rounded-full bg-black/28 ring-1 ring-white/20 pointer-events-none" />
                )}

                {/* Capture indicator ring */}
                {legalMove && piece && (
                  <div className="absolute inset-1 rounded-full border-[4px] sm:border-[5px] border-black/30 pointer-events-none z-10" />
                )}

                {/* En passant capture ring */}
                {legalMove && !piece && legalMove.flags.includes('e') && (
                  <div className="absolute inset-1 rounded-full border-[4px] sm:border-[5px] border-rose-500/50 pointer-events-none z-10" />
                )}

                {/* Piece */}
                {piece && (
                  <div
                    draggable={interactive}
                    onDragStart={(e) => {
                      if (!interactive) return;
                      setDragFrom(square);
                      e.dataTransfer.setData('text/plain', square);
                      e.dataTransfer.effectAllowed = 'move';
                      if (!isSelected) {
                        onSquareClick(square);
                      }
                    }}
                    onDragEnd={() => {
                      setDragFrom(null);
                      setDragOverSquare(null);
                    }}
                    className={`w-[86%] h-[86%] z-20 transition-transform duration-150 ${
                      interactive ? 'hover:scale-105 active:scale-95 cursor-grab active:cursor-grabbing' : ''
                    } ${dragFrom === square ? 'opacity-60' : 'opacity-100'}`}
                  >
                    <ChessPiece type={piece.type} color={piece.color} />
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Promotion Modal Overlay */}
        {pendingPromotion && (
          <div
            className="absolute inset-0 z-30 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={onCancelPromotion}
          >
            <div
              className="bg-slate-900 border border-amber-500/40 rounded-2xl p-4 shadow-2xl text-center max-w-xs w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-xs uppercase tracking-widest text-amber-400 font-semibold mb-3">
                Promote Pawn
              </p>
              <div className="grid grid-cols-4 gap-2">
                {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                  <button
                    key={promo}
                    onClick={() => onSelectPromotion(promo)}
                    className="aspect-square rounded-xl bg-slate-800 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400 p-2 transition-all hover:scale-105 cursor-pointer"
                    title={
                      promo === 'q'
                        ? 'Queen'
                        : promo === 'r'
                        ? 'Rook'
                        : promo === 'b'
                        ? 'Bishop'
                        : 'Knight'
                    }
                  >
                    <ChessPiece type={promo} color={pendingPromotion.color} />
                  </button>
                ))}
              </div>
              <button
                onClick={onCancelPromotion}
                className="mt-3 text-xs text-slate-400 hover:text-slate-200 underline cursor-pointer"
              >
                Cancel move
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
