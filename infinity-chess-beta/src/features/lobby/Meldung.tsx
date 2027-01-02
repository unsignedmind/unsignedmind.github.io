import type { Fehlerart } from '../../online/fehler.ts';
import { fehlerText } from './texte.ts';

// Bleibt eingehängt, damit Screenreader den Fehler melden
export const Meldung = ({ fehler }: { fehler: Fehlerart | null }) => (
  <p className="lobbyfehler" role="alert">
    {fehler && fehlerText(fehler)}
  </p>
);
