import { L } from '../../i18n/sprache.ts';
import { geheZu } from '../../router.ts';
import { bestwert, lernstand } from '../../stand/lernen.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import { ErfolgHinweis } from '../../ui/Abzeichen.tsx';
import { Figur } from '../../ui/Figur.tsx';
import { Frage, Lektionsrahmen, Sprechblase, type Knopf } from './Lektionsrahmen.tsx';
import { Lernbrett } from './Lernbrett.tsx';
import type { Lernmarken } from './lernbrett.ts';
import { falschText, frageText, loesungTitel, wegText } from './text.ts';
import {
  istGeschafft,
  naechsteLektion,
  starteBlicktraining,
  starteLektion,
  tippe,
  uebungLager,
  weiter,
  wiederhole,
  zeigeLoesung,
  zoome,
  type Uebungslauf,
} from './uebung.ts';

export function UebungSchirm() {
  const lauf = useLager(uebungLager, (z) => z.lauf);
  const stand = useStand(lernstand, (w) => w);
  if (!lauf) return null;
  const { lektion, i, serie, art, u } = lauf;
  const geschafft = istGeschafft(lauf);
  const schritte = lektion?.schritte.length ?? 0;
  const best = bestwert(art, stand);
  return (
    <Lektionsrahmen
      art="ue"
      titel={lektion ? L(lektion.de, lektion.en)[0] : L('Blicktraining', 'Edge training')}
      unterzeile={
        geschafft
          ? undefined
          : lektion
            ? L(`Schritt ${i + 1} von ${schritte}`, `Step ${i + 1} of ${schritte}`)
            : L(`Serie ${serie} · Bestwert ${best}`, `Streak ${serie} · Best ${best}`)
      }
      punkte={lektion ? { zahl: schritte, i } : undefined}
      mitte={
        !geschafft && (
          <div id="uebrett">
            <Lernbrett
              key={u.nr}
              g={u.g}
              marken={marken(lauf)}
              pfeilNr={u.pfeilNr}
              aufTipp={tippe}
            />
          </div>
        )
      }
      text={!geschafft && <Text lauf={lauf} />}
      unten={geschafft && <Geschafft lauf={lauf} />}
      knoepfe={geschafft ? knoepfeAmEnde(lauf) : knoepfe(lauf)}
    />
  );
}

function marken({ u }: Uebungslauf): Lernmarken {
  const { von, nach, weg, geloest, falsch } = u;
  return {
    weit: u.weit,
    wahl: u.wer ? nach : von,
    zeig: u.zeig && !geloest ? u.loesung : null,
    falsch: falsch?.s,
    sperre: falsch?.sperre,
    pfeile: geloest
      ? [{ von, nach, weg, springer: Math.abs(u.g.b[von]) === 2, art: '' }]
      : undefined,
  };
}

function Text({ lauf: { lektion, u } }: { lauf: Uebungslauf }) {
  if (u.geloest)
    return (
      <>
        <Sprechblase text={[loesungTitel(u), wegText(u)]} />
        {u.erfolg && <ErfolgHinweis neu={u.erfolg} />}
      </>
    );
  if (u.falsch) return <Sprechblase text={falschText(u, u.falsch.s, u.falsch.sperre)} />;
  return <Frage text={u.zeig && lektion ? L(lektion.start.de, lektion.start.en) : frageText(u)} />;
}

const Geschafft = ({ lauf: { lektion } }: { lauf: Uebungslauf }) => (
  <div id="uefertig">
    <Figur t={5} p={0} />
    <h2>{L('Geschafft!', 'Well done!')}</h2>
    <p>
      {lektion && naechsteLektion(lektion)
        ? L(
            'Willst du es festigen? Im Blicktraining kommen immer neue Stellungen.',
            'Want more practice? Edge training always has new positions.',
          )
        : L(
            'Das waren alle Lektionen. Im Blicktraining kommen immer neue Stellungen.',
            'Those were all the lessons. Edge training always has new positions.',
          )}
    </p>
  </div>
);

const knoepfe = ({ u }: Uebungslauf): Knopf[] =>
  u.geloest
    ? [
        { tu: 'nochmal', text: L('Nochmal', 'Again'), tut: wiederhole },
        {
          tu: 'weiter',
          text: L('Weiter', 'Next'),
          klasse: 'haupt',
          zurUeberschrift: true,
          tut: weiter,
        },
      ]
    : [
        {
          tu: 'zoom',
          text: u.weit ? L('Reinzoomen', 'Zoom in') : L('Rauszoomen', 'Zoom out'),
          tut: zoome,
        },
        { tu: 'zeig', text: L('Zeig es mir', 'Show me'), tut: zeigeLoesung },
      ];

function knoepfeAmEnde({ lektion, art }: Uebungslauf): Knopf[] {
  const danach = lektion && naechsteLektion(lektion);
  return [
    { tu: 'ueben', text: L('Weiter üben', 'Practise'), tut: () => starteBlicktraining(art) },
    danach
      ? {
          tu: 'folgende',
          text: L('Nächste Lektion', 'Next lesson'),
          klasse: 'haupt',
          tut: () => starteLektion(danach),
        }
      : { tu: 'fertig', text: L('Fertig', 'Done'), klasse: 'haupt', tut: () => geheZu('regeln') },
  ];
}
