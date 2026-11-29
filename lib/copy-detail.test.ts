import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DETAIL_COPY, inventoryTagLang, licenseStatementLang, museumPlaceLang } from './copy-detail.ts';
import { buildFirstPersonDetailChapters, buildTransparentCardData } from './detail-journey.ts';
import { buildNarrationScript } from './narration.ts';
import type { ArtworkObject } from './schema';

const objects: ArtworkObject[] = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf-8')
);

function walk(a: unknown, b: unknown, p: string, onLeaf: (p: string, es: unknown, en: unknown) => void) {
  if (a && typeof a === 'object') {
    assert.ok(b && typeof b === 'object', `${p}: EN no es objeto`);
    const ka = Object.keys(a as object).sort();
    const kb = Object.keys(b as object).sort();
    assert.deepEqual(kb, ka, `${p}: claves distintas entre es y en`);
    for (const k of ka) walk((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${p}.${k}`, onLeaf);
    return;
  }
  onLeaf(p, a, b);
}

test('copy-detail: es y en tienen las mismas claves y ningún EN vacío', () => {
  walk(DETAIL_COPY.es, DETAIL_COPY.en, 'copy', (p, es, en) => {
    assert.equal(typeof en, typeof es, `${p}: tipo distinto`);
    if (typeof en === 'string') assert.ok(en.trim().length > 0, `${p}: EN vacío`);
    if (typeof en === 'function') {
      const out = (en as (...a: string[]) => string)('A', 'B', 'C', 'D', 'E', 'F');
      assert.ok(typeof out === 'string' && out.trim().length > 0, `${p}: función EN vacía`);
    }
  });
});

test('capítulos y ficha: el ES conserva el literal y el EN no deja fechas a. C./d. C.', () => {
  const valdivia = objects.find((o) => o.id === 'rietberg-2025-614')!;
  const es = buildFirstPersonDetailChapters(valdivia);
  assert.equal(es[0].label, 'Origen');
  assert.match(es[0].firstPersonLine, /^Nací en /);
  const en = buildFirstPersonDetailChapters(valdivia, 'en');
  assert.deepEqual(en.map((c) => c.label), ['Origin', 'Journey', 'Museum', 'Today']);
  assert.match(en[0].firstPersonLine, /^I was born in /);
  assert.doesNotMatch(en[0].firstPersonLine, /a\. C\.|d\. C\./);

  const cardEs = buildTransparentCardData(valdivia);
  const cardEn = buildTransparentCardData(valdivia, 'en');
  assert.equal(cardEs.redactions.length, cardEn.redactions.length);
  assert.ok(cardEn.redactions.some((r) => r.stamp === 'CORREGIDO' && /BCE/.test(r.reason)));
  assert.equal(cardEn.known[0].label, 'Catalogue title (ES)');
  assert.equal(DETAIL_COPY.en.card.stamps.CORREGIDO, 'CORRECTED');
});

test('todas las obras generan capítulos y ficha en EN sin vacíos ni españoles de interfaz', () => {
  for (const o of objects) {
    for (const ch of buildFirstPersonDetailChapters(o, 'en')) {
      assert.ok(ch.label && ch.heading && ch.firstPersonLine && ch.meta, `${o.id}: capítulo vacío`);
      assert.doesNotMatch(ch.firstPersonLine, /\b(Nací|Crucé|Ingresé|Hoy circulo|Mi rastro)\b/);
    }
    const card = buildTransparentCardData(o, 'en');
    for (const f of card.known) assert.ok(f.label && f.value, `${o.id}: campo vacío`);
    for (const r of card.redactions) assert.doesNotMatch(r.reason, /\b(Omitidas|Aún|Solo consta)\b/);
  }
});

test('atribución y museo con idioma', () => {
  const cle = objects.find((o) => o.museum.id === 'cleveland')!;
  assert.equal(inventoryTagLang({ inventory_number: '' }, 'en'), 'Inventory number not published');
  assert.equal(inventoryTagLang({ inventory_number: '12.3' }, 'en'), 'Inv. 12.3');
  assert.match(licenseStatementLang({ license: 'CC0 1.0', credits: 'x' }, 'en'), /public domain/);
  assert.match(licenseStatementLang({ license: 'CC BY 3.0', credits: '' }, 'en'), /credit: the author/);
  assert.equal(museumPlaceLang({ id: 'rietberg', country: 'Suiza' }, 'en'), 'Zurich, Switzerland');
  assert.equal(museumPlaceLang({ id: 'rietberg', country: 'Suiza' }, 'es'), 'Zúrich, Suiza');
  assert.equal(museumPlaceLang(cle.museum, 'en'), 'Cleveland, United States');
});

test('narración EN usa BCE/CE', () => {
  const art = { ...objects[0], date_label: '2300 a. C.' };
  assert.match(buildNarrationScript(art, 'en'), /Dated 2300 BCE\./);
});

import { journeyArrivalPlace } from './copy-detail.ts';

test('T-059 sello de llegada: museo y ciudad sin repetir la ciudad del nombre oficial', () => {
  const rietberg = { id: 'rietberg', name: 'Museum Rietberg, Zürich', country: 'Suiza' } as const;
  assert.equal(journeyArrivalPlace(rietberg, 'es'), 'Suiza');
  assert.equal(journeyArrivalPlace(rietberg, 'en'), 'Switzerland');
  const cleveland = { id: 'cleveland', name: 'Cleveland Museum of Art', country: 'Estados Unidos' } as const;
  assert.equal(journeyArrivalPlace(cleveland, 'es'), 'Cleveland, EE. UU.');
  const mchap = { id: 'mchap', name: 'Museo Chileno de Arte Precolombino', country: 'Chile' } as const;
  assert.equal(journeyArrivalPlace(mchap, 'es'), 'Santiago, Chile');
});

import { detailDescription, dimensionsLang, dimensionsMissing } from './copy-detail-data';
import { localizedTitle, translateEraSuffix } from './i18n-data';

test('Commons display-case record localises gaps without treating them as measurements', () => {
  const sculpture = {
    ...objects[0], title_es: 'Adornos de concha Spondylus', title_original_lang: 'es' as const,
    date_label: 'Fecha desconocida', dimensions: 'No publicadas en ficha Commons', culture: 'Cultura sin atribución',
  };
  assert.equal(localizedTitle(sculpture, 'en').text, 'Spondylus shell ornaments');
  assert.equal(translateEraSuffix(sculpture.date_label, 'en'), 'Date unknown');
  assert.ok(dimensionsMissing(sculpture.dimensions));
  assert.equal(dimensionsLang(sculpture.dimensions, 'en'), 'Not listed in the Commons record');
  assert.equal(dimensionsLang(sculpture.dimensions, 'es'), sculpture.dimensions);
  const readings = [buildFirstPersonDetailChapters(sculpture, 'en'), buildTransparentCardData(sculpture, 'en')];
  assert.doesNotMatch(JSON.stringify(readings), /Fecha desconocida|No publicadas|Cultura sin atribución/);
  assert.ok(objects.every(obj => detailDescription(obj, 'en')));
});
