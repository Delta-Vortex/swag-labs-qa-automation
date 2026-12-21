/**
 * Confirmed application defects, keyed by cart test case (see support/cart-scenarios.ts, caseKey()).
 *
 * A case listed here is removed from the normal regression suite (tests/) and runs instead in the
 * known-defect suite (known-defects/, `npm run test:known-defects`) with exactly the same assertions.
 *
 * Every entry states HOW the case is expected to fail, so a failure for any other reason
 * (login broken, site down, a different assertion) is reported as an UNEXPECTED failure
 * instead of being counted as the bug still existing:
 *  - outcome 'reproduced': the case's own assertion fails in the test body -> direct reproduction.
 *  - outcome 'blocked':    a `precondition:` step fails because of the bug -> the case cannot run.
 *  - failsWith:            the exact custom message of the FIRST failing assertion.
 * The known-defect reporter (reporters/known-defects-reporter.ts) checks both.
 *
 * Only add an entry after the failure has been reproduced and classified as an application defect.
 * When a bug is fixed, its cases start passing (reported as unexpected passes, which fail the job):
 * re-test the bug, then delete its entries so the cases return to the regression suite.
 * Bug reports: docs/BUG-REPORTS.md
 */
export interface KnownDefect {
  bugId: string;
  summary: string;
}

export type ExpectedOutcome = 'reproduced' | 'blocked';

export interface KnownDefectCase {
  defect: KnownDefect;
  outcome: ExpectedOutcome;
  failsWith: string;
}

export const bugs = {
  'BUG-001': {
    bugId: 'BUG-001',
    summary: 'problem_user: "Add to cart" does nothing for Bolt T-Shirt, Fleece Jacket and Test.allTheThings() T-Shirt (Red)',
  },
  'BUG-002': {
    bugId: 'BUG-002',
    summary: 'problem_user: "Remove" on the product listing does nothing for Backpack, Bike Light and Onesie',
  },
} as const satisfies Record<string, KnownDefect>;

const user = 'problem_user';
const key = (id: string, product?: string) => (product ? `${user} | ${id} | ${product}` : `${user} | ${id}`);

const notAddable = ['Sauce Labs Bolt T-Shirt', 'Sauce Labs Fleece Jacket', 'Test.allTheThings() T-Shirt (Red)'];
const notRemovableFromListing = ['Sauce Labs Backpack', 'Sauce Labs Bike Light', 'Sauce Labs Onesie'];
/** First product in listing order that cannot be added; cases adding all six stop there. */
const firstNotAddable = 'Sauce Labs Bolt T-Shirt';

const reproduced = (defect: KnownDefect, failsWith: string): KnownDefectCase => ({ defect, outcome: 'reproduced', failsWith });
const blocked = (defect: KnownDefect, failsWith: string): KnownDefectCase => ({ defect, outcome: 'blocked', failsWith });

export const knownCartDefects: Readonly<Record<string, KnownDefectCase>> = {
  // BUG-001, direct: the product's own "Add to cart" is the assertion under test.
  ...Object.fromEntries(notAddable.map((p) => [key('CART-001', p), reproduced(bugs['BUG-001'], 'button should change to Remove')])),
  [key('CART-002')]: reproduced(bugs['BUG-001'], `"${firstNotAddable}" should show Remove`),

  // BUG-001, blocked: the case needs the product in the cart first, and adding it fails.
  ...Object.fromEntries(
    notAddable.flatMap((p) =>
      ['CART-003', 'CART-004'].map((id) => [key(id, p), blocked(bugs['BUG-001'], `"${p}" should show Remove after adding`)]),
    ),
  ),
  [key('CART-006')]: blocked(bugs['BUG-001'], `"${firstNotAddable}" should show Remove after adding`),
  [key('CART-007')]: blocked(bugs['BUG-001'], `"${firstNotAddable}" should show Remove after adding`),

  // BUG-002, direct: "Remove" on the listing is the assertion under test.
  ...Object.fromEntries(
    notRemovableFromListing.map((p) => [key('CART-003', p), reproduced(bugs['BUG-002'], 'button should change back to Add to cart')]),
  ),
};
