// Final CI check over all browsers. Every browser runs in its own job, so no single job can see that
// another one is missing. This script reads the small result file of each job and FAILS (exit 1) when:
//   - a browser has no result file for the regression or the known-defect suite, or it is unreadable,
//   - a result file holds another browser's results, or a partial known-defect run,
//   - a regression test failed, was flaky or was skipped,
//   - a known defect did not behave as registered,
//   - a browser ran fewer tests than test-data/coverage-baseline.json requires,
//   - or a job this check depends on did not succeed.
// Usage: node scripts/verify-ci-results.mjs <folder> ['<needs as JSON>']
// Files: regression-<browser>.json (Playwright JSON reporter)
//        known-defects-<browser>.json (reporters/known-defects-reporter.ts)
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Keeps the job summary readable when a whole suite fails. */
const MAX_LISTED = 30;

function read(folder, name, problems) {
  try {
    return JSON.parse(readFileSync(join(folder, name), 'utf8'));
  } catch (error) {
    problems.push(error.code === 'ENOENT' ? `Missing result: ${name}` : `Unreadable result: ${name} (${error.message})`);
    return undefined;
  }
}

function allTests(suites = []) {
  return suites.flatMap((s) => [
    ...(s.specs ?? []).flatMap((spec) => spec.tests.map((t) => ({ ...t, title: spec.title }))),
    ...allTests(s.suites),
  ]);
}

/** Returns the number of tests that ran, or undefined if there is no usable result. */
function checkRegression(browser, report, problems) {
  if (!report) return undefined;
  const label = `regression, ${browser}`;
  const tests = allTests(report.suites);
  if (tests.length === 0) problems.push(`[${label}] no tests ran`);
  for (const error of report.errors ?? []) problems.push(`[${label}] ${String(error.message ?? 'unknown error').split('\n')[0]}`);
  for (const t of tests) {
    if (t.projectName !== browser) problems.push(`[${label}] contains a result for ${t.projectName}: ${t.title}`);
    else if (t.status !== 'expected') problems.push(`[${label}] ${t.status}: ${t.title}`);
  }
  return tests.filter((t) => t.projectName === browser && t.status !== 'skipped' && t.results?.length > 0).length;
}

function checkKnownDefects(browser, summary, problems) {
  if (!summary) return undefined;
  const label = `known defects, ${browser}`;
  const rows = Array.isArray(summary.rows) ? summary.rows : [];
  const own = rows.filter((r) => r.project === browser);
  if (summary.suite !== 'all') problems.push(`[${label}] partial run (${summary.suite ?? 'unknown scope'}), a complete run is required`);
  if (own.length !== rows.length) problems.push(`[${label}] contains results for another browser`);
  if (own.length === 0 || own.length !== summary.registered) {
    problems.push(`[${label}] ${own.length} result(s) for ${summary.registered ?? 'an unknown number of'} registered case(s)`);
  }
  if (summary.ok !== true || own.some((r) => r.expected !== true)) {
    problems.push(`[${label}] not as registered, see that job's summary`);
  }
  return own.filter((r) => r.classification !== 'not-run').length;
}

export function verify(folder, baseline, needs = {}) {
  const problems = [];
  const rows = [];
  for (const [job, { result }] of Object.entries(needs)) {
    if (result !== 'success') problems.push(`Job "${job}" ended with: ${result}`);
  }
  for (const browser of baseline.browsers) {
    const regression = checkRegression(browser, read(folder, `regression-${browser}.json`, problems), problems);
    const known = checkKnownDefects(browser, read(folder, `known-defects-${browser}.json`, problems), problems);
    rows.push({ browser, regression, known });
    // Moving a case between the suites (bug found or fixed) keeps the sum the same.
    if (regression !== undefined && known !== undefined && regression + known < baseline.minimumPerBrowser) {
      problems.push(`[${browser}] ${regression + known} tests ran, at least ${baseline.minimumPerBrowser} are required (test-data/coverage-baseline.json)`);
    }
  }
  return { ok: problems.length === 0, problems, rows };
}

export function toMarkdown({ ok, problems, rows }) {
  const cell = (n) => n ?? '**missing**';
  const sum = (key) => rows.reduce((total, r) => total + (r[key] ?? 0), 0);
  return [
    '## All browsers',
    '',
    ok ? '**Status: complete.** Every browser reported both suites, and every result is as expected.' : '**Status: FAILED.**',
    '',
    '| Browser | Regression | Known defects | Tests run |',
    '|---|---|---|---|',
    ...rows.map((r) => `| ${r.browser} | ${cell(r.regression)} | ${cell(r.known)} | ${(r.regression ?? 0) + (r.known ?? 0)} |`),
    `| **Total** | ${sum('regression')} | ${sum('known')} | **${sum('regression') + sum('known')}** |`,
    ...(ok ? [] : ['', '### To investigate', '', ...problems.slice(0, MAX_LISTED).map((p) => `- ${p}`)]),
    ...(problems.length > MAX_LISTED ? [`- ... and ${problems.length - MAX_LISTED} more`] : []),
    '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [folder = 'ci-results', needs] = process.argv.slice(2);
  const baseline = JSON.parse(readFileSync(new URL('../test-data/coverage-baseline.json', import.meta.url), 'utf8'));
  const result = verify(folder, baseline, needs ? JSON.parse(needs) : {});
  const markdown = toMarkdown(result);
  console.log(markdown);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown + '\n');
  if (!result.ok) {
    console.error(`::error::CI results are incomplete or not as expected: ${result.problems.length} problem(s). See the job summary.`);
    process.exit(1);
  }
}
