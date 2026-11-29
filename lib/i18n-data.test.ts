import test from 'node:test';
import assert from 'node:assert/strict';
import {
  descriptionLangNote,
  formatDateRangeLang,
  formatYearLang,
  localizedTitle,
  translateCountry,
  translateEraName,
  translateEraSuffix,
  translateMaterial,
  translateObjectType,
} from './i18n-data.ts';
import { formatDateRange, formatYear } from './dates.ts';

test('fechas: a. C./d. C. pasan a BCE/CE en EN y el ES no cambia', () => {
  assert.equal(formatYearLang(-2300, 'en'), '2300 BCE');
  assert.equal(formatYearLang(795, 'en'), '795 CE');
  assert.equal(formatYearLang(-2300, 'es'), formatYear(-2300));
  assert.equal(formatDateRangeLang(-2300, -2000, 'en'), '2300 – 2000 BCE');
  assert.equal(formatDateRangeLang(900, 1470, 'en'), '900 – 1470 CE');
  assert.equal(formatDateRangeLang(-200, 600, 'en'), '200 BCE – 600 CE');
  assert.equal(formatDateRangeLang(-200, 600, 'es'), formatDateRange(-200, 600));
  assert.equal(formatDateRangeLang(null, null, 'en'), 'Date unknown');
  assert.equal(formatDateRangeLang(null, 5, 'es'), 'Fecha desconocida');
});

test('etiquetas de fecha libres: solo cambia el sufijo de era', () => {
  assert.equal(translateEraSuffix('c. 795 d. C. (750–850)', 'en'), 'c. 795 CE (750–850)');
  assert.equal(translateEraSuffix('1200 a. C. – 200 d. C.', 'en'), '1200 BCE – 200 CE');
  // T-57: etiquetas que el museo publica en inglés se localizan en ES
  assert.equal(translateEraSuffix('c. 900–300 BCE', 'es'), 'c. 900–300 a. C.');
  assert.equal(translateEraSuffix('c. 600–900 CE', 'es'), 'c. 600–900 d. C.');
  assert.equal(translateEraSuffix('500 B.C.–A.D. 200', 'es'), '500 a. C.–d. C. 200');
  assert.equal(translateEraSuffix('Ceramic, CE 700', 'es'), 'Ceramic, d. C. 700');
  assert.equal(translateEraSuffix('900–1492', 'en'), '900–1492');
  assert.equal(translateEraSuffix('c. 795 d. C.', 'es'), 'c. 795 d. C.');
});

test('vocabulario controlado: épocas, tipos, países y materiales', () => {
  assert.equal(translateEraName('Intermedio temprano', 'en'), 'Early Intermediate');
  assert.equal(translateEraName('Clásico tardío', 'es'), 'Clásico tardío');
  assert.equal(translateObjectType('Textil', 'en'), 'Textile');
  assert.equal(translateObjectType('Metalwork', 'en'), 'Metalwork');
  assert.equal(translateCountry('Estados Unidos', 'en'), 'United States');
  assert.equal(translateCountry('Atlantis', 'en'), 'Atlantis');
  assert.equal(translateMaterial('fibra natural, tejida', 'en'), 'natural fiber, woven');
  assert.equal(translateMaterial('cast gold', 'en'), 'cast gold');
  assert.equal(translateMaterial('piedra, tallada', 'es'), 'piedra, tallada');
});

test('títulos: EN usa el original en inglés; si no, el español con marca', () => {
  const en = { title_es: 'Espátula ritual taína', title_original: 'Spatula', title_original_lang: 'en' as const };
  const de = { title_es: 'Figura sedente', title_original: 'Sitzende Figur', title_original_lang: 'de' as const };
  assert.deepEqual(localizedTitle(en, 'en'), { text: 'Spatula', spanishFallback: false });
  assert.deepEqual(localizedTitle(de, 'en'), { text: 'Figura sedente', spanishFallback: true });
  assert.deepEqual(localizedTitle(de, 'es'), { text: 'Figura sedente', spanishFallback: false });
});

test('descripción: nota solo en EN', () => {
  assert.equal(descriptionLangNote('en'), 'Description available in Spanish');
  assert.equal(descriptionLangNote('es'), null);
});

import { ERAS } from './dates.ts';
import { localizedEra } from './i18n-data.ts';

test('épocas: cada ERA tiene etiqueta, rango y resumen en EN, con BCE/CE', () => {
  for (const era of ERAS) {
    const en = localizedEra(era, 'en');
    assert.ok(en.label && en.rangeLabel && en.summary);
    assert.equal(/a\. C\.|d\. C\./.test(en.rangeLabel), false);
    assert.notEqual(en.summary, era.summary);
    assert.deepEqual(localizedEra(era, 'es').label, era.label);
  }
  assert.equal(localizedEra(ERAS[1], 'en').rangeLabel, '1200 BCE – 200 CE');
});

import { translateCity } from './i18n-data.ts';

test('ciudades: Zúrich → Zurich en EN; el resto igual', () => {
  assert.equal(translateCity('Zúrich', 'en'), 'Zurich');
  assert.equal(translateCity('Zúrich', 'es'), 'Zúrich');
  assert.equal(translateCity('Cleveland', 'en'), 'Cleveland');
});

import { translateCulture } from './i18n-data.ts';

test('cultura: fórmulas del catálogo en EN; nombres propios intactos', () => {
  assert.equal(translateCulture('Cultura sin atribución', 'en'), 'Unattributed culture');
  assert.equal(translateCulture('Cultura Valdivia', 'en'), 'Valdivia culture');
  assert.equal(translateCulture('Taíno', 'en'), 'Taíno');
  assert.equal(translateCulture('Cultura Valdivia', 'es'), 'Cultura Valdivia');
  assert.equal(translateCulture('Panamá Precolombino', 'en'), 'Pre-Columbian Panama');
  assert.equal(translateCulture('Panamá Precolombino', 'es'), 'Panamá Precolombino');
  assert.equal(translateCulture('Periodo Intermedio Tardío', 'en'), 'Late Intermediate Period');
  assert.equal(translateCulture('Andes Centrales', 'en'), 'Central Andes');
  assert.equal(translateCulture('Vertiente Atlántica', 'en'), 'Atlantic Watershed');
  assert.equal(translateCulture('Estilo Tuxcacuesco-Autlán', 'en'), 'Tuxcacuesco-Autlán style');
  assert.equal(translateCulture('Policromo Papagayo', 'en'), 'Papagayo Polychrome');
});
