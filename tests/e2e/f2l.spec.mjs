// F2L grading: "Solved" shows the algorithm and asks how the solve compares; Longer counts as
// a miss and is kept apart in the history. Pointer and keyboard, with axe on the comparison step.
import { test, expect } from '@playwright/test';
import { AXE, CSP_INIT, DIST, cspViolations, focused } from './helpers.mjs';
import { startServer } from './server.mjs';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
let server;
test.beforeAll(async () => { server = await startServer(DIST); });
test.afterAll(async () => { await server.close(); });
test.use({ serviceWorkers: 'block' });

test('F2L: Solved, compare with the algorithm, then Yes or Longer', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(CSP_INIT);
  await page.goto(server.url);
  await page.click('.tab[data-set="F2L"]');
  await page.click('.setup .btn.primary');
  const saved = () => page.evaluate("JSON.parse(localStorage.getItem('f2l-trainer-v1'))");

  // The first case (a new one, its algorithm shown): Solved opens the comparison.
  await expect(page.locator('[data-action="grade"][data-ok="1"]')).toHaveText(/Solved/);
  await page.click('[data-action="grade"][data-ok="1"]');
  const cmp = page.locator('.compare');
  await expect(cmp).toContainText('Did you solve it like this, or in 3 moves or fewer?');
  await expect(cmp.locator('.alg')).toHaveText("F' U' F");
  expect(await focused(page), 'focus on Yes').toBe('cmp-yes');
  await expect(page.locator('#scramble-text'), 'the scramble is hidden meanwhile').toHaveCount(0);
  await page.evaluate(AXE);
  const res = await page.evaluate((tags) => window['axe'].run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] }), TAGS);
  expect(res.violations.map((v) => v.id), 'accessibility (axe)').toEqual([]);

  // Back returns to the grade buttons; Longer counts as a miss, marked apart.
  await page.click('[data-action="cmp-back"]');
  await expect(page.locator('.compare')).toHaveCount(0);
  await page.click('[data-action="grade"][data-ok="1"]');
  await page.click('[data-action="cmp-no"]');
  await expect(page.locator('#pause-h')).toHaveText(/Longer: F2L 1/);
  let st = await saved();
  expect(st.cases['1'].hist).toBe('2');
  expect(st.cases['1'].ok).toBe(0);
  await expect(page.locator('.recap')).toContainText('Last 1: 0 right, 1 longer');

  // Keyboard: right arrow for Solved, then right arrow for Yes.
  await page.keyboard.press('ArrowRight');           // next scramble
  await page.locator('#scramble-text').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.compare')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#pause-h')).toHaveText(/^Got it: F2L/);
  st = await saved();
  expect(st.cases[st.lastCase].hist.endsWith('1')).toBe(true);

  expect(errors).toEqual([]);
  expect(await cspViolations(page)).toEqual([]);
});

test('"Show the case before I solve" shows the diagram, not the algorithm', async ({ page }) => {
  await page.addInitScript(CSP_INIT);
  await page.goto(server.url);
  await page.click('.setup .btn.primary');                       // PLL, first case (new: algorithm shown)
  await page.click('#tab-options');
  await page.uncheck('#o-auto');                                 // no new case next: its algorithm would be shown
  await page.check('#o-show');
  await page.click('#tab-practice');
  await page.click('[data-action="grade"][data-ok="1"]');
  await page.click('#next-btn');                                 // the same case again, no longer new
  await expect(page.locator('.case-only svg')).toBeVisible();   // the case diagram
  await expect(page.locator('.answer .alg')).toHaveCount(0);   // no algorithm
  await expect(page.locator('[data-action="reveal"]')).toBeVisible();
  expect(await cspViolations(page)).toEqual([]);
});
