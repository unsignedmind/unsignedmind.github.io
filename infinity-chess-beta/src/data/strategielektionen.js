// Strategie-Lektionen in der Reihenfolge einer Partie. Die ids stehen in den Browsern der Spieler: Vergebene nie ändern
// oder neu benutzen. bild ist [Figur, Seite], uebung eine Auswahl aus features/lernen/strategieaufgabe.js.
// Je Lektion zwei Seiten zum Umschalten. b: Stellung auf 5 × 5 (engine/notation.js), wahl: markiertes Feld,
// gut, schlecht, antwort: Züge [von, nach], die als Pfeil erscheinen, antwort ist der Zug des Gegners darauf.
// beleg: Ergebnis von Partien gleich starker Bots auf 5 × 5, 242 bis 1942 Partien je Wert, siehe tools/strategie/.
export const STRATEGIEN = [
  {
    id: 'st-aufstellen',
    bild: [1, 0],
    uebung: 'setzen',
    gruppe: { de: 'Aufstellen', en: 'Placing pieces' },
    de: ['Bauern zuerst', 'Die Starken zum Schluss'],
    en: ['Pawns first', 'Save the strong ones for last'],
    seiten: [
      {
        knopf: { de: 'Erst die Bauern', en: 'Pawns first' },
        b: '2n4P5P4p6',
        text: {
          de: [
            'Zeig noch nicht, was du vorhast',
            'Ein Bauer verrät wenig. Stell ihn zuerst auf und schau, wohin der Gegner seine Figuren setzt.',
          ],
          en: [
            "Don't show your plan yet",
            'A pawn gives little away. Place it first and see where your opponent puts their pieces.',
          ],
        },
      },
      {
        knopf: { de: 'Dann der Turm', en: 'Then the rook' },
        b: '1Bn4P1r2bP1P1Rpp3N1',
        gut: [
          [17, 12],
          [17, 18],
          [17, 2],
        ],
        text: {
          de: [
            'Jetzt sitzt der Turm',
            'Wer nicht anfängt, setzt auf 5 × 5 die letzte Figur. Hier bedroht dein Turm drei Figuren zugleich, eine davon über den Rand.',
          ],
          en: [
            'Now the rook fits',
            'If you do not move first, you place the last piece on 5 × 5. Here your rook threatens three pieces at once, one of them across the edge.',
          ],
        },
      },
    ],
    beleg: {
      zahl: 78,
      de: 'so oft gewinnt „Bauern zuerst“ gegen „Turm zuerst“. Auf 7 × 7 bringt es nichts.',
      en: 'of games are won by “pawns first” against “rook first”. On 7 × 7 it makes no difference.',
    },
    satz: {
      de: 'Erst die Bauern, zuletzt der Turm.',
      en: 'Pawns first, the rook last.',
    },
  },
  {
    id: 'st-laufen',
    bild: [5, 0],
    uebung: 'laufen',
    gruppe: { de: 'Ziehen und schlagen', en: 'Moving and capturing' },
    de: ['Bauern laufen lassen', 'Aus dem Kleinsten wird die Dame'],
    en: ['Let pawns run', 'The smallest becomes a queen'],
    seiten: [
      {
        knopf: { de: 'Vorher', en: 'Before' },
        b: '2p1P1pR8P1n6',
        gut: [[4, 24]],
        text: {
          de: [
            'Nur noch ein Schritt',
            'Dein Bauer oben rechts steht vor dem gegnerischen Rand. Geht er weiter, wird er zur Dame.',
          ],
          en: [
            'Just one more step',
            "Your pawn at the top right is at your opponent's edge. One more step and it becomes a queen.",
          ],
        },
      },
      {
        knopf: { de: 'Ein Zug später', en: 'One move later' },
        b: '2p3pR8P1n5Q',
        wahl: 24,
        text: {
          de: [
            'Aus Bauer wird Dame',
            'Er kommt unten wieder herein und ist jetzt deine stärkste Figur. Schau vorher, ob ihn dort jemand schlagen kann.',
          ],
          en: [
            'Pawn becomes queen',
            'It comes back in at the bottom and is now your strongest piece. Check first whether anyone can capture it there.',
          ],
        },
      },
    ],
    beleg: {
      zahl: 34,
      schlecht: true,
      de: 'so selten gewinnt, wer seine Bauern nie vorzieht.',
      en: 'of games are won by someone who never advances their pawns.',
    },
    satz: {
      de: 'Lass den Bauern laufen, wenn ihn am Ziel niemand schlagen kann.',
      en: 'Let the pawn run if no one can capture it where it lands.',
    },
  },
  {
    id: 'st-schau',
    bild: [3, 1],
    uebung: 'schau',
    de: ['Schau vor dem Schlag', 'Kann jemand zurückschlagen?'],
    en: ['Look before you capture', 'Can anyone recapture?'],
    seiten: [
      {
        knopf: { de: 'Die Falle', en: 'The trap' },
        b: '2P6n2p1R6Pr2',
        schlecht: [[14, 12]],
        antwort: [22, 12],
        text: {
          de: [
            'Der Bauer ist gedeckt',
            'Dein Turm könnte ihn schlagen. Danach schlägt der dunkle Turm von unten zurück: Turm weg für einen Bauern.',
          ],
          en: [
            'The pawn is protected',
            'Your rook could capture it. Then the dark rook recaptures from below: a rook lost for a pawn.',
          ],
        },
      },
      {
        knopf: { de: 'Besser', en: 'Better' },
        b: '2P6n2p1R6Pr2',
        gut: [[14, 9]],
        text: {
          de: [
            'Den Springer deckt niemand',
            'Ihn bekommst du umsonst. Eine gedeckte Figur schlägst du nur, wenn sie mindestens so stark ist wie deine.',
          ],
          en: [
            'No one protects the knight',
            'You get it for free. Only capture a protected piece if it is at least as strong as yours.',
          ],
        },
      },
    ],
    beleg: {
      zahl: 23,
      schlecht: true,
      de: 'so selten gewinnt, wer immer schlägt, sobald es geht.',
      en: 'of games are won by someone who captures whenever they can.',
    },
    satz: {
      de: 'Schau vor jedem Schlag, wer zurückschlagen kann.',
      en: 'Before every capture, check who can recapture.',
    },
  },
  {
    id: 'st-stark',
    bild: [4, 1],
    uebung: 'stark',
    de: ['Die Stärkste zuerst', 'Turm vor Bauer'],
    en: ['Strongest first', 'Rook before pawn'],
    seiten: [
      {
        knopf: { de: 'Der Bauer', en: 'The pawn' },
        b: '2pR2p6r4P6',
        schlecht: [[3, 2]],
        antwort: [13, 18],
        text: {
          de: [
            'Bauer weg, Partie weg',
            'Der dunkle Turm schlägt deinen Bauern. Du hast nur noch eine Figur und verlierst.',
          ],
          en: [
            'Pawn gone, game gone',
            'The dark rook captures your pawn. You have only one piece left and lose.',
          ],
        },
      },
      {
        knopf: { de: 'Der Turm', en: 'The rook' },
        b: '2pR2p6r4P6',
        gut: [[3, 13]],
        text: {
          de: [
            'Die Gefahr ist vom Brett',
            'Nimm die stärkste Figur, die du gefahrlos bekommst: Dame vor Turm, dann Läufer und Springer, zuletzt der Bauer.',
          ],
          en: [
            'The danger is off the board',
            'Take the strongest piece you can get safely: queen before rook, then bishop and knight, the pawn last.',
          ],
        },
      },
    ],
    beleg: {
      zahl: 7,
      schlecht: true,
      de: 'so selten gewinnt, wer immer die kleinste Figur schlägt.',
      en: 'of games are won by someone who always captures the smallest piece.',
    },
    satz: {
      de: 'Nimm die stärkste Figur, die du gefahrlos bekommst.',
      en: 'Take the strongest piece you can get safely.',
    },
  },
  {
    id: 'st-hinten',
    bild: [2, 0],
    uebung: 'hinten',
    de: ['Von hinten angreifen', 'Der Rand ist ein Weg'],
    en: ['Attack from behind', 'The edge is a path'],
    seiten: [
      {
        knopf: { de: 'Nur das Brett', en: 'Just the board' },
        b: '1N7r7p2B3b',
        wahl: 1,
        rand: 0,
        text: {
          de: [
            'Sieht sicher aus',
            'Der dunkle Turm steht weit weg von deinem Springer. Oder doch nicht?',
          ],
          en: ['Looks safe', 'The dark rook is far away from your knight. Or is it?'],
        },
      },
      {
        knopf: { de: 'Mit Rand', en: 'With the edge' },
        b: '1N7r7p2B3b',
        gut: [[1, 9]],
        text: {
          de: [
            'Zwei zur Seite, eins nach unten',
            'Über den Rand schlägt dein Springer den Turm. Such bei jedem Zug auch hinter dem Brett, für dich und für den Gegner.',
          ],
          en: [
            'Two across, one down',
            'Your knight captures the rook across the edge. On every move, look beyond the board too, for you and for your opponent.',
          ],
        },
      },
    ],
    beleg: {
      zahl: 10,
      schlecht: true,
      de: 'so selten gewinnt, wer nie über den Rand zieht, auch nicht mit Bauern.',
      en: 'of games are won by someone who never crosses the edge, not even with pawns.',
    },
    satz: {
      de: 'Such bei jedem Zug auch hinter dem Rand.',
      en: 'On every move, look beyond the edge too.',
    },
  },
  {
    id: 'st-stellen',
    bild: [3, 0],
    uebung: 'stellen',
    de: ['Stellen statt schlagen', 'Ein ruhiger Zug bringt oft mehr'],
    en: ['Position over capture', 'A quiet move often gains more'],
    seiten: [
      {
        knopf: { de: 'Der Schlag', en: 'The capture' },
        b: 'N4pn6p4PP5',
        schlecht: [[19, 13]],
        antwort: [6, 13],
        text: {
          de: [
            'Nur ein Tausch',
            'Dein Bauer könnte den Bauern in der Mitte schlagen. Der Springer schlägt zurück, und du hast nichts gewonnen.',
          ],
          en: [
            'Just a trade',
            'Your pawn could capture the pawn in the middle. The knight recaptures, and you have gained nothing.',
          ],
        },
      },
      {
        knopf: { de: 'Der ruhige Zug', en: 'The quiet move' },
        b: 'N4pn6p4PP5',
        gut: [[0, 16]],
        gabel: true, // die bedrohten Figuren einkreisen
        text: {
          de: [
            'Zwei auf einmal',
            'Der Springer geht über den Rand und bedroht beide Bauern zugleich. Nur einen kann der Gegner retten.',
          ],
          en: [
            'Two at once',
            'The knight goes across the edge and threatens both pawns at once. Your opponent can only save one.',
          ],
        },
      },
    ],
    beleg: {
      zahl: 24,
      de: 'so oft ist ein ruhiger Zug besser, obwohl du schlagen könntest.',
      en: 'of the time a quiet move is better, even though you could capture.',
      notiz: {
        de: 'Aus 302 Stellungen von Bot-Partien auf 5 × 5.',
        en: 'From 302 positions in bot games on 5 × 5.',
      },
    },
    satz: {
      de: 'Frag dich vor einem Schlag: Steht eine Figur woanders noch besser?',
      en: 'Before you capture, ask yourself: would a piece do more on another square?',
    },
  },
  {
    id: 'st-halten',
    bild: [4, 0],
    uebung: 'halten',
    gruppe: { de: 'Zu Ende spielen', en: 'Finishing the game' },
    de: ['Vorsprung halten', 'Führen reicht oft schon'],
    en: ['Keep your lead', 'Being ahead is often enough'],
    seiten: [
      {
        knopf: { de: '1 Figur vorn', en: '1 piece ahead' },
        bilanz: [1, 2],
        text: {
          de: [
            'Die Zeit spielt für dich',
            'Nach 10 Zügen pro Seite ohne Schlagen gewinnt, wer weniger Figuren verloren hat. Lass also nichts ungedeckt stehen.',
          ],
          en: [
            'Time is on your side',
            'After 10 moves per side without a capture, whoever has lost fewer pieces wins. So leave nothing unprotected.',
          ],
        },
        beleg: {
          zahl: 59,
          de: 'so oft gewinnt, wer im Lauf der Partie eine Figur vorn liegt.',
          en: 'of games are won by whoever gets one piece ahead during the game.',
        },
      },
      {
        knopf: { de: '2 Figuren vorn', en: '2 pieces ahead' },
        bilanz: [2, 4],
        text: {
          de: [
            'Ein Schlag fehlt noch',
            'Der Gegner hat nur noch zwei Figuren. Schlägst du eine davon, hast du gewonnen, auch wenn sie gedeckt ist.',
          ],
          en: [
            'One capture to go',
            'Your opponent has only two pieces left. Capture one of them and you win, even if it is protected.',
          ],
        },
        beleg: {
          zahl: 96,
          de: 'so oft gewinnt, wer im Lauf der Partie zwei Figuren vorn liegt.',
          en: 'of games are won by whoever gets two pieces ahead during the game.',
        },
      },
    ],
    satz: {
      de: 'Wer führt, muss nichts riskieren. Halte deine Figuren gedeckt.',
      en: 'When you are ahead, there is no need for risks. Keep your pieces protected.',
    },
  },
  {
    id: 'st-remis',
    bild: [1, 0],
    uebung: 'remis',
    de: ['Remis retten', 'Durchhalten statt verlieren'],
    en: ['Save a draw', 'Hold on instead of losing'],
    seiten: [
      {
        knopf: { de: 'Gleich viel verloren', en: 'Equal losses' },
        bilanz: [2, 2],
        text: {
          de: [
            'Übersteh 10 Züge',
            'Der Gegner steht stärker und du kommst nicht zum Schlagen? Schlägt 10 Züge pro Seite niemand, ist es Remis. Es zählt nur, wer wie viele Figuren verloren hat.',
          ],
          en: [
            'Survive 10 moves',
            'Your opponent is stronger and you cannot capture anything? If no one captures for 10 moves per side, it is a draw. All that counts is how many pieces each side has lost.',
          ],
        },
      },
      {
        knopf: { de: 'Mehr verloren', en: 'More losses' },
        bilanz: [3, 2],
        text: {
          de: [
            'Dann hilft Abwarten nicht',
            'Wer mehr Figuren verloren hat, verliert nach den 10 Zügen. Du musst vorher noch eine schlagen.',
          ],
          en: [
            'Then waiting does not help',
            'Whoever has lost more pieces loses after the 10 moves. You need to capture one before that.',
          ],
        },
      },
    ],
    beleg: {
      zahl: 13,
      de: 'der Partien enden so: 10 Züge lang schlägt niemand, dann wird gezählt.',
      en: 'of games end this way: no one captures for 10 moves, then losses are counted.',
      notiz: {
        de: 'Aus 1172 Partien gleich starker Bots auf 5 × 5.',
        en: 'From 1172 games between equally strong bots on 5 × 5.',
      },
    },
    satz: {
      de: 'Kommst du nicht mehr zum Schlagen, dann lass dich auch nicht schlagen.',
      en: 'If you cannot capture any more, do not let yourself be captured either.',
    },
  },
];
