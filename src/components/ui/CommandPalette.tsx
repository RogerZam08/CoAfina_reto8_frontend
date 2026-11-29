import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@ui-sdk/react/dialog';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from '@ui-sdk/react/command';
import { ArrowRight, Building2, Clock, Compass, Layers, Map, Search, Sparkles, X } from 'lucide-react';
import { useCollection } from '../../context/CollectionContext';
import { extractFacets, normalizeText } from '../../../lib/collection';
import { runViewTransition } from '../../../lib/view-transition';
import { buildSpecialFilePathFallback, healWikimediaUrl } from '../../../lib/images';

/**
 * Global Command Palette (⌘K / Ctrl+K) built with @ui-sdk/react/dialog and @ui-sdk/react/command.
 * Shortcut registration lives once in AppShell so Cmd+K never double-fires.
 */
export function CommandPalette() {
  const { objects, commandOpen, setCommandOpen, setGuideOpen, recentIds } = useCollection();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const facets = useMemo(() => extractFacets(objects), [objects]);

  const filteredObjects = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return objects.slice(0, 6);
    return objects
      .filter((obj) => {
        const hay = normalizeText(
          `${obj.title_es} ${obj.title_original ?? ''} ${obj.culture} ${obj.museum.name} ${obj.region} ${obj.material} ${obj.inventory_number}`
        );
        return hay.includes(q);
      })
      .slice(0, 8);
  }, [objects, query]);

  const recentObjects = useMemo(
    () =>
      recentIds
        .map((id) => objects.find((o) => o.id === id))
        .filter((o): o is NonNullable<typeof o> => Boolean(o)),
    [recentIds, objects]
  );

  const go = (to: string, objectId?: string) => {
    setCommandOpen(false);
    setQuery('');
    runViewTransition(() => navigate(to), 'forward', objectId ? { sourceArtworkId: objectId } : undefined);
  };

  const handleAction = (value: string) => {
    if (value.startsWith('recent:')) {
      const id = value.slice('recent:'.length);
      go(`/object/${encodeURIComponent(id)}`, id);
      return;
    }
    if (value.startsWith('object:')) {
      const id = value.slice('object:'.length);
      go(`/object/${encodeURIComponent(id)}`, id);
      return;
    }
    if (value.startsWith('search:')) {
      const term = value.slice('search:'.length);
      go(`/collection?q=${encodeURIComponent(term)}`);
      return;
    }
    if (value.startsWith('museum:')) {
      const museumId = value.slice('museum:'.length);
      go(`/collection?museum=${encodeURIComponent(museumId)}`);
      return;
    }
    if (value === 'action:guide') {
      setCommandOpen(false);
      setQuery('');
      setGuideOpen(true);
      return;
    }
    if (value === 'nav:map') go('/map');
    else if (value === 'nav:timeline') go('/timeline');
    else if (value === 'nav:museums') go('/museums');
  };

  return (
    <Dialog
      open={commandOpen}
      onOpenChange={(open) => {
        setCommandOpen(open);
        if (!open) setQuery('');
      }}
    >
      <DialogBackdrop className="fixed inset-0 z-50 bg-[var(--color-ink)]/45 backdrop-blur-[2px]" />
      <DialogContent
        aria-label="Paleta de búsqueda rápida"
        className="fixed left-1/2 top-[12vh] z-50 w-[min(92vw,640px)] -translate-x-1/2 overflow-hidden rounded-[16px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] shadow-[var(--shadow-overlay)] outline-none"
      >
        <DialogTitle className="sr-only">Buscar en Amatohtli</DialogTitle>
        <Command
          query={query}
          onQueryChange={setQuery}
          onAction={handleAction}
          filter={false}
          className="flex flex-col"
        >
          <div className="flex items-center gap-3 border-b border-[var(--color-border)] px-4 py-3">
            <Search className="h-5 w-5 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
            <CommandInput
              aria-label="Buscar obras, culturas, museos o secciones"
              placeholder="Busca una obra, cultura, museo o número de inventario…"
              className="min-w-0 flex-1 bg-transparent text-base text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus:outline-none"
            />
            <DialogClose
              aria-label="Cerrar búsqueda rápida"
              className="pressable inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--color-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </DialogClose>
          </div>

          <CommandList className="max-h-[60vh] overflow-y-auto p-2">
            {!query && recentObjects.length > 0 && (
              <CommandGroup className="mb-2">
                <CommandGroupLabel className="px-2.5 py-1.5 text-xs font-semibold text-[var(--color-muted)]">
                  Vistas recientemente
                </CommandGroupLabel>
                {recentObjects.map((obj) => (
                  <CommandItem
                    key={`recent:${obj.id}`}
                    value={`recent:${obj.id}`}
                    className="flex items-center justify-between gap-3 rounded-[8px] px-2.5 py-2 text-sm cursor-pointer data-[highlighted]:bg-[var(--color-surface)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Clock className="h-4 w-4 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
                      <span className="truncate font-medium text-[var(--color-ink)]">
                        {obj.title_es}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs text-[var(--color-muted)]">{obj.culture}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {filteredObjects.length > 0 && (
              <CommandGroup className="mb-2">
                <CommandGroupLabel className="px-2.5 py-1.5 text-xs font-semibold text-[var(--color-muted)]">
                  Obras verificadas ({filteredObjects.length})
                </CommandGroupLabel>
                {filteredObjects.map((obj) => {
                  const thumbSrc = healWikimediaUrl(obj.image_thumb_400);
                  const fallbackSrc =
                    obj.image_fallback ?? buildSpecialFilePathFallback(thumbSrc, 500);
                  return (
                    <CommandItem
                      key={obj.id}
                      value={`object:${obj.id}`}
                      className="flex items-center justify-between gap-3 rounded-[8px] px-2.5 py-2 text-sm cursor-pointer data-[highlighted]:bg-[var(--color-surface)]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={thumbSrc}
                          alt=""
                          width={36}
                          height={36}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            if (fallbackSrc && e.currentTarget.src !== fallbackSrc) {
                              e.currentTarget.src = fallbackSrc;
                            }
                          }}
                          className="h-9 w-9 shrink-0 rounded-[6px] object-cover bg-[var(--color-surface)]"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--color-ink)]">{obj.title_es}</p>
                          <p className="truncate text-xs text-[var(--color-muted)]">
                            {obj.culture} · {obj.date_label} · {obj.museum.name}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}

            {query.trim().length > 0 && filteredObjects.length > 0 && (
              <CommandGroup className="mb-2">
                <CommandItem
                  value={`search:${query.trim()}`}
                  className="flex items-center justify-between gap-3 rounded-[8px] px-2.5 py-2.5 text-sm font-medium text-[var(--color-primary)] cursor-pointer data-[highlighted]:bg-[var(--color-primary-soft)]"
                >
                  <span className="flex items-center gap-2">
                    <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Abrir búsqueda «{query.trim()}» en la colección completa
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </CommandItem>
              </CommandGroup>
            )}

            {!query && (
              <CommandGroup>
                <CommandGroupLabel className="px-2.5 py-1.5 text-xs font-semibold text-[var(--color-muted)]">
                  Herramientas, secciones y museos
                </CommandGroupLabel>
                <CommandItem
                  value="action:guide"
                  className="flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-sm cursor-pointer data-[highlighted]:bg-[var(--color-surface)]"
                >
                  <Sparkles className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                  <span>Abrir Guía Curatorial IA (citas verificables)</span>
                </CommandItem>
                <CommandItem
                  value="nav:map"
                  className="flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-sm cursor-pointer data-[highlighted]:bg-[var(--color-surface)]"
                >
                  <Map className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                  <span>Mapa de expedición por regiones de América</span>
                </CommandItem>
                <CommandItem
                  value="nav:timeline"
                  className="flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-sm cursor-pointer data-[highlighted]:bg-[var(--color-surface)]"
                >
                  <Layers className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                  <span>Línea de tiempo por horizontes históricos</span>
                </CommandItem>
                <CommandItem
                  value="nav:museums"
                  className="flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-sm cursor-pointer data-[highlighted]:bg-[var(--color-surface)]"
                >
                  <Building2 className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                  <span>Para los museos: Portal Open Data y auditoría</span>
                </CommandItem>
                {facets.museums.map((m) => (
                  <CommandItem
                    key={m.id}
                    value={`museum:${m.id}`}
                    className="flex items-center justify-between gap-2.5 rounded-[8px] px-2.5 py-2 text-sm cursor-pointer data-[highlighted]:bg-[var(--color-surface)]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Compass className="h-4 w-4 text-[var(--color-muted)]" aria-hidden="true" />
                      <span>Explorar {m.name}</span>
                    </span>
                    <span className="tabular-nums text-xs text-[var(--color-muted)]">
                      {m.count} piezas
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            <CommandEmpty className="px-4 py-8 text-center text-sm text-[var(--color-muted)]">
              <p>No encontramos coincidencias directas para «{query}».</p>
              {query.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => go(`/collection?q=${encodeURIComponent(query.trim())}`)}
                  className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
                >
                  <span>Buscar «{query.trim()}» en colección completa</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </CommandEmpty>
          </CommandList>

          <div className="flex items-center justify-between border-t border-[var(--color-border)] bg-[var(--color-surface)]/70 px-4 py-2 text-xs text-[var(--color-muted)]">
            <span>Usa ↑ ↓ para navegar · Enter para abrir</span>
            <span>Esc para cerrar</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
