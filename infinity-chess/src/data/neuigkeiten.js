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
];

export const NEUESTE = Math.max(...NEUIGKEITEN.map((n) => n.nr));

// Alles nach der zuletzt gesehenen Nummer, das Neueste zuerst
export const neuSeit = (gesehen, liste = NEUIGKEITEN) =>
  liste.filter((n) => n.nr > gesehen).sort((a, b) => b.nr - a.nr);
