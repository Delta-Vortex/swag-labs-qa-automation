import { type Locator, type Page, expect } from '@playwright/test';
import { Header } from './Header';
import { exactText, type ProductSnapshot } from '../test-data/products';

export interface CartLine extends ProductSnapshot {
  quantity: string;
}

/** Reads product lines. The cart and the checkout overview use the same markup. */
export function readLines(items: Locator): Promise<CartLine[]> {
  return items.evaluateAll((elements) =>
    elements.map((el) => ({
      name: el.querySelector('[data-test="inventory-item-name"]')?.textContent?.trim() ?? '',
      price: el.querySelector('[data-test="inventory-item-price"]')?.textContent?.trim() ?? '',
      quantity: el.querySelector('[data-test="item-quantity"]')?.textContent?.trim() ?? '',
    })),
  );
}

/** Order is not a requirement, so lines are compared sorted by name. */
export function sortedLines(lines: readonly CartLine[]): CartLine[] {
  return [...lines].sort((a, b) => a.name.localeCompare(b.name));
}

export class CartPage {
  readonly page: Page;
  readonly header: Header;
  readonly title: Locator;
  readonly items: Locator;
  readonly continueShoppingButton: Locator;
  readonly checkoutButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = new Header(page);
    this.title = page.locator('[data-test="title"]');
    // On cart.html the only inventory items are the cart lines.
    this.items = page.locator('[data-test="inventory-item"]');
    this.continueShoppingButton = page.locator('[data-test="continue-shopping"]');
    this.checkoutButton = page.locator('[data-test="checkout"]');
  }

  async goto(): Promise<void> {
    await this.page.goto('/cart.html');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/cart\.html$/);
    await expect(this.title).toHaveText('Your Cart');
    await expect(this.checkoutButton).toBeVisible();
  }

  line(name: string): Locator {
    return this.items.filter({
      has: this.page.locator('[data-test="inventory-item-name"]').filter({ hasText: exactText(name) }),
    });
  }

  async removeItem(name: string): Promise<void> {
    await this.line(name).getByRole('button', { name: 'Remove', exact: true }).click();
  }

  async continueShopping(): Promise<void> {
    await this.continueShoppingButton.click();
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }

  async lines(): Promise<CartLine[]> {
    return readLines(this.items);
  }

  /**
   * REQ-003 / REQ-004: the cart holds exactly the selected products, once each,
   * with the name and price shown on the listing. Order is not a requirement, so lines are sorted.
   */
  async expectContents(expected: readonly ProductSnapshot[]): Promise<void> {
    await this.expectLoaded();
    await expect.soft(this.items, `cart should contain ${expected.length} line(s)`).toHaveCount(expected.length);
    const actual = sortedLines(await this.lines());
    const wanted = sortedLines(expected.map((p) => ({ ...p, quantity: '1' })));
    expect(actual, 'cart lines (name, price, quantity)').toEqual(wanted);
  }
}
