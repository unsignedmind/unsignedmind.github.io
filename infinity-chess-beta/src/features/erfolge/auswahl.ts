import type { Erfolg } from '../../data/erfolge.js';
import { stufeVon } from '../../stand/erfolge.ts';

export const geschafft = (liste: readonly Erfolg[]): number =>
  liste.filter((e) => stufeVon(e.id)).length;
