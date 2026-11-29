#!/usr/bin/env bash
# Cuando estén las 11 pistas de voz en public/voz/, genera props.json y renderiza el video final.
# Textos de cada pista: public/voz/textos/<pista>.txt (uno por bloque/toma, 515 palabras en total).
set -euo pipefail
export LC_NUMERIC=C
cd "$(dirname "$0")"
PISTAS=(gancho problema recorrido-inicio recorrido-coleccion recorrido-detalle recorrido-mapa recorrido-tiempo recorrido-juego recorrido-museos fuentes cierre)
falta=0
for p in "${PISTAS[@]}"; do
  if [ -f "public/voz/$p.mp3" ]; then
    printf '%-22s %6.1f s\n' "$p" "$(ffprobe -v error -show_entries format=duration -of csv=p=0 "public/voz/$p.mp3")"
  else
    echo "FALTA public/voz/$p.mp3"; falta=1
  fi
done
[ "$falta" = 0 ] || exit 1
node sincronizar-subtitulos.mjs   # subtítulos al ritmo real de cada pista
npx remotion render Archivo out/amatohtli.mp4 --props=props.json --is-production=false --timeout=120000 --concurrency=6
ffprobe -v error -show_entries format=duration,size -of default=nw=1 out/amatohtli.mp4
