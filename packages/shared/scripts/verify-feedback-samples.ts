// Verifies Round 5 question 42: several internal-panel samples in one project.
// Run: npm run verify:feedback-samples
import { createEmptyProject } from '../../../apps/web/src/store/factory';
import {
  assessmentOrders,
  entryRouteRefusal,
  pairedTesters,
  reassignProblems,
  sampleChangeProblems,
  sampleRecordGaps,
  sampleSummaries,
  samplesProblems,
} from '../src/utils/feedbackSamples';
import type { ChangeRecord, FeedbackEntry, FeedbackSample, ProjectData } from '../src/types';

let bad = 0;
const t = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !extra ? '' : `   ${extra}`}`);
  if (!ok) bad++;
};

const base: ProjectData = createEmptyProject({
  id: 'FS-T', productCode: 'X', productSku: 'X', productGroup: 'X', projectLead: 'Lead', ownerDepartment: 'X', dateOpened: '2026-01-01', targetLaunchDate: '2027-01-01', markets: ['Vietnam'], reviewers: {},
} as never);
const change = (over: Partial<ChangeRecord>): ChangeRecord => ({ changeId: 'CHG-001', title: 't', status: 'Under Review', owner: 'Owner', ...over }) as ChangeRecord;
const preLock = (changes: ChangeRecord[] = []): ProjectData => ({ ...base, changes });
// A controlled formula: Gate 05 has passed.
const controlled = (changes: ChangeRecord[] = []): ProjectData => ({
  ...base,
  changes,
  gates: base.gates.map((g) => (g.gateId === 'SG05' ? { ...g, status: 'Complete', decision: 'Proceed' } : g)),
});
const full = (over: Partial<FeedbackSample> = {}): FeedbackSample => ({
  id: 's1',
  sampleCode: 'S-001',
  sampleKind: 'Successive formula version',
  formulaVersion: 'F1.0',
  sampleBatchCode: 'B-1',
  preparation: 'Bench batch',
  studyProtocolLink: 'https://x/protocol',
  linkedChangeId: 'CHG-001',
  ...over,
});
const entry = (id: string, sampleId: string, tester: string, date: string, over: Partial<FeedbackEntry> = {}): FeedbackEntry => ({
  id, sampleId, testerName: tester, gender: 'F', dept: 'QA', dateTested: date, texture: 3, fragrance: 3, overall: 3, tooOilySlippery: 'No', wouldRecommend: 'Yes', ...over,
});

// (a) what each sample keeps
t('a complete sample has no gaps', sampleRecordGaps(full()).length === 0);
t('identity gaps are named: kind, formula version, batch, preparation, study / protocol link', sampleRecordGaps({ id: 's' }).join('|') === 'Sample kind|Formula version|Sample / batch code|Preparation|Study / protocol link');
t('an unknown sample kind is a gap', sampleRecordGaps(full({ sampleKind: 'Something' })).includes('Sample kind'));

// (c) change link
t('a valid CHG link passes before and after the lock', sampleChangeProblems(full(), preLock([change({})])).length === 0 && sampleChangeProblems(full(), controlled([change({})])).length === 0);
t('a CHG that is not on the project is refused', sampleChangeProblems(full({ linkedChangeId: 'CHG-999' }), preLock([change({})])).length === 1);
t('an FC alias resolves to its master change', sampleChangeProblems(full({ linkedChangeId: 'FC-001' }), preLock([change({ aliasIds: ['FC-001'] })])).length === 0);
t('before the lock: no change and no N/A is refused', sampleChangeProblems(full({ linkedChangeId: undefined }), preLock()).length === 1);
t('before the lock: N/A needs the context AND the iteration', sampleChangeProblems(full({ linkedChangeId: undefined, changeNotApplicable: true }), preLock()).length === 2);
t('before the lock: N/A with context and iteration passes', sampleChangeProblems(full({ linkedChangeId: undefined, changeNotApplicable: true, changeContext: 'Bench iteration only', iterationId: '3' }), preLock()).length === 0);
t('on a controlled formula: N/A needs the context but not an iteration', sampleChangeProblems(full({ linkedChangeId: undefined, changeNotApplicable: true, changeContext: 'Unrelated to any change' }), controlled()).length === 0);
t('on a controlled formula: neither a change nor N/A is refused', sampleChangeProblems(full({ linkedChangeId: undefined }), controlled()).length === 1);
t('on a controlled formula: N/A without context is refused', sampleChangeProblems(full({ linkedChangeId: undefined, changeNotApplicable: true }), controlled()).length === 1);

// only new or changed samples are judged
const old: FeedbackSample = { id: 's1', sampleCode: 'S-001', formulaVersion: 'F1.0' };
t('an unchanged old sample is not re-judged', samplesProblems(preLock(), [old], [old]).length === 0);
t('a changed old sample is judged', samplesProblems(preLock(), [old], [{ ...old, sampleBatchCode: 'B-9' }]).length > 0);
t('a new incomplete sample is judged', samplesProblems(preLock(), [], [{ id: 'n' }]).length > 0);
t('a new complete sample passes', samplesProblems(preLock([change({})]), [], [full()]).length === 0);

// approval route before participant use
t('feedback is refused against a sample whose approval route is not confirmed', !!entryRouteRefusal(full()));
t('...and allowed once confirmed', entryRouteRefusal(full({ studyRouteConfirmedBy: 'Someone' })) === undefined);
t('...and refused for a sample that does not exist', !!entryRouteRefusal(undefined));

// (b) one log, per-sample summaries, paired testers, assessment order
const samples = [full({ id: 'a', sampleCode: 'S-001' }), full({ id: 'b', sampleCode: 'S-002' })];
const entries = [
  entry('e1', 'a', 'Ann Lee', '2026-03-02', { overall: 5 }),
  entry('e2', 'a', 'Bo', '2026-03-02', { overall: 1, tooOilySlippery: 'Yes', wouldRecommend: 'No' }),
  entry('e3', 'b', 'ann  lee', '2026-03-01', { overall: 3 }),
  entry('e4', 'b', 'Cy', '2026-03-05'),
];
const sums = sampleSummaries(samples, entries);
t('each sample has its own totals, never summed across samples', sums[0].testers === 2 && sums[1].testers === 2 && sums[0].overall === 3 && sums[1].overall === 3);
t('slip risk and recommend rate are per sample', sums[0].slip === 1 && sums[0].recommendPct === 50 && sums[1].slip === 0 && sums[1].recommendPct === 100);
t('a sample with no entries has no averages, not zero', sampleSummaries([full({ id: 'z' })], [])[0].overall === null);
const orders = assessmentOrders(entries);
t('assessment order follows the tester across samples by date (names matched ignoring case and spacing)', orders.get('e3')?.order === 1 && orders.get('e1')?.order === 2 && orders.get('e1')?.of === 2);
t('a tester with one assessment is 1 of 1', orders.get('e2')?.of === 1);
const pairs = pairedTesters(entries);
t('a tester who assessed two samples is listed with the samples in the order assessed', pairs.length === 1 && pairs[0].sampleIds.join(',') === 'b,a');

// reviewed correction
t('a reviewed correction needs the entry, a different target and a reason', reassignProblems(entries[0], samples[1], 'Wrong sample typed').length === 0);
t('...no reason is refused', reassignProblems(entries[0], samples[1], '  ').length === 1);
t('...the same sample is refused', reassignProblems(entries[0], samples[0], 'x').length === 1);
t('...an unknown entry or target is refused', reassignProblems(undefined, undefined, 'x').length === 2);

console.log(bad === 0 ? '\nAll feedback-sample checks pass.' : `\n${bad} check(s) FAILED.`);
process.exit(bad === 0 ? 0 : 1);
