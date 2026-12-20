import { type Locator, type Page, expect } from '@playwright/test';

/** Primary header shared by the product listing and the cart page. */
export class Header {
  readonly page: Page;
  readonly cartLink: Locator;
  readonly cartBadge: Locator;

  constructor(page: Page) {
    this.page = page;
    this.cartLink = page.locator('[data-test="shopping-cart-link"]');
    this.cartBadge = page.locator('[data-test="shopping-cart-badge"]');
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  /**
   * REQ-003 / REQ-007: the badge shows the exact number of products,
   * and is not shown at all when the cart is empty.
   * `soft` records a failure without stopping the test, so one run collects all evidence.
   */
  async expectCartCount(count: number, options: { soft?: boolean } = {}): Promise<void> {
    const check = options.soft ? expect.soft : expect;
    if (count === 0) {
      await check(this.cartBadge, 'cart badge should not be shown for an empty cart').toHaveCount(0);
    } else {
      await check(this.cartBadge, `cart badge should show ${count}`).toHaveText(String(count));
    }
  }
}
