import React from 'react';
import {AbsoluteFill, Audio, Composition, OffthreadVideo, Series, interpolate, registerRoot, spring, staticFile, useCurrentFrame} from 'remotion';
import '@fontsource/newsreader/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import blocks from './guion.json';

const fps = 30;
const format = {fps,width:1920,height:1080};
const frames = block => fps * block.shots.reduce((sum,shot) => sum + shot.duration,0);
const defaults = {piezas:751,museos:4,media:{}};
const PAPEL = '#F7F6F2', OBSIDIANA = '#141413', BERMELLON = '#B52F21', BERMELLON_CLARO = '#F07465';
// Título breve de cada toma (rótulo sobre la pantalla; el protagonista es la web).
const headings = {puerta:'La puerta',comparar:'Una pieza, varias fuentes',inicio:'Inicio',coleccion:'Colección',detalle:'La ficha',mapa:'Atlas de procedencias',tiempo:'Línea de tiempo',juego:'Pasaporte de piezas',museos:'Para los museos',fuentes:'Fuentes y límites',cierre:'Amatohtli'};

// La toma de 1440×900 se escala ×1,2 → 1728×1080: ocupa todo el alto del cuadro (pantalla completa).
const CLIP = {width:1728,height:1080};

function Titulo({label, text}) {
  const frame = useCurrentFrame();
  const enter = spring({frame, fps, config:{damping:200}, durationInFrames:18});
  const leave = interpolate(frame, [86, 104], [0, 1], {extrapolateLeft:'clamp', extrapolateRight:'clamp'});
  if (frame > 104) return null;
  return <div style={{position:'absolute', left:150, bottom:210, background:PAPEL, color:OBSIDIANA, borderLeft:'6px solid '+BERMELLON,
    padding:'18px 34px 20px 28px', transform:`translateY(${(1-enter)*40 + leave*-24}px)`, opacity:enter*(1-leave), boxShadow:'0 14px 40px rgba(20,20,19,.35)'}}>
    <div style={{fontFamily:'IBM Plex Mono', fontSize:22, letterSpacing:'.08em', color:BERMELLON, textTransform:'uppercase'}}>{label}</div>
    <div style={{font:'64px/1.05 Newsreader', marginTop:6}}>{text}</div>
  </div>;
}

function Creditos() {
  const frame = useCurrentFrame();
  const enter = spring({frame:frame-60, fps, config:{damping:200}, durationInFrames:24});
  return <div style={{position:'absolute', right:150, top:120, width:560, background:OBSIDIANA, color:PAPEL, borderLeft:'6px solid '+BERMELLON_CLARO,
    padding:'26px 32px', fontFamily:'Plus Jakarta Sans', fontSize:27, lineHeight:1.5, transform:`translateX(${(1-enter)*80}px)`, opacity:enter}}>
    <div style={{fontFamily:'IBM Plex Mono', fontSize:22, color:BERMELLON_CLARO}}>CoAfina 2026 · Reto 08</div>
    <div style={{font:'54px/1.05 Newsreader', margin:'8px 0 12px'}}>Amatohtli</div>
    Anghelo · Jorge Ortega<br/>Roger Zambrano · ValakZx<br/>Video · CC BY<br/>Repositorio en la descripción
  </div>;
}

function Scene({shot, block, blockIndex, options, piezas, museos}) {
  const frame = useCurrentFrame();
  const clip = options.clips?.[shot.id] ?? {file:'tomas/'+shot.id+'.mp4'};
  const time = 1000*frame/fps;
  const fill = text => text.replaceAll('{{PIEZAS}}',String(piezas)).replaceAll('{{MUSEOS}}',String(museos));
  const caption = (options.captions?.[shot.id] ?? shot.captions).find(c => time>=c.startMs && time<c.endMs);
  const voz = options.voces?.[shot.id];
  return <AbsoluteFill style={{background:OBSIDIANA, fontFamily:'Plus Jakarta Sans'}}>
    <div style={{position:'absolute', left:(1920-CLIP.width)/2, top:0, width:CLIP.width, height:CLIP.height, overflow:'hidden'}}>
      <OffthreadVideo muted src={staticFile(clip.file)} style={{width:CLIP.width, height:CLIP.height, objectFit:'cover'}}/>
    </div>
    <Titulo label={String(blockIndex+1).padStart(2,'0')+' · '+block.id} text={headings[shot.id]}/>
    {shot.id==='cierre' && <Creditos/>}
    {caption && <div style={{position:'absolute', left:0, right:0, bottom:48, display:'flex', justifyContent:'center'}}>
      <div style={{maxWidth:1480, background:'rgba(20,20,19,.9)', color:PAPEL, padding:'16px 34px', borderRadius:6, textAlign:'center', fontSize:40, lineHeight:1.25}}>
        {fill(caption.text)}
      </div>
    </div>}
    <div style={{position:'absolute', left:0, bottom:0, height:6, background:BERMELLON_CLARO, width:(100*frame/(fps*shot.duration))+'%'}}/>
    {voz && <Audio src={staticFile(voz)}/>}
  </AbsoluteFill>;
}
function Block({block,blockIndex = blocks.findIndex(b => b.id===block.id),media,piezas,museos}) {
  const options = media[block.id] ?? {};
  return <AbsoluteFill>
    <Series>{block.shots.map(shot=><Series.Sequence key={shot.id} durationInFrames={fps*shot.duration}>
      <Scene {...{shot,block,blockIndex,options,piezas,museos}}/>
    </Series.Sequence>)}</Series>
    {/* Hueco de la voz: una pista por bloque, o `voces` por toma (Recorrido). Sin voz: silencio. */}
    {!options.voces && <Audio src={staticFile(options.voz ?? 'silencio.m4a')} loop={!options.voz}/>}
  </AbsoluteFill>;
}
function Archivo(props) {
  return <Series>{blocks.map((block,i)=><Series.Sequence key={block.id} durationInFrames={frames(block)}>
    <Block {...props} block={block} blockIndex={i}/>
  </Series.Sequence>)}</Series>;
}
function Root() {
  return <>
    <Composition id="Archivo" component={Archivo} {...format} defaultProps={defaults} durationInFrames={blocks.reduce((sum,b)=>sum+frames(b),0)}/>
    {blocks.map(block=><Composition key={block.id} id={block.id} component={Block} {...format} defaultProps={{...defaults,block}} durationInFrames={frames(block)}/>)}
  </>;
}
registerRoot(Root);
