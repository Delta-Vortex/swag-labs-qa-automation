import { type Locator, type Page, expect } from '@playwright/test';
import { Header } from './Header';
import { exactText, type ProductSnapshot } from '../test-data/products';
import type { SortOption } from '../support/sorting';

/** Everything the listing shows about a product. */
export interface ListedProduct extends ProductSnapshot {
  description: string;
  image: string;
}

export class InventoryPage {
  readonly page: Page;
  readonly header: Header;
  readonly title: Locator;
  readonly inventoryList: Locator;
  readonly inventoryItems: Locator;
  readonly sortControl: Locator;
  readonly menuButton: Locator;
  readonly logoutLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = new Header(page);
    this.title = page.locator('[data-test="title"]');
    this.inventoryList = page.locator('[data-test="inventory-list"]');
    this.inventoryItems = page.locator('[data-test="inventory-item"]');
    this.sortControl = page.locator('[data-test="product-sort-container"]');
    this.menuButton = page.locator('#react-burger-menu-btn');
    this.logoutLink = page.locator('[data-test="logout-sidebar-link"]');
  }

  async goto(): Promise<void> {
    await this.page.goto('/inventory.html');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/inventory\.html$/);
    await expect(this.title).toHaveText('Products');
    await expect(this.inventoryList).toBeVisible();
    await expect(this.inventoryItems.first()).toBeVisible();
  }

  async logout(): Promise<void> {
    await this.menuButton.click();
    await expect(this.logoutLink).toBeVisible();
    await this.logoutLink.click();
  }

  /** The product card whose name is exactly `name`. */
  productCard(name: string): Locator {
    return this.inventoryItems.filter({
      has: this.page.locator('[data-test="inventory-item-name"]').filter({ hasText: exactText(name) }),
    });
  }

  addButton(name: string): Locator {
    return this.productCard(name).getByRole('button', { name: 'Add to cart', exact: true });
  }

  removeButton(name: string): Locator {
    return this.productCard(name).getByRole('button', { name: 'Remove', exact: true });
  }

  /** Name and price as displayed on the listing at the moment the user selects the product. */
  async productSnapshot(name: string): Promise<ProductSnapshot> {
    const card = this.productCard(name);
    await expect(card, `product "${name}" should be listed exactly once`).toHaveCount(1);
    return {
      name: (await card.locator('[data-test="inventory-item-name"]').innerText()).trim(),
      price: (await card.locator('[data-test="inventory-item-price"]').innerText()).trim(),
    };
  }

  /** All products in the order displayed, read in one go so the list cannot change halfway. */
  async products(): Promise<ListedProduct[]> {
    return this.inventoryItems.evaluateAll((elements) =>
      elements.map((el) => {
        const text = (id: string) => el.querySelector(`[data-test="${id}"]`)?.textContent?.trim() ?? '';
        return {
          name: text('inventory-item-name'),
          description: text('inventory-item-desc'),
          price: text('inventory-item-price'),
          image: el.querySelector('img')?.getAttribute('src') ?? '',
        };
      }),
    );
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortControl.selectOption(option);
  }

  /** Opens the details page the way a customer does: by the product's name or its image. */
  async openProduct(name: string, via: 'name' | 'image' = 'name'): Promise<void> {
    const card = this.productCard(name);
    await (via === 'name' ? card.locator('[data-test="inventory-item-name"]') : card.locator('img')).click();
  }

  async addToCart(name: string): Promise<void> {
    await this.addButton(name).click();
  }

  async removeFromCart(name: string): Promise<void> {
    await this.removeButton(name).click();
  }

  /**
   * REQ-006: every selected product shows "Remove", every other product shows "Add to cart",
   * and the badge matches the number of selected products. Soft, so all mismatches are reported.
   */
  async expectSelection(selected: readonly string[], all: readonly string[]): Promise<void> {
    for (const name of all) {
      if (selected.includes(name)) {
        await expect.soft(this.removeButton(name), `"${name}" should show Remove`).toBeVisible();
      } else {
        await expect.soft(this.addButton(name), `"${name}" should show Add to cart`).toBeVisible();
      }
    }
    await this.header.expectCartCount(selected.length, { soft: true });
  }
}
