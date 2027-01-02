import type { Ware, Warenart } from '../../data/shop.js';
import { L } from '../../i18n/sprache.ts';
import { geheZurueck } from '../../router.ts';
import { gehoert, gewaehlt, konto, type Konto } from '../../stand/konto.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import { Figur, MiniBrett } from '../../ui/Figur.tsx';
import { Kontoknopf } from '../../ui/Muenze.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { drueckeWarenknopf, shopLager } from './shop.ts';

const ART = (art: Warenart): string =>
  ({
    brett: L('Brett', 'Board'),
    figuren: L('Figurenset', 'Piece set'),
    app: L('App-Design', 'App design'),
  })[art];

const STELLUNG = {
  0: -4,
  2: -5,
  4: -2,
  8: -1,
  11: -3,
  15: 2,
  17: 1,
  19: 1,
  21: 3,
  22: 5,
  24: 4,
};

function standtext(w: Ware, k: Konto, frisch: boolean): readonly [titel: string, text: string] {
  if (frisch)
    return [L('Gehört jetzt dir!', "It's yours!"), L('Ist schon eingestellt.', 'Already in use.')];
  if (gehoert(w, k))
    return [
      gewaehlt(w.art, k) === w ? L('Gerade aktiv', 'In use') : L('Gehört dir', 'Yours'),
      L('Du kannst jederzeit wechseln.', 'You can switch at any time.'),
    ];
  const fehlt = w.preis - k.stand;
  return [
    w.preis + L(' Kronen', ' crowns'),
    fehlt > 0
      ? L(`Dir fehlen noch ${fehlt}.`, `You need ${fehlt} more.`)
      : L(`Danach bleiben dir ${-fehlt}.`, `You will have ${-fehlt} left.`),
  ];
}

export function WareSchirm() {
  const w = useLager(shopLager, (z) => z.ware);
  const frisch = useLager(shopLager, (z) => z.frisch);
  const k = useStand(konto, (k) => k);
  if (!w) return null;
  const meins = gehoert(w, k);
  const [titel, text] = standtext(w, k, frisch);
  return (
    <Bildschirm route="ware">
      <Kopf breit titelId="warenname" titel={L(w.de, w.en)} rechts={<Kontoknopf />} />
      <p className="leise mittig" id="warenart">
        {ART(w.art) + (meins ? '' : L(' · Vorschau', ' · Preview'))}
      </p>
      <div id="warenbild">
        <MiniBrett n={5} b={STELLUNG} />
        <div id="parade" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((t) => (
            <Figur key={t} t={t} p={0} />
          ))}
        </div>
      </div>
      <div id="warenstand" role="status">
        <b>{titel}</b>
        <span>{text}</span>
      </div>
      <div className="stapel">
        <button
          type="button"
          className="knopf haupt gross"
          id="warenknopf"
          hidden={!meins && w.preis > k.stand}
          onClick={drueckeWarenknopf}
        >
          {!meins
            ? L(`Für ${w.preis} Kronen kaufen`, `Buy for ${w.preis} crowns`)
            : gewaehlt(w.art, k) === w
              ? L('Damit spielen', 'Play with it')
              : L('Einstellen', 'Use it')}
        </button>
        <button type="button" className="knopf" data-zu onClick={geheZurueck}>
          {L('Zurück zum Shop', 'Back to the shop')}
        </button>
      </div>
    </Bildschirm>
  );
}
