import { type Locator, type Page, expect } from '@playwright/test';

export interface CustomerInformation {
  firstName: string;
  lastName: string;
  postalCode: string;
}

/** Checkout step one: customer information. */
export class CheckoutInformationPage {
  readonly page: Page;
  readonly title: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly cancelButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.title = page.locator('[data-test="title"]');
    this.firstNameInput = page.locator('[data-test="firstName"]');
    this.lastNameInput = page.locator('[data-test="lastName"]');
    this.postalCodeInput = page.locator('[data-test="postalCode"]');
    this.continueButton = page.locator('[data-test="continue"]');
    this.cancelButton = page.locator('[data-test="cancel"]');
    this.errorMessage = page.locator('[data-test="error"]');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/checkout-step-one\.html$/);
    await expect(this.title).toHaveText('Checkout: Your Information');
    await expect(this.firstNameInput).toBeVisible();
    await expect(this.lastNameInput).toBeVisible();
    await expect(this.postalCodeInput).toBeVisible();
    await expect(this.continueButton).toBeVisible();
  }

  /**
   * Types key by key like a customer, because the form handles every keystroke.
   * An empty value means the customer left the field untouched.
   */
  async fill(info: CustomerInformation): Promise<void> {
    if (info.firstName !== '') await this.firstNameInput.pressSequentially(info.firstName);
    if (info.lastName !== '') await this.lastNameInput.pressSequentially(info.lastName);
    if (info.postalCode !== '') await this.postalCodeInput.pressSequentially(info.postalCode);
  }

  /** What the form actually holds, unmodified (whitespace is significant). */
  async values(): Promise<CustomerInformation> {
    return {
      firstName: await this.firstNameInput.inputValue(),
      lastName: await this.lastNameInput.inputValue(),
      postalCode: await this.postalCodeInput.inputValue(),
    };
  }

  async continue(): Promise<void> {
    await this.continueButton.click();
  }

  async cancel(): Promise<void> {
    await this.cancelButton.click();
  }
}
