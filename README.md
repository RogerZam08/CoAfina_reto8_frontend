<p align="center">
  <img src="assets/amatohtli-logo.svg" alt="Logotipo de Amatohtli: una figurilla Valdivia dibujada en un sello bermellón" width="88" height="88" />
</p>

<h1 align="center">Amatohtli</h1>

<p align="center">
  Un archivo de arte precolombino que sigue cada pieza desde la región donde se hizo<br />
  hasta el museo que hoy la conserva. 751 piezas de 4 museos, con metadatos armonizados.
</p>

<p align="center">
  <a href="#estado"><img src="https://img.shields.io/badge/estado-CoAfina_2026_%C2%B7_Reto_08-B52F21" alt="Estado: entrega de CoAfina 2026, Reto 08" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white" alt="Vite" /></a>
  <a href="https://bun.sh/"><img src="https://img.shields.io/badge/Bun-14151A?logo=bun&logoColor=white" alt="Bun" /></a>
  <a href="https://www.postgresql.org/"><img src="https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/c%C3%B3digo-MIT-141413" alt="Licencia del código: MIT" /></a>
  <a href="#video"><img src="https://img.shields.io/badge/video-CC_BY_4.0-B52F21" alt="Video bajo CC BY 4.0" /></a>
</p>

<p align="center">
  <a href="#qué-es"><b>Qué es</b></a>
  &nbsp;&middot;&nbsp;
  <a href="#funciones"><b>Funciones</b></a>
  &nbsp;&middot;&nbsp;
  <a href="#cómo-funciona"><b>Arquitectura</b></a>
  &nbsp;&middot;&nbsp;
  <a href="#requisitos-del-reto"><b>Reto</b></a>
  &nbsp;&middot;&nbsp;
  <a href="#video"><b>Video</b></a>
  &nbsp;&middot;&nbsp;
  <a href="#licencias"><b>Licencias</b></a>
  &nbsp;&middot;&nbsp;
  <a href="#english-summary"><b>English</b></a>
</p>

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.webp" />
  <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.webp" />
  <img src="assets/hero-light.webp" alt="Amatohtli en escritorio y en teléfono. En tema claro, la portada con la procesión de figurillas y el recuento: 751 piezas de 4 museos. En sala oscura, la ficha del Panel con mujer noble maya del Cleveland Museum of Art, inventario 1962.32, licencia CC0" width="100%" />
</picture>

<p align="center"><sub>Capturas de la web en funcionamiento con el catálogo real, en español. La interfaz también está en inglés.</sub></p>

## Qué es

Muchas figuras, vasijas y tejidos de América se conservan hoy en museos lejos de su lugar de origen, y cada museo publica sus datos a su manera. Amatohtli reúne las piezas de cuatro colecciones en un solo archivo, con un esquema común, y cuenta el viaje de cada una hasta el museo que la conserva.

- **Un archivo, cuatro museos.** 751 piezas: 680 del Museum Rietberg (Zúrich), 44 del Cleveland Museum of Art, 15 del Museo Chileno de Arte Precolombino (Santiago) y 12 del Birmingham Museum of Art.
- **Datos honestos.** Si una fuente no publica la fecha, el inventario o el lugar de origen, la ficha lo dice. No se rellena nada.
- **Cada ficha cita su fuente.** Enlace al catálogo del museo, crédito y licencia de la fotografía en todas las piezas.
- **Hecho para el reto.** Responde al Reto 08 de CoAfina 2026, dentro del programa *Wiki Loves Collective Memories* de Wikimedia.

## Funciones

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/feature-atlas.webp" alt="Atlas de procedencias: mapa de América Latina con los Andes seleccionados y arcos hacia Zúrich, Cleveland, Birmingham y Santiago de Chile" width="100%" />
      <p><b>Atlas de procedencias</b><br />Elige una región de origen y mira qué museos conservan sus piezas. Las piezas sin origen registrado aparecen aparte.</p>
    </td>
    <td width="50%" valign="top">
      <img src="assets/feature-coleccion.webp" alt="Colección: buscador, filtros y una grilla de piezas con cultura, fecha, museo y región" width="100%" />
      <p><b>Colección</b><br />Busca por título, inventario o lugar, filtra y cambia entre Grilla, Listado y Galería.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/feature-detalle.webp" alt="Ficha del Panel con mujer noble maya: fotografía, material, dimensiones, época, licencia CC0 y enlaces al catálogo y a Wikimedia Commons" width="100%" />
      <p><b>Ficha de la pieza</b><br />Amplía la fotografía, escucha la ficha y sigue el viaje de la pieza hasta el sello de llegada al museo.</p>
    </td>
    <td width="50%" valign="top">
      <img src="assets/feature-linea-tiempo.webp" alt="Línea de tiempo: cuatro mil años en capítulos, del Formativo temprano al Posclásico, con un trazo que une las obras" width="100%" />
      <p><b>Línea de tiempo</b><br />Recorre cuatro mil años en cinco épocas. Las piezas sin fecha tienen un sexto capítulo propio.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/feature-pasaporte.webp" alt="Pasaporte de piezas: una figura Valdivia y la pregunta «¿De dónde salió y a qué museo llegó?» con dos rutas para elegir" width="100%" />
      <p><b>Pasaporte de piezas</b><br />Adivina de dónde salió cada pieza y a qué museo llegó para ganar sellos.</p>
    </td>
    <td width="50%" valign="top">
      <img src="assets/feature-equivalencias.webp" alt="Tabla de equivalencias de metadatos: cada campo de Amatohtli con su nombre en los cuatro museos, en The Met y la regla editorial" width="100%" />
      <p><b>Para los museos</b><br />Tabla de equivalencias, nueve recomendaciones, un comparador campo por campo y un validador de catálogos que funciona en el navegador.</p>
    </td>
  </tr>
</table>

También en la web:

- **Búsqueda rápida.** Pulsa <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> en Mac) para buscar piezas, culturas y museos, o pregunta a la Guía local, que responde solo con datos del archivo.
- **Dos idiomas.** Español e inglés, con el título original de cada pieza y su idioma.
- **Sin servidor también funciona.** Si la API no responde, la web abre una muestra de [19 fichas curadas](data/objects.json).

## Cómo funciona

```mermaid
flowchart LR
    Visitante["Visitante<br/>(navegador)"]

    subgraph Web["Web · React 19 + Vite"]
        App["src/<br/>rutas y vistas"]
        Muestra[("data/objects.json<br/>19 fichas curadas")]
    end

    subgraph API["backend/ · Express 5 sobre Bun"]
        Rest["/api/artworks<br/>paginación en SQL"]
        Guia["Guía local<br/>búsqueda sin servicios externos"]
        Copia[("catalog-snapshot.json<br/>copia de respaldo")]
    end

    PG[("PostgreSQL<br/>751 piezas armonizadas")]

    subgraph Fuentes["Fuentes abiertas"]
        CMA["Cleveland<br/>Open Access API"]
        WD["Wikidata +<br/>Wikimedia Commons"]
    end

    Visitante --> App
    App -->|HTTP| Rest
    App -.->|sin API| Muestra
    Rest <--> PG
    Rest -.->|sin PostgreSQL| Copia
    Rest --- Guia
    CMA -->|ingesta| PG
    WD -->|ingesta| PG
```

- **Web (`src/`, `lib/`).** React 19, TypeScript, Vite, Tailwind 4 y `motion`. Pide el catálogo a la API por páginas de 100 piezas.
- **API ([`backend/`](backend/README.md)).** Express 5 sobre Bun. Sirve las piezas con paginación en SQL, traduce los campos al español o al inglés y responde a la Guía local con búsqueda propia, sin llamadas a servicios externos.
- **PostgreSQL.** Guarda las 751 piezas con un esquema común. Si no hay base de datos, la API usa una copia del catálogo incluida en el repositorio.
- **Tres vías de ingesta.** Cleveland llega por su API Open Access. Rietberg llega por Wikidata y Wikimedia Commons. Birmingham y el Museo Chileno llegan por las fichas de Wikimedia Commons.

Más detalle: [arranque local de la web, la API y PostgreSQL](docs/RUN-LOCAL.md), [notas de datos de la muestra curada](data/NOTES.md) y [correcciones de la revisión de fuentes](backend/docs/CORRECCIONES-FUENTES-2026-11-28.md).

### Arrancarlo en tu equipo

Con Node.js 22.12 o posterior:

```bash
npm install --legacy-peer-deps
npm run dev
```

La web abre las 19 fichas curadas. Para las 751 piezas, arranca también la API con Bun 1.4.5 o posterior:

```bash
cd backend
bun install --frozen-lockfile
HOST=127.0.0.1 PORT=3101 bun run start
```

Sin configurar PostgreSQL, la API sirve la copia del catálogo. Para usar PostgreSQL, sigue la [guía de arranque local](docs/RUN-LOCAL.md#postgresql-y-api).

## Requisitos del reto

El Reto 08 pide dos cosas obligatorias. Las dos están en la web, en la página **Para los museos** (`/museums`).

### 1. Integrar varios museos con metadatos armonizados

Cuatro museos con esquemas distintos comparten los mismos campos en Amatohtli. Resumen de la tabla de equivalencias de la web (ruta `/museums#equivalencias-metadatos`):

| Campo de Amatohtli | Museum Rietberg | Cleveland Museum of Art | Birmingham Museum of Art | Museo Chileno de Arte Precolombino | Regla editorial |
| --- | --- | --- | --- | --- | --- |
| `inventory_number` | Inv.Nr. (2025.614) | `accession_number` (1962.32) | Inventario confirmado (1965.33) | Inventario, si consta en la fuente | Mostrar solo inventarios confirmados |
| `title_es` + `title_original` | Título en alemán | Título en inglés | Título original en inglés | Título de la ficha de Commons | Traducir al español sin perder el original ni su idioma |
| `date_start` / `date_end` | Wikidata, fecha más temprana y más tardía (revisada) | `creation_date_earliest` / `latest` | Rango de la ficha | Inicio y fin, si constan | Enteros negativos para a. C.; nunca un siglo inventado |
| `region` + `place_of_origin` | Región y país de la ficha | `culture` + `find_spot` / geografía | Lugar y cultura | Lugar y cultura, si constan | Cuatro áreas culturales; sin coordenadas inventadas |
| `catalog_url` + `license` | rietberg.ch · CC0 | clevelandart.org · CC0 | Ficha del museo o de Commons | Ficha de Commons | Fuente y licencia en cada pieza |

La web añade una columna con The Met, evaluado como quinto museo posible. Estado del catálogo actual, medido en la misma página:

| Enlace permanente al catálogo | Rango de fechas numérico | Dimensiones publicadas | Identificador de Wikidata |
| :---: | :---: | :---: | :---: |
| 751 de 751 | 689 de 751 | 751 de 751 | 677 de 751 |

### 2. Recomendaciones a las instituciones

Resumen de las nueve recomendaciones de la web (ruta `/museums#recomendaciones-museos`):

- **Forma de publicación.** Publiquen las fotografías con CC0 o dominio público, sin marcas de agua, y documenten toda corrección en un archivo público de notas.
- **Calidad de la foto.** Además de la miniatura y el original pesado, sirvan anchos intermedios estándar: 500, 960, 1280 y 1920 px.
- **Metadatos obligatorios.** Inventario, cultura, fechas de inicio y fin como enteros con signo, material, licencia y enlace al catálogo. Conserven el título original y su idioma, y separen la región cultural de las coordenadas de excavación.
- **Enlaces permanentes.** Den a cada ficha un URI persistente o un identificador de Wikidata (QID), que sobreviva a un rediseño de la web.
- **Ausencias declaradas.** Si una región no tiene piezas, déjenla vacía. Una vitrina vacía y declarada da más confianza que una rellena.

La página incluye un validador: un museo puede pegar un extracto de su catálogo y el navegador revisa esos mismos campos sin enviar nada a ningún servidor.

## Video

<!-- VIDEO_URL: sustituye "#video" por el enlace del video en los dos enlaces de esta sección. -->

<p align="center">
  <a href="#video"><img src="assets/video-thumb.webp" alt="Reproducir el video de presentación de Amatohtli. Primer capítulo, La puerta: la portada del archivo con la procesión de figurillas" width="100%" /></a>
</p>

[Ver el video de presentación](#video) · Licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es).

## Equipo

**Equipo Amatohtli · CoAfina 2026.** Nombres tal como constan en el historial de Git del proyecto:

- **Roger Zambrano** · backend con PostgreSQL, Birmingham Museum of Art y paginación; GeoCultura (con Anghelo)
- **Anghelo** · guía local, cuarto museo (Museo Chileno de Arte Precolombino), idioma ES/EN, voces plurales y datos abiertos
- **Jorge Ortega** · revisión de fuentes y datos abiertos (The Met, LACMA, Berna)
- **Luis y Stalin** · consolidación del mapa, el juego y la portada de museos (commit `6190b68`)
- **ValakZx** · web, diseño e integración

<!-- Kepler: confirmar nombres completos antes de la entrega. -->

Amatohtli parte del prototipo que BrandoLightx23 presentó en el Hackatón BAM BUAP 2026 ([web](https://github.com/BrandoLightx23/AMATOHTLI_FRONTEND) y [API](https://github.com/BrandoLightx23/AMATOHTLI_BACKEND) originales).

## Licencias

- **Código:** [MIT](LICENSE), © 2026 Equipo Amatohtli · CoAfina 2026.
- **Video de presentación:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es).
- **Tipografías:** SIL Open Font License. [Newsreader](https://github.com/google/fonts/blob/main/ofl/newsreader/OFL.txt) · [Plus Jakarta Sans](https://github.com/google/fonts/blob/main/ofl/plusjakartasans/OFL.txt) · [IBM Plex Mono](https://github.com/google/fonts/blob/main/ofl/ibmplexmono/OFL.txt).

La licencia MIT cubre solo el código. Las fotografías y los metadatos de las piezas conservan la licencia de su fuente:

| Museo | Piezas | Fuente | Licencia de las fotografías |
| --- | ---: | --- | --- |
| Museum Rietberg, Zúrich | 680 | Wikidata y Wikimedia Commons | CC0 1.0 |
| Cleveland Museum of Art | 44 | Cleveland Open Access | CC0 1.0 |
| Museo Chileno de Arte Precolombino, Santiago | 15 | Wikimedia Commons | CC BY-SA 3.0 o 4.0, según la foto |
| Birmingham Museum of Art | 12 | Wikimedia Commons | CC BY 3.0 |

La licencia de cada pieza viaja en su ficha y es la que manda. Las capturas de este README muestran el *Panel con mujer noble maya* del Cleveland Museum of Art (1962.32, CC0 1.0).

## Estado

**Entrega de CoAfina 2026, Reto 08 (29 de noviembre de 2026).** La web y la API funcionan con PostgreSQL y las 751 piezas.

<!-- DEMO_URL: añade aquí el enlace a la instancia pública cuando exista. -->

- Disponible: las nueve vistas, los dos idiomas, la Guía local, el validador de catálogos y la copia de respaldo sin base de datos.
- Evaluados, todavía sin integrar: The Met, LACMA y el Museo Histórico de Berna.
- Pendiente: la instancia pública.

## English summary

**Amatohtli** is a pre-Columbian art archive built for CoAfina 2026 Challenge 08, part of Wikimedia's *Wiki Loves Collective Memories*. It brings together **751 artworks from four museums** (Museum Rietberg, Cleveland Museum of Art, Museo Chileno de Arte Precolombino and Birmingham Museum of Art) under one harmonized metadata schema, and follows each piece from its documented region of origin to the museum that holds it today. Missing data is shown as missing, never filled in.

It answers both mandatory requirements of the challenge: a **metadata equivalence table** across the four museums, and **recommendations for heritage institutions** on licensing, image widths, required fields and persistent links, both on the *For museums* page (`/museums`). The web app uses React 19, TypeScript and Vite; the API in `backend/` runs Express 5 on Bun with PostgreSQL. Use the ES/EN switch to browse in English. Code is [MIT](LICENSE); the video is CC BY 4.0; each artwork keeps its source license.
