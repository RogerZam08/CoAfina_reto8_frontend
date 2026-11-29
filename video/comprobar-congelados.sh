#!/usr/bin/env bash
# Busca fotogramas congelados en un video: imprime cada tramo quieto de 1 s o más
# y falla (código 1) si alguno supera 2 s (requisito del reto: sin imágenes congeladas).
# Uso: ./comprobar-congelados.sh out/amatohtli.mp4
set -uo pipefail
f=${1:?ruta del video}
log=$(ffmpeg -nostdin -hide_banner -i "$f" -vf "freezedetect=n=-60dB:d=1" -an -f null - 2>&1 | grep -E "freeze_(start|duration)")
echo "${log:-(ningún tramo quieto de 1 s o más)}"
tramos=$(grep -c freeze_duration <<<"$log")
largos=$(grep freeze_duration <<<"$log" | awk -F': ' '$2>2' | wc -l)
echo "tramos quietos ≥ 1 s: ${tramos} · tramos > 2 s: ${largos}"
[[ $largos -eq 0 ]]
