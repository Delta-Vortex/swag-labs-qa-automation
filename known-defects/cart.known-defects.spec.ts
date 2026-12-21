import { test } from '@playwright/test';
import { cartCases, startSession } from '../support/cart-scenarios';
import { cartUsers } from '../test-data/users';
import { knownCartDefects } from '../test-data/known-defects';
import { knownDefectTest } from '../support/known-defect-test';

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
      const { title, details } = knownDefectTest(c, knownCartDefects[c.key]);
      test(title, details, async ({ page }) => {
        await c.run(await startSession(page, account));
      });
    }
  });
}
