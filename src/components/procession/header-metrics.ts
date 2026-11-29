/**
 * Medidas de la franja del desfile en la cabecera del Inicio. Viven aparte de `HeaderProcession.tsx`
 * para que la portada las importe sin arrastrar al paquete de entrada el diccionario ES/EN,
 * ui-sdk ni los iconos (T-57: el import directo subía la entrada de 93 a 113 KB gzip).
 */
export const HEADER_PROCESSION = {
  height: 42,
  groundFromTop: 65 + 42,
  adultHeight: 32,
} as const;
