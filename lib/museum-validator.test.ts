import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildValidatorReportMarkdown,
  evaluateMuseumCollectionInput,
  validationTierLabel,
  parseCsvRfc4180,
  SAMPLE_MUSEUM_CSV,
  SAMPLE_MUSEUM_JSON,
} from './museum-validator.ts';

test('parseCsvRfc4180 parses quoted commas and CRLF rows cleanly', () => {
  const rows = parseCsvRfc4180(
    'inventory_number,title,place\r\n"M-1","Vasija, con asa","Santiago, Chile"\r\n'
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].inventory_number, 'M-1');
  assert.equal(rows[0].title, 'Vasija, con asa');
  assert.equal(rows[0].place, 'Santiago, Chile');
});

test('evaluateMuseumCollectionInput scores CSV and JSON samples across 5 pillars', () => {
  const csvRes = evaluateMuseumCollectionInput(SAMPLE_MUSEUM_CSV);
  assert.equal(csvRes.error, null);
  assert.ok(csvRes.report);
  assert.equal(csvRes.report.totalRecords, 3);
  assert.equal(csvRes.report.pillars.length, 5);
  assert.ok(csvRes.report.warnings.length > 0);
  assert.equal(csvRes.report.harmonizedRecords.length, 3);

  const jsonRes = evaluateMuseumCollectionInput(SAMPLE_MUSEUM_JSON);
  assert.equal(jsonRes.error, null);
  assert.ok(jsonRes.report);
  assert.equal(jsonRes.report.totalRecords, 2);
  assert.ok(['Plata', 'Oro', 'Bronce'].includes(jsonRes.report.tier));

  const md = buildValidatorReportMarkdown(csvRes.report, 'en');
  assert.ok(md.includes('5 Editorial Pillars'));
  assert.ok(md.includes(validationTierLabel(csvRes.report.tier, 'en')));
  assert.ok(buildValidatorReportMarkdown(csvRes.report).includes(csvRes.report.tier));
});

test('evaluateMuseumCollectionInput flags inverted BCE/CE dates cleanly', () => {
  const bad = evaluateMuseumCollectionInput(
    JSON.stringify([
      {
        inventory_number: 'R-1',
        title_es: 'Figura',
        date_start: 2000,
        date_end: -500,
        culture: 'Valdivia',
        region: 'Andes',
        source_url: 'https://example.org/1',
        image_thumb_400: 'https://example.org/1.jpg',
        license: 'CC0',
        material: 'Cerámica',
      },
    ])
  );
  assert.ok(bad.report);
  assert.ok(bad.report.warnings.some((w) => w.includes('date_start')));
});

test('parseCsvRfc4180 resists prototype pollution keys and rejects oversized payloads', () => {
  const polluted = parseCsvRfc4180(
    'inventory_number,__proto__,constructor,prototype,title\nINV-1,x,y,z,Pieza Segura\n'
  );
  assert.equal(polluted.length, 1);
  assert.equal(Object.getPrototypeOf(polluted[0]), null);
  assert.equal('constructor' in polluted[0], false);
  assert.equal('__proto__' in polluted[0], false);

  const huge = 'inventory_number,title\n' + 'x'.repeat(2 * 1024 * 1024 + 16);
  const res = evaluateMuseumCollectionInput(huge);
  assert.equal(res.report, null);
  assert.ok(res.error && /2 MB/.test(res.error));
});

test('evaluateMuseumCollectionInput localizes warnings and errors in English', () => {
  const es = evaluateMuseumCollectionInput('[{"title":"x"}]');
  const en = evaluateMuseumCollectionInput('[{"title":"x"}]', 'en');
  assert.ok(es.report && en.report);
  assert.ok(es.report.warnings[0].includes('falta'));
  assert.ok(en.report.warnings[0].includes('is missing'));
  assert.equal(evaluateMuseumCollectionInput('{"a":1}', 'en').error?.includes('must be an array'), true);
  assert.equal(validationTierLabel('Oro', 'en'), 'Gold');
  assert.equal(validationTierLabel('Oro'), 'Oro');
});

test('JSON validator blocks prototype pollution keys and unsafe external URLs', () => {
  const jsonPayload =
    '[{"__proto__":{"polluted":true},"constructor":"bad","prototype":"bad","inventory_number":"J-1","title_es":"Pieza","source_url":"javascript:alert(1)","image_thumb_400":"data:text/html,xss","license":"CC0","material":"Cerámica"}]';
  const res = evaluateMuseumCollectionInput(jsonPayload);
  assert.equal(res.error, null);
  assert.ok(res.report);
  assert.equal(({} as { polluted?: unknown }).polluted, undefined);
  assert.equal(res.report.harmonizedRecords[0].source_url, null);
  assert.equal(res.report.harmonizedRecords[0].image_thumb_400, null);
  assert.equal(res.report.pillars[0].passedCount, 0);
  assert.equal(res.report.pillars[3].passedCount, 0);
});
