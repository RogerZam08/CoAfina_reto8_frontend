/**
 * T-053 · Textos de la ruta Expedición (juegos), el Pasaporte y los textos de
 * lib/explorer-game.ts y lib/guardian-game.ts. ES = texto literal original.
 * Los datos de museo (cultura, título, procedencia libre) no se traducen aquí.
 */

export const COPY_GAMES = {
  es: {
    page: {
      quizEyebrow: 'PERFIL DE EXPLORADOR · 5 PREGUNTAS VISUALES',
      quizTitle: '¿Cuál es tu perfil de explorador?',
      quizReset: 'Reiniciar cuestionario',
      profileMatch: (matches: number, total: number) => `${matches} de tus ${total} elecciones apuntan a esta ruta.`,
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
        {
          prompt: '4. Al acercarte a la pieza, ¿qué detalle mirarías con lupa?',
          choices: [
            { label: 'La escena pintada', caption: 'Vaso maya' },
            { label: 'Los motivos tejidos', caption: 'Textil chancay' },
            { label: 'El gesto de la figura', caption: 'Figurilla valdivia' },
          ],
        },
        {
          prompt: '5. ¿Qué compararías en una segunda vitrina?',
          choices: [
            { label: 'Formas de vasijas mayas', caption: 'Una vasija trípode' },
            { label: 'Adornos de metal', caption: 'Un adorno frontal nasca' },
            { label: 'Figuras de arcilla', caption: 'Una figura de Chupícuaro' },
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
      quizEyebrow: 'EXPLORER PROFILE · 5 VISUAL QUESTIONS',
      quizTitle: 'What is your explorer profile?',
      profileMatch: (matches: number, total: number) => `${matches} of your ${total} choices point to this route.`,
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
        {
          prompt: '4. If you could look closer, which detail would you magnify?',
          choices: [
            { label: 'The painted scene', caption: 'A Maya vessel' },
            { label: 'The woven motifs', caption: 'A Chancay textile' },
            { label: 'The figure’s gesture', caption: 'A Valdivia figurine' },
          ],
        },
        {
          prompt: '5. What would you compare in a second display case?',
          choices: [
            { label: 'Shapes of Maya vessels', caption: 'A tripod vessel' },
            { label: 'Metal ornaments', caption: 'A Nasca forehead ornament' },
            { label: 'Clay figures', caption: 'A Chupícuaro figure' },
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

export const VISUAL_GAMES_COPY = {
  es: {
    eyebrow: 'COLECCIÓN EN JUEGO · PRUEBA VISUAL',
    heading: 'Retos visuales con la colección',
    lead: 'Tres modos rápidos para reconocer piezas reales, enlazar títulos y entrenar el ojo con el acervo.',
    memorama: {
      title: 'Memorama prehispánico',
      intro: 'Encuentra los pares de obras reales verificadas por fotografía.',
      play: 'Jugar Memorama',
    },
    matchPiece: {
      title: 'Une la pieza con su nombre',
      intro: 'Conecta cada fotografía con su título catalográfico en tres rondas.',
      play: 'Jugar Une la pieza',
    },
    museoMatch: {
      title: 'Museo Match',
      intro: 'Intercambia casillas contiguas para alinear tres o más figuras y generar cascadas.',
      play: 'Jugar Museo Match',
    },
    difficultyPrompt: 'Elige la dificultad',
    difficulties: {
      easy: 'Fácil',
      medium: 'Medio',
      hard: 'Difícil',
    },
    pairsUnit: (n: number) => `${n} pares`,
    piecesUnit: (n: number) => `${n} piezas`,
    insufficientWorks: (needed: number) =>
      `Se necesitan al menos ${needed} obras distintas con fotografía cargada.`,
    selectModePrompt: 'Selecciona un modo de partida',
    modes: {
      timed: { title: 'Contra reloj', detail: '60 segundos' },
      moves: { title: 'Límite de movimientos', detail: '25 movimientos' },
      infinite: { title: 'Modo libre', detail: 'Sin límite de tiempo ni jugadas' },
    },
    stats: {
      difficulty: 'Dificultad',
      mode: 'Modo',
      time: 'Tiempo',
      remaining: 'Restante',
      moves: 'Jugadas',
      score: 'Puntos',
      matched: 'Pares',
      round: 'Ronda',
      restart: 'Reiniciar',
      change: 'Cambiar nivel',
      backToHub: 'Volver a retos visuales',
    },
    memoryHelp: 'Destapa dos cartas para descubrir cada par de la colección.',
    revealedCard: (n: number, title: string) => `Carta ${n}: ${title}`,
    hiddenCard: (n: number) => `Carta ${n}, boca abajo`,
    memoryMiss: 'No coinciden. Observa bien antes de que se oculten.',
    memoryProgress: (done: number, total: number) => `${done} de ${total} pares completados.`,
    memWinTitle: '¡Memorama completo!',
    memWinText: 'Encontraste todos los pares de la selección visual.',
    matchHelp: 'Elige una fotografía a la izquierda y luego su título correspondiente a la derecha.',
    imageColumn: 'Fotografía',
    namesColumn: 'Título y cultura',
    matchImage: (letter: string) => `Pieza ${letter}`,
    matchMiss: 'Esa combinación no coincide (−25 pts). Intenta de nuevo.',
    matchRoundDone: (round: number) => `Ronda ${round} completada`,
    matchRoundDoneText: 'Todas las conexiones fueron correctas.',
    matchNextRound: 'Siguiente ronda',
    matchViewResults: 'Ver resultado final',
    matchWinTitle: '¡Lectura visual completada!',
    matchWinText: 'Completaste las tres rondas conectando las piezas con sus nombres.',
    museumHelp: 'Selecciona una casilla y luego una adyacente para formar filas o columnas de tres o más iguales.',
    museumKeyboard: 'Teclado: flechas para moverte por el tablero y Enter o Espacio para intercambiar.',
    tileLabel: (row: number, col: number, title: string) => `Fila ${row}, columna ${col}: ${title}`,
    emptyTile: 'Casilla vacía',
    invalidSwap: 'Ese intercambio no forma tres iguales.',
    combo: '¡Cascada de piezas!',
    reshuffled: 'Sin movimientos disponibles: tablero reorganizado.',
    finishPractice: 'Terminar práctica',
    mmOverTitle: 'Partida terminada',
    mmOverText: 'Completaste el reto de Museo Match.',
    playAgain: 'Jugar de nuevo',
  },
  en: {
    eyebrow: 'COLLECTION IN PLAY · VISUAL CHALLENGE',
    heading: 'Visual collection games',
    lead: 'Three quick modes to recognize real catalog works, match titles, and train visual memory.',
    memorama: {
      title: 'Pre-Hispanic Memory',
      intro: 'Find matching pairs of real artworks verified by photography.',
      play: 'Play Memory',
    },
    matchPiece: {
      title: 'Match the Piece',
      intro: 'Connect each photograph with its catalog title across three rounds.',
      play: 'Play Match the Piece',
    },
    museoMatch: {
      title: 'Museo Match',
      intro: 'Swap adjacent tiles to align three or more matching pieces and trigger cascades.',
      play: 'Play Museo Match',
    },
    difficultyPrompt: 'Choose difficulty',
    difficulties: {
      easy: 'Easy',
      medium: 'Medium',
      hard: 'Hard',
    },
    pairsUnit: (n: number) => `${n} pairs`,
    piecesUnit: (n: number) => `${n} works`,
    insufficientWorks: (needed: number) =>
      `At least ${needed} distinct artworks with photos are needed.`,
    selectModePrompt: 'Choose a game mode',
    modes: {
      timed: { title: 'Timed', detail: '60 seconds' },
      moves: { title: 'Move limit', detail: '25 moves' },
      infinite: { title: 'Free practice', detail: 'No time or move limit' },
    },
    stats: {
      difficulty: 'Difficulty',
      mode: 'Mode',
      time: 'Time',
      remaining: 'Remaining',
      moves: 'Moves',
      score: 'Score',
      matched: 'Pairs',
      round: 'Round',
      restart: 'Restart',
      change: 'Change level',
      backToHub: 'Back to visual games',
    },
    memoryHelp: 'Flip two cards at a time to uncover every matching pair.',
    revealedCard: (n: number, title: string) => `Card ${n}: ${title}`,
    hiddenCard: (n: number) => `Card ${n}, face down`,
    memoryMiss: 'Not a match. Remember their positions before they flip back.',
    memoryProgress: (done: number, total: number) => `${done} of ${total} pairs matched.`,
    memWinTitle: 'Memory complete!',
    memWinText: 'You uncovered all matching pairs in the selection.',
    matchHelp: 'Pick an artwork photograph on the left, then select its matching title on the right.',
    imageColumn: 'Photograph',
    namesColumn: 'Title and culture',
    matchImage: (letter: string) => `Piece ${letter}`,
    matchMiss: 'Those do not match (−25 pts). Try another pair.',
    matchRoundDone: (round: number) => `Round ${round} complete`,
    matchRoundDoneText: 'All pairs in this round matched correctly.',
    matchNextRound: 'Next round',
    matchViewResults: 'See final results',
    matchWinTitle: 'Visual reading complete!',
    matchWinText: 'You completed all three rounds matching pieces to their titles.',
    museumHelp: 'Select one tile and then an adjacent tile to align three or more in a row or column.',
    museumKeyboard: 'Keyboard: arrow keys move across the board, Enter or Space selects and swaps.',
    tileLabel: (row: number, col: number, title: string) => `Row ${row}, column ${col}: ${title}`,
    emptyTile: 'Empty tile',
    invalidSwap: 'That swap does not line up three matching pieces.',
    combo: 'Cascade match!',
    reshuffled: 'No moves left: board reshuffled.',
    finishPractice: 'Finish practice',
    mmOverTitle: 'Game over',
    mmOverText: 'You finished the Museo Match challenge.',
    playAgain: 'Play again',
  },
} as const;

export const TEAM_GAMES = {
  es: {
    summary: (hits: number, rounds: number, best: number) => `${hits} de ${rounds} aciertos · Mejor racha: ${best}`, heading: 'Más juegos', 'guess-culture': 'Adivina la cultura', 'where-from': '¿De dónde es?',
    cultureIntro: 'Lee el material y la datación para reconocer la cultura de cinco piezas.',
    originIntro: 'Sigue las pistas de cinco obras hasta su país o área de origen.',
    play: 'Jugar', moreClues: 'Ver otra pista', discover: 'Descubrir mi perfil',
    profile: 'Perfil de explorador', profileIntro: 'Elige lo que más te interesa y descubre tu ruta por la colección.',
    cultureRecord: (museum: string, answer: string) => `La ficha de ${museum} registra esta atribución cultural: ${answer}.`,
    provenance: (place: string) => `Su procedencia registrada es «${place}».`,
    originRecord: (place: string, answer: string) => place === answer ? `La ficha sitúa su origen en ${answer}.` : `La ficha sitúa su origen en «${place}», en el área de ${answer}.`,
    picked: (answer: string) => `Elegiste ${answer}.`,
    cultureQuestion: '¿A qué cultura pertenece esta pieza?', originQuestion: '¿De dónde procede esta pieza?',
    hint: 'Pista', round: 'Ronda', score: 'Puntos', correct: 'Acierto', answer: 'Respuesta correcta',
    next: 'Siguiente pieza', finish: 'Ver resultado', back: 'Volver a los juegos', result: 'Resultado',
    unavailable: 'Aún no hay suficientes piezas para esta partida.', credit: 'GeoCultura y trivias: ideas del equipo Byters (Roger Zambrano, Yosue Morocho, Stalin Ortega, Luis Diego Hernández Calva y Angel Hernández González).',
  },
  en: {
    summary: (hits: number, rounds: number, best: number) => `${hits} of ${rounds} correct · Best streak: ${best}`, heading: 'More games', 'guess-culture': 'Guess the culture', 'where-from': 'Where is it from?',
    cultureIntro: 'Read the materials and dates to identify the cultures of five works.',
    originIntro: 'Follow the clues to trace five works to their country or area of origin.',
    play: 'Play', moreClues: 'Show another clue', discover: 'Find my profile',
    profile: 'Explorer profile', profileIntro: 'Choose what interests you and find your own route through the collection.',
    cultureRecord: (museum: string, answer: string) => `The record from ${museum} lists its cultural attribution as ${answer}.`,
    provenance: (place: string) => `Its recorded origin is “${place}”.`,
    originRecord: (place: string, answer: string) => place === answer ? `The record places its origin in ${answer}.` : `The recorded place of origin, “${place}”, matches the answer ${answer}.`,
    picked: (answer: string) => `You chose ${answer}.`,
    cultureQuestion: 'Which culture does this piece belong to?', originQuestion: 'Where does this piece come from?',
    hint: 'Clue', round: 'Round', score: 'Points', correct: 'Correct', answer: 'Correct answer',
    next: 'Next piece', finish: 'See result', back: 'Back to games', result: 'Result',
    unavailable: 'There are too few pieces for this game yet.', credit: 'GeoCultura and quizzes: ideas by the Byters team (Roger Zambrano, Yosue Morocho, Stalin Ortega, Luis Diego Hernández Calva and Angel Hernández González).',
  },
} as const;

// T-080 · GeoCultura del equipo Byters como juego principal de /games.
export const GEOCULTURA_COPY = {
  es: {
    eyebrow: (n: string) => `GeoCultura · ${n} piezas con región y museo verificados`,
    title: '¿De dónde viene esta obra?',
    intro:
      'Observa la pieza, su material y su época. Elige su cultura de origen y descubre a qué distancia de su región se conserva hoy.',
    round: 'Ronda',
    points: 'Puntos',
    restart: 'Nueva partida',
    loading: 'Preparando cinco piezas del catálogo…',
    unavailable: 'Aún no hay suficientes piezas verificadas para una partida. Vuelve a cargar la página en unos segundos.',
    imageAlt: 'Obra precolombina por identificar',
    clueType: 'Tipo',
    clueMaterial: 'Material',
    clueDate: 'Datación',
    clueRegion: 'Pista · región',
    question: '¿A qué cultura pertenece esta pieza?',
    yourAnswer: 'Tu respuesta',
    rightAnswer: 'Respuesta correcta',
    correct: 'Correcto.',
    wrong: 'No exactamente.',
    streak: (n: number) => `Racha: ${n} aciertos seguidos.`,
    firstHit: 'Identificaste bien la cultura de origen.',
    belongs: (culture: string) => `Esta obra es ${culture}.`,
    whyCorrect: (culture: string, place: string, region: string) =>
      place ? `Es ${culture}: procede de ${place} (${region}).` : `Es ${culture}, de la región ${region}.`,
    whyOtherRegion: (chosen: string, chosenRegion: string, culture: string, region: string, place: string) =>
      `${chosen} pertenece a la región ${chosenRegion}. Esta pieza es ${culture} y viene de la región ${region}${place ? `: ${place}` : ''}.`,
    whySameRegion: (chosen: string, region: string, culture: string, place: string) =>
      `${chosen} también es de la región ${region}, pero esta pieza se atribuye a ${culture}${place ? ` (${place})` : ''}.`,
    whyUnknown: (culture: string, place: string) => `Esta pieza se atribuye a ${culture}${place ? ` (${place})` : ''}.`,
    kept: (museum: string, country: string) => `Hoy se conserva en ${museum} (${country}).`,
    revealed: 'Ficha revelada',
    earned: (n: number) => `+${n} pts`,
    kmNote: 'Distancia aproximada, desde el centro de su región de origen hasta el museo.',
    kmAbsent: 'Sin distancia: falta la ubicación del museo o de la región.',
    record: 'Ver ficha completa',
    next: 'Siguiente obra',
    finish: 'Ver resumen final',
    doneEyebrow: 'Partida completa',
    doneTitle: (hits: number, total: number, score: string) =>
      `${hits} de ${total} culturas identificadas · ${score} pts`,
    doneKm: (km: string, count: number) =>
      `Estas ${count} piezas se conservan, en total, a unos ${km} km de sus regiones de origen.`,
    bestStreak: (n: number) => `Mejor racha: ${n}`,
    playAgain: 'Jugar con cinco obras nuevas',
    hit: 'Acierto',
    miss: 'Fallo',
    shortcutHint: 'Teclas 1 a 4 para responder · Enter para seguir',
    progressSr: (hits: number, misses: number) => `${hits} aciertos y ${misses} fallos hasta ahora.`,
    youChose: (culture: string) => `Elegiste ${culture}`,
    credit: 'GeoCultura: juego del equipo Byters (Roger Zambrano, Yosue Morocho, Stalin Ortega, Luis Diego Hernández Calva y Angel Hernández González), con datos del catálogo verificado.',
  },
  en: {
    eyebrow: (n: string) => `GeoCultura · ${n} pieces with verified region and museum`,
    title: 'Where does this work come from?',
    intro:
      'Look at the piece, its material and its period. Choose its culture of origin and find out how far from its region it is kept today.',
    round: 'Round',
    points: 'Points',
    restart: 'New game',
    loading: 'Preparing five pieces from the catalog…',
    unavailable: 'There are not enough verified pieces for a game yet. Reload the page in a few seconds.',
    imageAlt: 'Pre-Columbian work to identify',
    clueType: 'Type',
    clueMaterial: 'Material',
    clueDate: 'Date',
    clueRegion: 'Clue · region',
    question: 'Which culture does this piece belong to?',
    yourAnswer: 'Your answer',
    rightAnswer: 'Correct answer',
    correct: 'Correct.',
    wrong: 'Not quite.',
    streak: (n: number) => `Streak: ${n} correct in a row.`,
    firstHit: 'You identified its culture of origin.',
    belongs: (culture: string) => `This work is ${culture}.`,
    whyCorrect: (culture: string, place: string, region: string) =>
      place ? `It is ${culture}: it comes from ${place} (${region}).` : `It is ${culture}, from the ${region} region.`,
    whyOtherRegion: (chosen: string, chosenRegion: string, culture: string, region: string, place: string) =>
      `${chosen} belongs to the ${chosenRegion} region. This piece is ${culture} and comes from the ${region} region${place ? `: ${place}` : ''}.`,
    whySameRegion: (chosen: string, region: string, culture: string, place: string) =>
      `${chosen} is also from the ${region} region, but this piece is attributed to ${culture}${place ? ` (${place})` : ''}.`,
    whyUnknown: (culture: string, place: string) => `This piece is attributed to ${culture}${place ? ` (${place})` : ''}.`,
    kept: (museum: string, country: string) => `Today it is kept at ${museum} (${country}).`,
    revealed: 'Record revealed',
    earned: (n: number) => `+${n} pts`,
    kmNote: 'Approximate distance, from the centre of its region of origin to the museum.',
    kmAbsent: 'No distance: the museum or region location is missing.',
    record: 'Open full record',
    next: 'Next work',
    finish: 'See final summary',
    doneEyebrow: 'Game complete',
    doneTitle: (hits: number, total: number, score: string) =>
      `${hits} of ${total} cultures identified · ${score} pts`,
    doneKm: (km: string, count: number) =>
      `In total, these ${count} pieces are kept about ${km} km from their regions of origin.`,
    bestStreak: (n: number) => `Best streak: ${n}`,
    playAgain: 'Play with five new works',
    hit: 'Correct',
    miss: 'Missed',
    shortcutHint: 'Keys 1 to 4 to answer · Enter to continue',
    progressSr: (hits: number, misses: number) => `${hits} correct and ${misses} missed so far.`,
    youChose: (culture: string) => `You chose ${culture}`,
    credit: 'GeoCultura: a game by the Byters team (Roger Zambrano, Yosue Morocho, Stalin Ortega, Luis Diego Hernández Calva and Angel Hernández González), built on verified catalog data.',
  },
} as const;
