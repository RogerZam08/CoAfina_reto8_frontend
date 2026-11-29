import { Pause, Play } from 'lucide-react';
import { Toggle, ToggleIcon } from '@ui-sdk/react/toggle';
import { Procession } from './Procession';
import { processionCast } from './cast';
import { useProcessionPause } from './pause';
import { DOOR_COPY } from '../../../lib/copy-door';
import { useLanguage } from '../../context/LanguageContext';

/**
 * Medidas de la franja del desfile bajo la cabecera del Inicio. La portada las usa para que la
 * banda aterrice justo aquí al salir (barra de 64 px + borde de 1 px + 42 px de franja; el suelo es su borde inferior).
 */
import { HEADER_PROCESSION } from './header-metrics';

export { HEADER_PROCESSION };

/** Mismo reparto y mismo orden que la portada: al llegar desde ella, las figuras siguen andando (T-051). */
export function HeaderProcession() {
  const cast = processionCast(typeof window === 'undefined' ? 1440 : window.innerWidth);
  const { lang } = useLanguage();
  // T-061: la misma pausa que en la portada (WCAG 2.2.2); el nombre no cambia, el estado va en aria-pressed.
  const [paused, setPaused] = useProcessionPause();
  const label = DOOR_COPY[lang].pause;
  return (
    <div className="pz-header-strip" data-testid="header-procession" style={{ height: HEADER_PROCESSION.height }}>
      <div className="pz-header-ground" aria-hidden="true" />
      <Procession cast={cast} adultHeight={HEADER_PROCESSION.adultHeight} handoff="adopt" userPaused={paused} />
      <Toggle
        data-testid="header-procession-pause"
        pressed={paused}
        onPressedChange={setPaused}
        aria-label={label}
        title={label}
        className="pz-header-pause"
      >
        <ToggleIcon>{paused ? <Play size={14} /> : <Pause size={14} />}</ToggleIcon>
      </Toggle>
    </div>
  );
}
