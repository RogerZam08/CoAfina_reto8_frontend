import type { ArtworkObject } from './schema';
import type { AppLang } from './i18n';
import { healWikimediaUrl } from './images';
import { localizedTitle } from './i18n-data';

export type VisualDifficulty = 'easy' | 'medium' | 'hard';
export type MuseoMatchMode = 'timed' | 'moves' | 'infinite';
export type MuseoCell = number | null;
export type MuseoBoard = MuseoCell[];

export const MEMORAMA_PAIRS: Record<VisualDifficulty, number> = {
  easy: 6,
  medium: 10,
  hard: 15,
};

export const MATCH_PIECE_COUNTS: Record<VisualDifficulty, number> = {
  easy: 4,
  medium: 6,
  hard: 8,
};

export const MATCH_PIECE_ROUNDS = 3;
export const MUSEO_BOARD_SIZE = 8;
export const MUSEO_TILE_TYPES = 6;
export const MUSEO_MAX_MOVES = 25;
export const MUSEO_TIMED_SECONDS = 60;
export const MUSEO_TILE_POINTS = 20;

export function shuffleItems<T>(values: readonly T[], random: () => number = Math.random): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Returns artworks that carry distinct, non-empty primary thumbnails so visual cards
 * never show duplicate photos or blank frames.
 */
export function collectVisualGamePieces(objects: readonly ArtworkObject[]): ArtworkObject[] {
  const seenIds = new Set<string>();
  const seenImages = new Set<string>();
  return objects.filter((obj) => {
    const rawThumb = (obj.image_thumb_400 || obj.image_full || obj.image_fallback || '').trim();
    if (!obj.id || !rawThumb) return false;
    const imgKey = healWikimediaUrl(rawThumb);
    if (seenIds.has(obj.id) || seenImages.has(imgKey)) return false;
    seenIds.add(obj.id);
    seenImages.add(imgKey);
    return true;
  });
}

/**
 * Extends collectVisualGamePieces by ensuring each localized title appears once
 * per game pool so title-matching rounds remain unambiguous.
 */
export function collectNamedVisualPieces(
  objects: readonly ArtworkObject[],
  lang: AppLang
): ArtworkObject[] {
  const seenTitles = new Set<string>();
  return collectVisualGamePieces(objects).filter((obj) => {
    const title = localizedTitle(obj, lang).text.trim().toLocaleLowerCase();
    if (!title || seenTitles.has(title)) return false;
    seenTitles.add(title);
    return true;
  });
}

export interface MemoramaCard {
  key: string;
  artwork: ArtworkObject;
}

export function buildMemoramaDeck(
  objects: readonly ArtworkObject[],
  pairs: number,
  random: () => number = Math.random
): MemoramaCard[] {
  const pool = collectVisualGamePieces(objects);
  if (pairs <= 0 || pool.length < pairs) return [];
  const chosen = shuffleItems(pool, random).slice(0, pairs);
  const duplicated: MemoramaCard[] = chosen.flatMap((artwork) => [
    { key: `${artwork.id}-a`, artwork },
    { key: `${artwork.id}-b`, artwork },
  ]);
  return shuffleItems(duplicated, random);
}

export function scoreMemoramaMatch(
  matchedPairsAfterHit: number,
  totalPairs: number,
  elapsedSeconds: number
): number {
  const completionBonus =
    matchedPairsAfterHit === totalPairs ? 200 + Math.max(0, 1000 - elapsedSeconds * 5) : 0;
  return 150 + completionBonus;
}

export function applyMemoramaMissPenalty(score: number): number {
  return Math.max(0, score - 20);
}

export interface MatchPieceRoundData {
  artworks: ArtworkObject[];
  nameChoices: ArtworkObject[];
}

export function buildMatchPieceRound(
  objects: readonly ArtworkObject[],
  count: number,
  lang: AppLang,
  random: () => number = Math.random
): MatchPieceRoundData {
  const pool = collectNamedVisualPieces(objects, lang);
  if (count <= 0 || pool.length < count) {
    return { artworks: [], nameChoices: [] };
  }
  const selected = shuffleItems(pool, random).slice(0, count);
  return {
    artworks: selected,
    nameChoices: shuffleItems(selected, random),
  };
}

export function scoreMatchPieceHit(score: number): number {
  return score + 100;
}

export function applyMatchPieceMissPenalty(score: number): number {
  return Math.max(0, score - 25);
}

export function areNeighbors(a: number, b: number, size: number = MUSEO_BOARD_SIZE): boolean {
  const rowDiff = Math.abs(Math.floor(a / size) - Math.floor(b / size));
  const colDiff = Math.abs((a % size) - (b % size));
  return rowDiff + colDiff === 1;
}

export function swapCells(board: readonly MuseoCell[], a: number, b: number): MuseoBoard {
  const next = [...board];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

export function findMatches(board: readonly MuseoCell[], size: number = MUSEO_BOARD_SIZE): number[] {
  const matches = new Set<number>();
  for (let axis = 0; axis < 2; axis += 1) {
    for (let line = 0; line < size; line += 1) {
      const at = (pos: number) => (axis === 0 ? line * size + pos : pos * size + line);
      let start = 0;
      for (let end = 1; end <= size; end += 1) {
        const startVal = board[at(start)];
        if (end < size && startVal != null && startVal === board[at(end)]) continue;
        if (end - start >= 3 && startVal != null) {
          for (let p = start; p < end; p += 1) {
            matches.add(at(p));
          }
        }
        start = end;
      }
    }
  }
  return [...matches];
}

export function findLegalMove(
  board: readonly MuseoCell[],
  size: number = MUSEO_BOARD_SIZE
): [number, number] | null {
  for (let a = 0; a < board.length; a += 1) {
    for (const b of [a + 1, a + size]) {
      if (b >= board.length || !areNeighbors(a, b, size) || board[a] === board[b]) continue;
      if (findMatches(swapCells(board, a, b), size).length > 0) return [a, b];
    }
  }
  return null;
}

export function createMuseoBoard(
  types: number = MUSEO_TILE_TYPES,
  size: number = MUSEO_BOARD_SIZE,
  random: () => number = Math.random
): number[] {
  if (types < 3) throw new Error('Museo Match needs at least three tile types');
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const board: number[] = [];
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const choices = Array.from({ length: types }, (_, i) => i).filter(
          (type) =>
            !(c >= 2 && board[r * size + c - 1] === type && board[r * size + c - 2] === type) &&
            !(r >= 2 && board[(r - 1) * size + c] === type && board[(r - 2) * size + c] === type)
        );
        board.push(choices[Math.floor(random() * choices.length)] ?? 0);
      }
    }
    if (findLegalMove(board, size)) return board;
  }

  // Deterministic playable fallback board with no initial match-3 and a valid move at index (0, 1).
  const fallback = Array.from(
    { length: size * size },
    (_, i) => (Math.floor(i / size) * 2 + (i % size)) % types
  );
  fallback[0] = 0;
  fallback[1] = 1;
  fallback[2] = 0;
  fallback[size + 1] = 0;
  return fallback;
}

export function collapseMuseoBoard(
  board: readonly MuseoCell[],
  types: number = MUSEO_TILE_TYPES,
  size: number = MUSEO_BOARD_SIZE,
  random: () => number = Math.random
): number[] {
  const next = new Array<number>(board.length);
  for (let c = 0; c < size; c += 1) {
    const column: number[] = [];
    for (let r = 0; r < size; r += 1) {
      const val = board[r * size + c];
      if (val != null) column.push(val);
    }
    const missing = size - column.length;
    for (let r = 0; r < size; r += 1) {
      next[r * size + c] =
        r < missing ? Math.floor(random() * types) : column[r - missing];
    }
  }
  return next;
}

export interface ResolveMuseoBoardResult {
  board: number[];
  frames: MuseoBoard[];
  removed: number;
  reshuffled: boolean;
}

export function resolveMuseoBoard(
  board: readonly MuseoCell[],
  types: number = MUSEO_TILE_TYPES,
  size: number = MUSEO_BOARD_SIZE,
  random: () => number = Math.random
): ResolveMuseoBoardResult {
  let current: MuseoBoard = [...board];
  let removed = 0;
  let reshuffled = false;
  const frames: MuseoBoard[] = [];

  for (let cascade = 0; cascade < 32; cascade += 1) {
    const matches = findMatches(current, size);
    if (matches.length === 0) break;
    removed += matches.length;
    const cleared: MuseoBoard = [...current];
    for (const index of matches) cleared[index] = null;
    frames.push(cleared);
    current = collapseMuseoBoard(cleared, types, size, random);
    frames.push(current);
  }

  let concrete = current.map((cell) => (cell === null ? 0 : cell));
  if (findMatches(concrete, size).length > 0 || !findLegalMove(concrete, size)) {
    concrete = createMuseoBoard(types, size, random);
    frames.push(concrete);
    reshuffled = true;
  }

  return { board: concrete, frames, removed, reshuffled };
}

/**
 * Computes the next 2D cell index on an arrow keypress inside an N×N grid.
 * Returns null at grid boundaries so keyboard callers can let native viewport scroll continue.
 */
export function moveFocusIndex(
  current: number,
  key: string,
  size: number = MUSEO_BOARD_SIZE
): number | null {
  const total = size * size;
  if (current < 0 || current >= total) return null;
  const row = Math.floor(current / size);
  const col = current % size;
  if (key === 'ArrowLeft') return col > 0 ? current - 1 : null;
  if (key === 'ArrowRight') return col < size - 1 ? current + 1 : null;
  if (key === 'ArrowUp') return row > 0 ? current - size : null;
  if (key === 'ArrowDown') return row < size - 1 ? current + size : null;
  return null;
}
