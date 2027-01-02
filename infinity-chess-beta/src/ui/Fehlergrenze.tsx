import { Component, type ReactNode } from 'react';
import { L } from '../i18n/sprache.ts';

// Statt einer leeren Seite, wenn beim Zeichnen etwas schiefgeht
export class Fehlergrenze extends Component<{ children: ReactNode }, { fehler: boolean }> {
  override state = { fehler: false };

  static getDerivedStateFromError() {
    return { fehler: true };
  }

  override render() {
    if (!this.state.fehler) return this.props.children;
    return (
      <section className="bild" role="alert">
        <h1>{L('Da ist etwas schiefgegangen', 'Something went wrong')}</h1>
        <p>{L('Deine Partien und Kronen sind gespeichert.', 'Your games and crowns are saved.')}</p>
        <button
          type="button"
          className="knopf haupt gross"
          onClick={() => {
            location.hash = ''; // nicht auf demselben Bildschirm landen
            location.reload();
          }}
        >
          {L('Neu laden', 'Reload')}
        </button>
      </section>
    );
  }
}
