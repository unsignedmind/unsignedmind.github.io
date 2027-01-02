// Prüft, ob Gespeichertes die erwartete Form hat. Ein kaputter Eintrag darf die App nicht am Starten hindern.
import { istObjekt, istZahl } from '../state/speicher.ts';
import type { Einstellung, LetzterZug, Stellung, Verlaufseintrag, Weg } from '../state/typen.ts';

const MODI = ['klassisch', 'zufall', 'armee', 'blind', 'sonder'];

const istListe = (x: unknown, istEintrag: (y: unknown) => boolean): x is unknown[] =>
  Array.isArray(x) && x.every(istEintrag);
const istGanz = (x: unknown) => Number.isInteger(x);
const istSeite = (x: unknown) => x === 0 || x === 1;

const istOnlineangabe = (x: unknown) =>
  istObjekt(x) && typeof x.pid === 'string' && typeof x.gegner === 'string';

export const istEinstellung = (x: unknown): x is Einstellung =>
  istObjekt(x) &&
  (x.sp === 1 || x.sp === 2 || (x.sp === 3 && istOnlineangabe(x.online))) &&
  MODI.includes(x.art as string) &&
  [5, 6, 7].includes(x.n as number);

export function istGrundstellung(
  x: unknown,
): x is Pick<Stellung, 'f' | 'b' | 'turn' | 'start' | 'max'> {
  if (!istObjekt(x) || !istObjekt(x.f)) return false;
  const { n, l, p } = x.f;
  return (
    [5, 6, 7].includes(n as number) &&
    istListe(l, istGanz) &&
    istListe(p, istGanz) &&
    istListe(x.b, (y) => istGanz(y) && Math.abs(y as number) <= 5) &&
    x.b.length === (n as number) ** 2 &&
    istSeite(x.turn) &&
    istSeite(x.start) &&
    istListe(x.max, istZahl) &&
    x.max.length === 2
  );
}

export const istStellung = (x: unknown): x is Stellung =>
  istGrundstellung(x) &&
  'hand' in x &&
  istListe(x.hand, (h) => istListe(h, istZahl)) &&
  x.hand.length === 2 &&
  'quiet' in x &&
  istZahl(x.quiet);

export const istLetzterZug = (x: unknown): x is LetzterZug =>
  istObjekt(x) && istGanz(x.from) && istGanz(x.to) && istGanz(x.t);

export const istWeg = (x: unknown): x is Weg =>
  istListe(x, (l) => istListe(l, istZahl)) && x.length === 2;

export const istVerlauf = (x: unknown): x is Verlaufseintrag[] =>
  istListe(
    x,
    (h) =>
      istObjekt(h) &&
      istStellung(h.g) &&
      (h.letzt === null || istLetzterZug(h.letzt)) &&
      istWeg(h.weg),
  );
