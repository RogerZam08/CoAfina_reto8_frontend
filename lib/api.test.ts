import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_FILTERS,
  hasRealDimensions,
  isMacroRegion,
  isValidArtworkObject,
  normalizeArtworkObject,
  type ArtworkObject,
} from './schema.ts';
import { computeObjectPins } from '../src/routes/map-data.ts';
import { filterAndPaginateCollection } from './collection.ts';
import {
  ContributionApiError,
  buildInstitutionalRecommendationsMarkdown,
  buildLocalAiGuideResponse,
  buildLocalExportContent,
  buildLocalReadinessReport,
  escapeCsvCell,
  fetchArtworks,
  getApiBase,
  normalizeReadinessPayload,
  postAiGuide,
  postContribution,
  safeExternalUrl,
} from './api.ts';

const rawJson = fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf8');
const objects: ArtworkObject[] = JSON.parse(rawJson);

test('normalizeArtworkObject normalizes Birmingham commons_only contract and excludes Kuba 2025.336', () => {
  const kuba = normalizeArtworkObject({
    id: 'rietberg-2025-336',
    inventory_number: '2025.336',
    title_es: 'Copa Kuba',
    is_precolumbian: false,
    museum: { id: 'rietberg', name: 'Museum Rietberg', city: 'Zúrich', country: 'Suiza' },
  });
  assert.equal(kuba, null);

  const bma = normalizeArtworkObject({
    id: 'bma-1988-540',
    inventory_number: '1988.540',
    title: 'Vasija trípode policroma',
    title_original: 'Polychrome Tripod Vessel',
    title_original_lang: 'en',
    culture: 'Nicoya',
    region: 'Mesoamérica',
    place_of_origin: 'Costa Rica / Nicaragua',
    date_display: 'c. 800–1200 d. C.',
    date_start: 800,
    date_end: 1200,
    era: 'Posclásico',
    material: 'Cerámica policroma',
    dimensions: null,
    object_type: 'Vasija',
    license: 'CC BY 4.0',
    source_url: 'https://commons.wikimedia.org/wiki/File:BMA_1988.540.jpg',
    image_thumb_400: 'https://res.cloudinary.com/demo/image/upload/c_thumb,w_400/bma.jpg',
    image_full: 'https://res.cloudinary.com/demo/image/upload/bma.jpg',
    coordinates: { lat: 10.4, lon: -85.4 },
    completeness_score: 78,
    ingestion_channel: 'commons_only',
    museum: {
      id: 'birmingham',
      name: 'Birmingham Museum of Art',
      city: 'Birmingham',
      country: 'EE. UU.',
    },
  });

  assert.ok(bma);
  assert.equal(isValidArtworkObject(bma), true);
  assert.equal(bma.museum.id, 'birmingham');
  assert.equal(bma.ingestion_channel, 'commons_only');
  assert.equal(bma.title_es, 'Vasija trípode policroma');
  assert.equal(bma.date_label, 'c. 800–1200 d. C.');
  assert.equal(isMacroRegion(bma.region), true);
  assert.deepEqual(bma.coordinates, { lat: 10.4, lon: -85.4 });
  assert.equal(hasRealDimensions(bma.dimensions), false);

  const unassigned = normalizeArtworkObject({
    id: 'rietberg-2025-unassigned',
    inventory_number: '2025.999',
    title_es: 'Cuenco sin procedencia geográfica',
    region: 'Región por definir',
    coordinates: null,
    source_url: 'https://rietberg.ch/sammlungen/2025-999',
    image_thumb_400: 'https://example.com/t.jpg',
    image_full: 'https://example.com/f.jpg',
    museum: { id: 'rietberg', name: 'Museum Rietberg' },
  });
  assert.ok(unassigned);
  assert.equal(unassigned.region, 'Región por definir');
  assert.equal(isMacroRegion(unassigned.region), false);
  assert.equal(computeObjectPins([bma, unassigned]).length, 1);
});

test('hasRealDimensions distinguishes real measurements from empty or placeholder text', () => {
  assert.equal(hasRealDimensions(null), false);
  assert.equal(hasRealDimensions('  '), false);
  assert.equal(hasRealDimensions('No publicadas en catálogo'), false);
  assert.equal(hasRealDimensions('Alt. 24,5 cm · Diám. 12 cm'), true);
});

test('collection filters support ingestion channel and completeness sort', () => {
  const bma = normalizeArtworkObject({
    id: 'bma-test-1',
    inventory_number: 'BMA-1',
    title_es: 'Cuenco Nicoya',
    culture: 'Nicoya',
    region: 'Mesoamérica',
    place_of_origin: 'Costa Rica',
    date_label: 'c. 900 d. C.',
    date_start: 900,
    date_end: 1000,
    era: 'Posclásico',
    material: 'Cerámica',
    dimensions: '12 cm',
    object_type: 'Cuenco',
    license: 'CC0',
    source_url: 'https://artsbma.org/item/1',
    image_thumb_400: 'https://example.com/t.jpg',
    image_full: 'https://example.com/f.jpg',
    completeness_score: 99,
    ingestion_channel: 'commons_only',
    museum: { id: 'birmingham', name: 'Birmingham Museum of Art' },
  });
  assert.ok(bma);
  const merged = [...objects, bma];

  const byChannel = filterAndPaginateCollection(
    merged,
    { ...DEFAULT_FILTERS, channel: 'commons_only' },
    new Set()
  );
  assert.equal(byChannel.totalFiltered, 1);
  assert.equal(byChannel.items[0].id, 'bma-test-1');

  const sortedByComp = filterAndPaginateCollection(
    merged,
    { ...DEFAULT_FILTERS, sort: 'completeness' },
    new Set()
  );
  assert.equal(sortedByComp.items[0].id, 'bma-test-1');
});

test('buildLocalReadinessReport and exports cover 4 museums, CSV, JSON, GeoJSON, and Markdown', () => {
  const report = buildLocalReadinessReport(objects);
  assert.equal(report.overall.total_artworks, objects.length);
  assert.equal(report.overall.channels_covered, 3);
  assert.equal(report.collections.length, 4);
  const channelSet = new Set(report.collections.map((c) => c.ingestion_channel));
  assert.deepEqual(
    [...channelSet].sort(),
    ['catalog_api', 'commons_only', 'wikidata_commons']
  );

  const jsonExport = buildLocalExportContent('json', objects);
  const parsedJson = JSON.parse(jsonExport.content);
  assert.equal(parsedJson.total, objects.length);
  assert.equal(parsedJson.items.length, objects.length);

  const csvExport = buildLocalExportContent('csv', objects);
  assert.ok(csvExport.content.startsWith('id,museum_id,museum_name,ingestion_channel,'));
  assert.equal(csvExport.content.trim().split('\n').length, objects.length + 1);

  const geoExport = buildLocalExportContent('geojson', objects);
  const parsedGeo = JSON.parse(geoExport.content);
  assert.equal(parsedGeo.type, 'FeatureCollection');
  assert.equal(parsedGeo.features.length, objects.length);

  const md = buildInstitutionalRecommendationsMarkdown(report);
  assert.ok(md.includes('Museum Rietberg') && md.includes('Cleveland Museum of Art'));
});

test('local AI guide answers honestly on Amazonía and Kuba exclusion and API helpers fall back gracefully offline', async () => {
  const amazoniaReply = buildLocalAiGuideResponse(
    { question: '¿Cuántas piezas de Amazonía hay?' },
    objects
  );
  assert.equal(amazoniaReply.mode, 'verified-local');
  assert.match(amazoniaReply.answer, /Amazonía|0/);

  const kubaReply = buildLocalAiGuideResponse(
    { question: '¿Por qué no está la copa Kuba 2025.336?' },
    objects
  );
  assert.match(kubaReply.answer, /Kuba|2025\.336/);

  const normalizedReadiness = normalizeReadinessPayload(
    {
      overall: {
        total_artworks: 736,
        total_museums: 3,
        avg_completeness: 96,
        channels_covered: ['wikidata_commons', 'catalog_api', 'commons_only'],
      },
      collections: [
        {
          id: 'birmingham',
          name: 'Birmingham Museum of Art',
          total_artworks: 12,
          avg_completeness: 72,
          ingestion_channel: 'commons_only',
        },
      ],
    },
    objects
  );
  assert.equal(normalizedReadiness.overall.total_artworks, 736);
  assert.equal(normalizedReadiness.overall.channels_covered, 3);
  assert.equal(normalizedReadiness.collections[0].id, 'birmingham');

  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new TypeError('Offline simulated in test');
  }) as unknown as typeof fetch;

  try {
    const fetched = await fetchArtworks(undefined, 200);
    assert.equal(fetched.source, 'fallback');
    assert.equal(fetched.items.length, 0);

    const guide = await postAiGuide({ question: 'Valdivia', lang: 'en' }, objects, 200);
    assert.equal(guide.mode, 'verified-local');
    assert.equal(guide.intent, 'catalog_lookup');
    assert.ok(guide.citations.length >= 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('postAiGuide preserves intent from live API and forces mode verified-local strictly', async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = '';
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    requestedUrl = String(input);
    return new Response(
      JSON.stringify({
        answer: 'Verified response across Andean works.',
        mode: 'verified-local',
        intent: 'museum_overview',
        citations: [],
        followUpQuestions: ['What else?'],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as unknown as typeof fetch;

  try {
    await fetchArtworks({ lang: 'en', year_min: -2500, year_max: 1500, sin_fecha: false }, 200);
    assert.ok(requestedUrl.includes('lang=en'));
    assert.ok(requestedUrl.includes('year_min=-2500'));
    assert.ok(requestedUrl.includes('year_max=1500'));

    const liveGuide = await postAiGuide({ question: 'Andes', lang: 'en' }, objects, 200);
    assert.equal(liveGuide.mode, 'verified-local');
    assert.equal(liveGuide.intent, 'museum_overview');
    assert.equal(liveGuide.answer, 'Verified response across Andean works.');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('getApiBase returns empty string in browser context when VITE_API_URL is unset', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const prevMetaViteUrl = metaEnv?.VITE_API_URL;
  const prevProcViteUrl = process.env.VITE_API_URL;
  (globalThis as { window?: unknown }).window = {};
  if (metaEnv) delete metaEnv.VITE_API_URL;
  delete process.env.VITE_API_URL;
  try {
    assert.equal(getApiBase(), '');
  } finally {
    if (metaEnv && prevMetaViteUrl !== undefined) metaEnv.VITE_API_URL = prevMetaViteUrl;
    if (prevProcViteUrl !== undefined) process.env.VITE_API_URL = prevProcViteUrl;
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }
});

test('postContribution surfaces HTTP 400 and 429 via ContributionApiError instead of saving locally', async () => {
  const originalFetch = globalThis.fetch;
  const payload = {
    autor_nombre: 'Ana',
    tipo: 'contexto_cultural' as const,
    contenido: 'Aporte de prueba para verificar manejo de errores HTTP.',
  };

  try {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'URL no permitida en referencia' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })) as unknown as typeof fetch;

    await assert.rejects(
      () => postContribution('cleveland-1962-32', payload, 200),
      (err: unknown) => err instanceof ContributionApiError && err.status === 400 && /URL no permitida/.test(err.message)
    );

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'Límite temporal excedido' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      })) as unknown as typeof fetch;

    await assert.rejects(
      () => postContribution('cleveland-1962-32', payload, 200),
      (err: unknown) => err instanceof ContributionApiError && err.status === 429
    );

    globalThis.fetch = (async () => {
      throw new TypeError('Offline');
    }) as unknown as typeof fetch;

    const offlineRes = await postContribution('cleveland-1962-32', payload, 200);
    assert.equal(offlineRes.source, 'local');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('CSV export neutralizes formula injection and safeExternalUrl rejects unsafe schemes', () => {
  assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(escapeCsvCell('+1+1'), `"'${'+1+1'}"`);
  assert.equal(escapeCsvCell('@SUM(A1)'), `"'@SUM(A1)"`);
  assert.equal(escapeCsvCell(-2300), '-2300');

  const csv = buildLocalExportContent('csv', [
    {
      ...objects[0],
      title_es: '=HYPERLINK("http://evil.example","Click")',
      date_start: -2300,
    },
  ]).content;
  assert.equal(csv.includes(`"'=HYPERLINK`), true);
  assert.equal(csv.includes(',-2300,'), true);

  assert.equal(safeExternalUrl('https://rietberg.ch/sammlungen/2025-1171'), 'https://rietberg.ch/sammlungen/2025-1171');
  assert.equal(safeExternalUrl('http://museo.example.org/pieza'), 'http://museo.example.org/pieza');
  assert.equal(safeExternalUrl('javascript:alert(1)'), null);
  assert.equal(safeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(safeExternalUrl('vbscript:msgbox(1)'), null);
});
