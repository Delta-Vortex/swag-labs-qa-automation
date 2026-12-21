// Tests for the CI measurements. Run with: npm run test:scripts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatDuration, summarise, toMarkdown } from './ci-metrics.mjs';

const job = (name, start, end, conclusion = 'success') => ({
  name,
  conclusion,
  started_at: `2026-12-21T10:${start}Z`,
  completed_at: end && `2026-12-21T10:${end}Z`,
});
const artifact = (name, mb) => ({ name, size_in_bytes: mb * 1024 * 1024 });

test('parallel jobs count as wall clock time, artifacts are added up per suite', () => {
  const metrics = summarise(
    [
      job('known-defects (chromium)', '00:00', '05:00'),
      job('known-defects (webkit)', '00:30', '06:30'),
      job('regression (chromium)', '00:00', '02:00'),
      job('verify', '06:40', null), // still running: this is the job that measures
    ],
    [artifact('report-known-defects-chromium', 40), artifact('report-known-defects-webkit', 50), artifact('report-regression-chromium', 1)],
  );
  assert.deepEqual(metrics.groups, [
    { group: 'regression', ms: 120_000, bytes: 1024 * 1024 },
    { group: 'known-defects', ms: 390_000, bytes: 90 * 1024 * 1024 },
  ]);
  assert.equal(metrics.jobs.length, 3);
  assert.match(toMarkdown('run 1', metrics), /\| known-defects \| 6 min 30 s \| 90\.0 MB \|/);
});

test('the job and artifact names used before QA-005 are recognised', () => {
  const { groups } = summarise(
    [job('regression', '00:00', '04:39'), job('known-defects', '00:00', '14:54')],
    [artifact('playwright-report', 1), artifact('playwright-report-known-defects', 1000)],
  );
  assert.deepEqual(groups.map((g) => [formatDuration(g.ms), g.bytes / 1024 / 1024]), [['4 min 39 s', 1], ['14 min 54 s', 1000]]);
});

test('a suite without finished jobs has no duration', () => {
  const metrics = summarise([job('regression (webkit)', '00:00', '00:00', 'skipped')], []);
  assert.match(toMarkdown('run 1', metrics), /\| regression \| - \| 0\.0 MB \|/);
});
