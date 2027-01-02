import { Fragment } from 'react';
import { L } from '../../i18n/sprache.ts';
import type { Lohn as Lohnposten } from '../../lib/kronen.js';
import { geheZu } from '../../router.ts';
import { konto } from '../../stand/konto.ts';
import { useStand } from '../../state/hooks.ts';
import { botName } from '../../ui/beschriftung.ts';
import { Muenze } from '../../ui/Muenze.tsx';

const halbText = (halb: NonNullable<Lohnposten['halb']>): string =>
  ({
    remis: L('Remis, die Hälfte', 'Draw, half'),
    coach: L('Mit Coach, die Hälfte', 'With coach, half'),
    viele: L('Schon viele Siege heute, die Hälfte', 'Many wins today, half'),
  })[halb];

function posten(k: Lohnposten, name: string): [text: string, wert: string | number][] {
  return [
    [
      k.ausgang === 's'
        ? L(`Sieg gegen ${name} (${k.elo})`, `Win against ${name} (${k.elo})`)
        : L(`Partie gegen ${name} (${k.elo})`, `Game against ${name} (${k.elo})`),
      k.grund,
    ],
    ...(k.wertung ? [[L('Gewertete Partie', 'Rated game'), k.wertung] as [string, number]] : []),
    ...(k.halb ? [[halbText(k.halb), '−' + k.abzug] as [string, string]] : []),
    ...(k.erster
      ? [[L('Erster Sieg heute', 'First win today'), k.erster] as [string, number]]
      : []),
  ];
}

// Kronen nach einer Partie, unter dem Brett. Bleibt eingehängt, damit Screenreader den Lohn melden.
// gegner: Name des Gegners in einer Online-Partie, sonst war es ein Bot
export function Lohn({ k, gegner }: { k: Lohnposten | null; gegner?: string }) {
  const stand = useStand(konto, (x) => x.stand);
  return (
    <div id="lohn" hidden={!k}>
      <div id="lohntext" role="status">
        {k && (
          <>
            <div>
              <Muenze />
              <b>{`+${k.summe} ${L('Kronen', 'crowns')}`}</b>
              <span>{`${stand} ${L('gesamt', 'total')}`}</span>
            </div>
            <dl>
              {posten(k, gegner ?? botName({ sp: 1, elo: k.elo })).map(([text, wert]) => (
                <Fragment key={text}>
                  <dt>{text}</dt>
                  <dd>{wert}</dd>
                </Fragment>
              ))}
            </dl>
          </>
        )}
      </div>
      <button type="button" className="knopf haupt" id="zumshop" onClick={() => geheZu('shop')}>
        {L('Zum Shop', 'To the shop')}
      </button>
    </div>
  );
}
