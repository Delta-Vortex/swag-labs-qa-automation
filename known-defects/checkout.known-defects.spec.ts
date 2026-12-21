import { test } from '@playwright/test';
import { checkoutCases, startCheckoutSession } from '../support/checkout-scenarios';
import { knownDefectTest } from '../support/known-defect-test';
import { checkoutUsers } from '../test-data/users';
import { knownCheckoutDefects } from '../test-data/known-defects';

/** Checkout cases listed in test-data/known-defects.ts, with the same assertions as the regression suite. */
for (const account of checkoutUsers) {
  const cases = checkoutCases(account.username).filter((c) => c.key in knownCheckoutDefects);
  if (cases.length === 0) continue;

  test.describe(`Known checkout defects [${account.username}]`, () => {
    for (const c of cases) {
      const { title, details } = knownDefectTest(c, knownCheckoutDefects[c.key]);
      test(title, details, async ({ page }) => {
        await c.run(await startCheckoutSession(page, account));
      });
    }
  });
}
