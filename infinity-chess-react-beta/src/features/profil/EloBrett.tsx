import { anzahl } from '../../i18n/format.ts';
import { L, MODI } from '../../i18n/sprache.ts';
import { eloStand, type Brettart } from '../../stand/elo.ts';
import type { Elowerte, Groesse, Modus } from '../../state/typen.ts';
import { mitVorzeichen } from '../../ui/beschriftung.ts';
import { ModusBild } from '../../ui/Figur.tsx';
import { Pfad } from '../../ui/Svg.tsx';
import { oeffneKurve, waehleGroesse, type Art } from './elo.ts';
import { Umschalter } from './Umschalter.tsx';

const GROESSEN = ([5, 6, 7] as const).map((n) => [n, `${n}\u00a0×\u00a0${n}`] as const);

function Zeile({ von, brett, werte }: { von: Art; brett: Brettart; werte: Elowerte | null }) {
  const name = MODI[brett.art][0];
  const x = eloStand(brett, werte ?? {});
  const n = x.s + x.n + x.r;
  if (!n)
    return (
      <div className="elo nie">
        <ModusBild art={brett.art} />
        <span>
          <b>{name}</b>
          <small>
            {werte ? L('Noch nicht gewertet', 'Not rated yet') : L('Lädt …', 'Loading …')}
          </small>
        </span>
      </div>
    );
  const plus = x.elo - (x.verlauf.at(-2) ?? x.elo); // durch die letzte Partie
  return (
    <button
      type="button"
      className="elo"
      data-art={brett.art}
      onClick={() => oeffneKurve(von, brett)}
    >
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

// Elo je Modus, umschaltbar nach Brettgröße. Ein Tipp auf eine Zeile öffnet die Kurve dazu. werte null: lädt noch
export const EloBrett = ({
  titel,
  von,
  werte,
  groesse,
}: {
  titel: string;
  von: Art;
  werte: Elowerte | null;
  groesse: Groesse;
}) => (
  <div id="elobereich">
    <div className="reihe">
      <h2>{titel}</h2>
      <Umschalter
        id="elobrett"
        text={L('Brettgröße', 'Board size')}
        werte={GROESSEN}
        wert={groesse}
        waehle={waehleGroesse}
      />
    </div>
    <div id="elos">
      {(Object.keys(MODI) as Modus[]).map((art) => (
        <Zeile key={art} von={von} brett={{ art, n: groesse }} werte={werte} />
      ))}
    </div>
  </div>
);
