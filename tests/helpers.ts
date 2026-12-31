import { type Page } from '@playwright/test';

export type EngineName = 'pyshacl' | 'shacler';

export async function waitReady(page: Page): Promise<void> {
  await page.waitForSelector('#boot-banner[hidden]', { timeout: 60_000, state: 'attached' });
}

// Picks the engine in the toolbar and waits for its runtime: switching starts
// the engine's worker, whose boot banner stays up until it is ready. Pyodide
// is only fetched once pySHACL is selected, so tests that rely on pySHACL
// must call this (the default engine of a fresh visit is shacler).
export async function selectEngine(page: Page, engine: EngineName): Promise<void> {
  await page.locator('#engine-select').selectOption(engine);
  await waitReady(page);
}

// Any finished run: conforming or not, or a SPARQL-RL "Rules evaluated" banner.
export async function waitValidated(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      /conform|Rules evaluated/i.test(
        document.querySelector('#conforms-banner')?.textContent ?? '',
      ),
    undefined,
    { timeout: 20_000 },
  );
}

export async function waitViolations(page: Page): Promise<void> {
  await page.waitForFunction(
    () => document.querySelector('#conforms-banner')?.textContent?.includes('Does not conform'),
    undefined,
    { timeout: 20_000 },
  );
}

export async function base64UrlOf(page: Page, text: string): Promise<string> {
  return page.evaluate(async (input) => {
    const stream = new Blob([input]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    let binary = '';
    for (const b of bytes) binary += String.fromCharCode(b);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }, text);
}

// A permalink fragment for a session state, loaded with a real page load
// (same-document hash navigation would not rerun the app).
export async function openSession(page: Page, state: unknown): Promise<void> {
  const fragment = await base64UrlOf(page, JSON.stringify(state));
  await page.goto(`./#${fragment}`);
  await page.reload();
  await waitReady(page);
}

// Replaces the content of a CodeMirror pane.
export async function setPane(page: Page, pane: 'shapes' | 'data', text: string): Promise<void> {
  const content = page.locator(`#${pane}-editor-host .cm-content`);
  await content.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Backspace');
  // Typing a long document key by key is slow; insert it in one go.
  await page.keyboard.insertText(text);
}
