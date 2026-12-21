import { test } from '@playwright/test';
import { cartCases, startSession } from '../support/cart-scenarios';
import { cartUsers } from '../test-data/users';
import { knownCartDefects } from '../test-data/known-defects';
import { CASE_ANNOTATION, type CaseAnnotation } from '../support/known-defect-classifier';

/**
 * Known-defect suite. Runs only the cart cases listed in test-data/known-defects.ts, with exactly the
 * same assertions as the regression suite. Each case is registered as either a direct reproduction
 * or blocked by a defect, with the exact assertion it must fail on; the known-defect reporter checks
 * this, so failures for any other reason are reported as unexpected.
 * Run with: npm run test:known-defects
 */
for (const account of cartUsers) {
  const cases = cartCases(account.username).filter((c) => c.key in knownCartDefects);
  if (cases.length === 0) continue;

  test.describe(`Known cart defects [${account.username}]`, () => {
    for (const c of cases) {
      const entry = knownCartDefects[c.key];
      const { bugId, summary } = entry.defect;
      const meta: CaseAnnotation = { key: c.key, bugId, outcome: entry.outcome, failsWith: entry.failsWith };
      const prefix = entry.outcome === 'reproduced' ? bugId : `BLOCKED-BY-${bugId}`;
      test(
        `${prefix} ${c.title}`,
        {
          tag: '@known-defect',
          annotation: [
            { type: 'issue', description: `${bugId}: ${summary}` },
            { type: CASE_ANNOTATION, description: JSON.stringify(meta) },
          ],
        },
        async ({ page }) => {
          await c.run(await startSession(page, account));
        },
      );
    }
  });
}
