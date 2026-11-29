// La locución del documento es la fuente de los subtítulos temporales del borrador.
import {readFileSync, writeFileSync} from 'node:fs';
const guion = readFileSync('../docs/video/guion.md', 'utf8');
const ids = ['puerta','comparar','inicio','coleccion','detalle','mapa','tiempo','juego','museos','fuentes','cierre'];
const seconds = (mark) => mark.split(':').reduce((v,n) => v*60+Number(n),0);
const blocks = [];
let count = 0;
for (const line of guion.split('\n')) {
  if (line.startsWith('## ') && line.includes(' · ')) blocks.push({id:line.slice(3).split(' · ')[0], shots:[]});
  if (!/^\| \d/.test(line)) continue;
  const [range,,voice] = line.slice(1,-1).split('|').map(v => v.trim());
  const [start,end] = range.split('–').map(seconds);
  const duration = end-start;
  const words = voice.split(/\s+/);
  const captions = [];
  let phrase = [];
  let begin = 0;
  for (const [i, word] of words.entries()) {
    phrase.push(word);
    if (phrase.length >= 10 || /[.?!,]$/.test(word) || i === words.length-1) {
      captions.push({text:phrase.join(' '), startMs:Math.round(begin/words.length*duration*1000),
        endMs:Math.round((i+1)/words.length*duration*1000),timestampMs:null,confidence:null});
      phrase = [];
      begin = i+1;
    }
  }
  blocks.at(-1).shots.push({id:ids[count++],duration,captions});
}
if (count !== ids.length) throw Error('Revisar correspondencia entre guion y tomas');
writeFileSync('src/guion.json', JSON.stringify(blocks,null,2)+'\n');
