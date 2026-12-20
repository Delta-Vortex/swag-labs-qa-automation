# Test Execution Results

- [Shopping cart assignment (Run 3 to 5)](#shopping-cart-assignment)
- [Login assignment (Run 1 and 2)](#login-assignment)

## Shopping cart assignment

Requirements REQ-001 to REQ-007, accounts `standard_user` and `problem_user`. Scenarios are defined once in `support/cart-scenarios.ts` and run for both accounts (22 cases per account). Confirmed defects run in the separate known-defect suite. See [`BUG-REPORTS.md`](BUG-REPORTS.md).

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
| Application defect - failed | 7 | CART-001 x3 (BUG-001), CART-002 (BUG-001), CART-003 Backpack/Bike Light/Onesie (BUG-002) |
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
- **known-defects job:** 45 known-defect tests, **45 still reproducing (failed as expected), 0 passing**, 0 skipped. That is 15 per browser: BUG-001 and BUG-002 reproduce in Chromium, Firefox and WebKit. The job is green by design and reports the expected failures in its job summary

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
| REQ-002 add multiple products | Met | **Not met** - all six cannot be added (BUG-001) |
| REQ-003 cart counter accurate | Met | **Not met** - badge keeps 1 after listing Remove (BUG-002) |
| REQ-004 names and prices match | Met | Met for the products that can be added |
| REQ-005 remove from listing and cart | Met | **Partly met** - cart removal works; listing removal broken for 3 products (BUG-002), untestable for the other 3 (BUG-001) |
| REQ-006 consistent across navigation | Met | Met (CART-005 with Backpack, Bike Light, Onesie) |
| REQ-007 remove all -> empty cart | Met | **Blocked** - all six cannot be added (BUG-001); not verified |

### Remaining risks and coverage limitations

- **Blocked coverage for `problem_user`:** listing and cart removal of Bolt T-Shirt, Fleece Jacket and Red T-Shirt, and REQ-007, cannot be verified until BUG-001 is fixed. The known-defect tests will show this automatically.
- **REQ-006** is checked with three products and via the cart icon, Continue Shopping, browser Back and reload. Product detail pages, multiple tabs and logout/login persistence are not covered.
- Adding/removing from the **product detail page** and checkout are out of scope for this assignment.
- REQ-004 compares the cart with the name and price **shown on the listing** at selection time. It would not catch a listing that already shows a wrong price.
- The application is a public demo site; outages or content changes would surface as failures and must be classified as environment problems before raising bugs.

### Summary of findings (cart)

- **2 confirmed defects, both `problem_user` only:** BUG-001 (High) and BUG-002 (Medium). Both reproduced in 2 of 2 local Chromium runs and in CI in Chromium, Firefox and WebKit (45/45 known-defect tests), with screenshots, traces and videos.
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
