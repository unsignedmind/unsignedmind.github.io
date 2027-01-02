import { createContext, type RefObject } from 'react';

// Steht das Spielfeld schon, oder erscheint es gerade erst?
export const FeldStehtSchon = createContext<RefObject<boolean>>({ current: false });
