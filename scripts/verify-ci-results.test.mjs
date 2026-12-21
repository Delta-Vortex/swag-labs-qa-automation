// Tests for the final CI check. Run with: npm run test:scripts
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { toMarkdown, verify } from './verify-ci-results.mjs';

const baseline = { browsers: ['chromium', 'firefox', 'webkit'], minimumPerBrowser: 5 };
const spec = (projectName, title, status = 'expected') => ({ title, tests: [{ projectName, status, results: [{}] }] });
const regression = (b) => ({ errors: [], suites: [{ specs: [spec(b, 'a')], suites: [{ specs: [spec(b, 'b'), spec(b, 'c')] }] }] });
const row = (project) => ({ project, expected: true, classification: 'reproduced' });
const known = (b) => ({ ok: true, suite: 'all', registered: 2, rows: [row(b), row(b)] });

let folder;
const save = (name, content) => writeFileSync(join(folder, name), typeof content === 'string' ? content : JSON.stringify(content));
const remove = (name) => rmSync(join(folder, name));
const problems = (needs) => verify(folder, baseline, needs).problems.join('\n');

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'ci-results-'));
  for (const b of baseline.browsers) {
    save(`regression-${b}.json`, regression(b));
    save(`known-defects-${b}.json`, known(b));
  }
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

test('complete and expected results pass', () => {
  const result = verify(folder, baseline, { regression: { result: 'success' } });
  assert.deepEqual(result.problems, []);
  assert.equal(result.ok, true);
  assert.match(toMarkdown(result), /\*\*15\*\*/);
});

for (const suite of ['regression', 'known-defects']) {
  test(`a missing ${suite} result fails and is named`, () => {
    remove(`${suite}-webkit.json`);
    const result = verify(folder, baseline);
    assert.equal(result.ok, false);
    assert.deepEqual(result.problems, [`Missing result: ${suite}-webkit.json`]);
    assert.match(toMarkdown(result), /\| webkit \|.*\*\*missing\*\*/);
  });

  test(`an unreadable ${suite} result fails`, () => {
    save(`${suite}-firefox.json`, '{"suites": [');
    assert.match(problems(), new RegExp(`Unreadable result: ${suite}-firefox.json`));
  });

  test(`${suite} results of another browser fail`, () => {
    save(`${suite}-webkit.json`, suite === 'regression' ? regression('chromium') : known('chromium'));
    assert.match(problems(), /webkit\] contains (a result for chromium|results for another browser)/);
  });
}

test('an empty folder fails for every browser and suite', () => {
  assert.equal(verify(join(folder, 'none'), baseline).problems.length, 6);
});

for (const status of ['unexpected', 'flaky', 'skipped']) {
  test(`a regression test that is ${status} fails`, () => {
    save('regression-chromium.json', { suites: [{ specs: [spec('chromium', 'a'), spec('chromium', 'b'), spec('chromium', 'broken', status)] }] });
    assert.match(problems(), new RegExp(`${status}: broken`));
  });
}

test('a regression run without tests, or with a global error, fails', () => {
  save('regression-chromium.json', { suites: [], errors: [{ message: 'Cannot find module\nstack' }] });
  assert.match(problems(), /no tests ran/);
  assert.match(problems(), /Cannot find module$/m);
});

test('known defects that are not as registered fail', () => {
  save('known-defects-chromium.json', { ...known('chromium'), ok: false });
  assert.match(problems(), /not as registered/);
  save('known-defects-chromium.json', { ...known('chromium'), rows: [row('chromium'), { ...row('chromium'), expected: false }] });
  assert.match(problems(), /not as registered/);
});

test('a partial known-defect run, or one with a case missing, fails', () => {
  save('known-defects-chromium.json', { ...known('chromium'), suite: 'cart' });
  assert.match(problems(), /partial run \(cart\)/);
  save('known-defects-chromium.json', { ...known('chromium'), rows: [row('chromium')] });
  assert.match(problems(), /1 result\(s\) for 2 registered case\(s\)/);
});

test('fewer tests than the coverage baseline fails', () => {
  save('regression-chromium.json', { suites: [{ specs: [spec('chromium', 'a')] }] });
  assert.match(problems(), /\[chromium\] 3 tests ran, at least 5 are required/);
});

test('a job that did not succeed fails, even if all results are there', () => {
  for (const result of ['failure', 'cancelled', 'skipped']) {
    assert.match(problems({ 'known-defects': { result } }), new RegExp(`Job "known-defects" ended with: ${result}`));
  }
});

test('a long problem list is shortened in the summary, not in the result', () => {
  const failed = Array.from({ length: 40 }, (_, i) => spec('chromium', `t${i}`, 'unexpected'));
  save('regression-chromium.json', { suites: [{ specs: failed }] });
  const result = verify(folder, baseline);
  assert.equal(result.problems.length, 40);
  assert.match(toMarkdown(result), /- \.\.\. and 10 more/);
});
