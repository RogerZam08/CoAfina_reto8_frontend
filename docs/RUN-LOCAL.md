# Arranque local de Amatohtli

Para explorar las 19 fichas curadas basta con [arrancar la web](#web). Para cargar las 751 piezas, inicia también el servidor del catálogo. Si quieres reproducir el modo PostgreSQL de la demostración, sigue los pasos de [PostgreSQL y API](#postgresql-y-api).

## Web

Con Node.js 22.12 o posterior y npm, ejecuta estos comandos en el repositorio del frontend:

```bash
npm install --legacy-peer-deps
npm run dev
```

Abre `localhost:3000` o la dirección que indique Vite. La web consulta la API en `127.0.0.1:3101`. Las imágenes remotas necesitan acceso a internet.

## Servidor del catálogo

Instala Bun 1.4.5 o posterior. El servidor vive en la carpeta `backend/` de este mismo repositorio:

```bash
cd backend
bun install --frozen-lockfile
```

Puedes abrir el catálogo completo desde la copia incluida en el repositorio. En el directorio del backend y sin configurar la conexión a la base de datos, ejecuta:

```bash
HOST=127.0.0.1 PORT=3101 bun run start
```

## PostgreSQL y API

Usa una base PostgreSQL 14 o posterior. Para una instalación nueva, el ejemplo utiliza PostgreSQL 16 con Docker. Pon una contraseña local en lugar de `TU_CLAVE_LOCAL` y usa la misma en el archivo `.env` del backend.

```bash
docker run -d --name amatohtli-pg-local \
  -p 127.0.0.1:55432:5432 -v amatohtli-pg-local-data:/var/lib/postgresql/data \
  -e POSTGRES_USER=amatohtli -e POSTGRES_DB=amatohtli \
  -e POSTGRES_PASSWORD=TU_CLAVE_LOCAL postgres:16

docker exec amatohtli-pg-local pg_isready -U amatohtli -d amatohtli
```

Cuando PostgreSQL acepte conexiones, copia `.env.example` a `.env` si aún no tienes ese archivo. Configura los valores de tu base de datos y el puerto de la API:

```dotenv
HOST=127.0.0.1
PORT=3101
DB_HOST=127.0.0.1
DB_PORT=55432
DB_USER=amatohtli
DB_NAME=amatohtli
DB_PASSWORD=TU_CLAVE_LOCAL
DB_SSL=false
```

Desde el directorio del backend, crea el esquema, importa la copia de las colecciones y arranca el servidor:

```bash
bun run init-schema
bun scripts/import-snapshot.js
bun run start
```

Comprueba el estado en `127.0.0.1:3101/api/health`. Debe indicar `status: ok`, `mode: postgres` y `totalArtworks: 751`. Si elegiste usar la copia del catálogo sin PostgreSQL, el modo es `snapshot`.

## Vinculación local y cabeceras HTTP de seguridad

- **Solo bucle local en desarrollo:** `package.json` (`"dev"`) y `vite.config.ts` vinculan el servidor Vite a `127.0.0.1:3000` y reenvían todas las rutas `/api/*` al backend local (`http://127.0.0.1:3101` por defecto o `API_TARGET`). La moderación y el bloqueo de escritura en aportes públicos viven en el backend, nunca en cabeceras HTTP confiadas en el proxy.
- **Plantilla para despliegue estático (`public/_headers`):** incluye `Content-Security-Policy` (`default-src 'self'`, `base-uri 'none'`, `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'self'`, `script-src 'self'`, fuentes Google y anfitriones de imagen permitidos), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), geolocation=(), microphone=()`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` y `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` (aplica en origen HTTPS/borde).

## Verificación visual y responsiva (`scripts/qa/e2e-check.mjs`)

El script recorre las 11 rutas reales en escritorio (`1440×1000`) y móvil (`390×844`), valida cero errores de página y cero desbordamiento horizontal, inicia el juego de Memorama y comprueba el cambio de idioma ES/EN sin añadir Playwright a `package.json`:

```bash
bun run preview -- --host 127.0.0.1 --port 4173 &
BASE_URL=http://127.0.0.1:4173 npx -y --package=playwright-core -- node scripts/qa/e2e-check.mjs
```
