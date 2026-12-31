import { test, expect, type Page } from '@playwright/test';

async function waitReady(page: Page): Promise<void> {
  await page.waitForSelector('#boot-banner[hidden]', { timeout: 60_000, state: 'attached' });
}

async function useEngine(page: Page, engine: 'pyshacl' | 'shacler'): Promise<void> {
  await page.locator('#engine-select').selectOption(engine);
}

async function waitViolations(page: Page): Promise<void> {
  await page.waitForFunction(
    () => document.querySelector('#conforms-banner')?.textContent?.includes('Does not conform'),
    undefined,
    { timeout: 20_000 },
  );
}

test('SPARQL constraint violations link to the SHACL 1.2 SPARQL spec', async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await useEngine(page, 'pyshacl');
  await page.locator('#examples-select').selectOption({ label: 'sh:sparql constraint' });
  await waitViolations(page);

  const link = page.locator('#tab-cards a.spec-link').first();
  await expect(link).toHaveAttribute(
    'href',
    'https://www.w3.org/TR/shacl12-sparql/#sparql-constraints',
  );
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noreferrer noopener');
});

test('core constraint violations link to the SHACL 1.2 Core spec', async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await useEngine(page, 'pyshacl');
  await page.locator('#examples-select').selectOption({ label: 'sh:SPARQLRule' });
  await waitViolations(page);

  const link = page.locator('#tab-cards a.spec-link').first();
  await expect(link).toHaveAttribute(
    'href',
    'https://www.w3.org/TR/shacl12-core/#HasValueConstraintComponent',
  );
});

test('an unknown constraint component gets no link', async ({ page }) => {
  await page.goto('.');
  await waitReady(page);
  await useEngine(page, 'pyshacl');

  // A custom SPARQL-based constraint component: its IRI is user-defined, so
  // it must render as plain text, never as a link.
  const shapes = page.locator('#shapes-editor-host .cm-content');
  await shapes.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type(
    '@prefix sh: <http://www.w3.org/ns/shacl#> . ' +
      '@prefix ex: <http://example.org/> . ' +
      'ex:MyComponent a sh:ConstraintComponent ; ' +
      'sh:parameter ex:MyParam ; ' +
      'sh:nodeValidator ex:MyValidator . ' +
      'ex:MyParam sh:path ex:myParam . ' +
      'ex:MyValidator a sh:SPARQLSelectValidator ; ' +
      'sh:select "SELECT $this WHERE { $this a ex:Person }" . ' +
      'ex:S a sh:NodeShape ; sh:targetClass ex:Person ; ex:myParam true .',
  );
  const data = page.locator('#data-editor-host .cm-content');
  await data.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('@prefix ex: <http://example.org/> . ex:Alice a ex:Person .');
  await waitViolations(page);

  const cards = await page.locator('#tab-cards').textContent();
  expect(cards).toContain('Alice');
  await expect(page.locator('#tab-cards a.spec-link')).toHaveCount(0);
});

// The SHACL 1.2 components that only shacler reports. Each example below
// violates every component listed for it, and each must link to the section
// that defines the component: Core for the new Core 1.2 constraints, the
// Node Expressions spec for the expression ones, SPARQL for sh:sparql.
const CORE = 'https://www.w3.org/TR/shacl12-core/';
const NODE_EXPR = 'https://www.w3.org/TR/shacl12-node-expr/';
const SHACLER_LINKS: Array<[label: string, hrefs: string[]]> = [
  ['sh:sparql constraint', ['https://www.w3.org/TR/shacl12-sparql/#sparql-constraints']],
  ['Reifiers', [`${CORE}#ReifierShapeConstraintComponent`]],
  [
    'List constraints',
    [
      `${CORE}#MinListLengthConstraintComponent`,
      `${CORE}#UniqueMembersConstraintComponent`,
      `${CORE}#MemberShapeConstraintComponent`,
    ],
  ],
  [
    'Value conditions',
    [
      `${CORE}#SingleLineConstraintComponent`,
      `${CORE}#RootClassConstraintComponent`,
      `${CORE}#SubsetOfConstraintComponent`,
      `${CORE}#SomeValueConstraintComponent`,
    ],
  ],
  ['sh:uniqueValuesFor', [`${CORE}#UniqueValuesForConstraintComponent`]],
  ['sh:expression', [`${NODE_EXPR}#ExpressionConstraintComponent`]],
  ['sh:nodeByExpression', [`${NODE_EXPR}#NodeByExpressionConstraintComponent`]],
];

for (const [label, hrefs] of SHACLER_LINKS) {
  test(`shacler: ${label} violations link to the spec sections`, async ({ page }) => {
    await page.goto('.');
    await waitReady(page);
    await useEngine(page, 'shacler');
    await page.locator('#examples-select').selectOption({ label });
    await waitViolations(page);

    for (const href of hrefs) {
      const link = page.locator(`#tab-cards a.spec-link[href="${href}"]`).first();
      await expect(link, href).toBeAttached();
      await expect(link, href).toHaveAttribute('target', '_blank');
      await expect(link, href).toHaveAttribute('rel', 'noreferrer noopener');
    }
  });
}
