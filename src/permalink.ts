// Security #3/#4/#13: permalink state is attacker-controlled input. Encoding
// only ever happens on an explicit Share click; decoding is bounded (running
// byte counter, hard cap) and every field is re-validated through the same
// allowlist as normal UI input before it touches anything else.
import {
  ENGINES,
  sanitizeOptions,
  sanitizeFormat,
  sanitizeShapesFormat,
  type Options,
  type Format,
  type ShapesFormat,
} from './options';

export type PermalinkState = {
  shapes: string;
  data: string;
  shapesFormat: ShapesFormat;
  dataFormat: Format;
  options: Options;
};

const MAX_DECOMPRESSED_BYTES = 2 * 1024 * 1024;
const MAX_EDITOR_CHARS = 1_000_000;

// Session files carry the same JSON as a permalink, uncompressed, so they get
// the same byte budget the decompressor enforces.
export const MAX_SESSION_FILE_BYTES = MAX_DECOMPRESSED_BYTES;
export const SESSION_FILE_NAME = 'shacl-session.json';

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
  const binary = atob(padded + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function plainState(state: PermalinkState): Record<string, unknown> {
  return {
    shapes: state.shapes,
    data: state.data,
    shapesFormat: state.shapesFormat,
    dataFormat: state.dataFormat,
    options: state.options,
  };
}

// Human-readable file form of a session. `version` is informational: the
// decoder ignores unknown fields, so files and fragments share one parser.
// Version 2 added `options.engine`; version 1 files have none (pySHACL only).
export function serializeSessionFile(state: PermalinkState): string {
  return JSON.stringify({ version: 2, ...plainState(state) }, null, 2) + '\n';
}

export async function encodeState(state: PermalinkState): Promise<string> {
  const json = JSON.stringify(plainState(state));
  const input = new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const compressed = new Uint8Array(await new Response(input).arrayBuffer());
  return base64UrlEncode(compressed);
}

export type DecodeResult =
  | { ok: true; state: PermalinkState }
  | { ok: false; error: string };

export async function decodeFragment(fragment: string): Promise<DecodeResult> {
  let bytes: Uint8Array;
  try {
    bytes = base64UrlDecode(fragment);
  } catch {
    return { ok: false, error: 'shared link is malformed' };
  }

  const stream = new Blob([bytes as unknown as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'));
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_DECOMPRESSED_BYTES) {
        await reader.cancel();
        return { ok: false, error: 'shared link is too large or malformed' };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, error: 'shared link is malformed' };
  }

  let json: string;
  try {
    json = new TextDecoder('utf-8', { fatal: true }).decode(concat(chunks, total));
  } catch {
    return { ok: false, error: 'shared link is malformed' };
  }

  return parseSessionJson(json, 'shared link');
}

// Shared tail of both loaders. `source` names the input in error messages
// ("shared link" or "session file"); every field is re-validated regardless.
export function parseSessionJson(json: string, source: string): DecodeResult {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: `${source} is malformed` };
  }
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: `${source} is malformed` };
  }

  const src = raw as Record<string, unknown>;
  const shapes = typeof src.shapes === 'string' ? src.shapes : '';
  const data = typeof src.data === 'string' ? src.data : '';
  if (shapes.length > MAX_EDITOR_CHARS || data.length > MAX_EDITOR_CHARS) {
    return { ok: false, error: `${source} is too large or malformed` };
  }

  const options = sanitizeOptions(src.options);
  // Links and session files written before the second engine existed carry
  // no engine and were produced by pySHACL, so they reopen there. (A fresh
  // visit, by contrast, starts on DEFAULT_OPTIONS.engine.) Anything that is
  // not a known engine counts as missing.
  const rawEngine =
    src.options && typeof src.options === 'object'
      ? (src.options as Record<string, unknown>).engine
      : undefined;
  if (!(ENGINES as readonly unknown[]).includes(rawEngine)) options.engine = 'pyshacl';

  // Security #4: null-prototype object built field-by-field from the
  // allowlist — decoded content is never spread/merged into anything, so a
  // `__proto__` key in the fragment JSON cannot pollute Object.prototype.
  const state: PermalinkState = Object.assign(Object.create(null), {
    shapes,
    data,
    shapesFormat: sanitizeShapesFormat(src.shapesFormat),
    dataFormat: sanitizeFormat(src.dataFormat),
    options,
  });
  return { ok: true, state };
}

function concat(chunks: Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}
