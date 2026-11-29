# ADR 0004 · Un solo trazo para el recorrido cronológico

29 de noviembre de 2026 · Adoptada en T-037

## Contexto

En el capítulo Clásico, la captura de escritorio muestra dos señales simultáneas de avance: la pista horizontal con porcentaje y el zigzag que atraviesa la página. En móvil se ve la pista, pero los seis destinos directos quedan ocultos. Kepler eligió conservar el recorrido ilustrado. [Comparación en ambos tamaños](../artifacts/T-037/index.html)

## Decisión

El zigzag comunica el avance continuo. Un índice fijo de seis botones salta a los capítulos. La época en pantalla aparece en bermellón y negrita, con su nombre completo disponible para el lector de pantalla y un único estado de ubicación actual. «Sin fecha» conserva su propio destino.

## Alternativas

Retirar toda la franja liberaría espacio, pero obligaría a recorrer los capítulos intermedios. Conservar solo las flechas permitiría moverse entre vecinos, aunque un salto entre extremos exigiría cinco activaciones. El índice resuelve ese salto en una.

## Consecuencias

Los seis destinos ocupan una fila de 52 px en escritorio y dos filas que suman 96 px en móvil. El margen de llegada reserva espacio al índice y a la cabecera. Se retiran el porcentaje, la pista interactiva y la actualización de estado React ligada al porcentaje. El salto conserva la preferencia de movimiento reducido. [Mediciones en Chromium](../evidencia/T-037/navegador.txt)
