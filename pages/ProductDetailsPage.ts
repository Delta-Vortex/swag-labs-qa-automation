import { type Locator, type Page, expect } from '@playwright/test';
import { Header } from './Header';

/** Product details page (inventory-item.html). */
export class ProductDetailsPage {
  readonly page: Page;
  readonly header: Header;
  readonly name: Locator;
  readonly description: Locator;
  readonly price: Locator;
  readonly backButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = new Header(page);
    this.name = page.locator('[data-test="inventory-item-name"]');
    this.description = page.locator('[data-test="inventory-item-desc"]');
    this.price = page.locator('[data-test="inventory-item-price"]');
    this.backButton = page.locator('[data-test="back-to-products"]');
  }

  /** A details page is open. Does not check WHICH product it shows. */
  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/inventory-item\.html\?id=/);
    await expect(this.backButton).toBeVisible();
    await expect(this.name).toBeVisible();
  }

  async backToProducts(): Promise<void> {
    await this.backButton.click();
  }
}
