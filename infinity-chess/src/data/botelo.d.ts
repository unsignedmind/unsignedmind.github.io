export const BOT_ELO: Readonly<Record<string, Readonly<Record<number, readonly number[]>>>>;
export const BOT_MIN: number;
export const BOT_SCHRITT: number;
export function botMax(art: string, n: number): number;
export function naechsterBot(art: string, n: number, elo: number): number;
export function botStaerke(o: { art: string; n: number; elo?: number; level?: number }): number;
