import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema.ts';
import {
  MUSEO_BOARD_SIZE,
  applyMatchPieceMissPenalty,
  applyMemoramaMissPenalty,
  areNeighbors,
  buildMatchPieceRound,
  buildMemoramaDeck,
  collectNamedVisualPieces,
  collectVisualGamePieces,
  createMuseoBoard,
  findLegalMove,
  findMatches,
  moveFocusIndex,
  resolveMuseoBoard,
  scoreMatchPieceHit,
  scoreMemoramaMatch,
  swapCells,
} from './visual-games.ts';

const objects: ArtworkObject[] = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf8')
);

function makePrng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('collectVisualGamePieces and collectNamedVisualPieces deduplicate IDs, images, and titles', () => {
  const sample = [
    objects[0],
    { ...objects[0], id: 'dup-img' },
    objects[1],
    { ...objects[1], id: 'same-title', image_thumb_400: 'https://example.org/other.jpg' },
  ];
  const distinctImages = collectVisualGamePieces(sample);
  assert.equal(distinctImages.length, 3);

  const distinctNamed = collectNamedVisualPieces(sample, 'es');
  assert.equal(distinctNamed.length, 2);
});

test('buildMemoramaDeck creates pairs matching count and returns empty if pool is smaller', () => {
  const rand = makePrng(7);
  const deck = buildMemoramaDeck(objects, 6, rand);
  assert.equal(deck.length, 12);
  const counts = new Map<string, number>();
  for (const card of deck) {
    counts.set(card.artwork.id, (counts.get(card.artwork.id) ?? 0) + 1);
  }
  assert.equal(counts.size, 6);
  for (const c of counts.values()) assert.equal(c, 2);

  assert.deepEqual(buildMemoramaDeck(objects.slice(0, 3), 6, rand), []);
  assert.equal(scoreMemoramaMatch(6, 6, 10), 150 + 200 + 950);
  assert.equal(scoreMemoramaMatch(2, 6, 10), 150);
  assert.equal(applyMemoramaMissPenalty(10), 0);
});

test('buildMatchPieceRound picks unique works and scores cleanly', () => {
  const rand = makePrng(99);
  const round = buildMatchPieceRound(objects, 6, 'en', rand);
  assert.equal(round.artworks.length, 6);
  assert.equal(round.nameChoices.length, 6);
  assert.deepEqual(
    round.artworks.map((a) => a.id).sort(),
    round.nameChoices.map((a) => a.id).sort()
  );
  assert.equal(scoreMatchPieceHit(0), 100);
  assert.equal(applyMatchPieceMissPenalty(15), 0);
});

test('MuseoMatch creates 8x8 boards without initial match-3 and always includes a legal move', () => {
  const rand = makePrng(123);
  const board = createMuseoBoard(6, MUSEO_BOARD_SIZE, rand);
  assert.equal(board.length, 64);
  assert.deepEqual(findMatches(board, MUSEO_BOARD_SIZE), []);
  assert.ok(findLegalMove(board, MUSEO_BOARD_SIZE));
});

test('MuseoMatch detects swaps, cascades, deadlocks, and arrow-key bounds cleanly', () => {
  const rand = makePrng(55);
  assert.equal(areNeighbors(0, 1), true);
  assert.equal(areNeighbors(7, 8), false);

  const testBoard = Array.from({ length: 64 }, (_, i) => (i % 5) + 1);
  testBoard[0] = 0;
  testBoard[1] = 2;
  testBoard[2] = 0;
  testBoard[3] = 0;
  const swapped = swapCells(testBoard, 1, 0);
  assert.equal(swapped[0], 2);
  assert.equal(swapped[1], 0);
  const afterValidSwap = swapCells(testBoard, 0, 1);
  assert.equal(afterValidSwap[1], 0);

  // Explicit match-3 at row 0 cols 0..2
  const matchedBoard = Array.from({ length: 64 }, (_, i) => ((Math.floor(i / 8) * 2 + (i % 8)) % 5) + 1);
  matchedBoard[0] = 0;
  matchedBoard[1] = 0;
  matchedBoard[2] = 0;
  assert.deepEqual(findMatches(matchedBoard, 8), [0, 1, 2]);

  const resolved = resolveMuseoBoard(matchedBoard, 6, 8, rand);
  assert.ok(resolved.removed >= 3);
  assert.equal(resolved.board.length, 64);
  assert.deepEqual(findMatches(resolved.board, 8), []);
  assert.ok(findLegalMove(resolved.board, 8));

  // Boundary arrow keys preserve scrolling by returning null
  assert.equal(moveFocusIndex(0, 'ArrowLeft', 8), null);
  assert.equal(moveFocusIndex(0, 'ArrowUp', 8), null);
  assert.equal(moveFocusIndex(0, 'ArrowRight', 8), 1);
  assert.equal(moveFocusIndex(0, 'ArrowDown', 8), 8);
  assert.equal(moveFocusIndex(63, 'ArrowRight', 8), null);
  assert.equal(moveFocusIndex(63, 'ArrowDown', 8), null);
  assert.equal(moveFocusIndex(7, 'ArrowRight', 8), null);
  assert.equal(moveFocusIndex(8, 'ArrowLeft', 8), null);
});
