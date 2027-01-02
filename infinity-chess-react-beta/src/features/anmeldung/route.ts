import type { Routenhaken } from '../../router.ts';
import { istOnlineVerfuegbar } from '../../online/konfig.ts';

// Ohne Firebase-Projekt gibt es nichts anzumelden
const nurOnline: Routenhaken = { pruefe: () => (istOnlineVerfuegbar() ? null : 'profil') };

export const anmeldenHaken: Routenhaken = nurOnline;
export const registrierenHaken: Routenhaken = nurOnline;
export const passwortHaken: Routenhaken = nurOnline;
export const benutzernameHaken: Routenhaken = nurOnline;
export const kontoHaken: Routenhaken = nurOnline;
