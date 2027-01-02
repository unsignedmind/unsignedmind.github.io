import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { dialogLager, schliesse, type Dialogname } from '../state/dialog.ts';
import { useLager } from '../state/hooks.ts';

// Ein <dialog>, den oeffne(name) und schliesse(name) aus state/dialog.ts steuern. Escape und ein Tipp daneben schließen ihn.
// useLayoutEffect, damit er zu ist, bevor die Überschrift der nächsten Seite den Fokus bekommt.
export function Dialog({
  name,
  titelId,
  klasse,
  children,
}: {
  name: Dialogname;
  titelId: string;
  klasse?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const offen = useLager(dialogLager, (z) => !!z.offen[name]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || el.open === offen) return;
    if (offen) el.showModal();
    else el.close();
  }, [offen]);
  return (
    <dialog
      ref={ref}
      id={name}
      aria-labelledby={titelId}
      className={klasse}
      onClick={(e) => {
        if (e.target === e.currentTarget) schliesse(name);
      }}
      // Kommt verspätet: Inzwischen kann er schon wieder offen sein
      onClose={(e) => {
        if (e.target === e.currentTarget && !e.currentTarget.open) schliesse(name);
      }}
    >
      {children}
    </dialog>
  );
}
