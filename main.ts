// Saltbanner Company — main.ts, the hand-in program.
// Node 22, standard library only; no network, no build step.
//
// The tactics game itself is static files under game/. This program
// hands it in: it copies game/ and screenshots/ into the output
// directory and writes dossier.json there using buildDossier from
// the vendored make.fun library, describing exactly what was copied.
//
// The grader runs it with /output as the destination. Locally, point
// MAKEFUN_OUTPUT_DIR at a scratch folder instead:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The copy is a plain recursive copy of committed files and the
// dossier derives only from their bytes, so two runs over the same
// repository write byte-identical outputs.

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outDir, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

function handIn(): number {
  // Fail loudly rather than hand in an empty game/ if run from the
  // wrong checkout: the battle page is the one file that must exist.
  if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
    throw new Error('game/index.html not found next to main.ts');
  }
  mkdirSync(outDir, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  return statSync(join(outDir, 'dossier.json')).size;
}

try {
  const bytes = handIn();
  console.log(`handed in: game/ + screenshots/ + dossier.json (${bytes} bytes) in ${outDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
