# Swag Labs QA Automation

Automated regression tests for the login, inventory, shopping cart and checkout functionality of [Swag Labs](https://www.saucedemo.com/), built with [Playwright](https://playwright.dev/) and TypeScript.

## Coverage

| ID | Scenario | Expected behaviour | Test |
|---|---|---|---|
| TC-001 | Valid credentials | User reaches the product page | `TC-001 valid credentials give access to the product page` |
| TC-002 | Incorrect password | Login rejected, error displayed, no session created | `TC-002 incorrect password is rejected with an error` |
| TC-003 | Empty username | "Username is required" | `TC-003 empty username shows a validation message` |
| TC-004 | Empty password | "Password is required" | `TC-004 empty password shows a validation message` |
| TC-005 | Locked-out account | Access denied with "locked out" message | `TC-005 locked-out account is denied access` |
| TC-006 | Logout | Returned to login page, product page no longer reachable | `TC-006 logout returns the user to the login page` |
| TC-007 | Product page without login | Redirected to login with an error | `TC-007 product page cannot be accessed without logging in` |

Additional checks: the error message can be dismissed, and the password field masks its input.

### Shopping cart (REQ-001 to REQ-007)

Every scenario runs for both `standard_user` and `problem_user` (22 cases per account), defined once in `support/cart-scenarios.ts`.

| ID | Scenario | Requirements |
|---|---|---|
| CART-001 | Add each product on its own | REQ-001, REQ-003, REQ-004 |
| CART-002 | Add all six products | REQ-002, REQ-003, REQ-004 |
| CART-003 | Remove each product from the product listing | REQ-005, REQ-003 |
| CART-004 | Remove each product from the cart page | REQ-005, REQ-003 |
| CART-005 | Cart stays consistent across listing, cart, Back and reload | REQ-006 |
| CART-006 | Remove all products from the listing leaves an empty cart | REQ-007 |
| CART-007 | Remove all products from the cart page leaves an empty cart | REQ-007 |

### Checkout (CHK-001 to CHK-010)

Every scenario runs for both `standard_user` and `problem_user` (25 cases per account), defined once in `support/checkout-scenarios.ts`.

| ID | Scenario | Requirements |
|---|---|---|
| CO-001 | Start checkout with a product in the cart | CHK-001 |
| CO-002 | Empty mandatory fields are rejected | CHK-002 |
| CO-003 | Whitespace-only mandatory fields are rejected | CHK-002 |
| CO-004 | Valid customer information opens the overview | CHK-003 |
| CO-005 | Overview matches the cart (one, three, six products) | CHK-004 |
| CO-006 | Subtotal, 8% tax and total (each product, three, six products) | CHK-005, CHK-006, CHK-007 |
| CO-007 | Cancelling keeps the cart (information page, overview) | CHK-008 |
| CO-008 | Completing an order shows a confirmation and empties the cart | CHK-009 |
| CO-009 | An order cannot be completed with an empty cart | CHK-010 |

Expected amounts are calculated in whole cents by `support/money.ts` from the listing prices, independently of the totals shown by the application.

CO-009 passes only if the application visibly refuses the empty cart (disabled button or an error about the cart). A page that does not appear, a crash or an unrelated error fails the test (`support/checkout-step.ts`).

### Inventory (INV-001 to INV-010)

Every scenario runs for both `standard_user` and `problem_user` (28 cases per account), defined once in `support/inventory-scenarios.ts`. Case IDs match the acceptance criteria.

| ID | Scenario |
|---|---|
| INV-001 | All six products are displayed exactly once, with a description and a valid price |
| INV-002 to INV-005 | Sorting by name (A-Z, Z-A) and price (low-high, high-low) |
| INV-006 | Sorting does not remove, duplicate or alter products (name, description, price, image), for each option |
| INV-007 | The details page matches the listing: every product, opened by name and by image, and once after sorting |
| INV-008 | Returning to the inventory with "Back to products" and with browser Back |
| INV-009 | Sorting does not change the cart or the counter (three products, empty cart) |
| INV-010 | All 12 possible switches between two sorting options |
| INV-IMG | Every product shows its own image (additional check, not an acceptance criterion) |

- Expected orders are calculated by `support/sorting.ts`, with its own unit tests. Prices are compared as whole cents. Products with the same price are accepted in either order.
- The listing already opens in A-Z order, so a sort control that does nothing would look correct. Every sorting check therefore first proves that the list is in a different order.
- INV-006 and INV-009 need working sorting. If sorting is broken they are reported as blocked, not as passed.

### Known defects (kept out of the regression suite)

Confirmed application bugs are listed in `test-data/known-defects.ts`. Their cases are removed from the regression suite (`tests/`) and run in the known-defect suite (`known-defects/`) with **the same assertions**. A red regression run is therefore unexpected and always needs investigation: it can be a new application defect, a test defect or an environment problem. A guard test fails if the registry names a case that does not exist.

Each registry entry states how its case must fail:

- `outcome: 'reproduced'`: the bug's own assertion fails in the test body (a direct reproduction).
- `outcome: 'blocked'`: a `precondition:` step fails because of the bug, so the scenario cannot run. This is **not** counted as another reproduction.
- `failsWith`: the exact message of the first failing assertion.

The known-defect reporter (`reporters/known-defects-reporter.ts`) classifies every result as **reproduced**, **blocked**, **unexpected failure**, **unexpected pass** or **not run**, writes `test-results-known-defects/known-defects-summary.md` / `.json`, and sets the exit status. The run **passes only if every registered case ran and failed exactly as registered**. It fails on:

| Situation | Example | Reported as |
|---|---|---|
| The test fails for another reason | Login broken, site down, browser missing, a different assertion | Unexpected failure |
| The test passes | The bug was fixed | Unexpected pass: re-test the bug, then delete its entry |
| A registered case did not run | Renamed scenario, filter, crash | Not run / registered case not planned |
| The case ran out of time | Too slow to finish, even if the registered assertion failed first | Unexpected failure |
| No report at all | Suite or reporter did not start | `scripts/known-defects-summary.mjs` fails the CI job |

The classification logic is unit-tested in `tests/known-defect-classifier.spec.ts`.

Current defects: see [`docs/BUG-REPORTS.md`](docs/BUG-REPORTS.md).

Every test runs in its own fresh browser context, so tests are independent and can run in any order or in parallel. The suite runs in Chromium, Firefox and WebKit.

## Project structure

```
pages/            Page objects (login, inventory, product details, cart, header, checkout information / overview / complete)
tests/            Regression specs (login, inventory, cart, checkout) and unit tests
known-defects/    Known-defect reproduction specs (expected to fail)
support/          Shared inventory, cart and checkout scenarios, price and sort order calculation, known-defect helpers
reporters/        Known-defect reporter (classification and exit status)
test-data/        Demo accounts, products, customer, error messages, known-defect registry
scripts/          Known-defect runner, CI checks (known-defect report, all browsers) and CI metrics
docs/             Framework and CI guide, test results, bug reports and evidence
playwright.config.ts                 Regression suite config
playwright.known-defects.config.ts   Known-defect suite config
.github/workflows/playwright.yml   CI pipeline (GitHub Actions)
```

## Prerequisites

- [Node.js](https://nodejs.org/) 22 LTS (`node --version`). This is the version CI runs on, so it is the verified one
- Git

## Installation

```bash
git clone https://github.com/Delta-Vortex/swag-labs-qa-automation.git
cd swag-labs-qa-automation
npm ci
npx playwright install --with-deps
```

On Windows, `npx playwright install` is enough (the `--with-deps` flag only installs Linux system packages).

## Running the tests

| Command | What it does |
|---|---|
| `npm test` | Run the regression suite (login, inventory, cart, checkout) in Chromium, Firefox and WebKit |
| `npm run test:chromium` | Run in Chromium only |
| `npm run test:headed` | Run in Chromium with a visible browser window |
| `npm run test:known-defects` | Run the known-defect suite in Chromium; passes only if every known bug still fails exactly as registered (see `docs/BUG-REPORTS.md`) |
| `npm run test:login`, `test:inventory`, `test:cart`, `test:checkout` | Run one regression suite; add `-- --project=chromium` for one browser |
| `npm run test:unit` | Run the unit tests of the helper code |
| `npm run test:known-defects:cart`, `:checkout`, `:inventory` | Run the known defects of one area in Chromium |
| `npx playwright test -g "TC-005"` | Run a single test case by ID |
| `npm run report` | Open the HTML report of the last run |
| `npm run typecheck` | Type-check the TypeScript code |
| `npm run test:scripts` | Test the CI scripts |
| `npm run ci:metrics -- <run id>` | Show job times and artifact sizes of a GitHub Actions run |

More about configuration, running suites and adding new ones: [`docs/FRAMEWORK-AND-CI.md`](docs/FRAMEWORK-AND-CI.md).

## Results and artefacts

After a run:

- `playwright-report/` - HTML report (`npm run report`)
- `test-results/junit.xml` - JUnit results for CI tools
- `test-results/` - screenshot, video and trace for any failed test (open a trace with `npx playwright show-trace <path-to-trace.zip>`)

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `BASE_URL` | `https://www.saucedemo.com` | Application under test |
| `SWAG_PASSWORD` | `secret_sauce` | Password for the demo accounts |

The default credentials are the public demo accounts listed on the Swag Labs login page.

## Continuous integration

`.github/workflows/playwright.yml` runs on every push and pull request to `main`, and on demand from the Actions tab:

- **checks**: type check and tests of the CI scripts.
- **regression (chromium / firefox / webkit)**: the regression suite, one parallel job per browser.
- **known-defects (chromium / firefox / webkit)**: the known-defect suite, one parallel job per browser. The registered defect failures do not fail the job, but anything not as registered does (see *Known defects* above), as does a missing report or an infrastructure error. Each job summary lists direct reproductions and blocked scenarios separately.
- **verify**: decides whether the build is green. It fails if a browser's result is missing, partial or not as expected, or if fewer tests ran than `test-data/coverage-baseline.json` requires.

A failure in one browser does not stop the others. Each browser job uploads its HTML report with the evidence. Details, settings and measurements: [`docs/FRAMEWORK-AND-CI.md`](docs/FRAMEWORK-AND-CI.md).

Retries are disabled (`retries: 0`), so a flaky test fails the run instead of passing silently on a second attempt. If a test fails intermittently, report it as a flaky test (with the run link and trace) rather than re-running until it passes.

## Troubleshooting (Windows)

| Problem | Fix |
|---|---|
| `npm.ps1 cannot be loaded because running scripts is disabled` | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use `npm.cmd` / `npx.cmd` |
| Firefox/WebKit fail with `Host system is missing dependencies!` (`nss3.dll`, `mozglue.dll`) and Windows says "Part of this app has been blocked" | Windows Smart App Control blocks Playwright's unsigned browser builds. Run `npm run test:chromium` locally and rely on GitHub Actions for Firefox and WebKit |

## Test execution results

See [`docs/TEST-RESULTS.md`](docs/TEST-RESULTS.md).
