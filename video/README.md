# Montaje del video de Amatohtli

Proyecto de montaje en Remotion (1920 × 1080 px, 30 fps) con 5 bloques y 11 tomas de pantalla reales, locución por bloque, subtítulos del guion v2 y la paleta del proyecto (`#F7F6F2`, `#141413`, `#B52F21`). La web ocupa todo el alto del cuadro (toma de 1440 × 900 escalada ×1,2 = 1728 × 1080); los rótulos y los subtítulos van encima.

Guion: `docs/video/guion.md` (v2, T-062). Plan y requisitos del reto: `docs/video/plan.md`.

---

## 1. Render completo (borrador sin voz)

- **Composición:** `Archivo`
- **Resolución y frecuencia:** 1920 × 1080 px, 30 fps
- **Duración:** 268 s (4:28, 8.040 fotogramas)
- **Salida:** `video/out/amatohtli.mp4` (en `.gitignore`; no se sube). Medido el 29-nov: **63,4 MB** (H.264 CRF 26 + AAC, 1,9 Mbps), 268,0 s, render de ~6,5 min en este equipo
- **Audio:** pista silenciosa hasta que lleguen las voces de ElevenLabs

```bash
cd video
npm ci                 # una vez
npm run render         # = remotion render Archivo out/amatohtli.mp4
```

Recorte de 30 s para evidencia (no hace falta renderizar todo):

```bash
npx remotion render Archivo out/recorte.mp4 --frames=3600-4499 --is-production=false
```

Comprobar que no hay imágenes congeladas (falla si algún tramo quieto pasa de 2 s):

```bash
./comprobar-congelados.sh out/amatohtli.mp4
```

---

## 2. Tomas de pantalla

Cada toma dura **exactamente** lo que dice el guion y no se repite en bucle (sin imágenes congeladas). Las coreografías (scroll continuo, clics, cambio de vista) están en `tomas/*.js`; el ayudante común, en `tomas/_ayudante.js`.

| Toma | Ruta | Duración |
|---|---|---|
| puerta | `/` | 20 s |
| comparar | `/museums` | 22 s |
| inicio | `/home` | 20 s |
| coleccion | `/collection` | 18 s |
| detalle | `/object/cleveland-1962-32` | 36 s |
| mapa | `/map` | 26 s |
| tiempo | `/timeline` | 22 s |
| juego | `/games` | 21 s |
| museos | `/museums` | 26 s |
| fuentes | `/museums#portal-datos-abiertos` → `/colofon` | 30 s |
| cierre | `/home` | 22 s |

Regrabar con la web activa en `http://127.0.0.1:3019` (tiempo real: ~1 min por toma, ~6 min en total):

```bash
cd video
./grabar-tomas.sh                 # todas (Puerta e Inicio al final)
./grabar-tomas.sh puerta inicio   # solo esas
```

Usa `agent-browser` (sesión `t062`, se cierra sola) a 1440 × 900 y pasa de 24 a 30 fps con ffmpeg. Solo lee la web. Guarda en `public/tomas/<nombre>.mp4`. Si cambias una duración, cámbiala también en `docs/video/guion.md` y ejecuta `npm run guion`.

Para sustituir una toma por otra más larga o editada, déjala en `public/final/<nombre>.mp4` y decláralo en `props.json`:

```json
{"media": {"Gancho": {"clips": {"puerta": {"file": "final/puerta.mp4"}}}}}
```

---

## 3. Voz de ElevenLabs (hueco listo)

Las pistas van en `public/voz/` (`.mp3` o `.wav`). El texto de cada pista está en la columna «Voz» de `docs/video/guion.md`.

| Bloque | Archivo | Duración de la toma |
|---|---|---|
| Gancho | `voz/gancho.mp3` | 20 s |
| Problema | `voz/problema.mp3` | 22 s |
| Recorrido | **una por toma**: `voz/recorrido-<toma>.mp3` (inicio, coleccion, detalle, mapa, tiempo, juego, museos) | 20 · 18 · 36 · 26 · 22 · 21 · 26 s |
| Fuentes | `voz/fuentes.mp3` | 30 s |
| Cierre | `voz/cierre.mp3` | 22 s |

En Recorrido, una sola pista de 140 s se desfasaría de las tomas; por eso va una por toma y cada una empieza en el fotograma 0 de su toma. Copia `props.example.json` a `props.json` y renderiza con las voces:

```bash
npx remotion render Archivo out/amatohtli.mp4 --props=props.json --is-production=false
```

`piezas` y `museos` (751 y 4) sustituyen `{{PIEZAS}}` y `{{MUSEOS}}` en subtítulos y rótulos.

### Subtítulos

1. **Borrador:** `src/guion.json`, generado desde `docs/video/guion.md` con `npm run guion`. Reparte las palabras por igual dentro de cada toma.
2. **Voz final:** con las marcas de tiempo por palabra de ElevenLabs (o Whisper), pásalas en `props.json` con la estructura `Caption` (`text`, `startMs`, `endMs`, `timestampMs`, `confidence`):

```json
{"media": {"Gancho": {"captions": {"puerta": [{"text": "Las figuras caminan hacia una puerta.", "startMs": 0, "endMs": 2600, "timestampMs": null, "confidence": null}]}}}}
```

---

## 4. Previsualización

```bash
npx remotion studio
```

Composiciones: `Archivo` (268 s), `Gancho` (20 s), `Problema` (22 s), `Recorrido` (174 s), `Fuentes` (30 s) y `Cierre` (22 s).
