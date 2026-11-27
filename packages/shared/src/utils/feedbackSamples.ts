// Round 5 question 42 (SME answer, 2026-11-05): several internal-panel samples in one project.
//
//   (a) support both successive formula versions and simultaneous variants / comparators; keep each sample's identity, formula revision,
//       batch, preparation and study / protocol link.
//   (b) one feedback log with a required Sample ID on every row, a filtered log and summary per sample, a combined view that compares
//       samples WITHOUT mixing totals; where one tester assesses several samples keep the tester / study linkage and the assessment
//       order / date; keep the imported default-sample attribution and allow a reviewed correction without losing history.
//   (c) a validated CHG link where the sample relates to a controlled change; a pre-lock development sample may instead link to its
//       iteration with CHG recorded as not applicable and the context; a trial sample needs a CHG only when it relates to a controlled
//       change. Panel work still follows the applicable human-study / safety approval route before participant use.
//
// One place for screen, API and verify script. Our readings (what "relates to a controlled change" means in practice, how the approval route is
// confirmed, the three sample kinds) are [ASSUMPTION: R6-Q49].
import type { FeedbackEntry, FeedbackSample, ProjectData } from '../types';
import { FEEDBACK_SAMPLE_KINDS } from '../config/gates';
import { changeLinkProblem, resolveChangeRef } from './changeLinks';
import { formulaWasApproved } from './formulaBaseline';

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

// Our reading of "relates to a controlled change": once the formula has been approved (it is a controlled baseline) EVERY sample of it
// either names the change it relates to or says, with the context, that it relates to none. Before the lock the sample names its
// development iteration instead. [ASSUMPTION: R6-Q49]
export function sampleChangeProblems(sample: FeedbackSample, project: ProjectData): string[] {
  const out: string[] = [];
  const chg = text(sample.linkedChangeId);
  if (chg !== '') {
    const problem = changeLinkProblem(resolveChangeRef(project.changes, chg), 'reference');
    if (problem) out.push(`The linked change "${chg}" is not valid: ${problem}`);
    return out;
  }
  const controlled = formulaWasApproved(project);
  if (!sample.changeNotApplicable) {
    out.push(
      controlled
        ? 'Link the Change Control record this sample relates to, or record that it relates to none (and why)'
        : 'Link the development iteration this sample belongs to and record that no Change Control record applies (and why), or link the change',
    );
    return out;
  }
  if (text(sample.changeContext) === '') out.push('Say why no Change Control record applies to this sample');
  if (!controlled && text(sample.iterationId) === '') out.push('A development sample without a change links the iteration it belongs to');
  return out;
}

// What a sample must carry whatever its change link is: the SME's five things (identity is the generated code).
export function sampleRecordGaps(sample: FeedbackSample): string[] {
  const out: string[] = [];
  if (!FEEDBACK_SAMPLE_KINDS.includes(sample.sampleKind as never)) out.push('Sample kind');
  if (text(sample.formulaVersion) === '') out.push('Formula version');
  if (text(sample.sampleBatchCode) === '') out.push('Sample / batch code');
  if (text(sample.preparation) === '') out.push('Preparation');
  if (text(sample.studyProtocolLink) === '') out.push('Study / protocol link');
  return out;
}

const sameSampleRecord = (a: FeedbackSample | undefined, b: FeedbackSample): boolean =>
  !!a &&
  (['sampleKind', 'formulaVersion', 'sampleBatchCode', 'preparation', 'studyProtocolLink', 'iterationId', 'linkedChangeId', 'changeContext', 'studyRoute'] as const).every(
    (k) => text(a[k]) === text(b[k]),
  ) &&
  !!a.changeNotApplicable === !!b.changeNotApplicable;

// Every problem with a NEW or CHANGED sample. An unchanged sample is not re-judged, so a sample recorded before this existed stays usable
// until somebody edits it.
export function samplesProblems(project: ProjectData, committed: readonly FeedbackSample[], samples: readonly FeedbackSample[]): string[] {
  const byId = new Map(committed.map((s) => [s.id, s]));
  const out: string[] = [];
  for (const s of samples) {
    if (sameSampleRecord(byId.get(s.id), s)) continue;
    const label = s.sampleCode ?? 'New sample';
    const gaps = sampleRecordGaps(s);
    if (gaps.length > 0) out.push(`${label}: still to fill in: ${gaps.join(', ')}`);
    for (const p of sampleChangeProblems(s, project)) out.push(`${label}: ${p}`);
    if (s.studyRouteConfirmedBy && text(s.studyRoute) === '') out.push(`${label}: name the approval route that was confirmed`);
  }
  return out;
}

// Panel work follows the applicable approval route BEFORE participants use the sample: no feedback can be recorded against a sample until
// someone has confirmed that route. [ASSUMPTION: R6-Q49]
export function entryRouteRefusal(sample: FeedbackSample | undefined): string | undefined {
  if (!sample) return 'the sample is not on this project';
  if (text(sample.studyRouteConfirmedBy) === '') {
    return `${sample.sampleCode ?? 'the sample'}: confirm the human-study / safety approval route before recording participant feedback`;
  }
  return undefined;
}

export interface SampleReassignment {
  fromSampleId: string;
  toSampleId: string;
  reason: string;
  by: string;
  at: string;
}

export function reassignProblems(entry: FeedbackEntry | undefined, target: FeedbackSample | undefined, reason: string): string[] {
  const out: string[] = [];
  if (!entry) out.push('The feedback entry does not exist');
  if (!target) out.push('The target sample is not on this project');
  if (entry && target && entry.sampleId === target.id) out.push('The entry already belongs to that sample');
  if (text(reason) === '') out.push('A reviewed correction needs its reason');
  return out;
}

const testerKey = (e: FeedbackEntry): string => text(e.testerName).toLowerCase().replace(/\s+/g, ' ');

// Where each entry stands among ITS tester's assessments across all samples: by date, then by the order recorded. A tester who assessed
// several samples is listed so paired responses stay traceable without merging their totals.
export function assessmentOrders(entries: readonly FeedbackEntry[]): Map<string, { order: number; of: number }> {
  const groups = new Map<string, { e: FeedbackEntry; i: number }[]>();
  entries.forEach((e, i) => {
    const k = testerKey(e);
    groups.set(k, [...(groups.get(k) ?? []), { e, i }]);
  });
  const out = new Map<string, { order: number; of: number }>();
  for (const list of groups.values()) {
    list.sort((a, b) => a.e.dateTested.localeCompare(b.e.dateTested) || a.i - b.i);
    list.forEach((x, n) => out.set(x.e.id, { order: n + 1, of: list.length }));
  }
  return out;
}

export interface SampleSummary {
  sampleId: string;
  testers: number;
  texture: number | null;
  fragrance: number | null;
  overall: number | null;
  recommendPct: number | null;
  slip: number;
}

// One summary per sample; totals are NEVER summed across samples.
export function sampleSummaries(samples: readonly FeedbackSample[], entries: readonly FeedbackEntry[]): SampleSummary[] {
  return samples.map((s) => {
    const mine = entries.filter((e) => e.sampleId === s.id);
    const avg = (f: 'texture' | 'fragrance' | 'overall') => (mine.length ? mine.reduce((t, e) => t + e[f], 0) / mine.length : null);
    return {
      sampleId: s.id,
      testers: mine.length,
      texture: avg('texture'),
      fragrance: avg('fragrance'),
      overall: avg('overall'),
      recommendPct: mine.length ? Math.round((mine.filter((e) => e.wouldRecommend !== 'No').length / mine.length) * 100) : null,
      slip: mine.filter((e) => e.tooOilySlippery === 'Yes').length,
    };
  });
}

// Testers who scored more than one sample, with the samples in the order they assessed them.
export function pairedTesters(entries: readonly FeedbackEntry[]): { tester: string; sampleIds: string[] }[] {
  const orders = assessmentOrders(entries);
  const groups = new Map<string, FeedbackEntry[]>();
  for (const e of entries) groups.set(testerKey(e), [...(groups.get(testerKey(e)) ?? []), e]);
  const out: { tester: string; sampleIds: string[] }[] = [];
  for (const list of groups.values()) {
    const ids = [...new Set(list.map((e) => e.sampleId))];
    if (ids.length < 2) continue;
    list.sort((a, b) => (orders.get(a.id)?.order ?? 0) - (orders.get(b.id)?.order ?? 0));
    out.push({ tester: list[0].testerName, sampleIds: [...new Set(list.map((e) => e.sampleId))] });
  }
  return out;
}
