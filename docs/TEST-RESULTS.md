# Test Execution Results

- [Framework and CI (Run 15 to 17, QA-005)](#framework-and-ci-qa-005)
- [Inventory assignment (Run 12 and later, QA-004)](#inventory-assignment-qa-004)
- [Checkout assignment (Run 8 to 11, QA-003)](#checkout-assignment-qa-003)
- [Shopping cart assignment (Run 3 to 7, including QA-002.1)](#shopping-cart-assignment)
- [Login assignment (Run 1 and 2)](#login-assignment)

## Framework and CI (QA-005)

Requirements FW-001 to FW-010. No scenario or assertion changed, and no new application defect was found. Settings, causes and measurements: [`FRAMEWORK-AND-CI.md`](FRAMEWORK-AND-CI.md).

### Run 15 - local, Chromium

- **Date:** 2026-12-21
- **Environment:** Windows 11, Playwright 1.66.1, Chromium, branch `refactor/framework-scalability`
- **Commands:** `npx playwright test --project=chromium`, `npm run test:known-defects`
- **Regression:** **128 passed, 0 failed** (45 s): the 126 of run 14 and 2 new unit tests
- **Known-defect suite:** 65 executed, status *as registered* (29 reproduced, 36 blocked, 0 unexpected). CART-002 for `problem_user` ran to its end for the first time (42 s)

### Run 16 - GitHub Actions, first parallel run

- **Run:** [Playwright Tests #17](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50874836913) on PR #5
- **Result:** failed. **Environment problem**, no test failure: the browser installation in `regression (webkit)` stopped because a package server answered 403, so no regression test ran in WebKit
- **All other browser jobs** finished and passed, and `verify` failed because of the missing WebKit result. This confirms FW-002 and FW-003 in a real failure
- **Follow-up:** the installation (not the tests) is tried up to three times, and Firefox evidence was reduced

### Run 17 - GitHub Actions, all browsers

- **Run:** [Playwright Tests #18](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50877920231) on PR #5, commit `7bb41f5`
- **Result:** all 8 jobs passed (5 min 55 s)

| Browser | Regression | Known defects (as registered) | Total |
|---|---|---|---|
| Chromium | 128 | 65 | 193 |
| Firefox | 128 | 65 | 193 |
| WebKit | 128 | 65 | 193 |
| **Total** | **384** | **195** | **579** |

The counts follow from the checks: `verify` passes only if every browser reported both suites, every regression test passed, every registered defect behaved as registered, and at least 193 tests ran per browser.

### Correction to earlier runs

In runs 13 and 14 (and earlier known-defect runs since run 3) CART-002 for `problem_user` was counted as a direct reproduction of BUG-001 although it could reach the 30 second test timeout before its last check. This was confirmed in the evidence of a local run on 2026-12-21. BUG-001 is not affected: its registered assertion failed first. Since QA-005 the case has 60 seconds, and a case that runs out of time is reported as an unexpected failure.

### Requirement status (QA-005)

| ID | Status | Evidence |
|---|---|---|
| FW-001 parallel browsers | Met | Six browser jobs, runs 16 and 17 |
| FW-002 one failure does not stop the others | Met | Run 16 |
| FW-003 missing results fail CI | Met | Run 16, `scripts/verify-ci-results.test.mjs` |
| FW-004 classification stays accurate | Met, improved | Run 17, new check for unfinished cases |
| FW-005 less evidence storage | Met | 1004.9 MB to 130.9 MB |
| FW-006 timeouts not reduced | Met | Assertion timeouts unchanged, known-defect test timeout raised |
| FW-007 suites run independently | Met | npm scripts per suite |
| FW-008 coverage intact | Met | 573 existing executions kept, 6 added |
| FW-009 measured before and after | Met | `npm run ci:metrics`, runs #14 and #18 |
| FW-010 documented | Met | README, `FRAMEWORK-AND-CI.md` |

### Remaining limitations

- The film strip is missing from known-defect traces in Firefox. DOM snapshots, network, console and the final screenshot are kept.
- The measurements come from one run each. Times vary with the GitHub runners and the public demo site.
- Firefox and WebKit are verified in CI only, because Windows Smart App Control blocks them locally.

## Inventory assignment (QA-004)

Requirements INV-001 to INV-010, accounts `standard_user` and `problem_user`, 28 cases per account, defined once in `support/inventory-scenarios.ts`. Results are counted as in the earlier assignments: *failed* is a direct reproduction, *blocked* could not be executed because of a defect. Defects: [`BUG-REPORTS.md`](BUG-REPORTS.md).

### Release recommendation

**Do not release.** This applies to the inventory and to the application as a whole.

| Scope | Release-blocking defects | Other open defects |
|---|---|---|
| Inventory | BUG-006 (High), BUG-007 (High) | BUG-008 (Medium): no acceptance criterion covers images; the product owner should decide |
| Entire application | BUG-001 (High), BUG-004 (High), BUG-005 (Critical), BUG-006, BUG-007 | BUG-002 (Medium), BUG-003 (Medium), BUG-008 |

- `standard_user` meets all ten inventory criteria.
- `problem_user` cannot sort (BUG-006) and always gets the wrong product details (BUG-007). This matches the reported complaints about inconsistent product information and unexpected behaviour when sorting and navigating.
- BUG-006 to BUG-008 are new inventory defects. The cart and checkout defects BUG-001 to BUG-005 are unchanged and caused no inventory failure.

### Scenarios and requirement coverage

| ID | Scenario | Cases | Requirement |
|---|---|---|---|
| INV-001 | Six products, each exactly once, with a description and a valid price | 1 | INV-001 |
| INV-002 | Sort A-Z, starting from Z-A | 1 | INV-002 |
| INV-003 to INV-005 | Sort Z-A, price low-high, price high-low | 3 | INV-003, INV-004, INV-005 |
| INV-006 | Product information before and after sorting, for each option | 4 | INV-006 |
| INV-007 | Details match the listing: six products by name, six by image, first product after sorting | 13 | INV-007 |
| INV-008 | Return with "Back to products" and with browser Back; the inventory is complete and unchanged | 2 | INV-008 |
| INV-009 | Sort with all four options with three products in the cart and with an empty cart | 2 | INV-009 |
| INV-010 | All 12 switches between two different options | 1 | INV-010 |
| INV-IMG | Every product shows its own image | 1 | None (reported complaint) |

Expected orders are calculated in `support/sorting.ts`, never taken from the application. Prices are compared in whole cents. Two products cost $15.99; either order is accepted because no secondary order is specified.

### Run 12 - local, Chromium (first inventory run, no inventory defects registered)

- **Date:** 2026-12-21
- **Environment:** Windows 11, Playwright 1.66.1, Chromium, branch `test/inventory-automation`
- **Command:** `npx playwright test --project=chromium`
- **Result:** 151 executed - **126 passed, 25 failed** (1.3 min). All failures are `problem_user` inventory cases; login, cart and checkout passed.

| Classification | Count | Cases |
|---|---|---|
| Application defect - failed (direct reproduction) | 17 | BUG-006: INV-003, INV-004, INV-005, INV-010. BUG-007: INV-007 x12. BUG-008: INV-IMG |
| Blocked by BUG-006 | 8 | INV-002, INV-006 x4, INV-007 after sorting, INV-009 x2 |
| Test (automation) defect | 0 | - |
| Environment problem | 0 | - |

For BUG-006 the trace was checked to rule out an automation problem: the option was selected, but the application kept A-Z. The 25 cases were then registered in `test-data/known-defects.ts` with their exact failing assertion.

### Run 13 - local, Chromium, inventory defects registered

- **Date:** 2026-12-21
- **Commands:** `npm run typecheck`, `npx playwright test --project=chromium`, `npm run test:known-defects`
- **Regression:** **126 passed, 0 failed** (38.9 s): 9 login, 32 inventory, 30 cart, 26 checkout, 29 other (8 checkout-step tests and 21 unit tests)
- **Known-defect suite:** 65 executed, status *as registered*

| Classification | Cart | Checkout | Inventory | Total |
|---|---|---|---|---|
| Reproduced (direct) | 7 | 5 | 17 | 29 |
| Blocked by defect | 8 | 20 | 8 | 36 |
| Unexpected failure / unexpected pass / not run | 0 | 0 | 0 | 0 |

After this run the waiting time for the description and price in INV-007 was reduced from 5 s to 1 s, because the 12 BUG-007 cases would otherwise bring the CI job close to its 20 minute limit. The assertions are unchanged, and run 14 includes this change.

### Run 14 - GitHub Actions, all browsers

- **Date:** 2026-12-21
- **Run:** [Playwright Tests #14](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50858256735) on PR #4 (`test/inventory-automation`), commit `e59035a`
- **regression job:** passed (4 min 39 s); 378 tests = 126 per browser
- **known-defects job:** passed (14 min 54 s), status *as registered*

| Browser | Reproduced (direct) | Blocked by defect | Unexpected failure | Unexpected pass | Not run | Total |
|---|---|---|---|---|---|---|
| Chromium | 29 | 36 | 0 | 0 | 0 | 65 |
| Firefox | 29 | 36 | 0 | 0 | 0 | 65 |
| WebKit | 29 | 36 | 0 | 0 | 0 | 65 |
| **Total** | **87** | **108** | **0** | **0** | **0** | **195** |

The counts follow from the registry: the known-defects job can only pass when every registered case ran in every browser and ended exactly as registered. BUG-006 to BUG-008 are therefore verified on their registered assertions in all three browsers, and the results per account and requirement below are the same in Chromium, Firefox and WebKit.

**CI capacity (resolved in QA-005):** the known-defects job now uses about 15 of its 20 allowed minutes, and its evidence artifact is about 1 GB. Both should be reduced before the next suite is added, for example by running one job per browser and no longer recording video for known defects.

### Inventory results by account (per browser, runs 13 and 14)

| Account | Cases | Passed | Failed | Blocked | Defects |
|---|---|---|---|---|---|
| `standard_user` | 28 | 28 | 0 | 0 | none |
| `problem_user` | 28 | 3 | 17 | 8 | BUG-006, BUG-007, BUG-008 |
| **Total inventory** | **56** | **31** | **17** | **8** | 3 |

### Requirement status (inventory)

| Requirement | standard_user | problem_user |
|---|---|---|
| INV-001 six products, once each | Met | Met |
| INV-002 sort A-Z | Met | Blocked (BUG-006) - the list opens in A-Z order, but sorting to A-Z cannot be verified |
| INV-003 sort Z-A | Met | **Not met** (BUG-006) |
| INV-004 sort price low-high | Met | **Not met** (BUG-006) |
| INV-005 sort price high-low | Met | **Not met** (BUG-006) |
| INV-006 sorting keeps products unchanged | Met | Blocked (BUG-006) |
| INV-007 details match the listing | Met | **Not met** (BUG-007) - all six products |
| INV-008 return to the inventory | Met | Met |
| INV-009 sorting keeps the cart | Met | Blocked (BUG-006) |
| INV-010 switching between options | Met | **Not met** (BUG-006) |

### Coverage limitations and blocked scenarios (inventory)

- **`problem_user`:** INV-002, INV-006 and INV-009 cannot be verified until BUG-006 is fixed. Until then nothing is known about sorting side effects for this account.
- **Reference data:** no approved catalogue was provided. Product names are checked against a fixed list, but descriptions and prices only against the listing itself. A price or description that is wrong on the listing and on the details page would not be detected.
- **Sorting after returning:** the ticket does not say whether the selected sorting must survive opening a product and returning, so this is not tested.
- **Order of equal prices** is not checked, because no secondary order is specified.
- **Images:** the listing is checked for six different images that load. Whether an image shows the right product, and the image on the details page, are not checked.
- Not covered: adding or removing products on the details page, sorting after a reload, mobile screen sizes and other accounts.

## Checkout assignment (QA-003)

Requirements CHK-001 to CHK-010, accounts `standard_user` and `problem_user`, 25 cases per account, defined once in `support/checkout-scenarios.ts`. Results are counted as in the cart assignment: *failed* is a direct reproduction, *blocked* could not be executed because of a defect. Defects: [`BUG-REPORTS.md`](BUG-REPORTS.md).

### Release recommendation

**Do not release.** This applies to checkout and to the application as a whole.

| Scope | Release-blocking defects | Other open defects |
|---|---|---|
| Checkout | BUG-004 (High), BUG-005 (Critical) | BUG-003 (Medium): violates CHK-002; fix in the same release unless the product owner accepts the risk |
| Entire application | BUG-001 (High), BUG-004, BUG-005 | BUG-002 (Medium): workaround exists (remove from the cart page); BUG-003 |

- BUG-001 is a cart defect, but it blocks an application release: `problem_user` cannot buy three of the six products. Fixing the checkout defects alone does not solve this.
- For `standard_user`, purchases work and every amount checked was correct, but an order without products is confirmed (BUG-004) and checkout continues without usable customer information (BUG-003).
- `problem_user` cannot complete any purchase (BUG-005).

### Scenarios and requirement coverage

| ID | Scenario | Cases | Requirements |
|---|---|---|---|
| CO-001 | Start checkout with a product in the cart | 1 | CHK-001 |
| CO-002 | Empty first name, last name, postal code, and completely empty form | 4 | CHK-002 |
| CO-003 | Whitespace-only first name, last name, postal code | 3 | CHK-002 |
| CO-004 | Valid information opens the overview | 1 | CHK-003 |
| CO-005 | Overview matches the cart: one, three and six products | 3 | CHK-004 |
| CO-006 | Subtotal, tax and total: each product alone, three and six products | 8 | CHK-005, CHK-006, CHK-007 |
| CO-007 | Cancel on the information page and on the overview keeps the cart | 2 | CHK-008 |
| CO-008 | Complete an order with one and three products: confirmation, empty cart | 2 | CHK-009 |
| CO-009 | Attempt to complete an order with an empty cart | 1 | CHK-010 |

Expected amounts are calculated in whole cents from the prices on the product listing (`support/money.ts`, with its own unit tests), never from amounts displayed at checkout.

### Run 8 - local, Chromium (first checkout run, no checkout defects registered)

- **Date:** 2026-12-21
- **Environment:** Windows 11, Playwright 1.66.1, Chromium, branch `test/checkout-automation`
- **Command:** `npx playwright test --project=chromium`
- **Result:** 106 executed - **81 passed, 25 failed** (49.7 s). All failures are checkout cases; login and cart passed.

| Classification | Count | Cases |
|---|---|---|
| Application defect - failed (direct reproduction) | 5 | `standard_user`: CO-003 x3 (BUG-003), CO-009 (BUG-004). `problem_user`: CO-004 (BUG-005) |
| Blocked by BUG-005 | 15 | `problem_user`: CO-002 x2, CO-003 x3, CO-005 x2, CO-006 x4, CO-007 overview, CO-008 x2, CO-009 |
| Blocked by BUG-001 (existing cart defect, not a new checkout defect) | 5 | `problem_user`: CO-005 all six; CO-006 Bolt T-Shirt, Fleece Jacket, Red T-Shirt, all six |
| Test (automation) defect | 0 | - |
| Environment problem | 0 | - |

The 25 cases were then registered in `test-data/known-defects.ts` with their exact failing assertion. Form input was changed from setting the value at once to typing key by key, to rule out that BUG-005 is caused by the automation.

### Run 9 - local, Chromium, checkout defects registered

- **Date:** 2026-12-21
- **Commands:** `npx playwright test --project=chromium`, `npm run test:known-defects`
- **Regression:** **81 passed, 0 failed** (23.7 s): 9 login, 30 cart, 26 checkout, 16 unit tests
- **Known-defect suite:** 40 executed, status *as registered*

| Classification | Cart | Checkout | Total |
|---|---|---|---|
| Reproduced (direct) | 7 | 5 | 12 |
| Blocked by defect | 8 | 20 | 28 |
| Unexpected failure / unexpected pass / not run | 0 | 0 | 0 |

BUG-005 also reproduces with key-by-key typing.

### Run 10 - GitHub Actions, all browsers

- **Date:** 2026-12-21
- **Run:** [Playwright Tests #9](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50788338356) on PR #3 (`test/checkout-automation`), commit `45046c5`
- **regression job:** passed (2 min 45 s); 243 tests = 81 per browser
- **known-defects job:** passed (8 min 56 s), status *as registered*

| Browser | Reproduced (direct) | Blocked by defect | Unexpected failure | Unexpected pass | Not run | Total |
|---|---|---|---|---|---|---|
| Chromium | 12 | 28 | 0 | 0 | 0 | 40 |
| Firefox | 12 | 28 | 0 | 0 | 0 | 40 |
| WebKit | 12 | 28 | 0 | 0 | 0 | 40 |
| **Total** | **36** | **84** | **0** | **0** | **0** | **120** |

All five defects, including BUG-003 to BUG-005, are verified on their registered assertions in all three browsers. The results per account and requirement below are therefore the same in Chromium, Firefox and WebKit.

### Run 11 - local, Chromium, after review of CO-009

- **Date:** 2026-12-21
- **Reason:** review comment on CO-009. The test returned successfully when an expected element did not appear within five seconds, so a crash, failed navigation or slow page could have passed as "checkout refused"
- **Change:** every step must now end in a positively observed outcome (`support/checkout-step.ts`). Only a disabled button or an error about the cart counts as a refusal, and the shop must still work with an empty cart afterwards. A missing page or an unrelated error fails the test. The decision has its own tests (`tests/checkout-step.spec.ts`, 8 cases)
- **Effect on earlier results:** none. In runs 8 to 10 CO-009 failed for `standard_user` because the order confirmation was displayed, and was blocked for `problem_user`; it never passed
- **Commands:** `npx playwright test --project=chromium`, `npm run test:known-defects`
- **Regression:** **89 passed, 0 failed** (81 + 8 new)
- **Known-defect suite:** 40 executed, status *as registered* (12 reproduced, 28 blocked, 0 unexpected). BUG-004 still reproduces with the stricter test
- **CI:** all three browsers run on PR #3; see the checks on the pull request

### Checkout results by account (per browser, runs 9 to 11)

| Account | Cases | Passed | Failed | Blocked | Defects |
|---|---|---|---|---|---|
| `standard_user` | 25 | 21 | 4 | 0 | BUG-003, BUG-004 |
| `problem_user` | 25 | 4 | 1 | 20 | BUG-005, BUG-001 |
| **Total checkout** | **50** | **25** | **5** | **20** | |

### Requirement status

| Requirement | standard_user | problem_user |
|---|---|---|
| CHK-001 start checkout | Met | Met |
| CHK-002 mandatory information | **Not met** - empty values are rejected, whitespace-only values are accepted (BUG-003) | Partly verified - empty last name and empty form are rejected; the rest is blocked (BUG-005) |
| CHK-003 valid information opens overview | Met | **Not met** (BUG-005) |
| CHK-004 overview matches cart | Met | Blocked |
| CHK-005 subtotal | Met | Blocked |
| CHK-006 tax | Met | Blocked |
| CHK-007 total | Met | Blocked |
| CHK-008 cancel keeps the cart | Met | Partly verified - met on the information page; overview blocked (BUG-005) |
| CHK-009 confirmation and empty cart | Met | Blocked |
| CHK-010 no order with an empty cart | **Not met** (BUG-004) | Blocked |

### Coverage limitations and blocked scenarios

- **`problem_user`:** nothing after the information page can be verified until BUG-005 is fixed. Pages were deliberately not opened by URL to get around the defect, because a customer cannot do that either.
- **Quantities:** the tests found no quantity control in the cart, so only quantity 1 is verified.
- **Prices:** expected amounts start from the listing price. A price that is already wrong on the listing would not be detected.
- **CHK-002:** the ticket specifies no error texts, so the tests require a visible error and no progress, not a specific text. Whitespace is tested with spaces, not tabs or other whitespace characters.
- **CHK-010:** the ticket does not say how the application should refuse an empty cart. The test accepts a disabled button or an error that mentions the cart, basket, items or products. If the fix refuses in another way, the test fails and must be adapted to the agreed behaviour.
- Not covered: payment and shipping information, the "Generate PDF order" button, postal code formats, browser Back/reload during checkout.

## Shopping cart assignment

Requirements REQ-001 to REQ-007, accounts `standard_user` and `problem_user`. Scenarios are defined once in `support/cart-scenarios.ts` and run for both accounts (22 cases per account). Confirmed defects run in the separate known-defect suite. See [`BUG-REPORTS.md`](BUG-REPORTS.md).

**How results are counted.** A *failed* case is a direct reproduction: the requirement under test failed on the defect's own assertion. A *blocked* case could not be executed because a precondition failed due to a defect; it is **not** an additional reproduction. Since QA-002.1 the known-defect reporter applies this classification automatically and reports any other failure, or any pass, as unexpected.

### Scenarios and requirement coverage

| ID | Scenario | Requirements |
|---|---|---|
| CART-001 | Add each product on its own (x6): button, badge = 1, cart name/price/quantity | REQ-001, REQ-003, REQ-004 |
| CART-002 | Add all six products: badge counts up to 6, cart holds all six with matching name/price | REQ-002, REQ-003, REQ-004 |
| CART-003 | Remove each product from the product listing (x6) | REQ-005, REQ-003 |
| CART-004 | Remove each product from the cart page (x6) | REQ-005, REQ-003 |
| CART-005 | Navigate listing -> cart -> Continue Shopping -> Back -> reload; cart, badge and buttons stay consistent | REQ-006 |
| CART-006 | Add all, remove all from the listing: no badge, empty cart | REQ-007, REQ-005 |
| CART-007 | Add all, remove all from the cart page: no badge, empty cart | REQ-007, REQ-005 |

### Run 3 - local, Chromium (first cart run, no defects registered)

- **Date:** 2026-12-20
- **Environment:** Windows 11, Playwright 1.66.1, Chromium
- **Command:** `npx playwright test --project=chromium`
- **Result:** 54 executed - **39 passed, 15 failed** (49.2 s). All 15 failures are `problem_user`.

Classification of the 15 failures (from failure messages, screenshots and traces):

| Classification | Count | Cases |
|---|---|---|
| Application defect - failed (direct reproduction) | 7 | CART-001 x3 (BUG-001), CART-002 (BUG-001), CART-003 Backpack/Bike Light/Onesie (BUG-002) |
| Blocked by BUG-001 (precondition "add product" fails) | 8 | CART-003 x3, CART-004 x3 (Bolt T-Shirt, Fleece Jacket, Red T-Shirt), CART-006, CART-007 |
| Test (automation) defect | 0 | - |
| Environment problem | 0 | - |

The 15 cases were then registered in `test-data/known-defects.ts`. A regression re-run passed (39/39 in Chromium). The known-defect suite (`npm run test:known-defects`, Chromium) failed 15/15 as expected, reproducing both bugs a second time.

### Run 4 - GitHub Actions, regression suite, all browsers

- **Date:** 2026-12-20
- **Trigger:** pull request #1 (`test/cart-known-defects` -> `main`)
- **Scope:** regression suite only (`tests/`). Known defects are excluded by design
- **Expected size:** 117 tests (39 per browser: 9 login, 29 cart, 1 registry guard)
- **Result:** checks green (passed) in Chromium, Firefox and WebKit. Exact counts: see the run's HTML report artifact

### Run 5 - GitHub Actions, regression + known defects, all browsers

- **Date:** 2026-12-20
- **Run:** [Playwright Tests](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50687269383) on PR #1, commit `dbdeae8`
- **regression job:** passed (2 min 32 s)
- **known-defects job:** 45 known-defect test executions (15 per browser), all failed, none passed.
- **Correction (QA-002.1):** the job summary of this run counted all 45 failures as "still reproducing". That was misleading: by case, they are **21 direct reproductions** (7 per browser) and **24 blocked scenarios** (8 per browser). That version of the summary also did not check *why* a test failed, so this run alone does not prove each failure was the registered defect. The reporter introduced in QA-002.1 verifies this; see below

### Run 6 - local, Chromium, QA-002.1 known-defect reporting

- **Date:** 2026-12-21
- **Environment:** Windows 11, Playwright 1.66.1, Chromium, branch `fix/known-defect-reporting`
- **Commands:** `npm run typecheck`, `npm run test:known-defects`, `npx playwright test --project=chromium`
- **Type check:** passed
- **Regression:** 51 passed, 0 failed (39 browser tests + 12 classifier unit tests)
- **Known-defect suite** (reporter verdict, `test-results-known-defects/known-defects-summary.json`): status *as registered*

| Classification | Count | Cases |
|---|---|---|
| Reproduced (direct) | 7 | BUG-001: CART-001 Bolt T-Shirt, Fleece Jacket, Red T-Shirt; CART-002. BUG-002: CART-003 Backpack, Bike Light, Onesie |
| Blocked by BUG-001 | 8 | CART-003 and CART-004 for Bolt T-Shirt, Fleece Jacket, Red T-Shirt; CART-006; CART-007 |
| Unexpected failure | 0 | - |
| Unexpected pass | 0 | - |
| Not run | 0 | - |

Each of the 15 results failed on exactly the assertion registered for it (in the test body for reproductions, in a precondition step for blocked cases). This is the first run whose classification is verified per test rather than inferred from "the test failed".

### Run 7 - GitHub Actions, QA-002.1, all browsers

- **Date:** 2026-12-21
- **Run:** [Playwright Tests](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50693791113) on PR #2 (`fix/known-defect-reporting`), commit `1e3a282`
- **regression job:** passed (2 min 19 s); 153 tests = 39 browser tests + 12 classifier unit tests, per browser
- **known-defects job:** passed (6 min 4 s), status *as registered*; this job can only pass when every case ended exactly as registered

| Browser | Reproduced (direct) | Blocked by defect | Unexpected failure | Unexpected pass | Not run | Total |
|---|---|---|---|---|---|---|
| Chromium | 7 | 8 | 0 | 0 | 0 | 15 |
| Firefox | 7 | 8 | 0 | 0 | 0 | 15 |
| WebKit | 7 | 8 | 0 | 0 | 0 | 15 |
| **Total** | **21** | **24** | **0** | **0** | **0** | **45** |

Both defects are therefore verified as direct reproductions, on their registered assertions, in all three browsers.

### Overall execution totals (PR #1, all three browsers)

| Result | Count |
|---|---|
| Regression tests passed (39 per browser) | 117 |
| Known-defect: direct reproductions (7 per browser) | 21 |
| Known-defect: blocked scenarios (8 per browser) | 24 |
| **Total executions** | **162** |

### Results by account (Chromium, both runs combined)

| Account | Cases | Passed | Failed | Blocked | Defects |
|---|---|---|---|---|---|
| `standard_user` | 22 | 22 | 0 | 0 | none |
| `problem_user` | 22 | 7 | 7 | 8 | BUG-001, BUG-002 |
| **Total cart** | **44** | **29** | **7** | **8** | 2 |

Login suite: 9/9 passed (unchanged).

`standard_user` cart cases also passed in Firefox and WebKit (Run 4). `problem_user`'s passing cases (CART-001 Backpack/Bike Light/Onesie, CART-004 Backpack/Bike Light/Onesie, CART-005) passed in all three browsers.

### Requirement status

| Requirement | standard_user | problem_user |
|---|---|---|
| REQ-001 add any product | Met | **Not met** - 3 of 6 products cannot be added (BUG-001) |
| REQ-002 add multiple products | Met | Met for the products that can be added (CART-005 adds three different products). Adding all six fails only because of BUG-001, which is a REQ-001 violation |
| REQ-003 cart counter accurate | Met | No violation observed - in every failure, including BUG-002, the badge matched the products actually in the cart |
| REQ-004 names and prices match | Met | Met for the products that can be added |
| REQ-005 remove from listing and cart | Met | **Not met** - removal from the listing does nothing for 3 products (BUG-002); removal from the cart page works; both untestable for the other 3 products (blocked by BUG-001) |
| REQ-006 consistent across navigation | Met | Met (CART-005 with Backpack, Bike Light, Onesie) |
| REQ-007 remove all -> empty cart | Met | **Blocked** - all six cannot be added (BUG-001); not verified |

### Remaining risks and coverage limitations

- **Blocked coverage for `problem_user`:** listing and cart removal of Bolt T-Shirt, Fleece Jacket and Red T-Shirt, and REQ-007, cannot be verified until BUG-001 is fixed. The known-defect tests will show this automatically.
- **REQ-006** is checked with three products and via the cart icon, Continue Shopping, browser Back and reload. Product detail pages, multiple tabs and logout/login persistence are not covered.
- Adding/removing from the **product detail page** and checkout are out of scope for this assignment.
- REQ-004 compares the cart with the name and price **shown on the listing** at selection time. It would not catch a listing that already shows a wrong price.
- The application is a public demo site; outages or content changes would surface as failures and must be classified as environment problems before raising bugs.

### Summary of findings (cart)

- **2 confirmed defects, both `problem_user` only:** BUG-001 (High, REQ-001) and BUG-002 (Medium, REQ-005). Per browser: 7 direct reproductions (BUG-001: 4, BUG-002: 3) and 8 scenarios blocked by BUG-001.
- `problem_user` violates REQ-001 and REQ-005; REQ-007 (and removal of the three non-addable products) is blocked. No violation of REQ-002, REQ-003, REQ-004 or REQ-006 was observed.
- `standard_user` meets all seven requirements in Chromium, Firefox and WebKit.
- No automation or environment failures. No assertion was weakened: known-defect cases keep the regression assertions and fail until fixed.

## Login assignment

### Run 1 - local (Windows)

- **Date:** 2026-12-20
- **Environment:** Windows 11, Node.js, Playwright 1.66.1
- **Command:** `npm test`
- **Application:** https://www.saucedemo.com/

| ID | Scenario | Chromium | Firefox | WebKit |
|---|---|---|---|---|
| TC-001 | Valid credentials | Passed | Not run (env) | Not run (env) |
| TC-002 | Incorrect password | Passed | Not run (env) | Not run (env) |
| TC-003 | Empty username | Passed | Not run (env) | Not run (env) |
| TC-004 | Empty password | Passed | Not run (env) | Not run (env) |
| TC-005 | Locked-out account | Passed | Not run (env) | Not run (env) |
| TC-006 | Logout | Passed | Not run (env) | Not run (env) |
| TC-007 | Product page without login | Passed | Not run (env) | Not run (env) |
| - | Error message can be dismissed | Passed | Not run (env) | Not run (env) |
| - | Password field masks input | Passed | Not run (env) | Not run (env) |

**Totals:** 27 tests - 9 passed (Chromium), 0 failed, 18 errored before starting (Firefox and WebKit).

#### Firefox and WebKit: environment problem, not a test result

Both browsers failed to launch with `browserType.launch: Host system is missing dependencies!` (`nss3.dll`, `mozglue.dll`, `lgpllibs.dll`). Windows **Smart App Control** blocked these unsigned browser files on the test machine. No test steps ran in these browsers, so these results say nothing about the application. See *Troubleshooting* in the README.

Cross-browser coverage is provided by the GitHub Actions workflow, which runs all three browsers on Linux. See Run 2.

### Run 2 - GitHub Actions (all browsers)

- **Date:** 2026-12-20
- **Environment:** GitHub Actions, `ubuntu-latest`, Node.js 22, Playwright 1.66.1, 2 workers
- **Run:** [Playwright Tests #1](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50682657831) (commit `6590721`)
- **Result:** **27 passed, 0 failed** (18.0 s)

| ID | Scenario | Chromium | Firefox | WebKit |
|---|---|---|---|---|
| TC-001 | Valid credentials | Passed | Passed | Passed |
| TC-002 | Incorrect password | Passed | Passed | Passed |
| TC-003 | Empty username | Passed | Passed | Passed |
| TC-004 | Empty password | Passed | Passed | Passed |
| TC-005 | Locked-out account | Passed | Passed | Passed |
| TC-006 | Logout | Passed | Passed | Passed |
| TC-007 | Product page without login | Passed | Passed | Passed |
| - | Error message can be dismissed | Passed | Passed | Passed |
| - | Password field masks input | Passed | Passed | Passed |

The HTML report and failure artefacts are attached to the run as the `playwright-report` artifact.

### Summary of findings (login)

- All seven acceptance criteria (TC-001 to TC-007) behave as expected in Chromium, Firefox and WebKit (27/27 passed in CI).
- Error messages match the expected texts exactly, including the message shown when the product page is opened without logging in.
- After a failed login, a locked-out login and a logout, the product page cannot be reached, so no session is left behind.
- **Defects found: none.** No bug reports were raised.
- **Environment note:** locally on Windows, Firefox and WebKit could not start because Smart App Control blocked them. This is a test-machine restriction, not an application issue. CI covers these browsers.
- **Follow-up (non-blocking):** GitHub Actions warns that `actions/checkout@v4`, `actions/setup-node@v4` and `actions/upload-artifact@v4` target the deprecated Node.js 20 runtime. Upgrading them to their latest major versions will remove the warning.
