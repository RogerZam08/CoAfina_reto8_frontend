/**
 * T-053 · Textos de la ruta Expedición (juegos), el Pasaporte y los textos de
 * lib/explorer-game.ts y lib/guardian-game.ts. ES = texto literal original.
 * Los datos de museo (cultura, título, procedencia libre) no se traducen aquí.
 */

export const COPY_GAMES = {
  es: {
    page: {
      quizEyebrow: 'PERFIL DE EXPLORADOR · 3 PREGUNTAS VISUALES',
      quizTitle: '¿Cuál es tu perfil de explorador?',
      quizReset: 'Reiniciar cuestionario',
      questionCounter: (n: number, total: number) => `PREGUNTA 0${n} / 0${total}`,
      routeHeading: (route: string, count: number) => `Tu ruta: ${route} — ${count} obras`,
      openRoute: 'Abrir mi ruta en la colección',
      guideEyebrow: 'CONSULTA HONESTA DE DATOS · SIN ALUCINACIONES',
      guideTitle: 'Guía de datos verificados',
      guideIntro: (count: string | number) =>
        `Responde exclusivamente con los campos reales de las ${count} obras del catálogo. Si preguntas por Amazonía, la copa Kuba excluida o cualquier dato ausente, responde con honestidad.`,
      guidePlaceholder: 'Ej. Valdivia, oro, Amazonía, 1962.32, Kuba…',
      guideAria: 'Preguntar a la guía de datos',
      guideSubmit: 'Consultar',
    },
    expedition: {
      title: 'Pasaporte de piezas',
      instructions: 'Elige la ruta para ganar un sello.',
      seals: (n: number) => n + ' de 6 sellos',
      question: '¿De dónde salió y a qué museo llegó?',
      retry: 'Esa ruta no corresponde. Prueba la otra.',
      arrived: 'Ruta sellada',
      next: 'Siguiente pieza',
      finish: 'Ver mi pasaporte',
      restart: 'Volver a jugar',
      explore: 'Abre las fichas para explorar tus seis piezas.',
      detail: 'Ver ficha completa',
      close: 'Cerrar ficha',
      summary: 'Tu pasaporte completo',
      loading: 'Cargando las piezas…',
      hint: (culture: string, country: string) => culture + ' · Su museo está en ' + country + '.',
      inventoryNo: 'Nº',
    },
    passport: {
      detailAria: 'Sello de pasaporte de expedición',
      stamp: 'SELLO',
      visited: 'Obra visitada',
      regionStamp: (region: string) => `Sello: ${region} ✓`,
      objectProgress: (n: number, total: number) => `Obra ${n} de ${total}`,
      asideAria: 'Pasaporte de expedición',
      label: 'Expedición: ',
      progress: (regions: number, totalRegions: number, objects: number, totalObjects: number) =>
        `${regions} de ${totalRegions} regiones visitadas · ${objects} de ${totalObjects} obras vistas`,
      regionalStampsAria: 'Sellos regionales',
      complete: 'Expedición completa en esta muestra — la próxima, con más museos.',
    },
    quiz: {
      questions: [
        {
          prompt: '1. Si entras primero a una vitrina sin cartela, ¿qué materia te detiene?',
          choices: [
            { label: 'Piedra tallada y relieve', caption: 'Inscripciones mayas y lítica ceremonial' },
            { label: 'Oro martillado y tejido', caption: 'Hilos Chancay y metalurgia andina' },
            { label: 'Barro antiguo modelado a mano', caption: 'Figurillas Valdivia y Chupícuaro' },
          ],
        },
        {
          prompt: '2. ¿Qué paisaje te gustaría recorrer siguiendo las huellas de una obra?',
          choices: [
            { label: 'Cuenca del Usumacinta y Yucatán', caption: 'Ciudades clásicas de Mesoamérica' },
            { label: 'Costa desértica y valles andinos', caption: 'De Colombia hasta el sur del Perú' },
            { label: 'Aldeas costeras de hace 4 000 años', caption: 'Los orígenes cerámicos de América' },
          ],
        },
        {
          prompt: '3. Al abrir el expediente de un museo, ¿qué dato miras primero?',
          choices: [
            { label: 'Qué dice la escena o el glifo', caption: 'Escritura, linajes y corte ceremonial' },
            { label: 'Cómo fue tejida o fundida la pieza', caption: 'Técnicas que sobrevivieron siglos' },
            {
              label: 'Qué tan antigua es y qué fechas corrigió el archivo',
              caption: 'Cronología verificada del Formativo',
            },
          ],
        },
      ],
      profiles: {
        'oro-textil': {
          routeTitle: 'Ruta del Oro y el Textil',
          badge: 'Perfil: Mirada material',
          reason:
            'Te detienes en el oficio exacto: metalurgia Sinú y Nasca junto a los tejidos de Chancay e Inca que sobreviven en Zúrich y Cleveland.',
        },
        'formativo-antiguo': {
          routeTitle: 'Ruta del Formativo Antiguo',
          badge: 'Perfil: Cronista del origen',
          reason:
            'Buscas las piezas más antiguas del archivo: figurillas Valdivia (c. 2300–2000 a. C.) y cerámica Chupícuaro anteriores a nuestra era.',
        },
        'maya-piedra': {
          routeTitle: 'Ruta Maya y Mesoamérica',
          badge: 'Perfil: Lector de relieves',
          reason:
            'Te atraen las narrativas talladas y pintadas: el panel calizo del Usumacinta, vasos Chocholá y cerámica polícroma de cortes mayas.',
        },
      },
    },
    ratings: {
      'EN CAMINO': 'EN CAMINO',
      'BUEN RASTRO': 'BUEN RASTRO',
      'GRAN RASTRO': 'GRAN RASTRO',
      'EXPEDICIÓN PERFECTA': 'EXPEDICIÓN PERFECTA',
    },
    geography: {
      zoneSubtitles: {
        'region:Mesoamérica': 'México y Guatemala',
        'region:Caribe': 'Antillas Mayores',
        'region:Andes': 'Colombia, Ecuador y Perú',
        'region:Amazonía': '0 obras',
        'museum:cleveland': 'Cleveland, EE. UU.',
        'museum:rietberg': 'Zúrich, Suiza',
      },
      reveal: (place: string, museum: string, inventory: string) =>
        `Procedencia registrada: ${place}. Hoy se conserva en ${museum} (inv. ${inventory}).`,
      noAmazonia: 'Amazonía tiene 0 obras verificadas en esta muestra.',
      originFirst: 'Primero fija la pieza en su región de origen.',
      wrongRegion: (label: string) => `${label} no corresponde a su región de origen.`,
      originPinned: 'El origen ya está fijado: llévala a Cleveland Museum o Museum Rietberg.',
      wrongMuseum: (label: string) => `No se conserva en ${label}. Prueba el otro museo.`,
    },
    guardian: {
      museumTags: {
        'Zúrich (Rietberg)': 'Zúrich (Rietberg)',
        'Cleveland (CMA)': 'Cleveland (CMA)',
        'Birmingham (EE. UU.)': 'Birmingham (EE. UU.)',
        'Santiago (MCHAP)': 'Santiago (MCHAP)',
      },
      valdiviaFact: (culture: string, place: string, museum: string, date: string) =>
        `Esta figura ${culture} viajó de ${place} a ${museum} en 2025 · datación corregida: ${date}.`,
      uncertainFact: (culture: string, museum: string, place: string) =>
        `Filiación ${culture} marcada con «(?)» en ${museum} · procedencia declarada: ${place}.`,
      arrivedFact: (title: string, culture: string, place: string, museum: string, year: string, license: string) =>
        `${title} (${culture}) llegó de ${place} a ${museum} (${year}) · licencia ${license}.`,
      keptFact: (title: string, culture: string, date: string, museum: string, inventory: string) =>
        `${title} (${culture}, ${date}) se conserva hoy en ${museum} · inv. ${inventory}.`,
      gapValdivia: 'Fecha corregida: Wikidata marcaba +2000 d. C.; verificado en c. 2300–2000 a. C.',
      gapUncertain: 'Atribución incierta «(?)» y sin sitio exacto de excavación.',
      gapNoQid: (museumName: string) =>
        `Sin Wikidata QID vinculado aún; catálogo verificado en ${museumName}.`,
      gapChimu: 'Horquilla afinada de 100–1470 d. C. al horizonte Chimú (900–1470 d. C.).',
      gapNoDimensions: (place: string) => `Sin dimensiones publicadas; región declarada: ${place}.`,
      gapNoCoordinates: (place: string, region: string) =>
        `Sin coordenadas de hallazgo; región declarada: ${place} (${region}).`,
      badgeDoubtfulDate: 'Fecha dudosa',
      badgeAttribution: 'Atribución (?)',
      badgeNoQid: 'Sin QID',
      badgeMissingHeight: 'Falta alto',
      badgeNoMeasures: 'Sin medidas',
      badgeNoSite: 'Sin sitio',
    },
  },
  en: {
    page: {
      quizEyebrow: 'EXPLORER PROFILE · 3 VISUAL QUESTIONS',
      quizTitle: 'What is your explorer profile?',
      quizReset: 'Restart quiz',
      questionCounter: (n: number, total: number) => `QUESTION 0${n} / 0${total}`,
      routeHeading: (route: string, count: number) => `Your route: ${route} — ${count} works`,
      openRoute: 'Open my route in the collection',
      guideEyebrow: 'HONEST DATA QUERY · NO HALLUCINATIONS',
      guideTitle: 'Verified data guide',
      guideIntro: (count: string | number) =>
        `Answers only from the real fields of the ${count} works in the catalog. If you ask about Amazonia, the excluded Kuba cup or any missing data, it answers honestly.`,
      guidePlaceholder: 'E.g. Valdivia, gold, Amazonia, 1962.32, Kuba…',
      guideAria: 'Ask the data guide',
      guideSubmit: 'Ask',
    },
    expedition: {
      title: 'Artwork passport',
      instructions: 'Choose a route to earn a stamp.',
      seals: (n: number) => n + ' of 6 seals',
      question: 'Where did it come from and which museum is it in?',
      retry: 'That route doesn’t match. Try the other one.',
      arrived: 'Route stamped',
      next: 'Next piece',
      finish: 'View my passport',
      restart: 'Play again',
      explore: 'Open the records to explore your six pieces.',
      detail: 'View full record',
      close: 'Close record',
      summary: 'Your completed passport',
      loading: 'Loading the pieces…',
      hint: (culture: string, country: string) => culture + ' · Its museum is in ' + country + '.',
      inventoryNo: 'No.',
    },
    passport: {
      detailAria: 'Expedition passport stamp',
      stamp: 'STAMP',
      visited: 'Artwork visited',
      regionStamp: (region: string) => `Stamp: ${region} ✓`,
      objectProgress: (n: number, total: number) => `Artwork ${n} of ${total}`,
      asideAria: 'Expedition passport',
      label: 'Expedition: ',
      progress: (regions: number, totalRegions: number, objects: number, totalObjects: number) =>
        `${regions} of ${totalRegions} regions visited · ${objects} of ${totalObjects} works seen`,
      regionalStampsAria: 'Regional stamps',
      complete: 'Expedition complete for this sample — next time, with more museums.',
    },
    quiz: {
      questions: [
        {
          prompt: '1. If you walk into a gallery case with no label, which material stops you first?',
          choices: [
            { label: 'Carved stone and relief', caption: 'Maya inscriptions and ceremonial stonework' },
            { label: 'Hammered gold and weaving', caption: 'Chancay threads and Andean metallurgy' },
            { label: 'Ancient clay modeled by hand', caption: 'Valdivia and Chupícuaro figurines' },
          ],
        },
        {
          prompt: '2. Which landscape would you like to travel, following the traces of an artwork?',
          choices: [
            { label: 'Usumacinta basin and Yucatán', caption: 'Classic cities of Mesoamerica' },
            { label: 'Desert coast and Andean valleys', caption: 'From Colombia to southern Peru' },
            { label: 'Coastal villages from 4,000 years ago', caption: 'The ceramic origins of the Americas' },
          ],
        },
        {
          prompt: '3. When you open a museum file, which detail do you read first?',
          choices: [
            { label: 'What the scene or glyph says', caption: 'Writing, lineages and ceremonial court' },
            { label: 'How the piece was woven or cast', caption: 'Techniques that survived centuries' },
            {
              label: 'How old it is and which dates the archive corrected',
              caption: 'Verified chronology of the Formative',
            },
          ],
        },
      ],
      profiles: {
        'oro-textil': {
          routeTitle: 'Gold and Textile Route',
          badge: 'Profile: Material eye',
          reason:
            'You stop at the exact craft: Sinú and Nasca metalwork beside the Chancay and Inca textiles that survive in Zurich and Cleveland.',
        },
        'formativo-antiguo': {
          routeTitle: 'Early Formative Route',
          badge: 'Profile: Chronicler of origins',
          reason:
            'You look for the oldest pieces in the archive: Valdivia figurines (c. 2300–2000 BCE) and Chupícuaro ceramics from before our era.',
        },
        'maya-piedra': {
          routeTitle: 'Maya and Mesoamerica Route',
          badge: 'Profile: Relief reader',
          reason:
            'You are drawn to carved and painted narratives: the limestone panel from the Usumacinta, Chocholá vessels and polychrome ceramics from Maya courts.',
        },
      },
    },
    ratings: {
      'EN CAMINO': 'ON THE WAY',
      'BUEN RASTRO': 'GOOD TRAIL',
      'GRAN RASTRO': 'GREAT TRAIL',
      'EXPEDICIÓN PERFECTA': 'PERFECT EXPEDITION',
    },
    geography: {
      zoneSubtitles: {
        'region:Mesoamérica': 'Mexico and Guatemala',
        'region:Caribe': 'Greater Antilles',
        'region:Andes': 'Colombia, Ecuador and Peru',
        'region:Amazonía': '0 works',
        'museum:cleveland': 'Cleveland, USA',
        'museum:rietberg': 'Zurich, Switzerland',
      },
      reveal: (place: string, museum: string, inventory: string) =>
        `Recorded origin: ${place}. Today it is held at ${museum} (inv. ${inventory}).`,
      noAmazonia: 'Amazonia has 0 verified works in this sample.',
      originFirst: 'First pin the piece to its region of origin.',
      wrongRegion: (label: string) => `${label} is not its region of origin.`,
      originPinned: 'Origin is already pinned: move it to Cleveland Museum or Museum Rietberg.',
      wrongMuseum: (label: string) => `It is not held at ${label}. Try the other museum.`,
    },
    guardian: {
      museumTags: {
        'Zúrich (Rietberg)': 'Zurich (Rietberg)',
        'Cleveland (CMA)': 'Cleveland (CMA)',
        'Birmingham (EE. UU.)': 'Birmingham (USA)',
        'Santiago (MCHAP)': 'Santiago (MCHAP)',
      },
      valdiviaFact: (culture: string, place: string, museum: string, date: string) =>
        `This ${culture} figure traveled from ${place} to ${museum} in 2025 · corrected dating: ${date}.`,
      uncertainFact: (culture: string, museum: string, place: string) =>
        `${culture} affiliation marked “(?)” at ${museum} · declared origin: ${place}.`,
      arrivedFact: (title: string, culture: string, place: string, museum: string, year: string, license: string) =>
        `${title} (${culture}) arrived from ${place} at ${museum} (${year}) · license ${license}.`,
      keptFact: (title: string, culture: string, date: string, museum: string, inventory: string) =>
        `${title} (${culture}, ${date}) is held today at ${museum} · inv. ${inventory}.`,
      gapValdivia: 'Date corrected: Wikidata listed +2000 CE; verified as c. 2300–2000 BCE.',
      gapUncertain: 'Uncertain attribution “(?)” and no exact excavation site.',
      gapNoQid: (museumName: string) =>
        `No Wikidata QID linked yet; catalog verified at ${museumName}.`,
      gapChimu: 'Date range narrowed from 100–1470 CE to the Chimú horizon (900–1470 CE).',
      gapNoDimensions: (place: string) => `No published dimensions; declared region: ${place}.`,
      gapNoCoordinates: (place: string, region: string) =>
        `No find-spot coordinates; declared region: ${place} (${region}).`,
      badgeDoubtfulDate: 'Doubtful date',
      badgeAttribution: 'Attribution (?)',
      badgeNoQid: 'No QID',
      badgeMissingHeight: 'Height missing',
      badgeNoMeasures: 'No measures',
      badgeNoSite: 'No site',
    },
  },
} as const;

export const TEAM_GAMES = {
  es: {
    summary: (hits: number, rounds: number, best: number) => `${hits} de ${rounds} aciertos · Mejor racha: ${best}`, total: 'Suma de las distancias disponibles', heading: 'Más juegos', geo: 'GeoCultura', 'guess-culture': 'Adivina la cultura', 'where-from': '¿De dónde es?',
    geoIntro: 'Reconoce cinco culturas con una pista regional.', cultureIntro: 'Observa diez piezas y encadena aciertos.', originIntro: 'Identifica la procedencia de diez piezas.',
    cultureQuestion: '¿A qué cultura pertenece esta pieza?', originQuestion: '¿De dónde procede esta pieza?',
    hint: 'Pista', round: 'Ronda', score: 'Puntos', correct: 'Acierto', answer: 'Respuesta correcta',
    next: 'Siguiente pieza', finish: 'Ver resultado', back: 'Volver a los juegos', result: 'Resultado',
    unavailable: 'Aún no hay suficientes piezas para esta partida.', absent: 'Distancia sin publicar',
    distance: 'Distancia aproximada entre la región de origen y el museo', credit: 'GeoCultura y trivias: ideas del equipo Byters (Roger Zambrano, Yosue Morocho, Stalin Ortega, Luis Diego Hernández Calva y Angel Hernández González).',
  },
  en: {
    summary: (hits: number, rounds: number, best: number) => `${hits} of ${rounds} correct · Best streak: ${best}`, total: 'Sum of available distances', heading: 'More games', geo: 'GeoCultura', 'guess-culture': 'Guess the culture', 'where-from': 'Where is it from?',
    geoIntro: 'Identify five cultures with regional clues.', cultureIntro: 'Study ten pieces and build a streak.', originIntro: 'Identify the origins of ten pieces.',
    cultureQuestion: 'Which culture does this piece belong to?', originQuestion: 'Where does this piece come from?',
    hint: 'Clue', round: 'Round', score: 'Points', correct: 'Correct', answer: 'Correct answer',
    next: 'Next piece', finish: 'See result', back: 'Back to games', result: 'Result',
    unavailable: 'There are too few pieces for this game yet.', absent: 'Distance unavailable',
    distance: 'Approximate distance between the region of origin and the museum', credit: 'GeoCultura and quizzes: ideas by the Byters team (Roger Zambrano, Yosue Morocho, Stalin Ortega, Luis Diego Hernández Calva and Angel Hernández González).',
  },
} as const;
