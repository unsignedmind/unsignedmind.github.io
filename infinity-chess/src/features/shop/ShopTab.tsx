import { ARTEN, WAREN, type Ware, type Warenart } from '../../data/shop.js';
import { L } from '../../i18n/sprache.ts';
import { gehoert, gewaehlt, konto } from '../../stand/konto.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import { farbStil } from '../../ui/aussehen.ts';
import { MiniBrett } from '../../ui/Figur.tsx';
import { Kontoknopf, Muenze } from '../../ui/Muenze.tsx';
import { Tab } from '../../ui/rahmen/Tab.tsx';
import { oeffneWare, shopLager, waehleRegal } from './shop.ts';

const abteilung = (art: Warenart): string =>
  ({ brett: L('Bretter', 'Boards'), figuren: L('Figuren', 'Pieces'), app: 'App' })[art];

const PROBE = { 0: -4, 2: 3, 4: 5, 6: 1, 8: -2 };

function Bild({ w }: { w: Ware }) {
  if (w.art === 'figuren') return <MiniBrett n={3} b={PROBE} satz={w.id} />;
  if (w.art === 'brett')
    return (
      <span style={farbStil(w)}>
        <MiniBrett n={3} b={PROBE} />
      </span>
    );
  return (
    <span className="appbild" style={farbStil(w)} aria-hidden="true">
      <b>Infinity Chess</b>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

function Regal() {
  const regal = useLager(shopLager, (z) => z.regal);
  const k = useStand(konto, (k) => k);
  return (
    <>
      <div className="seg" id="regale" role="group" aria-label={L('Abteilung', 'Section')}>
        {ARTEN.map((art) => (
          <button
            key={art}
            type="button"
            data-regal={art}
            aria-pressed={art === regal}
            onClick={() => waehleRegal(art)}
          >
            {abteilung(art)}
          </button>
        ))}
      </div>
      <div id="waren">
        {WAREN.filter((w) => w.art === regal).map((w) => {
          const aktiv = gewaehlt(w.art, k) === w;
          return (
            <button
              key={w.id}
              type="button"
              className={'ware' + (aktiv ? ' aktiv' : '')}
              data-ware={w.id}
              onClick={() => oeffneWare(w)}
            >
              <Bild w={w} />
              <b>{L(w.de, w.en)}</b>
              <small>
                {aktiv ? (
                  L('Aktiv', 'Active')
                ) : gehoert(w, k) ? (
                  L('Gehört dir', 'Yours')
                ) : (
                  <>
                    <Muenze />
                    {w.preis}
                    <span className="nurvor">{L(' Kronen', ' crowns')}</span>
                  </>
                )}
              </small>
            </button>
          );
        })}
      </div>
    </>
  );
}

export const ShopTab = () => (
  <Tab route="shop">
    <div className="shopkopf">
      <h1 tabIndex={-1}>Shop</h1>
      <Kontoknopf />
    </div>
    <Regal />
  </Tab>
);
