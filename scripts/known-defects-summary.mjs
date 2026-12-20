// Prints the known-defect summary (written by reporters/known-defects-reporter.ts) as Markdown
// for the GitHub Actions job summary, and FAILS (exit 1) when:
//   - the summary file is missing or unreadable (suite or reporter did not run),
//   - it contains no tests,
//   - or the reporter found anything unexpected.
// Usage: node scripts/known-defects-summary.mjs [test-results-known-defects]
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2] ?? 'test-results-known-defects';
const jsonFile = join(folder, 'known-defects-summary.json');
const mdFile = join(folder, 'known-defects-summary.md');

function fail(message) {
  console.log(`## Known defects\n\n**Status: NO VALID RESULT.** ${message}`);
  // Workflow command on stderr so it does not end up in the Markdown summary.
  console.error(`::error::Known defects: ${message}`);
  process.exit(1);
}

if (!existsSync(jsonFile) || !existsSync(mdFile)) {
  fail(`No known-defect summary found in \`${folder}\`: the suite or its reporter did not run. Check the job log.`);
}

let summary;
try {
  summary = JSON.parse(readFileSync(jsonFile, 'utf8'));
} catch (error) {
  fail(`The known-defect summary could not be read (${error.message}).`);
}

if (!Array.isArray(summary.rows) || summary.rows.length === 0) {
  fail('The known-defect summary contains no tests.');
}

console.log(readFileSync(mdFile, 'utf8'));

if (summary.ok !== true) {
  console.error(`::error::Known defects need investigation: ${summary.problems.length} problem(s). See the job summary.`);
  process.exit(1);
}
