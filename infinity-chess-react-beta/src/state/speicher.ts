// Einziger Zugang zum localStorage. Die Schlüssel stehen in den Browsern der Spieler und dürfen sich nicht ändern.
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
export function liesText(schluessel: Schluessel): string | null {
  try {
    return localStorage.getItem(FASSUNG.speicher + schluessel);
  } catch {
    return null;
  }
}

// Liefert, ob es geklappt hat
export function schreibeText(schluessel: Schluessel, text: string): boolean {
  try {
    localStorage.setItem(FASSUNG.speicher + schluessel, text);
    return true;
  } catch {
    return false; // Speicher voll oder gesperrt
  }
}

// null, wenn nichts da oder es unlesbar ist. Was es ist, muss der Aufrufer prüfen.
export function lies(schluessel: Schluessel): unknown {
  try {
    return JSON.parse(liesText(schluessel) ?? 'null') || null;
  } catch {
    return null;
  }
}

export const schreibe = (schluessel: Schluessel, wert: unknown): boolean =>
  schreibeText(schluessel, JSON.stringify(wert));

export const istObjekt = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
export const istZahl = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

// Ein gespeicherter Wert samt Abbild im Arbeitsspeicher
export interface Speicherstand<T> extends Pick<Lager<{ wert: T }>, 'abonniere'> {
  lies(): T;
  aendere(f: (alt: T) => T): T; // f bekommt den frischen Stand und liefert einen neuen, denselben für „nichts geändert“
  lade(): void;
  warDa(): boolean; // stand beim letzten Laden etwas Brauchbares im Speicher?
}

// Was ein anderer Tab geschrieben hat, je Schlüssel übernehmen
const alle = new Map<string, () => void>();

// pruefe liefert null, wenn sich mit dem Gespeicherten nichts anfangen lässt. Überschrieben wird es erst bei der nächsten
// Änderung.
export function baueSpeicherstand<T>({
  schluessel,
  ersatz,
  pruefe,
}: {
  schluessel: Schluessel;
  ersatz: () => T;
  pruefe: (x: unknown) => T | null;
}): Speicherstand<T> {
  let lager: Lager<{ wert: T }> | null = null; // erst bei Bedarf: ersatz darf selbst im Speicher nachsehen
  const mein = () => (lager ??= baueLager(() => ({ wert: ersatz() })));
  let da = false;
  let schreibtNicht = false; // dann ist der Speicher veraltet und der Arbeitsspeicher gilt

  const hole = (): T | null => {
    const x = lies(schluessel);
    return x === null ? null : pruefe(x);
  };
  const lade = () => {
    const wert = hole();
    da = wert !== null;
    schreibtNicht = false;
    mein().setze({ wert: wert ?? ersatz() });
  };
  alle.set(schluessel, () => {
    if (!schreibtNicht) lade();
  });

  return {
    lies: () => mein().lies().wert,
    lade,
    warDa: () => da,
    abonniere: (f) => mein().abonniere(f),
    aendere(f) {
      // Frisch lesen, ein anderer Tab kann inzwischen geschrieben haben
      const frisch = schreibtNicht ? null : hole();
      const alt = frisch ?? mein().lies().wert;
      const neu = f(alt);
      if (neu !== alt) schreibtNicht = !schreibe(schluessel, neu);
      mein().setze({ wert: neu });
      return neu;
    },
  };
}

// Änderungen aus anderen Tabs übernehmen. Die laufende Partie gehört nicht dazu, dort gilt der letzte Schreiber.
export function hoereAufAndereTabs(): () => void {
  const beiAenderung = (e: StorageEvent) => {
    if (e.key === null) for (const uebernimm of alle.values()) uebernimm();
    else if (e.key.startsWith(FASSUNG.speicher)) alle.get(e.key.slice(FASSUNG.speicher.length))?.();
  };
  addEventListener('storage', beiAenderung);
  return () => removeEventListener('storage', beiAenderung);
}
