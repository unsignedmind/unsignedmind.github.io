// Platzhalter, füllt das Paket, dem dieser Ordner gehört
// Führt fn aus, fragt aber vorher nach, wenn dadurch eine laufende Partie verloren geht
export function nachRueckfrage(fn: () => void): void {
  fn();
}
