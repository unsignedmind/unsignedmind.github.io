import * as engine from '../../engine/index.js';
import { L, MODI } from '../../i18n/sprache.ts';
import { geheUeberLink } from '../../router.ts';
import { partieLaeuft } from '../../state/abfragen.ts';
import { useLager } from '../../state/hooks.ts';
import { onlineLager } from '../../state/online.ts';
import { partieLager } from '../../state/partie.ts';
import type { Modus } from '../../state/typen.ts';
import { beschreibe } from '../../ui/beschriftung.ts';
import { Figur, figurProps, MiniBrett, ModusBild } from '../../ui/Figur.tsx';
import { Tab } from '../../ui/rahmen/Tab.tsx';
import { sofortSpielen, waehleModus } from '../einrichten/einrichten.ts';
import { InstallKnopf } from '../installieren/InstallKnopf.tsx';
import { CodeKnopf, istDran, OnlineKarten } from '../lobby/OnlineKarten.tsx';

// Laufband unter dem Titel: zwei Reihen, die sich nach der Hälfte wiederholen
const BAND: Readonly<Record<number, number>> = {
  1: -4,
  4: 1,
  7: 3,
  10: -2,
  13: 5,
  16: -1,
  18: 4,
};
const Laufband = () => (
  <div className="band" aria-hidden="true">
    <div id="lauf">
      {Array.from({ length: 40 }, (_, i) => {
        const figur = BAND[i % 20];
        return (
          <i key={i} className={((i >> 1) + (i % 2)) % 2 ? 'd' : undefined}>
            {figur && <Figur {...figurProps(figur)} />}
          </i>
        );
      })}
    </div>
  </div>
);

function Partiekarten() {
  const partie = useLager(partieLager, (z) => z.partie);
  const { o, g } = partie;
  const laeuft = partieLaeuft(partie);
  // Nur eine Karte ist gelb, und wer online wartet, geht vor
  const gelb = useLager(onlineLager, (z) => istDran(z.laufend)) ? '' : ' gelb';
  const unterzeile = (
    <small>
      {MODI[o.art][0]}
      <br />
      {beschreibe(o)}
    </small>
  );
  return (
    <div id="mliste">
      <OnlineKarten />
      {laeuft && (
        <button
          type="button"
          className={'karte2' + gelb}
          data-geh="partie"
          onClick={() => geheUeberLink('partie')}
        >
          <span>
            <b>{L('Weiterspielen', 'Continue')}</b>
            {unterzeile}
          </span>
          {/* Solange verdeckt aufgestellt wird, verrät auch das kleine Bild nichts */}
          <MiniBrett n={g.f.n} b={g.blind && engine.setzen(g) ? [] : g.b} />
        </button>
      )}
      <button
        type="button"
        className={'karte2' + (laeuft ? '' : gelb)}
        id="sofort"
        onClick={sofortSpielen}
      >
        <span>
          <b>{L('Sofort spielen', 'Quick play')}</b>
          {unterzeile}
        </span>
        <Figur t={5} p={0} />
      </button>
    </div>
  );
}

const Moduskacheln = () => (
  <div id="modi">
    {(Object.keys(MODI) as Modus[]).map((art) => (
      <button
        key={art}
        type="button"
        className="kachel"
        data-art={art}
        onClick={() => waehleModus(art)}
      >
        <ModusBild art={art} />
        <b>{MODI[art][0]}</b>
      </button>
    ))}
    <button
      type="button"
      className="kachel"
      data-geh="regeln"
      onClick={() => geheUeberLink('regeln')}
    >
      <div className="mini frage" aria-hidden="true">
        <i className="q">?</i>
      </div>
      <b>{L('Lernen', 'Learn')}</b>
    </button>
  </div>
);

export const MenueTab = () => (
  <Tab route="menue">
    <h1 tabIndex={-1}>Infinity Chess</h1>
    <Laufband />
    <Partiekarten />
    <InstallKnopf />
    <div className="reihe">
      <h2>{L('Modus wählen', 'Choose a mode')}</h2>
      <CodeKnopf />
    </div>
    <Moduskacheln />
  </Tab>
);
