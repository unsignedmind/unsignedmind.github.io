// Was nur die Erklärseiten der Strategie-Lektionen zeigen
import type { Strategie } from '../../data/strategielektionen.js';
import { L } from '../../i18n/sprache.ts';
import type { Seite } from '../../state/typen.ts';
import { Figur } from '../../ui/Figur.tsx';
import { zeigeSeite, type Erklaerung } from './strategie.ts';

export const Seitenwahl = ({ lektion, seite }: Erklaerung) => (
  <div className="seg" id="stwahl" role="group" aria-label={L('Ansicht', 'View')}>
    {lektion.seiten.map((x, i) => (
      <button
        key={i}
        type="button"
        data-seite={i}
        aria-pressed={i === seite}
        onClick={() => zeigeSeite(i)}
      >
        {L(x.knopf.de, x.knopf.en)}
      </button>
    ))}
  </div>
);

// Wie oft sich die Regel in Partien gleich starker Bots auszahlt
export function Beleg({ beleg }: { beleg: NonNullable<Strategie['beleg']> }) {
  const notiz = beleg.notiz ?? {
    de: 'Partien gleich starker Bots auf 5 × 5. Bei 50 % macht es keinen Unterschied.',
    en: 'Games between equally strong bots on 5 × 5. 50 % means it makes no difference.',
  };
  return (
    <div id="stbeleg">
      <b className={beleg.schlecht ? 'schlecht' : undefined}>{`${beleg.zahl} %`}</b>
      <span>{L(beleg.de, beleg.en)}</span>
      <small>{L(notiz.de, notiz.en)}</small>
    </div>
  );
}

// Dein Satz und der des Gegners. Auf 5 × 5 hat eine Seite eine Figur mehr.
export const Bilanz = ({ ich, gegner }: { ich: number; gegner: number }) => (
  <div id="stbilanz">
    <Satz
      titel={L(`Du hast ${ich} verloren`, `You have lost ${ich}`)}
      satz={[4, 3, 2, 1, 1]}
      p={0}
      weg={ich}
    />
    <Satz
      titel={L(`Der Gegner hat ${gegner} verloren`, `Your opponent has lost ${gegner}`)}
      satz={[4, 2, 3, 1, 1, 1]}
      p={1}
      weg={gegner}
    />
  </div>
);

const Satz = ({
  titel,
  satz,
  p,
  weg,
}: {
  titel: string;
  satz: readonly number[];
  p: Seite;
  weg: number;
}) => (
  <div>
    <b>{titel}</b>
    <div>
      {satz.map((t, i) => (
        <span key={i} className={i >= satz.length - weg ? 'weg' : undefined}>
          <Figur t={t} p={p} />
        </span>
      ))}
    </div>
  </div>
);
