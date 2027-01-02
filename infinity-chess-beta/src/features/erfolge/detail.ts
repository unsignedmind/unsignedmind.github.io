import { dialogLager, oeffne } from '../../state/dialog.ts';

export function oeffneErfolg(id: string): void {
  dialogLager.setze({ erfolgId: id });
  oeffne('erfolg');
}
