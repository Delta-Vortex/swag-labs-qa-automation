import { toCents } from './money';

/**
 * Independent calculation of the expected product order (INV-002 to INV-005, INV-010).
 * Never uses an order displayed by the application.
 */
export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

/** Labels shown in the sort control. */
export const sortLabels: Readonly<Record<SortOption, string>> = {
  az: 'Name (A to Z)',
  za: 'Name (Z to A)',
  lohi: 'Price (low to high)',
  hilo: 'Price (high to low)',
};

export interface Sortable {
  name: string;
  price: string;
}

/**
 * The values an option sorts on, in the given order: names, or prices in whole cents.
 * Price orders deliberately contain no names: the requirements define no secondary order for
 * products with the same price, so any order between those products is accepted.
 */
export function sortKeys(option: SortOption, products: readonly Sortable[]): (string | number)[] {
  return option === 'az' || option === 'za' ? products.map((p) => p.name) : products.map((p) => toCents(p.price));
}

/** The sort keys in the order the option must display them. Does not change `products`. */
export function expectedSortKeys(option: SortOption, products: readonly Sortable[]): (string | number)[] {
  const names = products.map((p) => p.name);
  const cents = products.map((p) => toCents(p.price));
  const alphabetical = (a: string, b: string) => a.localeCompare(b, 'en', { sensitivity: 'base' });
  switch (option) {
    case 'az':
      return names.sort(alphabetical);
    case 'za':
      return names.sort((a, b) => alphabetical(b, a));
    case 'lohi':
      return cents.sort((a, b) => a - b);
    case 'hilo':
      return cents.sort((a, b) => b - a);
  }
}

/**
 * INV-010: selections that, starting from A-Z, make every one of the 12 possible switches
 * between two different options exactly once.
 */
export const allSwitches: readonly SortOption[] = [
  'za', 'az', 'lohi', 'az', 'hilo', 'za', 'lohi', 'za', 'hilo', 'lohi', 'hilo', 'az',
];
