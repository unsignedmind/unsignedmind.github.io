import { useLayoutEffect, useRef } from 'react';
import * as engine from '../../engine/index.js';
import { L, NAME } from '../../i18n/sprache.ts';
import { useLager } from '../../state/hooks.ts';
import type { Seite } from '../../state/typen.ts';
import { farbe } from '../../ui/beschriftung.ts';
import { Figur } from '../../ui/Figur.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import {
  aendereAnzahl,
  einkaufLager,
  kassenstand,
  schliesseEinkaufAb,
  waehleZufaelligeArmee,
} from './armee.ts';

function Kaufzeile({
  t,
  q,
  anzahl,
  darfKaufen,
}: {
  t: number;
  q: Seite;
  anzahl: number;
  darfKaufen: boolean;
}) {
  const weniger = useRef<HTMLButtonElement>(null);
  const mehr = useRef<HTMLButtonElement>(null);
  const gedrueckt = useRef<1 | -1 | null>(null);
  // Ein gesperrter Knopf verliert den Fokus, dann bekommt ihn der daneben
  useLayoutEffect(() => {
    if (!gedrueckt.current) return;
    const knoepfe = [weniger.current, mehr.current];
    const meiner = knoepfe[gedrueckt.current < 0 ? 0 : 1];
    gedrueckt.current = null;
    (meiner?.disabled ? knoepfe.find((k) => !k?.disabled) : meiner)?.focus();
  });
  const druecke = (um: 1 | -1) => {
    gedrueckt.current = um;
    aendereAnzahl(t, um);
  };
  return (
    <div>
      <Figur t={t} p={q} />
      <span>
        {NAME[t]}
        <small>
          {engine.PREIS[t]} {L('Punkte', 'points')}
        </small>
      </span>
      <button
        ref={weniger}
        type="button"
        data-t={t}
        data-d="-1"
        aria-label={L(NAME[t] + ' weniger', 'Fewer: ' + NAME[t])}
        disabled={!anzahl}
        onClick={() => druecke(-1)}
      >
        −
      </button>
      <output>{anzahl}</output>
      <button
        ref={mehr}
        type="button"
        data-t={t}
        data-d="1"
        aria-label={L(NAME[t] + ' mehr', 'More: ' + NAME[t])}
        disabled={!darfKaufen}
        onClick={() => druecke(1)}
      >
        +
      </button>
    </div>
  );
}

export function ArmeeSchirm() {
  const einkauf = useLager(einkaufLager, (z) => z.einkauf);
  if (!einkauf) return null;
  const { o, q, h, geld } = einkauf;
  const { frei, figuren, max, genug, voll, darfKaufen } = kassenstand(einkauf);
  return (
    <Bildschirm route="armee">
      <Kopf
        titelId="at"
        titel={o.sp === 2 ? L('Armee für ', 'Army for ') + farbe(q) : L('Deine Armee', 'Your army')}
      />
      <p id="punkte" role="status">
        {L(`Noch ${frei} von ${geld} Punkten`, `${frei} of ${geld} points left`)}
        <small>
          {!genug
            ? L('Mindestens 3 Figuren', 'At least 3 pieces')
            : voll
              ? L(`Höchstens ${max} Figuren erreicht`, `Limit of ${max} pieces reached`)
              : L(`${figuren} Figuren, höchstens ${max}`, `${figuren} pieces, at most ${max}`)}
        </small>
      </p>
      <div id="kauf">
        {[5, 4, 3, 2, 1].map((t) => (
          <Kaufzeile key={t} t={t} q={q} anzahl={h[t]} darfKaufen={darfKaufen(t)} />
        ))}
      </div>
      <button type="button" className="knopf" id="azuf" onClick={waehleZufaelligeArmee}>
        {L('Zufällige Armee', 'Random army')}
      </button>
      <div className="unten">
        <button
          type="button"
          className="knopf haupt gross"
          id="afertig"
          disabled={!genug}
          onClick={schliesseEinkaufAb}
        >
          {o.sp === 2 && !q
            ? L('Weiter: Dunkel wählt', 'Next: Dark chooses')
            : o.sp === 3
              ? L('Fertig', 'Done')
              : L('Los geht’s', 'Start')}
        </button>
      </div>
    </Bildschirm>
  );
}
