// Verdiente Erfolge auf diesem Gerät
import { naechsterBot } from '../data/botelo.js';
import { auswerten, dauerStufe, erfolg, reiseziel, type Partiebild } from '../data/erfolge.js';
import * as engine from '../engine/index.js';
import { baueSpeicherstand, istObjekt, istZahl, SCHLUESSEL } from '../state/speicher.ts';
import type { Erfolgsbuchung, Modus, Partie, Spielverlauf, Stufe } from '../state/typen.ts';

// am Zeitpunkt, dazu die Partie, in der es gelang
export interface Verdienst {
  readonly stufe: number;
  readonly am: number;
  readonly art?: Modus;
  readonly n?: number;
  readonly elo?: number;
}
export interface Erfolgsstand {
  readonly hat: Readonly<Record<string, Verdienst>>;
  readonly reise: readonly string[]; // gewonnene Bretter wie armee-5
}

export const erfolgsstand = baueSpeicherstand<Erfolgsstand>({
  schluessel: SCHLUESSEL.erfolge,
  ersatz: () => ({ hat: {}, reise: [] }),
  pruefe: (x) =>
    istObjekt(x)
      ? {
          ...x,
          hat: istObjekt(x.hat)
            ? (Object.fromEntries(
                Object.entries(x.hat).filter(
                  ([, v]) => istObjekt(v) && istZahl(v.stufe) && istZahl(v.am),
                ),
              ) as unknown as Erfolgsstand['hat'])
            : {},
          reise: Array.isArray(x.reise) ? x.reise.filter((y) => typeof y === 'string') : [],
        }
      : null,
});

export const verdienst = (id: string, s = erfolgsstand.lies()): Verdienst | undefined => s.hat[id];
export const stufeVon = (id: string, s = erfolgsstand.lies()): number => s.hat[id]?.stufe ?? 0;

// Sammelt Änderungen am Stand, damit am Ende einmal geschrieben wird
function baueBuch(anfang: Erfolgsstand) {
  let stand = anfang;
  return {
    stand: () => stand,
    // Liefert {id, stufe}, wenn das mehr ist als bisher, sonst null
    verleihe(id: string, stufe: number, am: number, partie: Partial<Verdienst> = {}): Stufe | null {
      if (stufe <= stufeVon(id, stand)) return null;
      stand = { ...stand, hat: { ...stand.hat, [id]: { stufe, am, ...partie } } };
      return { id, stufe };
    },
    reise(ziel: string): boolean {
      if (stand.reise.includes(ziel)) return false;
      stand = { ...stand, reise: [...stand.reise, ziel] };
      return true;
    },
  };
}
type Buch = ReturnType<typeof baueBuch>;

// null, wenn die Partie nicht zählt: nur gegen den Bot, ohne Coach und ohne Rückgängig
function beschreibePartie(q: Spielverlauf): Partiebild | null {
  const { o, g, hist, letzt } = q;
  const e = engine.ende(g);
  if (!e || o.sp !== 1 || o.hilfe || q.zurueck || q.variante) return null;
  return {
    ...engine.merkmale([...hist, { g, letzt }]),
    sieg: e.sieger === 0,
    art: o.art,
    n: g.f.n,
    elo: o.elo && naechsterBot(o.art, g.f.n, o.elo),
    gewertet: !!o.gewertet,
    eigene: q.wertung?.vor,
  };
}

function buche(buch: Buch, q: Spielverlauf, am: number): Erfolgsbuchung | null {
  const p = beschreibePartie(q);
  if (!p) return null;
  const { n, elo } = p;
  const art = q.o.art;
  const treffer = auswerten(p);
  const neu = treffer.map(({ id, stufe }) => buch.verleihe(id, stufe, am, { art, n, elo }));
  const ziel = reiseziel(p);
  if (ziel && buch.reise(ziel))
    neu.push(
      buch.verleihe('weltreise', dauerStufe(erfolg('weltreise'), buch.stand().reise.length), am),
    );
  // Die Liste beginnt mit den leichten, gezeigt wird der schwerste
  const schwach = elo
    ? treffer.filter((t) => !t.stufe && !stufeVon(t.id, buch.stand())).at(-1)
    : undefined;
  return {
    neu: neu.filter((x) => x !== null),
    knapp: schwach && elo ? { id: schwach.id, elo, ab: schwach.ab ?? 0 } : null,
  };
}

// Die Partie, sobald sie zu Ende ist. Nach „Rückgängig“ zählt sie nicht noch einmal.
export function pruefePartie(partie: Partie): Partie {
  if (partie.erfolge || !engine.ende(partie.g)) return partie;
  let erfolge: Erfolgsbuchung | null = null;
  erfolgsstand.aendere((alt) => {
    const buch = baueBuch(alt);
    erfolge = buche(buch, partie, Date.now());
    return erfolge ? { ...buch.stand() } : alt;
  });
  return erfolge ? { ...partie, erfolge } : partie;
}

// Serie an Tagesrätseln oder im Blicktraining. Liefert {id, stufe} bei einer neuen Stufe, sonst null.
export function pruefeDauer(id: string, wert: number): Stufe | null {
  let neu: Stufe | null = null;
  erfolgsstand.aendere((alt) => {
    const buch = baueBuch(alt);
    neu = buch.verleihe(id, dauerStufe(erfolg(id), wert), Date.now());
    return buch.stand();
  });
  return neu;
}

// Beim ersten Start mit Erfolgen: früher Geschafftes gutschreiben. partien sind nachgespielt, mit id als Zeitpunkt.
// Gespeichert wird nur, wenn es etwas gab: Ein Vermerk ließe neue Spieler aussehen, als hätten sie früher gespielt.
export function holeNach(
  partien: readonly { id: number; q: Spielverlauf }[],
  serien: Readonly<Record<string, number>>,
): void {
  erfolgsstand.aendere((alt) => {
    const buch = baueBuch(alt);
    for (const { id, q } of partien) buche(buch, q, id);
    for (const [id, wert] of Object.entries(serien))
      buch.verleihe(id, dauerStufe(erfolg(id), wert), Date.now());
    return partien.length ? { ...buch.stand() } : buch.stand();
  });
}
