/**
 * Independent price calculation for checkout (CHK-005 to CHK-007).
 * Works in whole cents, so results do not depend on floating-point arithmetic,
 * and never uses a total displayed by the application.
 */
export const TAX_PERCENT = 8;

/** "$29.99" -> 2999. Throws on any other format instead of guessing. */
export function toCents(price: string): number {
  const match = /^\$(\d+)\.(\d{2})$/.exec(price);
  if (!match) throw new Error(`Unexpected price format: "${price}"`);
  return Number(match[1]) * 100 + Number(match[2]);
}

/** 2999 -> "29.99" */
export function formatCents(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

export interface OrderAmounts {
  subtotal: string;
  tax: string;
  total: string;
}

/** 8% of a whole number of cents is never exactly half a cent, so the rounding mode is irrelevant. */
export function expectedAmounts(prices: readonly string[]): OrderAmounts {
  const subtotal = prices.reduce((sum, price) => sum + toCents(price), 0);
  const tax = Math.round((subtotal * TAX_PERCENT) / 100);
  return { subtotal: formatCents(subtotal), tax: formatCents(tax), total: formatCents(subtotal + tax) };
}
