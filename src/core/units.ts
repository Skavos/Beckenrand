/** Every toy that can be put into the water. Numbers are tuned with `tools/balance.ts`, not by feel. */
export type Kind =
  | 'enten' | 'kugelfisch' | 'hai' | 'schwertfisch' | 'krake' | 'schildkroete'
  | 'luftmatratze' | 'delfin' | 'welle' | 'qualle' | 'flamingo' | 'rochen'
  | 'robbe' | 'frosch' | 'pelikan' | 'wal';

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
  enten: { name: 'Enten', cost: 3, count: 4, hp: 12, dmg: 8, cd: 0.9, range: 5, speed: 11, pts: 1, note: 'Vier auf einmal, zu viele für Hai und Flamingo.', holds: ['hai', 'schwertfisch', 'krake', 'flamingo'], fails: ['kugelfisch', 'schildkroete', 'delfin', 'qualle', 'rochen', 'robbe', 'frosch', 'pelikan', 'wal'] },
  kugelfisch: { name: 'Kugelfisch', cost: 4, count: 1, hp: 67, dmg: 14, cd: 1.2, range: 7, speed: 8, pts: 2, splash: 9, note: 'Sticht alle in seiner Nähe, auch wer ihn beißt.', holds: ['enten', 'kugelfisch', 'krake', 'qualle', 'rochen', 'robbe', 'pelikan'], fails: ['hai', 'schwertfisch', 'schildkroete', 'delfin', 'flamingo', 'frosch', 'wal'] },
  hai: { name: 'Hai', cost: 5, count: 1, hp: 87, dmg: 38, cd: 1.6, range: 6, speed: 8, pts: 3, note: 'Beißt langsam, aber sehr hart. Robben mit einem Biss.', holds: ['kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete', 'qualle', 'rochen', 'flamingo', 'robbe', 'pelikan'], fails: ['delfin', 'frosch', 'wal'] },
  schwertfisch: { name: 'Schwertfisch', cost: 2, count: 1, hp: 23, dmg: 12, cd: 0.9, range: 5, speed: 18, pts: 1, note: 'Schnell und spitz. Kugelfisch und Luftmatratze platzen sofort.', holds: ['kugelfisch', 'schwertfisch'], fails: ['enten', 'hai', 'krake', 'schildkroete', 'delfin', 'qualle', 'rochen', 'flamingo', 'robbe', 'frosch', 'pelikan', 'wal'] },
  krake: { name: 'Krake', cost: 3, count: 1, hp: 38, dmg: 10, cd: 1, range: 30, speed: 8, pts: 2, note: 'Spritzt aus der Ferne, platzt schnell.', holds: ['schwertfisch', 'krake', 'qualle'], fails: ['hai', 'schildkroete', 'delfin', 'flamingo', 'robbe', 'frosch', 'pelikan', 'wal'] },
  schildkroete: { name: 'Schildkröte', cost: 4, count: 1, hp: 157, dmg: 12, cd: 1.3, range: 5, speed: 6, pts: 3, note: 'Langsam und kaum kaputtzukriegen. Frisst Quallen.', holds: ['enten', 'kugelfisch', 'schwertfisch', 'krake', 'schildkroete', 'qualle', 'rochen', 'flamingo', 'robbe', 'pelikan'], fails: ['hai', 'delfin', 'frosch', 'wal'] },
  luftmatratze: { name: 'Luftmatratze', cost: 1, count: 1, hp: 330, dmg: 0, cd: 9, range: 0, speed: 0, pts: 0, life: 34, note: 'Bleibt liegen und versperrt eine Weile die Bahn.', holds: [], fails: ['enten', 'kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete', 'delfin', 'qualle', 'rochen', 'flamingo', 'robbe', 'frosch', 'pelikan', 'wal'] },
  delfin: { name: 'Delfin', cost: 3, count: 1, hp: 102, dmg: 17, cd: 1, range: 5, speed: 16, pts: 1, note: 'Springt über das erste Tier im Weg.', holds: [], fails: ['enten', 'kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete', 'delfin', 'qualle', 'rochen', 'flamingo', 'robbe', 'frosch', 'pelikan', 'wal'] },
  welle: { name: 'Welle', cost: 3, count: 0, hp: 0, dmg: 26, cd: 0, range: 0, speed: 0, pts: 0, note: 'Drückt alle Tiere vom Gegner auf einer Bahn zurück.', holds: ['enten', 'schwertfisch'], fails: ['kugelfisch', 'hai', 'krake', 'schildkroete', 'delfin', 'qualle', 'rochen', 'flamingo', 'robbe', 'frosch', 'pelikan', 'wal'] },
  qualle: { name: 'Qualle', cost: 2, count: 1, hp: 41, dmg: 4, cd: 0.9, range: 9, speed: 7, pts: 1, splash: 7, note: 'Bremst, wen sie berührt, und trifft alle Enten auf einmal.', holds: ['enten', 'schwertfisch', 'qualle'], fails: ['kugelfisch', 'hai', 'krake', 'schildkroete', 'delfin', 'rochen', 'flamingo', 'robbe', 'frosch', 'pelikan', 'wal'] },
  flamingo: { name: 'Flamingo', cost: 4, count: 1, hp: 73, dmg: 10, cd: 1, range: 20, speed: 7, pts: 2, note: 'Pustet eigene Tiere auf seiner Bahn wieder auf.', holds: ['kugelfisch', 'schwertfisch', 'krake', 'qualle', 'rochen', 'flamingo'], fails: ['hai', 'schildkroete', 'delfin', 'frosch', 'pelikan', 'wal'] },
  rochen: { name: 'Zitterrochen', cost: 4, count: 1, hp: 64, dmg: 13, cd: 1.8, range: 14, speed: 8, pts: 2, note: 'Sein Strom springt weiter und lähmt kurz.', holds: ['enten', 'schwertfisch', 'krake', 'qualle', 'rochen'], fails: ['kugelfisch', 'hai', 'schildkroete', 'delfin', 'flamingo', 'robbe', 'frosch', 'pelikan', 'wal'] },
  robbe: { name: 'Robbe', cost: 4, count: 1, hp: 105, dmg: 14, cd: 1.4, range: 7, speed: 8, pts: 2, note: 'Stupst Tiere zurück. Kraken mit einem Bissen.', holds: ['enten', 'schwertfisch', 'krake', 'qualle', 'rochen', 'flamingo', 'robbe', 'pelikan'], fails: ['kugelfisch', 'hai', 'schildkroete', 'delfin', 'frosch', 'wal'] },
  frosch: { name: 'Frosch', cost: 2, count: 1, hp: 44, dmg: 10, cd: 0.9, range: 5, speed: 14, pts: 1, note: 'Weicht dem ersten Tier im Weg auf eine andere Bahn aus.', holds: [], fails: ['enten', 'kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete', 'delfin', 'qualle', 'rochen', 'flamingo', 'robbe', 'frosch', 'pelikan', 'wal'] },
  pelikan: { name: 'Pelikan', cost: 4, count: 1, hp: 121, dmg: 13, cd: 1.5, range: 7, speed: 9, pts: 2, note: 'Schluckt Enten, Schwertfisch, Qualle und Frosch im Ganzen.', holds: ['enten', 'schwertfisch', 'krake', 'qualle', 'rochen', 'flamingo', 'pelikan'], fails: ['kugelfisch', 'hai', 'schildkroete', 'delfin', 'robbe', 'frosch', 'wal'] },
  wal: { name: 'Wal', cost: 7, count: 1, hp: 380, dmg: 26, cd: 1.5, range: 7, speed: 6, pts: 5, note: 'Teuer und langsam, bringt aber 5 Punkte.', holds: ['enten', 'kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete', 'qualle', 'rochen', 'flamingo', 'robbe', 'pelikan', 'wal'], fails: ['delfin', 'frosch'] },
};

/**
 * What anybody would expect, made a rule: against these one hit is enough. A sword bursts what is blown up, a pelican
 * swallows what is small. Knowing the real animals is knowing the game, nothing has to be learnt by heart.
 */
export const PREY: Partial<Record<Kind, Kind[]>> = {
  schwertfisch: ['kugelfisch', 'luftmatratze'],
  pelikan: ['enten', 'schwertfisch', 'qualle', 'frosch'],
  hai: ['robbe'],
  robbe: ['krake'],
  schildkroete: ['qualle'],
};
/** Whoever bites the puffer from close by gets this back. Only a shell keeps it off. */
export const SPIKES = 28;
/** The first four are there from the start, the others join one by one. */
export const ORDER: Kind[] = ['enten', 'kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete', 'luftmatratze', 'delfin', 'welle', 'qualle', 'rochen', 'flamingo', 'robbe', 'frosch', 'pelikan', 'wal'];
export const START = 4;
export const TEAM = 6;
