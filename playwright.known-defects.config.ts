import { defineConfig } from '@playwright/test';
import baseConfig from './playwright.config';
import { knownDefectScope } from './test-data/known-defects';

/**
 * Known-defect suite, kept apart from the regression suite (tests/) so CI results stay
 * interpretable. Same browsers and settings, own output folders. The known-defect reporter
 * makes the run pass only when every registered defect behaves exactly as registered.
 *
 * KNOWN_DEFECTS_SUITE limits the run to one functional area (set by scripts/run-known-defects.mjs).
 * The reporter then expects that area's registered cases only. CI never sets it: the final CI check
 * accepts complete runs only.
 */
const scope = knownDefectScope(process.env.KNOWN_DEFECTS_SUITE);

export default defineConfig({
  ...baseConfig,
  testDir: './known-defects',
  testMatch: scope.suite === 'all' ? '**/*.known-defects.spec.ts' : `**/${scope.suite}.known-defects.spec.ts`,
  outputDir: './test-results-known-defects',
  // Cases that check several things softly wait 5 s for every check the defect breaks. CART-002 needs
  // about 40 s in total, so the default 30 s would cut it off before its last check.
  timeout: 60_000,
  // Always keep evidence for defect reproductions, not only on failure. No video: the trace already
  // shows every step (film strip, DOM snapshots, network, console), and Playwright would store each
  // video in the trace as well.
  use: { ...baseConfig.use, trace: 'on', screenshot: 'on', video: 'off' },
  // While a test waits for something that never appears, Firefox stores the same picture again and
  // again (281 images, 16 different ones, in the largest trace). Only the film strip is left out:
  // DOM snapshots, network, console and the final screenshot stay, as do the Chromium and WebKit strips.
  projects: baseConfig.projects?.map((project) =>
    project.name === 'firefox' ? { ...project, use: { ...project.use, trace: { mode: 'on', screenshots: false } } } : project,
  ),
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report-known-defects' }],
    ['junit', { outputFile: 'test-results-known-defects/junit.xml' }],
    // Last on purpose: classifies each result and sets the run's exit status (see the reporter).
    ['./reporters/known-defects-reporter.ts', { outputFolder: 'test-results-known-defects', suite: scope.suite }],
  ],
});
