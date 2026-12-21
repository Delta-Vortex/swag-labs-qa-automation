import { expect, type Locator } from '@playwright/test';
import { checkoutMessages as messages } from './checkout-messages';

export type StepOutcome = 'continued' | 'refused';

/** A refusal must be about the cart. Any other error is not evidence of empty-cart handling. */
const CART_REASON = /\b(cart|basket|items?|products?)\b/i;

export interface CheckoutStep {
  /** The button that takes the customer to the next step. */
  control: Locator;
  /** Element that is only shown when the next step has opened. */
  next: Locator;
  /** The application's error message. */
  error: Locator;
}

/**
 * Tries one checkout step with an empty cart and returns what was positively observed:
 *  - 'continued': the next step opened.
 *  - 'refused':   the button is shown but disabled, or an error about the cart is shown.
 * Everything else FAILS: missing button, blank page, failed navigation, slow page, unrelated error.
 * "The next page did not appear" is never treated as a refusal.
 */
export async function attemptCheckoutStep({ control, next, error }: CheckoutStep): Promise<StepOutcome> {
  await expect(control, messages.stepAvailable).toBeVisible();
  if (await control.isDisabled()) return 'refused';

  await control.click();

  await expect(next.or(error).first(), messages.stepOutcome).toBeVisible();
  if (await next.isVisible()) return 'continued';
  await expect(error, messages.refusalReason).toHaveText(CART_REASON);
  return 'refused';
}
