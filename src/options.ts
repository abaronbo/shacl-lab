// Security #4: the single source of truth for the engine options allowlist.
// Both the UI and the workers call sanitizeOptions independently on whatever
// they receive — never trust a decoded/posted object directly. Output is
// always a null-prototype object with exactly the keys of `Options`.
//
// The shape stays flat so links and session files written before the second
// engine existed (5 keys, no engine) still sanitize cleanly: every key that
// is missing falls back to its default.

export type Engine = 'shacler' | 'pyshacl';
export const ENGINES: readonly Engine[] = ['shacler', 'pyshacl'];
export const ENGINE_LABELS: Readonly<Record<Engine, string>> = Object.freeze({
  shacler: 'shacler',
  pyshacl: 'pySHACL',
});

export type Inference = 'none' | 'rdfs' | 'owlrl' | 'both';

export type Options = {
  engine: Engine;
  // pySHACL only
  inference: Inference;
  advanced: boolean;
  metaShacl: boolean;
  // shared
  allowInfos: boolean;
  allowWarnings: boolean;
  // shacler only
  details: boolean;
  defaultMessages: boolean;
  subclassOfInShapesGraph: boolean;
  // Whitespace-separated absolute IRIs of the sh:RuleSet nodes to execute;
  // empty means all rules.
  ruleSets: string;
};

const INFERENCE_VALUES: readonly Inference[] = ['none', 'rdfs', 'owlrl', 'both'];

// A fresh visit starts on shacler. A decoded permalink or session file that
// carries no engine is an old pySHACL-only one and becomes 'pyshacl' in
// permalink.ts (parseSessionJson), not here: this default is for sessions
// that have no history.
export const DEFAULT_OPTIONS: Options = Object.freeze({
  engine: 'shacler',
  inference: 'none',
  advanced: true,
  metaShacl: false,
  allowInfos: false,
  allowWarnings: false,
  details: true,
  defaultMessages: true,
  subclassOfInShapesGraph: false,
  ruleSets: '',
});

const MAX_RULE_SETS = 20;
const MAX_RULE_SETS_CHARS = 2000;
// Look at no more than this much input before splitting, so a hostile value
// cannot make the sanitizer itself expensive.
const MAX_RULE_SETS_SCAN_CHARS = 20_000;
const RULE_SET_IRI = /^[a-z][a-z0-9+.-]*:[^\s<>"{}|\\^`]*$/;

export function sanitizeRuleSets(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const kept: string[] = [];
  let total = 0;
  for (const token of raw.slice(0, MAX_RULE_SETS_SCAN_CHARS).split(/\s+/)) {
    if (!RULE_SET_IRI.test(token)) continue;
    if (kept.length >= MAX_RULE_SETS) break;
    // +1 for the joining space
    const next = total + token.length + (kept.length > 0 ? 1 : 0);
    if (next > MAX_RULE_SETS_CHARS) break;
    kept.push(token);
    total = next;
  }
  return kept.join(' ');
}

function boolOrDefault(raw: unknown, fallback: boolean): boolean {
  return typeof raw === 'boolean' ? raw : fallback;
}

export function sanitizeOptions(raw: unknown): Options {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const inference = INFERENCE_VALUES.includes(src.inference as Inference)
    ? (src.inference as Inference)
    : DEFAULT_OPTIONS.inference;
  const engine = (ENGINES as readonly unknown[]).includes(src.engine)
    ? (src.engine as Engine)
    : DEFAULT_OPTIONS.engine;
  const out: Options = Object.assign(Object.create(null), {
    engine,
    inference,
    advanced: Boolean(src.advanced),
    metaShacl: Boolean(src.metaShacl),
    allowInfos: Boolean(src.allowInfos),
    allowWarnings: Boolean(src.allowWarnings),
    details: boolOrDefault(src.details, DEFAULT_OPTIONS.details),
    defaultMessages: boolOrDefault(src.defaultMessages, DEFAULT_OPTIONS.defaultMessages),
    subclassOfInShapesGraph: boolOrDefault(
      src.subclassOfInShapesGraph,
      DEFAULT_OPTIONS.subclassOfInShapesGraph,
    ),
    ruleSets: sanitizeRuleSets(src.ruleSets),
  });
  return out;
}

// Data panes accept RDF syntaxes only.
export const FORMATS = ['turtle', 'json-ld', 'nt', 'xml', 'trig'] as const;
export type Format = (typeof FORMATS)[number];
export const DEFAULT_FORMAT: Format = 'turtle';

export function sanitizeFormat(raw: unknown): Format {
  return (FORMATS as readonly unknown[]).includes(raw) ? (raw as Format) : DEFAULT_FORMAT;
}

// The shapes pane additionally accepts a SPARQL-RL rule set (shacler only).
export const SHAPES_FORMATS = [...FORMATS, 'sparql-rl'] as const;
export type ShapesFormat = (typeof SHAPES_FORMATS)[number];

export function sanitizeShapesFormat(raw: unknown): ShapesFormat {
  return (SHAPES_FORMATS as readonly unknown[]).includes(raw)
    ? (raw as ShapesFormat)
    : DEFAULT_FORMAT;
}

export const REPORT_FORMATS = ['turtle', 'json-ld', 'nt', 'xml'] as const;
export type ReportFormat = (typeof REPORT_FORMATS)[number];
export const DEFAULT_REPORT_FORMAT: ReportFormat = 'turtle';

export function sanitizeReportFormat(raw: unknown): ReportFormat {
  return (REPORT_FORMATS as readonly unknown[]).includes(raw)
    ? (raw as ReportFormat)
    : DEFAULT_REPORT_FORMAT;
}
