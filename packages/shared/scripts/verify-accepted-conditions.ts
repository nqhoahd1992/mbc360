// Verifies Round 5 question 36: working off the conditions a gate was approved with, and recording a problem found after it passed
// (utils/acceptedConditions.ts, gateSnapshot.ts, nextActionAccess.ts). Run: npm run verify:accepted-conditions
import { GATE_READINESS } from '../src/config/gateReadiness';
import { createEmptyProject } from '../../../apps/web/src/store/factory';
import { gateSignOffStaleChanges, isGatePassed } from '../src/utils/gateProgress';
import { closureKey, registerClosureRoles, requiredRegisterClosures } from '../src/utils/registerClosures';
import { REGISTER_CONFIGS } from '../src/config/registers';
import { gateEvidenceSnapshot } from '../src/utils/gateSnapshot';
import { nextActionFreezeViolation } from '../src/utils/nextActionAccess';
import {
  CONDITION_OUTCOME_OK,
  CONDITION_OUTCOME_WEAKENS,
  acceptedRecordOf,
  conditionChangeKinds,
  conditionChangeProblems,
  conditionReviewRefusal,
  isOverdue,
  originProblems,
} from '../src/utils/acceptedConditions';
import type { ConditionChange, NextAction, ProjectData } from '../src/types';

let bad = 0;
const t = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `   ${detail}`}`);
  if (!ok) bad++;
};

for (const g of ['SG01', 'SG02', 'SG03']) GATE_READINESS[g] = GATE_READINESS[g].filter((r) => r.check.kind === 'gateSignedOff');
const base = createEmptyProject({ id: 'T', productCode: 'T', projectLead: 'x', markets: [], reviewers: {} } as never);
for (const g of ['SG01', 'SG02', 'SG03']) {
  const record = base.gates.find((x) => x.gateId === g)!;
  record.status = 'Complete';
  record.decision = 'Proceed with Conditions';
}
const signed = { signedByUserId: 'u', signedAt: '2026-01-01T00:00:00Z' };
for (const g of ['SG01', 'SG02', 'SG03']) {
  for (const { registerKey } of requiredRegisterClosures(g)) {
    const config = REGISTER_CONFIGS.find((c) => c.key === registerKey)!;
    base.registerClosures[closureKey(registerKey, g)] = { signOffs: registerClosureRoles(config).map((role) => ({ role, ...signed })) } as never;
  }
}
const act = (id: string, status: string, priority: string, extra: Partial<NextAction> = {}): NextAction =>
  ({ id, gateId: 'SG03', description: `action ${id}`, owner: 'Bob', dueDate: '2026-06-01', completionCriteria: 'report filed', status, priority, ...extra }) as NextAction;
base.nextActions = [act('c1', 'Open', 'High'), act('c2', 'Open', 'Medium')];
for (const g of ['SG01', 'SG02', 'SG03']) {
  const snapshot = gateEvidenceSnapshot(base, g);
  for (const role of ['Prepared by', 'Reviewed by', 'Approved by'] as const) {
    base.gateSignOffs.push({ gateId: g, role, ...signed, name: 'n', decision: 'Proceed with Conditions', snapshot } as never);
  }
}
t('baseline: SG03 passed with two accepted conditions', isGatePassed(base, 'SG03'));

// --- the signed record keeps the accepted condition ----------------------------------------------
const record = acceptedRecordOf(base, base.nextActions[0]);
t('the snapshot keeps the accepted owner, due date, priority and criteria', record?.owner === 'Bob' && record?.dueDate === '2026-06-01' && record?.priority === 'High' && record?.completionCriteria === 'report filed', JSON.stringify(record));
const at = (patch: Partial<NextAction>) => ({ ...base.nextActions[0], ...patch });
const stateOf = (actions: NextAction[], changes: ConditionChange[] = []): ProjectData => ({ ...base, nextActions: actions, conditionChanges: changes });
const stale = (p: ProjectData) => gateSignOffStaleChanges(p, 'SG03', undefined, 'Approved by');

// --- carrying out a condition leaves the signatures valid and the decision where it was -----------
const closedAll = stateOf(base.nextActions.map((a) => ({ ...a, status: 'Closed', dateCompleted: '2026-07-01', verifiedBy: 'V' }) as NextAction));
t('completing every condition keeps the signatures valid', stale(closedAll).length === 0, JSON.stringify(stale(closedAll)));
t('...and keeps the gate passed', isGatePassed(closedAll, 'SG03'));
t('...and does not turn the conditional decision into an unconditional one', closedAll.gates.find((g) => g.gateId === 'SG03')?.decision === 'Proceed with Conditions');
t('a change of the status alone is not a change of what was accepted', conditionChangeKinds(base.nextActions[0], at({ status: 'In Progress' })).length === 0);

// --- what needs a review ---------------------------------------------------------------------------
t('a different owner is a reassignment', conditionChangeKinds(base.nextActions[0], at({ owner: 'Alice' })).join() === 'Owner reassigned');
t('a later due date is an extension, an earlier one is not', conditionChangeKinds(base.nextActions[0], at({ dueDate: '2026-09-01' })).join() === 'Due date extended' && conditionChangeKinds(base.nextActions[0], at({ dueDate: '2026-05-01' })).length === 0);
t('clearing the due date is an extension', conditionChangeKinds(base.nextActions[0], at({ dueDate: undefined })).join() === 'Due date extended');
t('a lower priority is a reduction, a higher one is not a reviewed kind', conditionChangeKinds(base.nextActions[0], at({ priority: 'Low' })).join() === 'Priority lowered' && conditionChangeKinds(base.nextActions[0], at({ priority: 'Critical' })).length === 0);
t('a new wording or criterion is a scope change', conditionChangeKinds(base.nextActions[0], at({ description: 'x' })).join() === 'Scope or criteria changed' && conditionChangeKinds(base.nextActions[0], at({ completionCriteria: 'other' })).join() === 'Scope or criteria changed');
t('cancelling is a kind of its own', conditionChangeKinds(base.nextActions[0], at({ status: 'Cancelled' })).join() === 'Cancelled');
t('the direct save refuses each of them and points at the review', ['owner', 'dueDate', 'priority', 'description', 'status'].every((f) => {
  const patch = { owner: { owner: 'Alice' }, dueDate: { dueDate: '2026-09-01' }, priority: { priority: 'Low' }, description: { description: 'x' }, status: { status: 'Cancelled' } }[f] as Partial<NextAction>;
  return (nextActionFreezeViolation(base.nextActions[0], at(patch)) ?? '').includes('review');
}));
t('...but raising a priority is refused outright (it would contradict the rule that let the gate pass)', (nextActionFreezeViolation(base.nextActions[0], at({ priority: 'Critical' })) ?? '').includes('cannot be raised'));

// --- what a review must carry ----------------------------------------------------------------------
const review = (kind: string, patch: Partial<NextAction>, extra: Record<string, unknown> = {}) => conditionChangeProblems(base.nextActions[0], { kind, patch, ...extra } as never);
t('an owner reassignment needs the new owner, the confirmation of competence and a reason', review('Owner reassigned', {}).length === 3 && review('Owner reassigned', { owner: 'Alice' }, { competenceConfirmed: true, rationale: 'covering leave' }).length === 0);
t('an extension needs a later date, an outcome and a rationale', review('Due date extended', { dueDate: '2026-05-01' }).length === 3 && review('Due date extended', { dueDate: '2026-09-01' }, { outcome: CONDITION_OUTCOME_OK, rationale: 'supplier slipped' }).length === 0);
t('a cancellation also says what it leaves unaddressed', review('Cancelled', { status: 'Cancelled' }, { outcome: CONDITION_OUTCOME_OK, rationale: 'x' }).some((p) => /unaddressed/.test(p)));
t('one review changes one kind of thing', review('Due date extended', { dueDate: '2026-09-01', owner: 'Alice' }, { outcome: CONDITION_OUTCOME_OK, rationale: 'x' }).some((p) => /also changed/.test(p)));
t('an unknown outcome or kind is refused', review('Due date extended', { dueDate: '2026-09-01' }, { outcome: 'Probably fine', rationale: 'x' }).length > 0 && review('Nonsense', {}).length > 0);

const gateApprover = { me: 'Carol', mayEditRecord: false, mayDecideGate: true };
t('an owner reassignment is for whoever may edit the record', conditionReviewRefusal(base.nextActions[0], 'Owner reassigned', { me: 'Carol', mayEditRecord: true, mayDecideGate: false }) === undefined && !!conditionReviewRefusal(base.nextActions[0], 'Owner reassigned', gateApprover));
t('an impact review is for whoever may decide the gate', conditionReviewRefusal(base.nextActions[0], 'Due date extended', gateApprover) === undefined && !!conditionReviewRefusal(base.nextActions[0], 'Due date extended', { me: 'Carol', mayEditRecord: true, mayDecideGate: false }));
t('...and never the owner of the condition being relaxed', !!conditionReviewRefusal(base.nextActions[0], 'Due date extended', { me: 'Bob', mayEditRecord: true, mayDecideGate: true }));

// --- a reviewed change does not stale the signatures; an unreviewed one does ---------------------
const lowered = stateOf([at({ priority: 'Low' }), base.nextActions[1]]);
t('lowering a priority with no review still makes the signature stale', stale(lowered).some((c) => c.startsWith('Condition priority lowered')));
const loweredReviewed = stateOf([at({ priority: 'Low' }), base.nextActions[1]], [
  { id: 'r1', actionId: 'c1', gateId: 'SG03', kind: 'Priority lowered', before: '{"priority":"High"}', after: '{"priority":"Low"}', outcome: CONDITION_OUTCOME_OK, rationale: 'x', reviewer: 'Carol', reviewedAt: '2026-08-01T00:00:00Z', reopenedGateIds: [] },
]);
t('...but the same lowering with a non-weakening review does not', stale(loweredReviewed).length === 0, JSON.stringify(stale(loweredReviewed)));
const loweredWeakens = stateOf([at({ priority: 'Low' }), base.nextActions[1]], [
  { id: 'r2', actionId: 'c1', gateId: 'SG03', kind: 'Priority lowered', before: '{"priority":"High"}', after: '{"priority":"Low"}', outcome: CONDITION_OUTCOME_WEAKENS, rationale: 'x', reviewer: 'Carol', reviewedAt: '2026-08-01T00:00:00Z', reopenedGateIds: ['SG03'] },
]);
t('...and a review that found it weakening the control does not excuse it', stale(loweredWeakens).some((c) => c.startsWith('Condition priority lowered')));
const reworded = stateOf([at({ description: 'new scope' }), base.nextActions[1]], [
  { id: 'r3', actionId: 'c1', gateId: 'SG03', kind: 'Scope or criteria changed', before: '{}', after: '{"description":"new scope"}', outcome: CONDITION_OUTCOME_OK, rationale: 'x', reviewer: 'Carol', reviewedAt: '2026-08-01T00:00:00Z', reopenedGateIds: [] },
]);
t('a reviewed new scope does not stale the signature', stale(reworded).length === 0, JSON.stringify(stale(reworded)));
t('a new scope with no review does', stale(stateOf([at({ description: 'new scope' }), base.nextActions[1]])).some((c) => c.startsWith('Condition reworded')));
t('a weakening outcome is the one that reopens the decision', CONDITION_OUTCOME_WEAKENS !== CONDITION_OUTCOME_OK);

// --- overdue ---------------------------------------------------------------------------------------
t('an open action past its due date is overdue; a closed one or one with no date is not', isOverdue(base.nextActions[0], '2026-07-01') && !isOverdue(base.nextActions[0], '2026-05-01') && !isOverdue(at({ status: 'Closed' }), '2026-07-01') && !isOverdue(at({ dueDate: undefined }), '2026-07-01'));

// --- a problem found later keeps where it came from -------------------------------------------------
const noChange = () => undefined;
const found = (extra: Partial<NextAction>) => originProblems({ gateId: 'SG06', ...extra }, noChange);
t('an action with no origin has no origin problems', found({}).length === 0);
t('the gate it was found at must be an earlier gate', found({ originGateId: 'SG05' }).length === 0 && found({ originGateId: 'SG06' }).length > 0 && found({ originGateId: 'SG09' }).length > 0 && found({ originGateId: 'SG99' }).length > 0);
t('a finding reference needs the gate it belongs to', found({ originReference: 'KGC-4' }).some((p) => /gate it was found at/.test(p)));
t('a change that cannot be assessed against is refused', originProblems({ gateId: 'SG06', originGateId: 'SG05', linkedChangeId: 'CHG-9' }, () => 'it is not a Change Control record on this project').length === 1 && originProblems({ gateId: 'SG06', originGateId: 'SG05', linkedChangeId: 'CHG-1' }, noChange).length === 0);

if (bad > 0) {
  console.log(`\n${bad} FAILED`);
  process.exit(1);
}
console.log('\nAll accepted condition cases passed');
