#!/usr/bin/env node
'use strict';

/**
 * Verificación por muestreo del catálogo frente a las fuentes primarias (T-076).
 *
 * Qué hace
 *  1. Elige una muestra reproducible (semilla fija) de `data/catalog-snapshot.json`:
 *     N piezas por museo (por defecto 40; Birmingham y MCHAP entran enteros) + las 19 curadas de `../data/objects.json`.
 *  2. Compara 7 campos (título, cultura, fecha, región, inventario, enlace, licencia) con la fuente primaria:
 *       Cleveland   → Open Access API (https://openaccess-api.clevelandart.org)
 *       Rietberg    → ficha del archivo en Wikimedia Commons (plantilla Art photo, que incrusta los datos de Wikidata:
 *                     título alemán, fecha P571/P1319/P1326, lugar de creación, colección, enlace rietberg.ch) + licencia
 *       Birmingham  → ficha del archivo en Wikimedia Commons ({{Artwork}}: descripción, fecha, licencia) + artsbma.org
 *       MCHAP       → ficha del archivo en Wikimedia Commons (descripción, categorías, licencia)
 *  3. Si hay base de datos (variables DB_*), compara también la fila de PostgreSQL con el snapshot.
 *
 * Estados por campo
 *   OK        la fuente coincide con lo que mostramos
 *   AUSENTE   ni nosotros ni la fuente traen el dato (ausencia honesta)
 *   CORREGIDO diferencia con la fuente explicada y documentada (error de la fuente corregido o ignorado a propósito)
 *   AMPLIO    nuestro rango de fechas abarca el de la fuente (menos preciso, no contradictorio)
 *   ERROR     la fuente contradice lo que mostramos
 *   FALTA     la fuente trae el dato y nosotros lo mostramos como ausente
 *   INFERIDO  mostramos un dato que la fuente no trae (editorial o deducido)
 *   NO_VERIF  la fuente primaria no es consultable o no tiene ese campo (no cuenta ni a favor ni en contra)
 *
 * Porcentaje de campos correctos = (OK + AUSENTE + CORREGIDO + AMPLIO) / (OK + AUSENTE + CORREGIDO + AMPLIO + ERROR + FALTA).
 *
 * Uso
 *   node scripts/verificar-muestra.js [--seed 76] [--n 40] [--out ../docs/evidencia/T-076] [--cache /tmp/dir]
 *                                     [--solo cleveland,rietberg,...] [--ids id1,id2] [--snapshot ruta] [--sin-red] [--db]
 *   --db         compara también contra PostgreSQL (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME en el entorno)
 *   --ids        verifica solo esas piezas (p. ej. todas las de un defecto) en lugar de la muestra
 *   --snapshot   usa otro snapshot (p. ej. el anterior a las correcciones, para medir el antes y el después)
 *   Nota de red: wikidata.org y rietberg.ch no se consultan directo (algunas redes interceptan su TLS);
 *   los datos de Wikidata se leen de la plantilla {{Art photo}} que Commons renderiza.
 *   --sin-red    solo usa la caché (--cache) y no hace peticiones
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const UA = 'AmatohtliVerificacion/1.0 (CoAfina 2026 Reto 08; verificacion de datos abiertos)';

// ───────────────────────── utilidades ─────────────────────────

function parseArgs(argv) {
  const out = { seed: 76, n: 40, out: path.resolve(ROOT, '../docs/evidencia/T-076'), cache: path.join(os.tmpdir(), 'amatohtli-verificar'), solo: null, red: true, db: false, snapshot: path.join(ROOT, 'data/catalog-snapshot.json') };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--seed') out.seed = Number(argv[++i]);
    else if (a === '--n') out.n = Number(argv[++i]);
    else if (a === '--out') out.out = path.resolve(argv[++i]);
    else if (a === '--cache') out.cache = path.resolve(argv[++i]);
    else if (a === '--solo') out.solo = argv[++i].split(',');
    else if (a === '--sin-red') out.red = false;
    else if (a === '--db') out.db = true;
    else if (a === '--ids') out.ids = argv[++i].split(',');
    else if (a === '--snapshot') out.snapshot = path.resolve(argv[++i]);
  }
  return out;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Muestra estratificada: ids ordenados, barajados con la semilla, se toman los n primeros y se reordenan. */
function sampleIds(ids, n, seed) {
  const sorted = [...ids].sort();
  if (sorted.length <= n) return sorted;
  const rnd = mulberry32(seed);
  const arr = [...sorted];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, n).sort();
}

const strip = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const stripTags = (h) => String(h ?? '').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#160;|&nbsp;/g, ' ').replace(/&#58;/g, ':').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makeFetcher({ cacheDir, red }) {
  fs.mkdirSync(cacheDir, { recursive: true });
  let last = 0;
  return async function get(url, { json = true, body = null } = {}) {
    const key = require('crypto').createHash('sha1').update(url + (body ? '\n' + body : '')).digest('hex') + '.' + (json ? 'json' : 'txt');
    const file = path.join(cacheDir, key);
    if (fs.existsSync(file)) {
      const raw = fs.readFileSync(file, 'utf8');
      return json ? JSON.parse(raw) : raw;
    }
    if (!red) return null;
    for (let intento = 0; intento < 8; intento++) {
      const wait = Math.max(0, 500 - (Date.now() - last)); // Commons limita por IP: ~2 peticiones/s como máximo
      if (wait) await sleep(wait);
      last = Date.now();
      try {
        const res = await fetch(url, { method: body ? 'POST' : 'GET', body: body || undefined, headers: { 'User-Agent': UA, Accept: json ? 'application/json' : '*/*', ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, signal: AbortSignal.timeout(60000) });
        if (res.status === 429 || res.status >= 500) {
          const ra = Number(res.headers.get('retry-after')) || 2 * (intento + 1);
          await sleep((ra + 1) * 1000);
          continue;
        }
        if (!res.ok) return { __error: `HTTP ${res.status}` };
        const raw = await res.text();
        fs.writeFileSync(file, raw);
        return json ? JSON.parse(raw) : raw;
      } catch (err) {
        if (intento === 7) return { __error: err.cause?.code || err.message };
        await sleep(1000);
      }
    }
    return { __error: 'sin respuesta' };
  };
}

async function pool(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  }));
  return results;
}

// ───────────────────────── regiones y fechas ─────────────────────────

const REGION_KEYWORDS = [
  ['Caribe', /\b(taino|antilles|caribbean|dominican|puerto rico|cuba|haiti|jamaica)\b/],
  ['Mesoamérica', /\b(mexic|mexico|guatemala|belize|belice|maya|azteca|aztec|olmec|zapotec|zapoteca|teotihuac|toltec|tolteca|mixtec|totonac|veracruz|oaxaca|colima|nayarit|jalisco|michoacan|tarasc|purepecha|chupicuaro|mezcala|guerrero|el salvador|honduras|mesoamerica|huasteca|ulua|nicoya|guanacaste|guanajuato|tlatilco|chontal|aguateca|jaina|peten|campeche|yucatan|usumacinta)\b/],
  // Panamá, Costa Rica y Nicaragua pertenecen al Área Istmo-Colombiana; el vocabulario de la app solo tiene 4 regiones.
  ['Istmo', /\b(panama|costa rica|nicaragua|veraguas|cocle|chiriqui|darien|parita|conte)\b/],
  ['Andes', /\b(peru|ecuador|bolivia|chile|argentina|moche|mochica|nasca|nazca|chimu|inca|inka|chavin|valdivia|tumaco|la tolita|quimbaya|muisca|sinu|zenu|calima|yotoco|tairona|nariño|narino|cupisnique|chancay|paracas|wari|huari|tiwanaku|lambayeque|vicus|recuay|diaguita|mapuche|colombia|andes|chorrera|manteno|jama-coaque|bahia|capuli|tolima|carchi|sican|piartal|tuncahuan|guangala|jama|machalilla|atacama|chinchorro|bato|llolleo)\b/],
  ['Amazonía', /\b(amazon|amazonia|marajo|santarem)\b/],
];
function regionCoincide(esperado, region) {
  if (esperado.includes(region)) return true;
  return false;
}
function expectedRegion(text) {
  const t = strip(text);
  const hits = [];
  for (const [region, re] of REGION_KEYWORDS) if (re.test(t)) hits.push(region);
  return hits;
}

/** Normaliza una etiqueta de licencia a «CC BY-SA 4.0», «CC0», etc. */
function normLicense(s) {
  let t = String(s ?? '').replace(/\s+/g, ' ').trim().toUpperCase();
  t = t.replace(/CC[- ]ZERO|CC0 1\.0( UNIVERSAL)?/g, 'CC0').replace(/PUBLIC DOMAIN MARK 1\.0/g, 'PDM');
  return t.replace(/-/g, ' ').replace(/BY SA/, 'BY-SA').replace(/\s+/g, ' ');
}

const CULTURE_ALIASES = [['huari', 'wari'], ['azteca', 'aztec', 'mexica'], ['taino', 'taino'], ['nasca', 'nazca'], ['mochica', 'moche'], ['zapoteca', 'zapotec'], ['tolteca', 'toltec'], ['mixteca', 'mixtec'], ['olmeca', 'olmec'], ['tarasca', 'tarasc', 'purepecha', 'michoacan'], ['chimu', 'chimu'], ['zenu', 'sinu'], ['panama precolombino', 'panama'], ['inca', 'inka'], ['mapuche', 'mapuche']];
/** Raíces equivalentes de una cultura (huari ≈ wari, azteca ≈ mexica…). */
function cultureStems(culture) {
  const base = strip(culture).replace(/\(.*?\)/g, '').replace(/^cultura\s+/, '').trim();
  const stems = new Set(base.split(/[\s-]+/).filter((w) => w.length >= 3).map((w) => w.slice(0, 5)));
  for (const grupo of CULTURE_ALIASES) if (grupo.some((a) => base.includes(a.slice(0, 5)))) grupo.forEach((a) => stems.add(a.slice(0, 5)));
  return [...stems];
}

const yr = (n) => (n < 0 ? `${-n} a. C.` : `${n} d. C.`);

/** Extrae un rango de años (negativos = a. C.) de un texto libre en es/en/fr. Devuelve null si no hay. */
function parseYearRange(text) {
  const t = String(text ?? '').replace(/\s+/g, ' ');
  const bc = /(?:BC|BCE|a\.? ?C\.?|AC|AJC|av\. ?J\.?-?C\.?)/i;
  let m;
  // {{other date|BC|200}} – {{other date|AD|750}} (ya aplanado por la extensión Commons a «200 BC – 750 AD»)
  m = t.match(/(\d{1,4})\s*(BC|BCE|AD|CE)?\s*[–—-]\s*(\d{1,4})\s*(BC|BCE|AD|CE)/i);
  if (m) {
    const e2 = /BC/i.test(m[4]) ? -1 : 1;
    const e1 = m[2] ? (/BC/i.test(m[2]) ? -1 : 1) : e2;
    return { start: e1 * Number(m[1]), end: e2 * Number(m[3]), evidencia: m[0] };
  }
  m = t.match(/(\d{3,4})\s*AJC\s*[-–]\s*(\d{3,4})\s*AJC/i);
  if (m) return { start: -Number(m[1]), end: -Number(m[2]), evidencia: m[0] };
  m = t.match(/(\d{3,4})\s*(?:to|a|y|and|–|—|-)\s*(\d{3,4})\s*(BC|BCE|AD|CE|a\.? ?C\.?|d\.? ?C\.?|DC|AC)?/i);
  if (m) {
    const neg = m[3] && bc.test(m[3]) ? -1 : 1;
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a <= 2100 && b <= 2100 && b >= a) return { start: neg * a, end: neg * b, evidencia: m[0] };
  }
  m = t.match(/\bc\.?\s*(\d{3,4})\s*(BC|BCE|AD|CE|a\.? ?C\.?|d\.? ?C\.?)/i);
  if (m) {
    const v = (bc.test(m[2]) ? -1 : 1) * Number(m[1]);
    return { start: v, end: v, evidencia: m[0] };
  }
  return null;
}

/** Rango desde los marcadores QS que la plantilla Art photo deja en el HTML: QS:P,<tiempo>/<precisión>,P1319,…,P1326,… */
function parseWikidataQS(html) {
  const m = String(html ?? '').match(/QS:P(?:571)?,([+-]\d{4,}-\d\d-\d\dT[^/,\s]*)\/(\d+)((?:,P\d+,[+-]\d{4,}-\d\d-\d\dT[^/,\s]*\/\d+)*)/);
  if (!m) return null;
  const year = (iso) => {
    const mm = iso.match(/^([+-])(\d{4,})/);
    return (mm[1] === '-' ? -1 : 1) * Number(mm[2]);
  };
  const main = year(m[1]);
  const prec = Number(m[2]);
  const rest = {};
  for (const x of m[3].matchAll(/,(P\d+),([+-]\d{4,}-\d\d-\d\dT[^/,\s]*)\/(\d+)/g)) rest[x[1]] = year(x[2]);
  if (rest.P1319 != null || rest.P1326 != null) {
    const s = rest.P1319 ?? rest.P1326;
    const e = rest.P1326 ?? rest.P1319;
    return { start: Math.min(s, e), end: Math.max(s, e), precision: prec, evidencia: `P1319=${rest.P1319 ?? '–'} P1326=${rest.P1326 ?? '–'}` };
  }
  if (prec >= 9) return { start: main, end: main, precision: prec, evidencia: `P571=${main}` };
  if (prec === 8) return { start: main, end: main + 9, precision: prec, evidencia: `P571=${main} (década)` };
  if (prec === 7) return { start: main - 50, end: main + 49, precision: prec, evidencia: `P571=${main} (siglo)` };
  return { start: main - 500, end: main + 499, precision: prec, evidencia: `P571=${main} (milenio)` };
}

/** «Date between 300 BC and 500» / «Date c. 1000» / «Date 1200 BC» en el texto renderizado (cuando no hay marcadores QS). */
function parseRenderedDate(text) {
  const t = String(text ?? '');
  let m = t.match(/\bDate\s+between\s+(\d{1,4})\s*(BC|AD)?\s+and\s+(\d{1,4})\s*(BC|AD)?/i);
  if (m) {
    const e2 = /BC/i.test(m[4] || '') ? -1 : 1;
    const e1 = m[2] ? (/BC/i.test(m[2]) ? -1 : 1) : (m[4] ? e2 : 1);
    const r = { start: e1 * Number(m[1]), end: e2 * Number(m[3]), evidencia: `texto «${m[0]}»` };
    // «between 900 BC and 550»: la plantilla no dice si 550 es a. C. o d. C.; si 550 < 900 también puede ser −550.
    if (e1 === -1 && !m[4] && Number(m[3]) < Number(m[1])) r.alt = { start: r.start, end: -Number(m[3]) };
    return r;
  }
  m = t.match(/\bDate\s+(?:c\.|circa|ca\.)?\s*(\d{1,4})\s*(BC|AD)?\b(?!\s*(?:th|st|nd|rd|century))/i);
  if (m) {
    const v = (/BC/i.test(m[2] || '') ? -1 : 1) * Number(m[1]);
    return { start: v, end: v, evidencia: `texto «${m[0]}»` };
  }
  return null;
}

// ───────────────────────── resultado por campo ─────────────────────────

/** Correcciones locales ya documentadas en `data/NOTES.md` §2 (la fuente trae un error y lo corregimos a propósito). */
const CORRECCIONES_DOCUMENTADAS = {
  'rietberg-2025-614': { campo: 'fecha', nota: 'data/NOTES.md §2.1: Wikidata trae 2300 a. C. – 2000 d. C. (error de signo); se corrigió a −2300…−2000' },
  'rietberg-2025-616': { campo: 'fecha', nota: 'data/NOTES.md §2.1: Wikidata trae 2300 a. C. – 2000 d. C. (error de signo); se corrigió a −2300…−2000' },
  'rietberg-2025-424': { campo: 'fecha', nota: 'data/NOTES.md §2.2: Wikidata trae 100–1470 d. C.; se acotó a 900–1470 (horizonte Chimú)' },
  'rietberg-2025-292': { campo: 'cultura', nota: 'T-076: Wikidata dice «Calima culture» (Colombia) pero la misma ficha pone el lugar en México; es Colima. Se mantiene Colima y se avisa para corregir Wikidata' },
  'rietberg-2025-418': { campo: 'cultura', nota: 'T-076: Wikidata dice «Calima culture» (Colombia) pero la misma ficha pone el lugar en México; es Colima. Se mantiene Colima y se avisa para corregir Wikidata' },
  'rietberg-2025-422': { campo: 'cultura', nota: 'T-076: Wikidata dice «Calima culture» (Colombia) pero la misma ficha pone el lugar en México; es Colima. Se mantiene Colima y se avisa para corregir Wikidata' },
  'rietberg-2025-450': { campo: 'cultura', nota: 'T-076: Wikidata dice «Calima culture» (Colombia) pero la misma ficha pone el lugar en México; es Colima. Se mantiene Colima y se avisa para corregir Wikidata' },
  'rietberg-2025-456': { campo: 'cultura', nota: 'T-076: Wikidata dice «Calima culture» (Colombia) pero la misma ficha pone el lugar en México; es Colima. Se mantiene Colima y se avisa para corregir Wikidata' },
  'rietberg-2025-528': { campo: 'cultura', nota: 'T-076: Wikidata dice «Calima culture» (Colombia) pero la misma ficha pone el lugar en México; es Colima. Se mantiene Colima y se avisa para corregir Wikidata' },
};
const FIELDS = ['titulo', 'cultura', 'fecha', 'region', 'inventario', 'enlace', 'licencia'];
const F = (estado, detalle = '') => ({ estado, detalle });
const OK = (d) => F('OK', d);

function cmpDates(ours, src, { tol = 0, tag = 'fecha' } = {}) {
  const hasOurs = ours.date_start != null && ours.date_end != null;
  const label = `nuestro ${hasOurs ? `${ours.date_start}…${ours.date_end}` : 'ausente'} («${ours.date_label}»)`;
  if (!src) return hasOurs ? F('INFERIDO', `${label}; la fuente no trae ${tag}`) : F('AUSENTE', `${label}; la fuente tampoco`);
  const fuente = `fuente ${src.start}…${src.end} [${src.evidencia}]`;
  if (!hasOurs) return F('FALTA', `${label}; ${fuente}`);
  const dS = Math.abs(ours.date_start - src.start);
  const dE = Math.abs(ours.date_end - src.end);
  if (dS <= tol && dE <= tol) return OK(`${label}; ${fuente}`);
  if (src.alt && Math.abs(ours.date_start - src.alt.start) <= tol && Math.abs(ours.date_end - src.alt.end) <= tol) return OK(`${label}; ${fuente} (la plantilla no indica el signo del final; coincide con la otra lectura ${src.alt.start}…${src.alt.end})`);
  // Nuestro rango abarca el de la fuente (la etiqueta del dataset junta dos periodos y Wikidata trae uno): no contradice, es menos preciso.
  if (ours.date_start <= src.start + tol && ours.date_end >= src.end - tol) return F('AMPLIO', `${label}; ${fuente}`);
  const signo = (ours.date_start < 0) !== (src.start < 0) && Math.abs(src.start) > 0 ? ' · SIGNO a. C./d. C. distinto' : '';
  return F('ERROR', `${label}; ${fuente}${signo}`);
}

// ───────────────────────── verificadores por fuente ─────────────────────────

function sameUrl(a, b) {
  const n = (u) => String(u ?? '').replace(/^http:/, 'https:').replace(/^https:\/\/www\./, 'https://').replace(/\/+$/, '').toLowerCase();
  return n(a) === n(b);
}

async function verifyCleveland(rec, get) {
  const acc = rec.inventory_number;
  const r = await get(`https://openaccess-api.clevelandart.org/api/artworks/?accession_number=${encodeURIComponent(acc)}`);
  const src = r?.data?.[0];
  if (!src) return { fuente: `Cleveland API: ${r?.__error || 'sin resultado para ' + acc}`, campos: Object.fromEntries(FIELDS.map((f) => [f, F('NO_VERIF', 'fuente no consultable')])) };
  const c = {};
  c.titulo = strip(src.title) === strip(rec.title_original) ? OK(`«${src.title}»`) : F('ERROR', `nuestro «${rec.title_original}» ≠ fuente «${src.title}»`);
  const cult = (src.culture || []).join('; ');
  const ours = strip(rec.culture);
  const ausenteNuestro = !rec.culture || /sin atribuci|no atribuida|desconocid/.test(ours);
  if (!cult) c.cultura = ausenteNuestro ? F('AUSENTE', 'ni nosotros ni la fuente') : F('INFERIDO', `nuestro «${rec.culture}»; la API no trae cultura`);
  else if (ausenteNuestro) c.cultura = F('FALTA', `la API dice «${cult}»`);
  else {
    const hay = strip(`${cult} ${src.tombstone || ''} ${src.title || ''}`);
    c.cultura = cultureStems(rec.culture).some((st) => hay.includes(st)) ? OK(`«${rec.culture}» ⊂ API «${cult}»`) : F('ERROR', `nuestro «${rec.culture}» no aparece en API «${cult}»`);
  }
  const apiRange = typeof src.creation_date_earliest === 'number' ? { start: src.creation_date_earliest, end: src.creation_date_latest, evidencia: `creation_date «${src.creation_date}»` } : null;
  c.fecha = cmpDates(rec, apiRange);
  const geo = `${cult} ${src.title || ''} ${src.tombstone || ''}`;
  const esperado = expectedRegion(geo);
  c.region = !esperado.length ? F('NO_VERIF', `la fuente no da un lugar reconocible («${cult}»)`) : regionCoincide(esperado, rec.region) ? OK(`${rec.region} ← «${cult}»`) : F('ERROR', `nuestra «${rec.region}»; la fuente sugiere ${esperado.join('/')} («${cult}»)${esperado.includes('Istmo') ? ' · agrupación editorial: Panamá/Costa Rica caen en «Mesoamérica»' : ''}`);
  c.inventario = src.accession_number === rec.inventory_number ? OK(src.accession_number) : F('ERROR', `nuestro «${rec.inventory_number}» ≠ «${src.accession_number}»`);
  c.enlace = sameUrl(src.url, rec.source_url) ? OK(src.url) : F('ERROR', `nuestro ${rec.source_url} ≠ ${src.url}`);
  const lic = src.share_license_status || '';
  c.licencia = normLicense(lic).startsWith('CC0') && normLicense(rec.license).startsWith('CC0') ? OK(`API «${lic}» · nuestra «${rec.license}»`) : F('ERROR', `API «${lic}» · nuestra «${rec.license}»`);
  return { fuente: `Cleveland API (${src.url})`, campos: c, src };
}

function commonsTitleFromUrl(u) {
  const m = String(u ?? '').match(/\/wiki\/(File:[^?#]+)/);
  return m ? decodeURIComponent(m[1]).replace(/_/g, ' ') : null;
}

const MEM = { files: new Map(), rendered: new Map() };
const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';

function indexCommonsPage(page) {
  const meta = page.imageinfo?.[0]?.extmetadata || {};
  const val = (k) => stripTags(meta[k]?.value);
  return {
    pageid: page.pageid,
    wikitext: page.revisions?.[0]?.slots?.main?.['*'] || '',
    licencia: val('LicenseShortName'),
    descripcion: val('ImageDescription'),
    fechaTexto: val('DateTimeOriginal') || val('DateTime'),
    objeto: val('ObjectName'),
    autor: val('Artist'),
    categorias: (meta.Categories?.value || '').split('|'),
  };
}

/** Descarga por lotes (1 petición por 40 fichas) para respetar el límite de Commons (HTTP 429 con ~2 req/s por IP). */
async function prefetchCommons(titles, get) {
  const pendientes = [...new Set(titles)].filter((t) => !MEM.files.has(t));
  for (let i = 0; i < pendientes.length; i += 40) {
    const lote = pendientes.slice(i, i + 40);
    const body = new URLSearchParams({ action: 'query', format: 'json', prop: 'imageinfo|revisions', iiprop: 'extmetadata|url', rvprop: 'content', rvslots: 'main', titles: lote.join('|') }).toString();
    const j = await get(COMMONS_API, { body });
    if (!j || j.__error) { for (const t of lote) MEM.files.set(t, { error: j?.__error || 'sin caché' }); continue; }
    const normalizado = new Map((j.query?.normalized || []).map((n) => [n.to, n.from]));
    const vistos = new Set();
    for (const page of Object.values(j.query?.pages || {})) {
      const original = normalizado.get(page.title) || page.title;
      vistos.add(original);
      MEM.files.set(original, page.missing !== undefined ? { error: 'la ficha no existe en Commons' } : indexCommonsPage(page));
      if (original !== page.title) MEM.files.set(page.title, MEM.files.get(original));
    }
    for (const t of lote) if (!MEM.files.has(t)) MEM.files.set(t, { error: 'no devuelta por la API' });
  }
}

/** Renderiza {{Art photo|wikidata=Q…}} por lotes: la plantilla incrusta título alemán, fecha y lugar de Wikidata. */
async function prefetchRendered(qids, get) {
  const pendientes = [...new Set(qids)].filter((q) => !MEM.rendered.has(q));
  for (let i = 0; i < pendientes.length; i += 8) {
    const lote = pendientes.slice(i, i + 8);
    // #property lee la cultura (P2596) y el lugar de creación (P1071) de Wikidata; la plantilla Art photo no los muestra.
    const text = lote.map((q) => `@@@${q}@@@\n{{Art photo|wikidata=${q}}}\n§CULT[{{#property:P2596|from=${q}}}]§ §LUGAR[{{#property:P1071|from=${q}}}]§`).join('\n');
    const body = new URLSearchParams({ action: 'parse', format: 'json', prop: 'text', contentmodel: 'wikitext', disablelimitreport: '1', title: 'File:Example.jpg', text }).toString();
    const j = await get(COMMONS_API, { body });
    const html = j?.parse?.text?.['*'];
    if (!html) { for (const q of lote) MEM.rendered.set(q, null); continue; }
    const partes = html.split(/@@@(Q\d+)@@@/);
    for (let k = 1; k < partes.length; k += 2) MEM.rendered.set(partes[k], partes[k + 1]);
  }
}

async function commonsFile(title) {
  return MEM.files.get(title) || { error: 'ficha no precargada' };
}

async function verifyRietberg(rec, get, opts) {
  const title = commonsTitleFromUrl(rec.commons_url);
  const campos = {};
  if (!title) return { fuente: 'Rietberg: sin enlace Commons', campos: Object.fromEntries(FIELDS.map((f) => [f, F('NO_VERIF', 'no hay ficha de Commons enlazada')])) };
  const cf = await commonsFile(title);
  if (cf.error) return { fuente: `Commons: ${cf.error}`, campos: Object.fromEntries(FIELDS.map((f) => [f, F('NO_VERIF', cf.error)])) };
  const qid = (cf.wikitext.match(/wikidata\s*=\s*(Q\d+)/) || [])[1] || null;
  const html = qid ? MEM.rendered.get(qid) : null;
  if (!html) return { fuente: `Commons ${title}`, campos: { ...Object.fromEntries(FIELDS.map((f) => [f, F('NO_VERIF', 'la ficha no incrusta datos de Wikidata')])), licencia: normLicense(cf.licencia).startsWith('CC0') && normLicense(rec.license).startsWith('CC0') ? OK(`Commons «${cf.licencia}» · nuestra «${rec.license}»`) : F('ERROR', `Commons «${cf.licencia}» · nuestra «${rec.license}»`) }, extra: qid ? [] : ['la ficha de Commons no enlaza ningún QID'], qid };
  const text = stripTags(html);
  // título: etiqueta alemana de Wikidata incrustada en la ficha
  const de = (text.match(/Title\s+German:\s*(.+?)\s+label\s+QS:L/) || [])[1] || null;
  const deLimpio = de ? de.replace(/^MRZ\s*Inv\.?\s*Nr\.?\s*[\d.]+,?\s*/i, '').trim() : null;
  if (!de) campos.titulo = F('NO_VERIF', 'la ficha no trae etiqueta alemana');
  else {
    const { normalizeGermanText } = require('../lib/german-normalizer');
    const esperado = normalizeGermanText(de.replace(/^MRZ\s*/i, ''));
    const a = strip(rec.title_original);
    const ok = a === strip(de.replace(/^MRZ\s*/i, '')) || a === strip(esperado) || a === strip(deLimpio) || strip(rec.title_original).endsWith(strip(deLimpio));
    campos.titulo = ok ? OK(`alemán «${deLimpio}» → «${rec.title_original}»`) : F('INFERIDO', `alemán «${deLimpio}»; nuestro «${rec.title_original}» (traducción editorial, no literal)`);
  }
  // inventario: «Inv.Nr. 2025.459» en el título del archivo y en el rótulo alemán
  const invFuente = (cf.objeto + ' ' + (de || '')).match(/Inv\.?\s*Nr\.?[-\s]*(\d{4}(?:\.\d+)+)/i)?.[1] || null;
  campos.inventario = !invFuente ? F('NO_VERIF', 'la ficha no trae inventario') : invFuente === rec.inventory_number ? OK(invFuente) : F('ERROR', `nuestro «${rec.inventory_number}» ≠ fuente «${invFuente}»`);
  // fecha desde Wikidata incrustada
  const src = parseWikidataQS(html) || parseRenderedDate(text);
  campos.fecha = cmpDates(rec, src, { tol: 2 }); // tol 2: «siglo XI» = 1001 o 1000; «siglo I a. C.» = −100…−1 o −99…1
  // cultura: la plantilla solo la muestra si Wikidata tiene P2596/estilo
  const culturaFuente = (text.match(/§CULT\[(.*?)\]§/) || [])[1]?.trim() || null; // P2596 de Wikidata
  const ausenteNuestro = !rec.culture || /sin atribuci|no atribuida|desconocid/.test(strip(rec.culture));
  if (!culturaFuente) campos.cultura = ausenteNuestro ? F('AUSENTE', 'ni nosotros ni Wikidata (P2596)') : F('INFERIDO', `nuestro «${rec.culture}»; Wikidata no trae cultura (P2596)`);
  else if (/\b(department|province|region of|state of|estado de)\b/i.test(culturaFuente)) campos.cultura = F('NO_VERIF', `Wikidata (P2596) trae un lugar, no una cultura: «${culturaFuente}»`);
  else campos.cultura = ausenteNuestro ? F('FALTA', `la fuente dice «${culturaFuente}»`) : cultureStems(rec.culture).some((st) => strip(culturaFuente).includes(st)) ? OK(`«${rec.culture}» ← «${culturaFuente}»`) : F('ERROR', `nuestro «${rec.culture}» ≠ «${culturaFuente}»`);
  // región desde «Place of creation»
  const lugar = ((text.match(/§LUGAR\[(.*?)\]§/) || [])[1] || (text.match(/Place of creation\s+([^\n]+?)\s+(?:References|Photograph|Medium|Dimensions)\b/) || [])[1] || '').trim(); // P1071
  const esperado = expectedRegion(lugar);
  campos.region = !lugar ? F('NO_VERIF', 'la ficha no trae lugar de creación') : !esperado.length ? F('NO_VERIF', `lugar «${lugar}» sin región reconocida`) : regionCoincide(esperado, rec.region) ? OK(`${rec.region} ← «${lugar}»`) : F('ERROR', `nuestra «${rec.region}»; la fuente sugiere ${esperado.join('/')} («${lugar}»)`);
  // enlace de catálogo: referencia rietberg.ch dentro de la ficha
  const refUrl = (text.match(/https?:\/\/rietberg\.ch\/sammlungen\/[\w-]+/) || [])[0] || null;
  campos.enlace = !refUrl ? F('NO_VERIF', 'la ficha no trae enlace rietberg.ch (rietberg.ch no es consultable desde esta red)') : sameUrl(refUrl, rec.source_url) ? OK(refUrl) : F('ERROR', `nuestro ${rec.source_url} ≠ ${refUrl}`);
  campos.licencia = normLicense(cf.licencia).startsWith('CC0') && normLicense(rec.license).startsWith('CC0') ? OK(`Commons «${cf.licencia}» · nuestra «${rec.license}»`) : normLicense(cf.licencia) === normLicense(rec.license) ? OK(cf.licencia) : F('ERROR', `Commons «${cf.licencia}» · nuestra «${rec.license}»`);
  const extra = [];
  if (qid && rec.wikidata_qid && qid !== rec.wikidata_qid) extra.push(`QID: nuestro ${rec.wikidata_qid} ≠ Commons ${qid}`);
  if (!qid && rec.wikidata_qid) extra.push('QID nuestro sin respaldo en la ficha');
  if (qid && !rec.wikidata_qid) extra.push(`QID ausente nuestro; la ficha trae ${qid}`);
  return { fuente: `Commons ${title}`, campos, extra, qid };
}

async function verifyCommonsMuseum(rec, get, tipo) {
  const title = commonsTitleFromUrl(rec.commons_url) || commonsTitleFromUrl(rec.source_url);
  if (!title) return { fuente: 'sin ficha Commons', campos: Object.fromEntries(FIELDS.map((f) => [f, F('NO_VERIF', 'no hay ficha de Commons enlazada')])) };
  const cf = await commonsFile(title);
  if (cf.error) return { fuente: `Commons: ${cf.error}`, campos: Object.fromEntries(FIELDS.map((f) => [f, F('NO_VERIF', cf.error)])) };
  const wt = cf.wikitext;
  const campo = (names) => {
    for (const n of names) {
      const m = wt.match(new RegExp(`\\|[ \\t]*${n}[ \\t]*=[ \\t]*([^\\n]*(?:\\n(?!\\s*\\|)[^\\n]*)*)`, 'i'));
      if (m && m[1].trim()) return m[1].trim();
    }
    return null;
  };
  const textoLibre = `${cf.descripcion} ${campo(['description']) || ''} ${cf.objeto}`;
  const c = {};
  // título: en estos museos el título es editorial o viene de la descripción; comparamos contra la descripción
  const tit = strip(rec.title_original);
  const descN = strip(`${cf.descripcion} ${cf.objeto} ${title}`);
  const palabras = tit.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
  const solape = palabras.filter((w) => descN.includes(w.slice(0, 5))).length;
  if (tipo === 'birmingham') c.titulo = tit && descN.includes(tit.slice(0, 20)) || solape >= Math.ceil(palabras.length / 2) ? OK(`Commons «${cf.descripcion.slice(0, 90)}»`) : F('ERROR', `nuestro «${rec.title_original}» vs Commons «${cf.descripcion.slice(0, 90)}»`);
  else c.titulo = F('INFERIDO', `título editorial «${rec.title_original}»; Commons: «${(cf.descripcion || cf.objeto).slice(0, 110)}»`);
  // cultura: buscamos la raíz de la cultura en descripción, categorías y nombre del archivo
  const base = `${textoLibre} ${cf.categorias.join(' ')} ${title}`;
  const ausenteNuestro = !rec.culture || /sin atribuci|no atribuida|desconocid/.test(strip(rec.culture));
  const stems = cultureStems(rec.culture);
  const fuenteCultura = (/\bculture?\s+([A-ZÁÉÍÓÚ][\wáéíóúñ-]+(?:[- ][A-ZÁÉÍÓÚ][\wáéíóúñ-]+)?)/i.exec(textoLibre) || /cultura\s+([a-záéíóúñ-]+)/i.exec(textoLibre) || [])[1];
  if (ausenteNuestro) c.cultura = fuenteCultura ? F('FALTA', `la ficha dice «…${fuenteCultura}»`) : F('AUSENTE', 'ni nosotros ni la ficha de Commons');
  else c.cultura = stems.length && stems.some((s) => strip(base).includes(s)) ? OK(`«${rec.culture}» respaldada por la ficha`) : F('INFERIDO', `«${rec.culture}» no aparece en la ficha de Commons (descripción/categorías/nombre)`);
  // fecha
  let src = null;
  const fechaCampo = campo(['date']);
  if (fechaCampo) {
    const aplanada = fechaCampo.replace(/\{\{\s*other date\s*\|\s*(BC|AD)\s*\|\s*(\d+)\s*\}\}/gi, '$2 $1');
    src = parseYearRange(aplanada);
    if (src) src.evidencia = `date= ${aplanada.slice(0, 50)}`;
  }
  if (!src) {
    src = parseYearRange(textoLibre);
    if (src) src.evidencia = `texto «${src.evidencia}»`;
  }
  c.fecha = cmpDates(rec, src, { tol: 0 });
  // región
  const geoTxt = `${textoLibre} ${cf.categorias.join(' ')} ${title}`;
  const esperado = expectedRegion(geoTxt);
  const regionAusente = rec.region === 'Región por definir';
  c.region = regionAusente ? (esperado.length ? F('FALTA', `nuestra región ausente; la ficha sugiere ${esperado.join('/')}`) : F('AUSENTE', 'ni nosotros ni la ficha')) : !esperado.length ? F('INFERIDO', `nuestra «${rec.region}»; la ficha no nombra lugar ni cultura reconocible`) : regionCoincide(esperado, rec.region) ? OK(`${rec.region} ← ficha`) : F('ERROR', `nuestra «${rec.region}»; la ficha sugiere ${esperado.join('/')}`);
  // inventario
  const inv = campo(['accession number', 'accession_number', 'inventory number']) || (textoLibre.match(/(?:inventariad[oa]\s+con\s+el\s+n[úu]mero|inv(?:entory)?\.?\s*(?:no\.?|nr\.?|n[úu]mero)?)\s*([\w.\-]+)/i) || [])[1] || null;
  const ours = rec.inventory_number || '';
  c.inventario = inv ? (inv === ours ? OK(inv) : ours ? F('ERROR', `nuestro «${ours}» ≠ ficha «${inv}»`) : F('FALTA', `la ficha trae «${inv}»`)) : ours ? F('INFERIDO', `nuestro «${ours}»; la ficha de Commons no lo trae`) : F('AUSENTE', 'ni nosotros ni la ficha');
  c.enlace = cf.pageid && (sameUrl(rec.commons_url, `https://commons.wikimedia.org/wiki/${encodeURI(title.replace(/ /g, '_'))}`) || commonsTitleFromUrl(rec.commons_url) === title) ? OK(`ficha Commons existente (pageid ${cf.pageid})`) : F('ERROR', 'enlace de Commons no resuelve a la ficha');
  c.licencia = normLicense(cf.licencia) === normLicense(rec.license) ? OK(`Commons «${cf.licencia}» = nuestra «${rec.license}»`) : F('ERROR', `Commons «${cf.licencia}» ≠ nuestra «${rec.license}»`);
  return { fuente: `Commons ${title}`, campos: c };
}

async function verifyRecord(rec, get, opts) {
  const v = await verifySource(rec, get, opts);
  const doc = CORRECCIONES_DOCUMENTADAS[rec.id];
  if (doc && v.campos[doc.campo]?.estado === 'ERROR') v.campos[doc.campo] = F('CORREGIDO', `${doc.nota} · ${v.campos[doc.campo].detalle}`);
  return v;
}

async function verifySource(rec, get, opts) {
  switch (rec.museum.id) {
    case 'cleveland': return verifyCleveland(rec, get);
    case 'rietberg': return verifyRietberg(rec, get, opts);
    case 'birmingham': return verifyCommonsMuseum(rec, get, 'birmingham');
    case 'mchap': return verifyCommonsMuseum(rec, get, 'mchap');
    default: return { fuente: 'museo desconocido', campos: Object.fromEntries(FIELDS.map((f) => [f, F('NO_VERIF', 'museo desconocido')])) };
  }
}

// ───────────────────────── base de datos ─────────────────────────

async function loadDbRows() {
  const { Pool } = require('pg');
  const p = new Pool({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT) || 5432, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME });
  try {
    const { rows } = await p.query('SELECT external_id, titulo, titulo_es, estilo_cultura, lugar_origen, fecha, date_start, date_end, numero_inventario, url_objeto, license, wikidata_qid FROM objetos');
    return new Map(rows.map((r) => [r.external_id, r]));
  } finally {
    await p.end();
  }
}

function compareDb(rec, row) {
  if (!row) return ['no está en la base de datos'];
  const dif = [];
  const eq = (a, b) => (a ?? '') === (b ?? '');
  if (!eq(row.titulo_es, rec.title_es)) dif.push(`titulo_es BD «${row.titulo_es}» ≠ snapshot «${rec.title_es}»`);
  if (!eq(row.estilo_cultura, rec.culture)) dif.push(`cultura BD «${row.estilo_cultura}» ≠ snapshot «${rec.culture}»`);
  if (!eq(row.date_start, rec.date_start) || !eq(row.date_end, rec.date_end)) dif.push(`fechas BD ${row.date_start}…${row.date_end} ≠ snapshot ${rec.date_start}…${rec.date_end}`);
  if (!eq(row.numero_inventario, rec.inventory_number || null)) dif.push(`inventario BD «${row.numero_inventario}» ≠ snapshot «${rec.inventory_number}»`);
  if (!eq(row.url_objeto, rec.source_url)) dif.push('url_objeto distinto');
  if (!eq(row.license, rec.license)) dif.push(`licencia BD «${row.license}» ≠ snapshot «${rec.license}»`);
  if (!eq(row.wikidata_qid, rec.wikidata_qid)) dif.push(`QID BD «${row.wikidata_qid}» ≠ snapshot «${rec.wikidata_qid}»`);
  return dif;
}

// ───────────────────────── informe ─────────────────────────

const SIMBOLO = { OK: '✓', AUSENTE: '∅', CORREGIDO: '⚑', AMPLIO: '⊃', ERROR: '✗', FALTA: '＋', INFERIDO: '~', NO_VERIF: '?' };

function resumen(resultados) {
  const porCampo = {};
  const total = { OK: 0, AUSENTE: 0, CORREGIDO: 0, AMPLIO: 0, ERROR: 0, FALTA: 0, INFERIDO: 0, NO_VERIF: 0 };
  for (const f of FIELDS) porCampo[f] = { OK: 0, AUSENTE: 0, CORREGIDO: 0, AMPLIO: 0, ERROR: 0, FALTA: 0, INFERIDO: 0, NO_VERIF: 0 };
  for (const r of resultados) for (const f of FIELDS) { porCampo[f][r.campos[f].estado]++; total[r.campos[f].estado]++; }
  const pct = (o) => {
    const den = o.OK + o.AUSENTE + o.CORREGIDO + o.AMPLIO + o.ERROR + o.FALTA;
    return den ? Math.round(((o.OK + o.AUSENTE + o.CORREGIDO + o.AMPLIO) / den) * 1000) / 10 : null;
  };
  return { total, porCampo, pctCorrectos: pct(total), pctPorCampo: Object.fromEntries(FIELDS.map((f) => [f, pct(porCampo[f])])) };
}

function renderMarkdown(meta, grupos, global) {
  const L = [];
  L.push(`# Resultados de la verificación por muestreo`);
  L.push('');
  L.push(`Generado por \`backend/scripts/verificar-muestra.js\` el ${meta.fecha} · semilla ${meta.seed} · ${meta.total} piezas · snapshot de ${meta.snapshotGenerado}.`);
  L.push('');
  L.push('Símbolos: ✓ coincide · ∅ ausente en ambos (honesto) · ⚑ diferencia con la fuente explicada y documentada (la fuente trae un error y lo corregimos o lo ignoramos a propósito) · ⊃ nuestro rango de fechas abarca el de la fuente (menos preciso, no contradictorio) · ✗ la fuente contradice · ＋ la fuente trae el dato y nosotros no · ~ mostramos algo que la fuente no trae · ? no verificable.');
  L.push('');
  L.push('## Resumen por grupo');
  L.push('');
  L.push('| Grupo | Piezas | ✓ | ∅ | ⚑ | ⊃ | ✗ | ＋ | ~ | ? | % correcto* |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const g of grupos) {
    const s = g.resumen.total;
    L.push(`| ${g.nombre} | ${g.resultados.length} | ${s.OK} | ${s.AUSENTE} | ${s.CORREGIDO} | ${s.AMPLIO} | ${s.ERROR} | ${s.FALTA} | ${s.INFERIDO} | ${s.NO_VERIF} | ${g.resumen.pctCorrectos ?? '–'} % |`);
  }
  L.push(`| **TOTAL** | ${meta.total} | ${global.total.OK} | ${global.total.AUSENTE} | ${global.total.CORREGIDO} | ${global.total.AMPLIO} | ${global.total.ERROR} | ${global.total.FALTA} | ${global.total.INFERIDO} | ${global.total.NO_VERIF} | **${global.pctCorrectos} %** |`);
  L.push('');
  L.push('\\* (✓ + ∅ + ⚑ + ⊃) / (✓ + ∅ + ⚑ + ⊃ + ✗ + ＋); no cuentan ~ (dato sin respaldo en la fuente consultada) ni ? (fuente no consultable).');
  L.push('');
  L.push('## Porcentaje por campo y grupo');
  L.push('');
  L.push(`| Grupo | ${FIELDS.join(' | ')} |`);
  L.push(`|---|${FIELDS.map(() => '---:').join('|')}|`);
  for (const g of grupos) L.push(`| ${g.nombre} | ${FIELDS.map((f) => (g.resumen.pctPorCampo[f] == null ? '–' : g.resumen.pctPorCampo[f] + ' %')).join(' | ')} |`);
  for (const g of grupos) {
    L.push('');
    L.push(`## ${g.nombre}`);
    L.push('');
    L.push(`| id | inventario | ${FIELDS.join(' | ')} | BD |`);
    L.push(`|---|---|${FIELDS.map(() => ':-:').join('|')}|:-:|`);
    for (const r of g.resultados) L.push(`| \`${r.id}\` | ${r.inventario || '—'} | ${FIELDS.map((f) => SIMBOLO[r.campos[f].estado]).join(' | ')} | ${r.bd == null ? '·' : r.bd.length ? '✗' : '✓'} |`);
    const problemas = g.resultados.flatMap((r) => FIELDS.filter((f) => ['ERROR', 'FALTA'].includes(r.campos[f].estado)).map((f) => `- \`${r.id}\` · **${f}** ${SIMBOLO[r.campos[f].estado]} ${r.campos[f].detalle}`).concat((r.extra || []).map((e) => `- \`${r.id}\` · ${e}`), (r.bd || []).map((e) => `- \`${r.id}\` · BD ✗ ${e}`)));
    if (problemas.length) {
      L.push('');
      L.push('Discrepancias:');
      L.push('');
      L.push(...problemas);
    }
  }
  return L.join('\n') + '\n';
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const snapshot = JSON.parse(fs.readFileSync(opts.snapshot, 'utf8'));
  const porId = new Map(snapshot.artworks.map((a) => [a.id, a]));
  const get = makeFetcher({ cacheDir: opts.cache, red: opts.red });
  const dbRows = opts.db ? await loadDbRows() : null;

  const museos = ['cleveland', 'rietberg', 'birmingham', 'mchap'].filter((m) => !opts.solo || opts.solo.includes(m));
  const grupos = [];
  const curadas = JSON.parse(fs.readFileSync(path.resolve(ROOT, '../data/objects.json'), 'utf8')).map((o) => o.id);

  // Precarga por lotes de todas las fichas de Commons y de las plantillas Art photo de Rietberg.
  const idsMuestra = new Map();
  for (const m of museos) {
    const ids = snapshot.artworks.filter((a) => a.museum.id === m && a.is_precolumbian !== false).map((a) => a.id);
    idsMuestra.set(m, opts.ids ? opts.ids.filter((id) => porId.get(id)?.museum.id === m) : sampleIds(ids, opts.n, opts.seed + m.length));
  }
  const todosIds = [...new Set([...[...idsMuestra.values()].flat(), ...(!opts.ids && (!opts.solo || opts.solo.includes('curadas')) ? curadas : [])])];
  const titulos = todosIds.map((id) => porId.get(id)).filter((r) => r && r.museum.id !== 'cleveland').map((r) => commonsTitleFromUrl(r.commons_url) || commonsTitleFromUrl(r.source_url)).filter(Boolean);
  await prefetchCommons(titulos, get);
  const qids = titulos.map((t) => (MEM.files.get(t)?.wikitext || '').match(/wikidata\s*=\s*(Q\d+)/)?.[1]).filter(Boolean);
  await prefetchRendered(qids, get);
  process.stderr.write(`· precarga: ${MEM.files.size} fichas Commons, ${MEM.rendered.size} plantillas Wikidata\n`);

  const armar = async (nombre, ids) => {
    const resultados = await pool(ids, 2, async (id) => {
      const rec = porId.get(id);
      if (!rec) return { id, inventario: '', campos: Object.fromEntries(FIELDS.map((f) => [f, F('NO_VERIF', 'id ausente del snapshot')])) };
      const v = await verifyRecord(rec, get, opts);
      return { id, museo: rec.museum.id, inventario: rec.inventory_number, fuente: v.fuente, campos: v.campos, extra: v.extra || [], bd: dbRows ? compareDb(rec, dbRows.get(id)) : null };
    });
    grupos.push({ nombre, resultados, resumen: resumen(resultados) });
    process.stderr.write(`· ${nombre}: ${resultados.length} piezas\n`);
  };

  for (const m of museos) {
    const ids = snapshot.artworks.filter((a) => a.museum.id === m && a.is_precolumbian !== false).map((a) => a.id);
    if (opts.ids && !idsMuestra.get(m).length) continue;
    await armar(`${{ cleveland: 'Cleveland', rietberg: 'Rietberg', birmingham: 'Birmingham', mchap: 'Museo Chileno (MCHAP)' }[m]} (muestra de ${idsMuestra.get(m).length} de ${ids.length})`, idsMuestra.get(m));
  }
  if (!opts.ids && (!opts.solo || opts.solo.includes('curadas'))) await armar('Las 19 curadas (data/objects.json)', curadas);

  const todos = grupos.flatMap((g) => g.resultados);
  const meta = { fecha: new Date().toISOString().slice(0, 10), seed: opts.seed, n: opts.n, total: todos.length, snapshotGenerado: snapshot.generated_at };
  const global = resumen(todos);
  fs.mkdirSync(opts.out, { recursive: true });
  fs.writeFileSync(path.join(opts.out, 'muestra-resultados.json'), JSON.stringify({ meta, global, grupos: grupos.map((g) => ({ nombre: g.nombre, resumen: g.resumen, resultados: g.resultados })) }, null, 2));
  fs.writeFileSync(path.join(opts.out, 'muestra-resultados.md'), renderMarkdown(meta, grupos, global));
  console.log(`Muestra: ${todos.length} piezas · campos correctos ${global.pctCorrectos} % · ✗ ${global.total.ERROR} · ＋ ${global.total.FALTA} · ~ ${global.total.INFERIDO} · ? ${global.total.NO_VERIF}`);
  for (const g of grupos) console.log(`  ${g.nombre}: ${g.resumen.pctCorrectos} %  (✗ ${g.resumen.total.ERROR}, ＋ ${g.resumen.total.FALTA})`);
  console.log(`Informe: ${path.join(opts.out, 'muestra-resultados.md')}`);
}

module.exports = { sampleIds, parseYearRange, parseWikidataQS, normLicense, expectedRegion, cmpDates, resumen };

if (require.main === module) main().catch((err) => { console.error(err); process.exitCode = 1; });
