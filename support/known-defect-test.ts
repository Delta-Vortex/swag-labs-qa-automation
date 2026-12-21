import { CASE_ANNOTATION, type CaseAnnotation } from './known-defect-classifier';
import type { KnownDefectCase } from '../test-data/known-defects';

/** Title, tag and annotations of a known-defect test. The reporter reads the annotation. */
export function knownDefectTest(c: { key: string; title: string }, entry: KnownDefectCase) {
  const { bugId, summary } = entry.defect;
  const meta: CaseAnnotation = { key: c.key, bugId, outcome: entry.outcome, failsWith: entry.failsWith };
  const prefix = entry.outcome === 'reproduced' ? bugId : `BLOCKED-BY-${bugId}`;
  return {
    title: `${prefix} ${c.title}`,
    details: {
      tag: '@known-defect',
      annotation: [
        { type: 'issue', description: `${bugId}: ${summary}` },
        { type: CASE_ANNOTATION, description: JSON.stringify(meta) },
      ],
    },
  };
}
