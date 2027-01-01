// Bewertung der Engine als Gewinnchance von 0 bis 1
export const chance = (w: number): number =>
  1 / (1 + Math.exp(-Math.max(-4000, Math.min(4000, w)) / 220));
