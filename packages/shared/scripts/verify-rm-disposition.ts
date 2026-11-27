// Verifies Round 5 question 41: the evidence disposition of a Supplier & Raw Material Evidence row is a stored state, the Approved-for-use flag follows from it, and a conditional
// acceptance carries what it needs. Run: npm run verify:rm-disposition
import { createEmptyProject } from '../../../apps/web/src/store/factory';
import { GATE_READINESS, type ReadinessCheck } from '../src/config/gateReadiness';
import {
  RM_EVIDENCE_APPROVED,
  RM_EVIDENCE_CONDITIONAL,
  RM_EVIDENCE_INCOMPLETE,
  RM_EVIDENCE_NOT_APPROVED,
  RM_EVIDENCE_NOT_USED,
  RM_EVIDENCE_STATUS_OPTIONS,
  RM_EVIDENCE_UNDER_REVIEW,
  createEmptyRegisterRow,
} from '../src/config/registers';
import { gateReadinessChecklist } from '../src/utils/gateProgress';
import {
  isRmDispositioned,
  newConditionalGaps,
  normalizeRmEvidenceRows,
  rmConditionalGaps,
  rmDisposition,
  rmEssentialEvidenceGaps,
  rmEvidenceContradictions,
  unresolvedRmRows,
} from '../src/utils/rmEvidence';
import type { NextAction, ProjectData, RegisterRow } from '../src/types';

let bad = 0;
const t = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !extra ? '' : `   ${extra}`}`);
  if (!ok) bad++;
};

// --- the stored default and the six dispositions ---------------------------------------------------------
t('every new row starts at "Incomplete — evidence review required", stored', createEmptyRegisterRow('supplierRmEvidence').evidenceStatus === RM_EVIDENCE_INCOMPLETE);
t('the six dispositions are the review team\'s, in their order', RM_EVIDENCE_STATUS_OPTIONS.join(' | ') === [RM_EVIDENCE_INCOMPLETE, RM_EVIDENCE_UNDER_REVIEW, RM_EVIDENCE_APPROVED, RM_EVIDENCE_CONDITIONAL, RM_EVIDENCE_NOT_APPROVED, RM_EVIDENCE_NOT_USED].join(' | '));
t('a row saved before the disposition was stored reads as its tick says', rmDisposition({ approvedForUse: true } as RegisterRow) === RM_EVIDENCE_APPROVED && rmDisposition({} as RegisterRow) === RM_EVIDENCE_INCOMPLETE);

// --- the flag follows the disposition, and who decided is the server's -----------------------------------
const TODAY = '2026-11-27';
const row = (over: Record<string, unknown>): RegisterRow => ({ rmCode: 'RM-1', inciName: 'Glycerin', evidenceStatus: RM_EVIDENCE_INCOMPLETE, approvedForUse: false, ...over }) as RegisterRow;
const one = (committed: RegisterRow[], incoming: RegisterRow[]) => normalizeRmEvidenceRows(committed, incoming, 'Dana', TODAY)[0];
const approved = one([row({})], [row({ evidenceStatus: RM_EVIDENCE_APPROVED })]);
t('choosing Approved for Use makes the flag true and stamps who decided and when', approved.approvedForUse === true && approved.evidenceDecidedBy === 'Dana' && approved.evidenceDecidedAt === TODAY);
t('any other disposition makes the flag false', [RM_EVIDENCE_INCOMPLETE, RM_EVIDENCE_UNDER_REVIEW, RM_EVIDENCE_CONDITIONAL, RM_EVIDENCE_NOT_APPROVED, RM_EVIDENCE_NOT_USED].every((s) => one([row({ approvedForUse: true, evidenceStatus: RM_EVIDENCE_APPROVED })], [row({ evidenceStatus: s })]).approvedForUse === false));
t('a client that sends only the tick is read as its tick says', one([row({})], [row({ evidenceStatus: '', approvedForUse: true })]).evidenceStatus === RM_EVIDENCE_APPROVED);
t('Incomplete and Under Review carry no decision stamp', [RM_EVIDENCE_INCOMPLETE, RM_EVIDENCE_UNDER_REVIEW].every((s) => one([approved], [{ ...approved, evidenceStatus: s }]).evidenceDecidedBy === ''));
t('a recorded decision keeps its stamp, whatever the request carries', (() => {
  const n = one([approved], [{ ...approved, evidenceDecidedBy: 'Forged', evidenceDecidedAt: '1999-01-01', notes: 'edited' }]);
  return n.evidenceDecidedBy === 'Dana' && n.evidenceDecidedAt === TODAY;
})());
t('a new decision is stamped by whoever records it', normalizeRmEvidenceRows([approved], [{ ...approved, evidenceStatus: RM_EVIDENCE_NOT_APPROVED }], 'Eve', '2026-12-01')[0].evidenceDecidedBy === 'Eve');
t('a request that NEWLY asserts approval against another disposition is a contradiction; a blank or matching disposition is not', rmEvidenceContradictions([row({})], [row({ approvedForUse: true, evidenceStatus: RM_EVIDENCE_UNDER_REVIEW })]).length === 1 && rmEvidenceContradictions([], [row({ approvedForUse: true, evidenceStatus: '' }), row({ approvedForUse: true, evidenceStatus: RM_EVIDENCE_APPROVED })]).length === 0);
t('...but moving an approved row to another disposition with the old flag still in the draft is the flag following, not a contradiction', rmEvidenceContradictions([row({ approvedForUse: true, evidenceStatus: RM_EVIDENCE_APPROVED })], [row({ approvedForUse: true, evidenceStatus: RM_EVIDENCE_UNDER_REVIEW })]).length === 0);

// --- a conditional acceptance carries what it needs ------------------------------------------------------
const action = (over: Partial<NextAction> = {}): NextAction => ({ id: 'NA-1', gateId: 'SG04', description: 'Obtain CoA', owner: 'Sam', dueDate: '2026-12-31', completionCriteria: 'CoA filed', escalationTrigger: 'A week late', status: 'Open', priority: 'Medium', ...over }) as NextAction;
const essentials = { inciName: 'Glycerin', sdsLink: 'https://x/sds', tdsLink: 'https://x/tds', regulatoryStatus: 'Complete' };
const conditional = (over: Record<string, unknown> = {}) =>
  row({ ...essentials, evidenceStatus: RM_EVIDENCE_CONDITIONAL, residualRisk: 'Low', residualRiskBound: 'First three lots only', linkedNextActionId: 'NA-1', conditionScope: 'Pilot batches', conditionExpiry: '2027-03-31', ...over });
t('a complete conditional acceptance has nothing missing', rmConditionalGaps(conditional(), [action()]).length === 0, JSON.stringify(rmConditionalGaps(conditional(), [action()])));
t('it needs a bounded non-critical residual risk: a Critical one is not accepted, and the bound must be written', rmConditionalGaps(conditional({ residualRisk: 'Critical' }), [action()]).length === 1 && rmConditionalGaps(conditional({ residualRiskBound: '' }), [action()]).length === 1);
t('it needs a linked action that exists, is not cancelled and is controlled', rmConditionalGaps(conditional({ linkedNextActionId: '' }), [action()]).length === 1 && rmConditionalGaps(conditional({ linkedNextActionId: 'NA-9' }), [action()]).length === 1 && rmConditionalGaps(conditional(), [action({ status: 'Cancelled' })]).length === 1 && rmConditionalGaps(conditional(), [action({ owner: '', escalationTrigger: '' })]).length === 2);
t('it needs its scope and its expiry', rmConditionalGaps(conditional({ conditionScope: '', conditionExpiry: '' }), [action()]).length === 2);
t('it cannot clear missing essential evidence: each of identity, safety, composition and regulatory status counts', ['inciName', 'sdsLink', 'tdsLink', 'regulatoryStatus'].every((k) => rmConditionalGaps(conditional({ [k]: '' }), [action()]).some((g) => /cannot stand in for missing essential evidence/.test(g))) && rmConditionalGaps(conditional({ regulatoryStatus: 'Not Started' }), [action()]).length === 1);
t('the essential evidence is the four, not the optional ones (micro, origin, CoA)', rmEssentialEvidenceGaps(row({ ...essentials })).length === 0 && rmEssentialEvidenceGaps(row({ inciName: '' })).length === 4);
t('only a conditional acceptance that is new or changed has to be complete when saved', newConditionalGaps([conditional()], [conditional()], []).length === 0 && newConditionalGaps([row({})], [conditional()], []).length === 1 && newConditionalGaps([conditional()], [conditional({ conditionScope: 'Wider' })], []).length === 1);

// --- what Gate 4 reads -----------------------------------------------------------------------------------
t('Incomplete and Under Review are not dispositioned; Approved, Not Approved and Not used are', !isRmDispositioned(row({})) && !isRmDispositioned(row({ evidenceStatus: RM_EVIDENCE_UNDER_REVIEW })) && isRmDispositioned(row({ evidenceStatus: RM_EVIDENCE_APPROVED })) && isRmDispositioned(row({ evidenceStatus: RM_EVIDENCE_NOT_APPROVED })) && isRmDispositioned(row({ evidenceStatus: RM_EVIDENCE_NOT_USED })));
t('a conditional acceptance counts only when complete', isRmDispositioned(conditional(), [action()]) && !isRmDispositioned(conditional({ conditionExpiry: '' }), [action()]));
t('an incomplete imported record is an unresolved row', unresolvedRmRows([row({}), row({ rmCode: 'RM-2', evidenceStatus: RM_EVIDENCE_APPROVED })]).length === 1);

const itemsOf = (kind: string): { gate: string; id: string; scope?: string }[] =>
  Object.entries(GATE_READINESS).flatMap(([gate, list]) => list.flatMap((i) => (i.check.kind === kind ? [{ gate, id: i.id, scope: (i.check as Extract<ReadinessCheck, { kind: 'rmEvidenceDispositioned' }>).scope }] : [])));
const p0: ProjectData = createEmptyProject({ id: 'RM-T', productCode: 'X', productSku: 'X', productGroup: 'X', projectLead: 'Lead', ownerDepartment: 'X', dateOpened: '2026-01-01', targetLaunchDate: '2027-01-01', markets: ['Vietnam'], reviewers: {} } as never);
const withRows = (rows: RegisterRow[], bom: string[] = []): ProjectData => ({ ...p0, bom: bom.map((rmCode) => ({ rmCode, inciName: rmCode, rawMaterial: rmCode, percent: 1 }) as never), nextActions: [action()], registers: { ...p0.registers, supplierRmEvidence: rows } });
const gate4 = itemsOf('rmEvidenceDispositioned').find((i) => i.gate === 'SG04');
// Gates 7, 10 and 11 read the same check narrowed to the materials in the formula, inside an allOf.
const formulaItem = { gate: 'SG07', id: 'sg07-rm-evidence-complete' };
const ok = (p: ProjectData, it: { gate: string; id: string } | undefined) => gateReadinessChecklist(p, it!.gate).find((x) => x.id === it!.id)?.satisfied;
t('Gate 4 is held by an incomplete record and by a record still under review', !!gate4 && ok(withRows([row({})]), gate4) === false && ok(withRows([row({ evidenceStatus: RM_EVIDENCE_UNDER_REVIEW })]), gate4) === false);
t('...and passes when every candidate has a conclusion (a refusal is one)', ok(withRows([row({ evidenceStatus: RM_EVIDENCE_APPROVED }), row({ rmCode: 'RM-2', evidenceStatus: RM_EVIDENCE_NOT_APPROVED })]), gate4) === true);
t('Not Approved stops being enough once the formula uses the material (Gates 7, 10, 11)', ok(withRows([row({ evidenceStatus: RM_EVIDENCE_NOT_APPROVED })], ['RM-1']), formulaItem) === false && ok(withRows([row({ evidenceStatus: RM_EVIDENCE_APPROVED })], ['RM-1']), formulaItem) === true);

if (bad > 0) {
  console.log(`\n${bad} FAILED`);
  process.exit(1);
}
console.log('\nAll raw material disposition cases passed');
