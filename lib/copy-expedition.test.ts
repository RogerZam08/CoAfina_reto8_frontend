import test from 'node:test';
import assert from 'node:assert/strict';
import { COPY, ROUTE_COPY } from './copy-expedition.ts';
import { EXPEDITION_ROUTES, localizeRoute } from './routes-data.ts';

type Node = string | ((...args: never[]) => string) | { [k: string]: Node };

function shape(node: Node): unknown {
  if (typeof node === 'string') return 'string';
  if (typeof node === 'function') return `fn/${node.length}`;
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, shape(v)]));
}

function visit(node: Node, path: string, check: (v: string | ((...a: never[]) => string), path: string) => void) {
  if (typeof node === 'string' || typeof node === 'function') return check(node, path);
  for (const [k, v] of Object.entries(node)) visit(v, `${path}.${k}`, check);
}

test('copy-expedition: es y en tienen las mismas claves y aridad', () => {
  assert.deepEqual(shape(COPY.es as Node), shape(COPY.en as Node));
  assert.deepEqual(shape(ROUTE_COPY.es as unknown as Node), shape(ROUTE_COPY.en as unknown as Node));
});

test('copy-expedition: ningún valor EN está vacío', () => {
  visit(COPY.en as Node, 'en', (v, path) => {
    if (typeof v === 'string') assert.ok(v.trim().length > 0, path);
    else {
      const out = (v as (...a: unknown[]) => string)(...Array.from({ length: v.length }, (_, i) => (i === 0 ? 'X' : 2)));
      assert.ok(out.trim().length > 0, path);
    }
  });
  visit(ROUTE_COPY.en as unknown as Node, 'routes.en', (v, path) => {
    assert.ok(typeof v === 'string' && v.trim().length > 0, path);
  });
  for (const id of ['mesoamerica', 'oro-textil', 'formativo'] as const) {
    for (const line of ROUTE_COPY.en[id].storyLines) assert.ok(line.trim().length > 0);
  }
});

test('rutas: el ES de localizeRoute es el literal de EXPEDITION_ROUTES y el EN cambia solo textos', () => {
  for (const route of EXPEDITION_ROUTES) {
    assert.equal(localizeRoute(route, 'es'), route);
    assert.equal(localizeRoute(route), route);
    const es = ROUTE_COPY.es[route.id];
    assert.equal(es.title, route.title);
    assert.equal(es.subtitle, route.subtitle);
    assert.equal(es.indexLabel, route.indexLabel);
    assert.equal(es.doorLabel, route.doorLabel);
    assert.deepEqual(es.storyLines, route.storyLines);
    assert.equal(es.fallbackTitle, route.fallbackTitle);
    const en = localizeRoute(route, 'en');
    assert.notEqual(en.title, route.title);
    assert.equal(en.collectionUrl, route.collectionUrl);
    assert.deepEqual(en.featuredIds, route.featuredIds);
    assert.equal(en.coverArtworkId, route.coverArtworkId);
  }
});

test('copy-expedition: plurales y cifras', () => {
  assert.equal(COPY.es.routes.verifiedWorks(1), '1 obra verificada');
  assert.equal(COPY.es.routes.verifiedWorks(8), '8 obras verificadas');
  assert.equal(COPY.en.routes.verifiedWorks(1), '1 verified work');
  assert.equal(COPY.en.sheet.viewCollection(5), 'View 5 works in Collection');
  assert.equal(COPY.es.sheet.viewCollection(1), 'Ver las 1 obra en Colección');
  assert.equal(COPY.es.sheet.header('RUTA 01 · MESOAMÉRICA', 8), '[ RUTA 01 · MESOAMÉRICA · 8 OBRAS VERIFICADAS ]');
  assert.equal(COPY.es.guided.stop5Summary(1, 1), 'La visita reúne 1 obra de 1 museo.');
  assert.equal(COPY.en.guided.stop5Summary(1, 1), 'This visit gathers 1 work from 1 museum.');
  assert.equal(COPY.es.guided.stop5Summary(3, 2), 'La visita reúne 3 obras de 2 museos.');
});
