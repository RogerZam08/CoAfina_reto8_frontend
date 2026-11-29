import { useRef } from 'react';
import { useNavigate } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowRight, Compass, Map as MapIcon, X } from 'lucide-react';
import type { ArtworkObject } from '../../lib/schema';
import { ArtworkImage } from './ui/ArtworkImage';
import { runViewTransition } from '../../lib/view-transition';
import {
  AMERICAS_LAND_PATHS,
  buildOriginToMuseumArc,
  MAP_VIEWBOX,
  MUSEUM_DESTINATIONS,
  REGION_CONFIGS,
} from '../routes/map-data';

interface GuidedExpeditionProps {
  objects: readonly ArtworkObject[];
  onExitGuided: () => void;
}

/**
 * Sticky clearance constant (v6 Fix 8):
 *  SiteHeader (64px) + sticky guided bar (52px) + breathing room (34px) = 150px.
 * Every stop section declares `scroll-margin-top: 150px` (.guided-stop-anchor)
 * AND `scrollToStop` verifies after scrolling that the stop's visual/image top
 * is not clipped under the sticky bars.
 */
const GUIDED_STICKY_CLEARANCE_PX = 150;

export function GuidedExpedition({ objects, onExitGuided }: GuidedExpeditionProps) {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const checkTimerRef = useRef<number | null>(null);

  const mayaPanel = objects.find((o) => o.id === 'cleveland-1962-32');
  const valdivia = objects.find((o) => o.id === 'rietberg-2025-614');
  const chancay = objects.find((o) => o.id === 'rietberg-2025-1172');
  const museumCount = new Set(objects.map((o) => o.museum.id)).size || 3;

  const scrollToStop = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;

    if (checkTimerRef.current !== null) {
      window.clearTimeout(checkTimerRef.current);
    }

    el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });

    // Post-scroll visibility guard: verify stop's visual column is fully below the 150px sticky stack
    const verifyArrival = () => {
      const visual = el.querySelector<HTMLElement>('[data-stop-visual]') ?? el;
      const top = visual.getBoundingClientRect().top;
      if (top < GUIDED_STICKY_CLEARANCE_PX - 12) {
        window.scrollBy({
          top: top - GUIDED_STICKY_CLEARANCE_PX,
          behavior: 'auto',
        });
      }
    };

    checkTimerRef.current = window.setTimeout(verifyArrival, prefersReduced ? 40 : 680);
  };

  const mesoArc = buildOriginToMuseumArc(
    REGION_CONFIGS.Mesoamérica.arcOrigin,
    [MUSEUM_DESTINATIONS.cleveland.x, MUSEUM_DESTINATIONS.cleveland.y],
    88
  );

  return (
    <div
      data-testid="guided-expedition"
      className="relative bg-[#141413] text-[#f7f6f2]"
    >
      {/* Persistent escapable top bar (~52px tall directly under 64px SiteHeader) */}
      <div className="sticky top-16 z-30 border-b border-white/12 bg-[#141413]/94 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Compass className="h-4 w-4 text-[#f07465]" aria-hidden="true" />
            <span className="font-mono-label text-[#f7f6f2]">
              VISITA GUIADA · 5 PARADAS EN UN SOLO RECORRIDO
            </span>
          </div>
          <button
            type="button"
            onClick={onExitGuided}
            className="pressable inline-flex items-center gap-1.5 rounded-[6px] border border-white/25 px-3 py-1.5 font-mono text-[11px] text-[#f7f6f2] hover:bg-white/10 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Salir a exploración libre</span>
          </button>
        </div>
      </div>

      {/* PARADA 1 — Mapa Mesoamérica (balanced 2-column, zero dead space, scroll-margin-top: 150px) */}
      <section
        id="guided-stop-1"
        data-testid="guided-stop-1"
        className="guided-stop-anchor border-b border-white/10 bg-[#171c24] py-14 sm:py-16 px-4 sm:px-6"
      >
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-5">
            <p className="font-mono-label text-[#f07465]">[ PARADA 01 / 05 · EL ORIGEN ]</p>
            <h2 className="font-display text-4xl font-medium leading-[1.04] text-[#f4f3ee] sm:text-5xl">
              Todo empieza en una región, pero la obra vive a miles de kilómetros.
            </h2>
            <p className="text-base leading-relaxed text-[#b5bcc8]">
              Ocho piezas de esta muestra nacieron en Mesoamérica y hoy descansan entre Cleveland y Zúrich bajo licencias abiertas CC0.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                data-testid="guided-next-1"
                onClick={() => scrollToStop('guided-stop-2')}
                className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
              >
                <span>Siguiente parada</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  runViewTransition(() => navigate('/map?region=Mesoam%C3%A9rica'), 'forward')
                }
                className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-white/25 px-4 text-sm text-[#f4f3ee] hover:bg-white/10 cursor-pointer"
              >
                <span>Abrir mapa completo</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            data-stop-visual
            className="lg:col-span-7 overflow-hidden rounded-[14px] border border-white/15 bg-[#10141b] p-4"
          >
            <svg
              viewBox="80 35 650 280"
              role="img"
              aria-label="Acercamiento cartográfico a Mesoamérica y su trayectoria hacia Cleveland"
              className="w-full h-auto block"
            >
              <rect x="0" y="0" width={MAP_VIEWBOX.width} height={MAP_VIEWBOX.height} fill="#10141b" />
              {AMERICAS_LAND_PATHS.map((d, i) => (
                <path key={i} d={d} fill="#252c38" stroke="#4f5b6e" strokeWidth="1" />
              ))}
              <path
                d={REGION_CONFIGS.Mesoamérica.overlayPath}
                fill="rgba(240, 116, 101, 0.24)"
                stroke="none"
              />
              <path
                d={mesoArc}
                fill="none"
                stroke="#f07465"
                strokeWidth="2.5"
                className="map-arc-active"
              />
              <circle cx={MUSEUM_DESTINATIONS.cleveland.x} cy={MUSEUM_DESTINATIONS.cleveland.y} r="6" fill="#f07465" />
              <text
                x={MUSEUM_DESTINATIONS.cleveland.x - 10}
                y={MUSEUM_DESTINATIONS.cleveland.y - 12}
                textAnchor="end"
                fill="#f4f3ee"
                fontSize="12"
                fontFamily="IBM Plex Mono, monospace"
              >
                CLEVELAND MUSEUM OF ART
              </text>
            </svg>
          </div>
        </div>
      </section>

      {/* PARADA 2 — Panel Maya */}
      {mayaPanel && (
        <section
          id="guided-stop-2"
          data-testid="guided-stop-2"
          className="guided-stop-anchor border-b border-black/10 bg-[#f7f6f2] text-[#141413] py-14 sm:py-16 px-4 sm:px-6"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12 lg:items-center"
          >
            <div className="space-y-4 lg:col-span-5">
              <p className="font-mono-label text-[#59564f]">
                [ PARADA 02 / 05 · MESOAMÉRICA · {mayaPanel.date_label} ]
              </p>
              <h2 className="font-display text-4xl font-medium leading-[1.06]">
                {mayaPanel.title_es}
              </h2>
              <p className="text-base leading-relaxed text-[#3f3d39]">
                Tallada en piedra caliza en la cuenca del Usumacinta, esta placa conserva glifos legibles que solo cobran sentido cuando la fotografía se entrega sin compresión borrosa y con catálogo verificable.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  data-testid="guided-next-2"
                  onClick={() => scrollToStop('guided-stop-3')}
                  className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
                >
                  <span>Siguiente parada</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runViewTransition(() => navigate(`/object/${mayaPanel.id}`), 'forward')
                  }
                  className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-[#bdb8aa] px-4 text-sm font-medium text-[#141413] hover:bg-[#eeece5] cursor-pointer"
                >
                  <span>Abrir expediente</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div
              data-stop-visual
              className="lg:col-span-7 overflow-hidden rounded-[12px] border border-[#dbd7cc]"
            >
              <ArtworkImage
                src={mayaPanel.image_thumb_400}
                fullSrc={mayaPanel.image_full}
                fallbackSrc={mayaPanel.image_fallback}
                alt={mayaPanel.title_es}
                dominantTone={mayaPanel.dominant_tone}
                variant="cover"
                aspectClassName="aspect-[16/10]"
              />
            </div>
          </motion.div>
        </section>
      )}

      {/* PARADA 3 — Valdivia (cronología corregida) */}
      {valdivia && (
        <section
          id="guided-stop-3"
          data-testid="guided-stop-3"
          className="guided-stop-anchor border-b border-black/10 bg-[#ede5db] text-[#141413] py-14 sm:py-16 px-4 sm:px-6"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12 lg:items-center"
          >
            <div className="space-y-4 lg:col-span-5">
              <p className="font-mono-label text-[#744900]">
                [ PARADA 03 / 05 · FORMATIVO TEMPRANO · {valdivia.date_label} ]
              </p>
              <h2 className="font-display text-4xl font-medium leading-[1.06]">
                {valdivia.title_es}
              </h2>
              <p className="text-base leading-relaxed text-[#3f3d39]">
                Un error de signo en Wikidata la colocaba en el siglo XXI; mostrar la corrección ({valdivia.date_label}) dentro de la ficha convierte un fallo técnico en transparencia curatorial.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  data-testid="guided-next-3"
                  onClick={() => scrollToStop('guided-stop-4')}
                  className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
                >
                  <span>Siguiente parada</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => runViewTransition(() => navigate('/timeline'), 'forward')}
                  className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-[#bdb8aa] px-4 text-sm font-medium text-[#141413] hover:bg-black/5 cursor-pointer"
                >
                  <span>Ver línea de tiempo</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div
              data-stop-visual
              className="lg:col-span-7 overflow-hidden rounded-[12px] border border-[#d6c9ba]"
            >
              <ArtworkImage
                src={valdivia.image_thumb_400}
                fullSrc={valdivia.image_full}
                fallbackSrc={valdivia.image_fallback}
                alt={valdivia.title_es}
                dominantTone={valdivia.dominant_tone}
                variant="cover"
                aspectClassName="aspect-[16/10]"
              />
            </div>
          </motion.div>
        </section>
      )}

      {/* PARADA 4 — Textil Chancay */}
      {chancay && (
        <section
          id="guided-stop-4"
          data-testid="guided-stop-4"
          className="guided-stop-anchor border-b border-white/10 bg-[#1c1a17] text-[#f7f6f2] py-14 sm:py-16 px-4 sm:px-6"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12 lg:items-center"
          >
            <div className="space-y-4 lg:col-span-5">
              <p className="font-mono-label text-[#b8b5ad]">
                [ PARADA 04 / 05 · ANDES · {chancay.date_label} ]
              </p>
              <h2 className="font-display text-4xl font-medium leading-[1.06]">
                {chancay.title_es}
              </h2>
              <p className="text-base leading-relaxed text-[#b8b5ad]">
                Tejido en la costa central del Perú y donado al Museum Rietberg en 2025: su catálogo original aparecía solo en alemán («Gewebe mit Tiermuster»). Aquí dialoga en español sin perder el dato original.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  data-testid="guided-next-4"
                  onClick={() => scrollToStop('guided-stop-5')}
                  className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
                >
                  <span>Parada final</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runViewTransition(() => navigate(`/object/${chancay.id}`), 'forward')
                  }
                  className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-white/25 px-4 text-sm text-[#f7f6f2] hover:bg-white/10 cursor-pointer"
                >
                  <span>Inspeccionar capas</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div
              data-stop-visual
              className="lg:col-span-7 overflow-hidden rounded-[12px] border border-white/15"
            >
              <ArtworkImage
                src={chancay.image_thumb_400}
                fullSrc={chancay.image_full}
                fallbackSrc={chancay.image_fallback}
                alt={chancay.title_es}
                dominantTone={chancay.dominant_tone}
                variant="cover"
                aspectClassName="aspect-[16/10]"
              />
            </div>
          </motion.div>
        </section>
      )}

      {/* PARADA 5 — In-place Recap (Fix 8: never navigates on its own; visitor picks 1 of 3 choices) */}
      <section
        id="guided-stop-5"
        data-testid="guided-stop-5"
        className="guided-stop-anchor bg-[#141413] text-[#f7f6f2] py-16 sm:py-20 px-4 sm:px-6"
      >
        <div
          data-stop-visual
          className="mx-auto max-w-5xl rounded-[14px] border border-white/15 bg-white/[0.03] p-6 sm:p-10 space-y-6 text-center"
        >
          <p className="font-mono-label text-[#f07465]">
            [ PARADA 05 / 05 · RECORRIDO COMPLETO ]
          </p>
          <h2 className="font-display text-3xl font-medium leading-[1.06] sm:text-5xl">
            Recorrido completo — 5 paradas, {objects.length || 19} obras, {museumCount} museos
          </h2>
          <p className="mx-auto max-w-2xl text-base leading-relaxed text-[#b8b5ad]">
            Has recorrido el mapa de origen, el relieve maya, la corrección cronológica de Valdivia y la traducción honesta del textil Chancay. Elige ahora cómo continuar:
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              data-testid="guided-choice-free"
              onClick={onExitGuided}
              className="pressable inline-flex h-12 items-center gap-2 rounded-[8px] bg-[#f7f6f2] px-5 text-sm font-medium text-[#141413] hover:bg-[#e3dfd4] cursor-pointer"
            >
              <span>Volver a explorar libremente</span>
            </button>
            <button
              type="button"
              data-testid="guided-choice-map"
              onClick={() => runViewTransition(() => navigate('/map'), 'forward')}
              className="btn-journey-accent inline-flex h-12 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              <span>Ir al mapa</span>
            </button>
            <button
              type="button"
              data-testid="guided-choice-museums"
              onClick={() => runViewTransition(() => navigate('/museums'), 'forward')}
              className="inline-flex h-12 items-center gap-2 rounded-[8px] border border-white/25 px-5 text-sm font-medium text-[#f7f6f2] hover:bg-white/10 cursor-pointer"
            >
              <span>Leer la guía para los museos</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
