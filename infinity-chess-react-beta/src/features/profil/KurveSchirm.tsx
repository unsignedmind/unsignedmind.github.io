// Seite einer einzelnen Elo: Kurve und Bilanz für einen Modus auf einem Brett
import { anzahl } from '../../i18n/format.ts';
import { L, MODI } from '../../i18n/sprache.ts';
import { achse } from '../../lib/kurve.js';
import { eloStand, eloWerte, type Brettart } from '../../stand/elo.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import { anmeldungLager } from '../../state/online.ts';
import type { Eloeintrag } from '../../state/typen.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { Zahlen } from '../../ui/Zahlen.tsx';
import { elowahlLager, type Art } from './elo.ts';

// Maße der Zeichnung, links ist Platz für die Zahlen der Achse
const B = 320;
const H = 200;
const LINKS = 40;
const RAND = 10;

function Kurve({ werte, text }: { werte: readonly number[]; text: string }) {
  const linien = achse(werte);
  const unten = linien[0];
  const oben = linien[linien.length - 1];
  const x = (i: number) =>
    LINKS + RAND + (i / Math.max(1, werte.length - 1)) * (B - LINKS - 2 * RAND);
  const y = (elo: number) => H - RAND - ((elo - unten) / (oben - unten)) * (H - 2 * RAND);
  const letzte = werte.length - 1;
  return (
    <svg viewBox={`0 0 ${B} ${H}`} role="img" aria-label={text}>
      {linien.map((elo) => [
        <path key={'p' + elo} className="linie" d={`M${LINKS} ${y(elo)}H${B}`} />,
        <text key={'t' + elo} x={LINKS - 8} y={y(elo)} dy=".35em">
          {elo}
        </text>,
      ])}
      <polyline
        points={werte.map((elo, i) => `${x(i).toFixed(1)},${y(elo).toFixed(1)}`).join(' ')}
      />
      <circle cx={x(letzte)} cy={y(werte[letzte])} r="5" />
    </svg>
  );
}

function Inhalt({ von, brett, x }: { von: Art; brett: Brettart; x: Eloeintrag }) {
  const { elo, best, s, n, r, verlauf } = x;
  const online = von === 'online';
  const art = online ? L('Online-Elo', 'Online Elo') : L('Bot-Elo', 'Bot Elo');
  const gezeigt = verlauf.length - 1; // der erste Wert ist der Stand davor
  const spanne = anzahl(gezeigt, L('Partie', 'game'), L('Partien', 'games'));
  return (
    <Bildschirm route="elokurve">
      <Kopf
        titel={MODI[brett.art][0]}
        titelId="kurvenname"
        unterzeile={`${art} ${L('auf', 'on')} ${brett.n}\u00a0×\u00a0${brett.n}`}
      />
      <dl className="zahlen" id="kurvenstand">
        <Zahlen
          werte={[
            ['Elo', elo],
            [L('Bestwert', 'Best'), best],
            [L('Partien', 'Games'), s + n + r],
          ]}
        />
      </dl>
      <div className="block" id="kurvenbild">
        <Kurve
          werte={verlauf}
          text={L(
            `${art} über ${spanne}: am Anfang ${verlauf[0]}, jetzt ${elo}, Bestwert ${best}.`,
            `${art} over ${spanne}: ${verlauf[0]} at the start, ${elo} now, best ${best}.`,
          )}
        />
        <p className="leise" aria-hidden="true">
          <span>
            {L(`Vor ${gezeigt} ${gezeigt === 1 ? 'Partie' : 'Partien'}`, `${spanne} ago`)}
          </span>
          <span>{L('Jetzt', 'Now')}</span>
        </p>
      </div>
      <dl className="zahlen" id="kurvenbilanz">
        <Zahlen
          werte={[
            [L('Siege', 'Wins'), s],
            [L('Remis', 'Draws'), r],
            [L('Niederlagen', 'Losses'), n],
          ]}
        />
      </dl>
      <p className="leise">
        {online
          ? L(
              'Hier zählen nur gewertete Partien gegen andere Spieler. Die Kurve zeigt höchstens die letzten 49.',
              'Only rated games against other players count here. The chart shows the last 49 at most.',
            )
          : L(
              'Hier zählen nur gewertete Partien gegen Bots. Die Kurve zeigt höchstens die letzten 49.',
              'Only rated games against bots count here. The chart shows the last 49 at most.',
            )}
      </p>
    </Bildschirm>
  );
}

export function KurveSchirm() {
  const kurve = useLager(elowahlLager, (z) => z.kurve);
  const bots = useStand(eloWerte, (w) => w);
  const online = useLager(anmeldungLager, (z) => z.werte);
  if (!kurve) return null;
  const x = eloStand(kurve, kurve.von === 'online' ? online : bots);
  return <Inhalt von={kurve.von} brett={kurve} x={x} />;
}
