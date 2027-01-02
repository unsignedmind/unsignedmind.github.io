// Offene Dialoge. Öffnen und Schließen am <dialog> übernimmt ui/Dialog.tsx.
import { baueLager } from './lager.ts';

export type Dialogname =
  | 'opt'
  | 'frage'
  | 'erfolg'
  | 'neues'
  | 'inst'
  | 'onlineopt'
  | 'passwortneu'
  | 'kontoloeschen';
export interface Frage {
  readonly titel: string;
  readonly text: string;
  readonly ja: string;
  readonly nein?: string | null; // fehlt: „Abbrechen“, null: nur ein Hinweis ohne zweiten Knopf
  readonly danach?: () => void; // läuft nur nach einem Ja
}
interface Dialogstand {
  readonly offen: Readonly<Partial<Record<Dialogname, true>>>;
  readonly frage: Frage | null;
  readonly erfolgId: string | null;
}

export const dialogLager = baueLager<Dialogstand>(() => ({
  offen: {},
  frage: null,
  erfolgId: null,
}));

const danach = new Map<Dialogname, Set<() => void>>();

// Ruft f auf jedem Weg auf, auf dem der Dialog zugeht
export function beimSchliessen(name: Dialogname, f: () => void): () => void {
  const liste = danach.get(name) ?? new Set();
  danach.set(name, liste.add(f));
  return () => {
    liste.delete(f);
  };
}

export const istOffen = (name: Dialogname): boolean => !!dialogLager.lies().offen[name];

export const oeffne = (name: Dialogname): void =>
  dialogLager.setze(({ offen }) => ({ offen: { ...offen, [name]: true } }));

export function schliesse(name: Dialogname): void {
  if (!istOffen(name)) return;
  dialogLager.setze(({ offen: { [name]: _zu, ...offen } }) => ({ offen }));
  for (const f of [...(danach.get(name) ?? [])]) f();
}

// Öffnet die Rückfrage. Der Inhalt bleibt nach dem Schließen stehen, damit er dabei nicht springt.
export function frage(f: Frage): void {
  dialogLager.setze({ frage: f });
  oeffne('frage');
}

// Ja: erst schließen, dann handeln. Öffnet das eine Folgefrage, wechselt nur der Inhalt.
export function bejahe(): void {
  const f = dialogLager.lies().frage;
  schliesse('frage');
  f?.danach?.();
}
