import { test } from '@playwright/test';
import { cartCases, startSession } from '../support/cart-scenarios';
import { cartUsers } from '../test-data/users';
import { knownCartDefects } from '../test-data/known-defects';

/**
 * Known-defect reproduction suite. Runs only the cart cases listed in test-data/known-defects.ts,
 * with exactly the same assertions as the regression suite. These tests are EXPECTED TO FAIL until
 * the linked bug is fixed; a pass means the bug should be re-tested and its registry entry removed.
 * Run with: npm run test:known-defects
 */
for (const account of cartUsers) {
  const cases = cartCases(account.username).filter((c) => c.key in knownCartDefects);
  if (cases.length === 0) continue;

  test.describe(`Known cart defects [${account.username}]`, () => {
    for (const c of cases) {
      const defect = knownCartDefects[c.key];
      test(
        `${defect.bugId} ${c.title}`,
        { tag: '@known-defect', annotation: { type: 'issue', description: `${defect.bugId}: ${defect.summary}` } },
        async ({ page }) => {
          await c.run(await startSession(page, account));
        },
      );
    }
  });
}
