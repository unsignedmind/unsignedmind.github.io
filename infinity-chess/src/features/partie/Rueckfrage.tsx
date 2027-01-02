import { L } from '../../i18n/sprache.ts';
import { bejahe, dialogLager, schliesse } from '../../state/dialog.ts';
import { useLager } from '../../state/hooks.ts';
import { Dialog } from '../../ui/Dialog.tsx';

// Zeigt, was frage() aus state/dialog.ts fragt
export function Rueckfrage() {
  const f = useLager(dialogLager, (z) => z.frage);
  const nein = f?.nein === undefined ? L('Abbrechen', 'Cancel') : f.nein;
  return (
    <Dialog name="frage" titelId="ft">
      <h2 id="ft">{f?.titel}</h2>
      <p id="ftext">{f?.text}</p>
      <div className="stapel">
        <button type="button" className="knopf haupt" id="fja" onClick={bejahe}>
          {f?.ja}
        </button>
        {nein && (
          <button type="button" className="knopf" id="fnein" onClick={() => schliesse('frage')}>
            {nein}
          </button>
        )}
      </div>
    </Dialog>
  );
}
