import test from 'node:test';
import assert from 'node:assert/strict';
import { COPY_GAMES, GEOCULTURA_COPY, VISUAL_GAMES_COPY } from './copy-games.ts';

function shape(value: unknown, path = ''): string[] {
  if (typeof value === 'function') return [`${path}:fn(${(value as (...a: never[]) => unknown).length})`];
  if (Array.isArray(value)) return value.flatMap((v, i) => shape(v, `${path}[${i}]`));
  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .flatMap((k) => shape((value as Record<string, unknown>)[k], `${path}.${k}`));
  }
  return [`${path}:${typeof value}`];
}

function strings(value: unknown, path = ''): Array<[string, string]> {
  if (typeof value === 'string') return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((v, i) => strings(v, `${path}[${i}]`));
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => strings(v, `${path}.${k}`));
  }
  return [];
}

test('copy-games: es y en tienen las mismas claves y funciones con la misma aridad', () => {
  assert.deepEqual(shape(COPY_GAMES.en), shape(COPY_GAMES.es));
});

test('copy-games: ningún valor EN está vacío', () => {
  for (const [path, value] of strings(COPY_GAMES.en)) {
    assert.ok(value.trim().length > 0, `vacío: ${path}`);
  }
});

test('copy-games: las funciones EN devuelven texto con los parámetros', () => {
  assert.match(GEOCULTURA_COPY.en.doneTitle(3, 5, '600'), /3 of 5.*600/);
  assert.match(COPY_GAMES.en.page.routeHeading('Route', 5), /Route.*5/);
  assert.match(COPY_GAMES.en.geography.reveal('Peru', 'Rietberg', '1'), /Peru.*Rietberg.*1/);
});

test('GEOCULTURA_COPY: es y en tienen las mismas claves y ningún texto EN vacío', () => {
  assert.deepEqual(shape(GEOCULTURA_COPY.en), shape(GEOCULTURA_COPY.es));
  for (const [path, value] of strings(GEOCULTURA_COPY.en)) {
    assert.ok(value.trim().length > 0, `vacío: ${path}`);
  }
});

test('VISUAL_GAMES_COPY: es y en tienen las mismas claves y parámetros correctos', () => {
  assert.deepEqual(shape(VISUAL_GAMES_COPY.en), shape(VISUAL_GAMES_COPY.es));
  for (const [path, value] of strings(VISUAL_GAMES_COPY.en)) {
    assert.ok(value.trim().length > 0, `vacío: ${path}`);
  }
  assert.match(VISUAL_GAMES_COPY.en.memoryProgress(3, 6), /3 of 6/);
  assert.match(VISUAL_GAMES_COPY.en.tileLabel(2, 4, 'Vessel'), /Row 2, column 4: Vessel/);
});
