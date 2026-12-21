import type { ExpectedOutcome } from '../test-data/known-defects';

/**
 * Pure classification of one known-defect test result. Kept free of Playwright runtime objects
 * so it can be unit-tested (tests/known-defect-classifier.spec.ts).
 */
/** Test annotation carrying a known-defect case's registration (read by the reporter). */
export const CASE_ANNOTATION = 'known-defect-case';

export interface CaseAnnotation {
  key: string;
  bugId: string;
  outcome: ExpectedOutcome;
  failsWith: string;
}

export type Classification =
  | 'reproduced' // the bug's own assertion failed in the test body, as registered
  | 'blocked' // a precondition step failed with the registered message: the case could not run
  | 'unexpected-failure' // failed for any other reason (login, site, timeout, another assertion)
  | 'unexpected-pass' // the bug may be fixed: re-test and update the registry
  | 'not-run'; // planned but produced no result (skipped, interrupted, crashed)

export interface Expectation {
  outcome: ExpectedOutcome;
  failsWith: string;
}

export interface ObservedResult {
  /** Playwright TestResult.status, or undefined if the test never produced a result. */
  status?: 'passed' | 'failed' | 'timedOut' | 'skipped' | 'interrupted';
  /** Error messages in the order they occurred (TestResult.errors). */
  errors: string[];
  /** True if a step titled "precondition: ..." failed. */
  preconditionFailed: boolean;
}

export interface Verdict {
  classification: Classification;
  expected: boolean;
  reason: string;
}

/** Strips ANSI colour codes and the "Error: " prefix, and returns the first line. */
export function headline(message: string): string {
  const plain = message.replace(/\u001b\[[0-9;]*m/g, '');
  const first = plain.split(/\r?\n/).find((line) => line.trim() !== '') ?? '';
  return first.replace(/^\s*Error:\s*/, '').trim();
}

export function classify(expectation: Expectation, observed: ObservedResult): Verdict {
  const { status, errors, preconditionFailed } = observed;

  if (status === undefined || status === 'skipped' || status === 'interrupted') {
    return { classification: 'not-run', expected: false, reason: `test did not run (${status ?? 'no result'})` };
  }
  if (status === 'passed') {
    return { classification: 'unexpected-pass', expected: false, reason: 'passed: the bug may be fixed, re-test it' };
  }
  if (status === 'timedOut') {
    return { classification: 'unexpected-failure', expected: false, reason: `timed out: ${headline(errors[0] ?? '')}` };
  }

  // If a soft assertion failed first, Playwright reports "failed" even when the test then ran out of
  // time. The case did not finish, so its remaining checks are unknown: never a clean reproduction.
  const timeout = errors.map(headline).find((e) => /^Test timeout of \d+ms exceeded/.test(e));
  if (timeout) {
    return { classification: 'unexpected-failure', expected: false, reason: `did not finish: ${timeout}` };
  }

  const first = headline(errors[0] ?? '');
  if (first !== expectation.failsWith) {
    return {
      classification: 'unexpected-failure',
      expected: false,
      reason: `first failure "${first || '(no error message)'}" is not the registered "${expectation.failsWith}"`,
    };
  }

  if (expectation.outcome === 'reproduced') {
    return preconditionFailed
      ? { classification: 'unexpected-failure', expected: false, reason: 'registered as a direct reproduction, but a precondition step failed' }
      : { classification: 'reproduced', expected: true, reason: `failed with "${first}"` };
  }
  return preconditionFailed
    ? { classification: 'blocked', expected: true, reason: `precondition failed with "${first}"` }
    : { classification: 'unexpected-failure', expected: false, reason: 'registered as blocked, but no precondition step failed' };
}
