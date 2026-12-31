// Was nach einem Update unter „Das ist neu“ steht. Neue Einträge kommen ans Ende, mit der nächsthöheren Nummer.
// Die Geräte merken sich die höchste gesehene Nummer: Vergebene Nummern deshalb nie ändern oder neu benutzen.
export const NEUIGKEITEN = [
  {
    nr: 1,
    de: [
      'Mit zwei Fingern zoomen',
      'Zieh das Brett mit zwei Fingern klein und groß, statt den Knopf zu benutzen. Das geht mit Coach oder wenn du beim Einrichten „Rauszoomen erlauben“ einschaltest.',
    ],
    en: [
      'Pinch to zoom',
      'Pinch the board with two fingers to zoom out and in, instead of using the button. This works with the coach, or if you allow zooming out when you set up the game.',
    ],
  },
  {
    nr: 2,
    de: ['Neues auf einen Blick', 'Nach einem Update siehst du hier, was dazugekommen ist.'],
    en: ["What's new at a glance", 'After an update, this list shows you what has been added.'],
  },
  {
    nr: 3,
    de: [
      'Updates wirken sofort',
      'Auf dem iPhone lief nach dem Aktualisieren manchmal noch ein Teil der alten Version. Das ist behoben.',
    ],
    en: [
      'Updates take effect right away',
      'On iPhone, parts of the old version sometimes kept running after an update. This is fixed.',
    ],
  },
  {
    nr: 4,
    de: [
      'Der Coach erklärt, warum',
      'Tipps und Hinweise kommen jetzt in Stufen: erst ein Denkanstoß, dann der Zug mit Begründung, dann oft auch, warum ein naheliegender anderer Zug schwächer ist. Das gilt in Partien mit Coach und in den Tagesrätseln.',
    ],
    en: [
      'The coach explains why',
      'Hints now come in steps: first a nudge, then the move and the reason for it, then often why a tempting alternative is weaker. This works in games with the coach and in the daily puzzles.',
    ],
  },
  {
    nr: 5,
    de: [
      'Der Coach kommentiert deine Züge',
      'Nach deinem Zug sagt er dir, was daran gut war oder was der Gegner jetzt ausnutzen kann.',
    ],
    en: [
      'The coach comments on your moves',
      'After your move, it tells you what was good about it or what your opponent can now exploit.',
    ],
  },
  {
    nr: 6,
    de: [
      'Rauszoomen in den Tagesrätseln',
      'Sind die Hilfen an, kannst du das Brett auch dort rauszoomen: mit der Lupe oben rechts oder mit zwei Fingern.',
    ],
    en: [
      'Zoom out in the daily puzzles',
      'With markers on, you can now zoom out there too: with the magnifier at the top right or with two fingers.',
    ],
  },
  {
    nr: 7,
    de: [
      'Neues Menü',
      'Unten wechselst du jetzt zwischen Spielen, Rätsel, Profil und Einstellungen, auch durch Wischen. „Sofort spielen“ startet eine Partie mit deinen letzten Einstellungen. Vergangene Partien findest du im Profil.',
    ],
    en: [
      'New menu',
      'Switch between Play, Puzzles, Profile and Settings at the bottom, or by swiping. “Quick play” starts a game with your last settings. Your past games are in your profile.',
    ],
  },
];

export const NEUESTE = Math.max(...NEUIGKEITEN.map((n) => n.nr));

// Alles nach der zuletzt gesehenen Nummer, das Neueste zuerst
export const neuSeit = (gesehen, liste = NEUIGKEITEN) =>
  liste.filter((n) => n.nr > gesehen).sort((a, b) => b.nr - a.nr);
