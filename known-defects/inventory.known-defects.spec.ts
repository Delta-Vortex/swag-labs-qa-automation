import { test } from '@playwright/test';
import { inventoryCases, startInventorySession } from '../support/inventory-scenarios';
import { knownDefectTest } from '../support/known-defect-test';
import { inventoryUsers } from '../test-data/users';
import { knownInventoryDefects } from '../test-data/known-defects';

/** Inventory cases listed in test-data/known-defects.ts, with the same assertions as the regression suite. */
for (const account of inventoryUsers) {
  const cases = inventoryCases(account.username).filter((c) => c.key in knownInventoryDefects);
  if (cases.length === 0) continue;

  test.describe(`Known inventory defects [${account.username}]`, () => {
    for (const c of cases) {
      const { title, details } = knownDefectTest(c, knownInventoryDefects[c.key]);
      test(title, details, async ({ page }) => {
        await c.run(await startInventorySession(page, account));
      });
    }
  });
}
