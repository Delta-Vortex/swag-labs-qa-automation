import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';
import { users, invalidPassword, errorMessages } from '../test-data/users';

/**
 * Login regression suite for Swag Labs.
 * Every test gets its own fresh browser context (Playwright default), so no test
 * depends on state, cookies or order from another test.
 */
test.describe('Login functionality', () => {
  let loginPage: LoginPage;
  let inventoryPage: InventoryPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
    await loginPage.goto();
  });

  test('TC-001 valid credentials give access to the product page', async () => {
    await loginPage.login(users.standard.username, users.standard.password);

    await inventoryPage.expectLoaded();
    await expect(loginPage.errorMessage).toBeHidden();
  });

  test('TC-002 incorrect password is rejected with an error', async ({ page }) => {
    await loginPage.login(users.standard.username, invalidPassword);

    await loginPage.expectError(errorMessages.credentialsMismatch);
    await loginPage.expectOnLoginPage();
    // Rejected login must not have created a session.
    await inventoryPage.goto();
    await loginPage.expectOnLoginPage();
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  test('TC-003 empty username shows a validation message', async () => {
    await loginPage.login(undefined, users.standard.password);

    await loginPage.expectError(errorMessages.usernameRequired);
    await loginPage.expectOnLoginPage();
  });

  test('TC-004 empty password shows a validation message', async () => {
    await loginPage.login(users.standard.username, undefined);

    await loginPage.expectError(errorMessages.passwordRequired);
    await loginPage.expectOnLoginPage();
  });

  test('TC-005 locked-out account is denied access', async ({ page }) => {
    await loginPage.login(users.lockedOut.username, users.lockedOut.password);

    await loginPage.expectError(errorMessages.lockedOut);
    await loginPage.expectOnLoginPage();

    // Direct access attempt must be explicitly denied, not just redirected.
    await inventoryPage.goto();
    await loginPage.expectOnLoginPage();
    await loginPage.expectError(errorMessages.inventoryRequiresLogin);
    await expect(inventoryPage.inventoryList).toBeHidden();
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  test('TC-006 logout returns the user to the login page', async ({ page }) => {
    await loginPage.login(users.standard.username, users.standard.password);
    await inventoryPage.expectLoaded();

    await inventoryPage.logout();

    await loginPage.expectOnLoginPage();
    // Session must be gone: the product page is no longer reachable.
    await inventoryPage.goto();
    await loginPage.expectError(errorMessages.inventoryRequiresLogin);
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  test('TC-007 product page cannot be accessed without logging in', async ({ page }) => {
    await inventoryPage.goto();

    await loginPage.expectOnLoginPage();
    await loginPage.expectError(errorMessages.inventoryRequiresLogin);
    await expect(inventoryPage.inventoryList).toBeHidden();
    await expect(page).not.toHaveURL(/inventory\.html/);
  });
});

test.describe('Login page - additional checks', () => {
  test('error message can be dismissed', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(undefined, undefined);
    await loginPage.expectError(errorMessages.usernameRequired);

    await loginPage.errorCloseButton.click();

    await expect(loginPage.errorMessage).toBeHidden();
  });

  test('password field masks its input', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');
  });
});
