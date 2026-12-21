import { sortLabels, type SortOption } from './sorting';

/**
 * Assertion messages shared by the inventory scenarios and the known-defect registry, so the
 * registered failure cannot drift from the assertion. Free of Playwright imports, because the
 * registry is also loaded by the reporter.
 */
export const inventoryMessages = {
  sorted: (option: SortOption) => `products should be displayed in order "${sortLabels[option]}"`,
  sortedPrecondition: (option: SortOption) => `products should be displayed in order "${sortLabels[option]}" before continuing`,
  detailsName: 'details page should show the name of the selected product',
  detailsDescription: 'details page should show the description from the listing',
  detailsPrice: 'details page should show the price from the listing',
  ownImage: 'every product should show its own image',
} as const;
