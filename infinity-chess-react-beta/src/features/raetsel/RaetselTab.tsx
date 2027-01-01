import { datum } from '../../i18n/format.ts';
import { L, RTYP } from '../../i18n/sprache.ts';
import {
  geloest,
  loesungen,
  loesungVon,
  RAETSELTYPEN,
  raetselVom,
  serie,
  type Loesungen,
} from '../../stand/raetsel.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import type { Raetseltyp } from '../../state/typen.ts';
import { MiniBrett } from '../../ui/Figur.tsx';
import { Tab } from '../../ui/rahmen/Tab.tsx';
import { Pfad } from '../../ui/Svg.tsx';
import { useHeute } from '../../ui/useHeute.ts';
import { Zahlen } from '../../ui/Zahlen.tsx';
import { blaettereMonat, gezeigt, kalenderLager, waehleTag } from './kalender.ts';
import { raetselStart } from './steuerung.ts';

function Aufgabe({ tag, typ, l }: { tag: number; typ: Raetseltyp; l: Loesungen }) {
  const { n, g } = raetselVom(tag, typ);
  const fertig = !!loesungVon(tag, typ, l);
  return (
    <button
      type="button"
      className={'aufg' + (fertig ? ' ok' : '')}
      data-typ={typ}
      onClick={() => raetselStart(tag, typ)}
    >
      <MiniBrett n={5} b={g.b} />
      <span>
        <b>{RTYP[typ]}</b>
        <small>
          {n
            ? L(`Gewinne in ${n} Zügen`, `Win in ${n} moves`)
            : L('Volles Brett gegen den Bot auf Mittel', 'Full board against the medium bot')}
        </small>
      </span>
      <i>{fertig ? L('Gelöst', 'Solved') : L('Spielen', 'Play')}</i>
    </button>
  );
}

function Kalendertag({
  x,
  nr,
  punkte,
  gewaehlt,
  zu,
}: {
  x: number;
  nr: number;
  punkte: number;
  gewaehlt: boolean;
  zu: boolean;
}) {
  return (
    <button
      type="button"
      data-tag={x}
      className={(punkte ? 'ok' : '') + (gewaehlt ? ' jetzt' : '')}
      aria-current={gewaehlt ? 'date' : undefined}
      disabled={zu}
      aria-label={datum(x) + (punkte ? `, ${punkte} ${L('von 3 gelöst', 'of 3 solved')}` : '')}
      onClick={() => waehleTag(x)}
    >
      {nr}
      <em>{'•'.repeat(punkte)}</em>
    </button>
  );
}

// Bereich „Tagesrätsel“: Aufgaben des gewählten Tages, Serie und Kalender
export function RaetselTab() {
  const t = useHeute();
  const l = useStand(loesungen, (x) => x);
  const { tag, erster, tage, leer } = gezeigt(
    useLager(kalenderLager, (z) => z),
    t,
  );
  const geloeste = Object.values(l);
  const amEnde = erster + tage > t;
  return (
    <Tab route="raetsel">
      <h1 tabIndex={-1}>{L('Tagesrätsel', 'Daily puzzles')}</h1>
      <div className="heute" id="heute">
        <h2>
          {(tag === t ? L('Heute, ', 'Today, ') : '') +
            datum(tag, { day: 'numeric', month: 'long' })}
        </h2>
        {RAETSELTYPEN.map((typ) => (
          <Aufgabe key={typ} tag={tag} typ={typ} l={l} />
        ))}
      </div>
      <dl className="zahlen" id="rzahl">
        <Zahlen
          werte={[
            [L('Serie', 'Streak'), serie(l)],
            [L('Gelöst', 'Solved'), geloeste.length],
            [L('Ohne Hinweis', 'No hints'), geloeste.filter((x) => !x.hilfe).length],
          ]}
        />
      </dl>
      <div className="monat">
        <button
          type="button"
          className="rund"
          id="mz"
          aria-label={L('Voriger Monat', 'Previous month')}
          onClick={() => blaettereMonat(-1)}
        >
          <Pfad d="M15 5l-7 7 7 7" />
        </button>
        <h2 id="mname">{datum(erster, { month: 'long', year: 'numeric' })}</h2>
        <button
          type="button"
          className="rund"
          id="mv"
          aria-label={L('Nächster Monat', 'Next month')}
          disabled={amEnde}
          style={{ opacity: amEnde ? 0.35 : 1 }}
          onClick={() => blaettereMonat(1)}
        >
          <Pfad d="M9 5l7 7-7 7" />
        </button>
      </div>
      <div id="kal">
        {L(
          ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
          ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
        ).map((x) => (
          <span key={x}>{x}</span>
        ))}
        {Array.from({ length: leer }, (_, i) => (
          <i key={'leer' + i} />
        ))}
        {Array.from({ length: tage }, (_, i) => (
          <Kalendertag
            key={i}
            x={erster + i}
            nr={i + 1}
            punkte={geloest(erster + i, l)}
            gewaehlt={erster + i === tag}
            zu={erster + i > t}
          />
        ))}
      </div>
      <p className="leise">
        {L(
          'Tippe einen Tag an, um seine Aufgaben zu sehen. Jeder Punkt ist eine gelöste. Für die Serie reicht eine am selben Tag.',
          'Tap a day to see its challenges. Each dot is a solved one. One a day keeps your streak going.',
        )}
      </p>
    </Tab>
  );
}
