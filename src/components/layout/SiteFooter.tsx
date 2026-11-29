import { Link } from 'react-router';

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-[var(--color-border)] bg-[var(--color-surface)]/65">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md space-y-2">
            <p className="font-display text-lg font-semibold text-[var(--color-ink)]">AMATOHTLI</p>
            <p className="text-sm text-[var(--color-muted)] leading-relaxed">
              Exploración abierta de patrimonio precolombino en museos del mundo. Muestra curada con
              Archivo multimuseo de arte precolombino · Museum Rietberg (Zúrich), Cleveland Museum of Art y Birmingham Museum of Art (CC0 / CC BY-SA).
              licencia abierta CC0.
            </p>
          </div>

          <nav aria-label="Enlaces del pie de página" className="grid grid-cols-2 gap-x-10 gap-y-2.5 text-sm">
            <Link to="/home" className="text-[var(--color-ink-secondary)] hover:text-[var(--color-primary)]">
              Inicio
            </Link>
            <Link to="/map" className="text-[var(--color-ink-secondary)] hover:text-[var(--color-primary)]">
              Mapa de expedición
            </Link>
            <Link to="/collection" className="text-[var(--color-ink-secondary)] hover:text-[var(--color-primary)]">
              Colección completa
            </Link>
            <Link to="/timeline" className="text-[var(--color-ink-secondary)] hover:text-[var(--color-primary)]">
              Línea de tiempo
            </Link>
            <Link to="/games" className="text-[var(--color-ink-secondary)] hover:text-[var(--color-primary)]">
              Kit del explorador
            </Link>
            <Link to="/museums" className="text-[var(--color-ink-secondary)] hover:text-[var(--color-primary)]">
              Para los museos
            </Link>
            <Link to="/" className="text-[var(--color-muted)] hover:text-[var(--color-primary)]">
              Volver a la puerta
            </Link>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-[var(--color-border)] pt-6 text-xs text-[var(--color-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>CoAfina 2026 · Reto 08 — Datos armonizados y enlaces permanentes de catálogo.</p>
          <p>Sin cuentas obligatorias · Colección guardada localmente en tu navegador.</p>
        </div>
      </div>
    </footer>
  );
}
