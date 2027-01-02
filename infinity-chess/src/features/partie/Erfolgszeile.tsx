import type { ReactNode } from 'react';
import { erfolg, hatStufen } from '../../data/erfolge.js';
import { L } from '../../i18n/sprache.ts';
import { geheZu } from '../../router.ts';
import { erfolgName, stufenText } from '../../stand/erfolgtext.ts';
import type { Erfolgsbuchung, Stufe } from '../../state/typen.ts';
import { Abzeichen } from '../../ui/Abzeichen.tsx';
import { Pfad } from '../../ui/Svg.tsx';
import { oeffneErfolg } from '../erfolge/detail.ts';

interface Zeile {
  bild: ReactNode;
  oben: string;
  name?: string;
  text?: string;
}

const einer = ({ id, stufe }: Stufe): Zeile => {
  const e = erfolg(id);
  return {
    bild: <Abzeichen id={id} stufe={stufe} />,
    oben: hatStufen(e)
      ? L(`Neue Stufe: ${stufenText(stufe)}`, `New tier: ${stufenText(stufe)}`)
      : L('Neuer Erfolg', 'New achievement'),
    name: erfolgName(e),
  };
};

const mehrere = (neu: readonly Stufe[]): Zeile => ({
  bild: (
    <span className="stapelbild">
      {neu.slice(0, 3).map((x) => (
        <Abzeichen key={x.id} {...x} />
      ))}
    </span>
  ),
  oben: L(`${neu.length} neue Erfolge`, `${neu.length} new achievements`),
  text: neu.map(({ id }) => erfolgName(erfolg(id))).join(', '),
});

const knappDaneben = ({ id, elo, ab }: NonNullable<Erfolgsbuchung['knapp']>): Zeile => ({
  bild: <Abzeichen id={id} stufe={0} />,
  oben: L('Knapp daneben', 'So close'),
  name: erfolgName(erfolg(id)),
  text: L(
    `Geschafft gegen ${elo}, zählt ab\u00a0${ab}`,
    `Done against ${elo}, counts from\u00a0${ab}`,
  ),
});

// Neue Erfolge nach einer Partie, unter dem Brett über den Kronen
export function Erfolgszeile({ neu, knapp }: Erfolgsbuchung) {
  const zeile =
    neu.length > 1 ? mehrere(neu) : neu.length ? einer(neu[0]) : knapp && knappDaneben(knapp);
  if (!zeile) return null;
  const { bild, oben, name, text } = zeile;
  const id = (neu[0] ?? knapp)?.id;
  return (
    <button
      type="button"
      id="erfolgzeile"
      className={neu.length ? 'neu' : ''}
      onClick={() => {
        if (neu.length > 1) geheZu('erfolge');
        else if (id) oeffneErfolg(id);
      }}
    >
      {bild}
      <span>
        <small>{oben}</small>
        {name && <b>{name}</b>}
        {text && <span>{text}</span>}
      </span>
      <Pfad d="M9 5l7 7-7 7" />
    </button>
  );
}
