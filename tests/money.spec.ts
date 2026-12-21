import { test, expect } from '@playwright/test';
import { expectedAmounts, toCents } from '../support/money';

/** Unit tests for the price calculation the checkout suite relies on (hand-calculated values). */
test.describe('Expected order amounts', () => {
  test('tax is rounded up when the remainder is above half a cent', () => {
    // 29.99 * 8% = 2.3992
    expect(expectedAmounts(['$29.99'])).toEqual({ subtotal: '29.99', tax: '2.40', total: '32.39' });
  });

  test('tax is rounded down when the remainder is below half a cent', () => {
    // 10.05 * 8% = 0.804
    expect(expectedAmounts(['$10.05'])).toEqual({ subtotal: '10.05', tax: '0.80', total: '10.85' });
  });

  test('tax is calculated on the subtotal, not per product', () => {
    // 3 * 1.05 = 3.15, 8% = 0.252 -> 0.25. Rounded per product: 3 * 0.08 = 0.24.
    expect(expectedAmounts(['$1.05', '$1.05', '$1.05'])).toEqual({ subtotal: '3.15', tax: '0.25', total: '3.40' });
  });

  test('unexpected price formats are rejected', () => {
    for (const price of ['29.99', '$29.9', '$', '', '$1,029.99']) {
      expect(() => toCents(price), price).toThrow('Unexpected price format');
    }
  });
});
