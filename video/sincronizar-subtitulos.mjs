// Ajusta los subtítulos de cada toma a la duración real de su pista de voz y escribe props.json.
// Uso: node sincronizar-subtitulos.mjs   (tras generar public/voz/*.mp3)
import {readFileSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const guion = JSON.parse(readFileSync('src/guion.json', 'utf8'));
const props = JSON.parse(readFileSync('props.example.json', 'utf8'));
const pista = (block, shot) => block.id === 'Recorrido' ? `recorrido-${shot.id}` : block.id.toLowerCase();
const durMs = f => 1000 * Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
for (const block of guion) {
  const media = props.media[block.id] ??= {};
  media.captions ??= {};
  for (const shot of block.shots) {
    const voz = durMs(`public/voz/${pista(block, shot)}.mp3`);
    const fin = shot.captions.at(-1).endMs;
    const k = Math.min(voz, shot.duration * 1000) / fin;
    media.captions[shot.id] = shot.captions.map(c => ({...c, startMs: Math.round(c.startMs * k), endMs: Math.round(c.endMs * k)}));
    console.log(`${block.id}/${shot.id}: voz ${(voz / 1000).toFixed(1)} s de ${shot.duration} s`);
  }
}
writeFileSync('props.json', JSON.stringify(props, null, 2));
