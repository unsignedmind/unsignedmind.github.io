import { Balken } from '../../ui/Abzeichen.tsx';
import { vonText } from '../../stand/erfolgtext.ts';

// Balken und Zahl dahinter, in der Liste ein span, im Fenster ein div
export const Fortschritt = ({
  f: [ist, ziel],
  als: Huelle,
  zahl: Zahl,
}: {
  f: readonly [ist: number, ziel: number];
  als: 'span' | 'div';
  zahl: 'strong' | 'b';
}) => (
  <Huelle className="fortschritt">
    <Balken ist={ist} ziel={ziel} />
    <Zahl>{vonText([ist, ziel])}</Zahl>
  </Huelle>
);
