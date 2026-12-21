import { test, expect, type Page } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';
import { CartPage } from '../pages/CartPage';
import { productNames, navigationSubset, type ProductSnapshot } from '../test-data/products';

/**
 * Single source of truth for the shopping cart scenarios.
 * Both the regression suite (tests/cart.spec.ts) and the known-defect suite
 * (known-defects/cart.known-defects.spec.ts) register cases from here, so a case
 * has identical assertions whichever suite it runs in.
 */

export interface Account {
  readonly username: string;
  readonly password: string;
}

export interface Pages {
  page: Page;
  inventory: InventoryPage;
  cart: CartPage;
}

export interface CartCase {
  /** Unique key used by test-data/known-defects.ts: "<username> | <id>[ | <product>]". */
  key: string;
  title: string;
  run: (pages: Pages) => Promise<void>;
}

export function caseKey(username: string, id: string, product?: string): string {
  return product ? `${username} | ${id} | ${product}` : `${username} | ${id}`;
}

/** Adds products and checks each one registered, so later steps start from a known state. */
export async function addProducts(inventory: InventoryPage, names: readonly string[]): Promise<ProductSnapshot[]> {
  const snapshots: ProductSnapshot[] = [];
  for (const [index, name] of names.entries()) {
    snapshots.push(await inventory.productSnapshot(name));
    await inventory.addToCart(name);
    await expect(inventory.removeButton(name), `"${name}" should show Remove after adding`).toBeVisible();
    await inventory.header.expectCartCount(index + 1);
  }
  return snapshots;
}

export function cartCases(username: string): CartCase[] {
  const cases: CartCase[] = [];
  const add = (id: string, title: string, run: CartCase['run'], product?: string) =>
    cases.push({ key: caseKey(username, id, product), title: `${id} [${username}] ${title}`, run });

  // CART-001 | REQ-001, REQ-003, REQ-004
  for (const product of productNames) {
    add(
      'CART-001',
      `add "${product}" to the cart`,
      async ({ inventory, cart }) => {
        const selected = await inventory.productSnapshot(product);

        await inventory.addToCart(product);

        await expect.soft(inventory.removeButton(product), 'button should change to Remove').toBeVisible();
        await inventory.header.expectCartCount(1, { soft: true });
        await inventory.header.openCart();
        await cart.expectContents([selected]);
      },
      product,
    );
  }

  // CART-002 | REQ-002, REQ-003, REQ-004
  add('CART-002', 'add all six products to the cart', async ({ inventory, cart }) => {
    const selected: ProductSnapshot[] = [];
    for (const [index, product] of productNames.entries()) {
      selected.push(await inventory.productSnapshot(product));
      await inventory.addToCart(product);
      await expect.soft(inventory.removeButton(product), `"${product}" should show Remove`).toBeVisible();
      await inventory.header.expectCartCount(index + 1, { soft: true });
    }

    await inventory.header.openCart();
    await cart.expectContents(selected);
  });

  // CART-003 | REQ-005, REQ-003
  for (const product of productNames) {
    add(
      'CART-003',
      `remove "${product}" from the product listing`,
      async ({ inventory, cart }) => {
        await test.step('precondition: product is in the cart', () => addProducts(inventory, [product]));

        await inventory.removeFromCart(product);

        await expect.soft(inventory.addButton(product), 'button should change back to Add to cart').toBeVisible();
        await inventory.header.expectCartCount(0, { soft: true });
        await inventory.header.openCart();
        await cart.expectContents([]);
      },
      product,
    );
  }

  // CART-004 | REQ-005, REQ-003
  for (const product of productNames) {
    add(
      'CART-004',
      `remove "${product}" from the cart page`,
      async ({ inventory, cart }) => {
        await test.step('precondition: product is in the cart', async () => {
          const selected = await addProducts(inventory, [product]);
          await inventory.header.openCart();
          await cart.expectContents(selected);
        });

        await cart.removeItem(product);

        await expect.soft(cart.line(product), 'line should disappear from the cart').toHaveCount(0);
        await cart.header.expectCartCount(0, { soft: true });
        await cart.continueShopping();
        await inventory.expectLoaded();
        await inventory.expectSelection([], productNames);
      },
      product,
    );
  }

  // CART-005 | REQ-006
  add('CART-005', 'cart stays consistent when navigating between listing and cart', async ({ page, inventory, cart }) => {
    const selected = await test.step('precondition: three products in the cart', () =>
      addProducts(inventory, navigationSubset),
    );

    await test.step('listing -> cart (cart icon)', async () => {
      await inventory.header.openCart();
      await cart.expectContents(selected);
      await cart.header.expectCartCount(selected.length, { soft: true });
    });
    await test.step('cart -> listing (Continue Shopping)', async () => {
      await cart.continueShopping();
      await inventory.expectLoaded();
      await inventory.expectSelection(navigationSubset, productNames);
    });
    await test.step('cart -> listing (browser Back)', async () => {
      await inventory.header.openCart();
      await cart.expectLoaded();
      await page.goBack();
      await inventory.expectLoaded();
      await inventory.expectSelection(navigationSubset, productNames);
    });
    await test.step('listing reloaded', async () => {
      await page.reload();
      await inventory.expectLoaded();
      await inventory.expectSelection(navigationSubset, productNames);
    });
    await test.step('cart reloaded', async () => {
      await inventory.header.openCart();
      await page.reload();
      await cart.expectContents(selected);
    });
  });

  // CART-006 | REQ-007, REQ-003, REQ-005
  add('CART-006', 'removing all products from the listing leaves an empty cart', async ({ inventory, cart }) => {
    await test.step('precondition: all six products in the cart', () => addProducts(inventory, productNames));

    for (const [index, product] of productNames.entries()) {
      await inventory.removeFromCart(product);
      await inventory.header.expectCartCount(productNames.length - index - 1, { soft: true });
    }

    await inventory.expectSelection([], productNames);
    await inventory.header.openCart();
    await cart.expectContents([]);
    await cart.header.expectCartCount(0);
  });

  add('CART-007', 'removing all products from the cart page leaves an empty cart', async ({ inventory, cart }) => {
    await test.step('precondition: all six products in the cart', async () => {
      const selected = await addProducts(inventory, productNames);
      await inventory.header.openCart();
      await cart.expectContents(selected);
    });

    for (const [index, product] of productNames.entries()) {
      await cart.removeItem(product);
      await expect.soft(cart.line(product), `"${product}" line should disappear`).toHaveCount(0);
      await cart.header.expectCartCount(productNames.length - index - 1, { soft: true });
    }

    await cart.expectContents([]);
    await cart.continueShopping();
    await inventory.expectLoaded();
    await inventory.expectSelection([], productNames);
  });

  return cases;
}

/** Logs in and checks the session starts with an empty cart (fresh browser context per test). */
export async function startSession(page: Page, account: Account): Promise<Pages> {
  const login = new LoginPage(page);
  const pages = { page, inventory: new InventoryPage(page), cart: new CartPage(page) };
  await login.goto();
  await login.login(account.username, account.password);
  await pages.inventory.expectLoaded();
  await pages.inventory.header.expectCartCount(0);
  return pages;
}
