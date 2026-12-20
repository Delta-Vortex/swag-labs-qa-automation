# Bug Reports

Defects found by the shopping cart suite. Each one is registered in `test-data/known-defects.ts`, so its cases run in the known-defect suite (`npm run test:known-defects`) instead of the regression suite. When a bug is fixed, its known-defect tests start passing. Re-test it, then delete its entries so the cases go back to the regression suite.

## BUG-001 - problem_user: "Add to cart" does nothing for three products

| Field | Value |
|---|---|
| Severity | High (user cannot buy these products) |
| Requirements | REQ-001, REQ-002, REQ-003, REQ-004 |
| Account | `problem_user` (`standard_user` is not affected) |
| Environment | https://www.saucedemo.com/, Chromium, 2026-12-20 |
| Status | Open |

**Steps to reproduce**

1. Log in as `problem_user` / `secret_sauce`.
2. On the product listing, click **Add to cart** for *Sauce Labs Bolt T-Shirt*.

**Expected:** the button changes to **Remove**, the cart badge shows 1 and the product is in the cart.

**Actual:** nothing happens. The button still says **Add to cart**, there is no cart badge and the cart is empty. The same happens for *Sauce Labs Fleece Jacket* and *Test.allTheThings() T-Shirt (Red)*. The other three products can be added.

**Affected test cases (problem_user):** CART-001, CART-003 and CART-004 for the three products above, plus CART-002, CART-006 and CART-007 (they add all six products).

## BUG-002 - problem_user: "Remove" on the product listing does nothing for three products

| Field | Value |
|---|---|
| Severity | Medium (workaround: remove the item from the cart page) |
| Requirements | REQ-005, REQ-003 |
| Account | `problem_user` (`standard_user` is not affected) |
| Environment | https://www.saucedemo.com/, Chromium, 2026-12-20 |
| Status | Open |

**Steps to reproduce**

1. Log in as `problem_user` / `secret_sauce`.
2. Click **Add to cart** for *Sauce Labs Backpack*. The button changes to **Remove** and the badge shows 1.
3. Click **Remove** on the same product.

**Expected:** the button changes back to **Add to cart**, the cart badge disappears and the cart is empty.

**Actual:** nothing happens. The button still says **Remove** and the badge still shows 1. The same happens for *Sauce Labs Bike Light* and *Sauce Labs Onesie*. Removing these products from the cart page works.

**Affected test cases (problem_user):** CART-003 for Backpack, Bike Light and Onesie.

## Evidence

`npm run test:known-defects` reproduces both bugs and keeps a screenshot, trace and video for every case in `test-results-known-defects/` (HTML report in `playwright-report-known-defects/`).
