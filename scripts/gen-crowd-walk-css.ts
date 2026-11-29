// Regenera src/styles/crowd-walk.css desde lib/walk-cycle.ts: `npx tsx scripts/gen-crowd-walk-css.ts`
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildCrowdWalkCss } from '../lib/walk-cycle.ts';

const out = fileURLToPath(new URL('../src/styles/crowd-walk.css', import.meta.url));
writeFileSync(out, buildCrowdWalkCss());
console.log(`escrito ${out}`);
