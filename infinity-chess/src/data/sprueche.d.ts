export type Ereignis =
  'beginn' | 'ruhig' | 'schlaegt' | 'verlust' | 'rand' | 'dame' | 'sieg' | 'niederlage' | 'remis';
export const SPRUECHE: Readonly<
  Record<string, Readonly<Record<Ereignis, readonly (readonly [de: string, en: string])[]>>>
>;
