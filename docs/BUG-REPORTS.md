# Bug Reports - Shopping cart

Defects found by the shopping cart suite (`tests/cart.spec.ts`). Each one is registered in `test-data/known-defects.ts`, so its cases run in the known-defect suite (`npm run test:known-defects`, `known-defects/`) instead of the regression suite, with the same assertions. When a bug is fixed, its known-defect tests start passing: re-test it, then delete its entries so the cases go back to the regression suite.

| Bug ID | Title | Severity | Account | Requirements |
|---|---|---|---|---|
| BUG-001 | "Add to cart" does nothing for three products | High | `problem_user` | REQ-001 (blocks verification of REQ-005 and REQ-007) |
| BUG-002 | "Remove" on the product listing does nothing for three products | Medium | `problem_user` | REQ-005 |

The known-defect reporter only counts a test as reproducing a bug when it fails on the assertion registered for that bug; any other failure or a pass is reported as unexpected (see the README).

`standard_user` showed no defects: all 22 cart cases passed for it in Chromium, Firefox and WebKit.

---

## BUG-001 - problem_user: "Add to cart" does nothing for Bolt T-Shirt, Fleece Jacket and Test.allTheThings() T-Shirt (Red)

| Field | Value |
|---|---|
| Severity | **High**: half of the catalogue cannot be bought by this account; no workaround |
| Affected account | `problem_user` (not reproduced with `standard_user`) |
| Environment | https://www.saucedemo.com/ - Chromium (Playwright 1.66.1, Windows 11); Chromium, Firefox, WebKit (GitHub Actions, ubuntu-latest) - 2026-12-20 |
| Requirements violated | REQ-001 (users must be able to add any available product). The cart badge and cart contents stay consistent with each other (nothing was added), so REQ-003/REQ-004 are not violated. REQ-002 is met for the addable products; adding all six fails only because of this defect. Blocks verification of REQ-005 for these products and of REQ-007 |
| Reproducibility | Always: every automated run so far (local Chromium 2026-12-20 and 2026-12-21; CI in Chromium, Firefox and WebKit). Verified per test, on the registered assertion, in [CI run 50693791113](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50693791113) (2026-12-21) |
| Status | Open |

**Preconditions**
- Fresh browser session with an empty cart (no cart badge shown).
- Logged in as `problem_user` / `secret_sauce`, on the Products page.

**Steps to reproduce**
1. On the Products page, click **Add to cart** for *Sauce Labs Bolt T-Shirt*.
2. Look at the product's button and the cart icon.
3. Click the cart icon.

**Expected behaviour**
- The button changes to **Remove**.
- The cart badge shows **1**.
- The cart contains *Sauce Labs Bolt T-Shirt*, $15.99, quantity 1.

**Actual behaviour**
- The button still says **Add to cart**.
- No cart badge appears.
- The cart page is empty.

The same happens for *Sauce Labs Fleece Jacket* and *Test.allTheThings() T-Shirt (Red)*. The other three products (Backpack, Bike Light, Onesie) can be added normally.

**Supporting evidence**
- Screenshot: [`docs/evidence/BUG-001-bolt-tshirt-not-added.png`](evidence/BUG-001-bolt-tshirt-not-added.png) (cart after the click: empty, no badge).
- Failure message: `button should change to Remove - expect(locator).toBeVisible() failed ... element(s) not found`; page snapshot shows the cart button as `Cart, empty`.
- Trace and video: run `npm run test:known-defects`, then `npx playwright show-trace test-results-known-defects/<test folder>/trace.zip`. In CI they are in the `playwright-report-known-defects` artifact of [the CI run](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50693791113).
- Reproducing test: `BUG-001 CART-001 [problem_user] add "Sauce Labs Bolt T-Shirt" to the cart`.

**Affected test cases (problem_user)**
- Direct reproductions (4 per browser): CART-001 (Bolt T-Shirt, Fleece Jacket, Red T-Shirt), CART-002 (add all six; fails on Bolt T-Shirt).
- Blocked, not additional reproductions (8 per browser): CART-003 and CART-004 for the same three products, CART-006, CART-007. Their precondition "add the product" fails because of this defect, so their own requirement cannot be tested.

---

## BUG-002 - problem_user: "Remove" on the product listing does nothing for Backpack, Bike Light and Onesie

| Field | Value |
|---|---|
| Severity | **Medium**: the product stays in the cart and the count stays wrong; workaround: remove it from the cart page |
| Affected account | `problem_user` (not reproduced with `standard_user`) |
| Environment | https://www.saucedemo.com/ - Chromium (Playwright 1.66.1, Windows 11); Chromium, Firefox, WebKit (GitHub Actions, ubuntu-latest) - 2026-12-20 |
| Requirements violated | REQ-005 (remove from the product listing). The badge keeps showing 1, but the product really is still in the cart, so the counter correctly reflects the cart contents: REQ-003 is not violated |
| Reproducibility | Always: every automated run so far (local Chromium 2026-12-20 and 2026-12-21; CI in Chromium, Firefox and WebKit). Verified per test, on the registered assertion, in [CI run 50693791113](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50693791113) (2026-12-21) |
| Status | Open |

**Preconditions**
- Fresh browser session with an empty cart.
- Logged in as `problem_user` / `secret_sauce`, on the Products page.

**Steps to reproduce**
1. Click **Add to cart** for *Sauce Labs Backpack*. The button changes to **Remove** and the badge shows 1 (works).
2. Click **Remove** for *Sauce Labs Backpack* on the Products page.
3. Look at the button and the badge, then open the cart.

**Expected behaviour**
- The button changes back to **Add to cart**.
- The cart badge disappears.
- The cart is empty.

**Actual behaviour**
- The button still says **Remove**.
- The badge still shows **1**.
- The cart still contains *Sauce Labs Backpack*, $29.99.

The same happens for *Sauce Labs Bike Light* and *Sauce Labs Onesie*. Removing these products **from the cart page** works (CART-004 passed for all three).

**Supporting evidence**
- Screenshot: [`docs/evidence/BUG-002-backpack-not-removed.png`](evidence/BUG-002-backpack-not-removed.png) (cart after Remove: Backpack still listed, badge 1).
- Failure message: `button should change back to Add to cart - expect(locator).toBeVisible() failed ... element(s) not found`; page snapshot shows the cart button as `Cart, 1 items`.
- Trace and video: as for BUG-001.
- Reproducing tests: `BUG-002 CART-003 [problem_user] remove "Sauce Labs Backpack" | "Sauce Labs Bike Light" | "Sauce Labs Onesie" from the product listing`.

**Affected test cases (problem_user)**
- Direct reproductions (3 per browser): CART-003 for Backpack, Bike Light and Onesie.
- Not verifiable: listing removal for the other three products, because they cannot be added (BUG-001).
