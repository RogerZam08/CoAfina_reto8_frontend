import type { ArtworkObject } from './schema';
import type { AppLang } from './i18n';

export const detailTitlesEn: Readonly<Record<string, string>> = {
  "Panel con mujer noble maya": "Panel depicting a Maya noblewoman",
  "Figura de Chupícuaro": "Chupícuaro figure",
  "Figura de Chupícuaro (atribución probable)": "Chupícuaro figure (probable attribution)",
  "Figura de la cultura Valdivia": "Valdivia culture figure",
  "Figura Valdivia en arcilla": "Valdivia clay figure",
  "Cabeza de jaguar Tumaco-La Tolita": "Tumaco–La Tolita jaguar head",
  "Piedra con rostro de estilo Mezcala": "Stone with a Mezcala-style face",
  "Cinturón / faja textil": "Textile belt or sash",
  "Adorno frontal de oro Nasca": "Nasca gold forehead ornament",
  "Vaso pintado con gobernante y escriba": "Painted vessel depicting a ruler and a scribe",
  "Vasija con jugador de pelota (estilo Chocholá)": "Vessel depicting a ballplayer (Chocholá style)",
  "Vasija trípode maya": "Maya tripod vessel",
  "Nariguera de oro Sinú": "Sinú gold nose ornament",
  "Espátula ritual taína": "Taíno ritual spatula",
  "Tejido con motivos animales": "Textile with animal motifs",
  "Cuenco purépecha": "Purépecha bowl",
  "Figura de ave Nariño": "Nariño bird figure",
  "Faja textil inca": "Inca textile sash",
  "Vasija chimú": "Chimú vessel",
  "Adornos de concha Spondylus": "Spondylus shell ornaments"
};

const absentDimensions: Record<string, string> = {
  'No publicadas en ficha Commons': 'Not listed in the Commons record',
  'No publicadas en el registro abierto': 'Not listed in the open record',
};

export function dimensionsMissing(value: string) {
  return !value || Object.hasOwn(absentDimensions, value);
}

export function dimensionsLang(value: string, lang: AppLang) {
  if (!value || lang === 'es') return value;
  return absentDimensions[value] ?? value.replace(/Medida total:/g, 'Overall:')
    .replace(/Medida parcial:/g, 'Partial measurement:')
    .replace(/de ancho/g, 'wide')
    .replace(/(con|sin) (textil de montaje|montaje|flecos|cordones|marco)/g,
      (_, prep: string, item: string) => {
        const terms: Record<string, string> = { montaje: 'mount', 'textil de montaje': 'mounting textile', flecos: 'fringe', cordones: 'cords', marco: 'frame' };
        return `${prep === 'con' ? 'with' : 'without'} ${terms[item]}`;
      });
}

export function provenanceLang(value: string, lang: AppLang) {
  if (lang === 'es') return value;
  return value.replace('Colección privada', 'Private collection')
    .replace(/^Hasta /, 'Until ').replace(/^Desde /, 'From ')
    .replace('Colección Anne-Marie y Caspar Reinhart, Suiza.', 'Anne-Marie and Caspar Reinhart collection, Switzerland.')
    .replace('Colección James C. y Florence C. Gruener, Cleveland; legado al Cleveland Museum of Art.', 'James C. and Florence C. Gruener collection, Cleveland; bequeathed to the Cleveland Museum of Art.')
    .replace('Colección Raymond Henry Norweb y Emery May Holden Norweb, Cleveland.', 'Raymond Henry Norweb and Emery May Holden Norweb collection, Cleveland.')
    .replace('Colección permanente del Cleveland Museum of Art, Cleveland, Ohio.', 'Permanent collection of the Cleveland Museum of Art, Cleveland, Ohio.')
    .replace('Donación de Brian y Florence Mahony al ', 'Gift of Brian and Florence Mahony to the ')
    .replace('Donación de la Sra. Hoffman Philip en memoria de Hoffman Philip al ', 'Gift of Mrs Hoffman Philip in memory of Hoffman Philip to the ')
    .replace('vendido a James C. y Florence C. Gruener', 'sold to James C. and Florence C. Gruener')
    .replace('Nueva York; vendido al', 'New York; sold to the')
    .replace(/^(Donación al|Ingresada por donación al) /, 'Gift to ')
    .replace('Zúrich (Inv. Nr.', 'Zurich (inv. no.');
}

const spondylusSource = "Ornements précolombiens (collier, boucles d'oreilles) faits de spondyles, avec deux coquillages de ce genre (Spondylus). Eposition permanente du Musée chilien d'art précolombien (Santiago du Chili)";

export function detailDescription(obj: ArtworkObject, lang: AppLang) {
  if (obj.description_es === spondylusSource) {
    return lang === 'en'
      ? 'Pre-Columbian ornaments made of Spondylus shell, including a necklace and earrings, displayed with two shells of the same genus. Permanent exhibition of the Museo Chileno de Arte Precolombino in Santiago, Chile.'
      : 'Adornos precolombinos de concha Spondylus, entre ellos un collar y pendientes, expuestos junto a dos conchas del mismo género. Exposición permanente del Museo Chileno de Arte Precolombino, Santiago de Chile.';
  }
  return lang === 'en' ? obj.description_en?.trim() : obj.description_es;
}
