// Einziger Zugang zum localStorage. Die Schlüssel stehen in den Browsern der Spieler und dürfen sich nicht ändern.
// Angemeldet gelten für Kronen, Partien und Fortschritt eigene Schlüssel mit @uid am Ende, der Raum des Kontos.
// Der Vorsatz trennt die Apps derselben Domain, siehe fassung.config.js.
import { FASSUNG } from '../lib/fassung.ts';
import { baueLager, type Lager } from './lager.ts';

export const SCHLUESSEL = {
  partie: 'infinity-schach-2',
  partien: 'infinity-partien',
  raetsel: 'infinity-raetsel',
  statistik: 'infinity-statistik',
  elo: 'infinity-elo',
  kronen: 'infinity-kronen',
  lernen: 'infinity-lernen',
  erfolge: 'infinity-erfolge',
  sprache: 'infinity-sprache',
  ton: 'infinity-ton',
  neuigkeiten: 'infinity-neuigkeiten',
  online: 'infinity-online', // Gerät und Anmeldung, siehe stand/geraet.ts
  buchungen: 'infinity-buchungen', // was noch ins Online-Konto muss
  ersteFassung: 'rundum-schach-1',
} as const;
type Schluessel = (typeof SCHLUESSEL)[keyof typeof SCHLUESSEL];

// Ohne Zugriff, etwa im privaten Modus, spielt sich alles normal, es bleibt nur nichts gespeichert
function holeText(name: string): string | null {
  try {
    return localStorage.getItem(FASSUNG.speicher + name);
  } catch {
    return null;
  }
}

function legeText(name: string, text: string): boolean {
  try {
    localStorage.setItem(FASSUNG.speicher + name, text);
    return true;
  } catch {
    return false; // Speicher voll oder gesperrt
  }
}

function entferne(name: string): void {
  try {
    localStorage.removeItem(FASSUNG.speicher + name);
  } catch {
    // ohne Zugriff liegt auch nichts da
  }
}

function deute(text: string | null): unknown {
  try {
    return JSON.parse(text ?? 'null') || null;
  } catch {
    return null;
  }
}

export const liesText = (schluessel: Schluessel): string | null => holeText(schluessel);

// Liefert, ob es geklappt hat
export const schreibeText = (schluessel: Schluessel, text: string): boolean =>
  legeText(schluessel, text);

// null, wenn nichts da oder es unlesbar ist. Was es ist, muss der Aufrufer prüfen.
export const lies = (schluessel: Schluessel): unknown => deute(holeText(schluessel));

export const schreibe = (schluessel: Schluessel, wert: unknown): boolean =>
  legeText(schluessel, JSON.stringify(wert));

export const istObjekt = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
export const istZahl = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

// ---- Räume: null für Gäste, sonst die uid des Kontos. Bestimmt wird er in stand/raum.ts.
export type Raum = string | null;
let raum: Raum = null;
let pruefeRaum: () => void = () => {};
const beimWechsel = new Set<() => void>();

// Fragt vorher nach, ob sich in einem anderen Tab jemand an- oder abgemeldet hat. Die Meldung des Browsers darüber kann
// noch unterwegs sein, und dann käme ein längst übernommener Gast-Stand ein zweites Mal in den Speicher.
export function raumJetzt(): Raum {
  pruefeRaum();
  return raum;
}
export const setzeRaumpruefung = (f: () => void): void => void (pruefeRaum = f);

export function setzeRaum(neu: Raum): void {
  if (neu === raum) return;
  raum = neu;
  for (const uebernimm of beimWechsel) uebernimm();
}

// Ein gespeicherter Wert samt Abbild im Arbeitsspeicher
export interface Speicherstand<T> extends Pick<Lager<{ wert: T }>, 'abonniere'> {
  lies(): T;
  aendere(f: (alt: T) => T): T; // f bekommt den frischen Stand und liefert einen neuen, denselben für „nichts geändert“
  lade(): void;
  warDa(): boolean; // stand beim letzten Laden etwas Brauchbares im Speicher?
  aktualisiere(): void; // übernimmt, was ein anderer Tab geschrieben hat, ohne auf die Meldung zu warten
  // Für Umzug und Aufräumen, unabhängig vom Raum, der gerade gilt
  liesIn(r: Raum): T;
  schreibeIn(r: Raum, wert: T): boolean; // false: nicht gespeichert, gilt nur bis zum Neuladen
  leere(r: Raum): void;
  liegtIn(r: Raum): 'dauerhaft' | 'fluechtig' | null; // fluechtig: ließ sich nicht schreiben, gilt bis zum Neuladen
}

// Was ein anderer Tab geschrieben hat, je Schlüssel übernehmen. Ohne Raum gilt es für jeden.
const alle = new Map<string, (r?: Raum) => void>();

// pruefe liefert null, wenn sich mit dem Gespeicherten nichts anfangen lässt. Überschrieben wird es erst bei der nächsten
// Änderung.
// jeKonto: Gäste und jedes Konto haben ihren eigenen Wert.
// imKonto: Im Raum eines Kontos wird der Wert nicht gespeichert, sondern aus quelle errechnet, und aendere tut nichts.
export function baueSpeicherstand<T>({
  schluessel,
  ersatz,
  pruefe,
  jeKonto = false,
  imKonto,
}: {
  schluessel: Schluessel;
  ersatz: () => T;
  pruefe: (x: unknown) => T | null;
  jeKonto?: boolean;
  imKonto?: { readonly quelle: Pick<Lager<never>, 'abonniere'>; readonly rechne: () => T };
}): Speicherstand<T> {
  let lager: Lager<{ wert: T }> | null = null; // erst bei Bedarf: ersatz darf selbst im Speicher nachsehen
  const mein = () => (lager ??= baueLager(() => ({ wert: ersatz() })));
  let da = false;
  let bekannt: string | null = null; // zuletzt gelesener oder geschriebener Text
  // Was sich nicht schreiben ließ: Dann ist der Speicher veraltet und der Arbeitsspeicher gilt
  const ungespeichert = new Map<Raum, T>();

  const hier = (): Raum => (jeKonto ? raum : null);
  const name = (r: Raum) => schluessel + (r === null ? '' : '@' + r);
  const errechnet = () => (imKonto && raum !== null ? imKonto : null);
  const hole = (r: Raum): T | null => {
    const x = deute(holeText(name(r)));
    return x === null ? null : pruefe(x);
  };
  const lege = (r: Raum, wert: T): boolean => {
    const text = JSON.stringify(wert);
    const ok = legeText(name(r), text);
    if (ok) ungespeichert.delete(r);
    else ungespeichert.set(r, wert);
    if (ok && r === hier()) bekannt = text;
    return ok;
  };
  const uebernimm = () => {
    const r = hier();
    bekannt = holeText(name(r));
    const wert = errechnet()?.rechne() ?? ungespeichert.get(r) ?? hole(r);
    da = wert !== null;
    mein().setze({ wert: wert ?? ersatz() });
  };
  const frisch = (): T => {
    const r = hier();
    const wert = ungespeichert.get(r) ?? hole(r);
    if (wert !== null) return wert;
    // Ein anderer Tab hat den Stand weggeräumt: Was hier noch davon im Arbeitsspeicher liegt, gilt nicht mehr
    if (bekannt !== null && holeText(name(r)) === null) return ersatz();
    return mein().lies().wert;
  };

  alle.set(schluessel, (r) => {
    if ((r === undefined || r === hier()) && !ungespeichert.has(hier())) uebernimm();
  });
  if (jeKonto) beimWechsel.add(uebernimm);
  imKonto?.quelle.abonniere(() => {
    if (errechnet()) uebernimm();
  });

  return {
    lies: () => mein().lies().wert,
    lade() {
      ungespeichert.clear();
      uebernimm();
    },
    warDa: () => da,
    abonniere: (f) => mein().abonniere(f),
    aktualisiere() {
      const r = hier();
      if (!ungespeichert.has(r) && holeText(name(r)) !== bekannt) uebernimm();
    },
    aendere(f) {
      if (jeKonto) pruefeRaum();
      if (errechnet()) return mein().lies().wert;
      // Frisch lesen, ein anderer Tab kann inzwischen geschrieben haben
      const alt = frisch();
      const neu = f(alt);
      if (neu !== alt) lege(hier(), neu);
      mein().setze({ wert: neu });
      return neu;
    },
    liesIn: (r) => ungespeichert.get(r) ?? hole(r) ?? ersatz(),
    schreibeIn(r, wert) {
      const ok = lege(r, wert);
      if (r === hier()) uebernimm();
      return ok;
    },
    leere(r) {
      ungespeichert.delete(r);
      entferne(name(r));
      if (r === hier()) uebernimm();
    },
    liegtIn: (r) =>
      holeText(name(r)) !== null ? 'dauerhaft' : ungespeichert.has(r) ? 'fluechtig' : null,
  };
}

// Änderungen aus anderen Tabs übernehmen. Die laufende Partie gehört nicht dazu, dort gilt der letzte Schreiber.
export function hoereAufAndereTabs(): () => void {
  const beiAenderung = (e: StorageEvent) => {
    if (e.key === null) {
      alle.get(SCHLUESSEL.online)?.(); // zuerst: bestimmt den Raum der anderen
      for (const uebernimm of alle.values()) uebernimm();
    } else if (e.key.startsWith(FASSUNG.speicher)) {
      const [schluessel, uid] = e.key.slice(FASSUNG.speicher.length).split('@');
      alle.get(schluessel)?.(uid ?? null);
    }
  };
  addEventListener('storage', beiAenderung);
  return () => removeEventListener('storage', beiAenderung);
}
