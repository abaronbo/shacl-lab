import { test, expect, type Page } from '@playwright/test';

async function waitReady(page: Page): Promise<void> {
  await page.waitForSelector('#boot-banner[hidden]', { timeout: 60_000, state: 'attached' });
}

type Engine = 'pyshacl' | 'shacler';

const NC = 'Does not conform';

// One row per (example, engine) pair, in the order of the example dropdown.
// pySHACL outcomes were verified against pySHACL 0.40.1 through the real app,
// shacler ones against the shacler CLI (validate / infer) on the same inputs.
// A violation count is the number of top-level results of the report.
const EXPECTED: Array<[label: string, engine: Engine, banner: string]> = [
  ['W3C core example', 'pyshacl', `${NC} — 4 violations`],
  ['W3C core example', 'shacler', `${NC} — 4 violations`],
  ['sh:class', 'pyshacl', `${NC} — 1 violation`],
  ['sh:class', 'shacler', `${NC} — 1 violation`],
  ['sh:datatype', 'pyshacl', `${NC} — 2 violations`],
  ['sh:datatype', 'shacler', `${NC} — 2 violations`],
  ['sh:nodeKind', 'pyshacl', `${NC} — 1 violation`],
  ['sh:nodeKind', 'shacler', `${NC} — 1 violation`],
  ['Cardinality', 'pyshacl', `${NC} — 1 violation`],
  ['Cardinality', 'shacler', `${NC} — 1 violation`],
  // Ted's uncomparable string age fails both minInclusive and maxInclusive.
  ['Value ranges', 'pyshacl', `${NC} — 3 violations`],
  ['Value ranges', 'shacler', `${NC} — 3 violations`],
  ['String length and sh:pattern', 'pyshacl', `${NC} — 2 violations`],
  ['String length and sh:pattern', 'shacler', `${NC} — 2 violations`],
  ['Language tags', 'pyshacl', `${NC} — 4 violations`],
  ['Language tags', 'shacler', `${NC} — 4 violations`],
  ['Property pairs', 'pyshacl', `${NC} — 1 violation`],
  ['Property pairs', 'shacler', `${NC} — 1 violation`],
  ['Logical operators', 'pyshacl', `${NC} — 3 violations`],
  ['Logical operators', 'shacler', `${NC} — 3 violations`],
  // pySHACL lists the sh:node failure plus a nested detail result at the top
  // level; shacler counts only the top-level result and keeps the nested one
  // as a detail of it.
  ['sh:node', 'pyshacl', `${NC} — 2 violations`],
  ['sh:node', 'shacler', `${NC} — 1 violation`],
  ['Qualified cardinality', 'pyshacl', 'Conforms'],
  ['Qualified cardinality', 'shacler', 'Conforms'],
  ['Closed shapes', 'pyshacl', `${NC} — 1 violation`],
  ['Closed shapes', 'shacler', `${NC} — 1 violation`],
  ['sh:hasValue and sh:in', 'pyshacl', 'Conforms'],
  ['sh:hasValue and sh:in', 'shacler', 'Conforms'],
  ['Severities', 'pyshacl', `${NC} — 2 violations`],
  ['Severities', 'shacler', `${NC} — 2 violations`],
  ['Property paths', 'pyshacl', `${NC} — 1 violation`],
  ['Property paths', 'shacler', `${NC} — 1 violation`],
  ['sh:sparql constraint', 'pyshacl', `${NC} — 1 violation`],
  ['sh:sparql constraint', 'shacler', `${NC} — 1 violation`],
  ['SPARQL constraint component', 'pyshacl', `${NC} — 1 violation`],
  ['SPARQL constraint component', 'shacler', `${NC} — 1 violation`],
  ['sh:sparql with aggregation', 'shacler', `${NC} — 1 violation`],
  // The SHACL-AF triple rule and SPARQL function are pySHACL features: shacler
  // reads sh:this literally and has no sh:SPARQLFunction (SHACL 1.2 uses node
  // expression functions), and SPARQL-based targets (sh:target) are not
  // implemented in shacler either.
  ['sh:TripleRule', 'pyshacl', 'Conforms'],
  ['sh:SPARQLFunction', 'pyshacl', 'Conforms'],
  ['SPARQL-based target', 'pyshacl', `${NC} — 1 violation`],
  // pySHACL (advanced) always runs the rules; shacler runs them because the
  // example's shapes graph says sh:entailment sh:RulesEntailment.
  ['sh:SPARQLRule', 'pyshacl', `${NC} — 1 violation`],
  ['sh:SPARQLRule', 'shacler', `${NC} — 1 violation`],
  // SHACL 1.2 features: shacler only.
  ['Reifiers', 'shacler', `${NC} — 2 violations`],
  ['List constraints', 'shacler', `${NC} — 3 violations`],
  ['Value conditions', 'shacler', `${NC} — 4 violations`],
  ['sh:targetWhere', 'shacler', `${NC} — 1 violation`],
  ['sh:uniqueValuesFor', 'shacler', `${NC} — 3 violations`],
  ['sh:values', 'shacler', `${NC} — 2 violations`],
  ['Computed targets', 'shacler', `${NC} — 1 violation`],
  ['sh:expression', 'shacler', `${NC} — 1 violation`],
  ['sh:nodeByExpression', 'shacler', `${NC} — 2 violations`],
  ['Triple and SPARQL rules', 'shacler', `${NC} — 1 violation`],
  ['sh:SPARQLRuleTemplate', 'shacler', `${NC} — 1 violation`],
  // A SPARQL-RL rule set has no report: the banner counts inferred triples.
  ['Vulnerability exposure', 'shacler', 'Rules evaluated: 19 triples inferred'],
];

const GROUPS = [
  'Getting started',
  'Core constraints',
  'SPARQL-based',
  'SHACL 1.2 Core',
  'Node expressions',
  'Inference rules',
  'SPARQL-RL',
];

test('every example runs to its documented outcome on each of its engines', async ({ page }) => {
  test.setTimeout(480_000);
  await page.goto('.');
  await waitReady(page);

  // The dropdown lists every example once (whatever the engine), grouped.
  const labels = await page.$$eval('#examples-select option', (options) =>
    options.map((o) => o.textContent?.trim()).filter((t) => t && !t.startsWith('—')),
  );
  expect(labels).toEqual([...new Set(EXPECTED.map(([label]) => label))]);
  const groups = await page.$$eval('#examples-select optgroup', (gs) =>
    gs.map((g) => g.label),
  );
  expect(groups).toEqual(GROUPS);

  // Run the pySHACL rows first, then the shacler ones, so the engine is
  // switched only once. Selecting an example keeps the current engine when the
  // example supports it, so no row below triggers an automatic switch.
  for (const engine of ['pyshacl', 'shacler'] as const) {
    // Clear first, so the run that the switch itself starts has nothing to
    // validate and cannot leave a result that looks like the example's.
    await page.locator('#clear-btn').click();
    await page.locator('#engine-select').selectOption(engine);

    for (const [label, rowEngine, banner] of EXPECTED) {
      if (rowEngine !== engine) continue;
      const row = `${label} (${engine})`;
      // Reset the banner so the wait below detects this example's fresh result
      // even when two consecutive examples produce identical banner text.
      await page.evaluate(() => {
        document.querySelector('#conforms-banner')!.textContent = 'pending';
      });
      await page.locator('#examples-select').selectOption({ label });
      await page.waitForFunction(
        () => /conform|Rules evaluated/i.test(document.querySelector('#conforms-banner')?.textContent ?? ''),
        undefined,
        { timeout: 30_000 },
      );
      await expect(page.locator('#conforms-banner'), row).toHaveText(banner);
      await expect(page.locator('#engine-select'), row).toHaveValue(engine);
      await expect(page.locator('#run-status'), row).toBeHidden();
      await expect(page.locator('#example-desc'), row).toBeVisible();
      await expect(page.locator('#example-desc'), row).not.toHaveText('');
    }
  }
});
