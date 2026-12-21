import { test, expect, type Page } from '@playwright/test';
import type { ListedProduct } from '../pages/InventoryPage';
import { ProductDetailsPage } from '../pages/ProductDetailsPage';
import { addProducts, caseKey, startSession, type Account, type Pages } from './cart-scenarios';
import { inventoryMessages as messages } from './inventory-messages';
import { toCents } from './money';
import { allSwitches, expectedSortKeys, sortKeys, sortLabels, type SortOption } from './sorting';
import { navigationSubset, productNames } from '../test-data/products';

/**
 * Single source of truth for the inventory scenarios (INV-001 to INV-010), used by both the
 * regression suite and the known-defect suite, like support/cart-scenarios.ts.
 *
 * A broken sort control leaves the list unchanged, which would make "sorting changes nothing else"
 * (INV-006, INV-009) pass without testing anything. Those cases therefore sort inside a
 * "precondition: ..." step: if sorting does not work they are BLOCKED, not passed.
 */
export interface InventoryPages extends Pages {
  details: ProductDetailsPage;
}

export interface InventoryCase {
  /** Unique key used by test-data/known-defects.ts: "<username> | <id>[ | <variant>]". */
  key: string;
  title: string;
  run: (pages: InventoryPages) => Promise<void>;
}

/** Every switch changes the order, so each one can be observed. */
const allOptions: readonly SortOption[] = ['za', 'az', 'lohi', 'hilo'];

/**
 * Selects an option. The list must not be in the requested order beforehand; otherwise a sort
 * control that does nothing would pass (the listing already opens in one of the four orders).
 */
async function sortFromAnotherOrder({ inventory }: InventoryPages, option: SortOption): Promise<ListedProduct[]> {
  const before = await inventory.products();
  expect(sortKeys(option, before), 'test setup: the list must start in a different order').not.toEqual(
    expectedSortKeys(option, before),
  );
  await inventory.sortBy(option);
  return before;
}

/** Checks the displayed order against the order calculated from the list before sorting. */
async function sortAndCheck(p: InventoryPages, option: SortOption): Promise<void> {
  const expected = expectedSortKeys(option, await sortFromAnotherOrder(p, option));
  await expect
    .poll(async () => sortKeys(option, await p.inventory.products()), { message: messages.sorted(option) })
    .toEqual(expected);
  await expect.soft(p.inventory.sortControl, 'sort control should show the selected option').toHaveValue(option);
}

/**
 * Only checks that sorting took effect: the products now displayed are in order. A product that
 * disappears or changes while sorting must be reported by the case itself, not as a blocked setup.
 */
const sortPrecondition = (p: InventoryPages, option: SortOption) =>
  test.step(`precondition: products sorted by ${sortLabels[option]}`, async () => {
    await sortFromAnotherOrder(p, option);
    await expect
      .poll(
        async () => {
          const shown = await p.inventory.products();
          return JSON.stringify(sortKeys(option, shown)) === JSON.stringify(expectedSortKeys(option, shown));
        },
        { message: messages.sortedPrecondition(option) },
      )
      .toBe(true);
  });

/** Order is checked separately, so product information is compared sorted by name. */
const byName = (products: readonly ListedProduct[]) => [...products].sort((a, b) => a.name.localeCompare(b.name));

/** INV-001: exactly the six expected products, each once and with complete information. */
async function expectAllProducts({ inventory }: InventoryPages): Promise<ListedProduct[]> {
  await inventory.expectLoaded();
  await expect.soft(inventory.inventoryItems, 'number of products displayed').toHaveCount(productNames.length);
  const products = byName(await inventory.products());
  expect(products.map((p) => p.name), 'each expected product should be displayed exactly once').toEqual(
    [...productNames].sort((a, b) => a.localeCompare(b)),
  );
  return products;
}

export function inventoryCases(username: string): InventoryCase[] {
  const cases: InventoryCase[] = [];
  const add = (id: string, title: string, run: InventoryCase['run'], variant?: string) =>
    cases.push({ key: caseKey(username, id, variant), title: `${id} [${username}] ${title}`, run });

  add('INV-001', 'all six products are displayed exactly once', async (p) => {
    for (const product of await expectAllProducts(p)) {
      expect.soft(product.description, `"${product.name}" should have a description`).not.toBe('');
      expect.soft(() => toCents(product.price), `"${product.name}" should have a valid price`).not.toThrow();
    }
  });

  // INV-002: the listing may already open in A-Z order, so it is sorted Z-A first.
  add('INV-002', `sorting by ${sortLabels.az}`, async (p) => {
    await sortPrecondition(p, 'za');
    await sortAndCheck(p, 'az');
  });
  add('INV-003', `sorting by ${sortLabels.za}`, (p) => sortAndCheck(p, 'za'));
  add('INV-004', `sorting by ${sortLabels.lohi}`, (p) => sortAndCheck(p, 'lohi'));
  add('INV-005', `sorting by ${sortLabels.hilo}`, (p) => sortAndCheck(p, 'hilo'));

  for (const option of allOptions) {
    add(
      'INV-006',
      `sorting by ${sortLabels[option]} does not remove, duplicate or alter products`,
      async (p) => {
        const before = await expectAllProducts(p);
        if (option === 'az') await sortPrecondition(p, 'za');
        await sortPrecondition(p, option);

        expect(byName(await p.inventory.products()), 'name, description, price and image of every product').toEqual(before);
      },
      option,
    );
  }

  const expectDetails = async ({ details }: InventoryPages, listed: ListedProduct) => {
    await details.expectLoaded();
    // Soft, so every wrong field is reported. Only the name gets the full waiting time: the fields
    // are displayed together, so the others do not need another five seconds each.
    await expect.soft(details.name, messages.detailsName).toHaveText(listed.name);
    await expect.soft(details.description, messages.detailsDescription).toHaveText(listed.description, { timeout: 1_000 });
    await expect.soft(details.price, messages.detailsPrice).toHaveText(listed.price, { timeout: 1_000 });
  };
  const listedProduct = async ({ inventory }: InventoryPages, name: string): Promise<ListedProduct> => {
    const matches = (await inventory.products()).filter((product) => product.name === name);
    expect(matches, `"${name}" should be listed exactly once`).toHaveLength(1);
    return matches[0];
  };
  for (const via of ['name', 'image'] as const) {
    for (const name of productNames) {
      add(
        'INV-007',
        `opening "${name}" by its ${via} shows the same product`,
        async (p) => {
          const listed = await listedProduct(p, name);
          await p.inventory.openProduct(name, via);
          await expectDetails(p, listed);
        },
        `${via} | ${name}`,
      );
    }
  }
  // A link tied to the position instead of the product would only go wrong after sorting.
  add(
    'INV-007',
    'opening the first product after sorting shows the same product',
    async (p) => {
      await sortPrecondition(p, 'hilo');
      const [first] = await p.inventory.products();
      await p.inventory.openProduct(first.name);
      await expectDetails(p, first);
    },
    'after sorting',
  );

  // INV-008 only needs a details page to be open; whether it shows the right product is INV-007.
  const returns = [
    { variant: 'Back to products', back: (p: InventoryPages) => p.details.backToProducts() },
    { variant: 'browser Back', back: async (p: InventoryPages) => void (await p.page.goBack()) },
  ];
  for (const { variant, back } of returns) {
    add(
      'INV-008',
      `returning from a details page to the inventory (${variant})`,
      async (p) => {
        const before = await expectAllProducts(p);
        await test.step('precondition: details page open', async () => {
          await p.inventory.openProduct(navigationSubset[0]);
          await p.details.expectLoaded();
        });

        await back(p);

        expect(await expectAllProducts(p), 'product information after returning').toEqual(before);
      },
      variant,
    );
  }

  for (const { variant, names } of [
    { variant: 'three products', names: navigationSubset },
    { variant: 'empty cart', names: [] },
  ]) {
    add(
      'INV-009',
      `sorting does not change the cart (${variant})`,
      async (p) => {
        const selected = await test.step('precondition: cart prepared', () => addProducts(p.inventory, names));

        for (const option of allOptions) {
          await sortPrecondition(p, option);
          await p.inventory.expectSelection(names, productNames);
        }

        await p.inventory.header.openCart();
        await p.cart.expectContents(selected);
        await p.cart.header.expectCartCount(names.length);
      },
      variant,
    );
  }

  add('INV-010', 'switching between all sorting options gives the correct order every time', async (p) => {
    for (const option of allSwitches) {
      await test.step(`switch to ${sortLabels[option]}`, () => sortAndCheck(p, option));
    }
  });

  // Not an acceptance criterion: covers the reported "inconsistent product information".
  add('INV-IMG', 'every product shows its own image', async ({ inventory }) => {
    for (const name of productNames) {
      await expect
        .poll(() => inventory.productCard(name).locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth), {
          message: `image of "${name}" should load`,
        })
        .toBeGreaterThan(0);
    }
    const images = (await inventory.products()).map((product) => product.image);
    expect(new Set(images).size, messages.ownImage).toBe(productNames.length);
  });

  return cases;
}

export async function startInventorySession(page: Page, account: Account): Promise<InventoryPages> {
  return { ...(await startSession(page, account)), details: new ProductDetailsPage(page) };
}
