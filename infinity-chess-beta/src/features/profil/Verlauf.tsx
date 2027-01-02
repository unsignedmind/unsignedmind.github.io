import { L } from '../../i18n/sprache.ts';
import { IM_PROFIL } from '../archiv/laden.ts';
import type { Ansicht } from '../archiv/liste.ts';
import { Ladefehler, Partienliste } from '../archiv/PartieKarte.tsx';

// Die letzten Partien. zahl: so viele gibt es insgesamt, null wenn das noch niemand weiß
export function Verlauf({
  titel,
  liste: { partien, mehr, laedt, fehler },
  zahl = null,
  mitFehler = true,
  alle,
}: {
  titel: string;
  liste: Ansicht;
  zahl?: number | null;
  mitFehler?: boolean;
  alle: () => void;
}) {
  const n = mehr || fehler ? zahl : partien.length;
  const laden = laedt || mehr;
  return (
    <>
      <div className="reihe">
        <h2>{titel}</h2>
        {partien.length > IM_PROFIL && (
          <button type="button" className="mehrlink" id="alle" onClick={alle}>
            {n && n >= partien.length
              ? L(`Alle ${n} ansehen`, `View all ${n}`)
              : L('Alle ansehen', 'View all')}
          </button>
        )}
      </div>
      {fehler && mitFehler && <Ladefehler art={fehler} />}
      <div id="letzte">
        <Partienliste partien={partien.slice(0, IM_PROFIL)} />
      </div>
      {!partien.length && !fehler && (
        <p className={laden ? 'leise mittig' : 'leer'} role={laden ? 'status' : undefined}>
          {laden
            ? L('Lädt …', 'Loading …')
            : L(
                'Noch keine beendete Partie. Sobald du eine zu Ende spielst, findest du sie hier.',
                'No finished games yet. Once you finish one, you will find it here.',
              )}
        </p>
      )}
    </>
  );
}
