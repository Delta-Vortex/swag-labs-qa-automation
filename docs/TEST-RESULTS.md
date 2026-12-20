# Test Execution Results

## Run 1 - local (Windows)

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

### Firefox and WebKit: environment problem, not a test result

Both browsers failed to launch with `browserType.launch: Host system is missing dependencies!` (`nss3.dll`, `mozglue.dll`, `lgpllibs.dll`). Windows **Smart App Control** blocked these unsigned browser files on the test machine. No test steps ran in these browsers, so these results say nothing about the application. See *Troubleshooting* in the README.

Cross-browser coverage is provided by the GitHub Actions workflow, which runs all three browsers on Linux. See Run 2.

## Run 2 - GitHub Actions (all browsers)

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

## Summary of findings

- All seven acceptance criteria (TC-001 to TC-007) behave as expected in Chromium, Firefox and WebKit (27/27 passed in CI).
- Error messages match the expected texts exactly, including the message shown when the product page is opened without logging in.
- After a failed login, a locked-out login and a logout, the product page cannot be reached, so no session is left behind.
- **Defects found: none.** No bug reports were raised.
- **Environment note:** locally on Windows, Firefox and WebKit could not start because Smart App Control blocked them. This is a test-machine restriction, not an application issue. CI covers these browsers.
- **Follow-up (non-blocking):** GitHub Actions warns that `actions/checkout@v4`, `actions/setup-node@v4` and `actions/upload-artifact@v4` target the deprecated Node.js 20 runtime. Upgrading them to their latest major versions will remove the warning.
