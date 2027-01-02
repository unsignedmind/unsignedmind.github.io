export const warte = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

// Heutiger Tag am Ort des Spielers als Zahl der Tage seit 1970
export const heute = (): number => {
  const d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
};

// Ruft f auf, sobald ein neuer Tag da ist, und liefert, wie man das beendet. Die App bleibt oft über Nacht offen, das
// iPhone weckt sie dann nur auf.
export function beiNeuemTag(f: () => void): () => void {
  let tag = heute();
  const pruefe = () => {
    if (document.hidden || tag === heute()) return;
    tag = heute();
    f();
  };
  document.addEventListener('visibilitychange', pruefe);
  addEventListener('pageshow', pruefe);
  const takt = setInterval(pruefe, 30000);
  return () => {
    document.removeEventListener('visibilitychange', pruefe);
    removeEventListener('pageshow', pruefe);
    clearInterval(takt);
  };
}
