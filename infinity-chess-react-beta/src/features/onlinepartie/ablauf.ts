// Spielablauf der Online-Partien. Platzhalter, siehe ONLINE.md.
import { geheZu } from '../../router.ts';
import type { Archivpartie } from '../../stand/archiv.ts';
import { onlineLager, type FertigeOnlinepartie } from '../../state/online.ts';

// Einmal beim Start. Folgt danach anmeldungLager von selbst.
export function starteOnlinepartien(): void {}

// Öffnet eine Partie dort, wo sie steht: Einladung, Einkauf, Spielfeld oder Ergebnis
export function oeffneOnlinepartie(pid: string): void {
  onlineLager.setze({ offen: pid });
  const p = onlineLager.lies().laufend[pid];
  geheZu(p?.phase === 'wartet' ? 'einladung' : 'onlinepartie');
}

// Für Liste, Elo-Kurve und Bilanz, neueste zuerst
export type Vergangene = FertigeOnlinepartie & {
  readonly pid: string;
  readonly gegnerName: string | null;
};
export const ladeVergangene = async (_: {
  vor?: number;
  gegner?: string;
  hoechstens: number;
}): Promise<readonly Vergangene[]> => [];

// Für den Rückblick, schon gespiegelt. Die Kennung ist der Zeitpunkt des Endes.
export const ladeArchivpartie = async (_pid: string): Promise<Archivpartie | null> => null;
