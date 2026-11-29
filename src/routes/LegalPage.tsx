import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Database,
  FileCheck2,
  HardDrive,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { AppLang } from '../../lib/i18n';
import { runViewTransition } from '../../lib/view-transition';
import { cn } from '../../lib/utils';
import { MUSEUM_IDS } from '../../lib/museums';

export type LegalSection = 'copyright' | 'privacy' | 'legal';

interface LegalTabDef {
  id: LegalSection;
  path: string;
  label: Record<AppLang, string>;
  shortDesc: Record<AppLang, string>;
}

const LEGAL_TABS: readonly LegalTabDef[] = [
  {
    id: 'copyright',
    path: '/derechos-de-autor',
    label: {
      es: 'Derechos de autor',
      en: 'Copyright & Licenses',
    },
    shortDesc: {
      es: 'Licencias de museos, código abierto y atribución',
      en: 'Museum licenses, open-source code, and attribution',
    },
  },
  {
    id: 'privacy',
    path: '/privacidad',
    label: {
      es: 'Política de privacidad',
      en: 'Privacy Policy',
    },
    shortDesc: {
      es: 'Cero rastreadores, almacenamiento local y uso de API',
      en: 'Zero trackers, local browser storage, and API data',
    },
  },
  {
    id: 'legal',
    path: '/aviso-legal',
    label: {
      es: 'Avisos legales',
      en: 'Legal Notices',
    },
    shortDesc: {
      es: 'Naturaleza del proyecto, independencia y términos de uso',
      en: 'Project scope, independence, and terms of use',
    },
  },
];

interface LegalBlock {
  id: string;
  tag: string;
  title: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
  callout?: string;
}

interface TableSpec {
  caption: string;
  headers: readonly string[];
  rows: readonly (readonly string[])[];
}

interface LegalSectionCopy {
  eyebrow: string;
  title: string;
  lead: string;
  updated: string;
  highlights: readonly string[];
  blocks: readonly LegalBlock[];
  table?: TableSpec;
  tablePositionAfterIndex?: number;
}

function getCopyrightCopy(lang: AppLang): LegalSectionCopy {
  if (lang === 'en') {
    return {
      eyebrow: 'COPYRIGHT & OPEN LICENSES',
      title: 'Copyright, Museum Licenses & Attribution',
      lead: 'Amatohtli integrates open cultural data without claiming ownership over pre-Columbian artworks, archival photographs, or Indigenous heritage.',
      updated: 'Last updated · 2026',
      highlights: ['Zero exclusive claims', '4 museums shown (MCHAP via Wikimedia Commons)', 'License and credit on every record'],
      tablePositionAfterIndex: 1,
      table: {
        caption: 'Licensing regime by custodial institution integrated into Amatohtli',
        headers: ['Custodial Museum', 'Ingestion Pathway', 'License', 'Usage & Attribution Conditions'],
        rows: [
          [
            'Museum Rietberg, Zürich (Reinhart Collection)',
            'Wikidata + Wikimedia Commons',
            'CC0 1.0 Universal',
            'Public domain worldwide. Citation of museum, inventory number, and curator credit recommended for academic rigor.',
          ],
          [
            'The Cleveland Museum of Art (Art of the Americas)',
            'Official Open Access API',
            'CC0 1.0 Universal',
            'Public domain via Open Access program (openaccess-api.clevelandart.org). Direct catalog permalinks preserved.',
          ],
          [
            'Birmingham Museum of Art',
            'Wikimedia Commons',
            'CC BY 3.0 / CC0',
            'Works under CC BY 3.0 require explicit credit to Birmingham Museum of Art and the photographer (e.g., Sean Pathasema) as listed on Wikimedia Commons.',
          ],
          [
            'Museo Chileno de Arte Precolombino (MCHAP, Santiago)',
            'Wikimedia Commons (15 records via the project API)',
            'CC BY-SA 3.0 / 4.0 (per Commons record)',
            'Requires attribution to the photographer credited on Commons; CC BY-SA requires derivative works to be distributed under the same ShareAlike license.',
          ],
        ],
      },
      blocks: [
        {
          id: 'platform-code',
          tag: '01 · PLATFORM CODE & DESIGN',
          title: 'Open-source software vs. museum heritage',
          paragraphs: [
            'Amatohtli is an open cultural and educational web platform developed for CoAfina 2026 (Challenge 08). Its source code is public on GitHub, and its interface harmonizes public metadata from partner repositories.',
            'Amatohtli does NOT claim copyright, exclusivity, or commercial rights over the digitized pre-Columbian pieces or the institutional photography displayed on the platform.',
          ],
        },
        {
          id: 'museum-licenses',
          tag: '02 · CUSTODIAL LICENSES',
          title: `Licenses by custodial institution (${MUSEUM_IDS.length} museums)`,
          paragraphs: [
            'Each artwork preserves its custodial museum credit line, inventory number, source URL, and individual license field directly from the originating catalog or Wikimedia Commons record.',
          ],
          callout:
            'Always check the specific license field shown on each artwork sheet before republishing photographs, especially for CC BY 3.0 (Birmingham) and CC BY-SA 3.0 / 4.0 (MCHAP) works.',
        },
        {
          id: 'exports-citations',
          tag: '03 · EXPORTS & CITATIONS',
          title: 'Downloads and citations',
          paragraphs: [
            'The downloads offered by the museum validator on /museums (harmonized JSON and a .md report) keep the per-record license, credits, inventory_number and source_url that the museum supplied. Each object page shows its license, credit line and permanent catalog link.',
            'Harmonized Spanish/English descriptions and comparative curation notes in Amatohtli may be cited for educational and research purposes alongside attribution to the custodial institution.',
          ],
        },
        {
          id: 'community-heritage',
          tag: '04 · PLURAL VOICES & CULTURAL RIGHTS',
          title: 'Community contributions and Indigenous moral rights',
          paragraphs: [
            'This version has no public channel for community contributions yet ("Voces Plurales" is not part of this release). When it exists, contributions will be published with explicit credit to the person or collective that sends them.',
            'Amatohtli recognizes the collective cultural, historical, and moral rights of Indigenous peoples over their ancestral heritage, languages, and iconography, beyond conventional Western copyright boundaries.',
          ],
        },
        {
          id: 'notice-takedown',
          tag: '05 · CORRECTIONS & NOTICE/TAKEDOWN',
          title: 'Attribution fixes or sensitive-content removal requests',
          paragraphs: [
            'If you identify an inaccurate credit line, mismatched license tag, broken custodial attribution, or culturally sensitive material requiring review or removal, report the exact artwork identifier (id and inventory number) via the project repository or the contextual review note on the artwork sheet so curators can correct or remove it promptly.',
          ],
        },
      ],
    };
  }

  return {
    eyebrow: 'DERECHOS DE AUTOR Y LICENCIAS ABIERTAS',
    title: 'Derechos de autor, licencias y atribución museística',
    lead: 'Amatohtli articula datos culturales abiertos sin reclamar propiedad ni exclusividad sobre las piezas precolombinas, fotografías institucionales o saberes originarios.',
    updated: 'Última actualización · 2026',
    highlights: ['Sin apropiación patrimonial', `${MUSEUM_IDS.length} museos (MCHAP vía Wikimedia Commons)`, 'Licencia y crédito en cada ficha'],
    tablePositionAfterIndex: 1,
    table: {
      caption: 'Régimen de licencias por institución custodia integrada en Amatohtli',
      headers: ['Institución custodia', 'Vía de ingesta', 'Licencia', 'Condiciones de uso y atribución'],
      rows: [
        [
          'Museum Rietberg, Zürich (Col. Anne-Marie y Caspar Reinhart)',
          'Wikidata + Wikimedia Commons',
          'CC0 1.0 Universal',
          'Dominio público mundial. Se conserva y recomienda citar museo, número de inventario y línea de crédito.',
        ],
        [
          'The Cleveland Museum of Art (Art of the Americas)',
          'API Open Access oficial',
          'CC0 1.0 Universal',
          'Dominio público mediante su programa Open Access (openaccess-api.clevelandart.org) con enlaces permanentes al catálogo.',
        ],
        [
          'Birmingham Museum of Art',
          'Wikimedia Commons',
          'CC BY 3.0 / CC0',
          'Las fotografías bajo CC BY 3.0 exigen atribución explícita al Birmingham Museum of Art y a la autoría fotográfica (p. ej., Sean Pathasema) indicada en Wikimedia Commons.',
        ],
        [
          'Museo Chileno de Arte Precolombino (MCHAP, Santiago)',
          'Wikimedia Commons (15 fichas vía la API del proyecto)',
          'CC BY-SA 3.0 / 4.0 (según ficha Commons)',
          'Requiere atribuir a la autoría fotográfica indicada en Commons; CC BY-SA exige además compartir cualquier obra derivada bajo la misma licencia.',
        ],
      ],
    },
    blocks: [
      {
        id: 'platform-code',
        tag: '01 · CÓDIGO Y ARQUITECTURA',
        title: 'Propiedad del software frente al patrimonio museístico',
        paragraphs: [
          'Amatohtli es una plataforma educativa, cultural y de código abierto desarrollada para CoAfina 2026 (Reto 08). Su código es público en GitHub y la interfaz web armoniza registros culturales públicos.',
          'Amatohtli NO reclama derechos de autor, titularidad ni derechos exclusivos de explotación sobre ninguna obra precolombina ni sobre las fotografías custodiadas por los museos participantes.',
        ],
      },
      {
        id: 'museum-licenses',
        tag: '02 · LICENCIAS POR MUSEO',
        title: `Licencias de las obras y fotografías (${MUSEUM_IDS.length} instituciones)`,
        paragraphs: [
          'Cada pieza exhibida conserva intactos su línea de crédito institucional, número de inventario, enlace permanente a la ficha de origen y el campo específico de licencia declarado por el museo o por Wikimedia Commons.',
        ],
        callout:
          'Verifica siempre la licencia individual visible en cada ficha antes de reutilizar imágenes en publicaciones externas, en especial en obras CC BY 3.0 (Birmingham) y CC BY-SA 3.0 / 4.0 (MCHAP).',
      },
      {
        id: 'exports-citations',
        tag: '03 · EXPORTACIONES Y CITAS',
        title: 'Descargas y citas',
        paragraphs: [
          'Las descargas del validador de museos en /museums (JSON armonizado e informe .md) conservan la licencia, el crédito, el número de inventario y el enlace de origen que entregó el museo. Cada ficha muestra su licencia, su línea de crédito y el enlace permanente al catálogo.',
          'Las notas editoriales comparativas y traducciones curatoriales generadas por Amatohtli pueden citarse con fines educativos y de investigación junto con el crédito al museo custodio.',
        ],
      },
      {
        id: 'community-heritage',
        tag: '04 · VOCES PLURALES Y DERECHOS COLECTIVOS',
        title: 'Aportes comunitarios y derechos culturales originarios',
        paragraphs: [
          'Esta versión aún no tiene un canal público de aportes comunitarios («Voces Plurales» queda fuera de esta entrega). Cuando exista, cada aporte se publicará con crédito explícito a la persona o colectivo que lo envíe.',
          'Se reconocen de forma expresa los derechos morales, culturales y colectivos de los pueblos y comunidades originarias sobre su patrimonio material, simbólico y lingüístico.',
        ],
      },
      {
        id: 'notice-takedown',
        tag: '05 · CORRECCIONES Y RETIRO',
        title: 'Solicitud de ajuste de atribución o retiro de material sensible',
        paragraphs: [
          'Si detectas un error de autoría, una etiqueta de licencia imprecisa o la presencia de material culturalmente sensible que amerite revisión o retiro, puedes notificarlo indicando el identificador de la pieza (id y número de inventario) mediante el repositorio oficial del proyecto o a través de una nota de revisión en la ficha correspondiente.',
        ],
      },
    ],
  };
}

function getPrivacyCopy(lang: AppLang): LegalSectionCopy {
  if (lang === 'en') {
    return {
      eyebrow: 'PRIVACY POLICY',
      title: 'Privacy, Local Storage & Technical Data Practices',
      lead: 'Amatohtli works without user accounts, tracking cookies, third-party analytics, or external AI providers. Almost everything runs directly in your browser.',
      updated: 'Last updated · 2026',
      highlights: ['No accounts or cookies', 'No third-party analytics', 'No external AI services'],
      tablePositionAfterIndex: 2,
      table: {
        caption: 'Exact browser storage keys used by Amatohtli',
        headers: ['Storage Key / Cache', 'Mechanism', 'Purpose & Retention'],
        rows: [
          ['amatohtli-lang', 'localStorage', 'Saves selected UI language (es / en).'],
          ['amatohtli_room_mode_v5', 'localStorage', 'Saves visual room mode (Jade by default; Día / Noche / Terracota / Neutro / Archivo).'],
          ['amatohtli_saved_v1', 'localStorage', 'Stores IDs of artworks bookmarked locally by the visitor.'],
          ['amatohtli_passport_v1', 'localStorage', 'Stores cultural passport stamps and explored regions.'],
          ['amatohtli_custom_galleries_v4', 'localStorage', 'Stores user-created personal galleries locally in the browser.'],
          ['amatohtli_explorer_badge_v8', 'localStorage', 'Remembers the Explorer badge earned in the Expedition.'],
          ['amatohtli_tour_dismissed_v1', 'localStorage', 'Remembers that you closed the welcome tour.'],
          ['amatohtli_recents_v1', 'sessionStorage', 'Last 5 artworks viewed in the active browser tab session.'],
          [
            'amatohtli:v5:doorState & amatohtli_door_entered_v1',
            'sessionStorage',
            'Remembers entrance door animation state during the current session.',
          ],
        ],
      },
      blocks: [
        {
          id: 'no-tracking',
          tag: '01 · ZERO TRACKING',
          title: 'No sign-up, no tracking cookies, and no behavioral analytics',
          paragraphs: [
            'Amatohtli does not require accounts, email addresses, or passwords. We do not set advertising cookies, cross-site trackers, fingerprinting scripts, or third-party analytics such as Google Analytics or social pixels.',
          ],
        },
        {
          id: 'local-tools',
          tag: '02 · ON-DEVICE PROCESSING',
          title: 'Local curatorial guide, browser voice and museum validator',
          paragraphs: [
            'The curatorial guide (inside the Ctrl+K search) is a deterministic engine that matches your question against the catalog already loaded in your browser; questions are never sent to external AI providers.',
            'Audio narration ("Listen to card") uses your browser’s built-in Web Speech API; depending on the voice your browser picks, the browser itself may generate it on its own servers. Amatohtli sends nothing. Likewise, the CSV/JSON museum validator (/museums#validador-museos, up to 2 MB) parses files strictly in browser memory via FileReader and never uploads them to any server.',
          ],
        },
        {
          id: 'browser-storage',
          tag: '03 · BROWSER STORAGE',
          title: 'Exact keys stored on your device and how to clear them',
          paragraphs: [
            'To remember your visual preferences, saved objects, custom galleries, and cultural passport progress without requiring an account, the web app writes only the local browser keys listed below.',
          ],
          callout:
            'You remain in full control: you can clear all localStorage and sessionStorage keys at any time from your browser’s site-data settings.',
        },
        {
          id: 'server-submissions',
          tag: '04 · VOLUNTARY API SUBMISSIONS',
          title: 'What leaves your browser',
          paragraphs: [
            'This version sends no personal data. The browser only requests the public catalog from the project API (read-only GET requests) and the images from the open hosts listed below.',
          ],
        },
        {
          id: 'third-parties',
          tag: '05 · THIRD-PARTY REQUESTS',
          title: 'External fonts, open image hosts, and outbound museum links',
          paragraphs: [
            'To render typography and archival photography, the browser connects only to necessary technical providers:',
          ],
          bullets: [
            'Google Fonts (fonts.googleapis.com, fonts.gstatic.com) for Newsreader, Plus Jakarta Sans, and IBM Plex Mono typefaces.',
            'Open cultural image hosts (upload.wikimedia.org, commons.wikimedia.org, openaccess-cdn.clevelandart.org), loaded directly by the browser.',
            'External links to custodial museums and Wikidata open in a new tab with rel="noopener noreferrer" and strict http:/https: protocol checks, and are governed by each institution’s privacy policy.',
          ],
        },
      ],
    };
  }

  return {
    eyebrow: 'POLÍTICA DE PRIVACIDAD',
    title: 'Privacidad, almacenamiento local y tratamiento de datos',
    lead: 'Amatohtli funciona sin cuentas de usuario, sin cookies de rastreo, sin analítica de terceros y sin enviar consultas a inteligencias artificiales externas.',
    updated: 'Última actualización · 2026',
    highlights: ['Sin cuentas ni cookies', 'Cero rastreadores o Analytics', 'Sin servicios externos de IA'],
    tablePositionAfterIndex: 2,
    table: {
      caption: 'Claves exactas de almacenamiento del navegador que usa Amatohtli',
      headers: ['Clave / Caché', 'Mecanismo', 'Finalidad y permanencia'],
      rows: [
        ['amatohtli-lang', 'localStorage', 'Guarda la preferencia de idioma de interfaz (es / en).'],
        ['amatohtli_room_mode_v5', 'localStorage', 'Guarda el modo visual de sala (Jade por defecto; Día / Noche / Terracota / Neutro / Archivo).'],
        ['amatohtli_saved_v1', 'localStorage', 'Conserva las obras marcadas como guardadas por el visitante.'],
        ['amatohtli_passport_v1', 'localStorage', 'Registra sellos y regiones recorridas del pasaporte cultural.'],
        ['amatohtli_custom_galleries_v4', 'localStorage', 'Almacena galerías personalizadas creadas localmente en el navegador.'],
        ['amatohtli_explorer_badge_v8', 'localStorage', 'Recuerda la insignia de Explorador ganada en la Expedición.'],
        ['amatohtli_tour_dismissed_v1', 'localStorage', 'Recuerda que cerraste el recorrido de bienvenida.'],
        ['amatohtli_recents_v1', 'sessionStorage', 'Últimas 5 obras consultadas durante la sesión activa de navegación.'],
        [
          'amatohtli:v5:doorState y amatohtli_door_entered_v1',
          'sessionStorage',
          'Recuerdan el estado de apertura de la puerta de bienvenida en la sesión actual.',
        ],
      ],
    },
    blocks: [
      {
        id: 'no-tracking',
        tag: '01 · CERO RASTREO',
        title: 'Sin registro, sin cookies publicitarias y sin analítica externa',
        paragraphs: [
          'Amatohtli no solicita registro, correo electrónico ni contraseñas para explorar el archivo, jugar en Expedición o descargar datasets abiertos. Tampoco instala cookies de seguimiento, píxeles publicitarios ni herramientas de analítica como Google Analytics.',
        ],
      },
      {
        id: 'local-tools',
        tag: '02 · PROCESAMIENTO LOCAL',
        title: 'Guía curatorial 100 % local, voz en navegador y validador sin subida',
        paragraphs: [
          'La guía curatorial (dentro del buscador Ctrl+K) es un motor determinista que busca coincidencias en el catálogo ya cargado en tu navegador; ninguna pregunta se envía a proveedores externos de inteligencia artificial.',
          'La lectura en voz alta usa la Web Speech API de tu navegador; según la voz que elija, el propio navegador puede generarla en sus servidores. Amatohtli no envía nada. Asimismo, el validador de colecciones CSV/JSON (/museums#validador-museos, límite de 2 MB) procesa los archivos únicamente en la memoria del navegador mediante FileReader y nunca los envía al servidor.',
        ],
      },
      {
        id: 'browser-storage',
        tag: '03 · ALMACENAMIENTO DEL NAVEGADOR',
        title: 'Claves exactas en tu dispositivo y control total de borrado',
        paragraphs: [
          'Para conservar tus preferencias visuales, colecciones personales y avance del pasaporte cultural sin crear cuentas, la aplicación web únicamente utiliza las claves detalladas en la tabla inferior.',
        ],
        callout:
          'Puedes eliminar por completo todas las claves de localStorage y sessionStorage en cualquier momento desde la configuración de privacidad o datos del sitio de tu navegador.',
      },
      {
        id: 'server-submissions',
        tag: '04 · DATOS ENVIADOS AL SERVIDOR',
        title: 'Qué sale de tu navegador',
        paragraphs: [
          'Esta versión no envía datos personales. El navegador solo pide el catálogo público a la API del proyecto (consultas GET de lectura) y las imágenes a los servidores abiertos de la lista siguiente.',
        ],
      },
      {
        id: 'third-parties',
        tag: '05 · CONEXIONES A TERCEROS',
        title: 'Tipografías, repositorios de imágenes y enlaces externos',
        paragraphs: [
          'Al navegar por el sitio se realizan únicamente las solicitudes técnicas indispensables para cargar fuentes tipográficas y fotografía museística:',
          ],
        bullets: [
          'Google Fonts (fonts.googleapis.com y fonts.gstatic.com) para cargar las familias Newsreader, Plus Jakarta Sans e IBM Plex Mono.',
          'Servidores de imágenes abiertas (upload.wikimedia.org, commons.wikimedia.org, openaccess-cdn.clevelandart.org), que el navegador carga directamente.',
          'Los enlaces salientes hacia museos y Wikidata se abren en nueva pestaña con rel="noopener noreferrer" y validación estricta http:/https:, rigiéndose por la política de privacidad de cada entidad externa.',
        ],
      },
    ],
  };
}

function getLegalCopy(lang: AppLang): LegalSectionCopy {
  if (lang === 'en') {
    return {
      eyebrow: 'LEGAL NOTICES & TERMS OF USE',
      title: 'Legal Notices, Institutional Independence & Terms of Use',
      lead: 'Operational conditions, non-affiliation statement, anti-looting heritage safeguards, and service disclaimers governing the Amatohtli web platform.',
      updated: 'Last updated · 2026',
      highlights: ['Non-profit open project', 'No museum affiliation', 'Anti-looting coordinates rule'],
      blocks: [
        {
          id: 'project-nature',
          tag: '01 · PROJECT IDENTITY',
          title: 'Non-profit academic and cultural nature',
          paragraphs: [
            'Amatohtli is an open-source, non-commercial cultural and research initiative created for CoAfina 2026 (Challenge 08). Its purpose is to facilitate unified access, chronological comparability, and transparent documentation of pre-Columbian American heritage held in international open collections.',
          ],
        },
        {
          id: 'non-affiliation',
          tag: '02 · INDEPENDENCE',
          title: 'No official affiliation or institutional representation',
          paragraphs: [
            'Amatohtli operates as an independent open cultural data aggregator. It has NO official affiliation, institutional endorsement, partnership contract, or legal representation on behalf of Museum Rietberg (Zürich), The Cleveland Museum of Art, Birmingham Museum of Art, or Museo Chileno de Arte Precolombino (MCHAP).',
            'All institutional names, catalog URLs, and official collection designations remain the property of their respective custodians.',
          ],
        },
        {
          id: 'documentary-accuracy',
          tag: '03 · DOCUMENTARY RIGOR & HERITAGE ETHICS',
          title: 'Transparent omissions, signed chronology, and anti-looting protection',
          paragraphs: [
            'Catalog fields harmonized from German, English, and Spanish sources preserve original titles (title_original), normalize dates into signed integer years (BCE/CE), and explicitly surface missing or corrected fields with visible verification stamps ([ SIN REGISTRO ], [ CORREGIDO ], [ INCOMPLETO ]).',
            'To prevent archaeological looting, Amatohtli deliberately omits precise excavation coordinates and displays broad cultural areas and regions only. Non-American objects identified during data audits (such as Central African Kuba Cup inv. 2025.336) are excluded from the active catalog.',
          ],
          callout:
            'Always verify critical scholarly facts against the primary custodial record via the permanent source_url or wikidata_qid linked on each artwork page.',
        },
        {
          id: 'acceptable-use',
          tag: '04 · ACCEPTABLE USE',
          title: 'Permitted research use and API rate stewardship',
          paragraphs: [
            'Visitors, educators, students, and cultural institutions are welcome to browse, cite, export datasets, and validate catalog readiness using the platform.',
            'Automated bulk scraping designed to circumvent rate limits or attempts to overload the project API are prohibited.',
          ],
        },
        {
          id: 'community-external-liability',
          tag: '05 · COMMUNITY NOTES & EXTERNAL LINKS',
          title: 'Responsibility for user contributions and third-party sites',
          paragraphs: [
            'Contributors submitting notes through "Voces Plurales" are responsible for the accuracy, lawfulness, and cultural respect of their submissions, and must avoid publishing confidential personal data or defamatory material.',
            'Outbound URLs are validated strictly for http:/https: protocols to prevent unsafe schemes, but Amatohtli cannot guarantee the uptime, accuracy, or security of external museum or Wikimedia domains.',
          ],
        },
        {
          id: 'availability-warranty',
          tag: '06 · AVAILABILITY & DISCLAIMER',
          title: 'Service provided "as is" with offline snapshot resilience',
          paragraphs: [
            'Amatohtli is provided on an "as is" and "as available" basis for educational, cultural, and research use, without express or implied warranties of uninterrupted uptime or completeness.',
            'When the live database API is temporarily unreachable, the interface automatically falls back to a curated local snapshot so essential exploration remains available.',
          ],
        },
      ],
    };
  }

  return {
    eyebrow: 'AVISOS LEGALES Y TÉRMINOS DE USO',
    title: 'Avisos legales, independencia institucional y condiciones de uso',
    lead: 'Marco operativo, deslinde de afiliación institucional, criterios éticos contra el saqueo arqueológico y condiciones de uso de Amatohtli.',
    updated: 'Última actualización · 2026',
    highlights: ['Proyecto abierto sin lucro', 'Sin afiliación oficial con museos', 'Cero coordenadas de excavación'],
    blocks: [
      {
        id: 'project-nature',
        tag: '01 · NATURALEZA DEL PROYECTO',
        title: 'Plataforma cultural y académica sin fines de lucro',
        paragraphs: [
          'Amatohtli es un proyecto cultural, educativo y de código abierto desarrollado en el marco de CoAfina 2026 (Reto 08). Su finalidad es acercar el estudio comparado del arte precolombino americano mediante metadatos abiertos, cronología transparente y preservación de enlaces permanentes de catálogo.',
        ],
      },
      {
        id: 'non-affiliation',
        tag: '02 · INDEPENDENCIA INSTITUCIONAL',
        title: 'Ausencia de afiliación oficial o representación legal',
        paragraphs: [
          'Amatohtli actúa como agregador independiente de repositorios culturales abiertos y NO mantiene afiliación oficial, patrocinio comercial ni representación legal de Museum Rietberg (Zúrich), The Cleveland Museum of Art, Birmingham Museum of Art ni del Museo Chileno de Arte Precolombino (MCHAP).',
          'Las denominaciones institucionales, identificadores de inventario y catálogos originales pertenecen íntegramente a cada museo custodio.',
        ],
      },
      {
        id: 'documentary-accuracy',
        tag: '03 · RIGOR DOCUMENTAL Y ÉTICA PATRIMONIAL',
        title: 'Sellos de transparencia, cronología con signo y prevención del saqueo',
        paragraphs: [
          'Los registros provenientes de fuentes en alemán, inglés y español conservan su título original (title_original), normalizan rangos históricos con enteros con signo (a. C. / d. C.) y exponen con claridad los campos ausentes o normalizados mediante sellos visibles ([ SIN REGISTRO ], [ CORREGIDO ], [ INCOMPLETO ]).',
          'Por ética arqueológica, se omiten deliberadamente coordenadas exactas de yacimientos o excavación —mostrando solo grandes regiones culturales— para no facilitar el saqueo patrimonial. Asimismo, las piezas ajenas al ámbito americano detectadas durante auditorías (como la Copa Kuba de África Central, inv. 2025.336) permanecen excluidas del catálogo activo.',
        ],
        callout:
          'Para investigaciones académicas formales, contrasta siempre los datos con la ficha primaria enlazada mediante source_url o wikidata_qid.',
      },
      {
        id: 'acceptable-use',
        tag: '04 · USO ACEPTABLE',
        title: 'Uso educativo, descarga abierta y cuidado de la API',
        paragraphs: [
          'Se autoriza el uso de la plataforma, sus herramientas lúdicas, el validador institucional y las descargas abiertas con fines de divulgación, docencia, estudio y reutilización respetando la licencia particular de cada obra.',
          'Queda prohibido el uso automatizado abusivo que exceda o intente evadir los límites de tráfico de la API, así como cualquier intento de manipulación de envíos comunitarios o del proxy de imágenes.',
        ],
      },
      {
        id: 'community-external-liability',
        tag: '05 · APORTES Y ENLACES EXTERNOS',
        title: 'Responsabilidad sobre participaciones y sitios de terceros',
        paragraphs: [
          'Cada visitante que envíe información en «Voces Plurales» asume la responsabilidad sobre la veracidad, licitud y respeto cultural de sus textos, obligándose a no publicar datos confidenciales ni contenido ofensivo.',
          'Todos los enlaces salientes se validan técnicamente bajo protocolos seguros http:/https:, pero Amatohtli no controla ni responde por la disponibilidad, exactitud o cambios futuros en sitios web externos.',
        ],
      },
      {
        id: 'availability-warranty',
        tag: '06 · DISPONIBILIDAD Y EXENCIÓN',
        title: 'Servicio «tal cual» y continuidad mediante respaldo curado',
        paragraphs: [
          'La plataforma se ofrece «tal cual» (as is), sin garantías expresas o implícitas de disponibilidad ininterrumpida ni exhaustividad absoluta de los registros históricos.',
          'Cuando el servicio remoto de base de datos no esté accesible temporalmente, la aplicación activa de forma automática un respaldo curado local para preservar la consulta básica.',
        ],
      },
    ],
  };
}

function getSectionCopy(section: LegalSection, lang: AppLang): LegalSectionCopy {
  if (section === 'copyright') return getCopyrightCopy(lang);
  if (section === 'privacy') return getPrivacyCopy(lang);
  return getLegalCopy(lang);
}

function getSectionIcon(section: LegalSection) {
  if (section === 'copyright') return Scale;
  if (section === 'privacy') return ShieldCheck;
  return FileCheck2;
}

function LegalDataTable({ table }: { table: TableSpec }) {
  return (
    <div className="card-surface table-wrapper focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]">
      <table className="w-full min-w-[620px] border-collapse text-left text-xs sm:text-sm">
        <caption className="border-b border-[var(--color-border)] bg-[var(--color-surface)]/55 px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-muted)]">
          {table.caption}
        </caption>
        <thead>
          <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface)]/40">
            {table.headers.map((header) => (
              <th
                key={header}
                scope="col"
                className="px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--color-ink)]"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]/80">
          {table.rows.map((row) => (
            <tr key={row[0]} className="align-top hover:bg-[var(--color-surface)]/25">
              {row.map((cell, cellIdx) => (
                <td
                  key={`${row[0]}-${cellIdx}`}
                  className={cn(
                    'px-4 py-3 leading-relaxed',
                    cellIdx === 0
                      ? 'font-mono text-[12px] font-medium text-[var(--color-ink)]'
                      : 'text-[var(--color-ink-secondary)]'
                  )}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LegalPage({ section }: { section: LegalSection }) {
  const { lang } = useLanguage();
  const navigate = useNavigate();

  const copy = getSectionCopy(section, lang);
  const SectionIcon = getSectionIcon(section);
  const activeTab = LEGAL_TABS.find((t) => t.id === section) ?? LEGAL_TABS[0];

  // T-057: el título de la pestaña lo fija AppShell por ruta e idioma (lib/route-titles.ts).

  return (
    <div data-testid={`legal-page-${section}`} className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/home"
          onClick={(e) => {
            e.preventDefault();
            runViewTransition(() => navigate('/home'), 'back');
          }}
          className="inline-flex items-center gap-2 font-mono text-xs text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{lang === 'en' ? 'Back to Amatohtli' : 'Volver a Amatohtli'}</span>
        </Link>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1 font-mono text-[11px] text-[var(--color-muted)]">
          <HardDrive className="h-3 w-3 text-[var(--color-accent)]" aria-hidden="true" />
          <span>{copy.updated}</span>
        </span>
      </div>

      <header className="card-surface p-6 sm:p-8 space-y-5">
        <div className="space-y-2.5">
          <p className="inline-flex items-center gap-2 font-mono-label text-[var(--color-accent)]">
            <SectionIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>[ {copy.eyebrow} ]</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-[var(--color-ink)]">
            {copy.title}
          </h1>
          <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-[var(--color-ink-secondary)]">
            {copy.lead}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {copy.highlights.map((chip) => (
            <span
              key={chip}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-2.5 py-1 font-mono text-[11px] text-[var(--color-ink-secondary)]"
            >
              <Sparkles className="h-3 w-3 text-[var(--color-accent)]" aria-hidden="true" />
              <span>{chip}</span>
            </span>
          ))}
        </div>

        <nav
          aria-label={lang === 'en' ? 'Legal documents navigation' : 'Navegación de documentos legales'}
          className="grid grid-cols-1 gap-2 border-t border-[var(--color-border)] pt-4 sm:grid-cols-3"
        >
          {LEGAL_TABS.map((tab) => {
            const isActive = tab.id === section;
            const TabIcon = getSectionIcon(tab.id);
            return (
              <Link
                key={tab.id}
                to={tab.path}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  if (!isActive) {
                    runViewTransition(() => navigate(tab.path), 'forward');
                  }
                }}
                className={cn(
                  'pressable flex flex-col gap-1 rounded-[8px] border px-3.5 py-2.5 transition-colors',
                  isActive
                    ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)]/55 text-[var(--color-ink)]'
                    : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-ink-secondary)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]'
                )}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ink)]">
                  <TabIcon
                    className={cn(
                      'h-3.5 w-3.5 shrink-0',
                      isActive ? 'text-[var(--color-accent)]' : 'text-[var(--color-muted)]'
                    )}
                    aria-hidden="true"
                  />
                  <span>{tab.label[lang]}</span>
                </span>
                <span className="text-[11px] leading-snug text-[var(--color-muted)]">
                  {tab.shortDesc[lang]}
                </span>
              </Link>
            );
          })}
        </nav>
      </header>

      <div className="space-y-5">
        {copy.blocks.map((block, idx) => (
          <div key={block.id} className="space-y-5">
            <section
              aria-labelledby={`legal-heading-${section}-${block.id}`}
              className="card-surface p-6 sm:p-7 space-y-3"
            >
              <p className="font-mono-label text-[var(--color-accent)]">[ {block.tag} ]</p>
              <h2
                id={`legal-heading-${section}-${block.id}`}
                className="font-display text-2xl font-medium text-[var(--color-ink)]"
              >
                {block.title}
              </h2>

              <div className="space-y-3 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                {block.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>

              {block.bullets && block.bullets.length > 0 && (
                <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                  {block.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}

              {block.callout && (
                <div className="rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-surface)]/65 px-4 py-3 text-xs leading-relaxed text-[var(--color-ink)]">
                  {block.callout}
                </div>
              )}
            </section>

            {copy.table && copy.tablePositionAfterIndex === idx && (
              <LegalDataTable table={copy.table} />
            )}
          </div>
        ))}
      </div>

      <section
        aria-label={lang === 'en' ? 'Related catalog tools' : 'Accesos relacionados del catálogo'}
        className="card-surface flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 font-mono-label text-[var(--color-muted)]">
            <Database className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
            <span>{lang === 'en' ? 'TRANSPARENT ARCHIVE' : 'ARCHIVO TRANSPARENTE'}</span>
          </p>
          <p className="text-xs sm:text-sm text-[var(--color-ink-secondary)]">
            {lang === 'en'
              ? 'See the open data sources, the metadata equivalences and the client-side museum validator.'
              : 'Consulta los datasets abiertos, esquemas de atribución por museo y el validador local.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/collection"
            onClick={(e) => {
              e.preventDefault();
              runViewTransition(() => navigate('/collection'), 'forward');
            }}
            className="pressable inline-flex items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink)]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'en' ? 'Explore collection' : 'Explorar colección'}</span>
          </Link>
          <Link
            to="/museums"
            onClick={(e) => {
              e.preventDefault();
              runViewTransition(() => navigate('/museums'), 'forward');
            }}
            className="pressable inline-flex items-center gap-1.5 rounded-[7px] bg-[var(--color-primary)] px-3.5 py-2 text-xs font-medium text-[var(--color-canvas)] hover:bg-[var(--color-primary-hover)]"
          >
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'en' ? 'For Museums & API' : 'Para los museos y API'}</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
