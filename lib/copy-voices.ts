import type { AppLang } from './i18n';
import type { ContributionFieldError, ContributionType } from './contributions';

export interface VoicesCopy {
  eyebrow: string;
  heading: string;
  intro: string;
  count: (n: number) => string;
  loading: string;
  loadError: string;
  retry: string;
  emptyTitle: string;
  emptyBody: string;
  open: string;
  publicPaused: string;
  close: string;
  types: Record<ContributionType, string>;
  languages: Record<string, string>;
  anonymous: string;
  source: string;
  fields: {
    tipo: string;
    contenido: string;
    contenidoHint: string;
    autor: string;
    autorHint: string;
    rol: string;
    idioma: string;
    url: string;
    urlHint: string;
    optional: string;
  };
  errors: Record<ContributionFieldError, string>;
  submit: string;
  submitting: string;
  success: string;
  submitError: (reason: string) => string;
  notFound: string;
  network: string;
}

const es: VoicesCopy = {
  eyebrow: '[ VOCES PLURALES · APORTES ]',
  heading: 'Lo que otras personas saben de esta pieza',
  intro:
    'Nombres en lengua originaria, memoria oral, usos o correcciones. Se publican los aportes recibidos con la firma que deja cada persona; Amatohtli no los verifica y no reemplazan la ficha del museo.',
  count: (n) => (n === 1 ? '1 aporte' : `${n} aportes`),
  loading: 'Cargando aportes…',
  loadError: 'No se pudieron cargar los aportes. Revisa tu conexión y vuelve a intentarlo.',
  retry: 'Reintentar',
  emptyTitle: 'Aún no hay aportes',
  emptyBody: 'Puedes dejar el primero: un nombre, un uso o un recuerdo sobre esta pieza.',
  open: 'Añadir un aporte',
  publicPaused: 'En la versión pública los aportes nuevos están en pausa mientras se moderan. Puedes leer los ya publicados.',
  close: 'Cerrar el formulario',
  types: {
    contexto_cultural: 'Contexto cultural',
    nombre_originario: 'Nombre en lengua originaria',
    memoria_oral: 'Memoria oral',
    correccion_ficha: 'Corrección de la ficha',
  },
  languages: {
    es: 'Español',
    en: 'Inglés',
    nah: 'Náhuatl',
    qu: 'Quechua',
    yua: 'Maya yucateco',
    zap: 'Zapoteco',
    mix: 'Mixteco',
    pua: 'Purépecha',
    arn: 'Mapudungun',
    gn: 'Guaraní',
  },
  anonymous: 'Sin firma',
  source: 'Ver la fuente citada',
  fields: {
    tipo: 'Tipo de aporte',
    contenido: 'Tu aporte',
    contenidoHint: 'Entre 5 y 2000 caracteres. Cuenta de dónde viene lo que sabes.',
    autor: 'Nombre o colectivo',
    autorHint: 'Si lo dejas vacío, se publica sin firma.',
    rol: 'Comunidad o rol',
    idioma: 'Lengua del aporte',
    url: 'Fuente (enlace)',
    urlHint: 'Un enlace completo, por ejemplo https://institucion.org/ficha',
    optional: 'opcional',
  },
  errors: {
    author_short: 'Escribe al menos 2 caracteres o deja el nombre vacío.',
    author_long: 'Usa como máximo 120 caracteres.',
    content_short: 'Escribe al menos 5 caracteres.',
    content_long: 'Usa como máximo 2000 caracteres.',
    url_invalid: 'Pega un enlace completo que empiece por https://',
    url_long: 'Usa un enlace de hasta 500 caracteres.',
  },
  submit: 'Enviar aporte',
  submitting: 'Enviando…',
  success: 'Aporte publicado. Ya aparece en la lista.',
  submitError: (reason) => `No se pudo enviar el aporte: ${reason}. Tu texto sigue en el formulario; vuelve a intentarlo.`,
  notFound: 'esta pieza no está en el catálogo del servidor',
  network: 'el servidor no responde',
};

const en: VoicesCopy = {
  eyebrow: '[ PLURAL VOICES · CONTRIBUTIONS ]',
  heading: 'What other people know about this piece',
  intro:
    'Names in Indigenous languages, oral memory, uses or corrections. Contributions are published as received, signed as each person chose; Amatohtli does not verify them and they do not replace the museum record.',
  count: (n) => (n === 1 ? '1 contribution' : `${n} contributions`),
  loading: 'Loading contributions…',
  loadError: 'Unable to load contributions. Check your connection and try again.',
  retry: 'Try again',
  emptyTitle: 'No contributions yet',
  emptyBody: 'You can add the first one: a name, a use or a memory about this piece.',
  open: 'Add a contribution',
  publicPaused: 'On the public version, new contributions are paused while they are moderated. You can read the ones already published.',
  close: 'Close the form',
  types: {
    contexto_cultural: 'Cultural context',
    nombre_originario: 'Name in an Indigenous language',
    memoria_oral: 'Oral memory',
    correccion_ficha: 'Record correction',
  },
  languages: {
    es: 'Spanish',
    en: 'English',
    nah: 'Nahuatl',
    qu: 'Quechua',
    yua: 'Yucatec Maya',
    zap: 'Zapotec',
    mix: 'Mixtec',
    pua: 'Purépecha',
    arn: 'Mapudungun',
    gn: 'Guarani',
  },
  anonymous: 'Unsigned',
  source: 'View the cited source',
  fields: {
    tipo: 'Type of contribution',
    contenido: 'Your contribution',
    contenidoHint: 'Between 5 and 2000 characters. Say where your knowledge comes from.',
    autor: 'Name or collective',
    autorHint: 'Leave it empty to publish unsigned.',
    rol: 'Community or role',
    idioma: 'Language of the contribution',
    url: 'Source (link)',
    urlHint: 'A full link, for example https://institution.org/record',
    optional: 'optional',
  },
  errors: {
    author_short: 'Enter at least 2 characters or leave the name empty.',
    author_long: 'Use 120 characters or fewer.',
    content_short: 'Enter at least 5 characters.',
    content_long: 'Use 2000 characters or fewer.',
    url_invalid: 'Paste a full link starting with https://',
    url_long: 'Use a link of up to 500 characters.',
  },
  submit: 'Send contribution',
  submitting: 'Sending…',
  success: 'Contribution published. It is now in the list.',
  submitError: (reason) => `Unable to send the contribution: ${reason}. Your text is still in the form; try again.`,
  notFound: 'this piece is not in the server catalog',
  network: 'the server is not responding',
};

export function voicesCopy(lang: AppLang): VoicesCopy {
  return lang === 'en' ? en : es;
}
