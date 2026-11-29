import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATLAS_VIEWBOX,
  atlasArc,
  atlasCounts,
  atlasIndex,
  atlasMuseums,
  atlasRegionOf,
  parseAtlasRegion,
  projectLatLon,
  referencePoints,
  regionTotal,
} from './atlas';
import { mapApiArtwork } from './api';
import curated from '../data/objects.json';
import type { ArtworkObject, RegionName } from './schema';

type Mini = Pick<ArtworkObject, 'region' | 'museum' | 'title_es' | 'coordinates'>;
const museum = (id: string, name = id, country = 'X') => ({ id, name, country }) as ArtworkObject['museum'];
const piece = (region: RegionName, m: string, title: string, coordinates: Mini['coordinates'] = null): Mini => ({
  region, museum: museum(m), title_es: title, coordinates,
});

const sample: Mini[] = [
  piece('Andes', 'rietberg', 'Tejido', { lat: -12, lon: -77 }),
  piece('Andes', 'rietberg', 'Botella', { lat: -12, lon: -77 }),
  piece('Andes', 'mchap', 'Keru', { lat: -16, lon: -68 }),
  piece('Mesoamérica', 'cleveland', 'Vaso', { lat: 17, lon: -91 }),
  piece('Región por definir', 'rietberg', 'Figura'),
  piece('Región por definir', 'birmingham', 'Cuenco'),
];

test('la región sin valor conocido cae en «Origen sin registrar», nunca se descarta', () => {
  assert.equal(atlasRegionOf({ region: 'Región por definir' }), 'sin-registro');
  assert.equal(atlasRegionOf({ region: 'Amazonía' }), 'amazonia');
  const counts = atlasCounts(sample);
  const total = Object.keys(counts).reduce((n, r) => n + regionTotal(counts, r as never), 0);
  assert.equal(total, sample.length);
  assert.equal(regionTotal(counts, 'sin-registro'), 2);
});

test('recuentos por región y museo, también para un museo nuevo', () => {
  const counts = atlasCounts(sample);
  assert.equal(regionTotal(counts, 'andes'), 3);
  assert.equal(regionTotal(counts, 'andes', 'mchap'), 1);
  assert.equal(regionTotal(counts, 'andes', 'cleveland'), 0);
  assert.equal(regionTotal(counts, 'caribe'), 0);
});

test('los museos salen del catálogo; Santiago va en la carta y el resto fuera de escala', () => {
  const list = atlasMuseums([...sample, { museum: museum('museo-nuevo', 'Museo nuevo', 'Perú') }]);
  assert.deepEqual(list.map((m) => m.id), ['rietberg', 'birmingham', 'cleveland', 'mchap', 'museo-nuevo']);
  const mchap = list.find((m) => m.id === 'mchap')!;
  assert.equal(mchap.offScale, false);
  assert.equal(mchap.city, 'Santiago de Chile');
  const [x, y] = mchap.seat;
  assert.ok(x > ATLAS_VIEWBOX.x && x < ATLAS_VIEWBOX.x + ATLAS_VIEWBOX.width);
  assert.ok(y > ATLAS_VIEWBOX.y && y < ATLAS_VIEWBOX.y + ATLAS_VIEWBOX.height);
  const off = list.filter((m) => m.offScale);
  assert.equal(off.length, 4);
  assert.equal(list.find((m) => m.id === 'museo-nuevo')!.city, 'Perú');
  // Columna fuera de escala sin cuadros solapados.
  const ys = off.map((m) => m.seat[1]);
  for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] >= 60);
  // En móvil el recuadro de sedes lejanas no baja hasta la costa de Brasil (y ≈ 268 en x 494).
  const compact = atlasMuseums(sample, 'compact').filter((m) => m.offScale).map((m) => m.seat[1]);
  assert.ok(Math.max(...compact) <= 274);
  for (let i = 1; i < compact.length; i++) assert.ok(compact[i] - compact[i - 1] >= 40);
});

test('los puntos de referencia no se repiten y cuentan las piezas sin coordenadas', () => {
  const andes = referencePoints(sample, 'andes');
  assert.equal(andes.points.length, 2);
  assert.equal(andes.withoutCoords, 0);
  assert.deepEqual(referencePoints(sample, 'andes', 'mchap').points, [projectLatLon(-16, -68)]);
  const none = referencePoints(sample, 'sin-registro');
  assert.equal(none.points.length, 0);
  assert.equal(none.withoutCoords, 2);
});

test('el índice filtra por región y museo y ordena por título', () => {
  assert.deepEqual(atlasIndex(sample, 'andes').map((o) => o.title_es), ['Botella', 'Keru', 'Tejido']);
  assert.deepEqual(atlasIndex(sample, 'andes', 'rietberg').map((o) => o.title_es), ['Botella', 'Tejido']);
  assert.deepEqual(atlasIndex(sample, 'sin-registro', 'cleveland'), []);
});

test('la región de la URL se valida y el arco es una curva finita', () => {
  assert.equal(parseAtlasRegion('caribe'), 'caribe');
  assert.equal(parseAtlasRegion('<script>'), 'andes');
  assert.equal(parseAtlasRegion(null), 'andes');
  assert.equal(parseAtlasRegion('Mesoamérica'), 'mesoamerica');
  assert.equal(parseAtlasRegion('Región por definir'), 'sin-registro');
  assert.match(atlasArc([346, 316], [730, 150]), /^M346 316 Q[\d.-]+ [\d.-]+ 730 150$/);
  // Hacia el sur (Santiago) se arquea hacia el Pacífico (oeste).
  const [, cx] = atlasArc([346, 316], [372, 531]).match(/Q([\d.-]+)/)!;
  assert.ok(Number(cx) < 346);
});

test('el adaptador conserva el punto de referencia de la API y rechaza valores rotos', () => {
  const item = curated.find((a) => a.inventory_number === '2025.614')!;
  assert.deepEqual(mapApiArtwork({ ...item, coordinates: { lat: -2.2, lon: -80.9 } })?.coordinates, { lat: -2.2, lon: -80.9 });
  assert.equal(mapApiArtwork({ ...item, coordinates: { lat: 'x', lon: 3 } })?.coordinates, null);
  assert.equal(mapApiArtwork({ ...item })?.coordinates, null);
});
