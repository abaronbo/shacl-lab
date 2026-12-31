// Messages exchanged between the UI thread and the validation workers. Both
// engine workers (worker-pyshacl.ts, worker-shacler.ts) speak exactly this
// protocol, so the client and the runner never care which one they talk to.
import type { Options } from './options';

// Both engines resolve relative IRIs in the editors against this base, so a
// document with `<a>` or a JSON-LD `"@id": "alice"` means the same thing in
// each. The .invalid TLD makes clear that it names no real resource.
export const BASE_IRI = 'https://shacl-lab.invalid/';

export type ValidateRequest = {
  type: 'validate';
  id: number;
  data: string;
  dataFormat: string;
  shapes: string;
  // 'sparql-rl' (shacler only) means `shapes` holds a SPARQL-RL rule set.
  shapesFormat: string;
  reportFormat: string;
  options: Options;
};

export type ParseRequest = {
  type: 'parse';
  id: number;
  text: string;
  format: string;
};

export type WorkerRequest = ValidateRequest | ParseRequest;

export type InferenceResult =
  | { inferredCount: number; totalCount: number; inferredGraph: string }
  | { error: string };

export type ResultItem = {
  // Full IRI (e.g. http://www.w3.org/ns/shacl#Violation).
  severity: string | null;
  focusNode: string | null;
  resultPath: string | null;
  message: string | null;
  sourceShape: string | null;
  sourceConstraintComponent: string | null;
  value: string | null;
  // The constraint that produced the result (sh:sourceConstraint), when the
  // engine reports one. shacler only.
  sourceConstraint?: string | null;
  // The engine generated `message` because the shape declares none.
  generatedMessage?: boolean;
  // Nested results (sh:detail).
  details?: ResultItem[];
};

export type ValidationResult = {
  conforms: boolean;
  results: ResultItem[];
  text: string;
  reportGraph: string;
  // SHACL-AF rule materialization runs alongside every validation; a broken
  // rule must not take the validation report down with it, hence the error arm.
  inference: InferenceResult;
  // Shapes the engine cannot use, one human-readable line each. shacler only.
  diagnostics?: string[];
  // 'rules' marks a SPARQL-RL run: no report, only inferred triples.
  // Absent means 'validate'.
  mode?: 'validate' | 'rules';
};

export type ParseReply = {
  type: 'parse-result';
  id: number;
  ok: boolean;
  error: string | null;
};
