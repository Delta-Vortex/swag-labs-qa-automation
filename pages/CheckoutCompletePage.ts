import { type Locator, type Page, expect } from '@playwright/test';

/** Order confirmation. */
export class CheckoutCompletePage {
  readonly page: Page;
  readonly title: Locator;
  readonly confirmation: Locator;

  constructor(page: Page) {
    this.page = page;
    this.title = page.locator('[data-test="title"]');
    this.confirmation = page.locator('[data-test="complete-header"]');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page, 'order confirmation should open').toHaveURL(/\/checkout-complete\.html$/);
    await expect(this.title).toHaveText('Checkout: Complete!');
    await expect(this.confirmation).toBeVisible();
    await expect(this.confirmation).toHaveText(/thank you for your order/i);
  }
}
