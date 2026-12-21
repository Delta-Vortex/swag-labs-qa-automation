import { test, expect } from '@playwright/test';
import { allSwitches, expectedSortKeys, sortKeys } from '../support/sorting';

/** Unit tests for the order calculation the inventory suite relies on (expected values written by hand). */
const products = [
  { name: 'Bike', price: '$9.99' },
  { name: 'Tent', price: '$100.00' },
  { name: 'Apple', price: '$15.99' },
  { name: 'Coat', price: '$15.99' },
];

test.describe('Expected product order', () => {
  test('names are ordered alphabetically in both directions', () => {
    expect(expectedSortKeys('az', products)).toEqual(['Apple', 'Bike', 'Coat', 'Tent']);
    expect(expectedSortKeys('za', products)).toEqual(['Tent', 'Coat', 'Bike', 'Apple']);
  });

  test('prices are ordered as numbers, not as text', () => {
    // As text the ascending order would be $100.00, $15.99, $15.99, $9.99.
    expect(expectedSortKeys('lohi', products)).toEqual([999, 1599, 1599, 10000]);
    expect(expectedSortKeys('hilo', products)).toEqual([10000, 1599, 1599, 999]);
  });

  test('products with the same price are accepted in either order', () => {
    const [bike, tent, apple, coat] = products;
    for (const displayed of [[bike, apple, coat, tent], [bike, coat, apple, tent]]) {
      expect(sortKeys('lohi', displayed)).toEqual(expectedSortKeys('lohi', products));
    }
  });

  test('the calculation does not change its input', () => {
    const before = structuredClone(products);
    expectedSortKeys('hilo', products);
    expect(products).toEqual(before);
  });

  test('the INV-010 sequence makes all 12 switches between two options exactly once', () => {
    const switches = allSwitches.map((to, i) => `${i === 0 ? 'az' : allSwitches[i - 1]}>${to}`);
    expect(new Set(switches).size).toBe(12);
    expect(switches.filter((s) => s.split('>')[0] === s.split('>')[1])).toEqual([]);
  });
});
