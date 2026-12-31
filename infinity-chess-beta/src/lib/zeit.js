export const warte = (ms) => new Promise((r) => setTimeout(r, ms));

// Heutiger Tag am Ort des Spielers als Zahl der Tage seit 1970
export const heute = () => {
  const d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
};
