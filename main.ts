// main.ts — the entry program. It hands the game in: it copies game/ and
// screenshots/ from this repository into the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
//
// Run it outside the grader with MAKEFUN_OUTPUT_DIR set:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Inside the grader the output directory is /output. Node 22, stdlib only:
// nothing is installed before this runs, so it leans on node:fs and
// node:path alone, and it writes the same bytes on every run.
import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

// The grader gives us a writable /output; a local run uses the env var.
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps from the competition's gate: the dossier text cap, the screenshot
// limits, and the game tree limits. buildDossier enforces them.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });

  // The game and its screenshots, copied whole and unchanged.
  for (const name of ['game', 'screenshots']) {
    const source = join(REPO_ROOT, name);
    if (!existsSync(source)) {
      throw new Error(`main.ts: missing ${name}/ in the repository`);
    }
    cpSync(source, join(OUTPUT_DIR, name), { recursive: true });
  }

  // The dossier is built from the copied tree, so what the gate rebuilds
  // from /output matches this file byte for byte.
  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
}

main();
