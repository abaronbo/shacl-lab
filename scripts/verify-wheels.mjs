// Fails (exit 1) if a vendored artifact diverges from its manifest: missing
// file, hash mismatch, or a file present that the manifest does not list.
//   public/wheels/      vs wheels-manifest.json   (pySHACL wheels)
//   src/vendor/shacler/ vs shacler-manifest.json  (shacler WebAssembly build)
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

let ok = true;

async function sha256Of(file) {
  return createHash('sha256')
    .update(await readFile(file))
    .digest('hex');
}

// entries: [{ filename, sha256 }]; unlisted(f) says whether a directory entry
// counts as part of the set and so must be listed.
async function verify(label, dir, entries, unlisted) {
  const listed = new Set(entries.map((e) => e.filename));
  for (const entry of entries) {
    let actual;
    try {
      actual = await sha256Of(path.join(dir, entry.filename));
    } catch {
      console.error(`MISSING: ${label}: ${entry.filename}`);
      ok = false;
      continue;
    }
    if (actual !== entry.sha256) {
      console.error(`HASH MISMATCH: ${label}: ${entry.filename}`);
      ok = false;
    }
  }
  let present = [];
  try {
    present = await readdir(dir);
  } catch {
    // a missing directory already reported every entry as MISSING
  }
  for (const f of present) {
    if (unlisted(f) && !listed.has(f)) {
      console.error(`UNLISTED FILE: ${label}: ${f}`);
      ok = false;
    }
  }
}

const url = (p) => new URL(p, import.meta.url).pathname;
const readJson = async (p) => JSON.parse(await readFile(url(p), 'utf8'));

const wheels = await readJson('../wheels-manifest.json');
await verify('wheels', url('../public/wheels/'), wheels, (f) => f.endsWith('.whl'));

const shacler = await readJson('../shacler-manifest.json');
await verify('shacler', url('../src/vendor/shacler/'), shacler.files, () => true);

if (!ok) process.exit(1);
console.log(`wheel manifest ok (${wheels.length} wheels)`);
console.log(
  `shacler manifest ok (${shacler.version} @ ${shacler.commit.slice(0, 7)}, ${shacler.files.length} files)`,
);
