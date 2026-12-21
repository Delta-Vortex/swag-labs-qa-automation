import { test, expect } from '@playwright/test';
import { classify, headline } from '../support/known-defect-classifier';
import { knownDefects, knownDefectScope, knownDefectSuites } from '../test-data/known-defects';

/**
 * Unit tests for the known-defect classifier (no browser needed). They pin down that only the
 * registered failure counts as a reproduction, so e.g. a broken login after a bug fix cannot be
 * reported as "bug still reproduces".
 */
const repro = { outcome: 'reproduced' as const, failsWith: 'button should change to Remove' };
const blocking = { outcome: 'blocked' as const, failsWith: '"Sauce Labs Bolt T-Shirt" should show Remove after adding' };
const err = (custom: string) =>
  `Error: ${custom}\n\nexpect(locator).toBeVisible() failed\n\nLocator: ...\nExpected: visible\nError: element(s) not found`;

test.describe('Known-defect classifier', () => {
  test('registered assertion in the test body is a direct reproduction', () => {
    const v = classify(repro, { status: 'failed', errors: [err(repro.failsWith), err('cart badge should show 1')], preconditionFailed: false });
    expect(v).toMatchObject({ classification: 'reproduced', expected: true });
  });

  test('registered assertion in a precondition step is blocked, not a reproduction', () => {
    const v = classify(blocking, { status: 'failed', errors: [err(blocking.failsWith)], preconditionFailed: true });
    expect(v).toMatchObject({ classification: 'blocked', expected: true });
  });

  test('a login failure is unexpected, even for a registered defect', () => {
    const login = 'Error: expect(page).toHaveURL(expected) failed\n\nExpected pattern: /\\/inventory\\.html$/';
    const v = classify(repro, { status: 'failed', errors: [login], preconditionFailed: false });
    expect(v).toMatchObject({ classification: 'unexpected-failure', expected: false });
  });

  test('a different assertion failing first is unexpected', () => {
    const v = classify(repro, { status: 'failed', errors: [err('cart badge should show 1'), err(repro.failsWith)], preconditionFailed: false });
    expect(v.classification).toBe('unexpected-failure');
  });

  test('the registered message as a prefix of another message does not match', () => {
    const v = classify(
      { outcome: 'reproduced', failsWith: '"Sauce Labs Bolt T-Shirt" should show Remove' },
      { status: 'failed', errors: [err('"Sauce Labs Bolt T-Shirt" should show Remove after adding')], preconditionFailed: true },
    );
    expect(v.classification).toBe('unexpected-failure');
  });

  test('a direct reproduction whose precondition failed is unexpected', () => {
    const v = classify(repro, { status: 'failed', errors: [err(repro.failsWith)], preconditionFailed: true });
    expect(v.classification).toBe('unexpected-failure');
  });

  test('a blocked case whose precondition passed is unexpected', () => {
    const v = classify(blocking, { status: 'failed', errors: [err(blocking.failsWith)], preconditionFailed: false });
    expect(v.classification).toBe('unexpected-failure');
  });

  test('a timeout is unexpected', () => {
    const v = classify(repro, { status: 'timedOut', errors: ['Test timeout of 30000ms exceeded.'], preconditionFailed: false });
    expect(v.classification).toBe('unexpected-failure');
  });

  test('a timeout after the registered soft failure is unexpected, although Playwright reports "failed"', () => {
    const errors = [err(repro.failsWith), '\u001b[31mTest timeout of 30000ms exceeded.\u001b[39m'];
    const v = classify(repro, { status: 'failed', errors, preconditionFailed: false });
    expect(v).toMatchObject({ classification: 'unexpected-failure', expected: false });
    expect(v.reason).toContain('did not finish');
  });

  test('a pass is flagged as unexpected (bug possibly fixed)', () => {
    const v = classify(repro, { status: 'passed', errors: [], preconditionFailed: false });
    expect(v).toMatchObject({ classification: 'unexpected-pass', expected: false });
  });

  test('skipped, interrupted or missing results are not-run', () => {
    for (const status of ['skipped', 'interrupted', undefined] as const) {
      expect(classify(repro, { status, errors: [], preconditionFailed: false }).classification).toBe('not-run');
    }
  });

  test('headline strips colour codes and the "Error:" prefix', () => {
    expect(headline('\u001b[31mError: \u001b[39mbutton should change to Remove\n\ndetails')).toBe('button should change to Remove');
  });

  test('registry: every case belongs to exactly one suite, and an unknown suite is rejected', () => {
    const perSuite = Object.keys(knownDefectSuites).map((suite) => Object.keys(knownDefectScope(suite).cases).length);
    expect(perSuite.reduce((sum, n) => sum + n, 0)).toBe(Object.keys(knownDefects).length);
    expect(knownDefectScope().cases).toBe(knownDefects);
    for (const name of ['crat', '', 'toString']) expect(() => knownDefectScope(name), name).toThrow('Unknown known-defect suite');
  });

  test('registry: blocked cases point at a precondition message, reproductions do not', () => {
    for (const [key, entry] of Object.entries(knownDefects)) {
      const precondition = /(after adding|before continuing)$/.test(entry.failsWith);
      expect(precondition, key).toBe(entry.outcome === 'blocked');
    }
  });
});
