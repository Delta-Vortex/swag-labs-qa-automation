/**
 * Publicly documented Swag Labs demo accounts (shown on https://www.saucedemo.com/).
 * Values can be overridden with environment variables if the environment changes.
 */
const PASSWORD = process.env.SWAG_PASSWORD ?? 'secret_sauce';

export const users = {
  standard: { username: 'standard_user', password: PASSWORD },
  lockedOut: { username: 'locked_out_user', password: PASSWORD },
  problem: { username: 'problem_user', password: PASSWORD },
} as const;

/** Accounts covered by the shopping cart suite. Both must meet the same requirements. */
export const cartUsers = [users.standard, users.problem] as const;

/** Accounts covered by the checkout suite (QA-003). Both must meet the same requirements. */
export const checkoutUsers = [users.standard, users.problem] as const;

/** Accounts covered by the inventory suite (QA-004). Both must meet the same requirements. */
export const inventoryUsers = [users.standard, users.problem] as const;

export const invalidPassword = 'wrong_password';

/** Exact error texts shown by the application. */
export const errorMessages = {
  credentialsMismatch: 'Epic sadface: Username and password do not match any user in this service',
  usernameRequired: 'Epic sadface: Username is required',
  passwordRequired: 'Epic sadface: Password is required',
  lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
  inventoryRequiresLogin: "Epic sadface: You can only access '/inventory.html' when you are logged in.",
} as const;
