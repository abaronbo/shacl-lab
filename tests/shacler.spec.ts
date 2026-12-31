import { test, expect, type Page } from '@playwright/test';
import {
  openSession,
  selectEngine,
  setPane,
  waitReady,
  waitValidated,
  waitViolations,
} from './helpers';

// Tests of the shacler engine (the default of a fresh visit). Tests of
// pySHACL-only behaviour live in the other spec files and pin that engine.

const BOOT_SHACLER = 'Loading shacler (~1.5 MB)…';
const BOOT_PYTHON = 'Loading Python runtime (~10 MB, cached after first visit)…';

async function pickExample(page: Page, label: string): Promise<void> {
  // Reset the banner so the wait below sees this example's fresh result even
  // when the previous one produced the same text.
  await page.evaluate(() => {
    document.querySelector('#conforms-banner')!.textContent = 'pending';
  });
  await page.locator('#examples-select').selectOption({ label });
  await waitValidated(page);
}

async function openInferred(page: Page): Promise<void> {
  await page.locator('.tab-button[data-tab="inferred"]').click();
  await expect(page.locator('#tab-inferred')).toBeVisible();
}

const SESSION_SHAPES = `@prefix ex: <http://example.org/> .
@prefix sh: <http://www.w3.org/ns/shacl#> .
ex:S a sh:NodeShape ; sh:targetNode ex:a ;
  sh:property [ sh:path ex:name ; sh:minCount 1 ] ;
  sh:property [ sh:path ex:age ; sh:datatype <http://www.w3.org/2001/XMLSchema#integer> ] .
`;

test('a fresh visit boots shacler and never requests Pyodide or the wheels; switching to pySHACL does', async ({
  page,
  context,
}) => {
  const requests: string[] = [];
  page.on('request', (req) => requests.push(req.url()));

  // Hold each runtime back for a moment so the boot banner can be read.
  await context.route(/\/(shacler_js_bg[^/]*\.wasm|pyodide\.asm\.wasm)$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });

  await page.goto('.');
  await expect(page.locator('#engine-select')).toHaveValue('shacler');
  await expect(page.locator('#boot-banner')).toHaveText(BOOT_SHACLER);
  await waitReady(page);

  await pickExample(page, 'sh:class');
  await expect(page.locator('#conforms-banner')).toHaveText('Does not conform — 1 violation');
  await expect(page.locator('#engine-select')).toHaveValue('shacler');

  expect(
    requests.some((u) => /\.wasm$/.test(u) && u.includes('shacler')),
    'shacler wasm',
  ).toBe(true);
  const python = requests.filter((u) => /\/(pyodide|wheels)\//.test(new URL(u).pathname));
  expect(python, `unexpected requests: ${python.join(', ')}`).toEqual([]);

  await page.locator('#engine-select').selectOption('pyshacl');
  await expect(page.locator('#boot-banner')).toHaveText(BOOT_PYTHON);
  await waitReady(page);
  expect(requests.some((u) => /\/pyodide\/pyodide\.mjs$/.test(u))).toBe(true);
  expect(requests.some((u) => /\/wheels\/pyshacl-[^/]+\.whl$/.test(u))).toBe(true);

  // And back: shacler's worker is still there, so no banner this time.
  await page.locator('#engine-select').selectOption('shacler');
  await expect(page.locator('#boot-banner')).toBeHidden();
  await pickExample(page, 'sh:datatype');
  await expect(page.locator('#conforms-banner')).toHaveText('Does not conform — 2 violations');
});

test('a shacler validation renders result cards; sh:node nests its detail results', async ({
  page,
}) => {
  await page.goto('.');
  await waitReady(page);

  await pickExample(page, 'W3C core example');
  await expect(page.locator('#tab-cards .result-card')).toHaveCount(4);
  const cards = await page.locator('#tab-cards').textContent();
  expect(cards).toContain('http://example.org/ns#Alice');
  expect(cards).toContain('http://www.w3.org/ns/shacl#PatternConstraintComponent');
  // Plain results have no nested block.
  await expect(page.locator('#tab-cards details.result-details')).toHaveCount(0);

  await pickExample(page, 'sh:node');
  await expect(page.locator('#conforms-banner')).toHaveText('Does not conform — 1 violation');
  const details = page.locator('#tab-cards details.result-details');
  await expect(details).toHaveCount(1);
  await expect(details.locator('summary')).toHaveText('1 detail result');
  // The nested result is a card of its own, inside the block.
  await expect(details.locator('.result-card')).toHaveCount(1);
});

test("Text view shows shacler's text report", async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await pickExample(page, 'W3C core example');

  await page.locator('#report-view').selectOption('text');
  await expect(page.locator('#tab-text')).toBeVisible();
  const text = await page.locator('#report-text').textContent();
  expect(text).toContain('Conforms: false (4 results)');
  expect(text).toContain(
    'Violation at <http://example.org/ns#Alice>, path <http://example.org/ns#ssn>',
  );
  expect(text).toContain('component:  sh:PatternConstraintComponent');
});

test('Raw graph view shows the report in each of the four report formats', async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await pickExample(page, 'W3C core example');
  await page.locator('#report-view').selectOption('graph');

  const graph = page.locator('#report-graph');
  await expect(graph).toContainText('a sh:ValidationReport');

  const expected: Record<string, RegExp> = {
    'json-ld': /^\{"@context":.*"http:\/\/www\.w3\.org\/ns\/shacl#ValidationReport"/s,
    nt: /<http:\/\/www\.w3\.org\/ns\/shacl#ValidationReport> \.\n/,
    xml: /^<\?xml[^>]*\?>\s*<rdf:RDF[\s\S]*<sh:ValidationReport /,
    turtle: /^@prefix [\s\S]*a sh:ValidationReport/,
  };
  for (const format of ['json-ld', 'nt', 'xml', 'turtle'] as const) {
    await page.locator('#report-format').selectOption(format);
    await expect(graph, format).toHaveText(expected[format]);
    // The report is the same one the cards show, whatever the syntax.
    await expect(graph, format).toContainText('PatternConstraintComponent');
  }
});

test('Reifiers example: its report is available in JSON-LD', async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await pickExample(page, 'Reifiers');
  await page.locator('#report-view').selectOption('graph');
  await page.locator('#report-format').selectOption('json-ld');

  const graph = page.locator('#report-graph');
  await expect(graph).toHaveText(/^\{"@context":/);
  await expect(graph).toContainText('http://www.w3.org/ns/shacl#ValidationReport');
  await expect(page.locator('#conforms-banner')).toHaveText('Does not conform — 2 violations');
});

test('a report with an RDF 1.2 triple term falls back from JSON-LD to Turtle with an explanation', async ({
  page,
}) => {
  await page.goto('.');
  await waitReady(page);
  await setPane(
    page,
    'shapes',
    `@prefix ex: <http://example.org/> .
@prefix sh: <http://www.w3.org/ns/shacl#> .
ex:S a sh:NodeShape ; sh:targetNode ex:Bob ; sh:property [ sh:path ex:claims ; sh:nodeKind sh:IRI ] .
`,
  );
  await setPane(
    page,
    'data',
    `@prefix ex: <http://example.org/> .
ex:Bob ex:claims <<( ex:a ex:b ex:c )>> .
`,
  );
  await page.locator('#validate-btn').click();
  await waitViolations(page);
  await expect(page.locator('#tab-cards .result-card')).toHaveCount(1);
  await expect(page.locator('#tab-cards')).toContainText('<< http://example.org/a');

  await page.locator('#report-view').selectOption('graph');
  const graph = page.locator('#report-graph');
  await expect(graph).toContainText('a sh:ValidationReport');
  await expect(graph).not.toHaveText(/^# /);

  await page.locator('#report-format').selectOption('json-ld');
  // One comment line says why, then a blank line, then the Turtle report.
  await expect(graph).toHaveText(/^# [^\n]*JSON-LD[^\n]*\n\n@prefix [\s\S]*a sh:ValidationReport/i);
  // The validation itself is not lost.
  await expect(page.locator('#conforms-banner')).toHaveText('Does not conform — 1 violation');
  await expect(page.locator('#run-status')).toBeHidden();

  // N-Triples and RDF/XML cannot hold triple terms either (or can: whichever
  // way, the report must show up).
  for (const format of ['nt', 'xml']) {
    await page.locator('#report-format').selectOption(format);
    await expect(graph, format).toContainText('ValidationReport');
  }
});

test('the Triple and SPARQL rules example lists its inferred triples', async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await pickExample(page, 'Triple and SPARQL rules');
  await openInferred(page);

  await expect(page.locator('#inferred-status')).toHaveText(
    '6 new triples inferred — data graph now has 15 triples in total.',
  );
  const graph = page.locator('#inferred-graph');
  await expect(graph).toContainText('childCount');
  await expect(graph).toContainText('grandchild');
});

test('SPARQL-RL: the Vulnerability exposure example shows the inferred triples', async ({
  page,
}) => {
  await page.goto('.');
  await waitReady(page);
  await pickExample(page, 'Vulnerability exposure');

  await expect(page.locator('#conforms-banner')).toHaveText('Rules evaluated: 19 triples inferred');
  await expect(page.locator('#shapes-title')).toHaveText('Rules');
  await expect(page.locator('#shapes-format')).toHaveValue('sparql-rl');
  // The result lands on the Inferred tab by itself.
  await expect(page.locator('#tab-inferred')).toBeVisible();
  await expect(page.locator('#inferred-status')).toContainText('19 new triples inferred');
  await expect(page.locator('#inferred-graph')).toContainText('criticallyExposed');
  await expect(page.locator('#tab-cards')).toHaveText('');
});

test('SPARQL-RL: a syntax error in the rules pane is reported in the pane', async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await pickExample(page, 'Vulnerability exposure');

  await page.locator('#shapes-editor-host .cm-content').click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.insertText('\nRULE { ?x ?y ');
  await expect(page.locator('#shapes-error')).toBeVisible({ timeout: 20_000 });
  expect(((await page.locator('#shapes-error').textContent()) ?? '').length).toBeGreaterThan(0);
  // The data pane is fine.
  await expect(page.locator('#data-error')).toBeHidden();
  // The last good result stays, marked stale.
  await expect(page.locator('#conforms-banner')).toContainText('stale');
});

test('SPARQL-RL rules selected with pySHACL ask for the shacler engine, and shacler runs them again', async ({
  page,
}) => {
  await page.goto('.');
  await waitReady(page);
  await pickExample(page, 'Vulnerability exposure');
  await expect(page.locator('#conforms-banner')).toHaveText('Rules evaluated: 19 triples inferred');

  await selectEngine(page, 'pyshacl');
  await expect(page.locator('#run-status')).toHaveText(
    'SPARQL-RL rule sets need the shacler engine',
  );
  await expect(page.locator('#shapes-format')).toHaveValue('sparql-rl');
  // pySHACL has no such option to pick: it is gone from the list.
  await expect(page.locator('#shapes-format option[value="sparql-rl"]')).toBeHidden();

  await page.evaluate(() => {
    document.querySelector('#conforms-banner')!.textContent = 'pending';
  });
  await page.locator('#engine-select').selectOption('shacler');
  await page.locator('#validate-btn').click();
  await expect(page.locator('#conforms-banner')).toHaveText('Rules evaluated: 19 triples inferred');
  await expect(page.locator('#run-status')).toBeHidden();
});

test('every data input format works with shacler and gives the same result', async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await setPane(page, 'shapes', SESSION_SHAPES);

  // One graph, five syntaxes: ex:a has a name and an age that is not an integer.
  const graphs: Record<string, string> = {
    turtle: `@prefix ex: <http://example.org/> .
ex:a ex:name "A" ; ex:age "x" .
`,
    nt: `<http://example.org/a> <http://example.org/name> "A" .
<http://example.org/a> <http://example.org/age> "x" .
`,
    // TriG: a named graph, which shacler merges into the data graph.
    trig: `@prefix ex: <http://example.org/> .
ex:g { ex:a ex:name "A" ; ex:age "x" . }
`,
    'json-ld': `{
  "@id": "http://example.org/a",
  "http://example.org/name": "A",
  "http://example.org/age": "x"
}`,
    xml: `<?xml version="1.0"?>
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:ex="http://example.org/">
  <rdf:Description rdf:about="http://example.org/a">
    <ex:name>A</ex:name>
    <ex:age>x</ex:age>
  </rdf:Description>
</rdf:RDF>
`,
  };

  for (const [format, text] of Object.entries(graphs)) {
    await page.locator('#data-format').selectOption(format);
    await setPane(page, 'data', text);
    await page.evaluate(() => {
      document.querySelector('#conforms-banner')!.textContent = 'pending';
    });
    await page.locator('#validate-btn').click();
    await waitValidated(page);
    await expect(page.locator('#data-error'), format).toBeHidden();
    await expect(page.locator('#conforms-banner'), format).toHaveText(
      'Does not conform — 1 violation',
    );
    await expect(page.locator('#tab-cards'), format).toContainText(
      'Value must be a valid literal of datatype xsd:integer',
    );
  }

  // A syntax error is reported against the data pane, in whichever format.
  await page.locator('#data-format').selectOption('xml');
  await setPane(page, 'data', '<rdf:RDF');
  await expect(page.locator('#data-error')).toBeVisible({ timeout: 20_000 });
});

const V1_OPTIONS = {
  inference: 'none',
  advanced: true,
  metaShacl: false,
  allowInfos: false,
  allowWarnings: false,
};

test('a version 1 session file (no engine) opens in pySHACL', async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await expect(page.locator('#engine-select')).toHaveValue('shacler');

  const body = JSON.stringify({
    version: 1,
    shapes: SESSION_SHAPES,
    data: '@prefix ex: <http://example.org/> .\nex:a ex:age "x" .\n',
    shapesFormat: 'turtle',
    dataFormat: 'turtle',
    options: V1_OPTIONS,
  });
  await page.locator('#open-file').setInputFiles({
    name: 'old-session.json',
    mimeType: 'application/json',
    buffer: Buffer.from(body, 'utf8'),
  });
  await expect(page.locator('#share-status')).toHaveText('Session loaded');
  await expect(page.locator('#engine-select')).toHaveValue('pyshacl');
  await expect(page.locator('#settings-pyshacl')).toBeHidden();
  await page.locator('#settings-btn').click();
  await expect(page.locator('#settings-pyshacl')).toBeVisible();

  await waitReady(page);
  await page.keyboard.press('Escape');
  await page.locator('#validate-btn').click();
  await waitViolations(page);
  const options = await page.evaluate(() => (window as any).__lastRunOptions);
  expect(options.engine).toBe('pyshacl');
});

test('a permalink without an engine opens in pySHACL; one with an engine keeps it', async ({
  page,
}) => {
  await page.goto('.');
  const state = {
    shapes: SESSION_SHAPES,
    data: '@prefix ex: <http://example.org/> .\nex:a ex:age "x" .\n',
    shapesFormat: 'turtle',
    dataFormat: 'turtle',
  };

  await openSession(page, { ...state, options: V1_OPTIONS });
  await expect(page.locator('#engine-select')).toHaveValue('pyshacl');
  await page.locator('#validate-btn').click();
  await waitViolations(page);

  await openSession(page, { ...state, options: { ...V1_OPTIONS, engine: 'shacler' } });
  await expect(page.locator('#engine-select')).toHaveValue('shacler');
  await page.locator('#validate-btn').click();
  await waitViolations(page);

  // An engine that does not exist counts as missing.
  await openSession(page, { ...state, options: { ...V1_OPTIONS, engine: 'jena' } });
  await expect(page.locator('#engine-select')).toHaveValue('pyshacl');
});

test('a shacler session file round-trips with its engine and settings', async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await pickExample(page, 'sh:node');
  await expect(page.locator('#engine-select')).toHaveValue('shacler');

  await page.locator('#settings-btn').click();
  await page.locator('#opt-details').uncheck();
  await page.locator('#opt-rule-sets').fill('http://example.org/Counting');
  await page.locator('#opt-rule-sets').blur();
  await page.keyboard.press('Escape');

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#download-btn').click();
  const download = await downloadPromise;
  const chunks: Buffer[] = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk as Buffer);
  const fileBody = Buffer.concat(chunks);
  const parsed = JSON.parse(fileBody.toString('utf8'));
  expect(parsed.version).toBe(2);
  expect(parsed.options.engine).toBe('shacler');
  expect(parsed.options.details).toBe(false);
  expect(parsed.options.ruleSets).toBe('http://example.org/Counting');

  // Clear resets everything to the defaults; the file brings it all back.
  await page.locator('#clear-btn').click();
  await expect(page.locator('#opt-rule-sets')).toHaveValue('');
  await page.locator('#open-file').setInputFiles({
    name: 'shacl-session.json',
    mimeType: 'application/json',
    buffer: fileBody,
  });
  await expect(page.locator('#share-status')).toHaveText('Session loaded');
  await expect(page.locator('#engine-select')).toHaveValue('shacler');
  await page.locator('#settings-btn').click();
  await expect(page.locator('#opt-details')).not.toBeChecked();
  await expect(page.locator('#opt-rule-sets')).toHaveValue('http://example.org/Counting');
  await page.keyboard.press('Escape');

  // No pySHACL was involved at any point.
  await page.locator('#validate-btn').click();
  await expect(page.locator('#conforms-banner')).toHaveText('Does not conform — 1 violation');
  await expect(page.locator('#tab-cards details.result-details')).toHaveCount(0);
});

test('a runaway shacler validation is stopped at the 10 s cap and the app recovers', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto('.');
  await waitReady(page);

  // A SPARQL constraint that joins the same 600 values three times: it would
  // take minutes, on 600 tiny triples.
  await setPane(
    page,
    'shapes',
    `@prefix ex: <http://example.org/> .
@prefix sh: <http://www.w3.org/ns/shacl#> .
ex:S a sh:NodeShape ; sh:targetNode ex:root ; sh:sparql [ sh:select """
PREFIX ex: <http://example.org/>
SELECT $this WHERE { ?a ex:v ?x . ?b ex:v ?y . ?c ex:v ?z . FILTER(?x + ?y + ?z = -1) }""" ] .
`,
  );
  const lines = ['@prefix ex: <http://example.org/> .', 'ex:root ex:v 0 .'];
  for (let i = 1; i <= 600; i++) lines.push(`ex:n${i} ex:v ${i} .`);
  await setPane(page, 'data', lines.join('\n') + '\n');
  await page.locator('#validate-btn').click();

  await expect(page.locator('#run-status')).toHaveText(
    'validation exceeded the time limit and was stopped',
    { timeout: 30_000 },
  );

  // The stuck worker was replaced: the engine validates again, no reload.
  await pickExample(page, 'sh:datatype');
  await expect(page.locator('#conforms-banner')).toHaveText('Does not conform — 2 violations');
  await expect(page.locator('#run-status')).toBeHidden();
});

test('unchecking details removes the nested detail results', async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await pickExample(page, 'sh:node');
  await expect(page.locator('#tab-cards details.result-details')).toHaveCount(1);

  await page.locator('#settings-btn').click();
  await expect(page.locator('#settings-shacler')).toBeVisible();
  await page.evaluate(() => {
    document.querySelector('#conforms-banner')!.textContent = 'pending';
  });
  await page.locator('#opt-details').uncheck();
  await waitValidated(page);
  await expect(page.locator('#conforms-banner')).toHaveText('Does not conform — 1 violation');
  await expect(page.locator('#tab-cards details.result-details')).toHaveCount(0);
  await expect(page.locator('#tab-cards .result-card')).toHaveCount(1);

  await page.locator('#opt-details').check();
  await expect(page.locator('#tab-cards details.result-details')).toHaveCount(1);
});

test('the rule sets setting restricts which rules run', async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await setPane(
    page,
    'shapes',
    `@prefix ex: <http://example.org/> .
@prefix sh: <http://www.w3.org/ns/shacl#> .
@prefix shnex: <http://www.w3.org/ns/shacl-node-expr#> .
ex: a sh:ShapesGraph ; sh:declare [ sh:prefix "ex" ; sh:namespace "http://example.org/" ] .
ex:PersonRules a sh:NodeShape ; sh:targetClass ex:Person ; sh:rule ex:Count, ex:Named .
ex:Count a sh:TripleRule ; sh:predicate ex:addresses ;
  sh:object [ shnex:count [ shnex:pathValues ex:address ] ] .
ex:Named a sh:SPARQLRule ;
  sh:construct "CONSTRUCT { $this ex:label ?name } WHERE { $this ex:name ?name }" .
ex:Counting a sh:RuleSet ; sh:hasRule ex:Count .
ex:Labelling a sh:RuleSet ; sh:hasRule ex:Named .
`,
  );
  await setPane(
    page,
    'data',
    `@prefix ex: <http://example.org/> .
ex:a a ex:Person ; ex:name "A" ; ex:address ex:x .
`,
  );
  await page.locator('#validate-btn').click();
  await waitValidated(page);
  await openInferred(page);
  await expect(page.locator('#inferred-status')).toContainText('2 new triples inferred');

  await page.locator('#settings-btn').click();
  await page.locator('#opt-rule-sets').fill('http://example.org/Counting');
  await page.locator('#opt-rule-sets').blur();
  await expect(page.locator('#inferred-status')).toContainText('1 new triple inferred');
  await expect(page.locator('#inferred-graph')).toContainText('addresses');
  await expect(page.locator('#inferred-graph')).not.toContainText('label');

  await page.locator('#opt-rule-sets').fill('http://example.org/Labelling');
  await page.locator('#opt-rule-sets').blur();
  await expect(page.locator('#inferred-graph')).toContainText('label');
  await expect(page.locator('#inferred-graph')).not.toContainText('addresses');

  // Empty again: all the rules.
  await page.locator('#opt-rule-sets').fill('');
  await page.locator('#opt-rule-sets').blur();
  await expect(page.locator('#inferred-status')).toContainText('2 new triples inferred');
});

// Relative IRIs resolve against the same base in both engines, so a JSON-LD
// "@id" without a scheme is not silently dropped and `<a>` parses in Turtle.
for (const engine of ['shacler', 'pyshacl'] as const) {
  test(`relative IRIs resolve against the shared base (${engine})`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('.');
    await waitReady(page);
    await selectEngine(page, engine);
    await setPane(
      page,
      'shapes',
      `@prefix sh: <http://www.w3.org/ns/shacl#> .
@prefix ex: <http://e/> .
ex:PersonShape a sh:NodeShape ; sh:targetClass ex:Person ;
  sh:property [ sh:path ex:name ; sh:minCount 1 ] .
`,
    );
    await page.locator('#data-format').selectOption('json-ld');
    await setPane(page, 'data', '{"@context":{"ex":"http://e/"},"@id":"alice","@type":"ex:Person"}');
    await page.locator('#validate-btn').click();
    await waitViolations(page);
    await expect(page.locator('#conforms-banner')).toContainText('1 violation');
    await expect(page.locator('#tab-cards')).toContainText('https://shacl-lab.invalid/alice');

    await page.locator('#data-format').selectOption('turtle');
    await setPane(page, 'data', '<alice> a <http://e/Person> .');
    await page.locator('#validate-btn').click();
    await expect(page.locator('#data-error')).toBeHidden();
    await waitViolations(page);
    await expect(page.locator('#tab-cards')).toContainText('https://shacl-lab.invalid/alice');
  });
}

test('switching the engine on an empty canvas does not run a validation', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('.');
  await waitReady(page);
  await selectEngine(page, 'pyshacl');
  await page.waitForTimeout(1000);
  await expect(page.locator('#conforms-banner')).toHaveText('Not yet validated.');
});
