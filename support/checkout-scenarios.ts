import { test, expect, type Page } from '@playwright/test';
import { CheckoutInformationPage, type CustomerInformation } from '../pages/CheckoutInformationPage';
import { CheckoutOverviewPage } from '../pages/CheckoutOverviewPage';
import { CheckoutCompletePage } from '../pages/CheckoutCompletePage';
import { sortedLines, type CartLine } from '../pages/CartPage';
import { addProducts, caseKey, startSession, type Account, type Pages } from './cart-scenarios';
import { checkoutMessages as messages } from './checkout-messages';
import { attemptCheckoutStep } from './checkout-step';
import { expectedAmounts } from './money';
import { validCustomer } from '../test-data/customers';
import { multiProductOrder, productNames, type ProductSnapshot } from '../test-data/products';

/**
 * Single source of truth for the checkout scenarios (CHK-001 to CHK-010), used by both the
 * regression suite and the known-defect suite, like support/cart-scenarios.ts.
 *
 * Setup runs inside "precondition: ..." steps. If a defect breaks the setup, the case is BLOCKED,
 * not another reproduction. The normal customer route is always used: pages are never opened by URL
 * to get around a defect.
 */
export interface CheckoutPages extends Pages {
  information: CheckoutInformationPage;
  overview: CheckoutOverviewPage;
  complete: CheckoutCompletePage;
}

export interface CheckoutCase {
  /** Unique key used by test-data/known-defects.ts: "<username> | <id>[ | <variant>]". */
  key: string;
  title: string;
  run: (pages: CheckoutPages) => Promise<void>;
}

interface OpenedCheckout {
  selected: ProductSnapshot[];
  cartLines: CartLine[];
}

/** Adds the products, checks the cart and opens the information page. */
async function openInformation(p: CheckoutPages, names: readonly string[]): Promise<OpenedCheckout> {
  const selected = await addProducts(p.inventory, names);
  await p.inventory.header.openCart();
  await p.cart.expectContents(selected);
  const cartLines = await p.cart.lines();
  await p.cart.checkout();
  await p.information.expectLoaded();
  return { selected, cartLines };
}

async function enterInformation(p: CheckoutPages, info: CustomerInformation): Promise<void> {
  await p.information.fill(info);
  // Without this check, a form that loses input could make a validation test pass for the wrong reason.
  expect(await p.information.values(), messages.formHoldsInputPrecondition).toEqual(info);
}

async function openOverview(p: CheckoutPages, names: readonly string[]): Promise<OpenedCheckout> {
  const opened = await openInformation(p, names);
  await enterInformation(p, validCustomer);
  await p.information.continue();
  await p.overview.expectLoaded();
  return opened;
}

const single = ['Sauce Labs Backpack'] as const;
const orders = [
  { label: 'one product', names: single },
  { label: 'three products', names: multiProductOrder },
  { label: 'all six products', names: productNames },
] as const;

const fields = [
  { field: 'firstName', label: 'first name' },
  { field: 'lastName', label: 'last name' },
  { field: 'postalCode', label: 'postal code' },
] as const;

export function checkoutCases(username: string): CheckoutCase[] {
  const cases: CheckoutCase[] = [];
  const add = (id: string, title: string, run: CheckoutCase['run'], variant?: string) =>
    cases.push({ key: caseKey(username, id, variant), title: `${id} [${username}] ${title}`, run });

  // CO-001 | CHK-001
  add('CO-001', 'checkout can be started with a product in the cart', async (p) => {
    await test.step('precondition: product is in the cart', async () => {
      const selected = await addProducts(p.inventory, single);
      await p.inventory.header.openCart();
      await p.cart.expectContents(selected);
    });

    await p.cart.checkout();

    await p.information.expectLoaded();
  });

  // CO-002, CO-003 | CHK-002
  const expectRejected = async (p: CheckoutPages, info: CustomerInformation) => {
    await test.step('precondition: information page filled in', async () => {
      await openInformation(p, single);
      await enterInformation(p, info);
    });

    await p.information.continue();

    // Wait for whichever comes first, so a slow page change is not mistaken for "did not proceed".
    await expect(p.information.errorMessage.or(p.overview.finishButton).first(), messages.validationOutcome).toBeVisible();
    await expect(p.page, messages.mustNotProceed).not.toHaveURL(/\/checkout-step-two\.html/);
    await p.information.expectLoaded();
    await expect(p.information.errorMessage, 'a validation error should be shown').toBeVisible();
    await expect(p.information.errorMessage, 'the validation error should have a text').toHaveText(/\S/);
  };
  for (const { field, label } of fields) {
    add('CO-002', `empty ${label} is rejected`, (p) => expectRejected(p, { ...validCustomer, [field]: '' }), label);
  }
  add('CO-002', 'completely empty form is rejected', (p) => expectRejected(p, { firstName: '', lastName: '', postalCode: '' }), 'all fields');
  for (const { field, label } of fields) {
    add('CO-003', `whitespace-only ${label} is rejected`, (p) => expectRejected(p, { ...validCustomer, [field]: '   ' }), label);
  }

  // CO-004 | CHK-003
  add('CO-004', 'valid customer information leads to the order overview', async (p) => {
    await test.step('precondition: information page open', () => openInformation(p, single));

    await p.information.fill(validCustomer);
    // Soft: also record what happens when the customer continues.
    expect.soft(await p.information.values(), messages.formHoldsInput).toEqual(validCustomer);
    await p.information.continue();

    await p.overview.expectLoaded();
  });

  // CO-005 | CHK-004
  for (const { label, names } of orders) {
    add(
      'CO-005',
      `overview matches the cart (${label})`,
      async (p) => {
        const { cartLines } = await test.step('precondition: overview open', () => openOverview(p, names));

        expect(sortedLines(await p.overview.lines()), 'overview lines should match the cart (name, price, quantity)').toEqual(
          sortedLines(cartLines),
        );
      },
      label,
    );
  }

  // CO-006 | CHK-005, CHK-006, CHK-007
  const amountOrders = [
    ...productNames.map((name) => ({ label: name as string, names: [name] as readonly string[] })),
    ...orders.filter((o) => o.names.length > 1),
  ];
  for (const { label, names } of amountOrders) {
    add(
      'CO-006',
      `subtotal, tax and total are correct (${label})`,
      async (p) => {
        const { selected } = await test.step('precondition: overview open', () => openOverview(p, names));
        const expected = expectedAmounts(selected.map((s) => s.price));

        // Soft, so each requirement is reported separately.
        expect.soft(await p.overview.amount(p.overview.subtotalLabel), 'subtotal should be the sum of the product prices').toBe(expected.subtotal);
        expect.soft(await p.overview.amount(p.overview.taxLabel), 'tax should be 8% of the subtotal, rounded').toBe(expected.tax);
        expect.soft(await p.overview.amount(p.overview.totalLabel), 'total should be subtotal plus rounded tax').toBe(expected.total);
      },
      label,
    );
  }

  // CO-007 | CHK-008
  const expectCartPreserved = async (p: CheckoutPages, selected: ProductSnapshot[]) => {
    await expect(p.page, 'cancel should leave checkout').not.toHaveURL(/\/checkout-/);
    await p.cart.header.expectCartCount(selected.length, { soft: true });
    await p.cart.header.openCart();
    await p.cart.expectContents(selected);
  };
  add(
    'CO-007',
    'cancelling on the information page keeps the cart',
    async (p) => {
      const { selected } = await test.step('precondition: information page open', () => openInformation(p, multiProductOrder));
      await p.information.cancel();
      await expectCartPreserved(p, selected);
    },
    'information page',
  );
  add(
    'CO-007',
    'cancelling on the overview keeps the cart',
    async (p) => {
      const { selected } = await test.step('precondition: overview open', () => openOverview(p, multiProductOrder));
      await p.overview.cancel();
      await expectCartPreserved(p, selected);
    },
    'overview',
  );

  // CO-008 | CHK-009
  for (const { label, names } of orders.slice(0, 2)) {
    add(
      'CO-008',
      `completing an order shows a confirmation and empties the cart (${label})`,
      async (p) => {
        await test.step('precondition: overview open', () => openOverview(p, names));

        await p.overview.finish();

        await p.complete.expectLoaded();
        await p.cart.header.expectCartCount(0, { soft: true });
        await p.cart.header.openCart();
        await p.cart.expectContents([]);
      },
      label,
    );
  }

  // CO-009 | CHK-010
  // The requirement does not say WHERE the application must stop the customer, so the test takes the
  // normal route until the application refuses or confirms the order. Every step must end in a
  // positively observed outcome (see attemptCheckoutStep); a page that never appears is a failure.
  add('CO-009', 'an order cannot be completed with an empty cart', async (p) => {
    await test.step('precondition: cart is empty', async () => {
      await p.inventory.header.openCart();
      await p.cart.expectContents([]);
    });
    const error = p.information.errorMessage;
    // After a refusal the shop must still work and the cart must still be empty.
    const expectShopStillWorks = async () => {
      await p.cart.header.openCart();
      await p.cart.expectContents([]);
      await p.cart.header.expectCartCount(0);
    };

    const start = await attemptCheckoutStep({ control: p.cart.checkoutButton, next: p.information.continueButton, error });
    if (start === 'refused') return expectShopStillWorks();
    await p.information.expectLoaded();

    // A form that loses valid input would hide the answer, so that is a block and not a pass.
    await test.step('precondition: valid customer information entered', () => enterInformation(p, validCustomer));
    const information = await attemptCheckoutStep({ control: p.information.continueButton, next: p.overview.finishButton, error });
    if (information === 'refused') return expectShopStillWorks();
    await p.overview.expectLoaded();

    const finish = await attemptCheckoutStep({ control: p.overview.finishButton, next: p.complete.confirmation, error });
    expect(finish, messages.emptyCartOrder).toBe('refused');
    await expectShopStillWorks();
  });

  return cases;
}

export async function startCheckoutSession(page: Page, account: Account): Promise<CheckoutPages> {
  const pages = await startSession(page, account);
  return {
    ...pages,
    information: new CheckoutInformationPage(page),
    overview: new CheckoutOverviewPage(page),
    complete: new CheckoutCompletePage(page),
  };
}
