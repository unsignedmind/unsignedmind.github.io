// Rückblick: Brett, Verlaufskurve, Bewertung des Zugs und die stärksten Alternativen
import { useMemo } from 'react';
import { begruende } from '../../coach/text.ts';
import { wegname } from '../../i18n/feldnamen.ts';
import { wann } from '../../i18n/format.ts';
import { DU, L, MODI, NAME } from '../../i18n/sprache.ts';
import { koordAn } from '../../state/abfragen.ts';
import { useLager } from '../../state/hooks.ts';
import { vorliebenLager } from '../../state/partie.ts';
import { rueckblickLager } from '../../state/rueckblick.ts';
import { nachZug } from '../../state/stellung.ts';
import type { Analysepunkt, Rueckblick } from '../../state/typen.ts';
import { beschreibe, wer } from '../../ui/beschriftung.ts';
import type { Marken } from '../../ui/brett/zellen.ts';
import { Spielfeld } from '../../ui/feld/Spielfeld.tsx';
import type { Aktionsliste } from '../../ui/feld/typen.ts';
import { Figur } from '../../ui/Figur.tsx';
import {
  abstandText,
  felderText,
  schlussText,
  schlussTitel,
  zugnote,
  zugText,
  zugTitel,
} from './ansicht.ts';
import { blaettere, springe } from './blaettern.ts';
import { abHier } from './steuerung.ts';

const Fortschritt = ({ rb }: { rb: Rueckblick }) => (
  <>
    <h2>{L('Einen Moment', 'One moment')}</h2>
    <p>
      {L('Der Coach sieht sich die Partie an: Zug ', 'The coach is looking at the game: move ') +
        `${rb.ana.length} ${L('von', 'of')} ${rb.pos.length - 1}`}
    </p>
  </>
);

function Zugkopf({ rb, a }: { rb: Rueckblick; a: Analysepunkt }) {
  const { i, pos, wende } = rb;
  const { g, m } = pos[i];
  const [note, klasse] = zugnote(a);
  return (
    <div className={'werzug s' + g.turn}>
      <Figur t={m ? m.t : 1} p={g.turn} />
      <span>
        <b>{zugTitel(rb, g.turn)}</b>
        <small>
          {`${i + 1} ${L('von', 'of')} ${pos.length - 1}` +
            (i === wende ? L(', hier kippt die Partie', ', turning point') : '')}
        </small>
      </span>
      <span className={'note ' + klasse}>{note}</span>
    </div>
  );
}

function Verlauf({ rb }: { rb: Rueckblick }) {
  const { hell, pos, i, wende, q } = rb;
  const ende = pos.length - 1;
  const fuerWen = wer(q.o, 0) === DU ? L('dich', 'you') : L('Hell', 'Light');
  return (
    <>
      <div
        id="kurve"
        role="group"
        aria-label={
          L(
            'Verlauf, je höher das Rosa, desto besser für ',
            'Course of the game, the higher the pink, the better for ',
          ) + fuerWen
        }
      >
        {hell.map((x, k) => (
          <button
            key={k}
            type="button"
            data-i={k}
            className={
              (k === i ? 'jetzt' : '') +
              (k === wende ? ' wende' : '') +
              (k === ende ? ' schluss' : pos[k].g.turn ? ' d' : '')
            }
            aria-label={
              (k < ende
                ? L('Zug ', 'Move ') + (k + 1) + ', ' + wer(q.o, pos[k].g.turn)
                : L('Ende', 'End')) + `, ${Math.round(x * 100)} ${L('Prozent', 'percent')}`
            }
            onClick={(e) => {
              void springe(k);
              e.currentTarget.focus({ preventScroll: true }); // Safari fokussiert Knöpfe nicht von selbst
            }}
          >
            <span style={{ height: Math.max(14, x * 100) + '%' }} />
          </button>
        ))}
      </div>
      <p className="leise">
        {L('Rosa: Chancen für ', 'Pink: chances for ') +
          fuerWen +
          L('. Streifen: wer zieht.', '. Stripe: whose move.')}
      </p>
    </>
  );
}

function Alternativen({ rb, a, koord }: { rb: Rueckblick; a: Analysepunkt; koord: boolean }) {
  const { g, m } = rb.pos[rb.i];
  return (
    <div className="zuege">
      <h3>{L('Stärkste Züge', 'Strongest moves')}</h3>
      {a.liste.map((x, k) => {
        const [text, klasse] = abstandText(a, k);
        const gespielt = x.from === m?.from && x.to === m.to;
        return (
          <button
            key={k}
            type="button"
            data-alt={k}
            aria-pressed={k === rb.alt}
            onClick={(e) => {
              void springe(rb.i, rb.alt === k ? null : k);
              scrollTo({ top: 0, behavior: 'smooth' });
              e.currentTarget.focus({ preventScroll: true });
            }}
          >
            <b>
              {`${k + 1}. ${NAME[x.t]}${felderText(g, x, koord)}${wegname(g, x)}` +
                (gespielt ? L(' (gespielt)', ' (played)') : '')}
            </b>
            <i className={klasse}>{text}</i>
            <small>{begruende(g, x, true)}</small>
          </button>
        );
      })}
      <p className="leise">
        {L(
          'Antippen spielt den Zug türkis auf dem Brett. Nochmal antippen zeigt wieder den echten Zug.',
          'Tap a move to play it in turquoise on the board. Tap again to go back to the actual move.',
        )}
      </p>
    </div>
  );
}

function aktionen({ i, pos, wende }: Rueckblick): Aktionsliste {
  const letzter = i === pos.length - 1;
  return [
    { id: 'rbz', text: L('Zurück', 'Back'), zu: !i, tut: () => blaettere(-1) },
    { id: 'rbv', text: L('Weiter', 'Next'), zu: letzter, tut: () => blaettere(1) },
    wende >= 0 && {
      id: 'rbw',
      text: L('Wendepunkt', 'Turning point'),
      zu: i === wende,
      tut: () => void springe(wende),
    },
    { id: 'abhier', text: L('Zug neu spielen', 'Replay this move'), zu: letzter, tut: abHier },
  ];
}

function Inhalt({ rb }: { rb: Rueckblick }) {
  const bewegung = useLager(rueckblickLager, (z) => z.bewegung);
  const koord = useLager(vorliebenLager, (z) => koordAn(z.v));
  const { q, archiv, pos, i, fertig, alt, vorher } = rb;
  const { g: davor, m } = pos[i];
  const letzter = i === pos.length - 1;
  const a = fertig && !letzter ? rb.ana[i] : null;

  // Gezeigt wird die Stellung nach dem Zug: dem gespielten (gelb) oder einer angetippten Alternative (türkis)
  const andere = a && alt !== null ? a.liste[alt] : null;
  const zug = andere ?? m;
  const g = useMemo(
    () => (zug && !vorher && !letzter ? nachZug(davor, zug) : davor),
    [davor, zug, vorher, letzter],
  );
  const marke = zug && (vorher ? { from: zug.from, to: -1 } : zug);
  const marken: Marken = letzter
    ? { letzt: q.letzt }
    : andere
      ? { rat: marke ?? undefined }
      : { letzt: marke };

  return (
    <Spielfeld
      titel={L('Rückblick', 'Review')}
      unterzeile={MODI[q.o.art][0] + ', ' + (archiv ? wann(archiv) : beschreibe(q.o))}
      klasse="rb"
      brett={{ g, marken, bewegung }}
      zoom={null}
      seiten={[
        { q: 0, g, name: wer(q.o, 0), dran: false },
        { q: 1, g, name: wer(q.o, 1), dran: false },
      ]}
      meldung={null}
      blase={null}
      tafel={
        fertig ? (
          <>
            {a ? <Zugkopf rb={rb} a={a} /> : <h2>{schlussTitel(rb)}</h2>}
            <Verlauf rb={rb} />
            <p>{a ? zugText(rb, a, koord) : schlussText(rb)}</p>
            {a && m && a.liste.length > 1 && <Alternativen rb={rb} a={a} koord={koord} />}
          </>
        ) : (
          <Fortschritt rb={rb} />
        )
      }
      aktionen={fertig ? aktionen(rb) : []}
    />
  );
}

export function RueckblickSchirm() {
  const rb = useLager(rueckblickLager, (z) => z.r);
  return rb && <Inhalt rb={rb} />;
}
