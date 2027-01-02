import { L, MODI } from '../../i18n/sprache.ts';
import type { Modus } from '../../state/typen.ts';
import { ModusBild } from '../../ui/Figur.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';

export const RegelnModi = () => (
  <Bildschirm route="regeln-modi" klasse="text">
    <Kopf titel={L('Modi', 'Modes')} />
    <div id="rmodi">
      {(Object.keys(MODI) as Modus[]).map((art) => (
        <div key={art} className="modusregel">
          <ModusBild art={art} />
          <div>
            <h2>{MODI[art][0]}</h2>
            <p>{MODI[art][1]}</p>
          </div>
        </div>
      ))}
    </div>
  </Bildschirm>
);
