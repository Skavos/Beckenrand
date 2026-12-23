/** Every toy that can be put into the water. Numbers are tuned with `tools/balance.ts`, not by feel. */
export type Kind =
  | 'enten' | 'kugelfisch' | 'hai' | 'schwertfisch' | 'krake' | 'schildkroete'
  | 'luftmatratze' | 'delfin' | 'welle' | 'qualle' | 'flamingo' | 'rochen';

export interface Unit {
  name: string;
  cost: number;
  /** How many float at once. */
  count: number;
  hp: number;
  dmg: number;
  /** Seconds between two hits. */
  cd: number;
  range: number;
  /** Lane lengths are 100, so 10 crosses the pool in ten seconds. */
  speed: number;
  /** Points for reaching the other edge, for each piece. */
  pts: number;
  splash?: number;
  /** Seconds before it is gone by itself. */
  life?: number;
  /** One short line for the player. */
  note: string;
  /** Stops these alone, whatever the distance, and never stops those. Played out in match.ts, not guessed. */
  holds: Kind[];
  fails: Kind[];
}

export const UNITS: Record<Kind, Unit> = {
  enten: { name: 'Enten', cost: 3, count: 4, hp: 13, dmg: 8, cd: 0.8, range: 5, speed: 11, pts: 1, note: 'Vier auf einmal, einzeln schwach.', holds: ['hai', 'schwertfisch', 'krake', 'schildkroete', 'qualle', 'flamingo'], fails: ['kugelfisch', 'delfin', 'rochen'] },
  kugelfisch: { name: 'Kugelfisch', cost: 4, count: 1, hp: 80, dmg: 15, cd: 1.2, range: 7, speed: 8, pts: 2, splash: 9, note: 'Trifft alle in seiner Nähe.', holds: ['enten', 'kugelfisch', 'schwertfisch', 'krake', 'qualle'], fails: ['hai', 'schildkroete', 'delfin', 'rochen', 'flamingo'] },
  hai: { name: 'Hai', cost: 5, count: 1, hp: 98, dmg: 38, cd: 1.6, range: 6, speed: 8, pts: 3, note: 'Beißt langsam, aber sehr hart.', holds: ['kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete', 'qualle', 'rochen', 'flamingo'], fails: ['delfin'] },
  schwertfisch: { name: 'Schwertfisch', cost: 2, count: 1, hp: 30, dmg: 14, cd: 0.9, range: 5, speed: 20, pts: 1, note: 'Schnell, für freie Bahnen.', holds: ['schwertfisch', 'qualle'], fails: ['enten', 'kugelfisch', 'hai', 'krake', 'schildkroete', 'delfin', 'rochen', 'flamingo'] },
  krake: { name: 'Krake', cost: 3, count: 1, hp: 34, dmg: 12, cd: 1, range: 30, speed: 8, pts: 2, note: 'Spritzt aus der Ferne, platzt schnell.', holds: ['schwertfisch', 'krake', 'qualle'], fails: ['hai', 'schildkroete', 'delfin', 'rochen', 'flamingo'] },
  schildkroete: { name: 'Schildkröte', cost: 4, count: 1, hp: 220, dmg: 12, cd: 1.3, range: 5, speed: 6, pts: 3, note: 'Langsam und kaum kaputtzukriegen.', holds: ['kugelfisch', 'schwertfisch', 'krake', 'schildkroete', 'qualle', 'rochen', 'flamingo'], fails: ['hai', 'delfin'] },
  luftmatratze: { name: 'Luftmatratze', cost: 2, count: 1, hp: 200, dmg: 0, cd: 9, range: 0, speed: 0, pts: 0, life: 18, note: 'Bleibt liegen und versperrt eine Weile die Bahn.', holds: [], fails: ['enten', 'kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete', 'delfin', 'qualle', 'rochen', 'flamingo'] },
  delfin: { name: 'Delfin', cost: 3, count: 1, hp: 48, dmg: 13, cd: 1, range: 5, speed: 13, pts: 1, note: 'Springt über das erste Tier im Weg.', holds: [], fails: ['enten', 'kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete', 'delfin', 'qualle', 'rochen', 'flamingo'] },
  welle: { name: 'Welle', cost: 3, count: 0, hp: 0, dmg: 14, cd: 0, range: 0, speed: 0, pts: 0, note: 'Drückt alle Tiere vom Gegner auf einer Bahn zurück.', holds: ['enten'], fails: ['kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete', 'delfin', 'qualle', 'rochen', 'flamingo'] },
  qualle: { name: 'Qualle', cost: 2, count: 1, hp: 40, dmg: 4, cd: 0.9, range: 9, speed: 7, pts: 1, splash: 7, note: 'Macht langsam, wen sie berührt.', holds: ['qualle'], fails: ['kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete', 'delfin', 'rochen', 'flamingo'] },
  flamingo: { name: 'Flamingo', cost: 4, count: 1, hp: 78, dmg: 10, cd: 1, range: 20, speed: 7, pts: 2, note: 'Pustet eigene Tiere auf seiner Bahn wieder auf.', holds: ['kugelfisch', 'schwertfisch', 'krake', 'qualle', 'flamingo'], fails: ['hai', 'schildkroete', 'delfin', 'rochen'] },
  rochen: { name: 'Zitterrochen', cost: 4, count: 1, hp: 74, dmg: 13, cd: 1.6, range: 14, speed: 8, pts: 2, note: 'Sein Strom springt weiter und lähmt kurz.', holds: ['enten', 'kugelfisch', 'schwertfisch', 'krake', 'qualle', 'rochen', 'flamingo'], fails: ['hai', 'schildkroete', 'delfin'] },
};

/** The first four are there from the start, the others join one by one. */
export const ORDER: Kind[] = ['enten', 'kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete', 'luftmatratze', 'delfin', 'welle', 'qualle', 'rochen', 'flamingo'];
export const START = 4;
export const TEAM = 6;
