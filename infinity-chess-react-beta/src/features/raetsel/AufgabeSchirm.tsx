import { tippMarken } from '../../coach/tipp.ts';
import * as engine from '../../engine/index.js';
import { datum } from '../../i18n/format.ts';
import { DU, L, RTYP } from '../../i18n/sprache.ts';
import { geheZu } from '../../router.ts';
import { loesungen, serie } from '../../stand/raetsel.ts';
import { hilfenAn } from '../../state/abfragen.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import { setzeZoom, vorliebenLager } from '../../state/partie.ts';
import { raetselLager } from '../../state/raetsel.ts';
import type { Raetsel } from '../../state/typen.ts';
import { ErfolgHinweis } from '../../ui/Abzeichen.tsx';
import { farbe } from '../../ui/beschriftung.ts';
import { Overlay } from '../../ui/feld/Overlay.tsx';
import { Spielfeld } from '../../ui/feld/Spielfeld.tsx';
import { SYMBOLE } from '../../ui/feld/symbole.ts';
import { Figur } from '../../ui/Figur.tsx';
import { Pfad } from '../../ui/Svg.tsx';
import { inZuegen, istFrei, raetselAktionen, raetselBlase, raetselMeldung } from './ansicht.ts';
import { tippeRaetsel, zeigeBrett } from './steuerung.ts';

const setzeRaetselzoom = (an: boolean) => setzeZoom('rzoom', an);

function Geloest({ r }: { r: Raetsel }) {
  const tage = serie(useStand(loesungen, (l) => l));
  return (
    <Overlay
      klasse="sieg"
      bild={<Figur t={5} p={0} />}
      titel={L('Gelöst!', 'Solved!')}
      text={
        <>
          {(r.n
            ? L('Gewonnen in ', 'Won in ') + inZuegen(r) + '.'
            : L('Partie gewonnen.', 'Game won.')) +
            (tage > 1 ? L(` ${tage} Tage in Folge!`, ` ${tage} days in a row!`) : '')}
          {r.kronen > 0 && <b>{`+${r.kronen} ${L('Kronen', 'crowns')}`}</b>}
          {r.erfolg && <ErfolgHinweis neu={r.erfolg} />}
        </>
      }
      knoepfe={[
        { text: L('Fertig', 'Done'), tut: () => geheZu('raetsel'), haupt: true },
        { text: L('Brett ansehen', 'View board'), tut: zeigeBrett },
      ]}
      konfetti={r.konfetti}
    />
  );
}

const Aufgabentext = ({ r, hilfen }: { r: Raetsel; hilfen: boolean }) => (
  <p className="mittig">
    {r.n ? (
      <>
        <b>{L(`Gewinne in ${inZuegen(r)}.`, `Win in ${inZuegen(r)}.`)}</b>
        {L(
          ' Danach darf Dunkel nur noch eine Figur haben.',
          ' Dark may have only one piece left by then.',
        )}
      </>
    ) : (
      <>
        <b>{L('Gewinne die ganze Partie.', 'Win the whole game.')}</b>
        {L(' Dunkel spielt wie der Bot auf Mittel.', ' Dark plays like the medium bot.')}
      </>
    )}
    <br />
    <span className="leise">
      {hilfen
        ? L(
            'Tippe dunkle Figuren an, um ihre Felder zu sehen.',
            'Tap dark pieces to see their squares.',
          )
        : L('Zughilfen sind aus.', 'Move hints are off.')}
    </span>
  </p>
);

// Oben rechts, unten ist neben vier Knöpfen kein Platz mehr
const Zoomknopf = ({ an, sichtbar }: { an: boolean; sichtbar: boolean }) => (
  <button
    type="button"
    className="rund"
    id="rzoom"
    hidden={!sichtbar}
    aria-label={an ? L('Reinzoomen', 'Zoom in') : L('Rauszoomen', 'Zoom out')}
    onClick={() => setzeRaetselzoom(!an)}
  >
    <Pfad d={an ? SYMBOLE.zoomrein : SYMBOLE.zoom} />
  </button>
);

export function AufgabeSchirm() {
  const r = useLager(raetselLager, (z) => z.r);
  const { auswahl, blick } = useLager(raetselLager, (z) => z.wahl);
  const bewegung = useLager(raetselLager, (z) => z.bewegung);
  const v = useLager(vorliebenLager, (z) => z.v);
  if (!r) return null;
  const { g, n, typ, tag } = r;
  const hilfen = hilfenAn(v);
  const laeuft = r.zustand !== 'geloest';
  const weit = !!v.rzoom;
  const ziele =
    hilfen && blick === null && istFrei(r) ? engine.zuege(g).filter((m) => m.from === auswahl) : [];
  const blase = raetselBlase(r, blick);
  const dran = r.zustand === 'spiel' ? g.turn : null;
  return (
    <Spielfeld
      titel={n ? RTYP[typ] + L('es Rätsel', ' puzzle') : L('Partie des Tages', 'Game of the day')}
      unterzeile={datum(tag)}
      kopfknopf={<Zoomknopf an={weit} sichtbar={laeuft && hilfen} />}
      klasse="ra"
      brett={{
        g,
        marken: {
          letzt: r.letzt,
          ...tippMarken(r.rat),
          wahl: auswahl,
          blick,
          ziel: new Set(ziele.map((m) => m.to)),
        },
        bewegung,
        aufTipp: tippeRaetsel,
      }}
      zoom={{
        laeuft,
        darf: hilfen,
        an: weit,
        setze: setzeRaetselzoom,
        gesperrt: [
          L('Rauszoomen ist hier aus', 'Zooming out is off here'),
          L('Mit „Hilfen an“ kannst du es einschalten', 'Turn it on with “Markers on”'),
        ],
      }}
      seiten={[
        { q: 0, g, name: DU, dran: dran === 0, weg: r.weg[0] },
        { q: 1, g, name: farbe(1), dran: dran === 1, weg: r.weg[1] },
      ]}
      overlay={!laeuft && !r.zu && <Geloest r={r} />}
      meldung={blase ? null : raetselMeldung(r, blick)}
      blase={blase}
      tafel={!blase && <Aufgabentext r={r} hilfen={hilfen} />}
      aktionen={raetselAktionen(r, hilfen)}
    />
  );
}
