import type { Stellung } from './index.js';

export { gabel, raender, uebung, versperrt } from './index.js';
export function trifft(g: Pick<Stellung, 'f' | 'b'>, s: number, z: number): boolean;
export function schlagwege(g: Pick<Stellung, 'f' | 'b'>, s: number, z: number): [number, number][];
