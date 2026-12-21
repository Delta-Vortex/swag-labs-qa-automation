import fs from 'node:fs';
import path from 'node:path';
import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestError, TestResult, TestStep } from '@playwright/test/reporter';
import { classify, CASE_ANNOTATION, type CaseAnnotation, type Classification, type Verdict } from '../support/known-defect-classifier';
import { knownDefectScope, type ExpectedOutcome } from '../test-data/known-defects';

/**
 * Reporter for the known-defect suite (playwright.known-defects.config.ts).
 *
 * Classifies every known-defect test as reproduced / blocked / unexpected-failure /
 * unexpected-pass / not-run (see support/known-defect-classifier.ts), writes
 * known-defects-summary.json and .md, and sets the run's exit status:
 *   PASSED only if every registered case in scope ran in every project AND ended exactly as registered.
 *   FAILED on any unexpected failure or pass, a missing/extra case, a global error,
 *   or an empty or interrupted run.
 * Expected failures therefore do not fail the run, and nothing unexpected can pass silently.
 *
 * Scope: all registered cases, or one functional area (option `suite`). The summary records it, so a
 * partial run cannot be mistaken for a complete one.
 */

interface Row {
  project: string;
  key: string;
  title: string;
  bugId: string;
  expectedOutcome: ExpectedOutcome;
  classification: Classification;
  expected: boolean;
  reason: string;
}

const CLASSES: Classification[] = ['reproduced', 'blocked', 'unexpected-failure', 'unexpected-pass', 'not-run'];
const LABEL: Record<Classification, string> = {
  reproduced: 'Reproduced (direct)',
  blocked: 'Blocked by defect',
  'unexpected-failure': 'Unexpected failure',
  'unexpected-pass': 'Unexpected pass',
  'not-run': 'Not run',
};

function preconditionFailed(steps: TestStep[]): boolean {
  return steps.some(
    (s) => (s.category === 'test.step' && /^precondition:/i.test(s.title) && !!s.error) || preconditionFailed(s.steps),
  );
}

export default class KnownDefectsReporter implements Reporter {
  private outputFolder: string;
  private scope: ReturnType<typeof knownDefectScope>;
  private suite?: Suite;
  private globalErrors: string[] = [];
  private testsStarted = 0;

  constructor(options: { outputFolder?: string; suite?: string } = {}) {
    this.outputFolder = options.outputFolder ?? 'test-results-known-defects';
    this.scope = knownDefectScope(options.suite);
  }

  onBegin(config: FullConfig, suite: Suite): void {
    this.suite = suite;
    // Resolve like Playwright's own reporters: relative to the config file, not the working directory.
    const base = config.configFile ? path.dirname(config.configFile) : config.rootDir;
    this.outputFolder = path.resolve(base, this.outputFolder);
  }

  onTestBegin(): void {
    this.testsStarted++;
  }

  onError(error: TestError): void {
    this.globalErrors.push(error.message ?? String(error.value ?? 'unknown error'));
  }

  async onEnd(result: FullResult): Promise<{ status: FullResult['status'] } | void> {
    // `--list` (or a filter matching nothing) runs no tests and ends "passed": nothing to judge.
    // A real run that starts no tests because of an error ends "failed" and is reported below.
    if (this.testsStarted === 0 && result.status === 'passed' && this.globalErrors.length === 0) return;

    const rows: Row[] = [];
    const problems: string[] = [...this.globalErrors.map((e) => `Global error: ${e.split('\n')[0]}`)];
    const registryKeys = Object.keys(this.scope.cases);

    for (const projectSuite of this.suite?.suites ?? []) {
      const project = projectSuite.project()?.name ?? projectSuite.title;
      const seen = new Set<string>();
      for (const test of projectSuite.allTests()) {
        const raw = test.annotations.find((a) => a.type === CASE_ANNOTATION)?.description;
        if (!raw) {
          problems.push(`[${project}] "${test.title}" has no ${CASE_ANNOTATION} annotation`);
          continue;
        }
        const meta = JSON.parse(raw) as CaseAnnotation;
        seen.add(meta.key);
        rows.push(this.row(project, test, meta));
      }
      for (const key of registryKeys.filter((k) => !seen.has(k))) {
        problems.push(`[${project}] registered case not planned: ${key}`);
      }
    }

    if (rows.length === 0) problems.push('No known-defect tests ran.');
    if (result.status === 'interrupted' || result.status === 'timedout') problems.push(`Run ${result.status}.`);
    for (const r of rows.filter((r) => !r.expected)) problems.push(`[${r.project}] ${LABEL[r.classification]}: ${r.title} - ${r.reason}`);

    const ok = problems.length === 0;
    this.write(rows, problems, ok, result);
    this.print(rows, problems, ok);
    return { status: ok ? 'passed' : 'failed' };
  }

  private row(project: string, test: TestCase, meta: CaseAnnotation): Row {
    const last: TestResult | undefined = test.results.at(-1);
    const verdict: Verdict = classify(
      { outcome: meta.outcome, failsWith: meta.failsWith },
      {
        status: last?.status,
        errors: (last?.errors ?? []).map((e) => e.message ?? String(e.value ?? '')),
        preconditionFailed: last ? preconditionFailed(last.steps) : false,
      },
    );
    return {
      project,
      key: meta.key,
      title: test.title,
      bugId: meta.bugId,
      expectedOutcome: meta.outcome,
      ...verdict,
    };
  }

  private counts(rows: Row[]): Record<Classification, number> {
    return Object.fromEntries(CLASSES.map((c) => [c, rows.filter((r) => r.classification === c).length])) as Record<
      Classification,
      number
    >;
  }

  private write(rows: Row[], problems: string[], ok: boolean, result: FullResult): void {
    fs.mkdirSync(this.outputFolder, { recursive: true });
    const projects = [...new Set(rows.map((r) => r.project))];
    const byProject = Object.fromEntries(projects.map((p) => [p, this.counts(rows.filter((r) => r.project === p))]));
    const totals = this.counts(rows);

    const json = {
      ok,
      suite: this.scope.suite,
      registered: Object.keys(this.scope.cases).length,
      playwrightStatus: result.status,
      durationMs: Math.round(result.duration),
      totals,
      byProject,
      problems,
      rows,
    };
    fs.writeFileSync(path.join(this.outputFolder, 'known-defects-summary.json'), JSON.stringify(json, null, 2));

    const md: string[] = [
      this.scope.suite === 'all' ? '## Known defects' : `## Known defects (partial run: ${this.scope.suite} only)`,
      '',
      ok
        ? '**Status: as registered.** Every known defect still reproduces or blocks exactly as recorded in `test-data/known-defects.ts`.'
        : '**Status: NEEDS INVESTIGATION.** At least one known-defect test did not behave as registered (see below).',
      '',
      `| Browser | ${CLASSES.map((c) => LABEL[c]).join(' | ')} | Total |`,
      `|---|${CLASSES.map(() => '---').join('|')}|---|`,
      ...projects.map((p) => `| ${p} | ${CLASSES.map((c) => byProject[p][c]).join(' | ')} | ${rows.filter((r) => r.project === p).length} |`),
      `| **Total** | ${CLASSES.map((c) => `**${totals[c]}**`).join(' | ')} | **${rows.length}** |`,
      '',
      '- *Reproduced*: the bug\'s own assertion failed in the test body (a confirmed reproduction).',
      '- *Blocked*: a precondition failed because of the bug, so the scenario could not be executed. Not an additional reproduction.',
      '- *Unexpected failure / pass*, *Not run*: investigate before trusting this run.',
    ];
    if (problems.length > 0) md.push('', '### To investigate', '', ...problems.map((p) => `- ${p}`));
    fs.writeFileSync(path.join(this.outputFolder, 'known-defects-summary.md'), md.join('\n') + '\n');
  }

  private print(rows: Row[], problems: string[], ok: boolean): void {
    const t = this.counts(rows);
    const line = CLASSES.map((c) => `${LABEL[c]}: ${t[c]}`).join(', ');
    console.log(`\nKnown defects [suite: ${this.scope.suite}] - ${line} (total ${rows.length})`);
    if (ok) {
      console.log('Known defects: all cases behaved as registered. Expected failures above are not new problems.');
    } else {
      console.log('Known defects: NEEDS INVESTIGATION');
      for (const p of problems) console.log(`  - ${p}`);
    }
  }
}
