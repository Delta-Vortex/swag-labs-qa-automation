// Measures a GitHub Actions run: duration per job and size per artifact, as Markdown.
// Works for every run of this workflow, so runs before and after a change are measured the same way.
// Usage: npm run ci:metrics -- <run id> [<run id> ...]
// In CI it measures the current run and also writes to the job summary.
// GITHUB_TOKEN is optional for a public repository. This script reports only; it never judges a run.
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const MB = 1024 * 1024;
const GROUPS = ['regression', 'known-defects'];

export const formatDuration = (ms) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
};
export const formatSize = (bytes) => `${(bytes / MB).toFixed(1)} MB`;

/** Regression artifacts are the ones that do not mention known defects (also in runs before QA-005). */
const artifactGroup = (name) => (name.includes('known-defects') ? 'known-defects' : 'regression');

export function summarise(jobs, artifacts) {
  const finished = jobs
    .filter((j) => j.started_at && j.completed_at && j.conclusion !== 'skipped')
    .map((j) => ({ name: j.name, start: Date.parse(j.started_at), end: Date.parse(j.completed_at) }));
  // Wall clock: from the first start to the last end, so waiting for a free runner is included.
  const span = (list) => (list.length ? Math.max(...list.map((j) => j.end)) - Math.min(...list.map((j) => j.start)) : undefined);
  const size = (list) => list.reduce((sum, a) => sum + a.size_in_bytes, 0);
  return {
    jobs: finished.map((j) => ({ name: j.name, ms: j.end - j.start })),
    artifacts: artifacts.map((a) => ({ name: a.name, bytes: a.size_in_bytes })),
    groups: GROUPS.map((group) => ({
      group,
      ms: span(finished.filter((j) => j.name.startsWith(group))),
      bytes: size(artifacts.filter((a) => artifactGroup(a.name) === group)),
    })),
    total: { ms: span(finished), bytes: size(artifacts) },
  };
}

export function toMarkdown(title, { jobs, artifacts, groups, total }) {
  const time = (ms) => (ms === undefined ? '-' : formatDuration(ms));
  return [
    `## CI metrics: ${title}`,
    '',
    '| Suite | Duration (all browsers) | Artifacts |',
    '|---|---|---|',
    ...groups.map((g) => `| ${g.group} | ${time(g.ms)} | ${formatSize(g.bytes)} |`),
    `| **Total** | ${time(total.ms)} | ${formatSize(total.bytes)} |`,
    '',
    '| Job | Duration |',
    '|---|---|',
    ...jobs.map((j) => `| ${j.name} | ${formatDuration(j.ms)} |`),
    '',
    '| Artifact | Size |',
    '|---|---|',
    ...artifacts.map((a) => `| ${a.name} | ${formatSize(a.bytes)} |`),
    '',
  ].join('\n');
}

async function getAll(path, key) {
  const items = [];
  for (let page = 1; ; page++) {
    const response = await fetch(`https://api.github.com/repos/${path}?per_page=100&page=${page}`, {
      headers: {
        accept: 'application/vnd.github+json',
        ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      },
    });
    if (!response.ok) throw new Error(`GitHub API ${response.status} for ${path}`);
    const batch = (await response.json())[key];
    items.push(...batch);
    if (batch.length < 100) return items;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const repository = process.env.GITHUB_REPOSITORY ?? 'Delta-Vortex/swag-labs-qa-automation';
  const runs = process.argv.length > 2 ? process.argv.slice(2) : [process.env.GITHUB_RUN_ID].filter(Boolean);
  if (runs.length === 0) {
    console.error('Usage: npm run ci:metrics -- <run id> [<run id> ...]');
    process.exit(1);
  }
  for (const run of runs) {
    const path = `${repository}/actions/runs/${run}`;
    const markdown = toMarkdown(`run ${run}`, summarise(await getAll(`${path}/jobs`, 'jobs'), await getAll(`${path}/artifacts`, 'artifacts')));
    console.log(markdown);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown + '\n');
  }
}
