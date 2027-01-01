import { anzahl, wann } from '../../i18n/format.ts';
import { L, MODI } from '../../i18n/sprache.ts';
import { spieleNach, type Archivpartie } from '../../stand/archiv.ts';
import { beschreibe, farbe } from '../../ui/beschriftung.ts';
import { MiniBrett } from '../../ui/Figur.tsx';
import { rueckblick } from '../rueckblick/analyse.ts';

const ausgang = ({ o, s }: Archivpartie): string =>
  s < 0
    ? L('Remis', 'Draw')
    : o.sp === 2
      ? farbe(s as 0 | 1) + L(' gewinnt', ' wins')
      : s
        ? L('Verloren', 'Lost')
        : L('Gewonnen', 'Won');

// Karte einer Partie, ein Tipp darauf öffnet den Rückblick
export const PartieKarte = ({ p }: { p: Archivpartie }) => (
  <button
    type="button"
    className={'karte2 partie ' + (p.s < 0 || p.o.sp === 2 ? '' : p.s ? 'n' : 's')}
    data-partie={p.id}
    onClick={() => void rueckblick(spieleNach(p), p.id)}
  >
    <MiniBrett n={p.g.f.n} b={p.g.b} />
    <span>
      <b>{ausgang(p)}</b>
      <small>
        {`${MODI[p.o.art][0]}, ${beschreibe(p.o)}`}
        <br />
        {`${wann(p.id)}, ${anzahl(p.z.length, L('Zug', 'move'), L('Züge', 'moves'))}` +
          (p.v ? L(', neu gespielt ab Rückblick', ', replayed from review') : '')}
      </small>
    </span>
  </button>
);

export const Partienliste = ({ partien }: { partien: readonly Archivpartie[] }) =>
  partien.length ? (
    partien.map((p) => <PartieKarte key={p.id} p={p} />)
  ) : (
    <p className="leer">
      {L(
        'Noch keine beendete Partie. Sobald du eine zu Ende spielst, findest du sie hier.',
        'No finished games yet. Once you finish one, you will find it here.',
      )}
    </p>
  );
