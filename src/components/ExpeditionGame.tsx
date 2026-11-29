import { useEffect, useRef, useState } from 'react';
import { Button } from '@ui-sdk/react/button';
import { ArrowRight, Check, X } from 'lucide-react';
import { Link } from 'react-router';
import type { ArtworkObject } from '../../lib/schema';
import { saveExplorerBadge } from '../../lib/explorer-game';
import { COPY_GAMES } from '../../lib/copy-games';
import { translateRegionLabel, type AppLang } from '../../lib/i18n';
import {
  localizedTitle,
  translateCountry,
  translateEraSuffix,
  translateMaterial,
  translatePlace,
} from '../../lib/i18n-data';
import { useLanguage } from '../context/LanguageContext';
import { PassportCarrier } from './PassportCarrier';
import '../styles/expedition.css';

const ids = ['rietberg-2025-614', 'cleveland-1962-32', 'cleveland-1995-244',
  'rietberg-2025-1172', 'cleveland-1954-588', 'rietberg-2025-497'];
const photos = import.meta.glob<string>('../assets/expedicion/*.webp', { eager: true, query: '?url', import: 'default' });
function photo(art: ArtworkObject) {
  return photos['../assets/expedicion/' + art.id + '.webp'];
}
function route(art: ArtworkObject, lang: AppLang) {
  return translateRegionLabel(art.region, lang) + ' → ' + art.museum.name;
}

export function ExpeditionGame({ objects }: { objects: ArtworkObject[] }) {
  const { lang } = useLanguage();
  const passportText = COPY_GAMES[lang].expedition;
  const titleOf = (item: ArtworkObject) => localizedTitle(item, lang);
  const deck = ids.map(id => objects.find(item => item.id === id)).filter((item): item is ArtworkObject => !!item);
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState<'open' | 'wrong' | 'sealed'>('open');
  const [record, setRecord] = useState<ArtworkObject | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (record) sheet.current?.showModal();
  }, [record]);
  const streak = useRef(0);
  const first = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const interacted = useRef(false);
  const sealed = answer === 'sealed';
  const complete = round === ids.length;
  useEffect(() => {
    if (interacted.current) (complete ? heading : sealed ? next : first).current?.focus({ preventScroll: true });
  }, [round, complete, sealed]);
  if (deck.length !== ids.length) return <p role="status">{passportText.loading}</p>;
  const art = deck[round];
  function choose(choice: ArtworkObject) {
    interacted.current = true;
    if (choice.id === art.id) {
      streak.current++;
      if (streak.current === 3) saveExplorerBadge();
      setAnswer('sealed');
    } else {
      streak.current = 0;
      setAnswer('wrong');
    }
  }
  function move(index: number) {
    setRound(index);
    setAnswer('open');
    if (index === 0) streak.current = 0;
  }
  const alternate = art && deck.find(item => item.region !== art.region && item.museum.id !== art.museum.id)!;
  const options = round % 3 === 1 ? [art, alternate] : [alternate, art];
  const feedback = answer === 'wrong' ? passportText.retry
    : sealed ? passportText.seals(round + 1)
    : round > 0 ? COPY_GAMES[lang].passport.objectProgress(round + 1, deck.length)
    : '';
  return (
    <section id="geografia" className="passport" aria-labelledby="passport-title">
      <header>
        <h1 id="passport-title">{passportText.title}</h1>
        <p>{complete ? passportText.explore : passportText.instructions}</p>
      </header>
      <div className="passport-count">
        {passportText.seals(round + Number(sealed))}
        <span aria-hidden="true">{ids.map((id, i) => <i key={id} data-full={i < round + Number(sealed)} />)}</span>
      </div>
      {complete ? <div className="passport-end">
        <h2 ref={heading} tabIndex={-1}>{passportText.summary}</h2>
        <ol>{deck.map(item => <li key={item.id}><a href={'/object/' + item.id} aria-haspopup="dialog" onClick={event => {
          if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
          setRecord(item);
        }}>
          <img src={photo(item)} alt="" /><span><strong lang={titleOf(item).spanishFallback ? 'es' : undefined}>{titleOf(item).text}</strong><small>{route(item, lang)}</small></span><ArrowRight aria-hidden="true" />
        </a></li>)}</ol>
        <dialog ref={sheet} aria-labelledby="passport-record" onClose={() => setRecord(null)}>
          {record && <>
            <Button onClick={() => sheet.current?.close()}>{passportText.close}<X aria-hidden="true" /></Button>
            <img src={photo(record)} alt={titleOf(record).text} />
            <h2 id="passport-record" lang={titleOf(record).spanishFallback ? 'es' : undefined}>{titleOf(record).text}</h2>
            <p>{translateMaterial(record.material, lang)} · {translateEraSuffix(record.date_label, lang)}</p>
            <p>{translatePlace(record.place_of_origin, lang)} → {record.museum.name}</p>
            <Link to={'/object/' + record.id}>{passportText.detail}<ArrowRight aria-hidden="true" /></Link>
          </>}
        </dialog>
        <Button onClick={() => move(0)}>{passportText.restart}</Button>
      </div> : <div className="passport-spread" data-sealed={sealed}>
        <figure>
          <div className="passport-plate">
            <div className="passport-photo"><img src={photo(art)} alt={titleOf(art).text} /></div>
            {sealed && <span className="passport-seal" aria-hidden="true"><Check />{passportText.arrived}</span>}
          </div>
          <figcaption><h2 lang={titleOf(art).spanishFallback ? 'es' : undefined}>{titleOf(art).text}</h2><span>{translateEraSuffix(art.date_label, lang)} · {passportText.inventoryNo} {art.inventory_number}</span></figcaption>
        </figure>
        <div className="passport-decision" onKeyDown={e => {
          if (e.key === 'Escape') (sealed ? next : first).current?.focus();
        }}>
          <PassportCarrier key={art.id} art={art} photo={photo(art)} />
          <h2 id="passport-question">{sealed ? passportText.arrived : passportText.question}</h2>
          <p id="passport-clue">{sealed ? translatePlace(art.place_of_origin, lang) + ' → ' + art.museum.name : passportText.hint(art.culture, translateCountry(art.museum.country, lang))}</p>
          <div className="passport-options" role="group" aria-labelledby="passport-question" aria-describedby="passport-clue">
            {sealed ? <Button ref={next} onClick={() => move(round + 1)}>
              {round + 1 === deck.length ? passportText.finish : passportText.next}<ArrowRight aria-hidden="true" />
            </Button> : options.map((item, i) => <Button key={item.id} ref={i === 0 ? first : undefined}
              data-wrong={answer === 'wrong' && item !== art} onClick={() => choose(item)}>
              <span className="passport-route">
                <strong>{translateRegionLabel(item.region, lang)}</strong>
                <span>{item.museum.name}</span>
              </span>{answer === 'wrong' && item !== art ? <X aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
            </Button>)}
          </div>
          <div role="status" aria-atomic="true">{feedback}</div>
        </div>
      </div>}
    </section>
  );
}
