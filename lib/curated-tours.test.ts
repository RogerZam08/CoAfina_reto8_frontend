import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { normalizeArtworkObject, type ArtworkObject } from './schema.ts';
import { resolveCuratedTours } from './curated-tours.ts';

const rawJson = fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf8');
const objects: ArtworkObject[] = JSON.parse(rawJson);

test('resolveCuratedTours produces 3 multi-museum tours with unique real stops and prioritizes mchap', () => {
  const mchapMock = normalizeArtworkObject({
    id: 'mchap-db-101',
    inventory_number: 'MCHAP-101',
    title_es: 'Chemamüll mapuche',
    culture: 'Mapuche',
    region: 'Andes',
    place_of_origin: 'Santiago / Araucanía, Chile',
    date_label: 'c. 1400 d. C.',
    date_start: 1400,
    date_end: 1600,
    era: 'Posclásico tardío',
    material: 'Madera tallada',
    source_url: 'https://commons.wikimedia.org/wiki/Category:Museo_Chileno_de_Arte_Precolombino',
    image_thumb_400: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/Chemamull.jpg/500px-Chemamull.jpg',
    image_full: 'https://upload.wikimedia.org/wikipedia/commons/3/34/Chemamull.jpg',
    museum: {
      id: 'mchap',
      name: 'Museo Chileno de Arte Precolombino',
      city: 'Santiago, Chile',
      country: 'Chile',
    },
  });
  assert.ok(mchapMock);

  const tours = resolveCuratedTours([...objects, mchapMock]);
  assert.equal(tours.length, 3);
  assert.equal(tours[0].stops[0].artwork.museum.id, 'mchap');

  for (const tour of tours) {
    assert.ok(tour.stops.length >= 4 && tour.stops.length <= 5);
    const ids = tour.stops.map((s) => s.artwork.id);
    assert.equal(new Set(ids).size, ids.length);
  }
});
