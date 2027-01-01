import { anzahl } from '../../i18n/format.ts';
import { L, MODI } from '../../i18n/sprache.ts';
import { archiv } from '../../stand/archiv.ts';
import { eloStand, eloWerte, type Brettart } from '../../stand/elo.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import type { Groesse, Modus } from '../../state/typen.ts';
import { mitVorzeichen } from '../../ui/beschriftung.ts';
import { ModusBild } from '../../ui/Figur.tsx';
import { Pfad } from '../../ui/Svg.tsx';
import { elowahlLager, gezeigteGroesse, oeffneKurve, waehleGroesse } from './elo.ts';

const GROESSEN: readonly Groesse[] = [5, 6, 7];

function Zeile({ brett }: { brett: Brettart }) {
  const x = useStand(eloWerte, (werte) => eloStand(brett, werte));
  const name = MODI[brett.art][0];
  const n = x.s + x.n + x.r;
  if (!n)
    return (
      <div className="elo nie">
        <ModusBild art={brett.art} />
        <span>
          <b>{name}</b>
          <small>{L('Noch nicht gewertet', 'Not rated yet')}</small>
        </span>
      </div>
    );
  const plus = x.elo - (x.verlauf.at(-2) ?? x.elo); // durch die letzte Partie
  return (
    <button type="button" className="elo" data-art={brett.art} onClick={() => oeffneKurve(brett)}>
      <ModusBild art={brett.art} />
      <span>
        <b>{name}</b>
        <small>{anzahl(n, L('Partie', 'game'), L('Partien', 'games'))}</small>
      </span>
      <strong>
        {x.elo}
        <small className={plus < 0 ? 'ab' : 'auf'}>{mitVorzeichen(plus)}</small>
      </strong>
      <Pfad d="M9 5l7 7-7 7" />
    </button>
  );
}

// Elo je Modus, umschaltbar nach Brettgröße. Ein Tipp auf eine Zeile öffnet die Kurve dazu.
export function EloBrett() {
  const partien = useStand(archiv, (l) => l);
  const wahl = useLager(elowahlLager, (z) => z);
  const gezeigt = gezeigteGroesse(wahl, partien);
  return (
    <div id="elobereich">
      <div className="reihe">
        <h2>Elo</h2>
        <div className="seg" id="elobrett" role="group" aria-label={L('Brettgröße', 'Board size')}>
          {GROESSEN.map((n) => (
            <button
              key={n}
              type="button"
              data-n={n}
              aria-pressed={n === gezeigt}
              onClick={() => waehleGroesse(n)}
            >
              {`${n} × ${n}`}
            </button>
          ))}
        </div>
      </div>
      <div id="elos">
        {(Object.keys(MODI) as Modus[]).map((art) => (
          <Zeile key={art} brett={{ art, n: gezeigt }} />
        ))}
      </div>
    </div>
  );
}
