import test from 'node:test';
import assert from 'node:assert/strict';
import { COPY_HOME, copyHome } from './copy-home.ts';

type Node = string | number | ((...args: never[]) => string) | { [k: string]: Node } | readonly Node[];

function shape(node: Node): unknown {
  if (typeof node === 'string') return 'string';
  if (typeof node === 'number') return 'number';
  if (typeof node === 'function') return `fn/${node.length}`;
  if (Array.isArray(node)) return node.map(shape);
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, shape(v)]));
}

function visit(node: Node, path: string, check: (v: string | ((...a: never[]) => string), path: string) => void) {
  if (typeof node === 'string' || typeof node === 'function') return check(node, path);
  if (Array.isArray(node)) {
    node.forEach((item, idx) => visit(item, `${path}[${idx}]`, check));
    return;
  }
  for (const [k, v] of Object.entries(node)) visit(v, `${path}.${k}`, check);
}

test('copy-home: es y en tienen las mismas claves y aridad', () => {
  assert.deepEqual(shape(COPY_HOME.es as unknown as Node), shape(COPY_HOME.en as unknown as Node));
});

test('copy-home: ningún valor EN está vacío', () => {
  visit(COPY_HOME.en as unknown as Node, 'en', (v, path) => {
    if (typeof v === 'string') assert.ok(v.trim().length > 0, path);
    else {
      const out = (v as (...a: unknown[]) => string)(...Array.from({ length: v.length }, (_, i) => (i === 0 ? 'X' : 2)));
      assert.ok(out.trim().length > 0, path);
    }
  });
});

test('copy-home: formato de frases con cifras y plurales', () => {
  assert.equal(COPY_HOME.es.curation.counter(6, 1), '6 DE 1 OBRA');
  assert.equal(COPY_HOME.es.curation.counter(6, 18), '6 DE 18 OBRAS');
  assert.equal(COPY_HOME.en.curation.counter(6, 1), '6 OF 1 WORK');
  assert.equal(COPY_HOME.en.curation.counter(6, 18), '6 OF 18 WORKS');

  assert.equal(
    COPY_HOME.es.museums.summary(18, 2),
    '18 obras · 2 museos. Consulta la tabla de equivalencias y las 9 recomendaciones técnicas.'
  );
  assert.equal(
    COPY_HOME.en.museums.summary(18, 2),
    '18 works · 2 museums. Consult the equivalence table and the 9 technical recommendations.'
  );
});

test('copy-home: voces en EN usan BCE/CE y Zurich en vez de Zúrich', () => {
  for (const item of COPY_HOME.en.voices.items) {
    assert.ok(!/a\. C\.|d\. C\./.test(item.voice), `Debe usar BCE/CE: ${item.voice}`);
    assert.ok(!/Zúrich/.test(item.voice), `Debe usar Zurich: ${item.voice}`);
  }
  const valdivia = COPY_HOME.en.voices.items.find((i) => i.id === 'rietberg-2025-614');
  assert.ok(valdivia?.voice.includes('BCE'), 'Valdivia voice must mention BCE');
  assert.ok(valdivia?.voice.includes('Zurich'), 'Valdivia voice must mention Zurich');
});

test('copy-home: helper copyHome devuelve el idioma correcto', () => {
  assert.equal(copyHome('es').search.submit, 'Buscar');
  assert.equal(copyHome('en').search.submit, 'Search');
});
