import { test, expect } from '@playwright/test';
import { checkoutCases, startCheckoutSession } from '../support/checkout-scenarios';
import { checkoutUsers } from '../test-data/users';
import { knownCheckoutDefects } from '../test-data/known-defects';

/**
 * Checkout regression suite (CHK-001 to CHK-010), run for every account in checkoutUsers.
 * Cases with a confirmed defect in test-data/known-defects.ts run in known-defects/ instead.
 */
for (const account of checkoutUsers) {
  test.describe(`Checkout [${account.username}]`, () => {
    for (const c of checkoutCases(account.username).filter((c) => !(c.key in knownCheckoutDefects))) {
      test(c.title, async ({ page }) => {
        await c.run(await startCheckoutSession(page, account));
      });
    }
  });
}

test('checkout case keys are unique and the registry only references existing cases', () => {
  const keys = checkoutUsers.flatMap((u) => checkoutCases(u.username).map((c) => c.key));
  expect(new Set(keys).size, 'duplicate case keys').toBe(keys.length);
  expect(Object.keys(knownCheckoutDefects).filter((key) => !keys.includes(key))).toEqual([]);
});
