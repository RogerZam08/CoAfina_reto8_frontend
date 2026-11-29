/**
 * Image-rect focal geometry engine (v6 Fix 6).
 *
 * Computes the exact displayed image rectangle inside an `object-contain` stage
 * from `(stageW, stageH, naturalW, naturalH)` and converts normalized image-space
 * focal zones (`0..1` of the artwork itself, never of the stage) into clamped stage
 * coordinates. Guarantees focal boxes and zoom origins NEVER spill onto side/top
 * matte bars — even on ultra-tall vertical textiles like `rietberg-2025-936` (~1:8).
 */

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

interface VerifiedPhoto {
  image: string;
  source: string;
  zones: Partial<Record<FocalLayerId, NormalizedBox>>;
}

// Add only documented annotations for the exact photograph and layer.
const verifiedPhotos = new Map<string, VerifiedPhoto>();

export function verifiedZone(id: string, image: string, layer: FocalLayerId) {
  const photo = verifiedPhotos.get(id);
  return photo?.image === image ? photo.zones[layer] : undefined;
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
