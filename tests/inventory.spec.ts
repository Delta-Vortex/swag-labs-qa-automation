import { test, expect } from '@playwright/test';
import { inventoryCases, startInventorySession } from '../support/inventory-scenarios';
import { inventoryUsers } from '../test-data/users';
import { knownInventoryDefects } from '../test-data/known-defects';

/**
 * Inventory regression suite (INV-001 to INV-010), run for every account in inventoryUsers.
 * Cases with a confirmed defect in test-data/known-defects.ts run in known-defects/ instead.
 */
for (const account of inventoryUsers) {
  test.describe(`Inventory [${account.username}]`, () => {
    for (const c of inventoryCases(account.username).filter((c) => !(c.key in knownInventoryDefects))) {
      test(c.title, async ({ page }) => {
        await c.run(await startInventorySession(page, account));
      });
    }
  });
}

test('inventory case keys are unique and the registry only references existing cases', () => {
  const keys = inventoryUsers.flatMap((u) => inventoryCases(u.username).map((c) => c.key));
  expect(new Set(keys).size, 'duplicate case keys').toBe(keys.length);
  expect(Object.keys(knownInventoryDefects).filter((key) => !keys.includes(key))).toEqual([]);
});
