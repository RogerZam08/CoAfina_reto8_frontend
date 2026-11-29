/**
 * Image-rect focal geometry engine (v6 Fix 6).
 *
 * Computes the exact displayed image rectangle inside an `object-contain` stage
 * from `(stageW, stageH, naturalW, naturalH)` and converts normalized image-space
 * focal zones (`0..1` of the artwork itself, never of the stage) into clamped stage
 * coordinates. Guarantees focal boxes and zoom origins NEVER spill onto side/top
 * matte bars — even on ultra-tall vertical textiles like `rietberg-2025-936` (~1:8).
 */

import photoObjectBoxes from '../data/photo-object-boxes.json';

export const focalLayers = ['superficie', 'material', 'tecnica', 'inscripcion'] as const;
export type FocalLayerId = typeof focalLayers[number];

export interface DisplayedImageRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NormalizedBox {
  /** Left fraction within the displayed image (0..1) */
  x: number;
  /** Top fraction within the displayed image (0..1) */
  y: number;
  /** Width fraction within the displayed image (0..1) */
  w: number;
  /** Height fraction within the displayed image (0..1) */
  h: number;
}

export interface LayerFocalPreset {
  id: FocalLayerId;
  scale: number;
  /** Zoom origin as a fraction (0..1) of the displayed image */
  originFrac: [number, number];
  /** Reading-zone box as a fraction (0..1) of the displayed image */
  boxFrac: NormalizedBox;
}

/**
 * Lista blanca de fotos de estudio (T-083): una sola pieza sobre fondo neutro, tomada de cerca.
 * Solo en ellas las capas acercan la foto y marcan una «zona de lectura». La regla es por museo
 * Y por origen exacto de la imagen; no mira la forma de la foto ni su contenido. Todo lo demás
 * (Museo Chileno, Birmingham, cualquier otra foto de Commons, vitrinas, visitantes) queda fuera.
 *
 * Origen permitido por museo:
 * - Rietberg: la copia oficial en la carpeta `amatohtli/` de Cloudinary, o la serie de archivos
 *   `Museum-Rietberg-Zürich-Inv.Nr.-…` que el propio museo subió a Commons.
 * - Cleveland: `openaccess-cdn.clevelandart.org` (acceso abierto del museo), o la serie
 *   `Clevelandart_<inventario>.jpg` de Commons.
 */
const COMMONS_PATH = '/wikipedia/commons/';

function commonsFileName(url: URL): string | undefined {
  if (url.hostname !== 'upload.wikimedia.org' || !url.pathname.startsWith(COMMONS_PATH)) return undefined;
  try {
    // Original: /wikipedia/commons/a/ab/<archivo>. Miniatura: /wikipedia/commons/thumb/a/ab/<archivo>/960px-<archivo>.
    // En las miniaturas el nombre del archivo es el segmento anterior al último (el último lleva el ancho delante).
    const parts = url.pathname.split('/');
    const isThumb = parts.includes('thumb');
    const name = isThumb ? parts[parts.indexOf('thumb') + 3] : parts.pop();
    return decodeURIComponent(name ?? '');
  } catch {
    return undefined;
  }
}

const STUDIO_IMAGE_SOURCES: Readonly<Record<string, (url: URL) => boolean>> = {
  rietberg: (url) =>
    (url.hostname === 'res.cloudinary.com' && url.pathname.includes('/amatohtli/')) ||
    Boolean(commonsFileName(url)?.startsWith('Museum-Rietberg-Zürich-Inv.Nr.-')),
  // Cleveland Open Access: su CDN, o sus copias en Commons («Clevelandart_1962.32.jpg» o
  // «…_-_Spatula_-_1995.244_-_Cleveland_Museum_of_Art.jpg», la serie que sube el propio museo).
  cleveland: (url) =>
    url.hostname === 'openaccess-cdn.clevelandart.org' ||
    /^Clevelandart_[\d.]+\.jpg$/.test(commonsFileName(url) ?? '') ||
    /_-_\d{4}\.[\d.]+_-_Cleveland_Museum_of_Art\.(?:jpe?g|tiff?)$/i.test(commonsFileName(url) ?? ''),
};

export function isStudioPhoto(museumId: string, imageUrl: string | null | undefined): boolean {
  const matches = Object.hasOwn(STUDIO_IMAGE_SOURCES, museumId) ? STUDIO_IMAGE_SOURCES[museumId] : undefined;
  if (!matches || !imageUrl) return false;
  try {
    return matches(new URL(imageUrl));
  } catch {
    return false;
  }
}

/**
 * Presets por capa, en FRACCIONES de la imagen (0..1), nunca del escenario. Las piezas muy
 * verticales (proporción < 0.45, p. ej. la faja textil `rietberg-2025-936`) usan bandas
 * horizontales de ancho completo para que la tira quede entera sobre el fondo.
 * Son zonas de lectura orientativas, no anotaciones verificadas.
 */
const STANDARD_PRESETS: readonly LayerFocalPreset[] = [
  { id: 'superficie', scale: 1, originFrac: [0.5, 0.5], boxFrac: { x: 0.04, y: 0.04, w: 0.92, h: 0.92 } },
  { id: 'material', scale: 1.55, originFrac: [0.5, 0.46], boxFrac: { x: 0.2, y: 0.24, w: 0.56, h: 0.44 } },
  { id: 'tecnica', scale: 1.85, originFrac: [0.6, 0.62], boxFrac: { x: 0.34, y: 0.44, w: 0.48, h: 0.38 } },
  { id: 'inscripcion', scale: 2.0, originFrac: [0.42, 0.28], boxFrac: { x: 0.16, y: 0.12, w: 0.5, h: 0.34 } },
];

const TALL_VERTICAL_PRESETS: readonly LayerFocalPreset[] = [
  { id: 'superficie', scale: 1, originFrac: [0.5, 0.5], boxFrac: { x: 0.04, y: 0.03, w: 0.92, h: 0.94 } },
  { id: 'material', scale: 1.55, originFrac: [0.5, 0.46], boxFrac: { x: 0.06, y: 0.34, w: 0.88, h: 0.24 } },
  { id: 'tecnica', scale: 1.85, originFrac: [0.5, 0.68], boxFrac: { x: 0.06, y: 0.58, w: 0.88, h: 0.24 } },
  { id: 'inscripcion', scale: 2.0, originFrac: [0.5, 0.24], boxFrac: { x: 0.06, y: 0.12, w: 0.88, h: 0.24 } },
];

export function getFocalPresetsForAspect(naturalW: number, naturalH: number): readonly LayerFocalPreset[] {
  return naturalW > 0 && naturalH > 0 && naturalW / naturalH < 0.45 ? TALL_VERTICAL_PRESETS : STANDARD_PRESETS;
}

/**
 * Recuadro del objeto en fotos de escena (T-083): vitrinas del Museo Chileno y fotos de
 * Birmingham. Está dibujado a mano mirando la imagen, en fracciones de ella, y atado a la URL
 * EXACTA de la foto (`data/photo-object-boxes.json`). Con otra URL (copia de respaldo, foto
 * nueva) no hay recuadro y se ve la foto completa: nada se infiere.
 */
export interface ObjectPhotoBox {
  id: string;
  image: string;
  box: NormalizedBox;
  note: string;
  /** Zonas de lectura dibujadas a mano, como fracciones del recuadro; si faltan, se usan proporciones genéricas. */
  zones?: Partial<Record<FocalLayerId, NormalizedBox & { note: string }>>;
}

const OBJECT_BOXES = new Map<string, ObjectPhotoBox>(
  (photoObjectBoxes as ObjectPhotoBox[]).map((entry) => [entry.id, entry])
);

export function objectBoxFor(id: string, imageUrl: string | null | undefined): ObjectPhotoBox | undefined {
  const entry = OBJECT_BOXES.get(id);
  return entry && imageUrl && entry.image === imageUrl ? entry : undefined;
}

/** Zonas de lectura dentro del recuadro del objeto, como fracciones de ese recuadro. */
const OBJECT_SUBZONES: Readonly<Record<FocalLayerId, NormalizedBox>> = {
  superficie: { x: 0, y: 0, w: 1, h: 1 },
  material: STANDARD_PRESETS[1].boxFrac,
  tecnica: STANDARD_PRESETS[2].boxFrac,
  inscripcion: STANDARD_PRESETS[3].boxFrac,
};

export interface LayerView {
  scale: number;
  /** `transform-origin` en porcentajes del escenario */
  originPct: string;
  /** Zona de lectura como fracción de la imagen (sin zoom) */
  boxFrac: NormalizedBox;
  /** La misma zona ya transformada por el zoom, en % del escenario: es donde se ve en pantalla. */
  boxStagePct: { left: string; top: string; width: string; height: string };
}

const MAX_OBJECT_ZOOM = 3;
const FIT_FRACTION = 0.65;

/**
 * Vista de una capa en una foto con recuadro de objeto: la zona de lectura queda dentro del
 * recuadro (superficie = el objeto entero) y el zoom la encuadra en el escenario.
 */
export function objectLayerView(
  id: string,
  imageUrl: string | null | undefined,
  layer: FocalLayerId,
  rect: DisplayedImageRect,
  stageW: number,
  stageH: number
): LayerView | undefined {
  const entry = objectBoxFor(id, imageUrl);
  if (!entry || stageW <= 0 || stageH <= 0 || rect.width <= 0 || rect.height <= 0) return undefined;
  const sub = entry.zones?.[layer] ?? OBJECT_SUBZONES[layer];
  const boxFrac: NormalizedBox = {
    x: entry.box.x + sub.x * entry.box.w,
    y: entry.box.y + sub.y * entry.box.h,
    w: sub.w * entry.box.w,
    h: sub.h * entry.box.h,
  };
  const boxStageW = (boxFrac.w * rect.width) / stageW;
  const boxStageH = (boxFrac.h * rect.height) / stageH;
  const scale = clamp(Math.min(FIT_FRACTION / boxStageW, FIT_FRACTION / boxStageH), 1, MAX_OBJECT_ZOOM);
  // Con scale(s) alrededor de o, el punto c cae en o + s·(c − o); se elige o para llevar c al centro.
  const cx = (rect.x + (boxFrac.x + boxFrac.w / 2) * rect.width) / stageW;
  const cy = (rect.y + (boxFrac.y + boxFrac.h / 2) * rect.height) / stageH;
  const originFrac = (c: number) => (scale === 1 ? 0.5 : clamp((0.5 - scale * c) / (1 - scale), 0, 1));
  const [ox, oy] = [originFrac(cx), originFrac(cy)];
  // La caja vive fuera de la imagen que escala: se le aplica la misma transformación, p' = o + s·(p − o).
  const left = (rect.x + boxFrac.x * rect.width) / stageW;
  const top = (rect.y + boxFrac.y * rect.height) / stageH;
  const pct = (v: number) => `${(v * 100).toFixed(3)}%`;
  const boxStagePct = {
    left: pct(ox + scale * (left - ox)),
    top: pct(oy + scale * (top - oy)),
    width: pct(scale * boxStageW),
    height: pct(scale * boxStageH),
  };
  return { scale, originPct: `${(ox * 100).toFixed(2)}% ${(oy * 100).toFixed(2)}%`, boxFrac, boxStagePct };
}

/**
 * Preset de una capa para una foto concreta, o `undefined` si no es foto de estudio (la foto
 * se muestra completa) o si la capa es «superficie» (la vista general no se acerca ni se marca).
 */
export function studioLayerPreset(
  museumId: string,
  imageUrl: string | null | undefined,
  layer: FocalLayerId,
  naturalW: number,
  naturalH: number
): LayerFocalPreset | undefined {
  if (layer === 'superficie' || naturalW <= 0 || naturalH <= 0 || !isStudioPhoto(museumId, imageUrl)) {
    return undefined;
  }
  return getFocalPresetsForAspect(naturalW, naturalH).find((p) => p.id === layer);
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/**
 * Computes the exact pixel rectangle occupied by an `object-contain` image
 * centered inside a stage of size `(stageW, stageH)`.
 */
export function computeDisplayedImageRect(
  stageW: number,
  stageH: number,
  naturalW: number,
  naturalH: number
): DisplayedImageRect {
  const safeStageW = Math.max(1, stageW);
  const safeStageH = Math.max(1, stageH);

  if (!naturalW || !naturalH || naturalW <= 0 || naturalH <= 0) {
    return { x: 0, y: 0, width: safeStageW, height: safeStageH };
  }

  const stageRatio = safeStageW / safeStageH;
  const imgRatio = naturalW / naturalH;

  if (imgRatio > stageRatio) {
    // Width-bound (landscape image in taller stage -> top/bottom matte)
    const width = safeStageW;
    const height = safeStageW / imgRatio;
    const y = (safeStageH - height) / 2;
    return { x: 0, y, width, height };
  }

  // Height-bound (portrait or ultra-tall image -> left/right matte)
  const height = safeStageH;
  const width = safeStageH * imgRatio;
  const x = (safeStageW - width) / 2;
  return { x, y: 0, width, height };
}

/**
 * Converts a normalized image-space box into pixel coordinates inside the stage,
 * strictly clamped so the resulting box is 100% contained within `imgRect`.
 */
export function mapImageBoxToStagePx(
  boxFrac: NormalizedBox,
  imgRect: DisplayedImageRect
): { left: number; top: number; width: number; height: number } {
  const fx = clamp(boxFrac.x, 0, 1);
  const fy = clamp(boxFrac.y, 0, 1);
  const fw = clamp(boxFrac.w, 0, 1 - fx);
  const fh = clamp(boxFrac.h, 0, 1 - fy);

  const left = imgRect.x + fx * imgRect.width;
  const top = imgRect.y + fy * imgRect.height;
  const maxW = Math.max(0, imgRect.x + imgRect.width - left);
  const maxH = Math.max(0, imgRect.y + imgRect.height - top);

  return {
    left,
    top,
    width: Math.min(fw * imgRect.width, maxW),
    height: Math.min(fh * imgRect.height, maxH),
  };
}

/**
 * Converts a normalized image-space box into percentage CSS box coordinates
 * relative to `(stageW, stageH)`, guaranteed strictly inside `imgRect`.
 */
export function mapImageBoxToStagePct(
  boxFrac: NormalizedBox,
  imgRect: DisplayedImageRect,
  stageW: number,
  stageH: number
): { left: string; top: string; width: string; height: string } {
  const px = mapImageBoxToStagePx(boxFrac, imgRect);
  const safeW = Math.max(1, stageW);
  const safeH = Math.max(1, stageH);

  return {
    left: `${((px.left / safeW) * 100).toFixed(3)}%`,
    top: `${((px.top / safeH) * 100).toFixed(3)}%`,
    width: `${((px.width / safeW) * 100).toFixed(3)}%`,
    height: `${((px.height / safeH) * 100).toFixed(3)}%`,
  };
}

/**
 * Converts a normalized image-space zoom origin `[ox, oy]` (`0..1`) into CSS
 * `transform-origin` percentages relative to `(stageW, stageH)`, guaranteed to
 * fall inside the displayed image rectangle.
 */
export function mapImageOriginToStagePct(
  originFrac: readonly [number, number],
  imgRect: DisplayedImageRect,
  stageW: number,
  stageH: number
): string {
  const ox = clamp(originFrac[0], 0, 1);
  const oy = clamp(originFrac[1], 0, 1);
  const px = imgRect.x + ox * imgRect.width;
  const py = imgRect.y + oy * imgRect.height;
  const xPct = (px / Math.max(1, stageW)) * 100;
  const yPct = (py / Math.max(1, stageH)) * 100;
  return `${xPct.toFixed(2)}% ${yPct.toFixed(2)}%`;
}

/**
 * Maps a pointer coordinate `(px, py)` in stage pixels onto normalized image
 * coordinates `(nx, ny)` in `[0, 1]` and reports whether the pointer actually
 * rests over the displayed artwork (not over the side/top matte).
 */
export function mapStagePointerToImageFrac(
  px: number,
  py: number,
  imgRect: DisplayedImageRect
): { nx: number; ny: number; insideImage: boolean } {
  const insideImage =
    px >= imgRect.x &&
    px <= imgRect.x + imgRect.width &&
    py >= imgRect.y &&
    py <= imgRect.y + imgRect.height;

  const nx = clamp((px - imgRect.x) / Math.max(1, imgRect.width), 0, 1);
  const ny = clamp((py - imgRect.y) / Math.max(1, imgRect.height), 0, 1);
  return { nx, ny, insideImage };
}
