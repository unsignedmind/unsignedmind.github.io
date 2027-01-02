import type { ReactNode } from 'react';
import { L } from '../../i18n/sprache.ts';

export const Kachel = ({
  bild,
  titel,
  unterzeile,
  fertig = false,
  aufTipp,
  ...daten
}: {
  bild: ReactNode;
  titel: string;
  unterzeile: string;
  fertig?: boolean;
  aufTipp(): void;
  'data-lektion'?: string;
  'data-art'?: number;
}) => (
  <button type="button" className={'kachel' + (fertig ? ' ok' : '')} {...daten} onClick={aufTipp}>
    {bild}
    <b>{titel}</b>
    <small>{unterzeile}</small>
    {fertig && <em>{L('geschafft', 'done')}</em>}
  </button>
);
