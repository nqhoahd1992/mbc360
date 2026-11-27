// Round 5 question 34: the evidence standard of Sheet 6 — grades, transferability and search records — enforced at the gates. Pure functions on the real rule
// code. Run: npm run verify:evidence-standard
import { createEmptyProject } from '../../../apps/web/src/store/factory';
import { GATE_READINESS } from '../src/config/gateReadiness';
import { SEARCH_SOURCES, TRANSFER_CHECKS } from '../src/config/evidenceStandard';
import { gateBlockers } from '../src/utils/gateProgress';
import {
  claimFinalGradeGapsAtTesting,
  claimFormulaGaps,
  claimLabelGaps,
  claimPreliminaryGradeGaps,
  clearStaleTransferConfirmations,
  deriveTransferConclusion,
  needGradeGaps,
  newlyConfirmedTransfers,
  searchCoverageGaps,
  searchRevisionGaps,
  searchRowGaps,
  searchSupportProblems,
  searchTopics,
  stampSearchRevisions,
  stampTransferConfirmations,
  transferRowGaps,
} from '../src/utils/evidenceStandard';
import type { ProjectData, RegisterRow } from '../src/types';

let bad = 0;
const t = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !extra ? '' : `   ${extra}`}`);
  if (!ok) bad++;
};

const project = (registers: Record<string, RegisterRow[]> = {}): ProjectData => {
  const p = createEmptyProject({ id: 'T', productCode: 'T', productSku: 'T', ownerDepartment: 'x', productGroup: 'x', brandCustomer: 'x', projectLead: 'x', dateOpened: '2026-01-01', targetLaunchDate: '2026-12-01', markets: ['Vietnam'], reviewers: {} } as never);
  p.registers = { ...p.registers, ...registers };
  return p;
};
const need = (over: RegisterRow = {}): RegisterRow => ({ needId: 'N-001', need: 'Soothes nipple skin', assertionKind: 'Scientific / efficacy premise', needEvidenceGrade: 'B', ...over });
const claim = (over: RegisterRow = {}): RegisterRow => ({ claimId: 'CLM-001', approvedWording: 'Soothes', preliminaryEvidenceGrade: 'B', evidenceGrade: 'B', evidenceTransferBasis: 'Direct evidence on the finished product', status: 'Pending', revision: 1, ...over });
const allPass = (): RegisterRow => Object.fromEntries(TRANSFER_CHECKS.flatMap((c) => [[`${c.key}Result`, 'Pass'], [`${c.key}Rationale`, 'same material'], [`${c.key}Evidence`, 'CoA 12']]));
const xfer = (over: RegisterRow = {}): RegisterRow => ({ transferId: 'TF-001', claimId: 'CLM-001', sourceRef: 'doi:10.1/x', ...allPass(), confirmedBy: 'Reviewer', confirmedDate: '2026-11-01', ...over });
const search = (source: string, over: RegisterRow = {}): RegisterRow => ({
  searchId: `SR-${source.slice(0, 3)}`, topic: 'Nipple soothing', database: source, sourceStatus: 'Searched', coverage: '2000-2026, English', searchString: '"nipple" AND soothing', searchDate: '2026-10-01',
  searcher: 'R', inclusionCriteria: 'human', exclusionCriteria: 'animal', screenedCount: 40, includedCount: 3, resultsLink: 'https://x/export', keyIncluded: 'Trial A', contradictory: 'none found',
  sourceIds: 'PMID 123', qualityAssessment: 'peer reviewed', supports: 'N-001, CLM-001', reviewer: 'Q', conclusion: 'supports', ...over,
});
const fullTopic = (over: RegisterRow = {}): RegisterRow[] => SEARCH_SOURCES.map((s) => search(s, over));

// ---- needs
t('a need with no kind is a gap', needGradeGaps(project({ needsTechnologyTraceability: [need({ assertionKind: '' })] })).length === 1);
t('a scientific premise needs its grade', needGradeGaps(project({ needsTechnologyTraceability: [need({ needEvidenceGrade: '' })] })).length === 1);
t('a commercial preference needs its rationale instead of a grade', needGradeGaps(project({ needsTechnologyTraceability: [need({ assertionKind: 'Not an efficacy / scientific assertion', needEvidenceGrade: '' })] })).length === 1 && needGradeGaps(project({ needsTechnologyTraceability: [need({ assertionKind: 'Not an efficacy / scientific assertion', needEvidenceGrade: '', assertionRationale: 'brand preference' })] })).length === 0);
t('a graded need passes, and an empty matrix has nothing to grade', needGradeGaps(project({ needsTechnologyTraceability: [need()] })).length === 0 && needGradeGaps(project()).length === 0);

// ---- transferability
t('a complete row has no gaps', transferRowGaps(xfer()).length === 0);
t('an unanswered check is a gap, naming it', transferRowGaps(xfer({ doseResult: '' })).some((g) => /Dose/.test(g)));
t('a Pass without its evidence, or rationale, is a gap', transferRowGaps(xfer({ vehicleEvidence: '' })).length === 1 && transferRowGaps(xfer({ vehicleRationale: '' })).length === 1);
t('N/A needs its justification but not evidence', transferRowGaps(xfer({ endpointResult: 'N/A', endpointEvidence: '' })).length === 0 && transferRowGaps(xfer({ endpointResult: 'N/A', endpointRationale: '', endpointEvidence: '' })).length === 1);
t('the conclusion is derived: all Pass is Transferable', deriveTransferConclusion(xfer()) === 'Transferable');
t('...a justified N/A counts as passing', deriveTransferConclusion(xfer({ exposureResult: 'N/A' })) === 'Transferable');
t('...any Fail or Unknown makes it inference only', deriveTransferConclusion(xfer({ doseResult: 'Fail' })) === 'Inference only / insufficient' && deriveTransferConclusion(xfer({ identityResult: 'Unknown' })) === 'Inference only / insufficient');
t('...so does an unanswered check', deriveTransferConclusion(xfer({ combinationResult: '' })) === 'Inference only / insufficient');
{
  const committed = [xfer()];
  t('changing what was assessed withdraws the confirmation', clearStaleTransferConfirmations(committed, [xfer({ doseResult: 'Fail' })])[0].confirmedBy === '');
  t('an unrelated edit does not', clearStaleTransferConfirmations(committed, [{ ...xfer(), confirmedDate: '2026-11-02' }])[0].confirmedBy === 'Reviewer');
  const fresh = [xfer({ confirmedBy: '' })];
  t('a newly named reviewer is found, and the date is the server\'s', newlyConfirmedTransfers(fresh, [xfer({ confirmedDate: 'forged' })]).length === 1 && stampTransferConfirmations(fresh, [xfer({ confirmedDate: 'forged' })], '2026-11-27')[0].confirmedDate === '2026-11-27');
  t('an existing confirmation keeps its date', stampTransferConfirmations(committed, [xfer()], '2026-12-01')[0].confirmedDate === '2026-11-01');
}

// ---- claims
t('Gate 3: a claim without a preliminary grade is a gap, one with it is not', claimPreliminaryGradeGaps(project({ claimEvidenceTraceability: [claim({ preliminaryEvidenceGrade: '' })] })).length === 1 && claimPreliminaryGradeGaps(project({ claimEvidenceTraceability: [claim()] })).length === 0);
t('a claim excluded from scope needs none', claimPreliminaryGradeGaps(project({ claimEvidenceTraceability: [claim({ preliminaryEvidenceGrade: '', claimScope: 'Excluded — rejected concept' })] })).length === 0);
t('Gate 5: direct evidence on the finished product passes', claimFormulaGaps(project({ claimEvidenceTraceability: [claim()] })).length === 0);
t('...a claim must say how its evidence applies', claimFormulaGaps(project({ claimEvidenceTraceability: [claim({ evidenceTransferBasis: '' })] })).length === 1);
t('...an inference is capped at C: Grade A or B is refused, C is accepted', claimFormulaGaps(project({ claimEvidenceTraceability: [claim({ evidenceTransferBasis: 'Inference only — "designed to" wording' })] })).length === 1 && claimFormulaGaps(project({ claimEvidenceTraceability: [claim({ evidenceTransferBasis: 'Inference only — "designed to" wording', evidenceGrade: 'C', preliminaryEvidenceGrade: 'C' })] })).length === 0);
t('...a checked transferability needs a recorded, confirmed, transferable check', claimFormulaGaps(project({ claimEvidenceTraceability: [claim({ evidenceTransferBasis: 'Transferability checked' })] })).length === 1);
t('...and passes with one', claimFormulaGaps(project({ claimEvidenceTraceability: [claim({ evidenceTransferBasis: 'Transferability checked' })], evidenceTransferability: [xfer()] })).length === 0);
t('...but not when the reviewer has not confirmed it', claimFormulaGaps(project({ claimEvidenceTraceability: [claim({ evidenceTransferBasis: 'Transferability checked' })], evidenceTransferability: [xfer({ confirmedBy: '' })] })).length === 1);
t('...nor when it concludes inference only: a Grade A/B finished-product conclusion cannot rest on it', claimFormulaGaps(project({ claimEvidenceTraceability: [claim({ evidenceTransferBasis: 'Transferability checked' })], evidenceTransferability: [xfer({ doseResult: 'Fail' })] })).some((g) => /capped/.test(g)));
t('a claim marked Supported on Grade D, E or no grade is a hypothesis and cannot authorise a claim', claimFormulaGaps(project({ claimEvidenceTraceability: [claim({ status: 'Supported', evidenceGrade: 'D', preliminaryEvidenceGrade: 'D' })] })).some((g) => /hypothesis/.test(g)) && claimFormulaGaps(project({ claimEvidenceTraceability: [claim({ status: 'Supported', evidenceGrade: 'C', preliminaryEvidenceGrade: 'C' })] })).length === 0);
t('a hypothesis that stays exploratory (not Supported) is not blocked at Gate 5', claimFormulaGaps(project({ claimEvidenceTraceability: [claim({ evidenceGrade: 'E', preliminaryEvidenceGrade: 'E' })] })).length === 0);
t('Gate 8: a claim that rests on a performance test needs its final grade', claimFinalGradeGapsAtTesting(project({ claimEvidenceTraceability: [claim({ claimCategory: 'Cosmetic', evidenceGrade: '' })] })).length === 1 && claimFinalGradeGapsAtTesting(project({ claimEvidenceTraceability: [claim({ claimCategory: 'Cosmetic' })] })).length === 0);
t('Gate 10: every claim needs its final grade', claimLabelGaps(project({ claimEvidenceTraceability: [claim({ evidenceGrade: '' })] })).length === 1 && claimLabelGaps(project({ claimEvidenceTraceability: [claim()] })).length === 0);
t('an empty claim ledger passes every claim stage', claimFormulaGaps(project()).length === 0 && claimLabelGaps(project()).length === 0 && claimPreliminaryGradeGaps(project()).length === 0);

// ---- search register
t('a complete Searched entry has no gaps', searchRowGaps(search('PubMed')).length === 0);
t('zero included is a result: no source IDs needed', searchRowGaps(search('PubMed', { includedCount: 0, sourceIds: '' })).length === 0);
t('counts alone are insufficient: included > 0 needs the sources found', searchRowGaps(search('PubMed', { sourceIds: '' })).length === 1);
t('more included than screened is a gap', searchRowGaps(search('PubMed', { screenedCount: 2, includedCount: 5 })).length === 1);
t('every field is asked for', ['coverage', 'searchString', 'searchDate', 'searcher', 'inclusionCriteria', 'exclusionCriteria', 'resultsLink', 'keyIncluded', 'contradictory', 'reviewer', 'conclusion', 'supports'].every((k) => searchRowGaps(search('PubMed', { [k]: '' })).length === 1));
t('supplier or grey-literature evidence needs its quality assessment', searchRowGaps(search('Supplier / grey literature', { qualityAssessment: '' })).length === 1);
t('Not applicable needs its reason; a blank status is not allowed', searchRowGaps({ topic: 'x', database: 'PubMed', sourceStatus: 'Not applicable' }).length === 1 && searchRowGaps({ topic: 'x', database: 'PubMed', sourceStatus: 'Not applicable', naReason: 'no IP question' }).length === 0 && searchRowGaps({ topic: 'x', database: 'PubMed' }).length === 1);
{
  const complete = project({ needsLiteratureSearchMethod: fullTopic() });
  t('a topic is complete when all five sources are Searched or N/A', searchTopics(complete)[0].gaps.length === 0);
  t('...a missing source is named', searchTopics(project({ needsLiteratureSearchMethod: fullTopic().slice(0, 4) }))[0].gaps.some((g) => /Supplier/.test(g)));
  const naTopic = fullTopic().map((r, i) => (i === 3 ? { ...r, sourceStatus: 'Not applicable', naReason: 'no novelty question' } : r));
  t('...a not-applicable source with its reason completes it', searchTopics(project({ needsLiteratureSearchMethod: naTopic }))[0].gaps.length === 0);
  const withIds = project({ needsTechnologyTraceability: [need()], claimEvidenceTraceability: [claim()], needsLiteratureSearchMethod: fullTopic() });
  t('Gate 5: a need and a claim linked from a complete topic are covered', searchCoverageGaps(withIds).length === 0);
  t('...a claim no topic links is not', searchCoverageGaps(project({ needsTechnologyTraceability: [need()], claimEvidenceTraceability: [claim({ claimId: 'CLM-009' })], needsLiteratureSearchMethod: fullTopic() })).length === 1);
  t('...an incomplete topic covers nothing', searchCoverageGaps(project({ needsTechnologyTraceability: [need()], claimEvidenceTraceability: [claim()], needsLiteratureSearchMethod: fullTopic().slice(0, 4) })).length === 2);
  t('...a need that is not a scientific premise needs no search', searchCoverageGaps(project({ needsTechnologyTraceability: [need({ assertionKind: 'Not an efficacy / scientific assertion' })], needsLiteratureSearchMethod: fullTopic() })).length === 0);
  t('search entries may link only ids the project has', searchSupportProblems(withIds, [{ supports: 'N-001, CLM-777' }]).length === 1 && searchSupportProblems(withIds, [{ supports: 'n-001 clm-001' }]).length === 0);
  const stamped = stampSearchRevisions(withIds, [], [search('PubMed', { supportsRevisions: 'forged' })]);
  t('the server records the claim revision a search stood on', stamped[0].supportsRevisions === 'CLM-001 r1');
  const rev2 = project({ needsTechnologyTraceability: [need()], claimEvidenceTraceability: [claim({ revision: 2 })], needsLiteratureSearchMethod: fullTopic({ supportsRevisions: 'CLM-001 r1' }) });
  t('Gate 10: a search recorded against an earlier revision is out of date', searchRevisionGaps(rev2).length === 1);
  t('...and current once it names the claim\'s revision', searchRevisionGaps({ ...rev2, registers: { ...rev2.registers, needsLiteratureSearchMethod: fullTopic({ supportsRevisions: 'CLM-001 r2' }) } }).length === 0);
  t('an unrelated edit keeps the stamp, re-confirming renews it', stampSearchRevisions(rev2, [search('PubMed', { searchId: 'S1', supportsRevisions: 'CLM-001 r1' })], [search('PubMed', { searchId: 'S1', notes: 'n', supportsRevisions: 'x' })])[0].supportsRevisions === 'CLM-001 r1' && stampSearchRevisions(rev2, [search('PubMed', { searchId: 'S1', supportsRevisions: 'CLM-001 r1' })], [search('PubMed', { searchId: 'S1', conclusion: 'reviewed again' })])[0].supportsRevisions === 'CLM-001 r2');
}

// ---- the gates
{
  const has = (gate: string, id: string) => (GATE_READINESS[gate] ?? []).some((r) => r.id === id);
  t('the items sit at the gates the SME names', has('SG02', 'sg02-need-grades') && has('SG03', 'sg03-claim-grade') && has('SG05', 'sg05-claim-grade-basis') && has('SG05', 'sg05-search-record') && has('SG08', 'sg08-final-grade') && has('SG10', 'sg10-grade-authorises') && has('SG10', 'sg10-search-current'));
  const blocked = (p: ProjectData, gate: string, id: string) => gateBlockers(p, gate, 'Proceed with Conditions').some((b) => b.id === id);
  t('Gate 2 holds a need with no grade', blocked(project({ needsTechnologyTraceability: [need({ needEvidenceGrade: '' })] }), 'SG02', 'sg02-need-grades') && !blocked(project({ needsTechnologyTraceability: [need()] }), 'SG02', 'sg02-need-grades'));
  t('Gate 3 holds a claim with no preliminary grade', blocked(project({ claimEvidenceTraceability: [claim({ preliminaryEvidenceGrade: '' })] }), 'SG03', 'sg03-claim-grade'));
  t('Gate 5 holds a claim with no basis, and one no search covers', blocked(project({ claimEvidenceTraceability: [claim({ evidenceTransferBasis: '' })] }), 'SG05', 'sg05-claim-grade-basis') && blocked(project({ claimEvidenceTraceability: [claim()] }), 'SG05', 'sg05-search-record'));
  t('Gate 5 is met by a graded claim whose search record is complete', !blocked(project({ needsTechnologyTraceability: [need()], claimEvidenceTraceability: [claim()], needsLiteratureSearchMethod: fullTopic() }), 'SG05', 'sg05-search-record'));
  t('Gate 10 holds a claim authorised on hypothesis-grade evidence', blocked(project({ claimEvidenceTraceability: [claim({ status: 'Supported', evidenceGrade: 'E' })] }), 'SG10', 'sg10-grade-authorises'));
  t('a project with no claims is not held by these items', !['SG03', 'SG05', 'SG10'].some((g) => blocked(project(), g, g === 'SG03' ? 'sg03-claim-grade' : g === 'SG05' ? 'sg05-claim-grade-basis' : 'sg10-grade-authorises')));
}

if (bad > 0) {
  console.log(`\n${bad} case(s) failed`);
  process.exit(1);
}
console.log('\nAll evidence standard cases passed');
