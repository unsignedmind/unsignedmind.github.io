import { ERFOLGE, GRUPPEN, hatStufen, type Erfolg } from '../../data/erfolge.js';
import { L } from '../../i18n/sprache.ts';
import { stufeVon } from '../../stand/erfolge.ts';
import { bedingung, erfolgName, fortschritt, grenzeText, vonText } from '../../stand/erfolgtext.ts';
import { Abzeichen, Balken, Plakette } from '../../ui/Abzeichen.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { Pfad } from '../../ui/Svg.tsx';
import { geschafft } from './auswahl.ts';
import { oeffneErfolg } from './detail.ts';
import { Fortschritt } from './Fortschritt.tsx';
import { useErfolgsstand } from './useErfolgsstand.ts';

function Zeile({ e }: { e: Erfolg }) {
  const stufe = stufeVon(e.id);
  const f = fortschritt(e);
  const grenze = grenzeText(e);
  return (
    <button type="button" data-erfolg={e.id} onClick={() => oeffneErfolg(e.id)}>
      <Abzeichen id={e.id} stufe={stufe} />
      <span>
        <b>{erfolgName(e)}</b>
        <small>{bedingung(e)}</small>
        {grenze && <strong>{grenze}</strong>}
        {f && <Fortschritt f={f} als="span" zahl="strong" />}
      </span>
      {stufe > 0 &&
        (hatStufen(e) ? (
          <Plakette stufe={stufe} />
        ) : (
          <Pfad d="M5 13l5 5L19.5 7" beschriftung={L('geschafft', 'earned')} />
        ))}
    </button>
  );
}

export function ErfolgeSchirm() {
  useErfolgsstand();
  const n = geschafft(ERFOLGE);
  return (
    <Bildschirm route="erfolge">
      <Kopf titel={L('Erfolge', 'Achievements')} />
      <div id="erfolgstand">
        <b>{n}</b>
        <div>
          <span>{L(`von ${ERFOLGE.length} geschafft`, `of ${ERFOLGE.length} earned`)}</span>
          <Balken ist={n} ziel={ERFOLGE.length} />
        </div>
      </div>
      <div id="erfolgliste">
        {GRUPPEN.map(([de, en], i) => {
          const liste = ERFOLGE.filter((e) => e.gruppe === i);
          return [
            <div key={'kopf' + i} className="reihe">
              <h2>{L(de, en)}</h2>
              <span className="leise">{vonText([geschafft(liste), liste.length])}</span>
            </div>,
            <div key={'liste' + i} className="erfolge">
              {liste.map((e) => (
                <Zeile key={e.id} e={e} />
              ))}
            </div>,
          ];
        })}
      </div>
      <p className="leise">
        {L(
          'Es zählen gewertete Online-Partien und Partien gegen den Bot ohne Coach und ohne Rückgängig.',
          'Rated online games count, and games against the bot without coach and without undo.',
        )}
      </p>
    </Bildschirm>
  );
}
