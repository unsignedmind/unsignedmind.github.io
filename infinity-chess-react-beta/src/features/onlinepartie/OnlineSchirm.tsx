import { L, MODI } from '../../i18n/sprache.ts';
import { geheZu, oeffneAnleitung } from '../../router.ts';
import { geraet } from '../../stand/geraet.ts';
import { koordAn } from '../../state/abfragen.ts';
import { oeffne, schliesse } from '../../state/dialog.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import { onlineLager, type Onlinepartie } from '../../state/online.ts';
import { setzeZoom, vorliebenLager } from '../../state/partie.ts';
import { Dialog } from '../../ui/Dialog.tsx';
import { Overlay } from '../../ui/feld/Overlay.tsx';
import { Spielfeld } from '../../ui/feld/Spielfeld.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { Schalter } from '../../ui/Schalter.tsx';
import { Pfad } from '../../ui/Svg.tsx';
import { Tonschalter } from '../../ui/Tonschalter.tsx';
import { OnlineEnde } from '../lobby/OnlineEnde.tsx';
import { Erfolgszeile } from '../partie/Erfolgszeile.tsx';
import { Lohn } from '../partie/Lohn.tsx';
import { schalte } from '../partie/tippen.ts';
import { verbindeNeu } from './ablauf.ts';
import { onlineAnsicht } from './ansicht.ts';
import { gegnername } from './bau.ts';
import { tippe } from './tippen.ts';
import { onlinetischLager, zeitLager } from './tisch.ts';
import { Zuguhr } from './Zuguhr.tsx';

const Optionsknopf = () => (
  <button
    type="button"
    className="rund"
    id="mehr"
    aria-label={L('Optionen', 'Options')}
    onClick={() => oeffne('onlineopt')}
  >
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
      <circle cx="16" cy="7" r="2.6" />
      <circle cx="8" cy="17" r="2.6" />
    </svg>
  </button>
);

const dann = (f: () => void) => () => {
  schliesse('onlineopt');
  f();
};
const zumMenue = () => geheZu('menue');

// Die Uhr läuft weiter, auch solange das hier offen ist
function Optionen() {
  const koord = useLager(vorliebenLager, (z) => koordAn(z.v));
  return (
    <Dialog name="onlineopt" titelId="oot">
      <h2 id="oot">{L('Optionen', 'Options')}</h2>
      <div className="stapel">
        <div className="block">
          <Schalter
            id="onlinekoord"
            text={L('Koordinaten am Brett', 'Board coordinates')}
            an={koord}
            setze={(an) => schalte('koord', an)}
          />
        </div>
        <div className="block">
          <Tonschalter />
        </div>
        <button type="button" className="knopf" onClick={dann(oeffneAnleitung)}>
          {L('Anleitung', 'How to play')}
        </button>
        <button type="button" className="knopf" onClick={dann(zumMenue)}>
          {L('Zum Startmenü', 'Main menu')}
        </button>
        <button type="button" className="knopf haupt" onClick={() => schliesse('onlineopt')}>
          {L('Weiterspielen', 'Continue')}
        </button>
      </div>
    </Dialog>
  );
}

const Getrennt = ({ ausstehend }: { ausstehend: boolean }) => (
  <Overlay
    klasse="decke"
    bild={
      <span className="keinnetz">
        <Pfad d="M3 3l18 18M8.5 16.5a5 5 0 017 0M5 13a10 10 0 014-2.4M19 13a10 10 0 00-3-2M12 20h.01" />
      </span>
    }
    titel={L('Kein Netz', 'No connection')}
    text={
      <>
        {ausstehend && (
          <>
            {L('Dein letzter Zug ist gespeichert.', 'Your last move is saved.')}
            <br />
          </>
        )}
        {L(
          'Sobald du wieder online bist, geht es weiter.',
          'The game continues once you are back online.',
        )}
      </>
    }
    knoepfe={[
      { text: L('Neu verbinden', 'Reconnect'), haupt: true, tut: verbindeNeu },
      { text: L('Startmenü', 'Main menu'), tut: zumMenue },
    ]}
  />
);

// Offen ist sie schon, im Lager noch nicht
function Laedt() {
  const getrennt = useLager(zeitLager, (z) => z.getrennt);
  return (
    <Bildschirm route="onlinepartie">
      <Kopf titel={L('Online-Partie', 'Online game')} />
      <p className="onlinelaedt" role="status">
        {getrennt
          ? L('Warte auf Verbindung …', 'Waiting for connection …')
          : L('Partie lädt …', 'Loading the game …')}
      </p>
    </Bildschirm>
  );
}

function Feld({ p }: { p: Onlinepartie }) {
  const tisch = useLager(onlinetischLager, (z) => z);
  const verbunden = useLager(onlineLager, (z) => z.verbunden);
  const getrennt = useLager(zeitLager, (z) => z.getrennt && !verbunden);
  const weit = useLager(vorliebenLager, (z) => !!z.v.zoom);
  const rest = useStand(geraet, (x) => x.rest.includes(p.pid));
  // Nicht in jedem Takt neu zeichnen, nur wenn die Frist vorbei ist
  const { anspruchAb: ab } = p;
  const jetzt = useLager(zeitLager, (z) => (ab !== null && z.jetzt >= ab ? ab : 0));
  const { kopf, zuege } = p.netz;
  const h = tisch.hinweis;
  const a = onlineAnsicht(p, tisch, {
    verbunden,
    getrennt,
    jetzt,
    rest,
    weit,
    hinweis: h?.pid === p.pid && zuege.length <= h.n + 2 ? h.text : null,
  });
  const ergebnis = a.davor === 'ende';
  const lohn = (ergebnis && p.partie?.kronen) || null;
  const erfolge = ergebnis ? p.partie?.erfolge : null;
  const zeile = erfolge && (erfolge.neu.length > 0 || erfolge.knapp) ? erfolge : null;
  return (
    <Spielfeld
      titel={MODI[kopf.art][0]}
      unterzeile={`Online, ${kopf.n}\u00a0×\u00a0${kopf.n}`}
      kopfknopf={<Optionsknopf />}
      klasse={['online', !verbunden && 'getrennt', a.zoomt && 'zweizeilig']
        .filter(Boolean)
        .join(' ')}
      brett={{ g: a.g, marken: a.marken, bewegung: tisch.bewegung, aufTipp: tippe }}
      zoom={{
        laeuft: p.phase !== 'ende',
        darf: a.zoomt,
        an: weit,
        setze: (an) => setzeZoom('zoom', an),
        gesperrt: [
          L('Rauszoomen ist hier aus', 'Zooming out is off here'),
          L('Das legt fest, wer die Partie erstellt', 'Whoever creates the game decides this'),
        ],
      }}
      seiten={a.seiten}
      overlay={ergebnis ? <OnlineEnde p={p} /> : a.davor && <Getrennt ausstehend={p.ausstehend} />}
      vor={kopf.zeit > 0 && (p.phase === 'setzen' || p.phase === 'spiel') && <Zuguhr p={p} />}
      meldung={lohn || zeile ? null : a.meldung}
      lohn={
        <>
          {zeile && <Erfolgszeile {...zeile} />}
          <Lohn k={lohn} gegner={gegnername(p.gegner)} />
        </>
      }
      blase={null}
      aktionen={a.aktionen}
    />
  );
}

export function OnlineSchirm() {
  const p = useLager(onlineLager, (z) => (z.offen ? z.laufend[z.offen] : undefined));
  return (
    <>
      {p ? <Feld key={p.pid} p={p} /> : <Laedt />}
      <Optionen />
    </>
  );
}
