// Runs the known-defect suite, complete or for one functional area, on every operating system.
// Usage: node scripts/run-known-defects.mjs [all|cart|checkout|inventory] [Playwright options]
// Example: node scripts/run-known-defects.mjs cart --project=chromium
// An unknown name fails (see knownDefectScope in test-data/known-defects.ts).
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const suite = args[0] && !args[0].startsWith('-') ? args.shift() : 'all';
const cli = createRequire(import.meta.url).resolve('@playwright/test/cli');

const result = spawnSync(process.execPath, [cli, 'test', '--config=playwright.known-defects.config.ts', ...args], {
  stdio: 'inherit',
  env: { ...process.env, KNOWN_DEFECTS_SUITE: suite },
});
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
