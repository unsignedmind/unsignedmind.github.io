// Platzhalter, füllt das Paket, dem dieser Ordner gehört
// Beim Entwickeln würde der Zwischenspeicher jede Änderung verdecken. Mit ?sw läuft er auch lokal.
const lokal = () =>
  import.meta.env?.DEV || // in den Tests gibt es env nicht
  (['localhost', '127.0.0.1'].includes(location.hostname) &&
    !new URLSearchParams(location.search).has('sw'));

export function starteUpdate(): void {
  if (!('serviceWorker' in navigator) || lokal()) return;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}
