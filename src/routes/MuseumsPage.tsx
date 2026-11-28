import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  Scale,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { runViewTransition } from '../../lib/view-transition';
import { PassingBarTitle, ScrollPaintedText } from '../components/motion/ScrollPaintedText';
import { cn } from '../../lib/utils';

const PROOF_STATS = [
  '19 obras verificadas',
  '2 museos',
  '0 Amazonía (vitrina honesta)',
  '3 hashes reparados',
  '100% CC0',
] as const;

interface RecommendationItem {
  id: string;
  q: string;
  proof: string;
  a: string;
}

// Fix 11: Each of the 9 recommendations carries one real verified proof chip beside its title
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
        proof: '2 Valdivia + 1 Chimú corregidas',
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
        proof: '13 títulos DE + 6 EN armonizados',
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
        proof: '13 QIDs + 19/19 URLs activas',
        a: 'Se rompe la cita académica y la confianza pública. Un URI persistente o un identificador Wikidata (QID) sobrevive a cualquier migración de CMS.',
      },
      {
        id: 'rec-05',
        q: '05 · ¿Por qué las portadas se ven borrosas o pesan 18 MB?',
        proof: '3 hashes reparados · 4 anchos',
        a: 'Porque solo existen dos extremos: miniaturas de 400 px o TIFF de 9 MB. Sirvan anchos intermedios estándar (500w / 960w / 1280w / 1920w) con licencia CC0 explícita.',
      },
      {
        id: 'rec-06',
        q: '06 · ¿Debemos rellenar regiones vacías para que el mapa «se vea lleno»?',
        proof: 'Amazonía: 0 obras declaradas',
        a: 'Nunca. Una vitrina vacía declarada con honestidad —como Amazonía (0)— genera más credibilidad y abre mejor la puerta a nuevas colecciones.',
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
        proof: '681 catálogo → 19 verificadas',
        a: 'Mapeen los campos mínimos comunes (inventario, cultura, rango de fecha, material, licencia, URL de catálogo) y documenten toda corrección en un archivo público de notas.',
      },
      {
        id: 'rec-08',
        q: '08 · ¿Qué licencia habilita realmente la repatriación digital?',
        proof: 'CC0 en 19/19 obras',
        a: 'CC0 o Dominio Público sin marcas de agua. Cuando el permiso es ambiguo, docentes, diseñadores y comunidades no pueden reutilizar su propia herencia.',
      },
      {
        id: 'rec-09',
        q: '09 · ¿Y el rendimiento para visitantes desde móvil en América Latina?',
        proof: 'Puerta < 200 KB gzip · 0 3D',
        a: 'Paginación real, compresión gzip/brotli, caché HTTP y cero dependencias 3D innecesarias. Una obra tarda milisegundos en abrirse, no quince segundos.',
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
    tests: 'Prueba estudiar textiles verticales y glifos en 1920w con lupa activable a demanda y cajas focales dentro de la pieza.',
    to: '/object/rietberg-2025-936',
    cta: 'Probar en Faja textil inca',
  },
  {
    id: 'exp-02',
    name: 'Figuras unificadas en el mapa y Guardián sobre costa real',
    tests: 'Prueba un único sistema de 19 marcadores precolombinos y el mini-juego Guardián con lista de brechas en vivo.',
    to: '/games#guardian',
    cta: 'Jugar Guardián',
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

  // Fix 10b: "Comparador de museos" — 1 Rietberg piece vs 1 Cleveland piece side-by-side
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
        rietbergGap: /sin sitio|desconocido/i.test(rietbergPiece.place_of_origin),
        clevelandGap: /sin sitio|desconocido/i.test(clevelandPiece.place_of_origin),
      },
      {
        label: 'Material',
        rietberg: rietbergPiece.material,
        cleveland: clevelandPiece.material,
        rietbergGap: !rietbergPiece.material,
        clevelandGap: !clevelandPiece.material,
      },
      {
        label: 'Dimensiones',
        rietberg: rietbergPiece.dimensions ?? 'No publicadas en el registro abierto',
        cleveland: clevelandPiece.dimensions ?? 'No publicadas en el registro abierto',
        rietbergGap: !rietbergPiece.dimensions,
        clevelandGap: !clevelandPiece.dimensions,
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
    const withDimensions = objects.filter((o) => Boolean(o.dimensions)).length;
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
        label: 'Dimensiones publicadas',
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

  return (
    <div className="bg-[var(--color-canvas)] text-[var(--color-ink)]">
      {/* Proof-first stats strip */}
      <div
        data-testid="museums-proof-strip"
        className="overflow-hidden border-b border-[var(--color-border)] bg-[#141413] py-3.5 text-[#f7f6f2]"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 font-mono text-xs tracking-[0.1em]">
          {PROOF_STATS.map((stat, idx) => (
            <span key={stat} className="inline-flex items-center gap-4 whitespace-nowrap">
              <span>{stat}</span>
              {idx < PROOF_STATS.length - 1 && (
                <span aria-hidden="true" className="text-[#f07465]">
                  ●
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Editorial intro + live scorecard */}
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
        <header className="space-y-5 max-w-4xl">
          <p className="font-mono-label text-[var(--color-muted)]">
            [ PARA LOS MUSEOS · GUÍA EDITORIAL DE METADATOS ABIERTOS ]
          </p>
          <PassingBarTitle
            as="h1"
            className="font-display heading-hero font-medium leading-[0.96] tracking-[-0.04em] text-[var(--color-ink)]"
          >
            Publicar bien también es devolver.
          </PassingBarTitle>
          <ScrollPaintedText className="font-display text-2xl leading-[1.45] sm:text-3xl">
            No hace falta esperar diez años de tratados para abrir una vitrina. Cuando un museo publica fotos CC0 en anchos legibles, fechas con signo correcto y enlaces que no caducan, las comunidades recuperan acceso real a su patrimonio desde el primer día.
          </ScrollPaintedText>
        </header>

        <section aria-labelledby="scorecard-heading" className="space-y-4">
          <div className="flex items-end justify-between gap-4 border-b border-[var(--color-border)] pb-3">
            <div>
              <p className="font-mono-label text-[var(--color-muted)]">
                [ AUDITORÍA EN VIVO SOBRE DATA/OBJECTS.JSON ]
              </p>
              <h2 id="scorecard-heading" className="mt-1 font-display text-3xl font-medium">
                Radiografía real de los 19 registros
              </h2>
            </div>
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

      {/* 9 Recommendations in 3 AA Chapters + Proof Chips (Fix 11) */}
      <section aria-labelledby="recommendations-heading" data-testid="museums-faq-accordion">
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

      {/* FIX 10b (NEW SECTION): "COMPARADOR DE MUSEOS" + Schema Equivalence Table + Taller */}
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

            {/* Dual Selectors */}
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

            {/* Side-by-side 8-field comparison table */}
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

        {/* Schema Equivalence Table */}
        <section aria-labelledby="equivalence-heading" className="space-y-4">
          <div>
            <p className="font-mono-label text-[var(--color-muted)]">
              [ ARMONIZACIÓN MULTIMUSEO · 2 COLECCIONES ]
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

        {/* Taller */}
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

        {/* Closing invitation (Decision Log #1: 'forward' intent so /map starts cleanly at top) */}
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
