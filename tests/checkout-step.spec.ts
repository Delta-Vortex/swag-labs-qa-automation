import { test, expect, type Page } from '@playwright/test';
import { attemptCheckoutStep } from '../support/checkout-step';
import { checkoutMessages as messages } from '../support/checkout-messages';

/**
 * Tests for the empty-cart decision used by CO-009, on minimal local pages (no application needed).
 * They pin down that a crash, a failed navigation or a slow page can never count as a refusal.
 */
const attempt = async (page: Page, onClick: string, attributes = '') => {
  await page.setContent(`<main><button id="go" ${attributes} onclick="${onClick}">Checkout</button></main>`);
  return attemptCheckoutStep({
    control: page.locator('#go'),
    next: page.locator('#next'),
    error: page.locator('#error'),
  });
};
const show = (id: string, text: string) => `document.querySelector('main').innerHTML = '<p id=${id}>${text}</p>'`;

test.describe('Empty-cart checkout step', () => {
  test('next step opens: continued', async ({ page }) => {
    expect(await attempt(page, show('next', 'Overview'))).toBe('continued');
  });

  test('disabled button: refused', async ({ page }) => {
    expect(await attempt(page, '', 'disabled')).toBe('refused');
  });

  test('error about the cart: refused', async ({ page }) => {
    expect(await attempt(page, show('error', 'Your cart is empty'))).toBe('refused');
  });

  test('unrelated error is not a refusal', async ({ page }) => {
    await expect(attempt(page, show('error', 'Something went wrong'))).rejects.toThrow(messages.refusalReason);
  });

  test('crash to a blank page is not a refusal', async ({ page }) => {
    await expect(attempt(page, "document.body.innerHTML = ''")).rejects.toThrow(messages.stepOutcome);
  });

  test('click without any effect (failed navigation) is not a refusal', async ({ page }) => {
    await expect(attempt(page, '')).rejects.toThrow(messages.stepOutcome);
  });

  test('page that is too slow is not a refusal', async ({ page }) => {
    await expect(attempt(page, `setTimeout(() => { ${show('next', 'Overview')} }, 8000)`)).rejects.toThrow(messages.stepOutcome);
  });

  test('missing button is not a refusal', async ({ page }) => {
    await expect(attempt(page, '', 'hidden')).rejects.toThrow(messages.stepAvailable);
  });
});
