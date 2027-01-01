// Sätze des Coaches. Jede Aussage stützt sich auf engine.folgen oder die Suche, nichts ist vorgeschrieben.
import * as engine from '../engine/index.js';
import type { Folgen, Ratschlag, Urteil, Vergleich } from '../engine/index.js';
import { feldname, wegname } from '../i18n/feldnamen.ts';
import { AKK, L, NAME } from '../i18n/sprache.ts';
import { koordAn as koordinatenAn } from '../state/abfragen.ts';
import { vorliebenLager } from '../state/partie.ts';
import { nachZug } from '../state/stellung.ts';
import type { Blasentext, Rat, Stellung, Zug } from '../state/typen.ts';
import { chance } from './chance.ts';
import { istVerloren } from './wende.ts';

// Wer so einen Text zeigt, muss vorliebenLager (koord) abonnieren
const koordAn = () => koordinatenAn(vorliebenLager.lies().v);

const gross = (t: string) => t[0].toUpperCase() + t.slice(1);
const reihe = (l: readonly string[]): string | undefined =>
  l.length > 1 ? l.slice(0, -1).join(', ') + L(' und ', ' and ') + l.at(-1) : l[0];

// Figuren mit Artikel oder Besitzer
const der = (t: number) => L((t === 5 ? 'die ' : 'der ') + NAME[t], 'the ' + NAME[t].toLowerCase());
const deinen = (t: number) =>
  L(AKK[t].replace(/^de/, 'deine').replace(/^die /, 'deine '), AKK[t].replace('the', 'your'));
const er = (t: number) => L(t === 5 ? 'Sie' : 'Er', 'It');

const feld = (g: Stellung, s: number) => (koordAn() ? ' ' + feldname(g.f.n, s) : '');

// „Dame c4 schlägt Springer e4“, „Bauer a3 nach a2, über den Rand“
function zugname(g: Stellung, m: Zug): string {
  const opfer = Math.abs(g.b[m.to]);
  const wohin = opfer
    ? L(' schlägt ', ' captures ') + NAME[opfer] + feld(g, m.to)
    : koordAn()
      ? L(' nach', ' to') + feld(g, m.to)
      : '';
  return NAME[m.t] + feld(g, m.from) + wohin + wegname(g, m);
}

// Bis zu drei Gründe für den Zug, leer wenn keiner ins Auge fällt
function gruende(m: Zug, f: Folgen): string[] {
  const l: string[] = [];
  if (f.opfer) l.push(L('schlägt ', 'captures ') + AKK[f.opfer]);
  if (f.dame) l.push(L('wird zur Dame', 'promotes to a queen'));
  if (f.flucht) l.push(L('bringt sich in Sicherheit', 'moves to safety'));
  const [a, b] = f.ziele;
  if (f.ziele.length === 2 && a !== b)
    l.push(L(`greift ${AKK[a]} und ${AKK[b]} an`, `attacks ${AKK[a]} and ${AKK[b]}`));
  else if (f.ziele.length > 1)
    l.push(
      L(`greift ${f.ziele.length} Figuren zugleich an`, `attacks ${f.ziele.length} pieces at once`),
    );
  else if (a) l.push(L('greift ' + AKK[a] + ' an', 'attacks ' + AKK[a]));
  if (f.deckt) l.push(L('deckt ', 'protects ') + AKK[f.deckt]);
  if (m.from < 0 && f.sicher) l.push(L('steht dort sicher', 'is safe there'));
  return l.slice(0, 3);
}

// Was die Suche über den Ausgang weiß
function ausblick(g: Stellung, m: Zug): string {
  const w = m.w || 0,
    rest = engine.WIN - Math.abs(w);
  if (rest >= 100 || engine.setzen(g)) return '';
  if (w < 0)
    return L(
      ' Gegen gutes Spiel ist die Partie verloren, das hält am längsten durch.',
      ' Against good play the game is lost, this holds out longest.',
    );
  return rest <= 1
    ? L(' Damit ist die Partie gewonnen.', ' That wins the game.')
    : L(' Von hier aus kannst du den Sieg erzwingen.', ' From here you can force a win.');
}

// Kurze Begründung in einem Satz
export function begruende(g: Stellung, m: Zug, ohneAusblick = false): string {
  if (m.from < 0 && g.blind)
    return L(
      'Bewährt sich gegen viele mögliche Aufstellungen des Gegners.',
      'Holds up well against many possible enemy setups.',
    );
  const satz =
    reihe(gruende(m, engine.folgen(g, m))) ??
    L('hält die Stellung am besten zusammen', 'holds the position together best');
  return gross(satz) + '.' + (ohneAusblick ? '' : ausblick(g, m));
}

// Warum die Gründe etwas bringen: was nach der Antwort des Gegners bleibt
function wirkung(f: Folgen): string {
  if (f.bleibtDran)
    return L(
      ' Egal, was als Antwort kommt: Danach kannst du wieder etwas schlagen.',
      ' Whatever the reply, you can capture something again next.',
    );
  if (f.opfer && f.sicher && !f.flucht)
    return L(' Zurückschlagen geht nicht.', ' It cannot be captured back.');
  if (f.opfer && f.gedeckt && !f.sicher)
    return L(
      ' Wird zurückgeschlagen, kannst du wieder schlagen.',
      ' If it is captured back, you can capture again.',
    );
  return '';
}

// Rätsel mit noch n eigenen Zügen einschließlich diesem
const raetselAusblick = (n: number) =>
  n === 1
    ? L(
        ' Damit bleibt Dunkel nur eine Figur, du gewinnst.',
        ' That leaves Dark with one piece, you win.',
      )
    : L(
        ` Danach ${n === 2 ? 'reicht dir ein weiterer Zug' : `reichen dir ${n - 1} weitere Züge`} zum Sieg, egal, was Dunkel antwortet.`,
        ` After that you need just ${n === 2 ? 'one more move' : `${n - 1} more moves`} to win, whatever Dark replies.`,
      );

// Begründung in voller Länge. genannt: Dass der Zug schlägt, steht schon in der Überschrift.
function warum(g: Stellung, m: Zug, n: number, genannt = false): string {
  const f = engine.folgen(g, m),
    l = gruende(m, f).slice(genannt && f.opfer ? 1 : 0),
    ende = n ? raetselAusblick(n) : wirkung(f) + ausblick(g, m);
  if (l.length) return gross(reihe(l) ?? '') + '.' + ende;
  return ende.trim() || begruende(g, m, true);
}

// Verrät nur Figur und Idee
function denkanstoss(g: Stellung, m: Zug): Blasentext {
  const f = engine.folgen(g, m);
  const l: string[] = [];
  if (f.opfer) l.push(L('etwas schlagen', 'capture something'));
  if (f.dame) l.push(L('zur Dame werden', 'become a queen'));
  if (f.flucht) l.push(L('sich in Sicherheit bringen', 'get to safety'));
  if (f.ziele.length > 1)
    l.push(L('mehrere Figuren zugleich angreifen', 'attack several pieces at once'));
  else if (f.ziele.length) l.push(L('eine Figur angreifen', 'attack a piece'));
  if (f.deckt) l.push(L('eine bedrohte Figur decken', 'protect a threatened piece'));
  return {
    titel: L(`Schau dir ${deinen(m.t)} an`, `Look at ${deinen(m.t)}`),
    text: l.length
      ? L(
          `${er(m.t)} kann mit einem Zug ${reihe(l.slice(0, 3))}. Siehst du, wie?`,
          `In one move it can ${reihe(l.slice(0, 3))}. Can you see how?`,
        )
      : L(
          `${er(m.t)} steht auf einem anderen Feld besser. Siehst du, auf welchem?`,
          'It stands better on another square. Can you see which one?',
        ),
  };
}

// Die Antwort q des Gegners auf den Zug m. zeit: 'dann' im Vergleich, 'droht' oder 'geschehen' nach dem Zug
function gegenzug(
  g: Stellung,
  m: Zug,
  q: Zug | null,
  zeit: 'dann' | 'droht' | 'geschehen',
): string {
  if (!q || q.from < 0) return '';
  const h = nachZug(g, m);
  const opfer = Math.abs(h.b[q.to]),
    weg = wegname(h, q);
  if (opfer) {
    const wer = der(q.t) + feld(h, q.from),
      wen = deinen(opfer) + feld(h, q.to);
    if (zeit === 'dann')
      return L(`Dann schlägt ${wer} ${wen}${weg}.`, `Then ${wer} captures ${wen}${weg}.`);
    if (zeit === 'droht')
      return L(
        `Danach kann ${wer} ${wen} schlagen${weg}.`,
        `After that ${wer} can capture ${wen}${weg}.`,
      );
    return gross(L(`${wer} schlägt ${wen}${weg}.`, `${wer} captures ${wen}${weg}.`));
  }
  const rettet = engine.folgen(h, q).flucht
    ? L(', und die Figur ist in Sicherheit', ', and that piece is safe')
    : '';
  if (zeit === 'droht')
    return L(
      `Stark ist danach ${zugname(h, q)}${rettet}.`,
      `Strong after that: ${zugname(h, q)}${rettet}.`,
    );
  return L(
    `${zeit === 'dann' ? 'Dann kommt' : 'Es kommt'} als Antwort ${zugname(h, q)}${rettet}.`,
    `${zeit === 'dann' ? 'Then the' : 'The'} reply is ${zugname(h, q)}${rettet}.`,
  );
}

const absatz = (...l: (string | false | undefined)[]) => l.filter(Boolean).join(' ');

// Warum nicht der verlockende andere Zug?
function vergleich(g: Stellung, { m, antwort, w = 0, ges = 0 }: Vergleich, n: number): Blasentext {
  const titel = L(`Warum nicht „${zugname(g, m)}“?`, `Why not “${zugname(g, m)}”?`);
  if (n)
    return {
      titel,
      text: absatz(
        gegenzug(g, m, antwort, 'dann'),
        L(
          `In ${n} Zügen gewinnst du dann nicht mehr sicher.`,
          `Then you can no longer be sure to win in ${n} moves.`,
        ),
      ),
    };
  const minus = chance(w) - chance(ges);
  if (minus < 0.08)
    return {
      titel,
      text:
        L(
          'Das geht auch, der Unterschied ist klein. ',
          'That works too, the difference is small. ',
        ) + begruende(g, m, true),
    };
  return {
    titel,
    text: absatz(
      gegenzug(g, m, antwort, 'dann'),
      minus < 0.2
        ? L('Damit stehst du etwas schlechter.', 'That leaves you slightly worse off.')
        : L('Damit stehst du deutlich schlechter.', 'That leaves you much worse off.'),
    ),
  };
}

// Die Partie ist verloren, der Coach sagt es ehrlich
export const aussichtslos = (): Blasentext => ({
  titel: L('Kaum noch zu gewinnen', 'Hardly winnable any more'),
  text: L(
    'Spielt der Gegner gut, ist die Partie verloren, auch wenn noch Figuren auf dem Brett sind. Manchmal macht er trotzdem einen Fehler.',
    'If your opponent plays well, the game is lost, even with pieces left on the board. Sometimes they slip up anyway.',
  ),
});

// Nach dem Sprung zum entscheidenden Zug m, null wenn die Partie schon am Anfang schlecht stand
export const wendeText = (g: Stellung, m: Zug | null): Blasentext =>
  m
    ? {
        titel: L('Hier war es noch offen', 'It was still open here'),
        text: L(
          `Nach „${zugname(g, m)}“ war die Partie kaum noch zu gewinnen. Findest du einen besseren Zug?`,
          `After “${zugname(g, m)}” the game was hardly winnable. Can you find a better move?`,
        ),
      }
    : {
        titel: L('Zurück am Anfang', 'Back at the start'),
        text: L(
          'Schon hier stand es schlecht für dich, einen einzelnen Fehler gibt es danach nicht.',
          'You were already worse off here, there was no single mistake after that.',
        ),
      };

// Text der Sprechblase zum Tipp {m, statt, stufe}. n: Züge, die im Rätsel noch bleiben, sonst 0
export function tippText(
  g: Stellung,
  { m, statt, stufe }: Ratschlag & Pick<Rat, 'stufe'>,
  n: number,
): Blasentext {
  if (stufe === 1) return istVerloren(m.w ?? 0) ? aussichtslos() : denkanstoss(g, m);
  if (stufe > 2 && statt) return vergleich(g, statt, n);
  if (m.from < 0)
    return {
      titel:
        L('Setze: ', 'Place: ') +
        NAME[m.t] +
        (koordAn()
          ? L(' auf', ' on') + feld(g, m.to)
          : L(' auf das türkise Feld', ' on the turquoise square')),
      text: begruende(g, m),
    };
  return { titel: zugname(g, m), text: warum(g, m, n, true) };
}

// Kommentar zum eigenen Zug nach engine.beurteile, null wenn es nichts zu lernen gibt.
// verrate: nennt nach einem schwachen Zug den besseren
export function kommentar(g: Stellung, m: Zug, u: Urteil, verrate: boolean): Blasentext | null {
  const minus = u.bester || u.ges === null ? 0 : chance(u.w) - chance(u.ges);
  if (!istVerloren(u.w) && u.ges !== null && istVerloren(u.ges))
    return {
      titel: L('Das kostet wohl die Partie', 'That probably costs you the game'),
      text: absatz(
        gegenzug(g, m, u.antwort, 'droht'),
        L('Bei gutem Spiel ist sie jetzt verloren.', 'Against good play it is now lost.'),
        verrate &&
          !u.bester &&
          L(`Stärker war „${zugname(g, u.best)}“.`, `Stronger was “${zugname(g, u.best)}”.`),
      ),
    };
  if (minus < 0.04) {
    if (!u.bester && !gruende(m, engine.folgen(g, m)).length) return null;
    // In verlorener Stellung ist kein Lob angebracht
    if (chance(u.w) < 0.1) return null;
    return {
      titel: u.bester ? L('Stärkster Zug!', 'Strongest move!') : L('Guter Zug!', 'Good move!'),
      text: warum(g, { ...m, w: u.bester ? u.best.w : (u.ges ?? undefined) }, 0),
    };
  }
  if (minus < 0.12) return null;
  const text = absatz(
    gegenzug(g, m, u.antwort, 'droht'),
    verrate &&
      L(`Stärker war „${zugname(g, u.best)}“: `, `Stronger was “${zugname(g, u.best)}”: `) +
        warum(g, u.best, 0, true),
  );
  return text
    ? { titel: L('Vorsicht, da war mehr drin', 'Careful, there was better'), text }
    : null;
}

// Richtiger Zug im Rätsel, n eigene Züge blieben davor
export const lobImRaetsel = (g: Stellung, m: Zug, n: number): Blasentext => ({
  titel: L('Genau richtig!', 'Exactly right!'),
  text: warum(g, m, n),
});

// Warum ein Zug im Rätsel nicht reicht, antwort ist die Widerlegung
export const tadelImRaetsel = (g: Stellung, m: Zug, antwort: Zug | null, n: number): string =>
  absatz(
    gegenzug(g, m, antwort, 'geschehen'),
    L(
      `In ${n} Zügen gewinnst du so nicht mehr sicher.`,
      `You can no longer be sure to win in ${n} moves.`,
    ),
  );
