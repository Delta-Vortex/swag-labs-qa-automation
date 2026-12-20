# Swag Labs QA Automation

Automated regression tests for the login functionality of [Swag Labs](https://www.saucedemo.com/), built with [Playwright](https://playwright.dev/) and TypeScript.

This repository is intended to grow with future assignments for the same application.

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

Every test runs in its own fresh browser context, so tests are independent and can run in any order or in parallel. The suite runs in Chromium, Firefox and WebKit.

## Project structure

```
pages/            Page objects (LoginPage, InventoryPage)
tests/            Test specs
test-data/        Demo accounts and expected error messages
playwright.config.ts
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
| `npm test` | Run the full suite in Chromium, Firefox and WebKit |
| `npm run test:chromium` | Run in Chromium only |
| `npm run test:headed` | Run in Chromium with a visible browser window |
| `npm run test:known-defects` | Reproduce the known application bugs (expected to fail, see `docs/BUG-REPORTS.md`) |
| `npx playwright test -g "TC-005"` | Run a single test case by ID |
| `npm run report` | Open the HTML report of the last run |
| `npm run typecheck` | Type-check the TypeScript code |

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

`.github/workflows/playwright.yml` runs the type check and the full suite on every push and pull request to `main`, and on demand from the Actions tab. The HTML report and failure artefacts are uploaded as a build artifact.

Retries are disabled (`retries: 0`), so a flaky test fails the run instead of passing silently on a second attempt. If a test fails intermittently, report it as a flaky test (with the run link and trace) rather than re-running until it passes.

## Troubleshooting (Windows)

| Problem | Fix |
|---|---|
| `npm.ps1 cannot be loaded because running scripts is disabled` | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use `npm.cmd` / `npx.cmd` |
| Firefox/WebKit fail with `Host system is missing dependencies!` (`nss3.dll`, `mozglue.dll`) and Windows says "Part of this app has been blocked" | Windows Smart App Control blocks Playwright's unsigned browser builds. Run `npm run test:chromium` locally and rely on GitHub Actions for Firefox and WebKit |

## Test execution results

See [`docs/TEST-RESULTS.md`](docs/TEST-RESULTS.md).
