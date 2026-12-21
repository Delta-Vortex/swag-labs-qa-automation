/** Products offered on the Swag Labs listing (all six are "available products" for REQ-001). */
export const productNames = [
  'Sauce Labs Backpack',
  'Sauce Labs Bike Light',
  'Sauce Labs Bolt T-Shirt',
  'Sauce Labs Fleece Jacket',
  'Sauce Labs Onesie',
  'Test.allTheThings() T-Shirt (Red)',
] as const;

export type ProductName = (typeof productNames)[number];

/** Subset used for the navigation scenario (REQ-006). */
export const navigationSubset: readonly ProductName[] = [
  'Sauce Labs Backpack',
  'Sauce Labs Bike Light',
  'Sauce Labs Onesie',
];

/** Multi-product order for checkout: the products problem_user can add despite BUG-001. */
export const multiProductOrder: readonly ProductName[] = navigationSubset;

export interface ProductSnapshot {
  name: string;
  price: string;
}

/** Regex matching `text` exactly (product names contain regex characters such as `(` and `.`). */
export function exactText(text: string): RegExp {
  return new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
}
