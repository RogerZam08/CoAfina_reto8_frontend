# Plan del video · Amatohtli (CoAfina 2026, Reto 08)

Borrador de T-57, 29-nov 03:05 (−05). Se cierra el guion cuando la web esté lista (~08:00).

## Requisitos de entrega (Discord, Oscar Altuve)
- **Un único video en YouTube**, ≤ 5 min (objetivo **4:30**), con audio, **sin imágenes congeladas**, licencia **CC BY**, enlace al repo en la descripción.
- Jurado **no necesariamente programador**: se cuenta qué resuelve y cómo se usa; lo técnico, en 30 s.
- El README del repo lleva el enlace al video. **Ojo:** hoy `README.md` es la plantilla de AI Studio → hay que reescribirlo (ticket aparte).

## Estructura (4:30)
| Tiempo | Bloque | Qué se ve | Qué se dice (idea) |
|---|---|---|---|
| 0:00–0:20 | Gancho | Portada nueva: las figurillas caminando | Miles de piezas precolombinas viven lejos de donde nacieron, repartidas en museos que casi nadie puede visitar. |
| 0:20–0:45 | Problema | Fichas de museos distintas, en otros idiomas | Cada museo publica sus datos a su manera; reunirlos y contarlos bien es el reto 08. |
| 0:45–3:30 | Recorrido | Puerta → Inicio → Colección → Detalle (viaje origen → museo, lectura en voz alta) → Mapa → Línea de tiempo → Expedición → Para los museos | Una frase por pantalla: qué ves y para qué sirve. |
| 3:30–4:05 | Cómo está hecho | Fuentes y Colofón | Datos abiertos de N museos (cifra real al cerrar), nada inventado: lo que no se sabe se marca como ausente; ES/EN; accesible con teclado. |
| 4:05–4:30 | Cierre | Equipo, licencia CC BY, enlace al repo | Quiénes somos y dónde probarlo. |

## Producción
1. **Guion final** con las cifras reales de la web fusionada (07:30–08:00).
2. **Tomas**: grabación de pantalla continua a 1440×900 (navegador de Deska `preview_recording_*` o agent-browser), una toma por bloque, sin pausas congeladas.
3. **Voz**: ElevenLabs (Kepler conecta el MCP; sin claves en el chat). Español neutro, ~140 palabras/min → ~600 palabras.
4. **Montaje**: Remotion (skills `remotion-best-practices`, `remotion-captions`, `remotion-render`) o HyperFrames; subtítulos en español; 1920×1080, 30 fps.
5. **Música**: ninguna o una pista CC BY/CC0 citada en la descripción.
6. **Subida**: YouTube con licencia «Creative Commons: atribución»; la sube Kepler o la sube T-57 desde el navegador de Deska con su sesión y su visto bueno.
7. **README**: enlace al video + cómo correrlo + créditos del equipo y de las fuentes.

## Horario
08:00 guion · 08:30 tomas · 09:15 voz · 09:45 montaje · 10:30 render y revisión · **antes de 11:00 subido** · 11:15 README con enlace y push.
