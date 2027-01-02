// Attrappen für die Teile des Browsers, die state/ und stand/ brauchen. Vor deren Import aufrufen.
export interface Browser {
  speicher: Map<string, string>;
  gesperrt: boolean; // Schreiben schlägt fehl
  melde(schluessel: string | null): void; // ein anderer Tab hat geschrieben
}

export function baueBrowser(inhalt: Record<string, unknown> = {}): Browser {
  const hoerer = new EventTarget();
  const browser: Browser = {
    speicher: new Map(Object.entries(inhalt).map(([k, x]) => [k, JSON.stringify(x)])),
    gesperrt: false,
    melde: (key) => void hoerer.dispatchEvent(Object.assign(new Event('storage'), { key })),
  };
  const localStorage = {
    getItem: (k: string) => browser.speicher.get(k) ?? null,
    setItem(k: string, x: string) {
      if (browser.gesperrt) throw new Error('voll');
      browser.speicher.set(k, x);
    },
    removeItem: (k: string) => void browser.speicher.delete(k),
  };
  Object.assign(globalThis, {
    localStorage,
    addEventListener: hoerer.addEventListener.bind(hoerer),
    removeEventListener: hoerer.removeEventListener.bind(hoerer),
  });
  return browser;
}
