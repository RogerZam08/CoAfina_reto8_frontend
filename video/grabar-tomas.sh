#!/usr/bin/env bash
# Graba las 11 tomas del guion v2 (T-062) contra la web viva, a 1440×900, en tiempo real.
# Uso: ./grabar-tomas.sh [toma ...]   (sin argumentos: todas; Puerta e Inicio van al final)
# Solo lectura sobre la web. Sesión propia de agent-browser; se cierra al terminar.
set -euo pipefail
cd "$(dirname "$0")"
base=${BASE:-http://127.0.0.1:3019}
session=${SESSION:-t062}
tmp=$(mktemp -d)
browser() { agent-browser --session "$session" "$@"; }
cleanup() { browser close >/dev/null 2>&1 || true; rm -rf "$tmp"; }
trap cleanup EXIT
mkdir -p public/tomas
browser open "$base/home" >/dev/null
browser set viewport 1440 900 >/dev/null
browser eval "localStorage.setItem('amatohtli-lang','es'); true" >/dev/null

# nombre ruta duración(s): las duraciones salen del guion v2 (docs/video/guion.md).
declare -A RUTA=([puerta]=/ [comparar]=/museums [inicio]=/home [coleccion]=/collection
  [detalle]=/object/cleveland-1962-32 [mapa]=/map [tiempo]=/timeline [juego]=/games
  [museos]=/museums [fuentes]='/museums#portal-datos-abiertos' [cierre]=/home)
declare -A DUR=([puerta]=20 [comparar]=22 [inicio]=20 [coleccion]=18 [detalle]=36 [mapa]=26
  [tiempo]=22 [juego]=26 [museos]=26 [fuentes]=30 [cierre]=22)
ORDEN=(comparar coleccion detalle mapa tiempo juego museos fuentes cierre puerta inicio)
if [[ $# -gt 0 ]]; then ORDEN=("$@"); fi

record() {
  local name=$1 d=${DUR[$1]}
  browser open "$base${RUTA[$name]}" >/dev/null
  browser wait 'h1' >/dev/null
  browser wait 1500 >/dev/null
  # La coreografía corre dentro de la página sin esperarla (el eval de agent-browser caduca a los ~30 s);
  # el script espera el tiempo de la toma con sleep.
  { cat tomas/_ayudante.js; echo '(async()=>{'; cat "tomas/$name.js"; echo '})(); true'; } > "$tmp/$name.js"
  browser record start "$tmp/$name.webm" --fps 24 >/dev/null
  browser eval --stdin < "$tmp/$name.js" >/dev/null
  sleep "$d"; sleep 1.6
  browser record stop >/dev/null
  # Recorta la entrada del grabador (0,5 s) y exige exactamente d·30 fotogramas.
  ffmpeg -nostdin -hide_banner -loglevel error -y -i "$tmp/$name.webm" -an -ss 0.5 -t "$d" \
    -vf fps=30 -c:v libx264 -threads 2 -preset fast -crf 24 -pix_fmt yuv420p "$tmp/clip.mp4"
  local n; n=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$tmp/clip.mp4")
  if [[ $n != $((d*30)) ]]; then echo "AVISO $name: $n fotogramas, se esperaban $((d*30))" >&2; fi
  mv "$tmp/clip.mp4" "public/tomas/$name.mp4"
  echo "ok $name ${d}s ($n fotogramas)"
}
for t in "${ORDEN[@]}"; do record "$t"; done
