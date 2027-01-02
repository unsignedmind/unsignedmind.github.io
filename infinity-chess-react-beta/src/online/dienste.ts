// Lädt die Dienste aus firebase/ beim ersten Aufruf. Was sie können, steht in vertrag.ts.
import { Onlinefehler } from './fehler.ts';
import { istOnlineVerfuegbar } from './konfig.ts';
import type { AbgleichDienst, KontoDienst, LobbyDienst, PartieDienst } from './vertrag.ts';

export interface Dienste {
  readonly konto: KontoDienst;
  readonly lobby: LobbyDienst;
  readonly partie: PartieDienst;
  readonly abgleich: AbgleichDienst;
}

const LADEN: { readonly [D in keyof Dienste]: () => Promise<Dienste[D]> } = {
  konto: () => import('./firebase/konto.ts').then((m) => m.kontoDienst),
  lobby: () => import('./firebase/lobby.ts').then((m) => m.lobbyDienst),
  partie: () => import('./firebase/partie.ts').then((m) => m.partieDienst),
  abgleich: () => import('./firebase/abgleich.ts').then((m) => m.abgleichDienst),
};

let ersatz: Partial<Dienste> = {};
// Für Tests ohne Firebase
export const setzeDienste = (d: Partial<Dienste>): void => void (ersatz = d);

// Scheitert das Laden, versucht es der nächste Aufruf neu
export async function dienst<D extends keyof Dienste>(name: D): Promise<Dienste[D]> {
  const attrappe = ersatz[name];
  if (attrappe) return attrappe;
  if (!istOnlineVerfuegbar()) throw new Onlinefehler('nicht-verfuegbar');
  try {
    return await LADEN[name]();
  } catch (e) {
    throw new Onlinefehler('nicht-verfuegbar', e);
  }
}
