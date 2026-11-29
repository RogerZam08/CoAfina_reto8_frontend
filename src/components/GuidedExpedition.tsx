import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@ui-sdk/react/button';
import { ArrowLeft, ArrowRight, Compass, Pause, Play, RotateCcw, X } from 'lucide-react';
import { atlasCounts, atlasMuseums, referencePoints } from '../../lib/atlas';
import { catalogStats } from '../../lib/catalog-stats';
import { detailDescription } from '../../lib/copy-detail-data';
import { expeditionCopy } from '../../lib/copy-expedition';
import { guidedCatalogText } from '../../lib/guided-catalog';
import { localizedTitle, translateEraSuffix } from '../../lib/i18n-data';
import type { ArtworkObject } from '../../lib/schema';
import { useCollection } from '../context/CollectionContext';
import { useLanguage } from '../context/LanguageContext';
import mayaPhoto from '../assets/expedicion/cleveland-1962-32.webp';
import valdiviaPhoto from '../assets/expedicion/rietberg-2025-614.webp';
import chancayPhoto from '../assets/expedicion/rietberg-2025-1172.webp';
import { AtlasDrawing } from './AtlasDrawing';
import { useCompactAtlas } from './useCompactAtlas';
import './guided-expedition.css';

const works = [
  { id: 'cleveland-1962-32', photo: mayaPhoto },
  { id: 'rietberg-2025-614', photo: valdiviaPhoto },
  { id: 'rietberg-2025-1172', photo: chancayPhoto },
];
const stopCount = works.length + 2;
const stopDuration = 12000;

function GuidedMap({ objects }: { objects: readonly ArtworkObject[] }) {
  const compact = useCompactAtlas();
  return (
    <div className="atlas guided-atlas">
      <AtlasDrawing region="mesoamerica" counts={atlasCounts(objects)}
        museums={atlasMuseums(objects, compact ? 'compact' : 'wide')}
        refs={referencePoints(objects, 'mesoamerica')} compact={compact} initialLoad={!objects.length} />
    </div>
  );
}

interface GuidedExpeditionProps {
  objects: readonly ArtworkObject[];
  onExitGuided: () => void;
}

export function GuidedExpedition({ objects, onExitGuided }: GuidedExpeditionProps) {
  const { lang } = useLanguage();
  const { loading, syncing, syncFailed } = useCollection();
  const t = expeditionCopy(lang).guided;
  const [stop, setStop] = useState(1);
  const [playback, setPlayback] = useState<'manual' | 'running' | 'paused'>('manual');
  const heading = useRef<HTMLHeadingElement>(null);
  const tour = useRef<HTMLElement>(null);
  const selected = works.map(item => objects.find(o => o.id === item.id));
  const visited = catalogStats(selected.filter((o): o is ArtworkObject => !!o));
  const work = selected[stop - 2];
  const last = stop === stopCount;
  const title = stop === 1 ? t.map : last ? t.stop5Title : work ? localizedTitle(work, lang).text : t.missing;
  const summary = guidedCatalogText(objects, lang);
  let body = summary;
  if (last) body = t.stop5Summary(visited.total, visited.museums);
  else if (work) body = stop === 3 ? t.valdivia : detailDescription(work, lang) ?? '';
  else if (stop !== 1) body = t.missing;
  const running = playback === 'running';

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    const exit = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (!document.querySelector('[aria-modal="true"], dialog[open]')) onExitGuided();
    };
    window.addEventListener('keydown', exit);
    return () => window.removeEventListener('keydown', exit);
  }, [onExitGuided]);

  useEffect(() => {
    if (!running || loading || last) return;
    const timer = window.setTimeout(() => {
      if (stop + 1 === stopCount) setPlayback('manual');
      setStop(stop + 1);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }, stopDuration);
    const pauseWhenHidden = () => { if (document.hidden) setPlayback('paused'); };
    const pauseWhileExploring = (event: FocusEvent) => {
      if (event.target instanceof Element && !event.target.closest('.guided-controls')) setPlayback('paused');
    };
    document.addEventListener('focusin', pauseWhileExploring);
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('focusin', pauseWhileExploring);
      document.removeEventListener('visibilitychange', pauseWhenHidden);
    };
  }, [running, stop, last, loading]);

  function move(next: number) {
    setStop(next);
    setPlayback(next === stopCount || playback === 'manual' ? 'manual' : 'paused');
    tour.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }

  function togglePlayback() {
    if (last) setStop(1);
    setPlayback(running ? 'paused' : 'running');
  }

  return (
    <section className="guided-tour" ref={tour} data-testid="guided-expedition" aria-labelledby="guided-title">
      <header className="guided-controls">
        <span className="guided-name"><Compass aria-hidden="true" />{t.bar}</span>
        <div>
          <Button className="guided-control" data-testid="guided-auto" onClick={togglePlayback}>
            {running ? <Pause /> : <Play />}{running ? t.pause : playback === 'paused' ? t.resume : t.auto}
          </Button>
          <Button className="guided-control" onClick={onExitGuided}><X />{t.exit}</Button>
        </div>
      </header>
      <div className="guided-content" data-testid={`guided-stop-${stop}`}>
        <div className="guided-story">
          <p className="guided-kicker">{t.stop} {String(stop).padStart(2, '0')} / 05
            {work && <> · {work.culture}</>}</p>
          <h1 id="guided-title" ref={heading} tabIndex={-1}>{title}</h1>
          {work && <p className="guided-date">{translateEraSuffix(work.date_label, lang)}</p>}
          <p className="guided-body">{body}</p>
          {last && <p className="guided-body">{summary}</p>}
          {(stop === 1 || last) && (loading || syncing || syncFailed) && <p>{syncFailed ? t.partial : t.sync}</p>}
          <div className="guided-links">
            {stop === 1 && <Link to="/map?region=mesoamerica">{t.openMap}<ArrowRight /></Link>}
            {work && <Link to={`/object/${work.id}`}>{t.openFile}<ArrowRight /></Link>}
            {stop === 3 && <Link to="/timeline">{t.viewTimeline}<ArrowRight /></Link>}
            {last && <><Link to="/collection">{t.collection}<ArrowRight /></Link><Link to="/museums">{t.readMuseums}<ArrowRight /></Link>
              <Link to="/map">{t.openMap}<ArrowRight /></Link></>}
          </div>
          <div className="guided-pages">
            {stop > 1 && <Button className="guided-control" onClick={() => move(stop - 1)}><ArrowLeft />{t.previous}</Button>}
            <Button className="guided-advance" onClick={() => move(last ? 1 : stop + 1)} data-testid={`guided-next-${stop}`}>
              {last ? t.restart : t.nextStop}{last ? <RotateCcw /> : <ArrowRight />}
            </Button>
          </div>
        </div>
        {stop === 1 ? <GuidedMap objects={objects} /> : work ? (
          <figure className="guided-plate">
            <img src={works[stop - 2].photo} alt={title} />
            <figcaption>{work.museum.name}<span>{work.inventory_number} · {work.license}</span></figcaption>
          </figure>
        ) : last ? (
          <div className="guided-triptych">
            {selected.map((obj, i) => obj && <Link key={obj.id} to={`/object/${obj.id}`}>
              <img src={works[i].photo} alt="" /><span>{localizedTitle(obj, lang).text}</span>
            </Link>)}
          </div>
        ) : null}
      </div>
      <span className="sr-only" role="status">{t.stop} {stop} / {stopCount} · {title}</span>
    </section>
  );
}
