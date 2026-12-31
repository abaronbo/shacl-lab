// Builds the shacler WebAssembly bindings (crates/shacler-js in the shacl-rs
// repo) and vendors the result into src/vendor/shacler/, then writes
// shacler-manifest.json (version, source commit, SHA-256 of every file).
// verify-wheels.mjs re-checks the folder against that manifest in CI, so CI
// needs no Rust toolchain.
//
//   SHACLER_DIR  path to the shacl-rs checkout
//                (default ~/Documents/SmartLab/shacl-rs)
//
// Needs wasm-pack and cargo (~/.cargo/bin is added to PATH if missing).
// Optional: wasm-opt (binaryen), which shrinks the module with -Oz.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const SOURCE_URL = 'https://github.com/abaronbo/shacler';
const FILES = ['shacler_js.js', 'shacler_js.d.ts', 'shacler_js_bg.wasm'];

const root = new URL('../', import.meta.url).pathname;
const shaclerDir = path.resolve(
  process.env.SHACLER_DIR ?? path.join(os.homedir(), 'Documents/SmartLab/shacl-rs'),
);
const crateDir = path.join(shaclerDir, 'crates/shacler-js');
const vendorDir = path.join(root, 'src/vendor/shacler');
// Built outside the shacl-rs tree so its own wasm-pack output (pkg-node, ...)
// is never touched.
const scratchDir = path.join(root, 'node_modules/.cache/shacler-build');

function fail(message) {
  console.error(`build-shacler: ${message}`);
  process.exit(1);
}

const cargoBin = path.join(os.homedir(), '.cargo/bin');
const env = { ...process.env };
if (!(env.PATH ?? '').split(path.delimiter).includes(cargoBin)) {
  env.PATH = `${cargoBin}${path.delimiter}${env.PATH ?? ''}`;
}

function run(cmd, args, options = {}) {
  return execFileSync(cmd, args, { env, encoding: 'utf8', ...options });
}

function onPath(cmd) {
  try {
    run('which', [cmd], { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

try {
  await stat(crateDir);
} catch {
  fail(`${crateDir} not found (set SHACLER_DIR to the shacl-rs checkout)`);
}
if (!onPath('wasm-pack')) fail('wasm-pack not found on PATH (cargo install wasm-pack)');

// The manifest records HEAD, so what is built must be exactly HEAD.
const dirty = run('git', ['status', '--porcelain', '--', 'crates', 'Cargo.toml', 'Cargo.lock'], {
  cwd: shaclerDir,
}).trim();
if (dirty) {
  fail(`${shaclerDir} has uncommitted changes under crates/ or in Cargo files:\n${dirty}`);
}
const commit = run('git', ['rev-parse', 'HEAD'], { cwd: shaclerDir }).trim();

await rm(scratchDir, { recursive: true, force: true });
await mkdir(path.dirname(scratchDir), { recursive: true });
run('wasm-pack', ['build', '--target', 'web', '--release', '--out-dir', scratchDir], {
  cwd: crateDir,
  stdio: 'inherit',
});

const wasmFile = path.join(scratchDir, 'shacler_js_bg.wasm');
if (onPath('wasm-opt')) {
  const before = (await stat(wasmFile)).size;
  // The WebAssembly features rustc uses for wasm32-unknown-unknown (same as
  // shacler-forms/scripts/build-wasm.sh).
  run(
    'wasm-opt',
    [
      '-Oz',
      '--enable-bulk-memory',
      '--enable-nontrapping-float-to-int',
      '--enable-sign-ext',
      '--enable-mutable-globals',
      '--enable-reference-types',
      '--enable-multivalue',
      '-o',
      `${wasmFile}.opt`,
      wasmFile,
    ],
    { stdio: 'inherit' },
  );
  await copyFile(`${wasmFile}.opt`, wasmFile);
  await rm(`${wasmFile}.opt`);
  console.log(`wasm-opt -Oz: ${before} -> ${(await stat(wasmFile)).size} bytes`);
} else {
  console.log('wasm-opt not found on PATH: the module is not optimised further');
}

const version = JSON.parse(await readFile(path.join(scratchDir, 'package.json'), 'utf8')).version;

await mkdir(vendorDir, { recursive: true });
for (const f of await readdir(vendorDir)) await rm(path.join(vendorDir, f));
const files = [];
for (const filename of FILES) {
  await copyFile(path.join(scratchDir, filename), path.join(vendorDir, filename));
  const sha256 = createHash('sha256')
    .update(await readFile(path.join(vendorDir, filename)))
    .digest('hex');
  files.push({ filename, sha256 });
  console.log(
    `${filename}  ${((await stat(path.join(vendorDir, filename))).size / 1024).toFixed(0)} KB`,
  );
}

await writeFile(
  path.join(root, 'shacler-manifest.json'),
  JSON.stringify({ version, commit, source: SOURCE_URL, files }, null, 2) + '\n',
);
console.log(`shacler ${version} @ ${commit.slice(0, 7)} vendored, manifest updated`);
