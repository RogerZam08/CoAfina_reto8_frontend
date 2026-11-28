# Amatohtli Demo — Notas de datos y depuración (`data/NOTES.md`)

Este conjunto curado contiene **19 obras reales y verificadas** procedentes de dos instituciones museísticas, armonizadas bajo un esquema único para demostrar el flujo de exploración, el filtrado multimuseo y la línea de tiempo cronológicamente honesta.

- **13 obras del Museum Rietberg, Zúrich** (Donación Anne-Marie y Caspar Reinhart, Wikimedia Commons + Wikidata + catálogo `rietberg.ch/sammlungen/…`, licencia CC0).
- **6 obras del Cleveland Museum of Art, Cleveland** (Open Access API `openaccess-api.clevelandart.org` + Wikimedia Commons, licencia CC0).

---

## 1. Fuentes verificadas por obra

| ID | Museo | Inventario | Título en español | Título original | Fuente / Catálogo | Wikidata QID |
|---|---|---|---|---|---|---|
| `cleveland-1962-32` | Cleveland Museum of Art | `1962.32` | Panel con mujer noble maya | Panel with Royal Woman | https://clevelandart.org/art/1962.32 | `null` |
| `rietberg-2025-497` | Museum Rietberg, Zürich | `2025.497` | Figura de Chupícuaro | Figur | https://rietberg.ch/sammlungen/2025-497 | `Q140161522` |
| `rietberg-2025-498` | Museum Rietberg, Zürich | `2025.498` | Figura de Chupícuaro (atribución probable) | Chupicuaro Figur (?) | https://rietberg.ch/sammlungen/2025-498 | `Q140161523` |
| `rietberg-2025-614` | Museum Rietberg, Zürich | `2025.614` | Figura de la cultura Valdivia | Figur | https://rietberg.ch/sammlungen/2025-614 | `Q140161654` |
| `rietberg-2025-616` | Museum Rietberg, Zürich | `2025.616` | Figura Valdivia en arcilla | Figur | https://rietberg.ch/sammlungen/2025-616 | `Q140161656` |
| `rietberg-2025-689` | Museum Rietberg, Zürich | `2025.689` | Cabeza de jaguar Tumaco-La Tolita | Jaguar-Kopf | https://rietberg.ch/sammlungen/2025-689 | `Q140161739` |
| `rietberg-2025-389` | Museum Rietberg, Zürich | `2025.389` | Piedra con rostro de estilo Mezcala | Stein mit Gesicht | https://rietberg.ch/sammlungen/2025-389 | `Q140161400` |
| `rietberg-2025-1169` | Museum Rietberg, Zürich | `2025.1169` | Cinturón / faja textil | Gürtel | https://rietberg.ch/sammlungen/2025-1169 | `Q140161926` |
| `cleveland-1940-509` | Cleveland Museum of Art | `1940.509` | Adorno frontal de oro Nasca | Forehead Ornament | https://clevelandart.org/art/1940.509 | `null` |
| `cleveland-1990-181` | Cleveland Museum of Art | `1990.181` | Vaso pintado con gobernante y escriba | Painted Vase with Ruler and Scribe | https://clevelandart.org/art/1990.181 | `null` |
| `cleveland-1990-180` | Cleveland Museum of Art | `1990.180` | Vasija con jugador de pelota (estilo Chocholá) | Vessel with Ballplayer | https://clevelandart.org/art/1990.180 | `null` |
| `rietberg-2025-458` | Museum Rietberg, Zürich | `2025.458` | Vasija trípode maya | Dreifussgefäss | https://rietberg.ch/sammlungen/2025-458 | `Q140161480` |
| `cleveland-1954-588` | Cleveland Museum of Art | `1954.588` | Nariguera de oro Sinú | Nose Ornament | https://clevelandart.org/art/1954.588 | `null` |
| `cleveland-1995-244` | Cleveland Museum of Art | `1995.244` | Espátula ritual taína | Spatula | https://clevelandart.org/art/1995.244 | `null` |
| `rietberg-2025-1172` | Museum Rietberg, Zürich | `2025.1172` | Tejido con motivos animales | Gewebe mit Tiermuster | https://rietberg.ch/sammlungen/2025-1172 | `Q140161929` |
| `rietberg-2025-343` | Museum Rietberg, Zürich | `2025.343` | Cuenco purépecha | Schale | https://rietberg.ch/sammlungen/2025-343 | `Q140161350` |
| `rietberg-2025-1289` | Museum Rietberg, Zürich | `2025.1289` | Figura de ave Nariño | Vogelfigur | https://rietberg.ch/sammlungen/2025-1289 | `Q140162005` |
| `rietberg-2025-936` | Museum Rietberg, Zürich | `2025.936` | Faja textil inca | Gurt | https://rietberg.ch/sammlungen/2025-936 | `Q140161918` |
| `rietberg-2025-424` | Museum Rietberg, Zürich | `2025.424` | Vasija chimú | Gefäss | https://rietberg.ch/sammlungen/2025-424 | `Q140161440` |

*(Nota: el archivo contiene exactamente 19 obras — 13 de Rietberg y 6 de Cleveland — dentro del rango curado de 12–20 objetos).*

---

## 2. Correcciones aplicadas a los datos originales

1. **Fechas Valdivia (`2025.614` y `2025.616`):**
   - **Original en Wikidata / BD anterior:** `earliest: -2300`, `latest: +2000` (`"2300 a. C. – 2000 d. C."`), lo que hacía que el analizador antiguo `CAST_YEAR_NATIVO` clasificara ambas figurillas en «Siglo 21».
   - **Corregido:** `date_start: -2300`, `date_end: -2000`, `date_label: "c. 2300 – 2000 a. C."`, `era: "Formativo temprano"`.
2. **Horquilla cronológica Chimú (`2025.424`):**
   - **Original en Wikidata (`Q140161440`):** `100 – 1470 d. C.`.
   - **Corregido:** `date_start: 900`, `date_end: 1470`, `date_label: "900 – 1470 d. C."` (horizonte histórico de la cultura Chimú en el Intermedio tardío).
3. **Títulos en alemán sin traducir (Museum Rietberg):**
   - **Original:** `Figur`, `Gürtel`, `Gurt`, `Gefäss`, `Schale`, `Stein mit Gesicht`, `Jaguar-Kopf`, `Gewebe mit Tiermuster`, `Dreifussgefäss`, `Vogelfigur`.
   - **Corregido:** traducidos al español mediante el diccionario determinista `lib/dictionary.ts` preservando `title_original` y `title_original_lang: "de"` en el expediente.
4. **Región y lugar de origen normalizados:**
   - **Original:** cadenas mixtas como `"Perú, México, Peru"`, valores vacíos en `2025.614` / `2025.616` o centroides de país presentados como sitio arqueológico.
   - **Corregido:** cada pieza declara explícitamente `place_of_origin` y una de cuatro grandes áreas culturales (`Mesoamérica`, `Andes`, `Caribe`, `Amazonía`), sin inventar coordenadas de excavación inexistentes.
5. **URLs de miniaturas de Wikimedia Commons y anchos responsivos (`lib/images.ts`):**
   - **Hallazgo verificado (HTTP HEAD, 27 nov 2026):** Wikimedia Thumbor rechaza anchos fuera de su lista oficial (`/400px-`, `/800px-`, `/1200px-`, `/1600px-`) con **HTTP 400**, y responde **HTTP 200** únicamente en los buckets oficiales **`500px`, `960px`, `1280px`, `1920px`**.
   - **Solución v4:** `lib/images.ts` genera `srcSet` verificado con `500w / 960w / 1280w / 1920w` según el rol visual: héroe/puerta/portadas usan `1280w` en escritorio y `960w` en móvil (p. ej. el panel maya `1962.32` pasa de 94 KB a `500w` borroso a **582 KB a `1280w`** frente a 9.45 MB del original), las tarjetas se mantienen en `500w`, y `2025.936` (`Faja textil inca`, original de `452 px`) nunca se reescala.
   - **Autocuración de 3 rutas hash obsoletas sin tocar `data/objects.json`:** las entradas `2025.389` (`/3/3e/`), `2025.343` (`/4/49/`) y `2025.424` (`/1/12/`) devolvían HTTP 404 por cambio de hash MD5 en Commons; `lib/images.ts` las resuelve en tiempo de ejecución hacia sus rutas vivas verificadas HTTP 200 (`/b/b3/`, `/4/46/`, `/9/99/`) con respaldo adicional a `Special:FilePath/<archivo>?width=<bucket>`. Las obras de Cleveland mantienen además `image_fallback` hacia `openaccess-cdn.clevelandart.org`.

---

## 3. Obras excluidas y motivo

- **Copa Kuba (`2025.336`, Museum Rietberg, República Democrática del Congo):** excluida explícitamente por ser arte africano y no patrimonio precolombino americano.
- **Obras amazónicas no verificadas:** durante la curaduría en Wikimedia Commons y la Open Access API del Cleveland Museum of Art no se encontró una pieza amazónica precolombina con inventario, catálogo permanente e imagen CC0 verificables en el mismo conjunto. En lugar de inventar una obra, la región **Amazonía** aparece en el mapa con contador `0` y explicación transparente de su ausencia en esta muestra piloto.
- **Obras sin fecha en esta muestra:** todas las piezas seleccionadas de Rietberg y Cleveland contaban con datación verificada; la agrupación **«Fecha desconocida»** en la línea de tiempo se mantiene al final como destino explícito y separado (nunca asignado a un siglo falso) para piezas sin fecha del catálogo completo.

---

## 4. Muestras cromáticas verificadas por obra (v5, Listado)

Tres tonos representativos (sombra, tono medio y luz) muestreados una sola vez directamente sobre los píxeles de las 19 fotografías oficiales de Wikimedia Commons (excluyendo fondos neutros de estudio > 236 de luminancia), almacenados como referencia estática en `lib/swatches.ts` sin cálculo en tiempo de ejecución:

| ID | Obra | Sombra | Medio | Luz |
|---|---|---|---|---|
| `cleveland-1962-32` | Panel con mujer noble maya | `#6c5746` | `#907966` | `#a9927e` |
| `rietberg-2025-497` | Figura de Chupícuaro | `#3a2315` | `#6f4f3a` | `#a68068` |
| `rietberg-2025-498` | Figura de Chupícuaro (atribución probable) | `#443223` | `#755944` | `#9e8269` |
| `rietberg-2025-614` | Figura de la cultura Valdivia | `#493f30` | `#706350` | `#948672` |
| `rietberg-2025-616` | Figura Valdivia en arcilla | `#25221c` | `#484037` | `#6b5e52` |
| `rietberg-2025-689` | Cabeza de jaguar Tumaco-La Tolita | `#3b3427` | `#7a6c56` | `#9e8e76` |
| `rietberg-2025-389` | Piedra con rostro de estilo Mezcala | `#383736` | `#52514f` | `#7a7773` |
| `rietberg-2025-1169` | Cinturón / faja textil | `#392013` | `#6b4323` | `#d3c5ab` |
| `cleveland-1940-509` | Adorno frontal de oro Nasca | `#534543` | `#74615c` | `#97857f` |
| `cleveland-1990-181` | Vaso pintado con gobernante y escriba | `#683d27` | `#976b4a` | `#b69d7f` |
| `cleveland-1990-180` | Vasija con jugador de pelota (estilo Chocholá) | `#362e2a` | `#4a3f3b` | `#665955` |
| `rietberg-2025-458` | Vasija trípode maya | `#644226` | `#805e41` | `#a08060` |
| `cleveland-1954-588` | Nariguera de oro Sinú | `#b09967` | `#b7b5b1` | `#c0beb9` |
| `cleveland-1995-244` | Espátula ritual taína | `#2e2e2e` | `#434343` | `#ad9674` |
| `rietberg-2025-1172` | Tejido con motivos animales | `#8a5b35` | `#a57946` | `#b18854` |
| `rietberg-2025-343` | Cuenco purépecha | `#5f3221` | `#835844` | `#a37f68` |
| `rietberg-2025-1289` | Figura de ave Nariño | `#473f2c` | `#6e644a` | `#bcb5a4` |
| `rietberg-2025-936` | Faja textil inca | `#3b171c` | `#522327` | `#764241` |
| `rietberg-2025-424` | Vasija chimú | `#30271f` | `#56473b` | `#7e6b58` |

---

## 5. Fracciones focales relativas a la imagen mostrada (v6, `lib/focal.ts`)

Para evitar que las zonas focales («Material», «Técnica», «Inscripción / Detalle») o el origen de zoom caigan sobre márgenes en obras verticales estrechas como `rietberg-2025-936` (*Faja textil inca*, relación aproximada 1:5–1:8), todas las cajas focales se almacenan como **fracciones de la imagen real (`0..1`)** y se proyectan al rectángulo visible `object-contain` calculado con `naturalWidth` / `naturalHeight`:

| Perfil de relación | Capa | Escala | Origen imagen (`[ox, oy]`) | Caja imagen (`x, y, w, h`) |
|---|---|---:|---|---|
| Estándar (`w/h >= 0.45`) | `01 · Superficie` | `1.00×` | `[0.50, 0.50]` | `0.04, 0.04, 0.92, 0.92` |
| Estándar (`w/h >= 0.45`) | `02 · Material` | `1.55×` | `[0.50, 0.46]` | `0.20, 0.24, 0.56, 0.44` |
| Estándar (`w/h >= 0.45`) | `03 · Técnica` | `1.85×` | `[0.60, 0.62]` | `0.34, 0.44, 0.48, 0.38` |
| Estándar (`w/h >= 0.45`) | `04 · Inscripción / Detalle` | `2.00×` | `[0.42, 0.28]` | `0.16, 0.12, 0.50, 0.34` |
| Vertical estrecha (`w/h < 0.45`, p. ej. `2025.936`) | `01 · Superficie` | `1.00×` | `[0.50, 0.50]` | `0.04, 0.03, 0.92, 0.94` |
| Vertical estrecha (`w/h < 0.45`, p. ej. `2025.936`) | `02 · Material` | `1.55×` | `[0.50, 0.46]` | `0.06, 0.34, 0.88, 0.24` |
| Vertical estrecha (`w/h < 0.45`, p. ej. `2025.936`) | `03 · Técnica` | `1.85×` | `[0.50, 0.68]` | `0.06, 0.58, 0.88, 0.24` |
| Vertical estrecha (`w/h < 0.45`, p. ej. `2025.936`) | `04 · Inscripción / Detalle` | `2.00×` | `[0.50, 0.24]` | `0.06, 0.12, 0.88, 0.24` |


