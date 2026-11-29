import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Pause, Play } from 'lucide-react';
import { Toggle, ToggleIcon } from '@ui-sdk/react/toggle';
import { Figurine, figurineCycleS, type FigurineKind } from '../procession/Figurine';
import { RoomModeSwitcher } from '../RoomModeSwitcher';
import { launchJurorMode } from '../JurorModeBar';
import { runViewTransition } from '../../../lib/view-transition';
import type { CrowdFigureState, CrowdMotif } from '../../../lib/guardian-game';
import { cycleMsForSpeed, walkSpeedPxPerSec } from '../../../lib/walk-cycle';
import { useLanguage } from '../../context/LanguageContext';
import type { AppLang } from '../../../lib/i18n';
import { museumCreditList } from '../../../lib/museums';

/**
 * T-033 (trabajo de Anghelo, daa612b): selector de idioma en el pie, abajo a la derecha,
 * por preferencia de Kepler (no en la cabecera). Dos botones con aria-pressed.
 */
function FooterLanguageSwitch() {
  const { lang, setLang, tr } = useLanguage();
  const options: readonly { code: AppLang; label: string; name: string }[] = [
    { code: 'es', label: 'ES', name: 'Español' },
    { code: 'en', label: 'EN', name: 'English' },
  ];
  return (
    <div
      role="group"
      aria-label={tr.nav.langSwitchAria}
      data-testid="footer-lang-switch"
      className="inline-flex items-center rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-0.5"
    >
      {options.map((opt) => {
        const active = lang === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            lang={opt.code}
            aria-pressed={active}
            // El nombre accesible empieza por el texto visible (axe label-content-name-mismatch, T-055).
            aria-label={`${opt.label} · ${opt.name}`}
            onClick={() => setLang(opt.code)}
            className={
              active
                ? 'pressable inline-flex h-8 min-w-10 items-center justify-center rounded-[5px] bg-[var(--color-ink)] px-2.5 font-mono text-[11px] font-semibold text-[var(--color-canvas)] cursor-pointer'
                : 'pressable inline-flex h-8 min-w-10 items-center justify-center rounded-[5px] px-2.5 font-mono text-[11px] font-semibold text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer'
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export interface FooterCrowdItem {
  id: string;
  motif: CrowdMotif;
  state: CrowdFigureState;
  /** Figure width in px: 56px lead figure, 40–48px varied companions */
  size: number;
  /** Staggered stride phase delay (ms) so still frames show mid-stride variety */
  phaseDelayMs: number;
  /** Organic trailing spacing (px) creating natural traveling clusters */
  gapAfterPx: number;
  /** Subtle warm paper/clay tunic tint keeping Direction A palette */
  bodyFill: string;
}

/**
 * Fix 2 (v9): 19 crafted profile walkers (mirroring the 19 verified artworks)
 * entering from the left edge and walking right toward the ZRH + CLE destination marker.
 * One 56px lead Maya scribe + 18 varied 40–48px companions in organic staggered clusters.
 */
export const FOOTER_CROWD_19: readonly FooterCrowdItem[] = [
  { id: 'f01', motif: 'maya', state: 'blue', size: 56, phaseDelayMs: 0, gapAfterPx: 18, bodyFill: '#F7F6F2' },
  { id: 'f02', motif: 'valdivia', state: 'yellow', size: 44, phaseDelayMs: 325, gapAfterPx: 42, bodyFill: '#F5EAD0' },
  { id: 'f03', motif: 'chancay', state: 'blue', size: 46, phaseDelayMs: 500, gapAfterPx: 12, bodyFill: '#EEF3FC' },
  { id: 'f04', motif: 'valdivia', state: 'yellow', size: 40, phaseDelayMs: 120, gapAfterPx: 30, bodyFill: '#F7F6F2' },
  { id: 'f05', motif: 'maya', state: 'yellow', size: 48, phaseDelayMs: 250, gapAfterPx: 48, bodyFill: '#F3ECE0' },
  { id: 'f06', motif: 'chancay', state: 'red', size: 42, phaseDelayMs: 490, gapAfterPx: 14, bodyFill: '#F7F6F2' },
  { id: 'f07', motif: 'valdivia', state: 'yellow', size: 46, phaseDelayMs: 500, gapAfterPx: 36, bodyFill: '#F5EAD0' },
  { id: 'f08', motif: 'maya', state: 'blue', size: 44, phaseDelayMs: 180, gapAfterPx: 20, bodyFill: '#EEF3FC' },
  { id: 'f09', motif: 'chancay', state: 'yellow', size: 40, phaseDelayMs: 0, gapAfterPx: 44, bodyFill: '#F7F6F2' },
  { id: 'f10', motif: 'valdivia', state: 'yellow', size: 48, phaseDelayMs: 325, gapAfterPx: 16, bodyFill: '#F3ECE0' },
  { id: 'f11', motif: 'maya', state: 'red', size: 44, phaseDelayMs: 500, gapAfterPx: 38, bodyFill: '#F7F6F2' },
  { id: 'f12', motif: 'chancay', state: 'blue', size: 42, phaseDelayMs: 80, gapAfterPx: 14, bodyFill: '#EEF3FC' },
  { id: 'f13', motif: 'valdivia', state: 'yellow', size: 46, phaseDelayMs: 240, gapAfterPx: 46, bodyFill: '#F5EAD0' },
  { id: 'f14', motif: 'maya', state: 'yellow', size: 40, phaseDelayMs: 480, gapAfterPx: 22, bodyFill: '#F7F6F2' },
  { id: 'f15', motif: 'chancay', state: 'yellow', size: 48, phaseDelayMs: 500, gapAfterPx: 34, bodyFill: '#F3ECE0' },
  { id: 'f16', motif: 'valdivia', state: 'red', size: 42, phaseDelayMs: 160, gapAfterPx: 16, bodyFill: '#F7F6F2' },
  { id: 'f17', motif: 'maya', state: 'blue', size: 46, phaseDelayMs: 0, gapAfterPx: 40, bodyFill: '#EEF3FC' },
  { id: 'f18', motif: 'chancay', state: 'yellow', size: 44, phaseDelayMs: 325, gapAfterPx: 14, bodyFill: '#F5EAD0' },
  { id: 'f19', motif: 'valdivia', state: 'yellow', size: 42, phaseDelayMs: 500, gapAfterPx: 38, bodyFill: '#F7F6F2' },
] as const;

/**
 * T-015: todo el desfile avanza a la misma velocidad; para que nadie patine, cada figura
 * camina con periodo = zancada / velocidad (las de 40 px a 1000 ms, la de 56 px a 1400 ms).
 * 28,6 px/s = una figura de 48 px a 1200 ms.
 */
export const FOOTER_WALK_SPEED_PX_S = walkSpeedPxPerSec(48, 1200);

export function footerCycleMs(item: Pick<FooterCrowdItem, 'size'>): number {
  return cycleMsForSpeed(item.size, FOOTER_WALK_SPEED_PX_S);
}

/**
 * Pure helper verifying the duplicated track wraps seamlessly across exact equal halves
 * (used in unit tests to guarantee zero jump on loop boundary).
 */
export function computeFooterTrackHalfWidthPx(items: readonly FooterCrowdItem[] = FOOTER_CROWD_19): number {
  return items.reduce((sum, item) => sum + item.size + item.gapAfterPx, 0);
}

/**
 * T-070: las figurillas son fotos de piezas del archivo. Cada motivo conserva su cultura cuando hay
 * pieza (valdivia, chancay; el motivo «maya» no tiene figurilla con foto y pasa a Jalisco) y una de
 * cada cuatro se cambia por chupícuaro, olmeca, nayarit o tlatilco para que el pie muestre el reparto.
 */
const FOOTER_SWAP: readonly FigurineKind[] = ['chupicuaro', 'olmeca', 'nayarit', 'tlatilco'];
export function footerFigurine(item: Pick<FooterCrowdItem, 'id' | 'motif'>): FigurineKind {
  const n = Number(item.id.slice(1));
  if (n % 4 === 3) return FOOTER_SWAP[Math.floor(n / 4) % FOOTER_SWAP.length];
  return item.motif === 'maya' ? 'jalisco' : item.motif === 'chancay' ? 'chancay' : 'valdivia';
}

/** Una vuelta del desfile = media pista a FOOTER_WALK_SPEED_PX_S. */
export const FOOTER_LOOP_DURATION_SEC = computeFooterTrackHalfWidthPx() / FOOTER_WALK_SPEED_PX_S;

/**
 * v9 Fix 2 — LIVING FOOTER PROCESSION (<= 320px desktop):
 *  - Redrawn Fix 1 crafted walking figures in profile (40–48px + 56px lead figure)
 *  - Figuras articuladas (T-015) con periodo propio según su tamaño: el pie de apoyo no patina
 *  - Full-width track entering left edge and exiting right edge seamlessly forever (linear)
 *  - Continuous full-width ground line under feet + light ZRH · CLE destination marker at the right end (no hard box)
 */
export function SiteFooter() {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, tr } = useLanguage();
  const en = lang === 'en';
  // T-055: pausa visible del desfile (WCAG 2.2.2). Con movimiento reducido el desfile ya está quieto.
  const [paused, setPaused] = useState(false);
  const pauseLabel = paused
    ? en ? 'Resume the procession' : 'Reanudar la procesión'
    : en ? 'Pause the procession' : 'Pausar la procesión';

  const go = (to: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    runViewTransition(() => navigate(to), 'forward');
  };

  return (
    <footer
      data-testid="site-footer"
      className="relative z-30 overflow-hidden border-t border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] text-[var(--color-ink)]"
    >
      {/* Top Living Procession Strip: full-width edge-to-edge left->right walk */}
      <div
        data-testid="footer-crowd-strip"
        data-loop-duration={`${FOOTER_LOOP_DURATION_SEC.toFixed(1)}s`}
        data-figure-count={FOOTER_CROWD_19.length}
        data-direction="ltr"
        data-paused={paused ? 'true' : undefined}
        className="footer-crowd-strip relative border-b border-[var(--color-border)] bg-[var(--color-surface)]/55 pt-2 pb-2.5 overflow-hidden"
      >
        {/* Continuous full-width ground line running cleanly under the walkers' feet */}
        <div
          data-testid="footer-ground-line"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-2.5 h-[1.5px] bg-[var(--color-ink)]/28"
        />

        {/* Pausa visible (T-055): sustituye al div enfocable con aria-label que axe marcaba como ARIA prohibido. */}
        <Toggle
          data-testid="footer-crowd-pause"
          pressed={paused}
          onPressedChange={setPaused}
          aria-label={pauseLabel}
          title={pauseLabel}
          className="footer-crowd-pause pressable absolute left-2 top-1/2 z-10 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] text-[var(--color-ink)] hover:border-[var(--color-ink)] sm:left-4"
        >
          <ToggleIcon>{paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}</ToggleIcon>
        </Toggle>

        {/* Full-width scrolling procession (two identical halves -> seamless -50% -> 0% LTR wrap) */}
        <div className="w-full overflow-hidden" aria-hidden="true">
          <div
            data-testid="footer-crowd-track"
            className="footer-crowd-track items-end"
            style={{ animationDuration: `${FOOTER_LOOP_DURATION_SEC.toFixed(2)}s` }}
          >
            {[0, 1].map((dup) => (
              <div
                key={dup}
                data-testid={dup === 0 ? 'footer-crowd-half-a' : 'footer-crowd-half-b'}
                aria-hidden={dup === 1 ? 'true' : undefined}
                className="flex shrink-0 items-end"
              >
                {FOOTER_CROWD_19.map((item) => (
                  <span
                    key={`${dup}-${item.id}`}
                    data-testid={dup === 0 ? 'footer-crowd-figure' : undefined}
                    data-figure-size={item.size}
                    data-cycle-ms={Math.round(footerCycleMs(item))}
                    style={{ marginRight: `${item.gapAfterPx}px`, width: `${item.size}px` }}
                    className="inline-flex shrink-0 items-end justify-center"
                  >
                    <Figurine
                      kind={footerFigurine(item)}
                      adultHeight={(item.size * 96) / 84}
                      cycleS={figurineCycleS(footerFigurine(item), (item.size * 96) / 84, FOOTER_WALK_SPEED_PX_S)}
                      phaseS={item.phaseDelayMs / 1000}
                      travelPxS={FOOTER_WALK_SPEED_PX_S}
                    />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Light destination marker at the right end (NO bordered box; smooth fade so walkers dissolve cleanly into ZRH · CLE) */}
        <div
          data-testid="footer-museum-icons"
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 flex items-end gap-2 bg-gradient-to-l from-[#f1eee6] via-[#f1eee6] via-60% to-transparent pl-16 pr-4 pb-2.5 sm:pr-6"
        >
          {/* Thin vertical vermilion destination marker line */}
          <span className="mb-0.5 h-11 w-[1.5px] bg-[var(--color-accent)]/70" />
          <div className="flex items-end gap-2">
            {[
              { code: 'ZRH', title: 'Rietberg' },
              { code: 'CLE', title: 'Cleveland' },
            ].map((m) => (
              <div key={m.code} data-testid="footer-museum-icon" className="flex flex-col items-center">
                <svg width="20" height="18" viewBox="0 0 28 24" fill="none">
                  <polygon points="14,2 26,8 2,8" fill="var(--color-ink)" />
                  <rect
                    x="4"
                    y="8"
                    width="20"
                    height="11"
                    fill="var(--color-canvas-elevated)"
                    stroke="var(--color-ink)"
                    strokeWidth="1.6"
                  />
                  <line x1="10" y1="9" x2="10" y2="18" stroke="var(--color-ink)" strokeWidth="1.3" opacity="0.55" />
                  <line x1="18" y1="9" x2="18" y2="18" stroke="var(--color-ink)" strokeWidth="1.3" opacity="0.55" />
                  <rect x="2" y="19" width="24" height="2.6" fill="var(--color-accent)" />
                </svg>
                <span className="mt-0.5 font-mono text-[8px] font-semibold tracking-wider text-[var(--color-ink-secondary)]">
                  {m.code}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Footer Body with Clipped AMATOHTLI Background Wordmark (6% ink, compact <= 320px total) */}
      <div className="relative overflow-hidden">
        <span
          aria-hidden="true"
          data-testid="footer-bg-wordmark"
          className="pointer-events-none select-none absolute inset-x-0 -bottom-6 text-center font-display text-[clamp(3.75rem,10vw,7.25rem)] font-medium leading-none tracking-[-0.045em] text-[var(--color-ink)]/[0.06] whitespace-nowrap"
        >
          AMATOHTLI
        </span>

        <div className="relative z-10 mx-auto max-w-7xl px-4 pt-4 pb-4 sm:px-6 lg:px-8 space-y-3.5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-0.5">
              <p className="font-display text-lg font-medium tracking-[-0.03em] text-[var(--color-ink)]">
                AMATOHTLI
              </p>
              <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                {en
                  ? 'Explore the museum collections and read the source record of every work.'
                  : 'Explora las colecciones de los museos y consulta la ficha de origen de cada obra.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                data-testid="footer-juror-mode-btn"
                onClick={() => launchJurorMode()}
                className="btn-journey-accent inline-flex h-9 items-center gap-1.5 rounded-[7px] px-3.5 font-mono text-[11px] font-semibold cursor-pointer"
              >
                <span>{en ? '▶ Jury walkthrough · 4 steps' : '▶ Recorrido para el jurado · 4 pasos'}</span>
              </button>
              <RoomModeSwitcher compact />
            </div>
          </div>

          {/* Nav Links + Colofón link + Honest Credits */}
          <div className="flex flex-col gap-2 border-t border-[var(--color-border)] pt-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <nav aria-label={en ? 'Footer navigation' : 'Navegación de pie de página'} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[var(--color-ink-secondary)] [&>a]:inline-flex [&>a]:min-h-8 [&>a]:items-center">
                <Link to="/" onClick={go('/')} className="hover:text-[var(--color-ink)] hover:underline">
                  {tr.nav.footerBackDoor}
                </Link>
                <Link to="/map" onClick={go('/map')} className="hover:text-[var(--color-ink)] hover:underline">
                  {tr.nav.map}
                </Link>
                <Link to="/collection" onClick={go('/collection')} className="hover:text-[var(--color-ink)] hover:underline">
                  {tr.nav.collection}
                </Link>
                <Link to="/timeline" onClick={go('/timeline')} className="hover:text-[var(--color-ink)] hover:underline">
                  {tr.nav.timeline}
                </Link>
                <Link to="/games" onClick={go('/games')} className="hover:text-[var(--color-ink)] hover:underline">
                  {tr.nav.games}
                </Link>
                <Link to="/museums" onClick={go('/museums')} className="hover:text-[var(--color-ink)] hover:underline">
                  {tr.nav.museums}
                </Link>
              </nav>

              <Link
                to="/colofon"
                data-testid="footer-colophon-link"
                onClick={go('/colofon')}
                className="inline-flex min-h-8 items-center font-mono text-[11px] font-semibold text-[var(--color-ink)] hover:text-[var(--color-accent)] hover:underline"
              >
                {en ? 'Colophon →' : 'Colofón →'}
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p
                data-testid="footer-credits"
                className="font-mono text-[10px] leading-relaxed text-[var(--color-muted)]"
              >
                {en ? 'Images' : 'Imágenes'}: Wikimedia Commons · {museumCreditList()} · {en ? 'Data' : 'Datos'}: Wikidata · CoAfina 2026 · Reto 08
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)]/70 pt-2.5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
                <span className="text-[var(--color-muted)]">{tr.nav.footerRightsNotice}</span>
                <nav
                  aria-label={tr.nav.footerLegalNavAria}
                  data-testid="footer-legal-nav"
                  className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[var(--color-ink-secondary)] [&>a]:inline-flex [&>a]:min-h-8 [&>a]:items-center"
                >
                  {[
                    { path: '/derechos-de-autor', label: tr.nav.footerCopyright },
                    { path: '/privacidad', label: tr.nav.footerPrivacy },
                    { path: '/aviso-legal', label: tr.nav.footerLegal },
                  ].map((item) => {
                    const active = location.pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        aria-current={active ? 'page' : undefined}
                        onClick={go(item.path)}
                        className={
                          active
                            ? 'font-medium text-[var(--color-ink)] underline underline-offset-4'
                            : 'hover:text-[var(--color-ink)] hover:underline underline-offset-4'
                        }
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </div>
              <FooterLanguageSwitch />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
