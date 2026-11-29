import type { FigurineKind } from './Figurine';

/** Reparto del desfile, el mismo en la portada y en la franja del Inicio (mismo orden, T-051). */
export const PROCESSION_CAST_DESKTOP: readonly FigurineKind[] = ['valdivia', 'olmeca', 'chupicuaro', 'perro', 'maya', 'chancay'];
export const PROCESSION_CAST_MOBILE: readonly FigurineKind[] = ['valdivia', 'olmeca', 'perro', 'maya'];
/** Por debajo de este ancho (px) el desfile lleva el reparto móvil. */
export const PROCESSION_MOBILE_MAX = 600;

export function processionCast(viewportWidth: number): readonly FigurineKind[] {
  return viewportWidth < PROCESSION_MOBILE_MAX ? PROCESSION_CAST_MOBILE : PROCESSION_CAST_DESKTOP;
}
