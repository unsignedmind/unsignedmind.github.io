import { L } from '../../i18n/sprache.ts';
import type { Fehlerart } from '../../online/fehler.ts';
import { useLager } from '../../state/hooks.ts';
import { mitVorzeichen } from '../../ui/beschriftung.ts';
import { MiniBrett, ModusBild } from '../../ui/Figur.tsx';
import type { Eintrag } from './eintrag.ts';
import { listenLager, oeffnePartie, versucheErneut } from './laden.ts';
import { ausgangText, gegnerText, klemmtText, listenfehler, modusText, wannText } from './texte.ts';

// Was die Partie an der Elo geändert hat. mitHerkunft: daneben steht, an welcher.
function Plus({ e, mitHerkunft }: { e: Eintrag; mitHerkunft: boolean }) {
  if (e.von === 'zwei') return null;
  const online = e.von === 'online';
  const herkunft = mitHerkunft && (
    <small className={online ? 'on' : undefined}>{online ? 'Online' : 'Bots'}</small>
  );
  if (!e.wertung)
    return (
      <span className="plus">
        {e.gewertet ? (
          herkunft
        ) : (
          <small>
            {L('nicht', 'not')}
            <br />
            {L('gewertet', 'rated')}
          </small>
        )}
      </span>
    );
  const d = e.wertung.nach - e.wertung.vor;
  return (
    <span className="plus">
      <strong className={d < 0 ? 'ab' : undefined}>
        <span className="nurvor">Elo </span>
        {mitVorzeichen(d)}
      </strong>
      {herkunft}
    </span>
  );
}

// Karte einer Partie, ein Tipp darauf öffnet den Rückblick
function PartieKarte({ e, mitHerkunft }: { e: Eintrag; mitHerkunft: boolean }) {
  const oeffnet = useLager(listenLager, (z) => z.oeffnet === e.key);
  const klemmt = useLager(listenLager, (z) => (z.klemmt?.key === e.key ? z.klemmt.art : null));
  const rand = e.sieger < 0 || e.von === 'zwei' ? '' : e.sieger ? ' n' : ' s';
  return (
    <>
      <button
        type="button"
        className={'karte2 partie' + rand}
        data-partie={e.key}
        aria-busy={oeffnet || undefined}
        onClick={() => void oeffnePartie(e)}
      >
        {e.b ? <MiniBrett n={e.n} b={e.b} /> : <ModusBild art={e.art} />}
        <span>
          <b>{ausgangText(e)}</b>
          <small>
            {modusText(e)}
            <br />
            {gegnerText(e)}
            <br />
            {oeffnet ? L('Lädt …', 'Loading …') : wannText(e)}
          </small>
        </span>
        <Plus e={e} mitHerkunft={mitHerkunft} />
      </button>
      {klemmt && (
        <p className="leise" role="alert">
          {klemmtText(klemmt)}
        </p>
      )}
    </>
  );
}

export const Partienliste = ({
  partien,
  mitHerkunft = false,
}: {
  partien: readonly Eintrag[];
  mitHerkunft?: boolean;
}) => partien.map((e) => <PartieKarte key={e.key} e={e} mitHerkunft={mitHerkunft} />);

// Hinweis, dass etwas fehlt, mit einem Knopf für den nächsten Versuch
export const Ladefehler = ({ art, text }: { art: Fehlerart; text?: string }) => (
  <div className="ladefehler" role="status">
    <p className="leise">{text ?? listenfehler(art)}</p>
    <button type="button" className="mehrlink" onClick={versucheErneut}>
      {L('Nochmal versuchen', 'Try again')}
    </button>
  </div>
);
