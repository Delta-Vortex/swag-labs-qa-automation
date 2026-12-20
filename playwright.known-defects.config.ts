import { defineConfig } from '@playwright/test';
import baseConfig from './playwright.config';

/**
 * Known-defect reproduction suite, kept apart from the regression suite (tests/)
 * so CI results stay interpretable. Same browsers and settings, own output folders.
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
  ],
});
