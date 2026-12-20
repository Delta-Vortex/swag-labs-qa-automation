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

Pending: added after the first CI run.

## Summary of findings

- All seven acceptance criteria (TC-001 to TC-007) behave as expected in Chromium.
- Error messages match the expected texts exactly, including the message shown when the product page is opened without logging in.
- After a failed login, a locked-out login and a logout, the product page cannot be reached, so no session is left behind.
- **Defects found: none.** No bug reports were raised.
- **Open item:** Firefox and WebKit still need to run. This is pending on the CI run because of the local environment restriction above.
