#!/usr/bin/env bash
# Plan B de voz (solo si Kepler lo elige): genera las 11 pistas con Piper (local, sin cuenta).
# Uso: bash video/voz-piper.sh [voz]   voz: es_MX-claude-high (por defecto) | es_AR-daniela-high
# Requiere ~/piper-fallback/venv (piper-tts) y ~/piper-fallback/voces/<voz>.onnx
set -euo pipefail
export LC_NUMERIC=C
cd "$(dirname "$0")"
VOZ="${1:-es_MX-claude-high}"
PIPER="$HOME/piper-fallback/venv/bin/piper"
MODELO="$HOME/piper-fallback/voces/$VOZ.onnx"
mkdir -p public/voz
for t in public/voz/textos/*.txt; do
  n=$(basename "$t" .txt)
  "$PIPER" -m "$MODELO" -f "/tmp/voz-$n.wav" --length-scale 1.05 --sentence-silence 0.25 < "$t" 2>/dev/null
  ffmpeg -loglevel error -y -i "/tmp/voz-$n.wav" -af "loudnorm=I=-16:TP=-1.5:LRA=11" -codec:a libmp3lame -q:a 2 "public/voz/$n.mp3"
  printf '%-22s %6.1f s\n' "$n" "$(ffprobe -v error -show_entries format=duration -of csv=p=0 "public/voz/$n.mp3")"
done
echo "Listo: ahora bash video/voz-lista.sh"
