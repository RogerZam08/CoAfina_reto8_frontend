#!/usr/bin/env bash
# Convierte las pistas de OmniVoice (~/voz-clone/out/*.wav) en public/voz/<pista>.mp3 (loudnorm -16 LUFS)
# y comprueba que cada una cabe en su toma (duración en src/guion.json). Respalda las de Piper en out/voz-piper/.
set -euo pipefail
export LC_NUMERIC=C
cd "$(dirname "$0")/.."
ORIGEN="${1:-$HOME/voz-clone/out}"
mkdir -p out/voz-piper
for f in public/voz/*.mp3; do [ -f "out/voz-piper/$(basename "$f")" ] || cp "$f" out/voz-piper/; done
node -e '
const g=require("./src/guion.json");
for(const b of g)for(const s of b.shots){
  const p=b.id==="Gancho"?"gancho":b.id==="Problema"?"problema":b.id==="Fuentes"?"fuentes":b.id==="Cierre"?"cierre":"recorrido-"+s.id;
  console.log(p+" "+s.duration);
}' > /tmp/pistas-duracion.txt
mal=0
while read -r p dur; do
  [ -f "$ORIGEN/$p.wav" ] || { echo "FALTA $ORIGEN/$p.wav"; mal=1; continue; }
  ffmpeg -nostdin -loglevel error -y -i "$ORIGEN/$p.wav" -af "loudnorm=I=-16:TP=-1.5:LRA=11" -codec:a libmp3lame -q:a 2 "public/voz/$p.mp3"
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "public/voz/$p.mp3")
  if awk -v d="$d" -v m="$dur" 'BEGIN{exit !(d>m)}'; then est="NO CABE"; mal=1; else est="cabe"; fi
  printf '%-22s voz %5.1f s de %4s s  %s\n' "$p" "$d" "$dur" "$est"
done < /tmp/pistas-duracion.txt
exit $mal
