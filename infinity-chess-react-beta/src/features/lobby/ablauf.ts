// Einladen und Beitreten. Platzhalter, siehe ONLINE.md.
import { istOnlineVerfuegbar } from '../../online/konfig.ts';
import { liesCode } from '../../online/protokoll.ts';
import { baueLager } from '../../state/lager.ts';

// Bleibt beim Umweg über die Anmeldung stehen
export const beitrittLager = baueLager(() => ({ code: '' }));

// ?einladung=T7K4. Ein Parameter statt des Hashs, denn der trägt die Route.
export function einladungslink(code: string): string {
  const url = new URL(location.href);
  url.hash = '';
  url.search = '';
  url.searchParams.set('einladung', code);
  return url.href;
}

// Beim Start, vor der ersten Route. Nimmt den Code aus der Adresse, damit er nach dem Neuladen nicht wieder auftaucht.
export function uebernimmEinladungslink(): boolean {
  const url = new URL(location.href);
  const text = url.searchParams.get('einladung');
  if (text === null) return false;
  url.searchParams.delete('einladung');
  history.replaceState(null, '', url);
  const code = liesCode(text);
  if (!code || !istOnlineVerfuegbar()) return false;
  beitrittLager.setze({ code });
  return true;
}
