import { type Locator, type Page, expect } from '@playwright/test';
import { readLines, type CartLine } from './CartPage';

/** Checkout step two: order overview with products and price summary. */
export class CheckoutOverviewPage {
  readonly page: Page;
  readonly title: Locator;
  readonly items: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;
  readonly cancelButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.title = page.locator('[data-test="title"]');
    this.items = page.locator('[data-test="inventory-item"]');
    this.subtotalLabel = page.locator('[data-test="subtotal-label"]');
    this.taxLabel = page.locator('[data-test="tax-label"]');
    this.totalLabel = page.locator('[data-test="total-label"]');
    this.finishButton = page.locator('[data-test="finish"]');
    this.cancelButton = page.locator('[data-test="cancel"]');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page, 'order overview should open').toHaveURL(/\/checkout-step-two\.html$/);
    await expect(this.title).toHaveText('Checkout: Overview');
    await expect(this.finishButton).toBeVisible();
  }

  async lines(): Promise<CartLine[]> {
    return readLines(this.items);
  }

  /** Everything displayed after the "$", as text, so wrong formatting (e.g. $2.4) is detected too. */
  async amount(label: Locator): Promise<string> {
    const text = (await label.innerText()).trim();
    return text.includes('$') ? text.slice(text.indexOf('$') + 1) : `no amount in "${text}"`;
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }

  async cancel(): Promise<void> {
    await this.cancelButton.click();
  }
}
