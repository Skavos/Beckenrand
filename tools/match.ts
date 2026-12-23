// Who stops whom, ready to paste into units.ts: node tools/match.ts
import { match } from '../src/core/match.ts';
import { ORDER } from '../src/core/units.ts';
for (const k of ORDER) { const m = match(k); console.log(`${k}: holds: ${JSON.stringify(m.holds)}, fails: ${JSON.stringify(m.fails)}`.replaceAll('"', "'")); }
