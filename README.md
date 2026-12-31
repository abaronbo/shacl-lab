# SHACL Lab

A SHACL playground that runs in the browser. Write shapes on the left, data on the right, and get a validation report as you type. Two engines are available, both running locally in the page:

- [shacler](https://github.com/abaronbo/shacler), a SHACL 1.2 engine written in Rust and compiled to WebAssembly (the default)
- [pySHACL](https://github.com/RDFLib/pySHACL) with [rdflib](https://github.com/RDFLib/rdflib), running on [Pyodide](https://pyodide.org/)

Try it: **https://abaronbo.github.io/shacl-lab/**

## Features

- Engine selector in the toolbar. Only the selected engine is loaded: shacler is about 1.5 MB, Pyodide with pySHACL about 10 MB, and both are cached after the first visit
- Two editors with syntax highlighting, each accepting turtle, json-ld, nt, xml or trig
- Validation runs automatically on edit, or on demand with the Validate button
- With shacler, the SHACL 1.2 drafts: Core (including triple terms and reifiers, list constraints, sh:targetWhere and the other new constraints), SHACL-SPARQL, node expressions, inference rules (sh:TripleRule, sh:SPARQLRule, rule templates, sh:entailment) and SPARQL-RL
- SPARQL-RL rule sets: pick `SPARQL-RL` as the format of the shapes pane (shacler only) and the pane becomes a rules editor; the inferred triples show up in the Inferred triples tab
- With pySHACL, SHACL-SPARQL and SHACL-AF as pySHACL implements them: SPARQL constraints, SPARQL-based targets (sh:SPARQLTarget, sh:SPARQLTargetType), SHACL rules, SPARQL-based constraint components and SHACL functions (sh:SPARQLFunction)
- Every validation also runs the rules from the shapes graph; the derived triples show up in the Inferred triples tab with a count
- Validation report shown as result cards, the engine's human readable text, or the raw report graph (turtle, json-ld, nt or xml)
- With shacler, results that explain other results (sh:detail) are nested inside their card, and shapes that cannot be used are listed above the results
- Each result card links its constraint to the section of the SHACL 1.2 specs ([Core](https://www.w3.org/TR/shacl12-core/), [SPARQL](https://www.w3.org/TR/shacl12-sparql/), [node expressions](https://www.w3.org/TR/shacl12-node-expr/)) that defines it
- Clicking a result card highlights the focus node in the data editor and the source shape in the shapes editor
- 35 built-in examples, mostly taken from the specs: the core constraint families and the SPARQL features for both engines, plus SHACL 1.2 Core, node expressions, inference rules and SPARQL-RL for shacler. An example that needs the other engine switches to it
- Share button that packs the whole session (editors, formats, engine, settings) into the URL, so a link reproduces it exactly. Links made before shacler was added still open in pySHACL
- Download and Open buttons that save the same session as a JSON file and load it back, for sessions too large to fit in a link
- Parse errors are reported per pane without losing the last good report
- Runaway validations are killed after 10 seconds and the app keeps working

Both engines resolve relative IRIs in the editors against `https://shacl-lab.invalid/`.

## Settings

Shared by both engines:

- **allow_infos**: results with severity sh:Info do not make the report non-conforming.
- **allow_warnings**: same, but also for sh:Warning.

pySHACL settings map directly to pySHACL options, so the [pySHACL docs](https://github.com/RDFLib/pySHACL#full-cli-usage) apply:

- **inference**: run rdflib inferencing on the data graph before validation. `none` (default), `rdfs`, `owlrl` or `both`.
- **advanced**: enables SHACL Advanced Features such as SPARQL-based targets and SHACL rules during validation. On by default. The Inferred triples tab always applies the rules, regardless of this setting.
- **meta_shacl**: validates the shapes graph itself against the SHACL-SHACL shapes first, to catch mistakes in the shapes.

shacler settings map to the options of its JavaScript package:

- **details**: explain results with nested results (sh:detail). On by default.
- **default messages**: generate a message for results whose shape declares none. On by default.
- **subclassOf in shapes graph**: also read rdfs:subClassOf triples from the shapes graph.
- **rule sets**: IRIs of the sh:RuleSet nodes to execute for the Inferred triples tab. Empty runs all rules. Validation of a shapes graph with `sh:entailment sh:RulesEntailment` always runs all of them.

shacler executes rules before validation only when the shapes graph asks for it with `sh:entailment sh:RulesEntailment`, as SHACL 1.2 specifies. SHACL-AF features that SHACL 1.2 dropped (SPARQL-based targets, sh:SPARQLFunction, sh:this in triple rules) work with pySHACL only.

## Running locally

```
npm install
npm run dev
```

`npm test` runs the Playwright suite.

The shacler build is vendored in `src/vendor/shacler/` and pinned in `shacler-manifest.json` (version, commit and SHA-256 of each file), so building the site needs no Rust. To update it from a checkout of shacler (by default `~/Documents/SmartLab/shacl-rs`, or set `SHACLER_DIR`), with Rust and wasm-pack installed:

```
npm run build-shacler
```

## License

[MIT](LICENSE)
