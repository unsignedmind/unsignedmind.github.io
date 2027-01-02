// Als ref an das Element, das beim Öffnen eines Dialogs den Fokus bekommen soll. React fokussiert bei autoFocus nur selbst
// und setzt das Attribut nicht, auf das showModal achtet.
export const mitAutofokus = (el: HTMLElement | null): void => el?.setAttribute('autofocus', '');
