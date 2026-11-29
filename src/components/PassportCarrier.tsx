import { pickFigureMotif } from '../../lib/guardian-game';
import type { ArtworkObject } from '../../lib/schema';
import { WalkingValdiviaGlyph, WalkingMayaScribeGlyph, WalkingGoldOrfebreGlyph } from './CrowdFigureGlyph';

const figures = { maya: WalkingMayaScribeGlyph, valdivia: WalkingValdiviaGlyph, chancay: WalkingGoldOrfebreGlyph };

export function PassportCarrier({ art, photo }: { art: ArtworkObject; photo: string }) {
  const Figure = figures[pickFigureMotif(art)];
  return (
    <svg className="passport-carrier" viewBox="0 0 180 64" aria-hidden="true">
      <path d="M20 54 Q75 26 153 53" fill="none" stroke="currentColor" strokeDasharray="3 5" />
      <circle cx="153" cy="53" r="3" fill="currentColor" />
      <g className="passport-traveler">
        <Figure size={54} animateWalk={false} />
        <image x="32" y="26" width="18" height="18" href={photo} />
      </g>
    </svg>
  );
}
