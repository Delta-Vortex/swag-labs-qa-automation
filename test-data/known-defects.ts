import { checkoutMessages } from '../support/checkout-messages';
import { inventoryMessages } from '../support/inventory-messages';
import { productNames } from './products';

/**
 * Confirmed application defects, keyed by test case (see caseKey() in support/cart-scenarios.ts).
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
  'BUG-003': {
    bugId: 'BUG-003',
    summary: 'Checkout accepts whitespace-only first name, last name and postal code',
  },
  'BUG-004': {
    bugId: 'BUG-004',
    summary: 'An order can be completed with an empty cart',
  },
  'BUG-005': {
    bugId: 'BUG-005',
    summary: 'problem_user: Last Name cannot be entered at checkout; typing overwrites First Name',
  },
  'BUG-006': {
    bugId: 'BUG-006',
    summary: 'problem_user: sorting does nothing; the list and the sort control stay on "Name (A to Z)"',
  },
  'BUG-007': {
    bugId: 'BUG-007',
    summary: 'problem_user: every product link opens the wrong product ("ITEM NOT FOUND" for Fleece Jacket)',
  },
  'BUG-008': {
    bugId: 'BUG-008',
    summary: 'problem_user: all six products on the listing show the same unrelated image',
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

/** Confirmed checkout defects (support/checkout-scenarios.ts). */
const standardKey = (id: string, variant?: string) => (variant ? `standard_user | ${id} | ${variant}` : `standard_user | ${id}`);
const blockedByLastName = blocked(bugs['BUG-005'], checkoutMessages.formHoldsInputPrecondition);

export const knownCheckoutDefects: Readonly<Record<string, KnownDefectCase>> = {
  // BUG-003, direct.
  ...Object.fromEntries(
    ['first name', 'last name', 'postal code'].map((field) => [
      standardKey('CO-003', field),
      reproduced(bugs['BUG-003'], checkoutMessages.mustNotProceed),
    ]),
  ),

  // BUG-004, direct.
  [standardKey('CO-009')]: reproduced(bugs['BUG-004'], checkoutMessages.emptyCartOrder),

  // BUG-005, direct: entering valid information is the behaviour under test.
  [key('CO-004')]: reproduced(bugs['BUG-005'], checkoutMessages.formHoldsInput),

  // BUG-005, blocked: the case needs a last name in the form first.
  [key('CO-002', 'first name')]: blockedByLastName,
  [key('CO-002', 'postal code')]: blockedByLastName,
  [key('CO-003', 'first name')]: blockedByLastName,
  [key('CO-003', 'last name')]: blockedByLastName,
  [key('CO-003', 'postal code')]: blockedByLastName,
  [key('CO-005', 'one product')]: blockedByLastName,
  [key('CO-005', 'three products')]: blockedByLastName,
  [key('CO-006', 'Sauce Labs Backpack')]: blockedByLastName,
  [key('CO-006', 'Sauce Labs Bike Light')]: blockedByLastName,
  [key('CO-006', 'Sauce Labs Onesie')]: blockedByLastName,
  [key('CO-006', 'three products')]: blockedByLastName,
  [key('CO-007', 'overview')]: blockedByLastName,
  [key('CO-008', 'one product')]: blockedByLastName,
  [key('CO-008', 'three products')]: blockedByLastName,
  [key('CO-009')]: blockedByLastName,

  // BUG-001 (cart defect), blocked: the product cannot be added, so checkout is never reached.
  ...Object.fromEntries(
    notAddable.map((p) => [key('CO-006', p), blocked(bugs['BUG-001'], `"${p}" should show Remove after adding`)]),
  ),
  [key('CO-005', 'all six products')]: blocked(bugs['BUG-001'], `"${firstNotAddable}" should show Remove after adding`),
  [key('CO-006', 'all six products')]: blocked(bugs['BUG-001'], `"${firstNotAddable}" should show Remove after adding`),
};

/** Confirmed inventory defects (support/inventory-scenarios.ts). */
const blockedBySorting = (option: 'az' | 'za' | 'lohi' | 'hilo') => blocked(bugs['BUG-006'], inventoryMessages.sortedPrecondition(option));

export const knownInventoryDefects: Readonly<Record<string, KnownDefectCase>> = {
  // BUG-006, direct: the displayed order is the behaviour under test.
  [key('INV-003')]: reproduced(bugs['BUG-006'], inventoryMessages.sorted('za')),
  [key('INV-004')]: reproduced(bugs['BUG-006'], inventoryMessages.sorted('lohi')),
  [key('INV-005')]: reproduced(bugs['BUG-006'], inventoryMessages.sorted('hilo')),
  [key('INV-010')]: reproduced(bugs['BUG-006'], inventoryMessages.sorted('za')),

  // BUG-006, blocked: the case needs a working sort control first. The A-Z cases start from Z-A.
  [key('INV-002')]: blockedBySorting('za'),
  [key('INV-006', 'az')]: blockedBySorting('za'),
  [key('INV-006', 'za')]: blockedBySorting('za'),
  [key('INV-006', 'lohi')]: blockedBySorting('lohi'),
  [key('INV-006', 'hilo')]: blockedBySorting('hilo'),
  [key('INV-007', 'after sorting')]: blockedBySorting('hilo'),
  [key('INV-009', 'three products')]: blockedBySorting('za'),
  [key('INV-009', 'empty cart')]: blockedBySorting('za'),

  // BUG-007, direct.
  ...Object.fromEntries(
    productNames.flatMap((p) =>
      ['name', 'image'].map((via) => [key('INV-007', `${via} | ${p}`), reproduced(bugs['BUG-007'], inventoryMessages.detailsName)]),
    ),
  ),

  // BUG-008, direct.
  [key('INV-IMG')]: reproduced(bugs['BUG-008'], inventoryMessages.ownImage),
};

/**
 * Registered cases per functional area. The name is also the spec file's prefix:
 * known-defects/<name>.known-defects.spec.ts. Add new areas here.
 */
export const knownDefectSuites: Readonly<Record<string, Readonly<Record<string, KnownDefectCase>>>> = {
  cart: knownCartDefects,
  checkout: knownCheckoutDefects,
  inventory: knownInventoryDefects,
};

/** Every registered case. */
export const knownDefects: Readonly<Record<string, KnownDefectCase>> = Object.assign({}, ...Object.values(knownDefectSuites));

/** The cases a run must contain: all of them (default), or those of one functional area. */
export function knownDefectScope(suite = 'all'): { suite: string; cases: Readonly<Record<string, KnownDefectCase>> } {
  if (suite === 'all') return { suite, cases: knownDefects };
  if (Object.hasOwn(knownDefectSuites, suite)) return { suite, cases: knownDefectSuites[suite] };
  // Never fall back to "all" or to nothing: a typing error must not look like a valid run.
  throw new Error(`Unknown known-defect suite "${suite}". Use one of: all, ${Object.keys(knownDefectSuites).join(', ')}`);
}
