// Das Web-App-Manifest einer Fassung, für das Release und den Entwicklungsserver
import { fassungVon } from '../fassung.config.js';

export const baueManifest = (ordner) => {
  const { name } = fassungVon(ordner);
  const bild = (px, mehr) => ({
    src: `app/icon-${px}.png`,
    sizes: `${px}x${px}`,
    type: 'image/png',
    ...mehr,
  });
  return (
    JSON.stringify(
      {
        name,
        short_name: name,
        description: 'Schach auf einem Brett ohne Rand',
        lang: 'de',
        id: `/${ordner}/`,
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#4a0d2e',
        theme_color: '#4a0d2e',
        icons: [bild(192), bild(512), bild(512, { purpose: 'maskable' })],
        // Der Verweis auf sich selbst: Nur damit verrät Android der Seite, ob die App installiert ist
        related_applications: [
          {
            platform: 'webapp',
            url: `https://unsignedmind.github.io/${ordner}/manifest.webmanifest`,
          },
        ],
      },
      null,
      2,
    ) + '\n'
  );
};
