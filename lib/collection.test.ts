import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  isValidArtworkObject,
  DEFAULT_FILTERS,
  normalizeArtworkObject,
  normalizeRegionName,
  type ArtworkObject,
} from './schema.ts';
import { isUntranslatedGermanTitle, translateGermanTitle } from './dictionary.ts';
import { classifyEra, formatDateRange, groupObjectsByEra } from './dates.ts';
import {
  answerFromCollectionData,
  extractFacets,
  filterAndPaginateCollection,
  getMaterialCategory,
  getRelatedObjects,
  PAGE_SIZE,
} from './collection.ts';

const rawJson = fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf8');
const objects: ArtworkObject[] = JSON.parse(rawJson);

test('dataset contains 12-20 valid harmonised objects from two museums', () => {
  assert.ok(objects.length >= 12 && objects.length <= 20, `Expected 12-20 objects, got ${objects.length}`);
  for (const obj of objects) {
    assert.equal(isValidArtworkObject(obj), true, `Invalid object schema: ${obj.id}`);
    assert.equal(
      isUntranslatedGermanTitle(obj.title_es),
      false,
      `Untranslated German main title found on ${obj.id}: ${obj.title_es}`
    );
  }

  const museumIds = new Set(objects.map((o) => o.museum.id));
  assert.ok(museumIds.has('rietberg'), 'Missing Museum Rietberg objects');
  assert.ok(museumIds.has('cleveland'), 'Missing Cleveland Museum of Art objects');
});

test('non-pre-Columbian Kuba cup (2025.336) is excluded', () => {
  const kuba = objects.find(
    (o) => o.inventory_number === '2025.336' || o.title_es.toLowerCase().includes('kuba')
  );
  assert.equal(kuba, undefined);
});

test('Valdivia figures (2025.614 & 2025.616) have corrected negative BC dates and never appear in Siglo 21', () => {
  const valdivia = objects.filter((o) => o.culture === 'Valdivia');
  assert.equal(valdivia.length, 2);
  for (const item of valdivia) {
    assert.equal(item.date_start, -2300);
    assert.equal(item.date_end, -2000);
    assert.equal(classifyEra(item), 'formativo-temprano');
    assert.equal(formatDateRange(item.date_start, item.date_end), '2300 – 2000 a. C.');
  }
});

test('date-range helpers handle BC, AD, mixed, and unknown dates honestly', () => {
  assert.equal(formatDateRange(-700, 1), '700 a. C. – 1 d. C.');
  assert.equal(formatDateRange(1000, 1470), '1000 – 1470 d. C.');
  assert.equal(formatDateRange(null, null), 'Fecha desconocida');
  assert.equal(classifyEra({ date_start: null, date_end: null, era: '' }), 'fecha-desconocida');
});

test('DE->ES dictionary translates repeated German catalogue terms', () => {
  assert.equal(translateGermanTitle('Figur'), 'Figura');
  assert.equal(translateGermanTitle('Gürtel'), 'Cinturón / faja');
  assert.equal(translateGermanTitle('Schale', 'Purépecha'), 'Cuenco (Purépecha)');
});

test('region counts and collection filtering work accurately', () => {
  const facets = extractFacets(objects);
  const totalAcrossRegions = facets.regions.reduce((sum, r) => sum + r.count, 0);
  assert.equal(totalAcrossRegions, objects.length);

  const andesResult = filterAndPaginateCollection(
    objects,
    { ...DEFAULT_FILTERS, region: 'Andes' },
    new Set()
  );
  assert.ok(andesResult.totalFiltered > 0);
  assert.ok(andesResult.items.every((o) => o.region === 'Andes'));
  assert.ok(andesResult.items.length <= PAGE_SIZE);

  const clevelandOnly = filterAndPaginateCollection(
    objects,
    { ...DEFAULT_FILTERS, museum: 'cleveland' },
    new Set()
  );
  assert.equal(clevelandOnly.totalFiltered, 6);
  assert.ok(clevelandOnly.items.every((o) => o.museum.id === 'cleveland'));
});

test('timeline groups include Fecha desconocida at the end and no Posclásico 1600-2000', () => {
  const groups = groupObjectsByEra(objects);
  assert.equal(groups[groups.length - 1].era.id, 'fecha-desconocida');
  for (const g of groups) {
    assert.ok(!g.era.rangeLabel.includes('1600'), `Invalid historical era label: ${g.era.rangeLabel}`);
    assert.ok(!g.era.rangeLabel.includes('2000 d. C.'), `Invalid era label: ${g.era.rangeLabel}`);
  }
});

test('related objects exclude target and return real matches', () => {
  const target = objects[0];
  const related = getRelatedObjects(target, objects, 4);
  assert.ok(related.length > 0);
  assert.ok(related.every((r) => r.id !== target.id));
});

test('deterministic guide answers from data and refuses to invent facts', () => {
  const mayaReply = answerFromCollectionData('¿Qué obras maya tienen?', objects);
  assert.ok(mayaReply.matchedObjects.length >= 3);
  assert.ok(mayaReply.answer.includes('Maya'));

  const unknownReply = answerFromCollectionData('¿Cuánto costó el seguro de transporte en 1984?', objects);
  assert.equal(unknownReply.matchedObjects.length, 0);
  assert.ok(unknownReply.answer.includes('No lo sé a partir de estos datos'));

  const kubaReply = answerFromCollectionData('¿Dónde está la copa Kuba 2025.336?', objects);
  assert.ok(kubaReply.answer.includes('excluida'));
});


test('yearMin, yearMax, and onlyUndated filters + facets extract cleanly', () => {
  const facets = extractFacets(objects);
  assert.ok(facets.yearRange.min <= -2000);
  assert.ok(facets.yearRange.max >= 1400);
  assert.ok(facets.undatedCount >= 0);

  const bceOnly = filterAndPaginateCollection(
    objects,
    { ...DEFAULT_FILTERS, yearMin: -2500, yearMax: -1000 },
    new Set()
  );
  assert.ok(bceOnly.totalFiltered >= 2);
  for (const item of bceOnly.items) {
    assert.ok(item.date_start !== null || item.date_end !== null);
  }

  const undated = filterAndPaginateCollection(
    objects,
    { ...DEFAULT_FILTERS, onlyUndated: true },
    new Set()
  );
  assert.equal(undated.totalFiltered, facets.undatedCount);
  assert.ok(undated.items.every((o) => o.date_start === null && o.date_end === null));
});

test('deterministic guide supports English responses honestly', () => {
  const enReply = answerFromCollectionData('Which Maya works exist?', objects, 'en');
  assert.ok(enReply.matchedObjects.length >= 3);
  assert.ok(enReply.answer.includes('Found'));

  const amazonReply = answerFromCollectionData('Why no Amazonia?', objects, 'en');
  assert.equal(amazonReply.matchedObjects.length, 0);
  assert.ok(amazonReply.answer.includes('Amazonian'));
});

test('EN region and material normalization preserve exact macro region counts', () => {
  assert.equal(normalizeRegionName('Mesoamerica'), 'Mesoamérica');
  assert.equal(normalizeRegionName('Caribbean'), 'Caribe');
  assert.equal(normalizeRegionName('Amazonia'), 'Amazonía');
  assert.equal(normalizeRegionName('Andes'), 'Andes');
  assert.equal(normalizeRegionName('Region pending attribution'), 'Región por definir');

  const enArtwork = normalizeArtworkObject({
    id: 'en-norm-test',
    inventory_number: 'EN-1',
    title: 'Ceramic Figurine',
    region: 'Mesoamerica',
    material: 'Fired clay',
    source_url: 'https://example.org/en-1',
    image_thumb_400: 'https://example.org/t.jpg',
    image_full: 'https://example.org/f.jpg',
    museum: { id: 'rietberg', name: 'Museum Rietberg' },
  });
  assert.ok(enArtwork);
  assert.equal(enArtwork.region, 'Mesoamérica');

  assert.equal(getMaterialCategory('Fired clay'), 'Cerámica y arcilla');
  assert.equal(getMaterialCategory('Limestone'), 'Piedra');
  assert.equal(getMaterialCategory('Gold'), 'Oro y metalurgia');
  assert.equal(getMaterialCategory('Natural fiber'), 'Textil');
  assert.equal(getMaterialCategory('Bone'), 'Hueso tallado');
});
