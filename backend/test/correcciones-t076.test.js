'use strict';

process.env.NODE_ENV = 'test';
delete process.env.DB_HOST;

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { planificar, aplicarSnapshot } = require('../scripts/aplicar-correcciones');
const { parseYearRange, parseWikidataQS, normLicense, sampleIds, expectedRegion } = require('../scripts/verificar-muestra');
const { buildFallbackMchap } = require('../scripts/sync-mchap');

const SNAPSHOT = path.resolve(__dirname, '../data/catalog-snapshot.json');
const { correcciones } = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/correcciones-t076.json'), 'utf8'));
const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
const porId = new Map(snapshot.artworks.map((a) => [a.id, a]));

test('el snapshot ya trae las correcciones de T-076, cada una con fuente citada', () => {
  assert.equal(correcciones.length, 13);
  for (const c of correcciones) {
    assert.ok(c.fuente && c.fuente_url.startsWith('https://'), `${c.id} sin fuente`);
    const obra = porId.get(c.id);
    assert.ok(obra, `${c.id} no está en el snapshot`);
    for (const [campo, valor] of Object.entries(c.despues)) assert.equal(obra[campo], valor, `${c.id}.${campo}`);
    if (c.despues.date_start != null) {
      assert.ok(!obra.metadata_gaps.includes('fecha_rango'), `${c.id} sigue marcada sin fecha`);
      assert.notEqual(obra.era, 'Fecha desconocida');
    }
  }
});

test('fechas a. C. del espejo Chavín del MCHAP: signo negativo y era preclásica', () => {
  const espejo = porId.get('mchap-64396246');
  assert.deepEqual([espejo.date_start, espejo.date_end], [-1000, -400]);
  assert.equal(espejo.era, 'Preclásico y Formativo tardío');
});

test('Rietberg: fechas que cortaban la etiqueta o cambiaban el signo, y culturas que Wikidata aporta', () => {
  for (const id of ['rietberg-2025-926', 'rietberg-2025-927']) assert.deepEqual([porId.get(id).date_start, porId.get(id).date_end], [1350, 1521], id);
  for (const id of ['rietberg-2025-1225', 'rietberg-2025-1402']) {
    const obra = porId.get(id);
    assert.deepEqual([obra.date_start, obra.date_end, obra.date_label], [100, 800, '100–800 d. C.'], id);
    assert.ok(obra.date_start > 0, 'la cultura Moche no es a. C.');
  }
  assert.equal(porId.get('rietberg-2025-267').culture, 'Cultura Valdivia');
  assert.equal(porId.get('rietberg-2025-921').culture, 'Cultura Sicán');
  assert.equal(porId.get('rietberg-2025-728').culture, 'Michoacán');
  assert.ok(!porId.get('rietberg-2025-921').metadata_gaps.includes('cultura'));
});

test('lo que la fuente no trae sigue ausente: Quipu, Litos y Spondylus del MCHAP', () => {
  for (const id of ['mchap-157389315', 'mchap-157389008', 'mchap-64396145']) {
    const obra = porId.get(id);
    assert.equal(obra.date_start, null, id);
    assert.equal(obra.region, 'Región por definir', id);
    assert.match(obra.culture, /sin atribuci/i, id);
  }
});

test('planificar solo cambia lo que hoy vale `antes` y es idempotente', () => {
  const entrada = { antes: { a: null, b: 'x' }, despues: { a: 1, b: 'y' } };
  assert.deepEqual(planificar({ a: null, b: 'x' }, entrada), { cambios: { a: 1, b: 'y' }, saltados: [] });
  assert.deepEqual(planificar({ a: 1, b: 'y' }, entrada), { cambios: {}, saltados: [] });
  const editado = planificar({ a: null, b: 'editado' }, entrada);
  assert.deepEqual(editado.cambios, { a: 1 });
  assert.equal(editado.saltados.length, 1);
});

test('aplicarSnapshot repara un snapshot sin corregir y una segunda pasada no cambia nada', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 't076-'));
  const tmp = path.join(dir, 'snapshot.json');
  const viejo = JSON.parse(JSON.stringify(snapshot));
  for (const c of correcciones) Object.assign(viejo.artworks.find((a) => a.id === c.id), c.antes);
  fs.writeFileSync(tmp, JSON.stringify(viejo));
  const primera = aplicarSnapshot(correcciones, { snapshotPath: tmp });
  assert.ok(primera.every((r) => Object.keys(r.cambios).length > 0 && r.saltados.length === 0));
  const segunda = aplicarSnapshot(correcciones, { snapshotPath: tmp });
  assert.ok(segunda.every((r) => Object.keys(r.cambios).length === 0));
  const reparado = JSON.parse(fs.readFileSync(tmp, 'utf8')).artworks.find((a) => a.id === 'rietberg-2025-921');
  assert.equal(reparado.era, 'Posclásico e Intermedio tardío');
  assert.ok(!reparado.metadata_gaps.includes('fecha_rango') && !reparado.metadata_gaps.includes('wikidata_qid'));
  fs.rmSync(dir, { recursive: true });
});

test('la ingesta del MCHAP conserva las fechas de la ficha de Commons', () => {
  const items = buildFallbackMchap();
  const vaso = items.find((i) => i.inventory_number === '0414');
  assert.deepEqual([vaso.date_start, vaso.date_end, vaso.date_label], [600, 900, '600–900 d. C.']);
  const espejo = items.find((i) => /Espejo de antracita/.test(i.title_es));
  assert.deepEqual([espejo.date_start, espejo.date_end], [-1000, -400]);
});

test('verificar-muestra: fechas de Commons y de Wikidata (signo a. C. incluido)', () => {
  assert.deepEqual(pick(parseYearRange('entre los años 600 y 900 d. C.')), [600, 900]);
  assert.deepEqual(pick(parseYearRange('Culture Chavin (1000AJC-400AJC)')), [-1000, -400]);
  assert.deepEqual(pick(parseYearRange('c. 900 to 1200 CE')), [900, 1200]);
  assert.deepEqual(pick(parseYearRange('200 BC – 750 AD')), [-200, 750]);
  assert.equal(parseYearRange('Quipu Museo chileno de Arte Precolombino'), null);
  const qs = parseWikidataQS('date QS:P,-0500-00-00T00:00:00Z/6,P1319,-0900-00-00T00:00:00Z/9,P1326,-0200-00-00T00:00:00Z/9');
  assert.deepEqual([qs.start, qs.end], [-900, -200]);
});

test('verificar-muestra: muestra reproducible, licencias y regiones', () => {
  const ids = Array.from({ length: 200 }, (_, i) => `x${i}`);
  assert.deepEqual(sampleIds(ids, 40, 76), sampleIds([...ids].reverse(), 40, 76));
  assert.equal(sampleIds(ids, 40, 76).length, 40);
  assert.notDeepEqual(sampleIds(ids, 40, 76), sampleIds(ids, 40, 77));
  assert.equal(normLicense('CC BY-SA 4.0'), normLicense('cc-by-sa 4.0'));
  assert.equal(normLicense('CC0 1.0 Universal'), 'CC0');
  assert.deepEqual(expectedRegion('Panama, Conte style'), ['Istmo']);
  assert.deepEqual(expectedRegion('Central Andes, Wari style'), ['Andes']);
});

function pick(r) { return [r.start, r.end]; }
