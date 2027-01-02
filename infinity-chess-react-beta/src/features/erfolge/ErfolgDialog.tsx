// Fenster zu einem Erfolg: Bedingung, Stufen und was davon geschafft ist
import type { ReactNode } from 'react';
import { erfolg, hatStufen, MODUS_IDS, type Erfolg } from '../../data/erfolge.js';
import { datum } from '../../i18n/format.ts';
import { L, MODI } from '../../i18n/sprache.ts';
import { erfolgsstand, stufeVon, verdienst } from '../../stand/erfolge.ts';
import {
  bedingung,
  erfolgName,
  fortschritt,
  grenzeText,
  stufenText,
} from '../../stand/erfolgtext.ts';
import { dialogLager, schliesse } from '../../state/dialog.ts';
import { useLager } from '../../state/hooks.ts';
import { Abzeichen, Plakette } from '../../ui/Abzeichen.tsx';
import { botName } from '../../ui/beschriftung.ts';
import { Dialog } from '../../ui/Dialog.tsx';
import { mitAutofokus } from '../../ui/mitAutofokus.ts';
import { Pfad } from '../../ui/Svg.tsx';
import { Fortschritt } from './Fortschritt.tsx';
import { useErfolgsstand } from './useErfolgsstand.ts';

const BRETTER = [5, 6, 7];
const STUFEN = [1, 2, 3];

const Zelle = ({ da, text }: { da: boolean; text?: ReactNode }) => (
  <td className={da ? 'da' : ''}>
    <span>
      {da && <Pfad d="M5 13l5 5L19.5 7" />}
      {text ?? <i className="nurhoeren">{da ? L('geschafft', 'done') : L('offen', 'open')}</i>}
    </span>
  </td>
);

const Tafelkopf = ({ ecke }: { ecke?: string }) => (
  <thead>
    <tr>
      <th>{ecke}</th>
      {BRETTER.map((n) => (
        <th key={n} scope="col">{`${n} × ${n}`}</th>
      ))}
    </tr>
  </thead>
);

// Mindest-Elo je Stufe und Brett. Abgehakt ist, was der beste Sieg auf seinem Brett wert war.
function Stufentafel({ id, stufen }: { id: string; stufen: NonNullable<Erfolg['stufen']> }) {
  const v = verdienst(id);
  return (
    <table>
      <Tafelkopf ecke={L('Zählt ab Elo', 'Counts from Elo')} />
      <tbody>
        {STUFEN.map((s) => (
          <tr key={s}>
            <th scope="row">
              <Plakette stufe={s} />
            </th>
            {BRETTER.map((n) => (
              <Zelle key={n} da={v?.n === n && v.stufe >= s} text={stufen[n][s - 1]} />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const Reisetafel = () => (
  <table className="reise">
    <Tafelkopf />
    <tbody>
      {MODUS_IDS.map((art) => (
        <tr key={art}>
          <th scope="row">{MODI[art][0]}</th>
          {BRETTER.map((n) => (
            <Zelle key={n} da={erfolgsstand.lies().reise.includes(`${art}-${n}`)} />
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

const Dauertafel = ({ id, dauer }: { id: string; dauer: readonly number[] }) => (
  <table className="dauer">
    <tbody>
      <tr>
        {STUFEN.map((s) => (
          <th key={s} scope="col">
            <Plakette stufe={s} />
          </th>
        ))}
      </tr>
      <tr>
        {dauer.map((ziel, i) => (
          <Zelle key={i} da={stufeVon(id) > i} text={ziel} />
        ))}
      </tr>
    </tbody>
  </table>
);

function verdienstText(e: Erfolg): string {
  const v = verdienst(e.id);
  if (!v) return L('Noch offen.', 'Not earned yet.');
  const d = new Date(v.am);
  const am = datum(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const was = hatStufen(e) ? stufenText(v.stufe) : L('Geschafft', 'Earned');
  const wen = v.online
    ? L('einen Online-Gegner', 'an online opponent')
    : botName({ sp: 1, elo: v.elo });
  const gegen = v.elo ? `${wen} (${v.elo})` : '';
  return (
    L(`${was} am ${am}`, `${was} on ${am}`) +
    (gegen && L(` gegen ${gegen}`, ` against ${gegen}`)) +
    '.' +
    (e.stufen ? L(' Es zählt deine beste Stufe.', ' Your best tier counts.') : '')
  );
}

function Detail({ e }: { e: Erfolg }) {
  useErfolgsstand();
  const f = fortschritt(e);
  const grenze = e.stufen ? '' : grenzeText(e);
  return (
    <>
      <header>
        <Abzeichen id={e.id} stufe={stufeVon(e.id)} />
        <div>
          <h2 id="erfolgname">{erfolgName(e)}</h2>
          <p>{bedingung(e)}</p>
          {grenze && <b>{grenze}</b>}
        </div>
      </header>
      {f && <Fortschritt f={f} als="div" zahl="b" />}
      {e.stufen ? (
        <Stufentafel id={e.id} stufen={e.stufen} />
      ) : e.id === 'weltreise' ? (
        <Reisetafel />
      ) : (
        e.dauer && <Dauertafel id={e.id} dauer={e.dauer} />
      )}
      <p>{verdienstText(e)}</p>
    </>
  );
}

export function ErfolgDialog() {
  const id = useLager(dialogLager, (z) => z.erfolgId);
  return (
    <Dialog name="erfolg" titelId="erfolgname">
      <div id="erfolgdetail">{id && <Detail e={erfolg(id)} />}</div>
      <div className="stapel">
        <button
          type="button"
          className="knopf haupt"
          id="erfolgzu"
          ref={mitAutofokus}
          onClick={() => schliesse('erfolg')}
        >
          {L('Schließen', 'Close')}
        </button>
      </div>
    </Dialog>
  );
}
