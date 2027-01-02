// Seite einer einzelnen Elo: Kurve und Bilanz für einen Modus auf einem Brett
import { anzahl } from '../../i18n/format.ts';
import { L, MODI } from '../../i18n/sprache.ts';
import { achse } from '../../lib/kurve.js';
import { eloStand, eloWerte, type Brettart } from '../../stand/elo.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { Zahlen } from '../../ui/Zahlen.tsx';
import { elowahlLager } from './elo.ts';

// Maße der Zeichnung, links ist Platz für die Zahlen der Achse
const B = 320;
const H = 200;
const LINKS = 40;
const RAND = 10;

function Kurve({ werte, text }: { werte: readonly number[]; text: string }) {
  const linien = achse(werte);
  const unten = linien[0];
  const oben = linien[linien.length - 1];
  const x = (i: number) => LINKS + RAND + (i / (werte.length - 1)) * (B - LINKS - 2 * RAND);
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

function Inhalt({ brett }: { brett: Brettart }) {
  const { elo, best, s, n, r, verlauf } = useStand(eloWerte, (werte) => eloStand(brett, werte));
  const gezeigt = verlauf.length - 1; // der erste Wert ist der Stand davor
  const spanne = anzahl(gezeigt, L('Partie', 'game'), L('Partien', 'games'));
  return (
    <Bildschirm route="elokurve">
      <Kopf
        titel={MODI[brett.art][0]}
        titelId="kurvenname"
        unterzeile={`${L('Elo auf', 'Elo on')} ${brett.n} × ${brett.n}`}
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
            `Elo über ${spanne}: am Anfang ${verlauf[0]}, jetzt ${elo}, Bestwert ${best}.`,
            `Elo over ${spanne}: ${verlauf[0]} at the start, ${elo} now, best ${best}.`,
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
        {L(
          'Hier zählen nur gewertete Partien. Die Kurve zeigt höchstens die letzten 49.',
          'Only rated games count here. The chart shows the last 49 at most.',
        )}
      </p>
    </Bildschirm>
  );
}

export function KurveSchirm() {
  const brett = useLager(elowahlLager, (z) => z.kurve);
  return brett && <Inhalt brett={brett} />;
}
