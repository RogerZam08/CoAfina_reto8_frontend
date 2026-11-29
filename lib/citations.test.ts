import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema.ts';
import {
  buildApaCitation,
  buildBibtexCitation,
  buildNarrationScript,
  buildWikidataUrl,
  buildWikimediaAttribution,
} from './citations.ts';

const rawJson = fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf8');
const objects: ArtworkObject[] = JSON.parse(rawJson);

test('citation builders format APA, BibTeX, Wikimedia attribution, and Wikidata URLs cleanly', () => {
  const sample = objects.find((o) => Boolean(o.wikidata_qid)) ?? objects[0];
  assert.ok(sample);

  const apa = buildApaCitation(sample, 'es');
  assert.ok(apa.includes(sample.inventory_number));
  assert.ok(apa.includes(sample.source_url));

  const bib = buildBibtexCitation(sample);
  assert.ok(bib.startsWith('@misc{amatohtli_'));
  assert.ok(bib.includes(sample.inventory_number));

  const wiki = buildWikimediaAttribution(sample, 'en');
  assert.ok(wiki.includes(sample.license));

  const qidUrl = buildWikidataUrl(sample);
  if (sample.wikidata_qid) {
    assert.equal(qidUrl, `https://www.wikidata.org/wiki/${encodeURIComponent(sample.wikidata_qid)}`);
  }
});

test('buildNarrationScript incorporates indigenous names when available in ES and EN', () => {
  const sample = objects[0];
  const esScript = buildNarrationScript(sample, 'es', [{ idioma: 'qu', contenido: 'Chumpi' }]);
  assert.ok(esScript.includes('Chumpi'));
  assert.ok(esScript.includes(sample.inventory_number));

  const enScript = buildNarrationScript(sample, 'en', [{ idioma: 'nah', contenido: 'Tonatiuh' }]);
  assert.ok(enScript.includes('Recorded indigenous name: Tonatiuh'));
});
