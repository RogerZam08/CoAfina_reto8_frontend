import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Database,
  FlaskConical,
  Scale,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { runViewTransition } from '../../lib/view-transition';
import { cn } from '../../lib/utils';

interface RecommendationItem {
  id: string;
  q: string;
  proof: string;
  a: string;
}

const RECOMMENDATION_CHAPTERS: readonly {
  id: string;
  tag: string;
  title: string;
  bgClass: string;
  dark?: boolean;
  items: readonly RecommendationItem[];
}[] = [
  {
    id: 'cap-1',
    tag: 'ACTO 01 · CRONOLOGÍA, TERRITORIO E IDIOMA',
    title: 'Fechas con signo, mapas sin saqueo y bilingüismo honesto',
    bgClass: 'bg-[#ede5db] text-[#141413]',
    items: [
      {
        id: 'rec-01',
        q: '01 · ¿Por qué fallan las líneas de tiempo al mezclar museos?',
        proof: 'Fechas a. C. / d. C. normalizadas',
        a: 'Porque un año negativo mal parseado manda a Valdivia al siglo XXI. Publiquen siempre date_start y date_end como enteros con signo, separados de la etiqueta legible.',
      },
      {
        id: 'rec-02',
        q: '02 · ¿Cómo evitamos publicar sitios de saqueo sin perder el mapa?',
        proof: '4 áreas · 0 coordenadas inventadas',
        a: 'Separen región cultural (Mesoamérica, Andes, Caribe, Amazonía) de coordenadas de excavación. El mapa educa sin exponer yacimientos.',
      },
      {
        id: 'rec-03',
        q: '03 · ¿Tenemos que traducir todo nuestro catálogo al español?',
        proof: 'Títulos DE / EN armonizados',
        a: 'No hace falta reescribir la base de datos: mantengan title_original + código de idioma y dejen que la capa editorial muestre la traducción honesta al lado.',
      },
    ],
  },
  {
    id: 'cap-2',
    tag: 'ACTO 02 · ENLACES, IMÁGENES Y AUSENCIAS',
    title: 'URI persistentes, anchos legibles y vitrinas vacías',
    bgClass: 'bg-[#f7f6f2] text-[#141413]',
    items: [
      {
        id: 'rec-04',
        q: '04 · ¿Qué pasa cuando un enlace de obra cambia tras rediseñar la web?',
        proof: '100% enlaces verificables',
        a: 'Se rompe la cita académica y la confianza pública. Un URI persistente o un identificador Wikidata (QID) sobrevive a cualquier migración de CMS.',
      },
      {
        id: 'rec-05',
        q: '05 · ¿Por qué las portadas se ven borrosas o pesan 18 MB?',
        proof: 'Miniaturas optimizadas + respaldo',
        a: 'Porque solo existen dos extremos: miniaturas muy pequeñas o TIFF de 9 MB. Sirvan anchos intermedios estándar (500w / 960w / 1280w / 1920w) con licencia abierta explícita.',
      },
      {
        id: 'rec-06',
        q: '06 · ¿Debemos rellenar regiones vacías para que el mapa «se vea lleno»?',
        proof: 'Cobertura territorial transparente',
        a: 'Nunca. Mostrar con honestidad qué regiones tienen pocas o cero piezas registradas genera más credibilidad y abre mejor la puerta a nuevas colecciones.',
      },
    ],
  },
  {
    id: 'cap-3',
    tag: 'ACTO 03 · ESQUEMA, LICENCIAS Y RENDIMIENTO',
    title: 'Armonización práctica y carga rápida en móvil',
    bgClass: 'bg-[#171c24] text-[#f4f3ee]',
    dark: true,
    items: [
      {
        id: 'rec-07',
        q: '07 · ¿Cómo integramos colecciones con esquemas distintos?',
        proof: '3 instituciones armonizadas',
        a: 'Mapeen los campos mínimos comunes (inventario, cultura, rango de fecha, material, licencia, URL de catálogo) y documenten toda corrección en un archivo público de notas.',
      },
      {
        id: 'rec-08',
        q: '08 · ¿Qué licencia habilita realmente la repatriación digital?',
        proof: 'CC0 / CC BY-SA abierto',
        a: 'CC0 o licencias abiertas sin marcas de agua. Cuando el permiso es ambiguo, docentes, diseñadores y comunidades no pueden reutilizar su propia herencia.',
      },
      {
        id: 'rec-09',
        q: '09 · ¿Y el rendimiento para visitantes desde móvil en América Latina?',
        proof: 'Paginación real + API en caché',
        a: 'Paginación real, compresión gzip/brotli, caché en base de datos y cero dependencias 3D innecesarias. Una obra tarda milisegundos en abrirse, no quince segundos.',
      },
    ],
  },
];

const EQUIVALENCE_ROWS = [
  {
    amatohtli: 'inventory_number',
    rietberg: 'Inv.Nr. (p. ej. 2025.614)',
    cleveland: 'accession_number (p. ej. 1962.32)',
    rule: 'Clave obligatoria visible en ficha y cita',
  },
  {
    amatohtli: 'title_es + title_original',
    rietberg: 'título alemán (Figur, Gürtel…)',
    cleveland: 'title en inglés',
    rule: 'Traducción al español conservando original e idioma',
  },
  {
    amatohtli: 'date_start / date_end',
    rietberg: 'Wikidata earliest / latest (auditado)',
    cleveland: 'creation_date_earliest / latest',
    rule: 'Enteros negativos para a. C.; sin siglo falso en ausentes',
  },
  {
    amatohtli: 'region + place_of_origin',
    rietberg: 'región / país en ficha',
    cleveland: 'culture + find_spot / geography',
    rule: '4 áreas culturales; sin coordenadas inventadas',
  },
  {
    amatohtli: 'catalog_url + license',
    rietberg: 'rietberg.ch/sammlungen/… · CC0',
    cleveland: 'clevelandart.org/art/… · CC0',
    rule: 'Enlace permanente obligatorio en cada pieza',
  },
] as const;

const TALLER_EXPERIMENTS = [
  {
    id: 'exp-01',
    name: 'Sala de inspección con lupa 2.5× opcional y fondo en tono real',
    tests: 'Prueba estudiar textiles verticales y glifos en alta resolución con lupa activable a demanda y cajas focales dentro de la pieza.',
    to: '/object/rietberg-2025-936',
    cta: 'Probar en Faja textil inca',
  },
  {
    id: 'exp-02',
    name: 'GeoCultura: reto interactivo de origen y distancia patrimonial',
    tests: 'Toma 5 piezas aleatorias del archivo multimuseo, identifica su cultura y descubre a cuántos kilómetros de su origen se conservan.',
    to: '/games',
    cta: 'Jugar GeoCultura',
  },
  {
    id: 'exp-03',
    name: 'Selector de 4 vistas incluyendo [ DIAMANTE ] persistente',
    tests: 'Prueba Grilla, Listado, Galería y Diamante interactivo en un encabezado de ancho fijo sin desplazamientos.',
    to: '/collection',
    cta: 'Abrir colección',
  },
  {
    id: 'exp-04',
    name: 'Hoja de ruta y cinta continua en Inicio',
    tests: 'Prueba las tres rutas curatoriales con vista previa inmediata y cinta de datos en movimiento constante.',
    to: '/home',
    cta: 'Ver rutas en Inicio',
  },
] as const;

export function MuseumsPage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { objects } = useCollection();

  const [openRecId, setOpenRecId] = useState<string | null>('rec-01');

  const museumSummary = useMemo(() => {
    const map = new Map<string, { id: string; name: string; country: string; count: number }>();
    for (const o of objects) {
      const existing = map.get(o.museum.id);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(o.museum.id, {
          id: o.museum.id,
          name: o.museum.name,
          country: o.museum.country,
          count: 1,
        });
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  }, [objects]);

  const rietbergObjects = useMemo(
    () => objects.filter((o) => o.museum.id === 'rietberg'),
    [objects]
  );
  const clevelandObjects = useMemo(
    () => objects.filter((o) => o.museum.id === 'cleveland'),
    [objects]
  );

  const [selectedRietbergId, setSelectedRietbergId] = useState<string>('rietberg-2025-614');
  const [selectedClevelandId, setSelectedClevelandId] = useState<string>('cleveland-1962-32');

  const rietbergPiece = useMemo(
    () => rietbergObjects.find((o) => o.id === selectedRietbergId) ?? rietbergObjects[0] ?? null,
    [rietbergObjects, selectedRietbergId]
  );
  const clevelandPiece = useMemo(
    () => clevelandObjects.find((o) => o.id === selectedClevelandId) ?? clevelandObjects[0] ?? null,
    [clevelandObjects, selectedClevelandId]
  );

  const comparisonFields = useMemo(() => {
    if (!rietbergPiece || !clevelandPiece) return [];

    const fmtProv = (o: typeof rietbergPiece) => {
      const prov = o.provenance ?? [];
      return prov.length > 0
        ? prov.map((p) => `${p.period}: ${p.event}`).join(' · ')
        : 'Sin registro publicado';
    };

    return [
      {
        label: 'Título original',
        rietberg: `«${rietbergPiece.title_original}» (${rietbergPiece.title_original_lang.toUpperCase()})`,
        cleveland: `«${clevelandPiece.title_original}» (${clevelandPiece.title_original_lang.toUpperCase()})`,
        rietbergGap: rietbergPiece.title_original.includes('?'),
        clevelandGap: clevelandPiece.title_original.includes('?'),
      },
      {
        label: 'Datación',
        rietberg: rietbergPiece.date_label,
        cleveland: clevelandPiece.date_label,
        rietbergGap:
          rietbergPiece.id === 'rietberg-2025-614' ||
          rietbergPiece.id === 'rietberg-2025-616' ||
          rietbergPiece.id === 'rietberg-2025-424',
        clevelandGap: clevelandPiece.date_start === null,
      },
      {
        label: 'Región',
        rietberg: `${rietbergPiece.region} (${rietbergPiece.culture})`,
        cleveland: `${clevelandPiece.region} (${clevelandPiece.culture})`,
        rietbergGap: false,
        clevelandGap: false,
      },
      {
        label: 'Lugar de origen',
        rietberg: rietbergPiece.place_of_origin,
        cleveland: clevelandPiece.place_of_origin,
        rietbergGap: /sin sitio|desconocido|sin especificar/i.test(rietbergPiece.place_of_origin),
        clevelandGap: /sin sitio|desconocido|sin especificar/i.test(clevelandPiece.place_of_origin),
      },
      {
        label: 'Material',
        rietberg: rietbergPiece.material,
        cleveland: clevelandPiece.material,
        rietbergGap: !rietbergPiece.material || /no especificado/i.test(rietbergPiece.material),
        clevelandGap: !clevelandPiece.material || /no especificado/i.test(clevelandPiece.material),
      },
      {
        label: 'Dimensiones',
        rietberg: rietbergPiece.dimensions ?? 'No publicadas en el registro abierto',
        cleveland: clevelandPiece.dimensions ?? 'No publicadas en el registro abierto',
        rietbergGap: !rietbergPiece.dimensions || /no publicadas/i.test(rietbergPiece.dimensions),
        clevelandGap: !clevelandPiece.dimensions || /no publicadas/i.test(clevelandPiece.dimensions),
      },
      {
        label: 'Wikidata QID',
        rietberg: rietbergPiece.wikidata_qid ?? 'Sin Wikidata QID vinculado',
        cleveland: clevelandPiece.wikidata_qid ?? 'Sin Wikidata QID vinculado',
        rietbergGap: !rietbergPiece.wikidata_qid,
        clevelandGap: !clevelandPiece.wikidata_qid,
      },
      {
        label: 'Procedencia',
        rietberg: fmtProv(rietbergPiece),
        cleveland: fmtProv(clevelandPiece),
        rietbergGap: (rietbergPiece.provenance ?? []).length === 0,
        clevelandGap: (clevelandPiece.provenance ?? []).some((p) =>
          /galleries|galería|vendido/i.test(p.event)
        ),
      },
    ];
  }, [rietbergPiece, clevelandPiece]);

  const scorecard = useMemo(() => {
    const total = objects.length || 1;
    const withCatalog = objects.filter((o) => Boolean(o.source_url)).length;
    const withDates = objects.filter((o) => o.date_start !== null).length;
    const withDimensions = objects.filter(
      (o) => Boolean(o.dimensions) && !/no publicadas|sin dimensiones/i.test(o.dimensions ?? '')
    ).length;
    const withWikidata = objects.filter((o) => Boolean(o.wikidata_qid)).length;
    return [
      {
        label: 'Enlace permanente de catálogo',
        pct: Math.round((withCatalog / total) * 100),
        count: `${withCatalog}/${objects.length}`,
      },
      {
        label: 'Rango cronológico numérico verificado',
        pct: Math.round((withDates / total) * 100),
        count: `${withDates}/${objects.length}`,
      },
      {
        label: 'Dimensiones reales publicadas',
        pct: Math.round((withDimensions / total) * 100),
        count: `${withDimensions}/${objects.length}`,
      },
      {
        label: 'Identificador Wikidata (QID)',
        pct: Math.round((withWikidata / total) * 100),
        count: `${withWikidata}/${objects.length}`,
      },
    ];
  }, [objects]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="bg-[var(--color-canvas)] text-[var(--color-ink)]">
      {/* Compact, actionable hero + live institutions overview */}
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        <header className="grid gap-6 border-b border-[var(--color-border)] pb-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="font-mono-label text-[var(--color-accent)]">
              [ OBSERVATORIO DE DATOS ABIERTOS · PARA MUSEOS ]
            </p>
            <h1 className="font-display text-4xl font-medium leading-[1.04] tracking-[-0.03em] text-[var(--color-ink)] sm:text-5xl">
              Auditoría en vivo y estándar para colecciones abiertas.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-ink-secondary)] sm:text-base">
              Revisa qué tan completos son los metadatos abiertos de las instituciones integradas,
              compara registros campo por campo y consulta las reglas técnicas para sumar nuevas
              colecciones a Amatohtli.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => scrollToSection('comparador-de-museos')}
                className="pressable inline-flex items-center gap-1.5 rounded-[7px] bg-[var(--color-ink)] px-3.5 py-2 text-[var(--color-canvas)] cursor-pointer"
              >
                <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Comparador de museos</span>
                <ArrowDown className="h-3 w-3 opacity-75" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('equivalencias')}
                className="pressable inline-flex items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3.5 py-2 text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
              >
                <span>Tabla de equivalencias</span>
                <ArrowDown className="h-3 w-3 opacity-60" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('recomendaciones')}
                className="pressable inline-flex items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3.5 py-2 text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
              >
                <span>9 recomendaciones</span>
                <ArrowDown className="h-3 w-3 opacity-60" aria-hidden="true" />
              </button>
            </div>
          </div>

          <aside
            aria-label="Instituciones conectadas actualmente"
            className="lg:col-span-5 card-surface p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                <span className="font-mono text-[11px] font-semibold uppercase text-[var(--color-ink)]">
                  Instituciones conectadas
                </span>
              </div>
              <span className="rounded-[5px] bg-[var(--color-surface)] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[var(--color-ink)]">
                {objects.length} obras
              </span>
            </div>

            <ul className="space-y-2.5">
              {museumSummary.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-[7px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--color-ink)] truncate">
                        {m.name}
                      </p>
                      <p className="font-mono text-[10px] text-[var(--color-muted)]">{m.country}</p>
                    </div>
                  </div>
                  <Link
                    to={`/collection?museum=${encodeURIComponent(m.id)}`}
                    className="shrink-0 font-mono text-[11px] font-semibold text-[var(--color-accent)] hover:underline tabular-nums"
                  >
                    {m.count} →
                  </Link>
                </li>
              ))}
            </ul>

            <p className="font-mono text-[10px] text-[var(--color-muted)]">
              Fuente: PostgreSQL + Wikimedia Commons · Licencias CC0 / CC BY-SA
            </p>
          </aside>
        </header>

        <section aria-labelledby="scorecard-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="font-mono-label text-[var(--color-muted)]">
                [ AUDITORÍA EN VIVO SOBRE {objects.length} REGISTROS ]
              </p>
              <h2 id="scorecard-heading" className="mt-1 font-display text-2xl font-medium sm:text-3xl">
                Calidad actual de metadatos
              </h2>
            </div>
            <p className="font-mono text-[11px] text-[var(--color-muted)]">
              Calculada automáticamente sobre el archivo cargado
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {scorecard.map((item) => (
              <div key={item.label} className="card-surface p-5 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-4xl font-medium tabular-nums">
                    {item.pct}%
                  </span>
                  <span className="font-mono text-xs text-[var(--color-muted)] tabular-nums">
                    {item.count}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
                  <div
                    className="h-full bg-[var(--color-ink)]"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
                <p className="text-xs text-[var(--color-ink-secondary)]">{item.label}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 9 Recommendations in 3 Chapters */}
      <section id="recomendaciones" aria-labelledby="recommendations-heading" data-testid="museums-faq-accordion">
        <h2 id="recommendations-heading" className="sr-only">
          9 recomendaciones técnicas para museos
        </h2>
        {RECOMMENDATION_CHAPTERS.map((chapter) => (
          <div
            key={chapter.id}
            className={`border-y border-black/10 py-14 sm:py-16 ${chapter.bgClass}`}
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
              <div className="space-y-1.5">
                <p
                  className={`font-mono-label ${
                    chapter.dark ? 'text-[#f07465]' : 'text-[var(--color-accent)]'
                  }`}
                >
                  [ {chapter.tag} ]
                </p>
                <h3 className="font-display text-3xl font-medium leading-[1.06] sm:text-4xl">
                  {chapter.title}
                </h3>
              </div>

              <div
                className={`divide-y border-y ${
                  chapter.dark ? 'divide-white/15 border-white/15' : 'divide-black/12 border-black/12'
                }`}
              >
                {chapter.items.map((rec) => {
                  const isOpen = openRecId === rec.id;
                  const panelId = `panel-${rec.id}`;
                  return (
                    <div key={rec.id} className="py-1">
                      <button
                        type="button"
                        data-testid={`faq-trigger-${rec.id}`}
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenRecId((cur) => (cur === rec.id ? null : rec.id))}
                        className="flex w-full items-center justify-between gap-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-[#b52f21] cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
                          <span className="font-display text-xl font-medium leading-snug sm:text-2xl">
                            {rec.q}
                          </span>
                          <span
                            data-testid={`faq-proof-${rec.id}`}
                            className={cn(
                              'inline-flex items-center rounded-[5px] border px-2 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap',
                              chapter.dark
                                ? 'border-[#f07465]/40 bg-[#f07465]/12 text-[#f7f6f2]'
                                : 'border-black/15 bg-black/[0.05] text-[#3f3d39]'
                            )}
                          >
                            {rec.proof}
                          </span>
                        </div>
                        <ChevronDown
                          aria-hidden="true"
                          className={cn(
                            'h-5 w-5 shrink-0 transition-transform duration-200',
                            isOpen && 'rotate-180'
                          )}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            id={panelId}
                            role="region"
                            initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                            transition={{
                              duration: prefersReduced ? 0 : 0.28,
                              ease: [0.33, 0, 0, 1],
                            }}
                            className="overflow-hidden"
                          >
                            <p
                              className={`pb-5 text-sm leading-relaxed w-3/4 lg:w-1/2 ${
                                chapter.dark ? 'text-[#d4d1c9]' : 'text-[#3f3d39]'
                              }`}
                            >
                              {rec.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Comparator + Schema Equivalence Table + Taller */}
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-14">
        {rietbergPiece && clevelandPiece && (
          <section
            id="comparador-de-museos"
            data-testid="museum-comparator"
            aria-labelledby="comparator-heading"
            className="card-surface p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-4">
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1.5 font-mono-label text-[var(--color-accent)]">
                  <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>[ COMPARADOR EN VIVO · RIETBERG VS. CLEVELAND ]</span>
                </p>
                <h2 id="comparator-heading" className="font-display text-3xl font-medium">
                  Comparador de museos campo por campo
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-[var(--color-muted)]">
                Elige una pieza de cada institución para comparar sus 8 campos armonizados. Las celdas resaltadas en amarillo muestran brechas o correcciones reales.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="select-rietberg-piece"
                  className="block font-mono text-[11px] font-semibold uppercase text-[var(--color-ink)]"
                >
                  Museum Rietberg · Zúrich ({rietbergObjects.length} piezas)
                </label>
                <select
                  id="select-rietberg-piece"
                  data-testid="comparator-select-rietberg"
                  value={rietbergPiece.id}
                  onChange={(e) => setSelectedRietbergId(e.target.value)}
                  className="h-10 w-full rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 text-xs text-[var(--color-ink)]"
                >
                  {rietbergObjects.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title_es} ({o.culture} · Inv. {o.inventory_number})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="select-cleveland-piece"
                  className="block font-mono text-[11px] font-semibold uppercase text-[var(--color-ink)]"
                >
                  Cleveland Museum of Art · EE. UU. ({clevelandObjects.length} piezas)
                </label>
                <select
                  id="select-cleveland-piece"
                  data-testid="comparator-select-cleveland"
                  value={clevelandPiece.id}
                  onChange={(e) => setSelectedClevelandId(e.target.value)}
                  className="h-10 w-full rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 text-xs text-[var(--color-ink)]"
                >
                  {clevelandObjects.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title_es} ({o.culture} · Inv. {o.inventory_number})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-[8px] border border-[var(--color-border)]">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface)] font-mono text-[11px] uppercase text-[var(--color-muted)]">
                    <th className="w-36 px-3.5 py-2.5">Campo</th>
                    <th className="px-3.5 py-2.5 text-[var(--color-ink)]">
                      {rietbergPiece.title_es}
                    </th>
                    <th className="px-3.5 py-2.5 text-[var(--color-ink)]">
                      {clevelandPiece.title_es}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {comparisonFields.map((row) => (
                    <tr key={row.label}>
                      <th
                        scope="row"
                        className="px-3.5 py-3 font-mono text-[11px] font-semibold text-[var(--color-muted)] align-top"
                      >
                        {row.label}
                      </th>
                      <td
                        className={cn(
                          'px-3.5 py-3 align-top leading-relaxed',
                          row.rietbergGap
                            ? 'bg-[#fef9c3] text-[#713f12] border-l-2 border-[#eab308]'
                            : 'text-[var(--color-ink-secondary)]'
                        )}
                      >
                        {row.rietberg}
                      </td>
                      <td
                        className={cn(
                          'px-3.5 py-3 align-top leading-relaxed',
                          row.clevelandGap
                            ? 'bg-[#fef9c3] text-[#713f12] border-l-2 border-[#eab308]'
                            : 'text-[var(--color-ink-secondary)]'
                        )}
                      >
                        {row.cleveland}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 font-mono text-xs">
              <Link
                to={`/object/${encodeURIComponent(rietbergPiece.id)}`}
                onClick={(e) => {
                  e.preventDefault();
                  runViewTransition(
                    () => navigate(`/object/${encodeURIComponent(rietbergPiece.id)}`),
                    'forward'
                  );
                }}
                className="inline-flex items-center gap-1.5 text-[var(--color-accent)] hover:underline"
              >
                <span>Abrir ficha Rietberg ({rietbergPiece.inventory_number}) →</span>
              </Link>
              <Link
                to={`/object/${encodeURIComponent(clevelandPiece.id)}`}
                onClick={(e) => {
                  e.preventDefault();
                  runViewTransition(
                    () => navigate(`/object/${encodeURIComponent(clevelandPiece.id)}`),
                    'forward'
                  );
                }}
                className="inline-flex items-center gap-1.5 text-[var(--color-accent)] hover:underline"
              >
                <span>Abrir ficha Cleveland ({clevelandPiece.inventory_number}) →</span>
              </Link>
            </div>
          </section>
        )}

        <section id="equivalencias" aria-labelledby="equivalence-heading" className="space-y-4">
          <div>
            <p className="font-mono-label text-[var(--color-muted)]">
              [ ARMONIZACIÓN MULTIMUSEO · ESQUEMA COMÚN ]
            </p>
            <h2 id="equivalence-heading" className="mt-1 font-display text-3xl font-medium">
              Tabla de equivalencias de metadatos
            </h2>
          </div>

          <div className="card-surface overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface)] font-mono text-[11px] uppercase text-[var(--color-muted)]">
                  <th className="px-4 py-3">Campo Amatohtli</th>
                  <th className="px-4 py-3">Museum Rietberg</th>
                  <th className="px-4 py-3">Cleveland Museum of Art</th>
                  <th className="px-4 py-3">Regla editorial</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {EQUIVALENCE_ROWS.map((row) => (
                  <tr key={row.amatohtli}>
                    <td className="px-4 py-3.5 font-mono font-semibold text-[var(--color-ink)]">
                      {row.amatohtli}
                    </td>
                    <td className="px-4 py-3.5 text-[var(--color-ink-secondary)]">
                      {row.rietberg}
                    </td>
                    <td className="px-4 py-3.5 text-[var(--color-ink-secondary)]">
                      {row.cleveland}
                    </td>
                    <td className="px-4 py-3.5 text-[var(--color-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-[var(--color-ink)]"
                          aria-hidden="true"
                        />
                        <span>{row.rule}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section
          aria-labelledby="taller-heading"
          data-testid="museums-taller"
          className="border-t border-[var(--color-border)] pt-12 space-y-5"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 font-mono-label text-[var(--color-muted)]">
                <FlaskConical className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
                <span>[ TALLER · EXPERIMENTOS ABIERTOS DE INTERFAZ ]</span>
              </p>
              <h2 id="taller-heading" className="font-display text-3xl font-medium">
                Taller de pruebas honestas
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[var(--color-muted)]">
              Las ideas en evolución se etiquetan aquí como experimentos de campo, no como promesas cerradas.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {TALLER_EXPERIMENTS.map((exp, idx) => (
              <div
                key={exp.id}
                className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)]/55 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] tracking-[0.12em] text-[var(--color-accent)]">
                    [ EXPERIMENTO 0{idx + 1} ]
                  </p>
                  <h3 className="font-display text-xl font-medium text-[var(--color-ink)]">
                    {exp.name}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                    {exp.tests}
                  </p>
                </div>
                <Link
                  to={exp.to}
                  onClick={(e) => {
                    e.preventDefault();
                    runViewTransition(() => navigate(exp.to), 'forward');
                  }}
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-ink)] hover:text-[var(--color-accent)] hover:underline"
                >
                  <span>{exp.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] bg-[#141413] p-6 sm:p-8 text-[#f7f6f2]">
          <div className="space-y-1 max-w-xl">
            <p className="font-mono-label text-[#f07465]">[ PRÓXIMA VITRINA · AMAZONÍA ]</p>
            <p className="font-display text-2xl font-medium">
              ¿Tu institución conserva piezas amazónicas o precolombinas con datos abiertos?
            </p>
          </div>
          <Link
            to="/map"
            onClick={(e) => {
              e.preventDefault();
              runViewTransition(() => navigate('/map'), 'forward');
            }}
            className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium"
          >
            <span>Ver vitrina vacía en el mapa</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}