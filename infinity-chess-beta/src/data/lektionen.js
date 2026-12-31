// Lektionen in der Reihenfolge, in der sie aufeinander aufbauen. art ist die Figur, 0 für verschiedene.
// Die ids stehen in den Browsern der Spieler: Vergebene deshalb nie ändern oder neu benutzen.
// Schritte: Vorgaben für engine.uebung, dazu zeig (Ziel markieren) und weit (herausgezoomt beginnen).
const FIGUR = [{ zeig: true, weit: true }, { weit: true }, {}, {}, { wer: true }];
const MIT_ECKE = FIGUR.map((s, i) => (i === 3 ? { ecke: true } : s)); // nur Bauer und Springer

const mitFigur = (art, schritte) => schritte.map((s) => ({ art, ...s }));

export const LEKTIONEN = [
  {
    id: 'rand',
    art: 4,
    schritte: mitFigur(4, FIGUR),
    de: ['Der Rand', 'mit dem Turm'],
    en: ['The edge', 'with the rook'],
    start: {
      de: [
        'Das Brett hat keinen Rand',
        'Vorn steht jemand im Weg? Dann geht es hinten herum: Wer hinausgeht, kommt gegenüber wieder herein. Tippe auf die markierte Figur.',
      ],
      en: [
        'The board has no edge',
        'Someone in the way? Then go around the back: leave on one side and you come in on the opposite one. Tap the marked piece.',
      ],
    },
  },
  {
    id: 'laeufer',
    art: 3,
    schritte: mitFigur(3, FIGUR),
    de: ['Läufer', 'schräg weiter'],
    en: ['Bishop', 'stays diagonal'],
    start: {
      de: [
        'Schräg bleibt schräg',
        'Der Läufer behält seine Richtung, auch über den Rand. Tippe auf die markierte Figur.',
      ],
      en: [
        'Diagonal stays diagonal',
        'The bishop keeps its direction, even across the edge. Tap the marked piece.',
      ],
    },
  },
  {
    id: 'dame',
    art: 5,
    schritte: mitFigur(5, FIGUR),
    de: ['Dame', 'gerade und schräg'],
    en: ['Queen', 'straight and diagonal'],
    start: {
      de: [
        'Turm und Läufer in einem',
        'Die Dame zieht gerade und schräg, beides auch über den Rand. Tippe auf die markierte Figur.',
      ],
      en: [
        'Rook and bishop in one',
        'The queen moves straight and diagonally, both across the edge too. Tap the marked piece.',
      ],
    },
  },
  {
    id: 'springer',
    art: 2,
    schritte: mitFigur(2, MIT_ECKE),
    de: ['Springer', 'auch über Eck'],
    en: ['Knight', 'around corners too'],
    start: {
      de: [
        'Zwei vor, eins zur Seite',
        'Das gilt auch über den Rand hinweg. Tippe auf die markierte Figur.',
      ],
      en: ['Two ahead, one to the side', 'This works across the edge too. Tap the marked piece.'],
    },
  },
  {
    id: 'bauer',
    art: 1,
    schritte: mitFigur(1, MIT_ECKE),
    de: ['Bauer', 'schlägt schräg'],
    en: ['Pawn', 'captures diagonally'],
    start: {
      de: [
        'Ein Feld schräg nach vorn',
        'So schlägt der Bauer, auch über den Rand. Tippe auf die markierte Figur.',
      ],
      en: [
        'One square diagonally ahead',
        'That is how the pawn captures, across the edge too. Tap the marked piece.',
      ],
    },
  },
  {
    id: 'gefahr',
    art: 0,
    schritte: [
      { art: 4, wer: true, zeig: true, weit: true },
      { art: 3, wer: true },
      { art: 2, wer: true },
      { art: 2, wer: true, ecke: true },
      { art: 0, wer: true },
    ],
    de: ['Gefahr', 'Wer bedroht dich?'],
    en: ['Danger', 'Who threatens you?'],
    start: {
      de: [
        'Jetzt andersherum',
        'Auch der Gegner schlägt über den Rand. Tippe auf die markierte Figur, sie bedroht deine.',
      ],
      en: [
        'Now the other way round',
        'Your opponent captures across the edge too. Tap the marked piece, it threatens yours.',
      ],
    },
  },
];
