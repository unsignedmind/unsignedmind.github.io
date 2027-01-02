// Ein Spieler in einem eigenen Worker: eigene Verbindung, eigene Anmeldung, eigener LobbyDienst
import { parentPort, workerData } from 'node:worker_threads';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { get, goOffline, goOnline, serverTimestamp } from 'firebase/database';
import { Onlinefehler } from '../../src/online/fehler.ts';
import { auth, db, pfad, schreibe } from '../../src/online/firebase/app.ts';
import { ladeGegner, lobbyDienst } from '../../src/online/firebase/lobby.ts';

const name = workerData as string;
const email = `${name.toLowerCase()}@example.com`;
const befehle: Record<string, (...a: never[]) => Promise<unknown>> = {
  ...lobbyDienst,
  ladeGegner,
  async start() {
    const { user } = await createUserWithEmailAndPassword(auth, email, 'geheim123');
    await schreibe({
      [`namen/${name.toLowerCase()}`]: user.uid,
      [`profil/${user.uid}`]: { name, seit: serverTimestamp() },
    });
    return user.uid;
  },
  meldeAb: () => signOut(auth),
  meldeAn: () => signInWithEmailAndPassword(auth, email, 'geheim123').then(() => null),
  trenne: async () => goOffline(db),
  verbinde: async () => goOnline(db),
  lies: async (p: string) => (await get(pfad(p))).val(),
};

parentPort!.on('message', async ({ nr, was, args }) => {
  try {
    parentPort!.postMessage({ nr, wert: await befehle[was](...(args as never[])) });
  } catch (e) {
    parentPort!.postMessage({ nr, fehler: e instanceof Onlinefehler ? e.art : String(e) });
  }
});
