# Bug Reports - Shopping cart, checkout and inventory

Defects found by the shopping cart (`tests/cart.spec.ts`), checkout (`tests/checkout.spec.ts`) and inventory (`tests/inventory.spec.ts`) suites. Each one is registered in `test-data/known-defects.ts`, so its cases run in the known-defect suite (`npm run test:known-defects`, `known-defects/`) instead of the regression suite, with the same assertions. When a bug is fixed, its known-defect tests start passing: re-test it, then delete its entries so the cases go back to the regression suite.

| Bug ID | Title | Severity | Account | Requirements |
|---|---|---|---|---|
| BUG-001 | "Add to cart" does nothing for three products | High | `problem_user` | REQ-001 (blocks verification of REQ-005 and REQ-007) |
| BUG-002 | "Remove" on the product listing does nothing for three products | Medium | `problem_user` | REQ-005 |
| BUG-003 | Checkout accepts whitespace-only first name, last name and postal code | Medium | `standard_user` | CHK-002 |
| BUG-004 | An order can be completed with an empty cart | High | `standard_user` | CHK-010 |
| BUG-005 | Last Name cannot be entered at checkout; typing overwrites First Name | Critical | `problem_user` | CHK-003 (blocks most of CHK-002 to CHK-010) |
| BUG-006 | Sorting does nothing | High | `problem_user` | INV-003, INV-004, INV-005, INV-010 (blocks verification of INV-002, INV-006 and INV-009) |
| BUG-007 | Every product link opens the wrong product | High | `problem_user` | INV-007 |
| BUG-008 | All six products show the same unrelated image | Medium | `problem_user` | None of the QA-004 criteria; matches the reported "inconsistent product information" |

The known-defect reporter only counts a test as reproducing a bug when it fails on the assertion registered for that bug; any other failure or a pass is reported as unexpected (see the README).

`standard_user` showed no **cart** defects: all 22 cart cases passed for it in Chromium, Firefox and WebKit. It showed no **inventory** defects either: all 28 inventory cases passed in Chromium, Firefox and WebKit.

---

## BUG-001 - problem_user: "Add to cart" does nothing for Bolt T-Shirt, Fleece Jacket and Test.allTheThings() T-Shirt (Red)

| Field | Value |
|---|---|
| Severity | **High**: half of the catalogue cannot be bought by this account; no workaround. Blocks a release of the application |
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
- Checkout (QA-003), also blocked and not additional reproductions (5 per browser): CO-005 all six products; CO-006 Bolt T-Shirt, Fleece Jacket, Red T-Shirt and all six products.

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

---

## BUG-003 - Checkout accepts whitespace-only first name, last name and postal code

| Field | Value |
|---|---|
| Severity | **Medium**: checkout continues without usable customer or delivery information |
| Affected account | `standard_user`. Not verifiable for `problem_user` (blocked by BUG-005) |
| Environment | https://www.saucedemo.com/ - Chromium (Playwright 1.66.1, Windows 11); Chromium, Firefox, WebKit (GitHub Actions, ubuntu-latest) - 2026-12-21 |
| Requirement violated | CHK-002 (whitespace-only values are invalid) |
| Reproducibility | Always: 2 of 2 local runs, for each of the three fields; also in Chromium, Firefox and WebKit in [CI run 50788338356](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50788338356) |
| Status | Open |

**Preconditions**
- Logged in as `standard_user` / `secret_sauce`, with *Sauce Labs Backpack* in the cart.

**Steps to reproduce**
1. Open the cart and click **Checkout**.
2. Type three spaces in **First Name**, `Customer` in **Last Name** and `0150` in **Zip/Postal Code**.
3. Click **Continue**.

**Expected behaviour**
- An error is shown and the customer stays on *Checkout: Your Information*, as happens when the field is empty.

**Actual behaviour**
- No error. *Checkout: Overview* opens with the **Finish** button available. (The test stops here; it does not place the order.)

The same happens with three spaces in **Last Name** or **Zip/Postal Code**. Completely empty fields are rejected correctly (CO-002 passed).

**Supporting evidence**
- Screenshot: [`docs/evidence/BUG-003-whitespace-first-name-accepted.png`](evidence/BUG-003-whitespace-first-name-accepted.png) (overview reached with a whitespace-only first name).
- Failure message: `checkout must not proceed to the order overview`; received URL `https://www.saucedemo.com/checkout-step-two.html`.
- Reproducing tests: `BUG-003 CO-003 [standard_user] whitespace-only first name | last name | postal code is rejected`.

**Affected test cases**: 3 direct reproductions per browser.

---

## BUG-004 - An order can be completed with an empty cart

| Field | Value |
|---|---|
| Severity | **High**: the application confirms and "dispatches" orders that contain no products |
| Affected account | `standard_user`. Not verifiable for `problem_user` (blocked by BUG-005) |
| Environment | https://www.saucedemo.com/ - Chromium (Playwright 1.66.1, Windows 11); Chromium, Firefox, WebKit (GitHub Actions, ubuntu-latest) - 2026-12-21 |
| Requirement violated | CHK-010 |
| Reproducibility | Always: 2 of 2 local runs; also in Chromium, Firefox and WebKit in [CI run 50788338356](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50788338356) |
| Status | Open |

**Preconditions**
- Fresh browser session, logged in as `standard_user` / `secret_sauce`, cart empty (no badge).

**Steps to reproduce**
1. Click the cart icon. The cart is empty.
2. Click **Checkout**.
3. Enter `Test`, `Customer`, `0150` and click **Continue**.
4. Click **Finish**.

**Expected behaviour**
- The customer is stopped before the order is completed. The requirement does not say at which step.

**Actual behaviour**
- No step refuses the empty cart. *Checkout: Complete!* opens with "Thank you for your order!".

**Supporting evidence**
- Screenshot: [`docs/evidence/BUG-004-empty-cart-order-confirmed.png`](evidence/BUG-004-empty-cart-order-confirmed.png).
- Failure message: `an order must not be completed with an empty cart`. The test checks that the cart has no lines before it starts checkout.
- Reproducing test: `BUG-004 CO-009 [standard_user] an order cannot be completed with an empty cart`.

**Affected test cases**: 1 direct reproduction per browser.

---

## BUG-005 - problem_user: Last Name cannot be entered at checkout; typing overwrites First Name

| Field | Value |
|---|---|
| Severity | **Critical** for this account: the customer cannot get past the information page, so no order can be placed |
| Affected account | `problem_user` (not reproduced with `standard_user`) |
| Environment | https://www.saucedemo.com/ - Chromium (Playwright 1.66.1, Windows 11); Chromium, Firefox, WebKit (GitHub Actions, ubuntu-latest) - 2026-12-21 |
| Requirement violated | CHK-003. Blocks verification of CHK-004 to CHK-007, CHK-009 and CHK-010, and parts of CHK-002 and CHK-008 |
| Reproducibility | Always: 2 of 2 local runs, with the value set at once (run 8) and typed key by key (run 9); also in Chromium, Firefox and WebKit in [CI run 50788338356](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50788338356) |
| Status | Open |

**Preconditions**
- Logged in as `problem_user` / `secret_sauce`, with *Sauce Labs Backpack* in the cart.

**Steps to reproduce**
1. Open the cart and click **Checkout**.
2. Type `Test` in **First Name**.
3. Type `Customer` in **Last Name**.
4. Type `0150` in **Zip/Postal Code** and click **Continue**.

**Expected behaviour**
- The fields hold `Test`, `Customer` and `0150`, and *Checkout: Overview* opens.

**Actual behaviour**
- **Last Name** stays empty. Each character typed there replaces the content of **First Name**, which ends up as `r`.
- **Continue** shows "Error: Last Name is required" and the customer cannot proceed.

**Supporting evidence**
- Screenshot: [`docs/evidence/BUG-005-last-name-lost.png`](evidence/BUG-005-last-name-lost.png).
- Failure message: `form should hold the entered customer information`; expected `Test` / `Customer`, received `r` / empty.
- Reproducing test: `BUG-005 CO-004 [problem_user] valid customer information leads to the order overview`.

**Affected test cases (problem_user)**
- Direct reproduction (1 per browser): CO-004.
- Blocked, not additional reproductions (15 per browser): CO-002 (first name, postal code), CO-003 x3, CO-005 (one, three products), CO-006 (Backpack, Bike Light, Onesie, three products), CO-007 (overview), CO-008 x2, CO-009.
- CO-002 and CO-003 are counted as blocked because the form would reject the input for the wrong reason (missing last name), which would look like a pass.

**Evidence for BUG-003 to BUG-005:** trace and video are created by `npm run test:known-defects` in `test-results-known-defects/`, and in CI in the `playwright-report-known-defects` artifact.

---

## BUG-006 - problem_user: sorting does nothing

| Field | Value |
|---|---|
| Severity | **High**: the complete sorting function is unusable for this account and there is no workaround |
| Affected account | `problem_user` (not reproduced with `standard_user`) |
| Environment | https://www.saucedemo.com/ - Chromium (Playwright 1.66.1, Windows 11); Chromium, Firefox, WebKit (GitHub Actions, ubuntu-latest) - 2026-12-21 |
| Requirements violated | INV-003, INV-004, INV-005, INV-010. Blocks verification of INV-002, INV-006, INV-009 and one INV-007 case |
| Reproducibility | Always: 2 of 2 local runs (runs 12 and 13) and in Chromium, Firefox and WebKit in [CI run 50858256735](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50858256735), for all three options that differ from the initial order |
| Status | Open |

**Preconditions**
- Logged in as `problem_user` / `secret_sauce`, on the Products page. The list is in A-Z order.

**Steps to reproduce**
1. Open the sort control at the top right.
2. Select **Name (Z to A)**.
3. Look at the order of the products and at the sort control.

**Expected behaviour**
- *Test.allTheThings() T-Shirt (Red)* is first and *Sauce Labs Backpack* is last. The control shows **Name (Z to A)**.

**Actual behaviour**
- The order does not change: *Sauce Labs Backpack* is still first. The control still shows **Name (A to Z)**.

**Price (low to high)** and **Price (high to low)** do not change the list either: it stays $29.99, $9.99, $15.99, $49.99, $7.99, $15.99.

**Supporting evidence**
- Screenshot: [`docs/evidence/BUG-006-sort-not-applied.png`](evidence/BUG-006-sort-not-applied.png) (after selecting Z-A).
- Failure message: `products should be displayed in order "Name (Z to A)"`.
- Not an automation problem: the trace shows that the option `za` was selected in the control, and the same step sorts the list for `standard_user`.
- Reproducing tests: `BUG-006 INV-003 | INV-004 | INV-005 | INV-010 [problem_user]`.

**Affected test cases (problem_user)**
- Direct reproductions (4 per browser): INV-003, INV-004, INV-005, INV-010.
- Blocked, not additional reproductions (8 per browser): INV-002, INV-006 x4, INV-007 (after sorting), INV-009 x2.
- INV-002 (A-Z) is blocked and not passed: the list is only in A-Z order because it opens that way, which says nothing about sorting.

---

## BUG-007 - problem_user: every product link opens the wrong product

| Field | Value |
|---|---|
| Severity | **High**: customers get the name, description and price of another product, and the details of the Fleece Jacket cannot be reached from its own link |
| Affected account | `problem_user` (not reproduced with `standard_user`) |
| Environment | https://www.saucedemo.com/ - Chromium (Playwright 1.66.1, Windows 11); Chromium, Firefox, WebKit (GitHub Actions, ubuntu-latest) - 2026-12-21 |
| Requirement violated | INV-007 |
| Reproducibility | Always: 2 of 2 local runs (runs 12 and 13) and in Chromium, Firefox and WebKit in [CI run 50858256735](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50858256735), for all six products, through both the name and the image |
| Status | Open |

**Preconditions**
- Logged in as `problem_user` / `secret_sauce`, on the Products page.

**Steps to reproduce**
1. Click the name (or the image) of *Sauce Labs Backpack*, $29.99.
2. Look at the details page.

**Expected behaviour**
- The details page shows *Sauce Labs Backpack*, its description and $29.99.

**Actual behaviour**
- The details page shows another product:

| Selected on the listing | Shown on the details page |
|---|---|
| Sauce Labs Backpack, $29.99 | Sauce Labs Fleece Jacket, $49.99 |
| Sauce Labs Bike Light, $9.99 | Sauce Labs Bolt T-Shirt, $15.99 |
| Sauce Labs Bolt T-Shirt, $15.99 | Sauce Labs Onesie, $7.99 |
| Sauce Labs Fleece Jacket, $49.99 | "ITEM NOT FOUND", price "$√-1", with an active "Add to cart" button |
| Sauce Labs Onesie, $7.99 | Test.allTheThings() T-Shirt (Red), $15.99 |
| Test.allTheThings() T-Shirt (Red), $15.99 | Sauce Labs Backpack, $29.99 |

**Supporting evidence**
- Screenshots: [`BUG-007-backpack-opens-fleece-jacket.png`](evidence/BUG-007-backpack-opens-fleece-jacket.png), [`BUG-007-fleece-jacket-not-found.png`](evidence/BUG-007-fleece-jacket-not-found.png).
- Failure message: `details page should show the name of the selected product`; description and price are also reported as different.
- Reproducing tests: `BUG-007 INV-007 [problem_user] opening "<product>" by its name | image shows the same product`.

**Affected test cases**: 12 direct reproductions per browser (six products, by name and by image).

---

## BUG-008 - problem_user: all six products show the same unrelated image

| Field | Value |
|---|---|
| Severity | **Medium**: customers cannot see what the products look like on the listing; name, description and price are present |
| Affected account | `problem_user` (not reproduced with `standard_user`) |
| Environment | https://www.saucedemo.com/ - Chromium (Playwright 1.66.1, Windows 11); Chromium, Firefox, WebKit (GitHub Actions, ubuntu-latest) - 2026-12-21 |
| Requirement violated | None of INV-001 to INV-010 mentions images. Reported because it matches the customer complaint about inconsistent product information. To be confirmed by the product owner |
| Reproducibility | Always: 2 of 2 local runs (runs 12 and 13) and in Chromium, Firefox and WebKit in [CI run 50858256735](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50858256735) |
| Status | Open |

**Preconditions**
- None.

**Steps to reproduce**
1. Log in as `problem_user` / `secret_sauce`.
2. Look at the product images on the Products page.

**Expected behaviour**
- Every product shows its own image, as for `standard_user`.

**Actual behaviour**
- All six products show the same photo of a dog (`sl-404-*.jpg`). The image itself loads correctly.

**Supporting evidence**
- Screenshot: [`docs/evidence/BUG-008-same-image-for-all-products.png`](evidence/BUG-008-same-image-for-all-products.png).
- Failure message: `every product should show its own image`; expected 6 different images, received 1.
- Reproducing test: `BUG-008 INV-IMG [problem_user] every product shows its own image`.

**Affected test cases**: 1 direct reproduction per browser.

**Evidence for BUG-006 to BUG-008:** trace and video are created by `npm run test:known-defects` in `test-results-known-defects/`, and in CI in the `playwright-report-known-defects` artifact.
