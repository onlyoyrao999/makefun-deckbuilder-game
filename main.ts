// EMBERFALL — The Ashen Deck: hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (index.html + ES modules +
// one stylesheet, no build step, no network). This program copies game/ and
// screenshots/ into the output directory and writes dossier.json there with
// the kit's vendored buildDossier, which is what the judge reads.
//
// In the grader the output directory is /output; locally, point
// MAKEFUN_OUTPUT_DIR at a folder to rehearse the hand-in:
//   MAKEFUN_OUTPUT_DIR=/tmp/deck-out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps: dossier text budget, screenshot count/size, and the size
// limits for the game tree. Passing them here means a local run refuses
// exactly what the sealed scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Count files under a directory, for the hand-in summary line. */
function countFiles(dir: string): number {
  if (!existsSync(dir)) return 0;
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    total += entry.isDirectory() ? countFiles(path) : 1;
  }
  return total;
}

function handIn(): void {
  // Fail loudly and early if the entry is incomplete, rather than letting
  // the dossier builder be the first thing to notice.
  for (const required of ['game/index.html', 'game/src/main.js', 'screenshots']) {
    if (!existsSync(join(repoRoot, required))) {
      console.error(`missing ${required} — entry is incomplete, nothing handed in`);
      process.exitCode = 1;
      return;
    }
  }
  const shots = readdirSync(join(repoRoot, 'screenshots'))
    .filter((name) => !name.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) {
    console.error(`screenshots/ holds ${shots.length} images; the gate wants 3 or 4`);
    process.exitCode = 1;
    return;
  }
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shotsDir = join(repoRoot, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  }
  try {
    const dossier = buildDossier(outputDir, caps);
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
    const gameFiles = countFiles(join(outputDir, 'game'));
    const shotBytes = shots.reduce(
      (sum, name) => sum + statSync(join(repoRoot, 'screenshots', name)).size, 0);
    console.log(
      `EMBERFALL handed in: ${gameFiles} game files, ${shots.length} screenshots ` +
      `(${shotBytes} bytes), dossier.json (${dossier.length} bytes) in ${outputDir}`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

handIn();
