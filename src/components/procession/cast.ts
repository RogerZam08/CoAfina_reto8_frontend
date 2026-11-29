import type { FigurineKind } from './Figurine';

/** Reparto del desfile, el mismo en la portada y en la franja del Inicio (mismo orden, T-051). */
export const PROCESSION_CAST_DESKTOP: readonly FigurineKind[] = ['valdivia', 'chupicuaro', 'chancay', 'olmeca', 'nayarit', 'jalisco'];
export const PROCESSION_CAST_MOBILE: readonly FigurineKind[] = ['valdivia', 'chupicuaro', 'chancay', 'olmeca'];
/** Por debajo de este ancho (px) el desfile lleva el reparto móvil. */
export const PROCESSION_MOBILE_MAX = 600;

export function processionCast(viewportWidth: number): readonly FigurineKind[] {
  return viewportWidth < PROCESSION_MOBILE_MAX ? PROCESSION_CAST_MOBILE : PROCESSION_CAST_DESKTOP;
}
