import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Database,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  Scale,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import {
  OPEN_DATASETS_SPECS,
  buildExportUrl,
  buildInstitutionalRecommendationsMarkdown,
  buildLocalExportContent,
  buildLocalReadinessReport,
  downloadBlob,
  safeExternalUrl,
} from '../../lib/api';
import {
  INGESTION_CHANNEL_LABELS,
  MUSEUM_META,
  hasRealDimensions,
  inferIngestionChannel,
  type MuseumId,
} from '../../lib/schema';
import { runViewTransition } from '../../lib/view-transition';
import { ArtworkImage } from '../components/ui/ArtworkImage';
import { PassingBarTitle, ScrollPaintedText } from '../components/motion/ScrollPaintedText';
import { CollectionValidator } from '../components/museums/CollectionValidator';
import { MultiThemeShowcase } from '../components/museums/MultiThemeShowcase';
import { cn } from '../../lib/utils';
import { useLanguage } from '../context/LanguageContext';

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
    birmingham: 'Commons object / acc_num (extmetadata)',
    mchap: 'MCHAP-DB-<id> / código Commons',
    met: 'Object Number / Accession Number',
    rule: 'Clave obligatoria visible en ficha y cita',
  },
  {
    amatohtli: 'title_es + title_original',
    rietberg: 'título alemán (Figur, Gürtel…)',
    cleveland: 'title en inglés',
    birmingham: 'título Commons en inglés armonizado',
    mchap: 'título español directo + denominación originaria',
    met: 'Title (inglés)',
    rule: 'Traducción al español conservando original e idioma',
  },
  {
    amatohtli: 'date_start / date_end',
    rietberg: 'Wikidata earliest / latest (auditado)',
    cleveland: 'creation_date_earliest / latest',
    birmingham: 'Date en plantilla Commons (rango normalizado)',
    mchap: 'período andino/mapuche normalizado en enteros',
    met: 'Object Begin/End Date (nunca Accession Year)',
    rule: 'Enteros negativos para a. C.; sin siglo falso en ausentes',
  },
  {
    amatohtli: 'region + place_of_origin',
    rietberg: 'región / país en ficha',
    cleveland: 'culture + find_spot / geography',
    birmingham: 'categorías culturales en Commons + área macro',
    mchap: 'Andes del Sur / Chile en descripción Commons',
    met: 'Country / Region + Culture',
    rule: '4 áreas culturales; sin coordenadas inventadas',
  },
  {
    amatohtli: 'catalog_url + license',
    rietberg: 'rietberg.ch/sammlungen/… · CC0',
    cleveland: 'clevelandart.org/art/… · CC0',
    birmingham: 'commons.wikimedia.org / artsbma.org · CC BY / CC0',
    mchap: 'precolombino.cl / commons.wikimedia.org · CC BY',
    met: 'metmuseum.org/art/collection · CC0 si isPublicDomain',
    rule: 'Enlace permanente y vía de ingesta declarados',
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
    tests: 'Prueba marcadores precolombinos georreferenciados en Natural Earth y el mini-juego Guardián para los 4 museos.',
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
    name: 'Guía Curatorial Local y Voces Plurales en fichas abiertas',
    tests: 'Consulta cualquier obra con citas clicables desde el motor determinista verificado 100% local y lee aportes comunitarios.',
    to: '/games#guia-curatorial',
    cta: 'Consultar Guía Curatorial',
  },
] as const;

export function MuseumsPage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { objects, readinessData, dataSource } = useCollection();
  const { lang, tr } = useLanguage();

  const [openRecId, setOpenRecId] = useState<string | null>('rec-01');
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const readiness = useMemo(
    () => readinessData ?? buildLocalReadinessReport(objects),
    [readinessData, objects]
  );

  const objectsByMuseum = useMemo(() => {
    const map = new Map<MuseumId, typeof objects>();
    for (const o of objects) {
      const list = map.get(o.museum.id) ?? [];
      list.push(o);
      map.set(o.museum.id, list);
    }
    return map;
  }, [objects]);

  const availableMuseums = useMemo(
    () =>
      (['rietberg', 'cleveland', 'birmingham', 'mchap'] as const).filter(
        (m) => (objectsByMuseum.get(m)?.length ?? 0) > 0
      ),
    [objectsByMuseum]
  );

  const museumSummary = useMemo(() => {
    const counts = new Map<string, { id: MuseumId; name: string; country: string; count: number }>();
    for (const o of objects) {
      const prev = counts.get(o.museum.id);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(o.museum.id, {
          id: o.museum.id,
          name: o.museum.name,
          country: o.museum.country,
          count: 1,
        });
      }
    }
    return [...counts.values()].sort((a, b) => b.count - a.count);
  }, [objects]);

  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const [leftMuseumId, setLeftMuseumId] = useState<MuseumId>('rietberg');
  const [rightMuseumId, setRightMuseumId] = useState<MuseumId>('cleveland');
  const [leftPieceId, setLeftPieceId] = useState<string>('rietberg-2025-614');
  const [rightPieceId, setRightPieceId] = useState<string>('cleveland-1962-32');

  const [birminghamAutoPromoted, setBirminghamAutoPromoted] = useState(false);
  useEffect(() => {
    const bList = objectsByMuseum.get('birmingham') ?? [];
    if (!birminghamAutoPromoted && bList.length > 0) {
      setRightMuseumId('birmingham');
      setRightPieceId(bList[0].id);
      setBirminghamAutoPromoted(true);
    }
  }, [objectsByMuseum, birminghamAutoPromoted]);

  const leftList = useMemo(
    () => objectsByMuseum.get(leftMuseumId) ?? objects,
    [objectsByMuseum, leftMuseumId, objects]
  );
  const rightList = useMemo(
    () => objectsByMuseum.get(rightMuseumId) ?? objects,
    [objectsByMuseum, rightMuseumId, objects]
  );

  const leftPiece = useMemo(
    () => leftList.find((o) => o.id === leftPieceId) ?? leftList[0] ?? null,
    [leftList, leftPieceId]
  );
  const rightPiece = useMemo(
    () => rightList.find((o) => o.id === rightPieceId) ?? rightList[0] ?? null,
    [rightList, rightPieceId]
  );

  const comparisonFields = useMemo(() => {
    if (!leftPiece || !rightPiece) return [];

    const fmtProv = (o: typeof leftPiece) => {
      const prov = o.provenance ?? [];
      return prov.length > 0
        ? prov.map((p) => `${p.period}: ${p.event}`).join(' · ')
        : 'Sin registro publicado';
    };

    const fmtChannel = (o: typeof leftPiece) => {
      const ch = o.ingestion_channel ?? inferIngestionChannel(o.museum.id);
      const score = o.completeness_score ?? null;
      return `${INGESTION_CHANNEL_LABELS[ch]}${score !== null ? ` · ${score}% completitud` : ''}`;
    };

    const isUncertainDate = (o: typeof leftPiece) =>
      o.date_start === null ||
      (o.metadata_gaps ?? []).some((g) => /fecha|date/i.test(g)) ||
      /correg|error de signo|wikidata/i.test(o.description_es ?? '');

    return [
      {
        label: 'Vía y completitud',
        left: fmtChannel(leftPiece),
        right: fmtChannel(rightPiece),
        leftGap: (leftPiece.completeness_score ?? 100) < 65,
        rightGap: (rightPiece.completeness_score ?? 100) < 65,
      },
      {
        label: 'Título original',
        left: leftPiece.title_original
          ? `«${leftPiece.title_original}» (${leftPiece.title_original_lang.toUpperCase()})`
          : 'Sin título original separado',
        right: rightPiece.title_original
          ? `«${rightPiece.title_original}» (${rightPiece.title_original_lang.toUpperCase()})`
          : 'Sin título original separado',
        leftGap: !leftPiece.title_original || leftPiece.title_original.includes('?'),
        rightGap: !rightPiece.title_original || rightPiece.title_original.includes('?'),
      },
      {
        label: 'Datación',
        left: leftPiece.date_label,
        right: rightPiece.date_label,
        leftGap: isUncertainDate(leftPiece),
        rightGap: isUncertainDate(rightPiece),
      },
      {
        label: 'Región y cultura',
        left: `${leftPiece.region} (${leftPiece.culture})`,
        right: `${rightPiece.region} (${rightPiece.culture})`,
        leftGap: false,
        rightGap: false,
      },
      {
        label: 'Lugar de origen',
        left: leftPiece.place_of_origin,
        right: rightPiece.place_of_origin,
        leftGap: /sin sitio|desconocido|no especificad/i.test(leftPiece.place_of_origin),
        rightGap: /sin sitio|desconocido|no especificad/i.test(rightPiece.place_of_origin),
      },
      {
        label: 'Material',
        left: leftPiece.material,
        right: rightPiece.material,
        leftGap: !leftPiece.material || /sin especificar|desconocido/i.test(leftPiece.material),
        rightGap: !rightPiece.material || /sin especificar|desconocido/i.test(rightPiece.material),
      },
      {
        label: 'Dimensiones',
        left: hasRealDimensions(leftPiece.dimensions)
          ? (leftPiece.dimensions as string)
          : 'No publicadas en el registro abierto',
        right: hasRealDimensions(rightPiece.dimensions)
          ? (rightPiece.dimensions as string)
          : 'No publicadas en el registro abierto',
        leftGap: !hasRealDimensions(leftPiece.dimensions),
        rightGap: !hasRealDimensions(rightPiece.dimensions),
      },
      {
        label: 'Wikidata QID',
        left: leftPiece.wikidata_qid ?? 'Sin Wikidata QID vinculado',
        right: rightPiece.wikidata_qid ?? 'Sin Wikidata QID vinculado',
        leftGap: !leftPiece.wikidata_qid,
        rightGap: !rightPiece.wikidata_qid,
      },
      {
        label: 'Procedencia',
        left: fmtProv(leftPiece),
        right: fmtProv(rightPiece),
        leftGap: (leftPiece.provenance ?? []).length === 0,
        rightGap:
          (rightPiece.provenance ?? []).length === 0 ||
          (rightPiece.provenance ?? []).some((p) =>
            /galleries|galería|vendido/i.test(p.event)
          ),
      },
    ];
  }, [leftPiece, rightPiece]);

  const proofStats = useMemo(() => {
    const amazoniaCount = objects.filter((o) => o.region === 'Amazonía').length;
    const channelsCount = Array.isArray(readiness.overall.channels_covered)
      ? readiness.overall.channels_covered.length
      : readiness.overall.channels_covered;
    return [
      `${readiness.overall.total_artworks} obras verificadas`,
      `${readiness.overall.total_museums} museos · ${channelsCount} vías de ingesta`,
      `${amazoniaCount} Amazonía (vitrina honesta)`,
      `${readiness.overall.avg_completeness}% completitud media`,
      'Licencias abiertas CC0 / CC BY',
    ];
  }, [objects, readiness]);

  const handleExportDownload = async (format: 'json' | 'csv' | 'geojson') => {
    const fallback = buildLocalExportContent(format, objects);
    if (dataSource === 'live') {
      try {
        const res = await fetch(buildExportUrl(format));
        if (res.ok) {
          const text = await res.text();
          downloadBlob(text, fallback.mime, fallback.filename);
          setDownloadNotice(`Descargado ${fallback.filename} desde la API en vivo.`);
          return;
        }
      } catch {
        // fall back seamlessly to local export
      }
    }
    downloadBlob(fallback.content, fallback.mime, fallback.filename);
    setDownloadNotice(`Descargado ${fallback.filename} (${objects.length} obras verificadas).`);
  };

  const handleDownloadReportMd = () => {
    const md = buildInstitutionalRecommendationsMarkdown(readiness);
    downloadBlob(
      md,
      'text/markdown;charset=utf-8',
      'amatohtli-recomendaciones-museos.md'
    );
    setDownloadNotice('Descargado amatohtli-recomendaciones-museos.md con métricas de los 4 museos.');
  };

  const scorecard = useMemo(() => {
    const total = objects.length || 1;
    const withCatalog = objects.filter((o) => Boolean(o.source_url)).length;
    const withDates = objects.filter((o) => o.date_start !== null).length;
    const withDimensions = objects.filter((o) => hasRealDimensions(o.dimensions)).length;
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

  return (
    <div className="bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <div
        data-testid="museums-proof-strip"
        className="overflow-hidden border-b border-[var(--color-border)] bg-[#141413] py-3.5 text-[#f7f6f2]"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 font-mono text-xs tracking-[0.1em]">
          {proofStats.map((stat, idx) => (
            <span key={stat} className="inline-flex items-center gap-4 whitespace-nowrap">
              <span>{stat}</span>
              {idx < proofStats.length - 1 && (
                <span aria-hidden="true" className="text-[#f07465]">
                  ●
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
        <header className="grid gap-8 border-b border-[var(--color-border)] pb-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="font-mono-label text-[var(--color-muted)]">
              [ {tr.museums.eyebrow} ]
            </p>
            <PassingBarTitle
              as="h1"
              className="font-display heading-hero font-medium leading-[0.96] tracking-[-0.04em] text-[var(--color-ink)]"
            >
              {tr.museums.title}
            </PassingBarTitle>
            <ScrollPaintedText className="font-display text-xl leading-[1.45] sm:text-2xl">
              No hace falta esperar diez años de tratados para abrir una vitrina. Cuando un museo publica fotos abiertas en anchos legibles, fechas con signo correcto y enlaces que no caducan, las comunidades recuperan acceso real a su patrimonio desde el primer día.
            </ScrollPaintedText>

            <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => scrollToSection('portal-datos-abiertos')}
                className="pressable inline-flex items-center gap-1.5 rounded-[7px] bg-[var(--color-ink)] px-3.5 py-2 text-[var(--color-canvas)] cursor-pointer"
              >
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'en' ? 'Open data portal' : 'Portal de datos abiertos'}</span>
                <ArrowDown className="h-3 w-3 opacity-75" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('validador-museos')}
                className="pressable inline-flex items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3.5 py-2 text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
              >
                <span>{lang === 'en' ? 'Validator CSV/JSON' : 'Validador CSV/JSON'}</span>
                <ArrowDown className="h-3 w-3 opacity-60" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('comparador-de-museos')}
                className="pressable inline-flex items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3.5 py-2 text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
              >
                <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'en' ? 'Comparator' : 'Comparador'}</span>
                <ArrowDown className="h-3 w-3 opacity-60" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('recomendaciones-museos')}
                className="pressable inline-flex items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3.5 py-2 text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
              >
                <span>{lang === 'en' ? '9 recommendations' : '9 recomendaciones'}</span>
                <ArrowDown className="h-3 w-3 opacity-60" aria-hidden="true" />
              </button>
            </div>
          </div>

          <aside
            aria-label={lang === 'en' ? 'Connected institutions' : 'Instituciones conectadas'}
            data-testid="connected-institutions-card"
            className="lg:col-span-5 card-surface p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                <span className="font-mono text-[11px] font-semibold uppercase text-[var(--color-ink)]">
                  {lang === 'en' ? 'Connected institutions' : 'Instituciones conectadas'}
                </span>
              </div>
              <span className="rounded-[5px] bg-[var(--color-surface)] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[var(--color-ink)]">
                {objects.length} {lang === 'en' ? 'works' : 'obras'}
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
                    onClick={(e) => {
                      e.preventDefault();
                      runViewTransition(
                        () => navigate(`/collection?museum=${encodeURIComponent(m.id)}`),
                        'forward'
                      );
                    }}
                    className="shrink-0 font-mono text-[11px] font-semibold text-[var(--color-accent)] hover:underline tabular-nums"
                  >
                    {m.count} →
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </header>

        <section aria-labelledby="scorecard-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-3">
            <div>
              <p className="font-mono-label text-[var(--color-muted)]">
                [ AUDITORÍA EN VIVO · {dataSource === 'live' ? 'API + BASE DE DATOS' : 'RESPALDO LOCAL VERIFICADO'} ]
              </p>
              <h2 id="scorecard-heading" className="mt-1 font-display text-3xl font-medium">
                {tr.museums.scorecardTitle} ({objects.length})
              </h2>
            </div>
            <span className="font-mono text-xs text-[var(--color-accent)]">
              Completitud media global: {readiness.overall.avg_completeness}%
            </span>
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

        <section
          id="portal-datos-abiertos"
          aria-labelledby="open-data-portal-heading"
          data-testid="museums-open-data-portal"
          className="scroll-mt-20 space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-3">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono-label text-[var(--color-accent)]">
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                <span>[ {tr.museums.openDataEyebrow} ]</span>
              </p>
              <h2 id="open-data-portal-heading" className="mt-1 font-display text-3xl font-medium">
                {tr.museums.openDataTitle}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['json', 'csv', 'geojson'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  data-testid={`export-${fmt}-btn`}
                  onClick={() => handleExportDownload(fmt)}
                  className="pressable inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 font-mono text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{fmt.toUpperCase()}</span>
                </button>
              ))}
              <button
                type="button"
                data-testid="export-recommendations-md-btn"
                onClick={handleDownloadReportMd}
                className="pressable inline-flex h-9 items-center gap-1.5 rounded-[7px] bg-[var(--color-ink)] px-3.5 font-mono text-xs font-medium text-[var(--color-canvas)] cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tr.museums.reportMd}</span>
              </button>
            </div>
          </div>

          {downloadNotice && (
            <p
              role="status"
              className="rounded-[8px] border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/10 px-3.5 py-2 font-mono text-xs text-[var(--color-ink)]"
            >
              {downloadNotice}
            </p>
          )}

          <div className="grid gap-4 lg:grid-cols-3">
            {readiness.collections.map((col) => (
              <article
                key={col.id}
                data-testid={`readiness-card-${col.id}`}
                className="card-surface p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex rounded-[4px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--color-muted)]">
                      {col.ingestion_channel_label}
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[var(--color-accent)]">
                      {col.avg_completeness}%
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-medium text-[var(--color-ink)]">
                      {col.name}
                    </h3>
                    <p className="font-mono text-[11px] text-[var(--color-muted)]">
                      {col.city}, {col.country} · {col.total_artworks} obras en sesión
                    </p>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
                    <div
                      className="h-full bg-[var(--color-accent)]"
                      style={{ width: `${col.avg_completeness}%` }}
                    />
                  </div>
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1 font-mono text-[10px]">
                    <div className="flex justify-between">
                      <dt className="text-[var(--color-muted)]">Fechas:</dt>
                      <dd className="tabular-nums font-medium">{col.coverage.dates}%</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--color-muted)]">Medidas:</dt>
                      <dd className="tabular-nums font-medium">{col.coverage.dimensions}%</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--color-muted)]">Wikidata:</dt>
                      <dd className="tabular-nums font-medium">{col.coverage.wikidata_qid}%</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--color-muted)]">Alta res.:</dt>
                      <dd className="tabular-nums font-medium">{col.coverage.high_res_image}%</dd>
                    </div>
                  </dl>
                </div>

                {col.recommendations[0] && (
                  <div className="rounded-[6px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 space-y-1">
                    <p className="font-mono text-[10px] uppercase text-[var(--color-accent)]">
                      Prioridad {col.recommendations[0].priority} · {col.recommendations[0].area}
                    </p>
                    <p className="text-xs font-medium text-[var(--color-ink)]">
                      {col.recommendations[0].title}
                    </p>
                    <p className="text-[11px] leading-relaxed text-[var(--color-muted)]">
                      {col.recommendations[0].detail}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="open-datasets-caption"
            className="card-surface table-wrapper focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
          >
            <table className="responsive-data-table w-full min-w-[700px] text-left text-xs">
              <caption id="open-datasets-caption" className="sr-only">
                Catálogo formal de datasets abiertos de Museum Rietberg, Cleveland Museum of Art, Birmingham Museum of Art y Museo Chileno de Arte Precolombino, más las fuentes evaluadas del Anexo del reto: The Met, LACMA y Bernisches Historisches Museum
              </caption>
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface)] font-mono text-[11px] uppercase text-[var(--color-muted)]">
                  <th scope="col" className="px-4 py-3">Dataset abierto</th>
                  <th scope="col" className="px-4 py-3">Vía</th>
                  <th scope="col" className="px-4 py-3">Licencia</th>
                  <th scope="col" className="px-4 py-3">Formato / Alcance</th>
                  <th scope="col" className="px-4 py-3">Fuente</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {OPEN_DATASETS_SPECS.map((ds) => (
                  <tr key={ds.id}>
                    <th scope="row" className="px-4 py-3.5 align-top font-normal">
                      <p className="font-medium text-[var(--color-ink)]">{ds.name}</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-muted)]">
                        {ds.description}
                      </p>
                    </th>
                    <td
                      data-label="Vía"
                      className="px-4 py-3.5 align-top font-mono text-[11px] text-[var(--color-ink-secondary)]"
                    >
                      {ds.channel}
                    </td>
                    <td
                      data-label="Licencia"
                      className="px-4 py-3.5 align-top font-mono text-[11px] text-[var(--color-ink)]"
                    >
                      {ds.license}
                    </td>
                    <td
                      data-label="Formato / Alcance"
                      className="px-4 py-3.5 align-top text-[11px] text-[var(--color-ink-secondary)]"
                    >
                      <p className="font-mono">{ds.format}</p>
                      <p className="mt-0.5 text-[var(--color-muted)]">{ds.approx_size}</p>
                    </td>
                    <td data-label="Fuente" className="px-4 py-3.5 align-top font-mono text-[11px]">
                      {safeExternalUrl(ds.url) ? (
                        <a
                          href={safeExternalUrl(ds.url)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--color-accent)] hover:underline whitespace-nowrap"
                        >
                          <span>Abrir</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-[var(--color-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section
        id="recomendaciones-museos"
        aria-labelledby="recommendations-heading"
        data-testid="museums-faq-accordion"
        className="scroll-mt-20"
      >
        <h2 id="recommendations-heading" className="sr-only">
          9 recomendaciones técnicas para museos
        </h2>
        {RECOMMENDATION_CHAPTERS.map((chapter, chIdx) => (
          <div
            key={chapter.id}
            className={cn(
              `border-y border-black/10 py-14 sm:py-16 ${chapter.bgClass}`,
              chIdx > 0 && 'deferred-section'
            )}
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
                              className={`pb-5 text-sm leading-relaxed w-full md:w-3/4 lg:w-2/3 ${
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

      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-14">
        {leftPiece && rightPiece && (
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
                  <span>[ {tr.museums.comparatorEyebrow} ]</span>
                </p>
                <h2 id="comparator-heading" className="font-display text-3xl font-medium">
                  {tr.museums.comparatorTitle}
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-[var(--color-muted)]">
                {lang === 'en'
                  ? 'Pick two pieces from any institution (Rietberg, Cleveland, Birmingham, or MCHAP Santiago) to compare photography, ingestion pathway, and metadata gaps.'
                  : 'Elige dos piezas de cualquier institución (Rietberg, Cleveland, Birmingham o MCHAP Santiago) para comparar fotografía, vía de ingesta y brechas reales.'}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)]/70 p-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="select-left-museum"
                      className="block font-mono text-[10px] font-semibold uppercase text-[var(--color-muted)] mb-1"
                    >
                      Institución A
                    </label>
                    <select
                      id="select-left-museum"
                      value={leftMuseumId}
                      onChange={(e) => {
                        const nextM = e.target.value as MuseumId;
                        setLeftMuseumId(nextM);
                        const first = objectsByMuseum.get(nextM)?.[0];
                        if (first) setLeftPieceId(first.id);
                      }}
                      className="h-9 w-full rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-2.5 text-xs text-[var(--color-ink)]"
                    >
                      {availableMuseums.map((m) => (
                        <option key={m} value={m}>
                          {MUSEUM_META[m].shortName} ({objectsByMuseum.get(m)?.length ?? 0})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="select-left-piece"
                      className="block font-mono text-[10px] font-semibold uppercase text-[var(--color-muted)] mb-1"
                    >
                      Obra A
                    </label>
                    <select
                      id="select-left-piece"
                      data-testid="comparator-select-rietberg"
                      value={leftPiece.id}
                      onChange={(e) => setLeftPieceId(e.target.value)}
                      className="h-9 w-full rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-2.5 text-xs text-[var(--color-ink)]"
                    >
                      {leftList.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.title_es} ({o.culture})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 items-center pt-1">
                  <div className="overflow-hidden rounded-[7px] border border-[var(--color-border)]">
                    <ArtworkImage
                      src={leftPiece.image_thumb_400}
                      fullSrc={leftPiece.image_full}
                      fallbackSrc={leftPiece.image_fallback}
                      alt={leftPiece.title_es}
                      dominantTone={leftPiece.dominant_tone}
                      variant="card"
                      aspectClassName="aspect-[4/3]"
                    />
                  </div>
                  <div className="col-span-2 min-w-0 space-y-1">
                    <span className="inline-flex rounded-[4px] bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-accent)]">
                      {INGESTION_CHANNEL_LABELS[leftPiece.ingestion_channel ?? inferIngestionChannel(leftPiece.museum.id)]}
                    </span>
                    <p className="font-display text-base font-medium leading-snug text-[var(--color-ink)] line-clamp-2">
                      {leftPiece.title_es}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--color-muted)] truncate">
                      {leftPiece.museum.name} · INV. {leftPiece.inventory_number}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)]/70 p-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="select-right-museum"
                      className="block font-mono text-[10px] font-semibold uppercase text-[var(--color-muted)] mb-1"
                    >
                      Institución B
                    </label>
                    <select
                      id="select-right-museum"
                      value={rightMuseumId}
                      onChange={(e) => {
                        const nextM = e.target.value as MuseumId;
                        setRightMuseumId(nextM);
                        const first = objectsByMuseum.get(nextM)?.[0];
                        if (first) setRightPieceId(first.id);
                      }}
                      className="h-9 w-full rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-2.5 text-xs text-[var(--color-ink)]"
                    >
                      {availableMuseums.map((m) => (
                        <option key={m} value={m}>
                          {MUSEUM_META[m].shortName} ({objectsByMuseum.get(m)?.length ?? 0})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="select-right-piece"
                      className="block font-mono text-[10px] font-semibold uppercase text-[var(--color-muted)] mb-1"
                    >
                      Obra B
                    </label>
                    <select
                      id="select-right-piece"
                      data-testid="comparator-select-cleveland"
                      value={rightPiece.id}
                      onChange={(e) => setRightPieceId(e.target.value)}
                      className="h-9 w-full rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-2.5 text-xs text-[var(--color-ink)]"
                    >
                      {rightList.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.title_es} ({o.culture})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 items-center pt-1">
                  <div className="overflow-hidden rounded-[7px] border border-[var(--color-border)]">
                    <ArtworkImage
                      src={rightPiece.image_thumb_400}
                      fullSrc={rightPiece.image_full}
                      fallbackSrc={rightPiece.image_fallback}
                      alt={rightPiece.title_es}
                      dominantTone={rightPiece.dominant_tone}
                      variant="card"
                      aspectClassName="aspect-[4/3]"
                    />
                  </div>
                  <div className="col-span-2 min-w-0 space-y-1">
                    <span className="inline-flex rounded-[4px] bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-accent)]">
                      {INGESTION_CHANNEL_LABELS[rightPiece.ingestion_channel ?? inferIngestionChannel(rightPiece.museum.id)]}
                    </span>
                    <p className="font-display text-base font-medium leading-snug text-[var(--color-ink)] line-clamp-2">
                      {rightPiece.title_es}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--color-muted)] truncate">
                      {rightPiece.museum.name} · INV. {rightPiece.inventory_number}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby="comparator-heading"
              className="table-wrapper rounded-[8px] border border-[var(--color-border)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
            >
              <table className="responsive-data-table w-full min-w-[640px] text-left text-xs">
                <caption className="sr-only">
                  Comparación de metadatos entre {leftPiece.title_es} y {rightPiece.title_es}
                </caption>
                <thead>
                  <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface)] font-mono text-[11px] uppercase text-[var(--color-muted)]">
                    <th scope="col" className="w-36 px-3.5 py-2.5">Campo</th>
                    <th scope="col" className="px-3.5 py-2.5 text-[var(--color-ink)]">
                      {leftPiece.title_es}
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 text-[var(--color-ink)]">
                      {rightPiece.title_es}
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
                        data-label={leftPiece.title_es}
                        lang={
                          row.label === 'Título original' && leftPiece.title_original
                            ? leftPiece.title_original_lang
                            : undefined
                        }
                        className={cn(
                          'px-3.5 py-3 align-top leading-relaxed',
                          row.leftGap
                            ? 'bg-[#fef9c3] text-[#713f12] border-l-2 border-[#eab308]'
                            : 'text-[var(--color-ink-secondary)]'
                        )}
                      >
                        {row.left}
                      </td>
                      <td
                        data-label={rightPiece.title_es}
                        lang={
                          row.label === 'Título original' && rightPiece.title_original
                            ? rightPiece.title_original_lang
                            : undefined
                        }
                        className={cn(
                          'px-3.5 py-3 align-top leading-relaxed',
                          row.rightGap
                            ? 'bg-[#fef9c3] text-[#713f12] border-l-2 border-[#eab308]'
                            : 'text-[var(--color-ink-secondary)]'
                        )}
                      >
                        {row.right}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 font-mono text-xs">
              <Link
                to={`/object/${encodeURIComponent(leftPiece.id)}`}
                onClick={(e) => {
                  e.preventDefault();
                  runViewTransition(
                    () => navigate(`/object/${encodeURIComponent(leftPiece.id)}`),
                    'forward'
                  );
                }}
                className="inline-flex items-center gap-1.5 text-[var(--color-accent)] hover:underline"
              >
                <span>Abrir ficha {MUSEUM_META[leftPiece.museum.id]?.shortName ?? ''} ({leftPiece.inventory_number}) →</span>
              </Link>
              <Link
                to={`/object/${encodeURIComponent(rightPiece.id)}`}
                onClick={(e) => {
                  e.preventDefault();
                  runViewTransition(
                    () => navigate(`/object/${encodeURIComponent(rightPiece.id)}`),
                    'forward'
                  );
                }}
                className="inline-flex items-center gap-1.5 text-[var(--color-accent)] hover:underline"
              >
                <span>Abrir ficha {MUSEUM_META[rightPiece.museum.id]?.shortName ?? ''} ({rightPiece.inventory_number}) →</span>
              </Link>
            </div>
          </section>
        )}

        <section aria-labelledby="equivalence-heading" className="space-y-4">
          <div>
            <p className="font-mono-label text-[var(--color-muted)]">
              [ ARMONIZACIÓN MULTIMUSEO · 4 COLECCIONES INTEGRADAS + THE MET EVALUADO ]
            </p>
            <h2 id="equivalence-heading" className="mt-1 font-display text-3xl font-medium">
              Tabla de equivalencias de metadatos
            </h2>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="equivalence-heading"
            className="card-surface table-wrapper focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
          >
            <table className="responsive-data-table w-full min-w-[900px] text-left text-xs">
              <caption className="sr-only">
                Equivalencias de campos entre el esquema Amatohtli, Museum Rietberg, Cleveland Museum of Art, Birmingham Museum of Art, Museo Chileno de Arte Precolombino y The Metropolitan Museum of Art (fuente evaluada del Anexo)
              </caption>
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface)] font-mono text-[11px] uppercase text-[var(--color-muted)]">
                  <th scope="col" className="px-4 py-3">Campo Amatohtli</th>
                  <th scope="col" className="px-4 py-3">Museum Rietberg (Vía 3)</th>
                  <th scope="col" className="px-4 py-3">Cleveland (Vía 1)</th>
                  <th scope="col" className="px-4 py-3">Birmingham (Vía 2)</th>
                  <th scope="col" className="px-4 py-3">MCHAP Santiago (Vía 2)</th>
                  <th scope="col" className="px-4 py-3">The Met (evaluado)</th>
                  <th scope="col" className="px-4 py-3">Regla editorial</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {EQUIVALENCE_ROWS.map((row) => (
                  <tr key={row.amatohtli}>
                    <th scope="row" className="px-4 py-3.5 font-mono font-semibold text-[var(--color-ink)]">
                      {row.amatohtli}
                    </th>
                    <td data-label="Museum Rietberg (Vía 3)" className="px-4 py-3.5 text-[var(--color-ink-secondary)]">
                      {row.rietberg}
                    </td>
                    <td data-label="Cleveland (Vía 1)" className="px-4 py-3.5 text-[var(--color-ink-secondary)]">
                      {row.cleveland}
                    </td>
                    <td data-label="Birmingham (Vía 2)" className="px-4 py-3.5 text-[var(--color-ink-secondary)]">
                      {row.birmingham}
                    </td>
                    <td data-label="MCHAP Santiago (Vía 2)" className="px-4 py-3.5 text-[var(--color-ink-secondary)]">
                      {row.mchap}
                    </td>
                    <td data-label="The Met (evaluado)" className="px-4 py-3.5 text-[var(--color-ink-secondary)]">
                      {row.met}
                    </td>
                    <td data-label="Regla editorial" className="px-4 py-3.5 text-[var(--color-muted)]">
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

        <CollectionValidator />

        <MultiThemeShowcase />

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

        <section
          aria-labelledby="acerca-heading"
          data-testid="museums-acerca"
          className="border-t border-[var(--color-border)] pt-12 space-y-5"
        >
          <div className="space-y-1">
            <p className="font-mono-label text-[var(--color-muted)]">
              [ ACERCA DE · FUENTES DEL RETO ]
            </p>
            <h2 id="acerca-heading" className="mt-1 font-display text-3xl font-medium">
              Acerca de Amatohtli
            </h2>
          </div>

          <div className="max-w-3xl space-y-4 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
            <p>
              Amatohtli nació en el Hackatón Latinoamericano de Datos Abiertos CoAfina 2026
              (Reto 08), dentro de la campaña{' '}
              <span className="text-[var(--color-ink)]">Wiki Loves Collective Memories</span>{' '}
              del movimiento Wikimedia, a partir de un prototipo del hackatón BAM BUAP.
              Reúne objetos precolombinos de varios museos en una sola exploración, usando
              solo colecciones publicadas con licencias abiertas o en dominio público.
            </p>
            <p>Tiene tres propósitos:</p>
            <ol className="list-decimal space-y-2 pl-5">
              <li>
                Que las poblaciones de América Latina descubran y accedan a su propio
                patrimonio, aunque las piezas estén en museos de otros continentes.
              </li>
              <li>
                Sensibilizar a las instituciones del Norte Global sobre la{' '}
                <span className="text-[var(--color-ink)]">repatriación digital</span> de
                artefactos de contextos coloniales: publicar los datos y las fotos en
                abierto es una forma concreta de devolver acceso.
              </li>
              <li>
                Sensibilizar a las instituciones de América Latina sobre el valor de los
                datos abiertos y el conocimiento abierto para cuidar y difundir el
                patrimonio.
              </li>
            </ol>
            <p>
              Reto propuesto por Beat Estermann, también miembro del jurado. Equipo CoAfina
              2026: Roger Z. (coordinación), Yosue Morocho, Luis Diego, Anghelgg y Jorge
              Ortega (revisión de fuentes y datos abiertos).
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-xl font-medium text-[var(--color-ink)]">
              Fuentes y documentos del reto
            </h3>
            <ul className="grid gap-2 text-xs sm:grid-cols-2">
              {[
                {
                  label: 'Documento del reto «CoAfina 2026: Reto de Amatohtli»',
                  href: 'https://docs.google.com/document/d/1j3tZ9cQ2uQCjePdvnopcKzJEbNQBt5gBmCgrl-dJ3zU/edit?usp=sharing',
                },
                {
                  label: 'Anexo del reto (preselección de museos y propuesta de textiles)',
                  href: 'https://tinyurl.com/AnexoAma26',
                },
                {
                  label: 'Wiki Loves Collective Memories (Meta-Wiki)',
                  href: 'https://meta.wikimedia.org/wiki/Wiki_Loves_Collective_Memories',
                },
                {
                  label: 'Consulta de Wikidata de la colección Reinhart',
                  href: 'https://w.wiki/QwUw',
                },
                {
                  label: 'Atlas Textil — colección Leyenaar, Wereldmuseum',
                  href: 'https://atlas-textil.cultura.gob.mx/',
                },
                {
                  label: 'Código original del proyecto (GitHub: frontend y backend)',
                  href: 'https://github.com/BrandoLightx23/AMATOHTLI_FRONTEND',
                },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--color-accent)] hover:underline"
                  >
                    <span>{link.label}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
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