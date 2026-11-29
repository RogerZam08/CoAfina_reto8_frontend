import assert from 'node:assert/strict';
import test from 'node:test';
import { ERA_EDITORIAL_COPY, TIMELINE_COPY, bubbleText } from './copy-timeline.ts';

function keys(value: unknown, prefix = ''): string[] {
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k))
      .sort();
  }
  return [prefix];
}

function leaves(value: unknown): unknown[] {
  if (value && typeof value === 'object') return Object.values(value).flatMap(leaves);
  return [value];
}

test('T-053 timeline: es y en tienen las mismas claves', () => {
  assert.deepEqual(keys(TIMELINE_COPY.es), keys(TIMELINE_COPY.en));
  assert.deepEqual(keys(ERA_EDITORIAL_COPY.es), keys(ERA_EDITORIAL_COPY.en));
});

test('T-053 timeline: ningún valor EN está vacío', () => {
  for (const v of leaves(TIMELINE_COPY.en)) {
    if (typeof v === 'function') assert.ok(String(v('1', 2, 3, 'x')).trim());
    else assert.ok(typeof v === 'string' && v.trim().length > 0);
  }
  for (const v of leaves(ERA_EDITORIAL_COPY.en)) {
    assert.ok(typeof v === 'string' && v.trim().length > 0);
  }
});

test('T-053 timeline: frases con variables', () => {
  assert.equal(TIMELINE_COPY.es.chapterTag(1, 'R', 1), '[ CAPÍTULO 01 · R · 1 OBRA ]');
  assert.equal(TIMELINE_COPY.en.chapterTag(2, 'R', 3), '[ CHAPTER 02 · R · 3 WORKS ]');
  assert.equal(TIMELINE_COPY.es.progress(35, 2, 6, 'X'), '35 %, capítulo 2 de 6: X');
  assert.equal(TIMELINE_COPY.en.progress(35, 2, 6, 'X'), '35%, chapter 2 of 6: X');
});

test('T-053 timeline: el globo quita el prefijo en ambos idiomas', () => {
  for (const lang of ['es', 'en'] as const) {
    for (const e of Object.values(ERA_EDITORIAL_COPY[lang])) {
      const t = bubbleText(e.significance);
      assert.ok(!/:/.test(t.slice(0, 20)) && t[0] === t[0].toUpperCase());
    }
  }
});

test('T-053 timeline: el EN usa BCE/CE, nunca a. C./d. C.', () => {
  for (const e of Object.values(ERA_EDITORIAL_COPY.en)) {
    assert.ok(!/a\. C\.|d\. C\./.test(e.highlight + e.significance));
  }
  assert.ok(!/a\. C\.|d\. C\./i.test(TIMELINE_COPY.en.eyebrow));
  assert.ok(!/a\. C\.|d\. C\./i.test(TIMELINE_COPY.en.methodologyNote));
  assert.ok(TIMELINE_COPY.es.methodologyNote.includes('Mesoamérica'));
  assert.ok(TIMELINE_COPY.en.methodologyNote.includes('Mesoamerica'));
});
