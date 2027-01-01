import { L, MODI } from '../../i18n/sprache.ts';
import { darfZoom } from '../../state/abfragen.ts';
import { oeffne } from '../../state/dialog.ts';
import { useLager } from '../../state/hooks.ts';
import { partieLager, setzeZoom, vorliebenLager } from '../../state/partie.ts';
import { tischLager } from '../../state/tisch.ts';
import { uhrLager } from '../../state/uhr.ts';
import { beschreibe } from '../../ui/beschriftung.ts';
import { Spielfeld } from '../../ui/feld/Spielfeld.tsx';
import { partieAnsicht } from './ansicht.ts';
import { Decke, Ende } from './Ende.tsx';
import { Erfolgszeile } from './Erfolgszeile.tsx';
import { Lohn } from './Lohn.tsx';
import { tippePartie } from './tippen.ts';
import { Uhr, Vorlauf } from './Uhr.tsx';

const Optionsknopf = () => (
  <button
    type="button"
    className="rund"
    id="mehr"
    aria-label={L('Optionen', 'Options')}
    onClick={() => oeffne('opt')}
  >
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
      <circle cx="16" cy="7" r="2.6" />
      <circle cx="8" cy="17" r="2.6" />
    </svg>
  </button>
);

export function PartieSchirm() {
  const partie = useLager(partieLager, (z) => z.partie);
  const tisch = useLager(tischLager, (z) => z);
  const v = useLager(vorliebenLager, (z) => z.v);
  const vorlauf = useLager(uhrLager, (z) => z.vorMs !== null);
  const { o, decke, kronen, erfolge } = partie;
  const a = partieAnsicht(partie, tisch, v, vorlauf);
  const zoomt = darfZoom(partie);
  const ergebnis = !!a.e && !tisch.endeZu;
  const lohn = ergebnis && kronen ? kronen : null;
  const zeile = ergebnis && erfolge && (erfolge.neu.length > 0 || erfolge.knapp) ? erfolge : null;
  return (
    <Spielfeld
      titel={MODI[o.art][0]}
      unterzeile={beschreibe(o)}
      kopfknopf={<Optionsknopf />}
      // zweizeilig gilt die ganze Partie, damit das Brett nicht springt
      klasse={[vorlauf && 'vorlauf', zoomt && 'zweizeilig'].filter(Boolean).join(' ')}
      brett={{ g: a.g, marken: a.marken, bewegung: tisch.bewegung, aufTipp: tippePartie }}
      zoom={{
        laeuft: !a.e,
        darf: zoomt,
        an: !!v.zoom,
        setze: (an) => setzeZoom('zoom', an),
        gesperrt: [
          L('Rauszoomen ist hier aus', 'Zooming out is off here'),
          L(
            'Einschalten kannst du es beim Einrichten der nächsten Partie',
            'You can allow it when you set up the next game',
          ),
        ],
      }}
      seiten={a.seiten}
      spruch={tisch.spruch}
      overlay={
        decke ? (
          <Decke key={decke} partie={partie} />
        ) : (
          a.e && ergebnis && <Ende partie={partie} e={a.e} konfetti={tisch.konfetti} />
        )
      }
      vor={
        <>
          <Vorlauf text={a.vorlauf} />
          {o.zeit > 0 && !vorlauf && !a.e && <Uhr zeit={o.zeit} />}
        </>
      }
      meldung={a.blase || vorlauf || lohn || zeile ? null : a.text}
      lohn={
        <>
          {zeile && <Erfolgszeile {...zeile} />}
          <Lohn k={lohn} />
        </>
      }
      blase={a.blase}
      aktionen={a.aktionen}
    />
  );
}
