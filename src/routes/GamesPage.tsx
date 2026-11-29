import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  MapPin,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import type { ArtworkObject, RegionName } from '../../lib/schema';
import { healWikimediaUrl } from '../../lib/images';
import { cn } from '../../lib/utils';

const ROUNDS_TOTAL = 5;

const MUSEUM_COORDS: Record<string, [number, number]> = {
  rietberg: [47.3589, 8.5299],
  cleveland: [41.5089, -81.6116],
  birmingham: [33.5222, -86.8101],
  lacma: [34.0639, -118.3592],
  met: [40.7794, -73.9632],
};

const REGION_COORDS: Record<RegionName, [number, number]> = {
  Mesoamérica: [17.5, -93.5],
  Andes: [-10.0, -75.5],
  Caribe: [18.5, -70.0],
  Amazonía: [-3.4, -62.2],
};

const ORIGIN_RULES: [RegExp, [number, number]][] = [
  [/ecuador|valdivia|chorrera|jama|bah[ií]a|mante[ñn]|tolita|carchi|guangala/i, [-1.5, -78.5]],
  [/per[uú]|inca|moche|nazca|nasca|chim[uú]|chav[ií]n|paracas|chancay|huari|wari|sic[aá]n|vic[uú]s/i, [-10.2, -75.8]],
  [/colombia|tairona|quimbaya|muisca|sin[uú]|calima|nari[ñn]o/i, [4.8, -74.3]],
  [/guatemala|tikal|pet[eé]n|usumacinta/i, [16.2, -90.2]],
  [/costa rica|guanacaste|nicoya/i, [9.9, -84.1]],
  [/bolivia|tiwanaku/i, [-16.5, -68.2]],
  [/brasil/i, [-3.4, -62.2]],
  [/m[eé]xico|maya|aztec|olmeca|teotihuac|mixtec|zapotec|michoac|chup[ií]cuaro|mezcala|colima|jalisco|nayarit|veracruz|tlatilco|tarasc/i, [19.4, -99.1]],
];

const SPARKS = [
  { x: -72, y: -26, color: '#047857' },
  { x: -48, y: -42, color: '#b45309' },
  { x: -16, y: -48, color: '#059669' },
  { x: 18, y: -46, color: '#d97706' },
  { x: 52, y: -38, color: '#047857' },
  { x: 76, y: -22, color: '#b52f21' },
  { x: -58, y: 18, color: '#d97706' },
  { x: 60, y: 20, color: '#059669' },
];

function normalizeCulture(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^cultura\s+/i, '')
    .toLowerCase()
    .trim();
}

function getOriginCoords(art: ArtworkObject): [number, number] {
  const text = `${art.place_of_origin} ${art.culture}`;
  for (const [re, coords] of ORIGIN_RULES) {
    if (re.test(text)) return coords;
  }
  return REGION_COORDS[art.region] ?? [-5, -75];
}

function distanceKm(art: ArtworkObject): number {
  const [lat1, lon1] = getOriginCoords(art);
  const [lat2, lon2] = MUSEUM_COORDS[art.museum.id] ?? [47.3589, 8.5299];
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface QuizRound {
  artwork: ArtworkObject;
  options: string[];
  km: number;
}

interface AnswerRecord {
  artwork: ArtworkObject;
  chosen: string;
  correct: boolean;
  km: number;
}

function buildRounds(objects: ArtworkObject[]): QuizRound[] {
  const eligible = objects.filter(
    (o) =>
      o.culture &&
      !/sin atribuci[oó]n|desconocid/i.test(o.culture) &&
      Boolean(o.image_thumb_400 || o.image_full)
  );

  const uniqueCultures = new Map<string, string>();
  for (const o of eligible) {
    const key = normalizeCulture(o.culture);
    if (!uniqueCultures.has(key)) uniqueCultures.set(key, o.culture);
  }
  const allCultures = [...uniqueCultures.entries()];
  if (eligible.length === 0 || allCultures.length < 4) return [];

  const byMuseum = new Map<string, ArtworkObject[]>();
  for (const item of shuffle(eligible)) {
    const list = byMuseum.get(item.museum.id) ?? [];
    list.push(item);
    byMuseum.set(item.museum.id, list);
  }

  const picked: ArtworkObject[] = [];
  const usedCultures = new Set<string>();
  const museumKeys = shuffle([...byMuseum.keys()]);

  for (const mId of museumKeys) {
    if (picked.length >= ROUNDS_TOTAL) break;
    const candidate = (byMuseum.get(mId) ?? []).find(
      (o) => !usedCultures.has(normalizeCulture(o.culture))
    );
    if (candidate) {
      picked.push(candidate);
      usedCultures.add(normalizeCulture(candidate.culture));
    }
  }

  for (const o of shuffle(eligible)) {
    if (picked.length >= ROUNDS_TOTAL) break;
    const key = normalizeCulture(o.culture);
    if (!usedCultures.has(key)) {
      picked.push(o);
      usedCultures.add(key);
    }
  }

  return shuffle(picked).map((artwork) => {
    const correctKey = normalizeCulture(artwork.culture);
    const distractors = shuffle(
      allCultures
        .filter(([k]) => k !== correctKey && !k.includes(correctKey) && !correctKey.includes(k))
        .map(([, label]) => label)
    ).slice(0, 3);

    return {
      artwork,
      options: shuffle([artwork.culture, ...distractors]),
      km: distanceKm(artwork),
    };
  });
}

export function GamesPage() {
  const { objects, loading, ensureLoaded } = useCollection();
  const [seed, setSeed] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<'correct' | 'wrong' | null>(null);
  const [lastPoints, setLastPoints] = useState(0);
  const [history, setHistory] = useState<AnswerRecord[]>([]);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);

  useEffect(() => {
    ensureLoaded();
  }, [ensureLoaded]);

  const rounds = useMemo(() => buildRounds(objects), [objects, seed]);
  const finished = rounds.length > 0 && roundIdx >= rounds.length;
  const current = !finished ? rounds[roundIdx] : null;

  const handleRestart = () => {
    setSeed((s) => s + 1);
    setRoundIdx(0);
    setSelected(null);
    setLastOutcome(null);
    setLastPoints(0);
    setHistory([]);
    setStreak(0);
    setScore(0);
  };

  const handleAnswer = (option: string) => {
    if (!current || selected !== null) return;
    const isCorrect =
      normalizeCulture(option) === normalizeCulture(current.artwork.culture);
    setSelected(option);
    setLastOutcome(isCorrect ? 'correct' : 'wrong');
    setHistory((prev) => [
      ...prev,
      { artwork: current.artwork, chosen: option, correct: isCorrect, km: current.km },
    ]);
    if (isCorrect) {
      const nextStreak = streak + 1;
      const earned = 200 + (nextStreak - 1) * 50;
      setStreak(nextStreak);
      setLastPoints(earned);
      setScore((prev) => prev + earned);
    } else {
      setStreak(0);
      setLastPoints(0);
    }
  };

  const handleNext = () => {
    setSelected(null);
    setLastOutcome(null);
    setLastPoints(0);
    setRoundIdx((i) => i + 1);
  };

  const totalKm = history.reduce((acc, item) => acc + item.km, 0);
  const correctCount = history.filter((item) => item.correct).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <header className="flex flex-col gap-3 border-b border-[var(--color-border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono-label text-[var(--color-muted)]">
            [ GEOCULTURA · {objects.length} OBRAS EN VIVO · RETO DE ORIGEN Y REPATRIACIÓN DIGITAL ]
          </p>
          <h1 className="font-display heading-chapter font-medium leading-[1.02] text-[var(--color-ink)]">
            ¿De dónde viene esta obra?
          </h1>
          <p className="max-w-2xl text-sm text-[var(--color-ink-secondary)]">
            Observa los materiales, formas y época de cinco piezas aleatorias del archivo multimuseo,
            identifica su cultura de origen y descubre a cuántos kilómetros de su comunidad se conservan hoy.
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 py-2 text-center">
            <span className="block text-[10px] text-[var(--color-muted)]">RONDA</span>
            <span className="font-semibold tabular-nums text-[var(--color-ink)]">
              {Math.min(roundIdx + 1, ROUNDS_TOTAL)}/{ROUNDS_TOTAL}
            </span>
          </div>
          <motion.div
            key={score}
            initial={{ scale: 1 }}
            animate={score > 0 ? { scale: [1, 1.12, 1] } : { scale: 1 }}
            transition={{ duration: 0.3 }}
            className="rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 py-2 text-center"
          >
            <span className="block text-[10px] text-[var(--color-muted)]">PUNTOS</span>
            <span className="font-semibold tabular-nums text-[var(--color-accent)]">{score}</span>
          </motion.div>
          <button
            type="button"
            onClick={handleRestart}
            className="pressable inline-flex h-[46px] items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Nueva partida</span>
          </button>
        </div>
      </header>

      {(loading || rounds.length === 0) && (
        <div className="card-surface p-10 text-center space-y-2">
          <Compass className="mx-auto h-6 w-6 animate-spin text-[var(--color-muted)]" />
          <p className="font-mono text-xs text-[var(--color-muted)]">
            Preparando 5 piezas del archivo multimuseo…
          </p>
        </div>
      )}

      {current && (
        <motion.section
          key={current.artwork.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="card-surface overflow-hidden p-5 sm:p-8"
        >
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-6 space-y-3">
              <motion.div
                animate={
                  lastOutcome === 'correct'
                    ? { scale: [1, 1.015, 1] }
                    : lastOutcome === 'wrong'
                      ? { x: [0, -6, 6, -4, 4, 0] }
                      : { x: 0, scale: 1 }
                }
                transition={{ duration: 0.38 }}
                className={cn(
                  'relative aspect-[4/3] w-full overflow-hidden rounded-[10px] border-2 transition-colors duration-300',
                  lastOutcome === 'correct'
                    ? 'border-emerald-700 shadow-[0_0_0_4px_rgba(4,120,87,0.12)]'
                    : lastOutcome === 'wrong'
                      ? 'border-red-700/80 shadow-[0_0_0_4px_rgba(185,28,28,0.10)]'
                      : 'border-[var(--color-border)]'
                )}
                style={{ backgroundColor: current.artwork.dominant_tone }}
              >
                <img
                  src={healWikimediaUrl(current.artwork.image_full || current.artwork.image_thumb_400)}
                  alt="Obra precolombina por identificar"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const el = e.currentTarget;
                    const fallback = current.artwork.image_fallback || current.artwork.image_thumb_400;
                    if (fallback && el.src !== fallback) el.src = healWikimediaUrl(fallback);
                  }}
                  className="h-full w-full object-contain bg-[#181715]"
                />
                <span className="absolute left-3 top-3 rounded-[5px] bg-black/70 px-2.5 py-1 font-mono text-[10px] text-white backdrop-blur-xs">
                  PISTA · {current.artwork.object_type}
                </span>
              </motion.div>

              <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                <div className="rounded-[7px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2">
                  <span className="block text-[9px] uppercase text-[var(--color-muted)]">Material</span>
                  <span className="text-[var(--color-ink)] line-clamp-1">{current.artwork.material}</span>
                </div>
                <div className="rounded-[7px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2">
                  <span className="block text-[9px] uppercase text-[var(--color-muted)]">Datación</span>
                  <span className="text-[var(--color-ink)] line-clamp-1">{current.artwork.date_label}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <div className="space-y-1">
                <p className="font-mono text-[11px] text-[var(--color-accent)]">
                  PISTA GEOGRÁFICA · REGIÓN: {current.artwork.region.toUpperCase()}
                </p>
                <h2 className="font-display text-2xl font-medium text-[var(--color-ink)] sm:text-3xl">
                  ¿A qué cultura pertenece esta pieza?
                </h2>
              </div>

              <div className="grid gap-2.5">
                {current.options.map((opt) => {
                  const isCorrectOpt =
                    normalizeCulture(opt) === normalizeCulture(current.artwork.culture);
                  const isChosen = selected === opt;
                  const answered = selected !== null;

                  return (
                    <motion.button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() => handleAnswer(opt)}
                      animate={
                        answered && isChosen && !isCorrectOpt
                          ? { x: [0, -10, 10, -7, 7, -3, 3, 0] }
                          : answered && isChosen && isCorrectOpt
                            ? { scale: [1, 1.025, 1] }
                            : { x: 0, scale: 1 }
                      }
                      transition={{ duration: 0.42 }}
                      className={cn(
                        'pressable flex items-center justify-between rounded-[8px] border px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer disabled:cursor-default',
                        !answered &&
                          'border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-ink)] hover:border-[var(--color-ink)] hover:bg-[var(--color-surface)]',
                        answered && isCorrectOpt &&
                          'border-emerald-700 bg-emerald-950/10 text-emerald-900',
                        answered && isChosen && !isCorrectOpt &&
                          'border-red-700 bg-red-950/10 text-red-900',
                        answered && !isChosen && !isCorrectOpt &&
                          'border-[var(--color-border)] bg-[var(--color-canvas)] opacity-50'
                      )}
                    >
                      <span>{opt}</span>
                      {answered && isCorrectOpt && <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />}
                      {answered && isChosen && !isCorrectOpt && <XCircle className="h-4 w-4 text-red-700 shrink-0" />}
                    </motion.button>
                  );
                })}
              </div>

              <AnimatePresence>
                {selected !== null && lastOutcome && (
                  <motion.div
                    initial={{ opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.28 }}
                    className="space-y-3"
                  >
                    <div
                      className={cn(
                        'relative flex items-center justify-between gap-3 rounded-[9px] border px-4 py-3',
                        lastOutcome === 'correct'
                          ? 'border-emerald-700/40 bg-emerald-950/10 text-emerald-900'
                          : 'border-red-700/40 bg-red-950/10 text-red-900'
                      )}
                    >
                      {lastOutcome === 'correct' && (
                        <div className="pointer-events-none absolute left-1/2 top-1/2">
                          {SPARKS.map((sp, i) => (
                            <motion.span
                              key={i}
                              initial={{ opacity: 0.95, scale: 0.4, x: 0, y: 0 }}
                              animate={{ opacity: 0, scale: 1.15, x: sp.x, y: sp.y }}
                              transition={{ duration: 0.65, ease: 'easeOut' }}
                              style={{ backgroundColor: sp.color }}
                              className="absolute h-2 w-2 rotate-45 rounded-[1px]"
                            />
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2.5">
                        {lastOutcome === 'correct' ? (
                          <Sparkles className="h-4 w-4 shrink-0 text-emerald-700" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-red-700" />
                        )}
                        <div className="text-xs sm:text-sm">
                          <span className="font-semibold">
                            {lastOutcome === 'correct' ? '¡Correcto!' : 'No exactamente.'}
                          </span>{' '}
                          <span>
                            {lastOutcome === 'correct'
                              ? streak > 1
                                ? `Racha de ${streak} aciertos seguidos.`
                                : 'Identificaste bien la cultura de origen.'
                              : `Esta obra pertenece a ${current.artwork.culture}.`}
                          </span>
                        </div>
                      </div>

                      {lastOutcome === 'correct' && (
                        <span className="shrink-0 rounded-[5px] bg-emerald-700 px-2 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums">
                          +{lastPoints} pts
                        </span>
                      )}
                    </div>

                    <div className="rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-[10px] uppercase text-[var(--color-muted)]">
                            FICHA REVELADA
                          </p>
                          <h3 className="font-display text-xl font-medium text-[var(--color-ink)]">
                            {current.artwork.title_es}
                          </h3>
                        </div>
                        <span className="shrink-0 rounded-[5px] bg-[var(--color-accent)]/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--color-accent)] tabular-nums">
                          ≈ {current.km.toLocaleString('es-EC')} km
                        </span>
                      </div>

                      <p className="flex items-start gap-2 text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" />
                        <span>
                          Originaria de <strong className="text-[var(--color-ink)]">{current.artwork.place_of_origin}</strong>{' '}
                          ({current.artwork.culture}). Hoy se conserva en{' '}
                          <strong className="text-[var(--color-ink)]">{current.artwork.museum.name}</strong>{' '}
                          ({current.artwork.museum.country}).
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <Link
                          to={`/object/${encodeURIComponent(current.artwork.id)}`}
                          className="font-mono text-[11px] text-[var(--color-ink)] underline hover:text-[var(--color-accent)]"
                        >
                          Ver expediente completo →
                        </Link>

                        <button
                          type="button"
                          onClick={handleNext}
                          className="btn-journey-accent inline-flex h-10 items-center gap-2 rounded-[7px] px-4 text-xs font-medium cursor-pointer"
                        >
                          <span>{roundIdx + 1 >= rounds.length ? 'Ver resumen final' : 'Siguiente obra'}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.section>
      )}

      {finished && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="card-surface p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col gap-4 border-b border-[var(--color-border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-mono text-[11px] text-[var(--color-accent)]">
                [ EXPEDICIÓN COMPLETADA ]
              </p>
              <h2 className="font-display text-3xl font-medium text-[var(--color-ink)]">
                {correctCount} de {rounds.length} culturas identificadas · {score} pts
              </h2>
              <p className="text-sm text-[var(--color-ink-secondary)]">
                Las {rounds.length} piezas que acabas de explorar suman aproximadamente{' '}
                <strong className="text-[var(--color-ink)]">{totalKm.toLocaleString('es-EC')} km</strong>{' '}
                de distancia respecto a sus territorios de origen.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRestart}
              className="btn-journey-accent inline-flex h-11 shrink-0 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
            >
              <Trophy className="h-4 w-4" aria-hidden="true" />
              <span>Jugar con 5 obras nuevas</span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {history.map(({ artwork, correct, km }) => (
              <Link
                key={artwork.id}
                to={`/object/${encodeURIComponent(artwork.id)}`}
                className="group rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-2.5 space-y-2 hover:border-[var(--color-ink)] transition-colors"
              >
                <div className="aspect-square overflow-hidden rounded-[6px] bg-[#181715]">
                  <img
                    src={healWikimediaUrl(artwork.image_thumb_400)}
                    alt={artwork.title_es}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="space-y-0.5">
                  <p className="font-mono text-[10px] flex items-center justify-between">
                    <span className={correct ? 'text-emerald-700' : 'text-red-700'}>
                      {correct ? '✓ Acierto' : '✕ Fallo'}
                    </span>
                    <span className="text-[var(--color-muted)] tabular-nums">{km.toLocaleString('es-EC')} km</span>
                  </p>
                  <p className="text-xs font-medium text-[var(--color-ink)] truncate">{artwork.culture}</p>
                  <p className="text-[11px] text-[var(--color-muted)] truncate">{artwork.museum.name}</p>
                </div>
              </Link>
            ))}
          </div>
        </motion.section>
      )}
    </div>
  );
}

export default GamesPage;