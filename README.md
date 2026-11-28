# Amatohtli — Explorador Multimuseo de Arte Precolombino (CoAfina 2026 · Reto 08)

Aplicación web desarrollada con **Vite + React + TypeScript + Tailwind CSS** para descubrir obras precolombinas conservadas en museos internacionales bajo licencias abiertas (*Wiki Loves Collective Memories*).

## Funcionalidades principales
- **Catálogo multimuseo armonizado:** Combina la muestra curada local (`data/objects.json`) con el archivo completo servido en vivo desde PostgreSQL (`/api/artworks`), integrando **Museum Rietberg**, **Cleveland Museum of Art** y **Birmingham Museum of Art** (~700 obras).
- **4 modos de exploración:** `[ GRILLA ]`, `[ LISTADO ]`, `[ GALERÍA ]` y `[ DIAMANTE ]`, con filtros encadenados (Región → Cultura → Material), filtro por museo y paginación.
- **Mapa interactivo y Línea de tiempo:** Visualización geográfica de origen-destino y recorrido cronológico.
- **Módulo educativo y comparador:** Minijuego *Guardián de la colección*, pasaporte de exploración y comparador de calidad de metadatos para museos.

## Requisitos
- Node.js v18+
- Backend de Amatohtli ejecutándose en local o desplegado en la nube.

## Instalación y ejecución local

1. **Instalar dependencias:**
```bash
npm install --legacy-peer-deps
```
*(También compatible con `bun install`)*

2. **Configurar variables de entorno:** Crea un archivo `.env.local` en la raíz del proyecto:
```env
VITE_API_URL=http://localhost:3001
```
*(Opcional: agrega `GEMINI_API_KEY=...` si utilizas funciones de IA en el entorno local).*

3. **Iniciar el servidor de desarrollo:**
```bash
npm run dev
```

## Despliegue (Vercel)
Configura la variable de entorno `VITE_API_URL` apuntando a la URL pública de tu backend desplegado (por ejemplo, en Render o Railway) y ejecuta el build estándar de Vite (`npm run build`).
