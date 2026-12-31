/* tslint:disable */
/* eslint-disable */

/** An RDF term. */
export type Term =
| { type: "iri"; value: string }
| { type: "bnode"; value: string }
| { type: "literal"; value: string; datatype: string; language?: string; direction?: "ltr" | "rtl" }
| { type: "triple"; subject: Term; predicate: Term; object: Term };

export type Severity = "violation" | "warning" | "info";
/**
 * An RDF syntax. "trig" is read into one graph: the default graph and all
 * named graphs are merged. JSON-LD documents cannot load remote contexts:
 * one that needs a remote @context is a syntax error.
 */
export type Format = "turtle" | "ntriples" | "trig" | "jsonld" | "rdfxml";

export interface ShapesOptions {
    /** Syntax of the shapes text. Default: "turtle". */
    format?: Format;
    /** Base IRI for relative IRIs in the shapes text. */
    baseIri?: string;
}

export interface ValidateOptions {
    /** Syntax of the data text. Default: "turtle". */
    dataFormat?: Format;
    /** Base IRI for relative IRIs in the data text. */
    dataBaseIri?: string;
    /** Severities that are reported but do not make the data non-conforming. */
    allowSeverity?: Severity[];
    /** The exact set of severity IRIs that make data non-conforming. Overrides allowSeverity. */
    conformanceDisallows?: string[];
    /** Also read rdfs:subClassOf triples from the shapes graph. Default: false. */
    subclassOfInShapesGraph?: boolean;
    /** Explain results with nested results (sh:detail). Default: true. */
    details?: boolean;
    /** Generate a message for results whose shape declares none. Default: true. */
    defaultMessages?: boolean;
    /** How deeply shapes may nest before validation fails. Default: 256. */
    maxDepth?: number;
    /** How often the rules of a layer may be executed while they still infer triples. Default: 1000. */
    maxRuleIterations?: number;
    /** How many triples rules may infer. Default: 1000000. */
    maxInferredTriples?: number;
    /** Syntax of the `output` field of the report. Default: "turtle". */
    outputFormat?: Format;
}

export interface InferOptions {
    /** Syntax of the data text. Default: "turtle". */
    dataFormat?: Format;
    /** Base IRI for relative IRIs in the data text. */
    dataBaseIri?: string;
    /** IRIs of the rule sets (sh:RuleSet) to execute, with the rule sets they include. Default: all rules of the shapes graph. */
    ruleSets?: string[];
    /** Also read rdfs:subClassOf triples from the shapes graph. Default: false. */
    subclassOfInShapesGraph?: boolean;
    /** How deeply shapes may nest before the execution fails. Default: 256. */
    maxDepth?: number;
    /** How often the rules of a layer may be executed while they still infer triples. Default: 1000. */
    maxRuleIterations?: number;
    /** How many triples rules may infer. Default: 1000000. */
    maxInferredTriples?: number;
    /** Syntax of the `output` field of the result. Default: "turtle". */
    outputFormat?: Format;
}

/** Options of the one-call `infer` function. */
export interface InferTextOptions extends InferOptions {
    /** Syntax of the shapes text. Default: "turtle". */
    shapesFormat?: Format;
    /** Base IRI for relative IRIs in the shapes text. */
    shapesBaseIri?: string;
}

export interface RuleSetOptions {
    /** Base IRI for relative IRIs in the rule set, until it declares one with BASE. */
    baseIri?: string;
}

export interface RuleSetInferOptions {
    /** Syntax of the data text. Default: "turtle". */
    dataFormat?: Format;
    /** Base IRI for relative IRIs in the data text. */
    dataBaseIri?: string;
    /** How many triples rules may infer. Default: 1000000. */
    maxInferredTriples?: number;
    /** Syntax of the `output` field of the result. Default: "turtle". */
    outputFormat?: Format;
}

/** Options of the one-call `inferRules` function. */
export interface RuleSetInferTextOptions extends RuleSetInferOptions {
    /** Base IRI for relative IRIs in the rule set, until it declares one with BASE. */
    rulesBaseIri?: string;
}

export interface Triple {
    subject: Term;
    predicate: Term;
    object: Term;
}

/** What the rules of a shapes graph, or a SPARQL-RL rule set, infer from a data graph. */
export interface Inferred {
    /** The inferred triples: those the rules produce that the data graph does not have. */
    triples: Triple[];
    /** The same triples as Turtle. */
    turtle: string;
    /** The same triples in the syntax of the `outputFormat` option (Turtle by default). */
    output: string;
}

/** Options of the one-call `validate` function. */
export interface ValidateTextOptions extends ValidateOptions {
    /** Syntax of the shapes text. Default: "turtle". */
    shapesFormat?: Format;
    /** Base IRI for relative IRIs in the shapes text. */
    shapesBaseIri?: string;
}

export interface ValidationResult {
    focusNode: Term;
    /** The path as a SPARQL property path, or null. */
    resultPath: string | null;
    value: Term | null;
    /** Severity IRI, e.g. "http://www.w3.org/ns/shacl#Violation". */
    severity: string;
    /** Constraint component IRI. */
    sourceConstraintComponent: string;
    /** The `sh:sparql` constraint or `sh:expression` that produced the result, the shape that `sh:nodeByExpression` computed, or null. */
    sourceConstraint: Term | null;
    sourceShape: Term;
    messages: { value: string; language?: string }[];
    /** True if the message was generated because the shape declares none. */
    generatedMessage: boolean;
    /** Results that explain this one. */
    details: ValidationResult[];
}

export interface ValidationReport {
    conforms: boolean;
    /** The severities that break conformance, or null for the default set. */
    conformanceDisallows: string[] | null;
    results: ValidationResult[];
    /** The report as Turtle, in the SHACL validation report vocabulary. */
    turtle: string;
    /** The report graph in the syntax of the `outputFormat` option (Turtle by default). */
    output: string;
    /** The report as a readable summary, one block per result. */
    text: string;
}

/** The result of `checkSyntax`. */
export interface SyntaxCheck {
    /** The number of triples of the parsed graph. */
    triples: number;
}

/** A shape that cannot be used for validation. */
export interface Diagnostic {
    shape: Term;
    message: string;
    /** True if the shape needs a feature that is not implemented; false if it breaks a syntax rule. */
    unsupported: boolean;
}

/**
 * Errors thrown by this module are `Error` objects with:
 * - `name`: "ShaclParseError" (with `source`: "data" | "shapes" | "rules",
 *   except from `checkSyntax`, which sets none) for a syntax error in the
 *   input, or "ShaclFailure" when validation or the execution of rules could
 *   not be carried out, or when the result cannot be written in the
 *   requested `outputFormat` (kind "unsupported": JSON-LD cannot hold RDF 1.2
 *   triple terms);
 * - `kind`: "parse", "illFormedShapesGraph", "unsupportedRecursion",
 *   "resourceLimit", "nodeExpression", "sparql", "rule" or "unsupported".
 *
 * A SPARQL-RL rule set with a rule that is not well-formed, or with rules
 * that cannot be stratified, is a "ShaclFailure" of kind "rule".
 */
export interface ShaclError extends Error {
    kind: string;
    source?: "data" | "shapes" | "rules";
}



/**
 * A SPARQL-RL rule set. Parse once, then evaluate it on any number of data
 * graphs with [`RuleSet::infer`].
 */
export class RuleSet {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Evaluates the rule set on a data graph and returns the inferred
     * triples. Throws a `ShaclParseError` for invalid data and a
     * `ShaclFailure` if the rules cannot be evaluated.
     */
    infer(data: string, options: RuleSetInferOptions | null | undefined): Inferred;
    /**
     * Parses a SPARQL-RL document and prepares it for evaluation. Throws a
     * `ShaclParseError` for a syntax error, and a `ShaclFailure` if a rule
     * is not well-formed, the rules cannot be stratified, or the document
     * has `IMPORTS`.
     */
    constructor(text: string, options: RuleSetOptions | null | undefined);
    /**
     * The number of rules.
     */
    readonly size: number;
}

/**
 * A compiled shapes graph. Compile once, then validate any number of data
 * graphs with [`Shapes::validate`].
 */
export class Shapes {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Shapes that cannot be used for validation, and why.
     */
    diagnostics(): Diagnostic[];
    /**
     * Executes the inference rules of the shapes graph on a data graph and
     * returns the inferred triples. Throws a `ShaclParseError` for invalid
     * data and a `ShaclFailure` if the rules cannot be executed.
     */
    infer(data: string, options: InferOptions | null | undefined): Inferred;
    /**
     * Parses and compiles a shapes graph. Throws a `ShaclParseError` if the
     * text is not valid.
     */
    constructor(text: string, options: ShapesOptions | null | undefined);
    /**
     * Validates a data graph. Throws a `ShaclParseError` for invalid data
     * and a `ShaclFailure` if validation cannot be carried out.
     */
    validate(data: string, options: ValidateOptions | null | undefined): ValidationReport;
    /**
     * The number of shapes found.
     */
    readonly size: number;
}

/**
 * Parses a text in the given format and returns the number of triples.
 * Throws a `ShaclParseError` (with no `source`) if the text is not valid.
 */
export function checkSyntax(text: string, format: Format | null | undefined, baseIri: string | null | undefined): SyntaxCheck;

/**
 * Executes the inference rules of a shapes graph on a data graph, both
 * given as text, and returns the inferred triples.
 */
export function infer(data: string, shapes: string, options: InferTextOptions | null | undefined): Inferred;

/**
 * Evaluates a SPARQL-RL rule set on a data graph, both given as text, and
 * returns the inferred triples.
 */
export function inferRules(data: string, rules: string, options: RuleSetInferTextOptions | null | undefined): Inferred;

/**
 * Validates data against shapes, both given as text.
 */
export function validate(data: string, shapes: string, options: ValidateTextOptions | null | undefined): ValidationReport;

/**
 * The version of the engine.
 */
export function version(): string;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_ruleset_free: (a: number, b: number) => void;
    readonly __wbg_shapes_free: (a: number, b: number) => void;
    readonly checkSyntax: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly infer: (a: number, b: number, c: number, d: number, e: any) => [number, number, number];
    readonly inferRules: (a: number, b: number, c: number, d: number, e: any) => [number, number, number];
    readonly ruleset_infer: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly ruleset_new: (a: number, b: number, c: any) => [number, number, number];
    readonly ruleset_size: (a: number) => number;
    readonly shapes_diagnostics: (a: number) => [number, number, number];
    readonly shapes_infer: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly shapes_new: (a: number, b: number, c: any) => [number, number, number];
    readonly shapes_size: (a: number) => number;
    readonly shapes_validate: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly validate: (a: number, b: number, c: number, d: number, e: any) => [number, number, number];
    readonly version: () => [number, number];
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
