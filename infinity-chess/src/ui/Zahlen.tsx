import type { ReactNode } from 'react';

// Kacheln für eine <dl class="zahlen">
export const Zahlen = ({ werte }: { werte: readonly (readonly [string, ReactNode])[] }) =>
  werte.map(([bezeichnung, wert]) => (
    <div key={bezeichnung}>
      <dt>{bezeichnung}</dt>
      <dd>{wert}</dd>
    </div>
  ));
