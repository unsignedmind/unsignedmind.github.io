// Erfolge, gelöste Rätsel und Lernen mehrerer Geräte zusammenführen. Jeder Eintrag wächst nur, deshalb sind Reihenfolge und
// Wiederholung egal.
import { dauerStufe, erfolg } from '../data/erfolge.js';
import { istObjekt, istZahl, type Raum } from '../state/speicher.ts';
import { erfolgsstand, type Erfolgsstand } from './erfolge.ts';
import { alsObjekt, type Fortschritt, type Loesungsstand, type Verdienst } from './kontostand.ts';
import { lernstand, type Lernstand } from './lernen.ts';
import { besteSerie, loesungen, type Loesungen } from './raetsel.ts';

type Eintraege<T> = Readonly<Record<string, T>>;

// Unter 0, wenn a vor b kommt. Gleichstand gibt es nur bei gleichem Inhalt, sonst einigten sich zwei Geräte nie.
const vergleiche = (a: readonly number[], b: readonly number[]): number =>
  a.map((x, i) => x - b[i]).find((d) => d) ?? 0;

const rang = ({ stufe, am, elo = 0, n = 0 }: Verdienst) => [-stufe, am, elo, n];
const bessererVerdienst = (a: Verdienst, b: Verdienst): Verdienst =>
  vergleiche(rang(b), rang(a)) < 0 ? b : a;

const reihe = ({ am, hilfe, versuch }: Loesungsstand) => [am, hilfe, versuch];
const bessereLoesung = (a: Loesungsstand, b: Loesungsstand): Loesungsstand =>
  vergleiche(reihe(b), reihe(a)) < 0 ? b : a;

// Liefert a selbst, wenn b nichts Neues bringt
function vereine<T>(a: Eintraege<T>, b: Eintraege<T>, besser: (x: T, y: T) => T): Eintraege<T> {
  const neu = Object.entries(b).flatMap(([k, y]): [string, T][] => {
    if (!Object.hasOwn(a, k)) return [[k, y]];
    const x = besser(a[k], y);
    return x === a[k] ? [] : [[k, x]];
  });
  return neu.length ? { ...a, ...Object.fromEntries(neu) } : a;
}

const wahr = (): true => true;
const hoechster = (x: number, y: number) => Math.max(x, y);
type Voll = Required<Fortschritt>;
const voll = (x: Fortschritt): Voll => ({
  erfolge: x.erfolge ?? {},
  reise: x.reise ?? {},
  raetsel: x.raetsel ?? {},
  lektionen: x.lektionen ?? {},
  best: x.best ?? {},
});

export function vereinige(a: Fortschritt, b: Fortschritt): Voll {
  const [x, y] = [voll(a), voll(b)];
  return {
    erfolge: vereine(x.erfolge, y.erfolge, bessererVerdienst),
    reise: vereine(x.reise, y.reise, wahr),
    raetsel: vereine(x.raetsel, y.raetsel, bessereLoesung),
    lektionen: vereine(x.lektionen, y.lektionen, wahr),
    best: vereine(x.best, y.best, hoechster),
  };
}

// Was x über den Stand auf dem Server hinaus hat, null wenn nichts
export function fehlendes(server: Fortschritt, x: Fortschritt): Fortschritt | null {
  const alt = voll(server);
  const neu = vereinige(alt, x);
  const teile = (Object.keys(alt) as (keyof Fortschritt)[]).flatMap((teil) => {
    const vorher = alt[teil] as Eintraege<unknown>;
    const felder = Object.entries(neu[teil]).filter(
      ([k, wert]) => !Object.hasOwn(vorher, k) || vorher[k] !== wert,
    );
    return felder.length ? [[teil, Object.fromEntries(felder)]] : [];
  });
  return teile.length ? (Object.fromEntries(teile) as Fortschritt) : null;
}

// Aus der Datenbank, Unbrauchbares fällt weg
export function liesFortschritt(x: unknown): Fortschritt {
  const o = alsObjekt(x);
  const nur = (teil: string, f: (y: unknown) => boolean) =>
    Object.fromEntries(Object.entries(alsObjekt(o[teil])).filter(([, y]) => f(y)));
  return {
    erfolge: nur('erfolge', (y) => istObjekt(y) && istZahl(y.stufe) && istZahl(y.am)),
    reise: nur('reise', (y) => y === true),
    raetsel: nur(
      'raetsel',
      (y) => istObjekt(y) && istZahl(y.am) && istZahl(y.hilfe) && istZahl(y.versuch),
    ),
    lektionen: nur('lektionen', (y) => y === true),
    best: nur('best', istZahl),
  } as Fortschritt;
}

// ---- Zwischen dieser Form und den Ständen auf dem Gerät
interface Staende {
  readonly erfolge: Erfolgsstand;
  readonly loesungen: Loesungen;
  readonly lernen: Lernstand;
}

const gesetzt = (ids: readonly string[]) =>
  Object.fromEntries(ids.map((id) => [id, true as const]));
const zahl = (x: unknown) => (istZahl(x) ? x : 0);

const ausStaenden = ({ erfolge, loesungen, lernen }: Staende): Voll => ({
  erfolge: Object.fromEntries(
    Object.entries(erfolge.hat).map(([id, { stufe, am, art, n, elo, online }]) => [
      id,
      {
        stufe,
        am,
        ...(art && { art }),
        ...(istZahl(n) && { n }),
        ...(istZahl(elo) && { elo }),
        ...(online && { online }),
      },
    ]),
  ),
  reise: gesetzt(erfolge.reise),
  raetsel: Object.fromEntries(
    Object.entries(loesungen).map(([k, l]) => [
      k,
      { am: l.am, hilfe: zahl(l.hilfe), versuch: zahl(l.versuch) },
    ]),
  ),
  lektionen: gesetzt(lernen.fertig),
  best: lernen.best,
});

const staendeIn = (r: Raum): Staende => ({
  erfolge: erfolgsstand.liesIn(r),
  loesungen: loesungen.liesIn(r),
  lernen: lernstand.liesIn(r),
});
export const fortschrittIn = (r: Raum): Voll => ausStaenden(staendeIn(r));

// Was erst mehrere Geräte zusammen ergeben: die Weltreise und die Serie an Tagesrätseln
function mitFolgen(x: Voll, am: number): Voll {
  const werte = { weltreise: Object.keys(x.reise).length, dranbleiber: besteSerie(x.raetsel) };
  const neu = Object.entries(werte).flatMap(([id, wert]): [string, Verdienst][] => {
    const stufe = dauerStufe(erfolg(id), wert);
    return stufe > (x.erfolge[id]?.stufe ?? 0) ? [[id, { stufe, am }]] : [];
  });
  return neu.length ? { ...x, erfolge: { ...x.erfolge, ...Object.fromEntries(neu) } } : x;
}

// Nimmt fremden Fortschritt in den Raum auf. Ohne Neues wird nicht geschrieben, sonst weckten sich zwei Tabs ohne Ende.
// false: Er ließ sich nicht dauerhaft speichern.
export function nimmAuf(r: Raum, fremd: Fortschritt, am = Date.now()): boolean {
  const alt = staendeIn(r);
  const vorher = ausStaenden(alt);
  const neu = mitFolgen(vereinige(vorher, fremd), am);
  const geaendert = (...teile: (keyof Voll)[]) => teile.some((t) => neu[t] !== vorher[t]);
  let ok = true;
  if (geaendert('erfolge', 'reise'))
    ok = erfolgsstand.schreibeIn(r, {
      ...alt.erfolge,
      hat: neu.erfolge,
      reise: Object.keys(neu.reise),
    });
  if (geaendert('raetsel')) ok = loesungen.schreibeIn(r, neu.raetsel) && ok;
  if (geaendert('lektionen', 'best'))
    ok =
      lernstand.schreibeIn(r, {
        ...alt.lernen,
        fertig: Object.keys(neu.lektionen),
        best: neu.best,
      }) && ok;
  return ok;
}
