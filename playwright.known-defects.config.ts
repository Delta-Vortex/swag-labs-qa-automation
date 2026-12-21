import { defineConfig } from '@playwright/test';
import baseConfig from './playwright.config';

/**
 * Known-defect suite, kept apart from the regression suite (tests/) so CI results stay
 * interpretable. Same browsers and settings, own output folders. The known-defect reporter
 * makes the run pass only when every registered defect behaves exactly as registered.
 */
export default defineConfig({
  ...baseConfig,
  testDir: './known-defects',
  outputDir: './test-results-known-defects',
  // Always keep evidence for defect reproductions, not only on failure.
  use: { ...baseConfig.use, trace: 'on', screenshot: 'on' },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report-known-defects' }],
    ['junit', { outputFile: 'test-results-known-defects/junit.xml' }],
    // Last on purpose: classifies each result and sets the run's exit status (see the reporter).
    ['./reporters/known-defects-reporter.ts', { outputFolder: 'test-results-known-defects' }],
  ],
});
