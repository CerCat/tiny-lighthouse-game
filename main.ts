// The Clockwork Lighthouse's hand-in: a Node 22 program, standard library only.
//
// It copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json with buildDossier from the vendored make.fun
// library. Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The caps below mirror the gate's own: if buildDossier refuses the entry,
// this program prints every rule it can see breaking before it exits 1,
// so a local run shows the problem before anything is submitted.

import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const MAX_GAME_FILES = 993;
const MAX_GAME_BYTES = 48 * 1024 * 1024;
const MAX_INDEX_BYTES = 1024 * 1024;
const MAX_SHOTS = 4;
const MAX_SHOT_BYTES = 256 * 1024;
const SHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Every plain file under `dir`, with its path relative to `dir`. */
function walk(dir, rel) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) found.push(...walk(join(dir, entry.name), path));
    else if (entry.isFile()) found.push(path);
    else found.push({ link: path });
  }
  return found;
}

/** The entry's own pre-flight: the rules the gate would refuse, in plain words. */
function preflight() {
  const problems = [];
  const gameDir = join(here, 'game');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    problems.push('game/ is missing or not a directory');
    return problems;
  }
  const files = walk(gameDir, '');
  const links = files.filter((f) => typeof f === 'object');
  for (const link of links) problems.push(`game/${link.link} is a symbolic link or special file`);
  const plain = files.filter((f) => typeof f === 'string');
  if (plain.length > MAX_GAME_FILES) problems.push(`game/ has ${plain.length} files (max ${MAX_GAME_FILES})`);
  let bytes = 0;
  for (const path of plain) bytes += lstatSync(join(gameDir, path)).size;
  if (bytes > MAX_GAME_BYTES) problems.push(`game/ is ${bytes} bytes (max ${MAX_GAME_BYTES})`);
  const index = join(gameDir, 'index.html');
  if (!existsSync(index)) problems.push('game/index.html is missing');
  else if (lstatSync(index).size > MAX_INDEX_BYTES) problems.push(`game/index.html is over ${MAX_INDEX_BYTES} bytes`);
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    problems.push('screenshots/ is missing or not a directory');
    return problems;
  }
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  if (shots.length < 3) problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
  if (shots.length > MAX_SHOTS) problems.push(`screenshots/ holds ${shots.length} images (max ${MAX_SHOTS})`);
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (!SHOT_NAME.test(name)) problems.push(`screenshots/${name}: a name is letters, digits and . _ -, not starting with . or -`);
    if (!lstatSync(path).isFile()) problems.push(`screenshots/${name} is not a regular file`);
    else if (lstatSync(path).size > MAX_SHOT_BYTES) problems.push(`screenshots/${name} is over ${MAX_SHOT_BYTES} bytes`);
    else {
      const head = readFileSync(path).subarray(0, 8);
      const isPng = head.equals(PNG_MAGIC);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

const problems = preflight();
if (problems.length > 0) {
  console.error(`main.ts: no dossier.json written: ${problems.length} problem${problems.length === 1 ? '' : 's'}:`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    }),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: buildDossier refuses: ${err.message}`);
  process.exit(1);
}
