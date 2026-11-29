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
import { useShortcut } from '@ui-sdk/react/shortcuts';
import { ArrowRight, Building2, Clock, Compass, Layers, Map, MessageSquareText, Search, X } from 'lucide-react';
import { useCollection } from '../../context/CollectionContext';
import { answerFromCollectionData, extractFacets, normalizeText, type GuideReply } from '../../../lib/collection';
import { useLanguage } from '../../context/LanguageContext';
import { translateEraSuffix } from '../../../lib/i18n-data';
import { runViewTransition } from '../../../lib/view-transition';
import { healWikimediaUrl } from '../../../lib/images';

/**
 * Global Command Palette (⌘K / Ctrl+K) built with @ui-sdk/react/dialog,
 * @ui-sdk/react/command, and @ui-sdk/react/shortcuts.
 * Escape closes the dialog and UI SDK automatically returns focus to the trigger.
 */
export function CommandPalette() {
  const { objects, commandOpen, setCommandOpen, recentIds, ensureLoaded } = useCollection();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { lang, tr } = useLanguage();
  // T-033 · «Guía local» de Anghelo fusionada aquí (decisión de Kepler: no otro botón).
  const [guideAsked, setGuideAsked] = useState<{ question: string; reply: GuideReply } | null>(null);
  const trimmed = query.trim();
  const guideVisible = guideAsked !== null && guideAsked.question === trimmed;
  const looksLikeQuestion = /^[¿?]|\?$|^(qu[ée]|cu[áa]l(es)?|d[óo]nde|por qu[ée]|c[óo]mo|cu[áa]nt[oa]s?|what|which|why|where|how)\b/i.test(trimmed);

  useShortcut('mod+k', (event) => {
    event.preventDefault();
    ensureLoaded();
    setCommandOpen(!commandOpen);
  });

  const facets = useMemo(() => extractFacets(objects), [objects]);

  const filteredObjects = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return objects.slice(0, 6);
    return objects
      .filter((obj) => {
        const hay = normalizeText(
          `${obj.title_es} ${obj.title_original} ${obj.culture} ${obj.museum.name} ${obj.region} ${obj.material} ${obj.inventory_number}`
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
    if (value.startsWith('guide:')) {
      const question = value.slice('guide:'.length);
      setGuideAsked({ question, reply: answerFromCollectionData(question, objects, lang) });
      return;
    }
    if (value.startsWith('recent:')) {
      const id = value.slice('recent:'.length);
      go(`/object/${id}`, id);
      return;
    }
    if (value.startsWith('object:')) {
      const id = value.slice('object:'.length);
      go(`/object/${id}`, id);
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
    if (value === 'nav:map') go('/map');
    else if (value === 'nav:timeline') go('/timeline');
    else if (value === 'nav:museums') go('/museums');
  };

  const guideAskItem = trimmed.length > 0 && !guideVisible && (
    <CommandGroup className="mb-2">
      <CommandItem
        value={`guide:${trimmed}`}
        data-testid="command-guide-ask"
        className="flex items-center justify-between gap-3 rounded-[8px] px-2.5 py-2.5 text-sm cursor-pointer data-[highlighted]:bg-[var(--color-surface)]"
      >
        <span className="flex min-w-0 items-center gap-2">
          <MessageSquareText className="h-4 w-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
          <span className="truncate">
            {lang === 'en' ? 'Ask the curatorial guide' : 'Preguntar a la guía curatorial'}: «{trimmed}»
          </span>
        </span>
        <span className="shrink-0 font-mono text-[10px] text-[var(--color-muted)]">{tr.guide.modeBadge}</span>
      </CommandItem>
    </CommandGroup>
  );

  return (
    <Dialog
      open={commandOpen}
      onOpenChange={(open) => {
        setCommandOpen(open);
        if (!open) {
          setQuery('');
          setGuideAsked(null);
        }
      }}
    >
      <DialogBackdrop className="fixed inset-0 z-50 bg-[var(--color-ink)]/45 backdrop-blur-[2px]" />
      <DialogContent
        aria-label={lang === 'en' ? 'Quick search palette' : 'Paleta de búsqueda rápida'}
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
              aria-label={lang === 'en' ? 'Search works, cultures, museums or sections, or ask the curatorial guide' : 'Buscar obras, culturas, museos o secciones, o preguntar a la guía curatorial'}
              placeholder={lang === 'en' ? 'Search a work or ask the guide: “what is in gold?”' : 'Busca una obra o pregunta a la guía: «¿qué hay en oro?»'}
              className="min-w-0 flex-1 bg-transparent text-base text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus:outline-none"
            />
            <DialogClose
              aria-label={lang === 'en' ? 'Close quick search' : 'Cerrar búsqueda rápida'}
              className="pressable inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--color-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </DialogClose>
          </div>

          <CommandList className="max-h-[60vh] overflow-y-auto p-2">
            <div role="status" aria-live="polite" className="sr-only">
              {guideVisible ? guideAsked.reply.answer : ''}
            </div>
            {guideVisible && (
              <div data-testid="command-guide-answer" className="mb-2 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)]/60 px-3.5 py-3">
                <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.08em] text-[var(--color-accent)]">
                  <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>[ {tr.guide.eyebrow} · {tr.guide.modeBadge} ]</span>
                </p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[var(--color-ink)] text-pretty">
                  {guideAsked.reply.answer}
                </p>
              </div>
            )}
            {guideVisible && guideAsked.reply.matchedObjects.length > 0 && (
              <CommandGroup className="mb-2">
                <CommandGroupLabel className="px-2.5 py-1.5 text-xs font-semibold text-[var(--color-muted)]">
                  {tr.guide.citations}
                </CommandGroupLabel>
                {guideAsked.reply.matchedObjects.map((obj) => (
                  <CommandItem
                    key={`cite:${obj.id}`}
                    value={`object:${obj.id}`}
                    className="flex items-center justify-between gap-3 rounded-[8px] px-2.5 py-2 text-sm cursor-pointer data-[highlighted]:bg-[var(--color-surface)]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-[var(--color-ink)]">{obj.title_es}</span>
                      <span className="block truncate text-xs text-[var(--color-muted)]">
                        {obj.museum.name} · {obj.inventory_number ? `inv. ${obj.inventory_number}` : lang === 'en' ? 'inventory not published' : 'inventario no publicado'}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {looksLikeQuestion && guideAskItem}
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

            <CommandGroup className="mb-2">
              <CommandGroupLabel className="px-2.5 py-1.5 text-xs font-semibold text-[var(--color-muted)]">
                Obras verificadas ({filteredObjects.length})
              </CommandGroupLabel>
              {filteredObjects.map((obj) => (
                <CommandItem
                  key={obj.id}
                  value={`object:${obj.id}`}
                  className="flex items-center justify-between gap-3 rounded-[8px] px-2.5 py-2 text-sm cursor-pointer data-[highlighted]:bg-[var(--color-surface)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={healWikimediaUrl(obj.image_thumb_400)}
                      alt=""
                      width={36}
                      height={36}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-9 w-9 shrink-0 rounded-[6px] object-cover bg-[var(--color-surface)]"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[var(--color-ink)]">{obj.title_es}</p>
                      <p className="truncate text-xs text-[var(--color-muted)]">
                        {obj.culture} · {translateEraSuffix(obj.date_label, lang)} · {obj.museum.name}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
                </CommandItem>
              ))}
            </CommandGroup>

            {query.trim().length > 0 && (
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

            {!looksLikeQuestion && guideAskItem}

            {!query && (
              <CommandGroup>
                <CommandGroupLabel className="px-2.5 py-1.5 text-xs font-semibold text-[var(--color-muted)]">
                  Secciones y museos
                </CommandGroupLabel>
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
                  <span>Para los museos: guía de datos abiertos y evaluación</span>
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
              No hay coincidencias directas para «{query}». Pulsa Enter o busca en la colección completa.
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
