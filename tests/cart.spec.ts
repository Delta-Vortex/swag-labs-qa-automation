import { test, expect } from '@playwright/test';
import { cartCases, startSession } from '../support/cart-scenarios';
import { cartUsers } from '../test-data/users';
import { knownCartDefects } from '../test-data/known-defects';

/**
 * Shopping cart regression suite (REQ-001 to REQ-007), run for every account in cartUsers.
 * Cases with a confirmed defect in test-data/known-defects.ts run in known-defects/ instead,
 * so a red run here is unexpected and needs investigation. Every test gets a fresh browser context,
 * so the cart always starts empty and no test depends on another.
 */
for (const account of cartUsers) {
  test.describe(`Shopping cart [${account.username}]`, () => {
    for (const c of cartCases(account.username).filter((c) => !(c.key in knownCartDefects))) {
      test(c.title, async ({ page }) => {
        await c.run(await startSession(page, account));
      });
    }
  });
}

test('known-defect registry only references existing cart cases', () => {
  const existing = new Set(cartUsers.flatMap((u) => cartCases(u.username).map((c) => c.key)));
  const unknown = Object.keys(knownCartDefects).filter((key) => !existing.has(key));
  // A mistyped key would silently drop a case from BOTH suites.
  expect(unknown).toEqual([]);
});
