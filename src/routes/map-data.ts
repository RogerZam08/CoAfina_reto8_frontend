import { normalizeText } from '../../lib/collection';
import {
  MUSEUM_META,
  inferIngestionChannel,
  isMacroRegion,
  type ArtworkObject,
  type ArtworkRegion,
  type IngestionChannel,
  type MuseumId,
  type RegionName,
} from '../../lib/schema';

export const MAP_VIEWBOX = {
  width: 820,
  height: 740,
} as const;

/**
 * Simplified Natural Earth 1:110m land outlines for the Americas
 * (ne_110m_land.geojson, projected to equirectangular lon [-122, -30] -> x [24, 648],
 * lat [35, -57] -> y [24, 706], Douglas-Peucker simplified at 1.3 px).
 * Includes North/Central/South America mainland, Cuba, Hispaniola, Jamaica,
 * Puerto Rico, Trinidad, Bahamas, Tierra del Fuego, and Falklands.
 */
export const AMERICAS_LAND_PATHS: readonly string[] = [
  // Tierra del Fuego
  'M410.3,688.9L407.2,692.7L400.8,693L397.3,690.4L395.1,693.4L389.3,695.7L381.9,694.9L377,692.6L369.9,691.6L361.3,687.4L354.4,683.4L345.1,675.1L350.7,676.7L360.2,681.7L369.2,684.3L372.7,680.9L374.9,675.8L381.1,672.8L386,673.7L388.6,677.1L392,682.6L400.8,687.1Z',
  // Falklands / Malvinas
  'M457.7,668.2L448.6,670.4L445.5,667.8L439.8,671.2L436.4,667.8L444.5,663.4L450.3,665.2L454.4,662.3L459.8,665.6Z',
  // Trinidad
  'M431.3,208.7L433.3,206.6L433.1,203.7L437,202.7L438.5,203L438.2,208.5L432.5,209.3Z',
  // Puerto Rico
  'M399.8,150.2L395.8,150.4L395.4,147.2L396.4,146.2L401.9,146.2L405.4,146.9L406.6,148.3L404.9,150.2Z',
  // Jamaica
  'M324,151L320.1,148.3L321,146.7L323.8,146.1L325.4,146.4L329.9,147.1L333.5,148.8L334.6,150.9L329.9,151L327.8,152.2Z',
  // Hispaniola
  'M365.9,136L371.2,136.1L375.2,138L377,137.8L378.3,140.4L382,140.3L381.8,142.5L384.8,142.8L388.1,145.5L385.6,148.5L382.4,146.9L379.2,147.2L377,146.8L375.8,148.2L373.2,148.7L372.2,146.9L369.9,147.9L367.2,153L365.5,151.8L365.1,149.7L360.6,148.4L357.4,148.9L353.3,148.4L350.1,149.8L346.5,147.5L347.1,145.1L353.3,146.1L358.4,146.7L360.9,145.1L357.8,141.9L357.8,139L353.5,137.9L355.1,135.8L359.2,136.1L365.1,137.3Z',
  // Cuba
  'M320.1,116.6L322.5,118.3L328.2,122.9L332.4,126.2L334.7,126.1L338.7,127.7L338.2,129.7L343.2,130.1L348.4,133.1L347.6,134.8L324.1,136.3L328.6,132.1L325.9,130.2L321.5,129.7L319.2,127.6L317.6,123.3L296.5,118.9L294.2,117.5L296.7,115.6L290,115.3L285.2,119.1L282.4,119.2L281.4,121L278,121.8L275.1,121.1L278.7,118.9L280.2,116.2L283.2,114.5L286.7,113.1L291.8,112.4L293.5,111.6L299.3,112.1L304.7,112.2L311,114.7L313.7,117.4Z',
  // Bahamas
  'M322.2,103.4L319.7,101.3L321.1,96.6L323.2,96.9L325.6,103L325.6,107.3L323.9,107.7Z',
  'M315.8,84.9L319,84.3L323.5,84.5L323.7,86.4L316.3,87.6Z',
  'M326.8,90.7L326.9,86.8L323.9,83.9L323.9,83L329.2,86.3L328,91.6Z',
  // Mainland Americas (Mexico, Yucatan, Central American isthmus, South America to Patagonia)
  'M333.5,25.4L326.5,27.6L322.1,32L318.7,32.4L299.8,50.4L298.8,55.7L300,60.8L308.5,84.2L308.3,89.2L308,92.1L306.3,96.6L304.3,97.5L300.9,96.6L299.8,93.4L297.3,91.7L293.7,85.3L290.5,79.6L289.5,76.7L290.9,71.8L289,67.7L283.7,61.5L281.1,60.4L274.2,63.8L273,63.4L269.7,59.9L265.5,58.1L257.8,59L251.8,58.2L246.6,58.7L243.7,59.8L245,61.8L244.9,64.9L246.4,66.3L245.1,67.3L242.5,66.2L240,67.6L235.1,67.4L230,63.5L224.1,64.4L219.2,62.7L214.9,63.2L209.2,64.9L203.1,70.4L196.3,73.6L192.6,77.2L191.1,80.5L191,85.6L191.3,89.2L192.6,91.7L188.8,103.5L188.3,113.5L187.6,117.1L188.8,121.1L190.9,124.7L192.3,130.5L196.8,136L198.4,140.2L201,143.9L208.2,145.9L211,149L231.5,143.5L235.8,140.5L237.4,136.2L238,130L239.2,127.8L243.7,125.8L250.9,124.1L256.9,124.4L261,123.8L262.7,125.3L262.4,128.9L258.8,133.3L257.2,137.8L258.4,139.1L257.4,142.3L255.7,148.1L254,146.2L252.6,146.3L252.6,147.4L253.9,147.4L252.2,160.9L250.9,162.9L249.6,163.1L248.3,165.7L253.8,167.2L275.1,164.9L287.5,172.3L282.7,199.1L293.9,216.8L302.4,217.8L305.3,215.9L309.4,214.4L311.8,212.2L315.5,212.6L315.3,213.4L319,213.6L322.1,214.9L324.3,217.1L326.8,219.2L330.3,219.4L335.4,214.2L338.2,213.5L338.3,211L339.5,204.7L343.4,201.3L347.7,201.2L348.2,199.6L353.5,200.2L358.9,196.5L361.5,194.8L364.8,191.3L367.2,191.7L369,193.7L367.7,196.2L367.5,197.9L363.5,198.8L365.7,202.1L365.6,206L362.6,210.3L365.2,216.2L368.1,215.7L369.6,210.4L367.5,207.8L367.2,202.1L375.6,199.1L374.7,195.6L377.1,193.3L379.5,198.5L384.3,198.6L388.7,202.8L388.9,205.2L395,205.3L402.3,204.5L406.2,207.8L411.4,208.8L415.2,206.4L415.2,204.6L423.6,204.1L431.8,204L426,206.2L428.3,209.7L433.7,210.3L438.9,213.9L440,219.9L443.5,219.7L446.2,221.4L450.6,224.2L454.8,229L455,232.8L457.6,233L461.2,236.6L463.9,239.2L472,240.7L472.7,239.3L478.2,238.8L485.5,240.8L487.8,241.6L492.8,243.4L500,249.6L501.1,252.6L503.4,252.3L505.1,256.4L508.9,269.4L512.5,270.6L512.7,275.7L507.6,281.8L509.7,284L521.7,285.2L521.9,292.6L527.1,287.8L535.6,290.4L546.9,295L550.2,299.3L549.1,303.4L557,301.1L570.2,305L580.3,304.8L590.3,310.9L599,319.2L604.2,321.3L610,321.6L612.5,324L614.8,333.4L615.9,337.9L613.2,350.1L589.2,380.3L585.1,415.9L583,418.8L581.8,428.7L574.9,438.4L573.8,446.1L568.3,449.3L566.7,453.7L559.3,453.7L548.6,456.6L543.9,459.9L536.3,462L528.3,467.9L522.6,475.3L521.6,480.8L522.7,484.9L521.4,492.4L519.9,496L515.1,500.1L507.6,513.1L501.7,519L497,522.5L494,529.5L489.5,533.8L486.5,538.4L478.9,542.6L473.9,541.1L470.2,541.9L463.9,538.7L459.3,538.9L455.2,534.8L454.7,538.7L463.3,545L462.4,550.2L466.7,553.4L466.3,557L459.8,566.5L449.7,570.5L436.1,572L428.7,571.3L430.1,575.7L428.7,581.3L430,585L425.9,587.6L418.9,588.6L412.4,585.9L409.8,587.9L410.8,595.2L415.3,597.5L419,595.1L421.1,599L414.8,601.3L409.4,605.9L408.4,613.3L406.8,617.3L400.4,617.3L395.1,621.1L393.1,626.7L399.8,632.1L406.3,633.6L403.9,640.3L395.9,644.5L391.5,653.1L385.3,656.1L382.5,659.5L384.7,667.2L389.2,671.5L386.4,671.2L380.3,671.1L377.1,672.9L371,675.6L369.9,682.5L367,682.7L359.3,680.3L351.6,675.1L343.1,670.9L341,666.2L342.9,661.8L339.5,656.9L338.7,644.3L341.5,637.1L348.7,631.4L338.4,629.3L344.9,622.7L347.2,610.4L354.7,613L358.3,597.6L353.7,595.7L351.6,604.9L347.3,603.9L349.4,593.3L351.8,579.5L354.9,574.5L352.9,567.2L352.4,558.9L355.2,558.7L359.4,546.7L364.1,534.8L366.9,523.8L365.4,512.7L367.4,506.6L366.6,497.4L370.6,488.4L371.8,474L374,458.6L376.1,442L375.6,429.9L374.2,419.5L367.4,415.2L366.8,412.2L353.3,404.7L341.2,396.6L335.9,392.1L333.1,385.9L334.2,383.8L310.5,336.8L305.2,332L300.4,328.9L302.6,325.6L299.3,318.6L301.4,313.4L306.8,308.7L310.4,303.2L309,299.9L306.4,303.4L302.3,300.1L303.7,298L302.5,291.3L304.9,290.2L306.2,285.6L308.7,280.8L308.3,277.8L312,276.2L316.6,273.2L315.7,270.9L318.2,270.4L317.9,266.6L319.5,264L322.9,263.5L325.8,258.8L328.4,254.9L325.9,253.2L326,233.9L323.2,229.9L321,227.8L319.5,223.8L321.2,221.8L319.5,221.3L318.2,218.8L314.8,216.8L311.9,217.2L305.6,223.5L308.8,227.5L307,228.5L306,229.6L302.9,229.9L301.7,225.5L300.8,226.8L298.6,226.3L297.2,223.3L294.4,222.9L292.7,222L289.7,222L289.5,223.6L288.8,222.5L285.1,220.8L283.7,219.3L284.5,218L284.2,216.4L275.1,208.7L275.6,210.8L274.2,212.6L272.7,210.6L270.5,209.8L269.5,208.3L269.6,206.1L270.5,203.7L268.6,202.7L270.1,201.3L256.9,187.8L257.6,186.6L258.7,187.7L259.2,187.2L258.1,184.9L256,184.2L255.3,186L251.3,185.9L232.7,180.2L214.8,165.3L209.2,163.4L205.4,163.9L200,166.7L196.6,167.4L167.6,156.2L161.9,152.6L160.2,150.6L156.4,150.2L149.5,147.9L146.6,144.5L139.4,140.3L136,135.6L134.3,132L136.6,131.3L135.9,129.1L137.5,127.2L137.5,124.7L135.2,121.3L134.6,118.4L132.3,114.6L126.4,107.3L119.5,101.5L116.2,96.9L110.4,93.8L109.2,92L110.2,87.4L106.7,85.7L102.7,82.1L101,76.9L97.4,76.3L93.5,72.4L90.3,68.8L84,52.4L79.1,49.4L76.9,49.8L73,47.7L71.9,50.7L73,54.3L73.7,59.9L94.4,85.8L100.9,103.3L104.2,103.6L106.9,106.9L109.4,110.3L109.2,111.6L106.4,114.3L105.2,114.3L103.4,109.8L99,105.5L94.1,102L90.6,100.1L90.8,94.6L89.8,90.6L75.1,82.3L71.1,77.9L71.6,77.4L74.4,77.8L76.9,75L77.2,71.7L71.9,66.4L68,64.4L55.9,38.5L51.5,34.2L48.3,33.3L47.6,31.2L43.8,30.8L41.4,28.8L35.1,28.1L33.3,26.9L32.8,24L334.6,24Z',
];

export interface RegionConfig {
  id: RegionName;
  subtitle: string;
  description: string;
  cultures: string;
  /** Overlay polygon clipped against the real Natural Earth coastline */
  overlayPath: string;
  /** Interactive hit region (unclipped for island archipelagos like Caribe) */
  hitPath: string;
  /** Badge position strictly INSIDE the region */
  badgePos: [number, number];
  /** Zoom transform-origin center [x, y] in viewBox units */
  zoomCenter: [number, number];
  /** Origin point for curved arcs to museums */
  arcOrigin: [number, number];
  fill: string;
  activeFill: string;
  stroke: string;
  isEmptyNextExpedition?: boolean;
}

export const REGION_CONFIGS: Record<RegionName, RegionConfig> = {
  Mesoamérica: {
    id: 'Mesoamérica',
    subtitle: 'México, Guatemala y cuenca del Usumacinta',
    description:
      'Relieves mayas en piedra caliza, cerámica Chocholá y polícroma, figurillas de Chupícuaro, lítica Mezcala y cuencos purépechas.',
    cultures: 'Maya · Chupícuaro · Mezcala · Purépecha',
    overlayPath: 'M122,114 L268,112 L292,165 L286,204 L222,196 L142,162 Z',
    hitPath: 'M126,116 L266,114 L288,166 L282,198 L224,190 L144,160 Z',
    badgePos: [186, 102],
    zoomCenter: [212, 152],
    arcOrigin: [248, 146],
    fill: 'rgba(20, 20, 19, 0.14)',
    activeFill: 'rgba(181, 47, 33, 0.24)',
    stroke: '#141413',
  },
  Caribe: {
    id: 'Caribe',
    subtitle: 'Antillas Mayores',
    description:
      'Arte ritual taíno tallado en hueso de manatí y concha, conservado en colecciones abiertas internacionales.',
    cultures: 'Taíno',
    overlayPath: 'M270,104 L418,128 L416,164 L270,158 Z',
    hitPath: 'M272,106 L414,128 L412,162 L272,156 Z',
    badgePos: [324, 114],
    zoomCenter: [346, 136],
    arcOrigin: [374, 142],
    fill: 'rgba(116, 73, 0, 0.18)',
    activeFill: 'rgba(181, 47, 33, 0.28)',
    stroke: '#744900',
  },
  Andes: {
    id: 'Andes',
    subtitle: 'Colombia, Ecuador y Perú',
    description:
      'Desde las figurillas Valdivia del Formativo temprano hasta la orfebrería Nasca y Sinú, textiles Chancay y fajas incas del Horizonte tardío.',
    cultures: 'Valdivia · Tumaco-La Tolita · Nasca · Sinú · Chancay · Chimú · Nariño · Inca',
    overlayPath: 'M304,194 L388,198 L394,282 L408,386 L414,492 L378,568 L338,546 L318,412 L288,308 L296,216 Z',
    hitPath: 'M306,196 L386,200 L392,282 L404,384 L408,488 L374,552 L344,536 L320,410 L294,308 L302,218 Z',
    badgePos: [364, 466],
    zoomCenter: [348, 344],
    arcOrigin: [346, 316],
    fill: 'rgba(63, 61, 57, 0.16)',
    activeFill: 'rgba(181, 47, 33, 0.24)',
    stroke: '#3f3d39',
  },
  Amazonía: {
    id: 'Amazonía',
    subtitle: 'Cuenca amazónica',
    description:
      'Vitrina de transparencia institucional — 0 obras verificadas en la muestra curada de 19 piezas (el catálogo ampliado incorpora registros conforme los museos publican datos CC0).',
    cultures: 'Integración progresiva con colecciones de acceso abierto',
    overlayPath: 'M390,218 L552,232 L572,344 L488,402 L404,386 L392,284 Z',
    hitPath: 'M392,222 L548,236 L566,342 L486,396 L406,382 L394,284 Z',
    badgePos: [472, 306],
    zoomCenter: [472, 312],
    arcOrigin: [472, 312],
    fill: 'url(#amazonia-hatch)',
    activeFill: 'url(#amazonia-hatch-active)',
    stroke: '#59564f',
    isEmptyNextExpedition: true,
  },
};

export interface MuseumDestination {
  id: MuseumId;
  label: string;
  city: string;
  x: number;
  y: number;
  color: string;
  softBg: string;
  geo: { lat: number; lon: number };
}

const [mchapX, mchapY] = projectLatLonToViewBox(-33.4389, -70.6524);

export const MUSEUM_DESTINATIONS: Record<MuseumId, MuseumDestination> = {
  cleveland: {
    id: 'cleveland',
    label: 'Cleveland Museum of Art',
    city: 'Cleveland, EE. UU.',
    x: 686,
    y: 74,
    color: '#744900',
    softBg: '#f4ede0',
    geo: { lat: 41.5089, lon: -81.6116 },
  },
  birmingham: {
    id: 'birmingham',
    label: 'Birmingham Museum of Art',
    city: 'Birmingham, EE. UU.',
    x: 686,
    y: 176,
    color: '#2d5a4c',
    softBg: '#e6f0ec',
    geo: { lat: 33.5222, lon: -86.8101 },
  },
  rietberg: {
    id: 'rietberg',
    label: 'Museum Rietberg, Zúrich',
    city: 'Zúrich, Suiza',
    x: 702,
    y: 282,
    color: '#141413',
    softBg: '#eeece5',
    geo: { lat: 47.359, lon: 8.5299 },
  },
  mchap: {
    id: 'mchap',
    label: 'Museo Chileno de Arte Precolombino',
    city: 'Santiago, Chile',
    x: mchapX,
    y: mchapY,
    color: '#9c4a1a',
    softBg: '#f6e7dc',
    geo: { lat: -33.4389, lon: -70.6524 },
  },
};

export interface MuseumMapGroup {
  id: MuseumId;
  name: string;
  shortName: string;
  city: string;
  country: string;
  locationLabel: string;
  geo: { lat: number; lon: number };
  x: number;
  y: number;
  xPct: number;
  yPct: number;
  count: number;
  artworks: ArtworkObject[];
  regionCounts: Record<ArtworkRegion, number>;
  ingestionChannel: IngestionChannel;
  color: string;
  softBg: string;
}

/**
 * Groups artworks cleanly by custodial museum (`artwork.museum.id`) so the map displays
 * one crisp clustered marker per institution instead of hundreds of overlapping pins.
 */
export function groupArtworksByMuseum(objects: readonly ArtworkObject[]): MuseumMapGroup[] {
  const buckets = new Map<MuseumId, ArtworkObject[]>();
  for (const obj of objects) {
    const mId = obj.museum.id;
    const list = buckets.get(mId);
    if (list) {
      list.push(obj);
    } else {
      buckets.set(mId, [obj]);
    }
  }

  return Array.from(buckets.entries())
    .map(([id, artworks]) => {
      const first = artworks[0];
      const dest = MUSEUM_DESTINATIONS[id];
      const meta = MUSEUM_META[id];
      const x = dest?.x ?? 686;
      const y = dest?.y ?? 176;
      const city = first?.museum.city ?? meta?.city ?? dest?.city ?? '';
      const country = first?.museum.country ?? meta?.country ?? '';
      const locationLabel = [city, country].filter(Boolean).join(' · ') || dest?.city || '';

      const regionCounts: Record<ArtworkRegion, number> = {
        Mesoamérica: 0,
        Caribe: 0,
        Andes: 0,
        Amazonía: 0,
        'Región por definir': 0,
      };
      for (const art of artworks) {
        regionCounts[art.region] = (regionCounts[art.region] ?? 0) + 1;
      }

      const sortedArtworks = artworks.toSorted((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return (b.completeness_score ?? 0) - (a.completeness_score ?? 0) || a.title_es.localeCompare(b.title_es, 'es');
      });

      return {
        id,
        name: meta?.name ?? first?.museum.name ?? dest?.label ?? id,
        shortName: meta?.shortName ?? dest?.label ?? id,
        city,
        country,
        locationLabel,
        geo: dest?.geo ?? { lat: 0, lon: 0 },
        x,
        y,
        xPct: (x / MAP_VIEWBOX.width) * 100,
        yPct: (y / MAP_VIEWBOX.height) * 100,
        count: artworks.length,
        artworks: sortedArtworks,
        regionCounts,
        ingestionChannel: first?.ingestion_channel ?? inferIngestionChannel(id),
        color: dest?.color ?? '#141413',
        softBg: dest?.softBg ?? '#eeece5',
      };
    })
    .toSorted((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'));
}

/**
 * Pure filter helper for instant search + region narrowing inside `MuseumCatalogDrawer`.
 */
export function filterMuseumArtworks(
  artworks: readonly ArtworkObject[],
  query: string,
  regionFilter?: ArtworkRegion | null
): ArtworkObject[] {
  const q = normalizeText(query);
  return artworks.filter((art) => {
    if (regionFilter && art.region !== regionFilter) return false;
    if (!q) return true;
    const haystack = normalizeText(
      `${art.title_es} ${art.title ?? ''} ${art.title_original ?? ''} ${art.culture} ${art.region} ${art.place_of_origin} ${art.material} ${art.date_label} ${art.inventory_number} ${art.object_type}`
    );
    return haystack.includes(q);
  });
}
/**
 * Geographic regional anchor points for all 19 verified objects.
 * Anchored to the region / broad sub-region stated in each museum record
 * ("Lugar de origen (región), no coordenadas de hallazgo"), with >= 26 px
 * separation so all 19 pins stay distinct, hoverable, and tappable.
 */
const OBJECT_ANCHORS: Record<string, [number, number]> = {
  // Mesoamérica (8) — spaced across Western Mexico, Central Highlands, Yucatán & Usumacinta
  'cleveland-1962-32': [248, 174], // Usumacinta, Maya
  'cleveland-1990-181': [274, 154], // Petén Norte / Campeche, Maya
  'cleveland-1990-180': [256, 126], // Yucatán, Maya Chocholá
  'rietberg-2025-458': [214, 152], // México, Maya
  'rietberg-2025-497': [144, 134], // Michoacán, Chupícuaro
  'rietberg-2025-498': [178, 132], // México, Chupícuaro
  'rietberg-2025-343': [156, 166], // Michoacán, Purépecha
  'rietberg-2025-389': [192, 176], // Guerrero, Mezcala

  // Caribe (1)
  'cleveland-1995-244': [378, 146], // Antillas Mayores, Taíno

  // Andes (10) — spaced cleanly along Colombia, Ecuador, Northern/Central/Southern Peru
  'cleveland-1954-588': [346, 220], // Río Sinú, Colombia
  'rietberg-2025-1289': [356, 256], // Carchi, Ecuador (Nariño)
  'rietberg-2025-689': [322, 268], // Ecuador (Tumaco-La Tolita)
  'rietberg-2025-614': [304, 300], // Costa de Ecuador (Valdivia)
  'rietberg-2025-616': [338, 304], // Costa de Ecuador (Valdivia)
  'rietberg-2025-424': [316, 336], // Costa Norte, Perú (Chimú)
  'rietberg-2025-1172': [352, 344], // Costa Central, Perú (Chancay)
  'rietberg-2025-1169': [326, 376], // Perú (Andes Centrales)
  'rietberg-2025-936': [366, 384], // Perú (Inca)
  'cleveland-1940-509': [342, 414], // Costa Sur, Perú (Nasca)
};

export interface ObjectPin {
  artwork: ArtworkObject;
  x: number;
  y: number;
  xPct: number;
  yPct: number;
}

/**
 * Projects geographic WGS84 coordinates onto the Natural Earth 1:110m viewBox
 * (lon [-122, -30] -> x [24, 648], lat [35, -57] -> y [24, 706]).
 */
export function projectLatLonToViewBox(lat: number, lon: number): [number, number] {
  const rawX = 24 + ((lon - -122) / (-30 - -122)) * (648 - 24);
  const rawY = 24 + ((35 - lat) / (35 - -57)) * (706 - 24);
  return [
    Math.max(28, Math.min(640, Math.round(rawX * 10) / 10)),
    Math.max(28, Math.min(700, Math.round(rawY * 10) / 10)),
  ];
}

export function computeObjectPins(objects: readonly ArtworkObject[]): ObjectPin[] {
  const regionCounters: Record<RegionName, number> = {
    Mesoamérica: 0,
    Caribe: 0,
    Andes: 0,
    Amazonía: 0,
  };

  return objects.flatMap((artwork) => {
    const preset = OBJECT_ANCHORS[artwork.id];
    let x: number;
    let y: number;

    if (artwork.coordinates && typeof artwork.coordinates.lat === 'number' && typeof artwork.coordinates.lon === 'number') {
      [x, y] = projectLatLonToViewBox(artwork.coordinates.lat, artwork.coordinates.lon);
    } else if (preset) {
      [x, y] = preset;
    } else if (isMacroRegion(artwork.region)) {
      const idx = regionCounters[artwork.region]++;
      const [bx, by] = REGION_CONFIGS[artwork.region].arcOrigin;
      const angle = idx * 2.39996;
      const radius = 14 + (idx % 6) * 8;
      x = bx + Math.cos(angle) * radius;
      y = by + Math.sin(angle) * radius;
    } else {
      // Skip unassigned regions lacking coordinates so nothing is plotted onto a fabricated fallback region
      return [];
    }

    return [{
      artwork,
      x,
      y,
      xPct: (x / MAP_VIEWBOX.width) * 100,
      yPct: (y / MAP_VIEWBOX.height) * 100,
    }];
  });
}

export function buildOriginToMuseumArc(
  from: [number, number],
  to: [number, number],
  curveLift = 72
): string {
  const mx = (from[0] + to[0]) / 2;
  const my = (from[1] + to[1]) / 2 - curveLift;
  return `M ${from[0]},${from[1]} Q ${mx.toFixed(1)},${my.toFixed(1)} ${to[0]},${to[1]}`;
}

/**
 * Evaluates a point along the quadratic Bezier arc for t in [0, 1].
 * Drives the Night Drive "Ver el viaje" animated journey dot smoothly along the arc.
 */
export function evaluateArcPoint(
  from: [number, number],
  to: [number, number],
  curveLift: number,
  t: number
): [number, number] {
  const mx = (from[0] + to[0]) / 2;
  const my = (from[1] + to[1]) / 2 - curveLift;
  const omt = 1 - t;
  const x = omt * omt * from[0] + 2 * omt * t * mx + t * t * to[0];
  const y = omt * omt * from[1] + 2 * omt * t * my + t * t * to[1];
  return [x, y];
}
