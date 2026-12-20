/**
 * Confirmed application defects, keyed by cart test case (see support/cart-scenarios.ts, caseKey()).
 *
 * A case listed here is removed from the normal regression suite (tests/) and runs instead in the
 * known-defect suite (known-defects/, `npm run test:known-defects`) with exactly the same assertions.
 * It is expected to FAIL there until the bug is fixed. When a known-defect test starts passing,
 * verify the fix and delete its entry so the case returns to the regression suite.
 *
 * Only add an entry after the failure has been reproduced and classified as an application defect.
 */
export interface KnownDefect {
  bugId: string;
  summary: string;
}

/** Bug reports: docs/BUG-REPORTS.md */
const BUG_001: KnownDefect = {
  bugId: 'BUG-001',
  summary: 'problem_user: "Add to cart" does nothing for Bolt T-Shirt, Fleece Jacket and Test.allTheThings() T-Shirt (Red)',
};
const BUG_002: KnownDefect = {
  bugId: 'BUG-002',
  summary: 'problem_user: "Remove" on the product listing does nothing for Backpack, Bike Light and Onesie',
};

const problemUser = 'problem_user';
const notAddable = ['Sauce Labs Bolt T-Shirt', 'Sauce Labs Fleece Jacket', 'Test.allTheThings() T-Shirt (Red)'];
const notRemovableFromListing = ['Sauce Labs Backpack', 'Sauce Labs Bike Light', 'Sauce Labs Onesie'];
const key = (id: string, product?: string) =>
  product ? `${problemUser} | ${id} | ${product}` : `${problemUser} | ${id}`;

export const knownCartDefects: Readonly<Record<string, KnownDefect>> = {
  // Product cannot be added, so every case that adds it fails.
  ...Object.fromEntries(notAddable.flatMap((p) => ['CART-001', 'CART-003', 'CART-004'].map((id) => [key(id, p), BUG_001]))),
  [key('CART-002')]: BUG_001,
  [key('CART-006')]: BUG_001,
  [key('CART-007')]: BUG_001,
  // Product is added, but its Remove button on the listing does nothing.
  ...Object.fromEntries(notRemovableFromListing.map((p) => [key('CART-003', p), BUG_002])),
};
