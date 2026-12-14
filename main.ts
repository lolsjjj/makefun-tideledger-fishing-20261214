// Tideledger — 6 Waters, 36 Fish, 14 Lures, 9 Quests, a Market That Remembers.
// Entry program (Node standard library only): copies this repository's game/ and
// screenshots/ into the output directory ($MAKEFUN_OUTPUT_DIR, default /output) and
// writes dossier.json there with the vendored make.fun library, under the scorer's caps.
// Run locally:  MAKEFUN_OUTPUT_DIR=out node main.ts   (serve the game with: node serve.ts)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier text; the rest refuse an entry
// the scorer would refuse (over 4 screenshots or one over 256 KiB, over 993 entries
// under game/, over 48 MiB of game files, or a game/ path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  if (!dossier || dossier.length === 0) throw new Error('buildDossier returned an empty dossier');
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Tideledger handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
