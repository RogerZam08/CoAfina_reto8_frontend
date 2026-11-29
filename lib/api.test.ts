import test from 'node:test';
import assert from 'node:assert/strict';
import { mapApiArtwork, syncCatalog } from './api';
import curated from '../data/objects.json';
import type { ArtworkObject } from './schema';

const item = curated.find(a => a.inventory_number === '2025.614')!;
test('el adaptador conserva fechas a.C., museos y región sin atribución', () => {
  const mapped = mapApiArtwork({ ...item, region: 'Región por definir',
    museum: { id: 'birmingham', name: 'Birmingham Museum of Art', country: 'Estados Unidos' } });
  assert.equal(mapped?.museum.id, 'birmingham');
  assert.equal(mapped.region, 'Región por definir');
  assert.equal(mapped.date_start, item.date_start);
  assert.ok(mapped.date_end! < 0);
});
test('rechaza piezas excluidas, fechas incompletas y enlaces inseguros', () => {
  for (const patch of [{ inventory_number: '2025.336' }, { date_end: null },
    { date_end: -9999 }, { is_precolumbian: false }, { source_url: 'javascript:void(0)' }]) {
    assert.equal(mapApiArtwork({ ...item, ...patch }), null);
  }
});
test('sincronización paginada conserva expedientes curados y detecta duplicados', async t => {
  const offline = [item] as ArtworkObject[];
  const items = [item, ...Array.from({ length: 100 }, (_, i) => ({ ...item, id: 'extra-' + i }))];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    const page = Number(new URL(url, 'http://localhost').searchParams.get('page'));
    return Response.json({ page, total: items.length, items: items.slice(100*(page-1), 100*page) });
  });
  const live = await syncCatalog(offline, new AbortController().signal);
  assert.equal(live.length, 101);
  assert.equal(live[0], item);
  items[100] = item;
  await assert.rejects(syncCatalog(offline, new AbortController().signal));
  assert.equal(offline.length, 1);
});

const mchapMuseum = { id: 'mchap', name: 'Museo Chileno de Arte Precolombino', city: 'Santiago', country: 'Chile' };
test('acepta el 4.º museo (MCHAP) sin inventar inventario ni fecha, y no deja pasar db_id', () => {
  const mapped = mapApiArtwork({ ...item, id: 'mchap-93192695', museum: mchapMuseum, db_id: 686,
    inventory_number: '', license: 'CC BY-SA 4.0', region: 'Andes' });
  assert.equal(mapped?.museum.id, 'mchap');
  assert.equal(mapped.museum.country, 'Chile');
  assert.equal(mapped.inventory_number, '');
  assert.equal('db_id' in mapped, false);
});
test('rechaza un museo que no está en el registro', () => {
  assert.equal(mapApiArtwork({ ...item, museum: { id: 'met', name: 'The Met', country: 'Estados Unidos' } }), null);
  assert.equal(mapApiArtwork({ ...item, museum: { id: '__proto__', name: 'x', country: 'x' } }), null);
});
test('sincroniza 4 museos y cuenta las piezas de cada uno', async t => {
  const make = (museum: object, n: number, p: string) => Array.from({ length: n }, (_, i) => ({ ...item, id: `${p}-${i}`, museum }));
  const items = [...make({ id: 'rietberg', name: 'Museum Rietberg', country: 'Suiza' }, 120, 'r'),
    ...make({ id: 'cleveland', name: 'Cleveland Museum of Art', country: 'Estados Unidos' }, 44, 'c'),
    ...make(mchapMuseum, 15, 'm')];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    const page = Number(new URL(url, 'http://localhost').searchParams.get('page'));
    return Response.json({ page, total: items.length, items: items.slice(100 * (page - 1), 100 * page) });
  });
  const live = await syncCatalog([], new AbortController().signal);
  assert.equal(live.length, 179);
  assert.equal(live.filter(a => a.museum.id === 'mchap').length, 15);
});

test('T-052: pide la página 1 y luego las demás a la vez, con limit=200', async t => {
  const items = Array.from({ length: 451 }, (_, i) => ({ ...item, id: 'par-' + i }));
  const starts: number[] = [];
  let inFlight = 0;
  let maxInFlight = 0;
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    const q = new URL(url, 'http://localhost').searchParams;
    const page = Number(q.get('page'));
    assert.equal(q.get('limit'), '200');
    starts.push(page);
    inFlight++; maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise(r => setTimeout(r, 10));
    inFlight--;
    return Response.json({ page, total: items.length, items: items.slice(200 * (page - 1), 200 * page) });
  });
  const live = await syncCatalog([], new AbortController().signal);
  assert.equal(live.length, 451);
  assert.deepEqual(starts[0], 1);
  assert.deepEqual([...starts].sort(), [1, 2, 3]);
  assert.equal(maxInFlight, 2); // 1 sola y luego 2 a la vez, no 3 en serie
  assert.deepEqual(live.map(a => a.id), items.map(a => a.id)); // el orden no cambia
});
test('T-052: si el servidor recorta el limit, sigue valiendo con páginas de tamaño uniforme', async t => {
  const items = Array.from({ length: 250 }, (_, i) => ({ ...item, id: 'cap-' + i }));
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    const page = Number(new URL(url, 'http://localhost').searchParams.get('page'));
    return Response.json({ page, total: items.length, items: items.slice(100 * (page - 1), 100 * page) });
  });
  assert.equal((await syncCatalog([], new AbortController().signal)).length, 250);
});
test('T-052: rechaza una página intermedia incompleta', async t => {
  const items = Array.from({ length: 450 }, (_, i) => ({ ...item, id: 'bad-' + i }));
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    const page = Number(new URL(url, 'http://localhost').searchParams.get('page'));
    const slice = items.slice(200 * (page - 1), 200 * page);
    return Response.json({ page, total: items.length, items: page === 2 ? slice.slice(1) : slice });
  });
  await assert.rejects(syncCatalog([], new AbortController().signal));
});
