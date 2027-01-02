import type { ComponentProps, ReactNode } from 'react';
import { STRATEGIEN } from '../../data/strategielektionen.js';
import { L } from '../../i18n/sprache.ts';
import { geheZu } from '../../router.ts';
import { bestwert, lernstand } from '../../stand/lernen.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import { Figur } from '../../ui/Figur.tsx';
import { Beleg, Bilanz, Seitenwahl } from './Erklaerungsteile.tsx';
import { haltenText } from './halten.ts';
import {
  Frage,
  Lektionsrahmen,
  Sprechblase,
  type Knopf,
  type Rahmeninhalt,
} from './Lektionsrahmen.tsx';
import { Lernbrett } from './Lernbrett.tsx';
import {
  beginneVonVorn,
  entscheide,
  gibTipp,
  naechsteStrategie,
  nurJaNein,
  starteErklaerung,
  starteStrategietraining,
  starteStrategieuebung,
  strategieLager,
  tippeStrategie,
  TRAINING,
  waehleFigur,
  weiterStrategie,
  wiederholeStrategie,
  zeigeStrategieloesung,
  zoomeStrategie,
  type Aufgabenstand,
  type Erklaerung,
  type Lektionslauf,
  type Strategielauf,
  type Trainingslauf,
} from './strategie.ts';
import { seitenmarken, spielmarken, zugansicht, zugtext } from './strategieansicht.ts';
import { liesStellung } from './strategieaufgabe.ts';
import { frageText, reihenfolgeText } from './strategietext.ts';

export function LektionSchirm() {
  const lauf = useLager(strategieLager, (z) => z.lauf);
  const best = useStand(lernstand, (w) => bestwert(TRAINING, w));
  // Eine Hülle für alles: Sie bleibt beim Wechsel von Erklärung zu Aufgabe stehen
  return lauf && <Lektionsrahmen art="st" {...inhalt(lauf, best)} />;
}

function inhalt(lauf: Strategielauf, best: number): Rahmeninhalt {
  if (lauf.was === 'erklaerung') return erklaerseite(lauf);
  if (lauf.was === 'lektion' && lauf.i === lauf.aufgaben.length) return geschafft(lauf);
  return aufgabenseite(lauf, best);
}

const Brett = (props: ComponentProps<typeof Lernbrett>) => (
  <div id="stbrett">
    <Lernbrett {...props} />
  </div>
);

function erklaerseite(lauf: Erklaerung): Rahmeninhalt {
  const { lektion, seite } = lauf;
  const s = lektion.seiten[seite];
  const beleg = s.beleg ?? lektion.beleg;
  const g = s.b ? liesStellung(s.b) : null;
  const nr = STRATEGIEN.indexOf(lektion) + 1;
  return {
    klasse: 'erklaert',
    titel: L(lektion.de, lektion.en)[0],
    unterzeile: L(
      `Strategie ${nr} von ${STRATEGIEN.length}`,
      `Strategy ${nr} of ${STRATEGIEN.length}`,
    ),
    mitte: (
      <>
        <Seitenwahl {...lauf} />
        {g && <Brett key={`${lektion.id}-${seite}`} g={g} marken={seitenmarken(s, g)} />}
        {s.bilanz && <Bilanz ich={s.bilanz[0]} gegner={s.bilanz[1]} />}
      </>
    ),
    text: <Sprechblase text={L(s.text.de, s.text.en)} />,
    unten: beleg && <Beleg beleg={beleg} />,
    knoepfe: [
      {
        tu: 'ueben',
        text: L('Jetzt üben', 'Practise now'),
        klasse: 'haupt',
        tut: starteStrategieuebung,
      },
    ],
  };
}

function aufgabenseite(lauf: Lektionslauf | Trainingslauf, best: number): Rahmeninhalt {
  const { a } = lauf;
  const kopf =
    a.was === 'spiel'
      ? spielkopf(a.spiel)
      : lauf.was === 'lektion'
        ? {
            unterzeile: L(
              `Aufgabe ${lauf.i + 1} von ${lauf.aufgaben.length}`,
              `Task ${lauf.i + 1} of ${lauf.aufgaben.length}`,
            ),
            punkte: { zahl: lauf.aufgaben.length, i: lauf.i },
          }
        : {
            unterzeile: L(
              `Serie ${lauf.serie} · Bestwert ${best}`,
              `Streak ${lauf.serie} · Best ${best}`,
            ),
          };
  const { g, marken, frage, text } = ansicht(a);
  return {
    titel:
      lauf.was === 'lektion'
        ? L(lauf.lektion.de, lauf.lektion.en)[0]
        : L('Strategie-Training', 'Strategy training'),
    ...kopf,
    mitte: <Brett key={a.nr} g={g} marken={marken} pfeilNr={a.pfeilNr} aufTipp={tippeStrategie} />,
    text: frage ? <Frage text={text} /> : <Sprechblase text={text} />,
    knoepfe: knoepfe(a),
  };
}

const spielkopf = ({
  zuege,
  ziel,
  ergebnis,
}: {
  zuege: number;
  ziel: number;
  ergebnis: string | null;
}) => ({
  unterzeile: L(
    `Zug ${Math.min(zuege + 1, ziel)} von ${ziel}`,
    `Move ${Math.min(zuege + 1, ziel)} of ${ziel}`,
  ),
  punkte: { zahl: ziel, i: ergebnis === 'gut' ? ziel : zuege },
});

function ansicht(a: Aufgabenstand) {
  if (a.was === 'zug') return { ...zugansicht(a), ...zugtext(a) };
  if (a.was === 'spiel')
    return { g: a.spiel.g, marken: spielmarken(a.spiel, a.weit), ...haltenText(a.spiel) };
  const frage = a.figur === null;
  return {
    g: a.aufgabe.g,
    marken: { rand: 1 },
    frage,
    text: a.figur === null ? frageText(a.aufgabe) : reihenfolgeText(a.figur),
  };
}

function geschafft({ lektion, aufgaben }: Lektionslauf): Rahmeninhalt {
  const danach = naechsteStrategie(lektion);
  const zahl = aufgaben.length;
  return {
    titel: L(lektion.de, lektion.en)[0],
    unterzeile: L('Geschafft', 'Done'),
    punkte: { zahl, i: zahl },
    unten: (
      <div id="stfertig">
        <Figur t={5} p={0} />
        <h2>{L('Geschafft!', 'Well done!')}</h2>
        <p>
          {L(lektion.satz.de, lektion.satz.en) +
            ' ' +
            L('Achte in deiner nächsten Partie darauf.', 'Watch for it in your next game.')}
        </p>
      </div>
    ),
    knoepfe: [
      { tu: 'training', text: L('Training', 'Training'), tut: starteStrategietraining },
      danach
        ? {
            tu: 'folgende',
            text: L('Nächste Lektion', 'Next lesson'),
            klasse: 'haupt',
            tut: () => starteErklaerung(danach),
          }
        : {
            tu: 'uebersicht',
            text: L('Fertig', 'Done'),
            klasse: 'haupt',
            tut: () => geheZu('strategie'),
          },
    ],
  };
}

const figurknopf = (tu: string, t: number, name: string): Knopf => ({
  tu,
  text: mitFigur(t, name),
  klasse: 'figurwahl',
  tut: () => waehleFigur(t),
});
const mitFigur = (t: number, name: string): ReactNode => (
  <>
    <Figur t={t} p={0} />
    {name}
  </>
);

function knoepfe(a: Aufgabenstand): Knopf[] {
  const weiter: Knopf = {
    tu: 'weiter',
    text: L('Weiter', 'Next'),
    klasse: 'haupt',
    zurUeberschrift: true,
    tut: weiterStrategie,
  };
  const zoom: Knopf = {
    tu: 'zoom',
    text: a.weit ? L('Reinzoomen', 'Zoom in') : L('Rauszoomen', 'Zoom out'),
    tut: zoomeStrategie,
  };
  if (a.geloest)
    return a.was === 'zug' && a.aufgabe.art !== 'setzen'
      ? [{ tu: 'nochmal', text: L('Nochmal', 'Again'), tut: wiederholeStrategie }, weiter]
      : [weiter];
  if (a.was === 'figur')
    return [
      figurknopf('bauer', 1, L('Bauer', 'Pawn')),
      figurknopf('springer', 2, L('Springer', 'Knight')),
      figurknopf('turm', 4, L('Turm', 'Rook')),
    ];
  if (a.was === 'spiel')
    return a.spiel.ergebnis
      ? [
          {
            tu: 'neustart',
            text: L('Noch einmal', 'Try again'),
            klasse: 'haupt',
            tut: beginneVonVorn,
          },
        ]
      : [
          zoom,
          { tu: 'tipp', text: L('Tipp', 'Hint'), tut: gibTipp },
          { tu: 'neustart', text: L('Von vorn', 'Start over'), tut: beginneVonVorn },
        ];
  if (nurJaNein(a.aufgabe))
    return [
      { tu: 'lieber', text: L('Lieber nicht', 'Better not'), tut: () => entscheide(false) },
      { tu: 'laufen', text: L('Laufen lassen', 'Let it run'), tut: () => entscheide(true) },
    ];
  return [zoom, { tu: 'zeig', text: L('Zeig es mir', 'Show me'), tut: zeigeStrategieloesung }];
}
