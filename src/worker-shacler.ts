/// <reference lib="webworker" />
// Validation worker for the shacler engine (SHACL 1.2 in Rust, compiled to
// WebAssembly). Speaks the same parse/validate protocol as worker-pyshacl.ts.
import init, {
  checkSyntax,
  RuleSet,
  Shapes,
  type Format as ShaclerFormat,
  type Inferred,
  type Term,
  type ValidationResult as ShaclerResult,
} from './vendor/shacler/shacler_js.js';
import {
  sanitizeFormat,
  sanitizeOptions,
  sanitizeReportFormat,
  sanitizeShapesFormat,
  type Format,
  type Options,
  type ReportFormat,
} from './options';
import { lockdownNetwork } from './worker-lockdown';
import {
  BASE_IRI,
  type InferenceResult,
  type ResultItem,
  type ValidationResult,
  type WorkerRequest,
} from './worker-protocol';

// The one place playground format names become shacler format names; the
// report output formats are a subset of the same names.
const FORMAT_MAP = {
  turtle: 'turtle',
  nt: 'ntriples',
  trig: 'trig',
  'json-ld': 'jsonld',
  xml: 'rdfxml',
} as const satisfies Record<Format, ShaclerFormat>;

function shaclerFormat(format: Format | ReportFormat): ShaclerFormat {
  return FORMAT_MAP[format];
}

async function boot(): Promise<void> {
  await init({ module_or_path: new URL('./vendor/shacler/shacler_js_bg.wasm', import.meta.url) });
  lockdownNetwork();
}

const runtimeReady = boot();

runtimeReady.then(
  () => self.postMessage({ type: 'ready' }),
  (err) => self.postMessage({ type: 'boot-error', error: String(err) }),
);

function errorName(err: unknown): string {
  return err instanceof Error ? err.name : '';
}

// A result that cannot be written in the requested output format (JSON-LD
// cannot hold RDF 1.2 triple terms) fails the whole call with a ShaclFailure
// of kind 'unsupported'. The playground keeps the validation instead: it
// reruns the call with Turtle output and puts the reason on top of it as a
// comment. Every shacler call that takes an outputFormat goes through here.
function withOutputFallback<T extends { output: string }>(
  outputFormat: ShaclerFormat,
  run: (format: ShaclerFormat) => T,
): T {
  try {
    return run(outputFormat);
  } catch (err) {
    const unsupported =
      errorName(err) === 'ShaclFailure' && (err as { kind?: unknown }).kind === 'unsupported';
    if (!unsupported || outputFormat === 'turtle') throw err;
    const result = run('turtle');
    const reason = errorMessage(err).replace(/\s+/g, ' ').trim();
    result.output = `# ${reason}\n\n${result.output}`;
    return result;
  }
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

// One term-to-string rule for every term the playground displays.
function termToString(term: Term): string {
  switch (term.type) {
    case 'iri':
      return term.value;
    case 'bnode':
      return `_:${term.value}`;
    case 'literal':
      return term.value;
    case 'triple':
      return `<< ${termToString(term.subject)} ${termToString(term.predicate)} ${termToString(term.object)} >>`;
  }
}

function toResultItem(r: ShaclerResult): ResultItem {
  return {
    severity: r.severity,
    focusNode: termToString(r.focusNode),
    resultPath: r.resultPath,
    message: r.messages[0]?.value ?? null,
    sourceShape: termToString(r.sourceShape),
    sourceConstraintComponent: r.sourceConstraintComponent,
    value: r.value ? termToString(r.value) : null,
    sourceConstraint: r.sourceConstraint ? termToString(r.sourceConstraint) : null,
    generatedMessage: r.generatedMessage,
    details: r.details.map(toResultItem),
  };
}

function allowedSeverities(options: Options): ('violation' | 'warning' | 'info')[] | undefined {
  // Same semantics as pySHACL: allow_warnings also allows infos.
  if (options.allowWarnings) return ['warning', 'info'];
  if (options.allowInfos) return ['info'];
  return undefined;
}

// Compiled shapes are cached by (text, format) so edits to the data alone
// do not recompile them; the previous one is freed when replaced.
let shapesCache: { text: string; format: Format; shapes: Shapes } | null = null;

function getShapes(text: string, format: Format): Shapes {
  if (shapesCache && shapesCache.text === text && shapesCache.format === format) {
    return shapesCache.shapes;
  }
  shapesCache?.shapes.free();
  shapesCache = null;
  const shapes = new Shapes(text, { format: shaclerFormat(format), baseIri: BASE_IRI });
  shapesCache = { text, format, shapes };
  return shapes;
}

let ruleSetCache: { text: string; rules: RuleSet } | null = null;

function getRuleSet(text: string): RuleSet {
  if (ruleSetCache && ruleSetCache.text === text) return ruleSetCache.rules;
  ruleSetCache?.rules.free();
  ruleSetCache = null;
  const rules = new RuleSet(text, { baseIri: BASE_IRI });
  ruleSetCache = { text, rules };
  return rules;
}

function inferenceFrom(inferred: Inferred, dataTriples: number): InferenceResult {
  return {
    inferredCount: inferred.triples.length,
    totalCount: dataTriples + inferred.triples.length,
    inferredGraph: inferred.output,
  };
}

type PostedError = { type: 'error'; id: number; error: string; inference?: InferenceResult };

function handleParse(text: string, rawFormat: string): { ok: boolean; error: string | null } {
  const format = sanitizeShapesFormat(rawFormat);
  if (format === 'sparql-rl') {
    try {
      getRuleSet(text);
      return { ok: true, error: null };
    } catch (err) {
      // A rule set that is not well-formed or not stratifiable parses fine;
      // it surfaces as a run error instead.
      if (errorName(err) === 'ShaclFailure') return { ok: true, error: null };
      return { ok: false, error: errorMessage(err) };
    }
  }
  try {
    checkSyntax(text, shaclerFormat(format), BASE_IRI);
    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }
}

function handleValidate(
  msg: Extract<WorkerRequest, { type: 'validate' }>,
): { result: ValidationResult } | PostedError {
  // Security #4: never trust the posted options/formats — re-validate against
  // the same allowlist here, regardless of what the UI thread already did.
  const options = sanitizeOptions(msg.options);
  const dataFormat = sanitizeFormat(msg.dataFormat);
  const shapesFormat = sanitizeShapesFormat(msg.shapesFormat);
  const reportFormat = sanitizeReportFormat(msg.reportFormat);
  const dataFmt = shaclerFormat(dataFormat);
  const outputFormat = shaclerFormat(reportFormat);

  let dataTriples: number;
  try {
    dataTriples = checkSyntax(msg.data, dataFmt, BASE_IRI).triples;
  } catch (err) {
    return { type: 'error', id: msg.id, error: `data: ${errorMessage(err)}` };
  }

  if (shapesFormat === 'sparql-rl') {
    try {
      const rules = getRuleSet(msg.shapes);
      const inferred = withOutputFallback(outputFormat, (fmt) =>
        rules.infer(msg.data, { dataFormat: dataFmt, dataBaseIri: BASE_IRI, outputFormat: fmt }),
      );
      return {
        result: {
          mode: 'rules',
          conforms: true,
          results: [],
          text: '',
          reportGraph: '',
          inference: inferenceFrom(inferred, dataTriples),
        },
      };
    } catch (err) {
      return { type: 'error', id: msg.id, error: errorMessage(err) };
    }
  }

  let shapes: Shapes;
  try {
    shapes = getShapes(msg.shapes, shapesFormat);
  } catch (err) {
    return { type: 'error', id: msg.id, error: errorMessage(err) };
  }

  // Rule inference runs first and independently, so a broken rule does not
  // take the report down with it (the Inferred tab explains it instead).
  let inference: InferenceResult;
  try {
    const ruleSets = options.ruleSets.split(/\s+/).filter(Boolean);
    const inferred = withOutputFallback(outputFormat, (fmt) =>
      shapes.infer(msg.data, {
        dataFormat: dataFmt,
        dataBaseIri: BASE_IRI,
        outputFormat: fmt,
        subclassOfInShapesGraph: options.subclassOfInShapesGraph,
        ...(ruleSets.length > 0 ? { ruleSets } : {}),
      }),
    );
    inference = inferenceFrom(inferred, dataTriples);
  } catch (err) {
    inference = { error: errorMessage(err) };
  }

  try {
    const report = withOutputFallback(outputFormat, (fmt) =>
      shapes.validate(msg.data, {
        dataFormat: dataFmt,
        dataBaseIri: BASE_IRI,
        outputFormat: fmt,
        allowSeverity: allowedSeverities(options),
        subclassOfInShapesGraph: options.subclassOfInShapesGraph,
        details: options.details,
        defaultMessages: options.defaultMessages,
      }),
    );
    const results = report.results.map(toResultItem);
    results.sort(
      (a, b) =>
        compare(a.focusNode ?? '', b.focusNode ?? '') ||
        compare(a.sourceConstraintComponent ?? '', b.sourceConstraintComponent ?? ''),
    );
    return {
      result: {
        conforms: report.conforms,
        results,
        text: report.text,
        reportGraph: report.output,
        inference,
        diagnostics: shapes.diagnostics().map((d) => `${termToString(d.shape)}: ${d.message}`),
      },
    };
  } catch (err) {
    return { type: 'error', id: msg.id, error: errorMessage(err), inference };
  }
}

function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

self.onmessage = async (ev: MessageEvent<WorkerRequest>) => {
  const msg = ev.data;
  try {
    await runtimeReady;
    if (msg.type === 'parse') {
      const parsed = handleParse(msg.text, msg.format);
      self.postMessage({ type: 'parse-result', id: msg.id, ok: parsed.ok, error: parsed.error });
      return;
    }
    if (msg.type === 'validate') {
      const outcome = handleValidate(msg);
      if ('result' in outcome)
        self.postMessage({ type: 'result', id: msg.id, result: outcome.result });
      else self.postMessage(outcome);
      return;
    }
  } catch (err) {
    self.postMessage({ type: 'error', id: (msg as { id?: number }).id, error: errorMessage(err) });
  }
};
