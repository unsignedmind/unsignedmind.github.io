// Abbruch verspäteter Antworten. Wer auf etwas wartet, holt sich vorher ein Gilt und fragt es nach jedem await. Danach den
// Zustand neu aus dem Lager lesen, nie die Referenz von vorher weiterschreiben.
export type Gilt = () => boolean;

export interface Lauf {
  beginne(): Gilt; // macht alle früheren ungültig
  merke(): Gilt; // gilt, bis der nächste Lauf beginnt oder abgebrochen wird
  brichAb(): void;
}

export function baueLauf(): Lauf {
  let nr = 0;
  const merke = (): Gilt => {
    const meine = nr;
    return () => meine === nr;
  };
  return {
    beginne() {
      nr++;
      return merke();
    },
    merke,
    brichAb() {
      nr++;
    },
  };
}
