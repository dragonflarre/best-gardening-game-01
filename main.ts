// Verdant Seasons — make.fun entrypoint (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json with the vendored make.fun library. The grader runs
// this program twice; both runs must write the same bytes.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Never remove /output itself: the grader mounts it read-only at its parent,
// so only its contents may be replaced. Clear stale files inside the two
// subdirectories (files only, never the directories) so a renamed screenshot
// or deleted game file cannot linger into the dossier.
mkdirSync(out, { recursive: true });
mkdirSync(join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
clearDir(join(out, 'game'));
clearDir(join(out, 'screenshots'));
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listRefusals(out, caps).map((l) => `  ${l}`).join('\n'));
  process.exitCode = 1;
}

// A short pre-flight list of what buildDossier would refuse, so a local run
// shows every problem at once instead of stopping at the first.
function clearDir(dir: string): void {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { clearDir(p); rmSync(p, { recursive: true, force: true }); }
    else rmSync(p, { force: true });
  }
}
function listRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const walk = (base: string, rel: string, acc: { entries: number; bytes: number }): void => {
    for (const e of readdirSync(join(base, rel), { withFileTypes: true })) {
      const p = rel ? `${rel}/${e.name}` : e.name;
      acc.entries++;
      const st = lstatSync(join(base, p));
      if (st.isDirectory()) walk(base, p, acc);
      else if (st.isFile()) acc.bytes += st.size;
      else found.push(`dossier: game/${p} is a symbolic link or special file`);
      if (Buffer.byteLength(p) > (caps.game_path_max_bytes ?? 1000)) {
        found.push(`dossier cap: game/${p} path is ${n(Buffer.byteLength(p))} bytes`);
      }
    }
  };
  const game = { entries: 0, bytes: 0 };
  if (!existsSync(join(dir, 'game'))) found.push('dossier: game/ is missing');
  else walk(join(dir, 'game'), '', game);
  if (game.entries > (caps.game_max_files ?? 993)) {
    found.push(`dossier cap: game/ has ${n(game.entries)} entries (max ${n(caps.game_max_files ?? 993)})`);
  }
  if (game.bytes > (caps.game_max_bytes ?? 50331648)) {
    found.push(`dossier cap: game/ is ${n(game.bytes)} bytes (max ${n(caps.game_max_bytes ?? 50331648)})`);
  }
  const index = join(dir, 'game', 'index.html');
  if (!existsSync(index)) found.push('dossier: game/index.html is missing');
  else if (lstatSync(index).size > 1048576) found.push('dossier cap: game/index.html is over 1 MiB');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) found.push('dossier: screenshots/ is missing');
  else {
    const shots = readdirSync(shotsDir).filter((f) => !f.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > (caps.screenshots?.max ?? 4)) {
      found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(caps.screenshots?.max ?? 4)})`);
    }
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > (caps.screenshots?.max_bytes ?? 262144)) {
        found.push(`dossier cap: screenshots/${name} is ${n(size)} bytes`);
      }
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name} has an invalid name`);
      }
    }
  }
  return found.length ? found : ['(no further detail — see buildDossier above)'];
}
