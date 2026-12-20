// Summarises the known-defect JUnit report as Markdown (for the GitHub Actions job summary).
// Known-defect tests are expected to fail. A PASSING one means the bug may be fixed:
// it is listed and reported as a workflow warning so it is not missed.
import { readFileSync, existsSync } from 'node:fs';

const file = process.argv[2] ?? 'test-results-known-defects/junit.xml';
if (!existsSync(file)) {
  console.log(`## Known defects\n\nNo report found at \`${file}\`: the suite did not run. Check the job log.`);
  process.exit(0);
}

const xml = readFileSync(file, 'utf8');
const cases = [...xml.matchAll(/<testcase\b([^>]*?)(\/>|>([\s\S]*?)<\/testcase>)/g)].map((m) => {
  const attr = (name) => (m[1].match(new RegExp(`${name}="([^"]*)"`)) ?? [])[1] ?? '';
  const body = m[3] ?? '';
  return {
    name: attr('name'),
    project: attr('classname'),
    status: /<skipped/.test(body) ? 'skipped' : /<(failure|error)\b/.test(body) ? 'reproduced' : 'passed',
  };
});

const count = (s) => cases.filter((c) => c.status === s).length;
const passed = cases.filter((c) => c.status === 'passed');

console.log('## Known defects');
console.log('');
console.log('| Total | Still reproducing (failed as expected) | Passing (bug possibly fixed) | Skipped |');
console.log('|---|---|---|---|');
console.log(`| ${cases.length} | ${count('reproduced')} | ${passed.length} | ${count('skipped')} |`);

if (passed.length > 0) {
  console.log('\n### Passing known-defect tests: re-test the bug and remove its entry from `test-data/known-defects.ts`\n');
  for (const c of passed) console.log(`- ${c.name}`);
  // Workflow command on stderr so it does not end up in the Markdown summary.
  console.error(`::warning::${passed.length} known-defect test(s) passed - the linked bug may be fixed. See the job summary.`);
}
