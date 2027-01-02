import { ERFOLGE, hatStufen, type Erfolg } from '../../data/erfolge.js';
import { L } from '../../i18n/sprache.ts';
import { geheUeberLink } from '../../router.ts';
import { stufeVon, verdienst } from '../../stand/erfolge.ts';
import { bedingung, erfolgName, fortschritt, stufenText, vonText } from '../../stand/erfolgtext.ts';
import { Abzeichen, Balken } from '../../ui/Abzeichen.tsx';
import { Pfad } from '../../ui/Svg.tsx';
import { geschafft } from './auswahl.ts';
import { useErfolgsstand } from './useErfolgsstand.ts';

const IN_VITRINE = 5;

type Ziel = { e?: Erfolg; f: [number, number] | null };

// Was am nächsten liegt: der größte angefangene Fortschritt, sonst der erste offene Erfolg
function naechster(): Ziel {
  const offen = ERFOLGE.flatMap((e) => {
    const f = fortschritt(e);
    return f?.[0] ? [{ e, f }] : [];
  }).sort((a, b) => b.f[0] / b.f[1] - a.f[0] / a.f[1]);
  return offen[0] ?? { e: ERFOLGE.find((e) => !stufeVon(e.id)), f: null };
}

// Im Profil: die zuletzt verdienten Abzeichen, dahinter offene, und das nächste Ziel
export function Vitrine() {
  useErfolgsstand();
  const am = (e: Erfolg) => verdienst(e.id)?.am ?? 0;
  const gezeigt = [...ERFOLGE].sort((a, b) => am(b) - am(a)).slice(0, IN_VITRINE);
  const { e, f } = naechster();
  return (
    <>
      <div className="reihe">
        <h2>{L('Erfolge', 'Achievements')}</h2>
        <span className="leise" id="erfolgzahl">
          {vonText([geschafft(ERFOLGE), ERFOLGE.length])}
        </span>
      </div>
      <button
        type="button"
        id="vitrine"
        data-geh="erfolge"
        onClick={() => geheUeberLink('erfolge')}
      >
        <span className="regal">
          {gezeigt.map((x) => (
            <Abzeichen key={x.id} id={x.id} stufe={stufeVon(x.id)} />
          ))}
          <Pfad d="M9 5l7 7-7 7" />
        </span>
        {e && (
          <span className="ziel">
            <span>
              <small>{L('Als Nächstes', 'Up next')}</small>
              {` ${erfolgName(e)}` + (hatStufen(e) ? ', ' + stufenText(stufeVon(e.id) + 1) : '')}
            </span>
            {f ? (
              <>
                <b>{vonText(f)}</b>
                <Balken ist={f[0]} ziel={f[1]} />
              </>
            ) : (
              <small>{bedingung(e)}</small>
            )}
          </span>
        )}
      </button>
    </>
  );
}
