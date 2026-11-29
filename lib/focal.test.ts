import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeDisplayedImageRect,
  focalLayers,
  getFocalPresetsForAspect,
  isStudioPhoto,
  mapImageBoxToStagePx,
  mapImageOriginToStagePct,
  objectBoxFor,
  objectLayerView,
  studioLayerPreset,
} from './focal';
import photoObjectBoxes from '../data/photo-object-boxes.json';

const RIETBERG = 'https://res.cloudinary.com/dknjjknco/image/upload/v1782266970/amatohtli/amatohtli_2025.936.jpg';
const RIETBERG_COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/9/95/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.936-Gurt.jpg';
const CLEVELAND_COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/1/19/Clevelandart_1962.32.jpg';
const VISITOR_COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/3/3a/Rietberg_vitrina_visitante.jpg';
const CLEVELAND = 'https://openaccess-cdn.clevelandart.org/1962.32/1962.32_print.jpg';
const MCHAP_COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/a/a1/Spondylus.jpg';

test('lista blanca: solo Rietberg oficial (Cloudinary amatohtli/) y Cleveland oficial son foto de estudio', () => {
  assert.equal(isStudioPhoto('rietberg', RIETBERG), true);
  assert.equal(isStudioPhoto('cleveland', CLEVELAND), true);
});

test('lista blanca: las series oficiales de Commons de Rietberg y Cleveland cuentan (piezas curadas)', () => {
  assert.equal(isStudioPhoto('rietberg', RIETBERG_COMMONS), true);
  assert.equal(isStudioPhoto('cleveland', CLEVELAND_COMMONS), true);
});

test('lista blanca: Museo Chileno, Birmingham y Commons nunca son foto de estudio', () => {
  assert.equal(isStudioPhoto('mchap', MCHAP_COMMONS), false);
  assert.equal(isStudioPhoto('birmingham', MCHAP_COMMONS), false);
  // Una foto de Commons que no es de la serie oficial del museo no cuenta, aunque la pieza sea suya.
  assert.equal(isStudioPhoto('rietberg', VISITOR_COMMONS), false);
  assert.equal(isStudioPhoto('cleveland', VISITOR_COMMONS), false);
  assert.equal(isStudioPhoto('cleveland', 'https://upload.wikimedia.org/wikipedia/commons/1/19/Clevelandart_1962.32_visitante.jpg'), false);
  assert.equal(isStudioPhoto('rietberg', 'https://upload.wikimedia.org/wikipedia/en/9/95/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.936-Gurt.jpg'), false);
  assert.equal(isStudioPhoto('mchap', RIETBERG_COMMONS), false);
  assert.equal(isStudioPhoto('mchap', CLEVELAND_COMMONS), false);
});

test('lista blanca: el museo y el origen deben coincidir, y lo desconocido queda fuera', () => {
  assert.equal(isStudioPhoto('mchap', RIETBERG), false);
  assert.equal(isStudioPhoto('mchap', CLEVELAND), false);
  assert.equal(isStudioPhoto('rietberg', CLEVELAND), false);
  assert.equal(isStudioPhoto('cleveland', RIETBERG), false);
  assert.equal(isStudioPhoto('rietberg', CLEVELAND_COMMONS), false);
  assert.equal(isStudioPhoto('cleveland', RIETBERG_COMMONS), false);
  assert.equal(isStudioPhoto('toString', CLEVELAND), false);
  assert.equal(isStudioPhoto('rietberg', 'https://res.cloudinary.com/otro/image/upload/x/foto.jpg'), false);
  assert.equal(isStudioPhoto('rietberg', 'https://res.cloudinary.com.evil.example/amatohtli/a.jpg'), false);
  assert.equal(isStudioPhoto('cleveland', 'https://openaccess-cdn.clevelandart.org.evil.example/a.jpg'), false);
  assert.equal(isStudioPhoto('rietberg', 'no es una url'), false);
  assert.equal(isStudioPhoto('rietberg', ''), false);
  assert.equal(isStudioPhoto('rietberg', undefined), false);
});

test('foto de estudio: cada capa salvo superficie trae zoom, origen y zona dentro de la imagen', () => {
  for (const [museum, url, w, h] of [
    ['rietberg', RIETBERG, 1200, 1500],
    ['cleveland', CLEVELAND, 1600, 1300],
    ['rietberg', RIETBERG, 452, 3616],
  ] as const) {
    for (const layer of focalLayers) {
      const preset = studioLayerPreset(museum, url, layer, w, h);
      if (layer === 'superficie') {
        assert.equal(preset, undefined, 'la superficie es la foto completa');
        continue;
      }
      assert.ok(preset, `${museum} ${layer}`);
      assert.equal(preset.id, layer);
      assert.ok(preset.scale > 1);
      const box = preset.boxFrac;
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.w <= 1 && box.y + box.h <= 1, `${layer} dentro de la imagen`);
    }
  }
});

test('foto que no es de estudio: ninguna capa acerca ni marca zona', () => {
  for (const layer of focalLayers) {
    assert.equal(studioLayerPreset('mchap', MCHAP_COMMONS, layer, 1200, 1500), undefined);
    assert.equal(studioLayerPreset('rietberg', VISITOR_COMMONS, layer, 1200, 1500), undefined);
  }
});

test('sin tamaño natural todavía no hay zona (evita un salto al cargar)', () => {
  assert.equal(studioLayerPreset('rietberg', RIETBERG, 'tecnica', 0, 0), undefined);
});

test('faja textil 1:8 (rietberg-2025-936): usa bandas de ancho completo dentro de la tira', () => {
  const w = 452;
  const h = 3616;
  assert.equal(getFocalPresetsForAspect(w, h), getFocalPresetsForAspect(100, 800));
  assert.notEqual(getFocalPresetsForAspect(w, h), getFocalPresetsForAspect(1200, 1500));
  const imgRect = computeDisplayedImageRect(720, 495, w, h);
  for (const layer of ['material', 'tecnica', 'inscripcion'] as const) {
    const preset = studioLayerPreset('rietberg', RIETBERG, layer, w, h)!;
    assert.ok(preset.boxFrac.w >= 0.88, `${layer} cubre el ancho de la tira`);
    const box = mapImageBoxToStagePx(preset.boxFrac, imgRect);
    assert.ok(box.left >= imgRect.x - 0.01 && box.left + box.width <= imgRect.x + imgRect.width + 0.01, `${layer} sin pisar el fondo`);
    const origin = mapImageOriginToStagePct(preset.originFrac, imgRect, 720, 495);
    const [ox] = origin.split(' ').map(parseFloat);
    assert.ok(ox >= (imgRect.x / 720) * 100 && ox <= ((imgRect.x + imgRect.width) / 720) * 100);
  }
});

test('lista blanca: las miniaturas de Commons (/thumb/…/960px-…) de la serie oficial de Rietberg cuentan', () => {
  const thumb =
    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.299-Kopf.jpg/960px-Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.299-Kopf.jpg';
  assert.equal(isStudioPhoto('rietberg', thumb), true);
});

// --- Recuadro del objeto en fotos de escena (T-083, pedido de Kepler vía T-1) ---

const SPONDYLUS = 'https://upload.wikimedia.org/wikipedia/commons/9/92/Joyas_precolombinas_Spondylus.jpg';
const STAGE = { w: 696, h: 478 };

test('recuadros: cubren las 15 piezas del Museo Chileno y las 12 de Birmingham, con URL exacta', () => {
  const ids = photoObjectBoxes.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, 'sin ids repetidos');
  assert.equal(ids.filter((i) => i.startsWith('mchap-')).length, 15);
  assert.equal(ids.filter((i) => i.startsWith('birmingham-')).length, 12);
  for (const e of photoObjectBoxes) {
    assert.match(e.image, /^https:\/\//);
    assert.ok(e.note.length > 10, `${e.id} lleva nota de qué se ve`);
    assert.equal(objectBoxFor(e.id, e.image), e);
    assert.equal(objectBoxFor(e.id, e.image + '?otra'), undefined, 'otra URL no hereda el recuadro');
  }
});

test('recuadros: caen dentro de la imagen y no son diminutos ni la foto entera', () => {
  for (const { id, box } of photoObjectBoxes) {
    assert.ok(box.x >= 0 && box.y >= 0 && box.w > 0 && box.h > 0, id);
    assert.ok(box.x + box.w <= 1 + 1e-9 && box.y + box.h <= 1 + 1e-9, `${id} dentro de la imagen`);
    assert.ok(box.w * box.h >= 0.05, `${id} no es diminuto`);
  }
});

test('zonas a mano: caen dentro del recuadro (fracciones 0..1) y explican qué señalan', () => {
  for (const e of photoObjectBoxes as Array<{ id: string; zones?: Record<string, { x: number; y: number; w: number; h: number; note: string }> }>) {
    for (const [layer, z] of Object.entries(e.zones ?? {})) {
      assert.ok(focalLayers.includes(layer as (typeof focalLayers)[number]), `${e.id} capa ${layer}`);
      assert.ok(z.x >= 0 && z.y >= 0 && z.w > 0 && z.h > 0 && z.x + z.w <= 1 && z.y + z.h <= 1, `${e.id} ${layer} dentro del objeto`);
      assert.ok(z.note.length > 10);
    }
  }
});

test('Spondylus: el recuadro apunta al collar (centro de la vitrina), no a la cartela ni a las conchas sueltas', () => {
  const { box } = objectBoxFor('mchap-64396145', SPONDYLUS)!;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  assert.ok(cx > 0.4 && cx < 0.6 && cy > 0.25 && cy < 0.45, `centro ${cx},${cy}`);
  assert.ok(box.w * box.h < 0.15, 'solo el collar');
  // Cartelas (abajo) y conchas sueltas (derecha, x > .64) quedan fuera.
  assert.ok(box.y + box.h < 0.6, 'sin la cartela de abajo');
  assert.ok(box.x + box.w <= 0.65, 'sin las conchas de la derecha');
});

test('capas con recuadro: superficie = objeto entero; las demás zonas caen dentro del objeto', () => {
  const rect = computeDisplayedImageRect(STAGE.w, STAGE.h, 892, 501);
  const { box } = objectBoxFor('mchap-64396145', SPONDYLUS)!;
  const sup = objectLayerView('mchap-64396145', SPONDYLUS, 'superficie', rect, STAGE.w, STAGE.h)!;
  assert.deepEqual(sup.boxFrac, box);
  for (const layer of focalLayers) {
    const v = objectLayerView('mchap-64396145', SPONDYLUS, layer, rect, STAGE.w, STAGE.h)!;
    assert.ok(v, layer);
    const b = v.boxFrac;
    assert.ok(b.x >= box.x - 1e-9 && b.y >= box.y - 1e-9, `${layer} dentro del objeto`);
    assert.ok(b.x + b.w <= box.x + box.w + 1e-9 && b.y + b.h <= box.y + box.h + 1e-9, `${layer} dentro del objeto`);
    assert.ok(v.scale >= 1 && v.scale <= 3);
    assert.match(v.originPct, /^\d+(\.\d+)?% \d+(\.\d+)?%$/);
  }
  const tec = objectLayerView('mchap-64396145', SPONDYLUS, 'tecnica', rect, STAGE.w, STAGE.h)!;
  assert.ok(tec.scale > 1.5, 'la técnica acerca de verdad');
});

test('capas con recuadro: el zoom lleva la zona al centro del escenario', () => {
  const rect = computeDisplayedImageRect(STAGE.w, STAGE.h, 892, 501);
  for (const layer of ['material', 'tecnica'] as const) {
    const v = objectLayerView('mchap-64396145', SPONDYLUS, layer, rect, STAGE.w, STAGE.h)!;
    const [ox, oy] = v.originPct.split(' ').map((p) => parseFloat(p) / 100);
    const c = [(rect.x + (v.boxFrac.x + v.boxFrac.w / 2) * rect.width) / STAGE.w, (rect.y + (v.boxFrac.y + v.boxFrac.h / 2) * rect.height) / STAGE.h];
    const landed = [ox + v.scale * (c[0] - ox), oy + v.scale * (c[1] - oy)];
    assert.ok(Math.abs(landed[0] - 0.5) < 0.02 && Math.abs(landed[1] - 0.5) < 0.02, `${layer} → ${landed}`);
  }
});

test('capas con recuadro: la caja en pantalla sigue al zoom y cae dentro del escenario', () => {
  const rect = computeDisplayedImageRect(STAGE.w, STAGE.h, 892, 501);
  for (const layer of focalLayers) {
    const v = objectLayerView('mchap-64396145', SPONDYLUS, layer, rect, STAGE.w, STAGE.h)!;
    const [l, t, w, h] = [v.boxStagePct.left, v.boxStagePct.top, v.boxStagePct.width, v.boxStagePct.height].map((p) => parseFloat(p) / 100);
    assert.ok(l >= 0 && t >= 0 && l + w <= 1 + 1e-6 && t + h <= 1 + 1e-6, `${layer} visible: ${l},${t},${w},${h}`);
    assert.ok(Math.abs(l + w / 2 - 0.5) < 0.02 && Math.abs(t + h / 2 - 0.5) < 0.02, `${layer} centrada`);
  }
});

test('sin recuadro para esa URL (copia de respaldo) o sin escenario medido: foto completa', () => {
  const rect = computeDisplayedImageRect(STAGE.w, STAGE.h, 892, 501);
  assert.equal(objectLayerView('mchap-64396145', RIETBERG_COMMONS, 'tecnica', rect, STAGE.w, STAGE.h), undefined);
  assert.equal(objectLayerView('rietberg-2025-299', RIETBERG, 'tecnica', rect, STAGE.w, STAGE.h), undefined);
  assert.equal(objectLayerView('mchap-64396145', SPONDYLUS, 'tecnica', rect, 0, 0), undefined);
});

test('lista blanca: la copia en Commons de la serie del Cleveland Museum of Art (Espátula taína 1995.244) cuenta como foto de estudio', () => {
  const commons = 'https://upload.wikimedia.org/wikipedia/commons/0/09/Caribbean%2C_Greater_Antilles%2C_Taino%2C_10th-15th_century_-_Spatula_-_1995.244_-_Cleveland_Museum_of_Art.jpg';
  assert.equal(isStudioPhoto('cleveland', commons), true);
  assert.equal(isStudioPhoto('cleveland', 'https://upload.wikimedia.org/wikipedia/commons/0/09/Vitrina_en_una_sala.jpg'), false);
});
