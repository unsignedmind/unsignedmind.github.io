export const warte = (ms) => new Promise((r) => setTimeout(r, ms));

// Heutiger Tag am Ort des Spielers als Zahl der Tage seit 1970
export const heute = () => {
  const d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
};

// Ruft f auf, sobald ein neuer Tag da ist. Die App bleibt oft über Nacht offen, das iPhone weckt sie dann nur auf.
export function beiNeuemTag(f) {
  let tag = heute();
  const pruefe = () => {
    if (document.hidden || tag === heute()) return;
    tag = heute();
    f();
  };
  document.addEventListener('visibilitychange', pruefe);
  addEventListener('pageshow', pruefe);
  setInterval(pruefe, 30000);
}
