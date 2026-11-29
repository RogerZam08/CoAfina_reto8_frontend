import { pickFigureMotif } from '../../lib/guardian-game';
import type { ArtworkObject } from '../../lib/schema';
import { FIGURINE_SOURCES, figurineSrc, type FigurineKind } from './procession/Figurine';

/** T-070: el viajero es una figurilla fotografiada del archivo (Mesoamérica sin pieza maya con foto → Jalisco). */
const figures: Record<ReturnType<typeof pickFigureMotif>, FigurineKind> = { maya: 'jalisco', valdivia: 'valdivia', chancay: 'chancay' };

export function PassportCarrier({ art, photo }: { art: ArtworkObject; photo: string }) {
  const kind = figures[pickFigureMotif(art)];
  const h = 46;
  const w = h * FIGURINE_SOURCES[kind].ratio;
  return (
    <svg className="passport-carrier" viewBox="0 0 180 64" aria-hidden="true">
      <path d="M20 54 Q75 26 153 53" fill="none" stroke="currentColor" strokeDasharray="3 5" />
      <circle cx="153" cy="53" r="3" fill="currentColor" />
      <g className="passport-traveler">
        <image x={10} y={56 - h} width={w} height={h} href={figurineSrc(kind, 160)} />
        <image x={10 + w - 4} y={26} width="18" height="18" href={photo} />
      </g>
    </svg>
  );
}
