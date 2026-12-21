# Framework and CI guide

How the framework is configured, how to run and extend it, and what QA-005 changed in CI.

## CI pipeline

`.github/workflows/playwright.yml` runs on every push and pull request to `main`, and on demand.

| Job | Runs | Fails when |
|---|---|---|
| `checks` | Type check, tests of the CI scripts. No browser | A type error or a script test fails |
| `regression (<browser>)` x3 | `tests/` in one browser | Any test fails |
| `known-defects (<browser>)` x3 | `known-defects/` in one browser | Any case is not as registered |
| `verify` | Compares the results of all browsers | A result is missing, unreadable, partial or not as expected; too few tests ran; or a job above did not succeed |

- The six browser jobs run in parallel. `fail-fast: false` keeps the other browsers running when one fails.
- `verify` always runs. Use it as the required check for merging: it is the only job that sees all browsers.
- `verify` needs at least `minimumPerBrowser` tests per browser (`test-data/coverage-baseline.json`), counted over both suites. Moving a case between the suites does not change that number; losing a case does.

### Evidence

| Artifact (per browser) | Content |
|---|---|
| `report-known-defects-*` | HTML report with trace and screenshot of every known defect |
| `report-regression-*` | HTML report with trace, screenshot and video of every **failed** test |
| `result-*` | Small JSON result, read by `verify` |
| `raw-*` | Raw test output, only if the HTML report could not be written |

Known defects are not recorded on video. The trace shows every step with DOM snapshots, network, console and the failing assertion, and in Chromium and WebKit also as a film strip. To open one: download the report artifact, unzip it, run `npx playwright show-report <folder>` and open the test's trace.

## Configuration

| Setting | Regression | Known defects | Reason |
|---|---|---|---|
| Assertion timeout | 5 s (default) | 5 s | Not reduced: a slow page must not look like a defect |
| Test timeout | 30 s (default) | 60 s | CART-002 for `problem_user` needs about 40 s, see below |
| Retries | 0 | 0 | A flaky test must be visible |
| Workers in CI | 2 per job | 2 per job | Unchanged |
| Trace / screenshot | On failure | Always | Evidence for every reproduction |
| Film strip in the trace | Yes | Chromium and WebKit | Firefox stores the same picture many times, see below |
| Video | On failure | Off | Already covered by the trace |

| Variable | Purpose |
|---|---|
| `BASE_URL`, `SWAG_PASSWORD` | See the README |
| `KNOWN_DEFECTS_SUITE` | `all` (default), `cart`, `checkout` or `inventory`. Set by `scripts/run-known-defects.mjs`; do not set it in CI |

## Running suites independently

| Suite | Regression | Known defects (Chromium) |
|---|---|---|
| Login | `npm run test:login` | - |
| Inventory | `npm run test:inventory` | `npm run test:known-defects:inventory` |
| Cart | `npm run test:cart` | `npm run test:known-defects:cart` |
| Checkout | `npm run test:checkout` | `npm run test:known-defects:checkout` |
| Unit tests | `npm run test:unit` | - |
| CI scripts | `npm run test:scripts` | - |

- Regression commands use all three browsers. Add `-- --project=chromium` for one.
- Known defects in all browsers: `node scripts/run-known-defects.mjs all`
- A partial known-defect run checks every registered case of that area. `verify` does not accept partial runs.
- Filtering known defects by hand (`-g`) reports the other cases as missing, on purpose.

## Adding a suite

1. Add the scenarios in `support/<area>-scenarios.ts` and the spec in `tests/<area>.spec.ts`.
2. If there are confirmed defects: add `known-defects/<area>.known-defects.spec.ts` and register the cases in `test-data/known-defects.ts`, including one line in `knownDefectSuites`.
3. Add the npm scripts, and raise `minimumPerBrowser` to the new number (shown in the `verify` summary).

A new browser needs three changes: `projects` in `playwright.config.ts`, both `matrix` lists in the workflow, and `browsers` in the baseline.

If a known-defect job approaches 8 minutes again, split it with Playwright's `--shard` or by functional area. That needs a change in `verify`, which now expects one complete result per browser. Do not shorten timeouts.

## QA-005: before and after

`npm run ci:metrics -- <run id>` measures any run of this workflow. The current run is measured in the summary of its `verify` job.

| Metric | Before ([run #14](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50858256735)) | Target | After ([run #18](https://github.com/Delta-Vortex/swag-labs-qa-automation/actions/runs/50877920231)) |
|---|---|---|---|
| Known-defect CI duration (slowest browser) | 14 min 54 s | under 8 min | **5 min 31 s** (-63%) |
| Known-defect artifacts | 1004.9 MB | under 300 MB | **130.9 MB** (-87%) |
| Regression CI duration (slowest browser) | 4 min 39 s | - | 2 min 12 s |
| Whole workflow | 15 min 4 s | - | 5 min 55 s |
| Test executions | 573 | no reduction | 579 (573 + 2 new unit tests in 3 browsers) |
| Unexpected failures | 0 | 0 | 0 |

| Run #18 | Chromium | Firefox | WebKit |
|---|---|---|---|
| Known-defect job | 4 min 07 s | 5 min 31 s | 4 min 54 s |
| Known-defect report | 40.1 MB | 27.3 MB | 63.5 MB |
| Regression job | 1 min 22 s | 2 min 12 s | 1 min 59 s |

### Causes and changes

| Cause | Change |
|---|---|
| One job ran all three browsers, one after another. Most of the time is spent waiting for assertions that are expected to fail | One job per browser |
| Every video was stored four times: as a file, inside `trace.zip`, and both again in the HTML report. Traces and screenshots were stored more than once as well | No video for known defects; only the HTML report is uploaded |
| In Firefox, the film strip in the trace repeats the same picture while a test waits: 281 images, 16 different ones, 98% of the largest trace. Firefox alone took 193.8 MB of the first optimized run (298.9 MB) | No film strip for known defects in Firefox |

On four evidence folders of a local Chromium run (cart, checkout and two inventory cases) this reduces 25.2 MB to 3.5 MB (-86%).

### Classification error found and fixed

CART-002 for `problem_user` checks several things softly, and each broken check waits 5 seconds. The case reached the 30 second test timeout before its last check. Playwright reports such a test as *failed* rather than *timed out*, so it was counted as a clean reproduction of BUG-001 although it never finished.

- The known-defect test timeout is now 60 seconds, so the case runs to the end.
- The classifier reports any case that ran out of time as an unexpected failure, with a unit test for this situation.

BUG-001 itself is not in doubt: the registered assertion failed first in every run.

### Browser installation

In the first optimized run (#17) `regression (webkit)` failed before any test started: a package server that is preconfigured on the GitHub runner answered 403. The other browsers finished, and `verify` failed because the WebKit result was missing, as intended. Because six jobs now install a browser instead of two, the installation is tried up to three times. Tests are still never retried.

### Costs

- The work is spread out, not reduced: all jobs together used 20 min 25 s of runner time (run #18) instead of 19 min 33 s (run #14), because every browser job repeats the setup.
- With `BASE_URL` at its default, up to six jobs with two workers each use the public demo site at the same time, instead of two jobs.
