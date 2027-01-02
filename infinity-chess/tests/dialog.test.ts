import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  beimSchliessen,
  bejahe,
  dialogLager,
  frage,
  istOffen,
  oeffne,
  schliesse,
} from '../src/state/dialog.ts';

test('beimSchliessen läuft genau einmal je Schließen', () => {
  let n = 0;
  const ab = beimSchliessen('neues', () => n++);
  schliesse('neues');
  assert.equal(n, 0);
  oeffne('neues');
  schliesse('neues');
  schliesse('neues'); // das verspätete close des Elements
  assert.equal(n, 1);
  ab();
  oeffne('neues');
  schliesse('neues');
  assert.equal(n, 1);
});

test('Ja schließt erst und handelt dann, eine Folgefrage bleibt offen', () => {
  const ablauf: unknown[] = [];
  frage({ titel: 'A', text: '', ja: 'Ja', danach: () => ablauf.push(istOffen('frage')) });
  bejahe();
  assert.deepEqual(ablauf, [false]);
  frage({
    titel: 'B',
    text: '',
    ja: 'Ja',
    danach: () => frage({ titel: 'C', text: '', ja: 'Ok', nein: null }),
  });
  bejahe();
  assert.equal(istOffen('frage'), true);
  assert.equal(dialogLager.lies().frage?.titel, 'C');
  bejahe();
  assert.equal(istOffen('frage'), false);
});
