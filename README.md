# Amatohtli — Explorador Multimuseo de Arte Precolombino (CoAfina 2026 · Reto 08)

Aplicación web bilingüe (**ES / EN**) desarrollada con **Vite + React 19 + TypeScript (strict) + Tailwind CSS v4** para descubrir obras precolombinas conservadas en museos internacionales bajo licencias abiertas (*Wiki Loves Collective Memories*).

## Funcionalidades principales
- **Arquitectura Offline-First con sincronización en vivo:** Pinta de inmediato la muestra verificada (`data/objects.json`) y sincroniza en segundo plano el catálogo completo servido desde el backend (`/api/artworks`, `/api/collections/readiness`, `/api/health`) con timeout seguro de 6 s, integrando **Museum Rietberg** (Vía 3 · Wikidata + Commons), **Cleveland Museum of Art** (Vía 1 · API institucional) y **Birmingham Museum of Art** (Vía 2 · Commons).
- **4 modos de exploración y filtros avanzados:** `[ GRILLA ]`, `[ LISTADO ]`, `[ GALERÍA ]` y `[ DIAMANTE ]`, con filtros encadenados (Región → Cultura → Material), filtro por vía de ingesta, selector rápido de museos, rango de años (`year_min` / `year_max`), piezas sin fecha (`sin_fecha`), ordenamiento por completitud y paginación real.
- **Mapa interactivo y Línea de tiempo comparativa:** Georreferenciación sobre costa Natural Earth con agrupación inteligente para catálogos amplios, vitrina de transparencia amazónica, filtros por museo/cultura y banda paralela Mesoamérica vs. Andes por horizonte cronológico.
- **Motor Curatorial Verificado (0 % IA externa) + Voces Plurales + Portal Open Data:** Asistente curatorial determinista local (`/api/ai/guide`, modo `verified-local`, cero alucinaciones ni API keys externas) con detección de intenciones y citas clicables, contribuciones comunitarias en cada ficha (`GET/POST /api/artworks/:id/contributions`), comparador visual lado a lado de 3 museos y descarga abierta en **JSON / CSV / GeoJSON / Markdown (`.md`)**.
- **Módulo educativo y trivias:** Minijuegos *Guardián de la colección*, *¿De dónde viene? ¿Dónde está hoy?*, *Perfil de explorador*, *Adivina la Cultura* y *¿De Dónde Es?* integrados con el Pasaporte de exploración.

## Requisitos
- **Bun 1.4+** (runtime y gestor de paquetes oficial del frontend; usa únicamente `bun.lock`).
- Backend de Amatohtli opcional para modo en vivo (`http://localhost:3001`); sin backend el frontend opera al 100 % en modo curado offline.

## Instalación y ejecución local

1. **Instalar dependencias:**
```bash
bun install
```

2. **Configurar variables de entorno:** Crea un archivo `.env.local` a partir de `.env.example`:
```env
VITE_API_URL=http://localhost:3001
APP_URL="http://localhost:3000"
```
*(Arquitectura 100 % libre de claves o servicios externos de IA.)*

3. **Scripts disponibles:**
```bash
bun run dev      # Servidor Vite en puerto 3000 (proxy /api e /images -> VITE_API_URL)
bun test         # Suite de pruebas unitarias (lib/*.test.ts)
bun run lint     # Verificación estricta TypeScript (tsc --noEmit)
bun run build    # Compilación de producción (dist/)
```

## Despliegue (Vercel)
Configura `VITE_API_URL` apuntando a la URL pública del backend y ejecuta `bun run build`.

