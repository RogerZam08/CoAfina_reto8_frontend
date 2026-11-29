import type { ArtworkObject } from './schema';

export interface CuratedTourStop {
  artwork: ArtworkObject;
  noteEs: string;
  noteEn: string;
}

export interface CuratedTour {
  id: 'oro-poder' | 'arcilla-textil' | 'ruta-cuatro-museos';
  titleEs: string;
  titleEn: string;
  subtitleEs: string;
  subtitleEn: string;
  stops: CuratedTourStop[];
}

function pickUniqueStops(
  objects: readonly ArtworkObject[],
  predicates: readonly {
    test: (o: ArtworkObject) => boolean;
    noteEs: string;
    noteEn: string;
  }[],
  limit = 5
): CuratedTourStop[] {
  const picked: CuratedTourStop[] = [];
  const usedIds = new Set<string>();

  for (const rule of predicates) {
    if (picked.length >= limit) break;
    const match = objects.find((o) => !usedIds.has(o.id) && rule.test(o));
    if (match) {
      usedIds.add(match.id);
      picked.push({ artwork: match, noteEs: rule.noteEs, noteEn: rule.noteEn });
    }
  }

  // Fallback top-up from remaining artworks so every tour always has 4-5 stops even offline
  for (const obj of objects) {
    if (picked.length >= Math.min(limit, objects.length)) break;
    if (usedIds.has(obj.id)) continue;
    usedIds.add(obj.id);
    picked.push({
      artwork: obj,
      noteEs: `${obj.culture} · ${obj.place_of_origin} (${obj.date_label}).`,
      noteEn: `${obj.culture} · ${obj.place_of_origin} (${obj.date_label}).`,
    });
  }

  return picked;
}

export function resolveCuratedTours(objects: readonly ArtworkObject[]): CuratedTour[] {
  const hasMchap = objects.some((o) => o.museum.id === 'mchap');

  return [
    {
      id: 'ruta-cuatro-museos',
      titleEs: hasMchap ? 'Del Caribe al Cono Sur: 4 museos' : 'Puente continental multimuseo',
      titleEn: hasMchap ? 'Caribbean to Southern Cone: 4 Museums' : 'Continental Multi-Museum Bridge',
      subtitleEs:
        'Compara cómo Europa, Norteamérica y Latinoamérica documentan las culturas precolombinas desde 4 colecciones abiertas.',
      subtitleEn:
        'Compare how custodians in Europe, North America, and Latin America publish Indigenous heritage.',
      stops: pickUniqueStops(objects, [
        {
          test: (o) => o.museum.id === 'mchap',
          noteEs: 'Parada latinoamericana: Museo Chileno de Arte Precolombino (Santiago, Chile).',
          noteEn: 'Latin American stop: Museo Chileno de Arte Precolombino (Santiago, Chile).',
        },
        {
          test: (o) => o.id === 'cleveland-1962-32' || o.museum.id === 'cleveland',
          noteEs: 'Vía 1 API abierta (Cleveland): ficha métrica completa y glifos mayas.',
          noteEn: 'Pathway 1 Open API (Cleveland): full metric catalog & Maya epigraphy.',
        },
        {
          test: (o) => o.museum.id === 'birmingham',
          noteEs: 'Vía 2 Wikimedia Commons (Birmingham): patrimonio mesoamericano recuperado.',
          noteEn: 'Pathway 2 Wikimedia Commons (Birmingham): Mesoamerican pottery.',
        },
        {
          test: (o) => o.id === 'rietberg-2025-614' || o.museum.id === 'rietberg',
          noteEs: 'Vía 3 Wikidata + Commons (Rietberg): corrección de signo a. C. en Valdivia.',
          noteEn: 'Pathway 3 Wikidata + Commons (Rietberg): BCE sign correction on Valdivia.',
        },
        {
          test: (o) => o.region === 'Caribe',
          noteEs: 'Parada caribeña: talla ritual taína conservada en dominio público.',
          noteEn: 'Caribbean stop: Taíno ritual carving in the public domain.',
        },
      ]),
    },
    {
      id: 'oro-poder',
      titleEs: 'Oro, metalurgia y emblemas rituales',
      titleEn: 'Gold, Metallurgy & Ritual Emblems',
      subtitleEs:
        'Recorrido por orfebrería Nasca, Sinú y símbolos de prestigio desde Mesoamérica hasta los Andes.',
      subtitleEn:
        'Explore Nasca and Sinú goldwork alongside ceremonial prestige emblems across the Americas.',
      stops: pickUniqueStops(objects, [
        {
          test: (o) => /oro|gold|nariguera|adorno/i.test(`${o.title_es} ${o.material}`),
          noteEs: 'Metalurgia martillada y calada de tradición andina.',
          noteEn: 'Hammered and openwork Andean metalwork tradition.',
        },
        {
          test: (o) => /sinu|nasca/i.test(o.culture),
          noteEs: 'Orfebrería ritual en colección abierta CC0.',
          noteEn: 'Ceremonial goldwork preserved under CC0 open access.',
        },
        {
          test: (o) => /chupicuaro|mixteca|maya/i.test(o.culture) && o.museum.id === 'cleveland',
          noteEs: 'Iconografía cortesana en piedra caliza y cerámica ceremonial.',
          noteEn: 'Courtly limestone relief and ceremonial vessels.',
        },
        {
          test: (o) => /mapuche|diaguita|inca/i.test(o.culture),
          noteEs: 'Emblemas de autoridad del mundo andino y suramericano.',
          noteEn: 'Symbols of authority across the southern Andes.',
        },
        {
          test: (o) => o.featured,
          noteEs: 'Pieza destacada en el corredor ceremonial continental.',
          noteEn: 'Featured object along the continental ritual corridor.',
        },
      ]),
    },
    {
      id: 'arcilla-textil',
      titleEs: 'Barro milenario y memoria tejida',
      titleEn: 'Ancient Clay & Woven Memory',
      subtitleEs:
        'Desde las figurillas Valdivia del Formativo temprano hasta gasas Chancay y fajas incas.',
      subtitleEn:
        'From Early Formative Valdivia figurines to Chancay gauzes and Inca woven belts.',
      stops: pickUniqueStops(objects, [
        {
          test: (o) => /valdivia/i.test(o.culture),
          noteEs: '2300–2000 a. C.: una de las tradiciones cerámicas más tempranas de América.',
          noteEn: '2300–2000 BCE: among the earliest ceramic traditions of the Americas.',
        },
        {
          test: (o) => /textil|faja|gasa|fibra|chancay|inca/i.test(`${o.title_es} ${o.material}`),
          noteEs: 'Conservación textil vertical con urdimbres andinas documentadas.',
          noteEn: 'Vertical textile preservation with documented Andean warps.',
        },
        {
          test: (o) => /ceramica|arcilla|barro|vasija|cuenco/i.test(`${o.material} ${o.object_type}`),
          noteEs: 'Alfarería ceremonial con engobe y modelado regional.',
          noteEn: 'Ceremonial pottery shaped and slipped in regional workshops.',
        },
        {
          test: (o) => o.region === 'Andes',
          noteEs: 'Memoria material andina conservada con enlaces verificables.',
          noteEn: 'Andean material heritage preserved with permanent permalinks.',
        },
        {
          test: (o) => o.region === 'Mesoamérica',
          noteEs: 'Diálogo cerámico entre Mesoamérica y Sudamérica.',
          noteEn: 'Ceramic dialogue connecting Mesoamerica and South America.',
        },
      ]),
    },
  ];
}
