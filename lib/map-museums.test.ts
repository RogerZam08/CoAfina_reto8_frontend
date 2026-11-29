import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema.ts';
import { filterMuseumArtworks, groupArtworksByMuseum } from '../src/routes/map-data.ts';

const rawJson = fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf8');
const objects: ArtworkObject[] = JSON.parse(rawJson);

test('groupArtworksByMuseum groups holdings cleanly by institution without duplicates', () => {
  const groups = groupArtworksByMuseum(objects);
  assert.ok(groups.length >= 2 && groups.length <= 3);

  const ids = groups.map((g) => g.id);
  assert.equal(new Set(ids).size, groups.length);

  const totalCount = groups.reduce((acc, g) => acc + g.count, 0);
  assert.equal(totalCount, objects.length);

  for (const g of groups) {
    assert.ok(g.name.length > 0);
    assert.ok(g.locationLabel.length > 0);
    assert.ok(g.xPct > 0 && g.yPct > 0);
    assert.equal(g.artworks.length, g.count);
  }
});

test('filterMuseumArtworks filters cleanly by query and region without mutating input', () => {
  const groups = groupArtworksByMuseum(objects);
  const rietberg = groups.find((g) => g.id === 'rietberg');
  assert.ok(rietberg);

  const originalLen = rietberg.artworks.length;
  const valdivia = filterMuseumArtworks(rietberg.artworks, 'Valdivia');
  assert.ok(valdivia.length >= 2);
  assert.ok(valdivia.every((a) => `${a.culture} ${a.title_es}`.toLowerCase().includes('valdivia')));

  const andesOnly = filterMuseumArtworks(rietberg.artworks, '', 'Andes');
  assert.ok(andesOnly.length > 0);
  assert.ok(andesOnly.every((a) => a.region === 'Andes'));

  const combined = filterMuseumArtworks(rietberg.artworks, 'Inca', 'Mesoamérica');
  assert.equal(combined.length, 0);
  assert.equal(rietberg.artworks.length, originalLen);
});

test('groupArtworksByMuseum includes 4th Latin American museum mchap cleanly when present', () => {
  const rawObjects = fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf8');
  const parsed: ArtworkObject[] = JSON.parse(rawObjects);
  const bmaItem: ArtworkObject = {
    ...parsed[0],
    id: 'bma-db-1',
    inventory_number: 'BMA-1',
    museum: {
      id: 'birmingham',
      name: 'Birmingham Museum of Art',
      city: 'Birmingham, EE. UU.',
      country: 'Estados Unidos',
    },
    ingestion_channel: 'commons_only',
  };
  const mchapItem: ArtworkObject = {
    ...parsed[0],
    id: 'mchap-db-1',
    inventory_number: 'MCHAP-1',
    culture: 'Mapuche',
    museum: {
      id: 'mchap',
      name: 'Museo Chileno de Arte Precolombino',
      city: 'Santiago, Chile',
      country: 'Chile',
    },
    ingestion_channel: 'commons_only',
  };

  const groups = groupArtworksByMuseum([...parsed, bmaItem, mchapItem]);
  assert.equal(groups.length, 4);
  const mchapGroup = groups.find((g) => g.id === 'mchap');
  assert.ok(mchapGroup);
  assert.equal(mchapGroup.count, 1);
  assert.equal(mchapGroup.geo.lat, -33.4389);
});
