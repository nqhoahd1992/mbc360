// Round 5 question 36 (SME answer, 2026-11-05): working off the conditions a gate was approved with, and recording a problem found after it passed.
//
// What the answer says, and where each part lives:
//   - Verified completion of an accepted condition leaves the original signatures valid; the accepted action, owner, due date, priority and criteria stay in
//     the signed snapshot (`gateEvidenceSnapshot`, `openActions`), with the current execution status shown beside them, never inside them.
//   - A qualified owner reassignment with unchanged competence and scope is recorded without gate reapproval. A due-date extension, a cancellation, a
//     priority reduction or a scope / criteria change needs an authorised impact review; if it weakens the accepted risk control or a release prerequisite,
//     the affected decision is reopened. The review is a record of its own (`ConditionChange`), append-only, made through one act on the server.
//   - Overdue conditions are escalated; completing conditions never rewrites a conditional decision into an unconditional one.
//   - A new problem keeps the gate it was found at, what was found and the Change Control record, even when it is recorded while a later gate is open.
// Our readings of the parts the answer leaves open — who is "authorised", that the reviewer is not the action's owner, what "escalate" shows — are
// `[ASSUMPTION: R6-Q43]`, decided in this file and nowhere else.
import type { ConditionChange, NextAction, ProjectData } from '../types';
import { NEXT_ACTION_PRIORITIES, NEXT_ACTION_TERMINAL_STATUSES } from '../types';
import { GATES } from '../config/gates';

export const CONDITION_CHANGE_KINDS = [
  'Owner reassigned',
  'Due date extended',
  'Priority lowered',
  'Scope or criteria changed',
  'Cancelled',
] as const;
export type ConditionChangeKind = (typeof CONDITION_CHANGE_KINDS)[number];

export const CONDITION_OUTCOME_OK = 'No weakening of the accepted control';
export const CONDITION_OUTCOME_WEAKENS = 'Weakens the control or a release prerequisite';
export const CONDITION_OUTCOMES = [CONDITION_OUTCOME_OK, CONDITION_OUTCOME_WEAKENS] as const;

// The action fields a kind of change touches (the review record keeps their values before and after).
export const CONDITION_KIND_FIELDS: Record<ConditionChangeKind, (keyof NextAction)[]> = {
  'Owner reassigned': ['owner'],
  'Due date extended': ['dueDate'],
  'Priority lowered': ['priority'],
  'Scope or criteria changed': ['description', 'completionCriteria', 'escalationTrigger'],
  Cancelled: ['status', 'cancellationReason', 'cancellationImpact'],
};

const text = (value: unknown): string => String(value ?? '').trim();
const isTerminal = (status: string): boolean => (NEXT_ACTION_TERMINAL_STATUSES as readonly string[]).includes(status);
const rank = (priority: string): number => NEXT_ACTION_PRIORITIES.indexOf(priority as (typeof NEXT_ACTION_PRIORITIES)[number]);
const gateIndexOf = (gateId: string): number => GATES.findIndex((g) => g.id === gateId);

// An action still open on a gate that has passed is a CONDITION its Approved signature accepted.
export function isAcceptedCondition(action: Pick<NextAction, 'status'>, gatePassed: boolean): boolean {
  return gatePassed && !isTerminal(action.status);
}

// The values of a kind's fields, as the review keeps them.
export function conditionValues(kind: ConditionChangeKind, action: Partial<NextAction>): string {
  const out: Record<string, string> = {};
  for (const field of CONDITION_KIND_FIELDS[kind]) out[field] = text(action[field]);
  return JSON.stringify(out);
}

// Which kinds of change a proposed edit of an accepted condition amounts to. Moving a due date EARLIER, filling in a blank owner or due date, and
// the status moving through its workflow (anything but Cancelled) are progress, not changes to what was accepted.
export function conditionChangeKinds(committed: NextAction, proposed: NextAction): ConditionChangeKind[] {
  const kinds: ConditionChangeKind[] = [];
  if (text(committed.owner) !== '' && text(committed.owner) !== text(proposed.owner)) kinds.push('Owner reassigned');
  const before = text(committed.dueDate);
  const after = text(proposed.dueDate);
  if (before !== '' && before !== after && (after === '' || after > before)) kinds.push('Due date extended');
  if (rank(proposed.priority) < rank(committed.priority)) kinds.push('Priority lowered');
  if (
    text(committed.description) !== text(proposed.description) ||
    text(committed.completionCriteria) !== text(proposed.completionCriteria) ||
    text(committed.escalationTrigger) !== text(proposed.escalationTrigger)
  ) {
    kinds.push('Scope or criteria changed');
  }
  if (proposed.status === 'Cancelled' && committed.status !== 'Cancelled') kinds.push('Cancelled');
  return kinds;
}

export interface ConditionChangeInput {
  kind: string;
  outcome?: string;
  rationale?: string;
  impact?: string;
  competenceConfirmed?: boolean;
  patch: Partial<NextAction>;
}

// What is wrong with a proposed reviewed change, empty when it can be recorded. One function for the screen and the server.
export function conditionChangeProblems(action: NextAction, input: ConditionChangeInput): string[] {
  const problems: string[] = [];
  const kind = input.kind as ConditionChangeKind;
  if (!(CONDITION_CHANGE_KINDS as readonly string[]).includes(kind)) return [`"${input.kind}" is not a kind of change to a condition`];
  const next = { ...action, ...input.patch } as NextAction;
  const kinds = conditionChangeKinds(action, next);
  if (kind === 'Owner reassigned') {
    if (text(action.owner) === '') problems.push('the condition has no owner yet — just assign one');
    else if (text(input.patch.owner) === '' || text(input.patch.owner) === text(action.owner)) problems.push('the new owner');
    if (input.competenceConfirmed !== true) problems.push('the confirmation that the new owner is qualified for the same scope');
    if (text(input.rationale) === '') problems.push('the reason for the reassignment');
    return problems;
  }
  if (!(CONDITION_OUTCOMES as readonly string[]).includes(text(input.outcome))) problems.push('the outcome of the impact review');
  if (text(input.rationale) === '') problems.push('the rationale');
  if (kind === 'Cancelled' && text(input.impact) === '') problems.push('what cancelling leaves unaddressed');
  if (!kinds.includes(kind)) {
    problems.push(
      kind === 'Due date extended'
        ? 'a due date later than the current one (an earlier date needs no review)'
        : kind === 'Priority lowered'
          ? 'a lower priority than the current one'
          : kind === 'Scope or criteria changed'
            ? 'a change to the description, the completion criteria or the escalation trigger'
            : 'the Cancelled status',
    );
  }
  if (kind === 'Scope or criteria changed' && text(next.description) === '') problems.push('a description');
  // One reviewed act changes one kind of thing, so the record says exactly what was reviewed.
  const others = kinds.filter((k) => k !== kind);
  if (others.length > 0) problems.push(`only the ${kind.toLowerCase()} in this review (also changed: ${others.join(', ')})`);
  return problems;
}

// Who may record the review. Reassigning an owner is an edit of the record (its creator, the Lead or an administrator, as for any record edit); every other
// kind is an impact review, so it is made by someone who may decide the gate and is not the owner of the very action being relaxed.
export function conditionReviewRefusal(
  action: NextAction,
  kind: ConditionChangeKind,
  actor: { me: string; mayEditRecord: boolean; mayDecideGate: boolean },
): string | undefined {
  if (kind === 'Owner reassigned') {
    return actor.mayEditRecord ? undefined : 'only the person who raised this action, the project Lead or an administrator can reassign its owner';
  }
  if (!actor.mayDecideGate) {
    return `${kind.toLowerCase()} needs an authorised impact review — made by whoever may decide ${action.gateId}: its nominated Approved-by signer, the project Lead or an administrator`;
  }
  if (text(action.owner) !== '' && text(action.owner) === text(actor.me)) {
    return 'the owner of a condition cannot review a change that relaxes it — ask the Lead or the gate\'s approver';
  }
  return undefined;
}

// The gate-level consequence of the review: a change that weakens the control or a release prerequisite reopens the decision it was accepted under.
export function conditionChangeReopens(outcome: string | undefined): boolean {
  return text(outcome) === CONDITION_OUTCOME_WEAKENS;
}

// What the signature saw, for one action: the accepted record from the approver's snapshot, shown beside the current values.
export interface AcceptedRecord {
  owner?: string;
  dueDate?: string;
  priority: string;
  completionCriteria?: string;
}

export function acceptedRecordOf(project: ProjectData, action: Pick<NextAction, 'id' | 'gateId' | 'market'>): AcceptedRecord | undefined {
  const sign = project.gateSignOffs.find(
    (s) => s.gateId === action.gateId && s.role === 'Approved by' && !!s.signedAt && (!s.market || !action.market || s.market === action.market),
  );
  const seen = sign?.snapshot?.openActions.find((a) => a.id === action.id);
  if (!seen) return undefined;
  return { owner: seen.owner, dueDate: seen.dueDate, priority: seen.priority, completionCriteria: seen.completionCriteria };
}

// Reviews of one action, oldest first.
export function conditionChangesOf(project: Pick<ProjectData, 'conditionChanges'>, actionId: string): ConditionChange[] {
  return (project.conditionChanges ?? []).filter((c) => c.actionId === actionId);
}

// The latest value a non-weakening review moved a kind of field to, so the signature does not read it as an unreviewed rewrite.
export function reviewedValue(
  changes: readonly ConditionChange[],
  actionId: string,
  kind: ConditionChangeKind,
  field: 'priority' | 'description',
): string | undefined {
  const last = [...changes].reverse().find((c) => c.actionId === actionId && c.kind === kind && c.outcome === CONDITION_OUTCOME_OK);
  if (!last) return undefined;
  try {
    const parsed = JSON.parse(last.after) as Record<string, string>;
    return parsed[field];
  } catch {
    return undefined;
  }
}

// Overdue: still open past its due date. A condition is escalated by what its own escalation trigger says; the screen shows who owns it and that trigger.
export function isOverdue(action: Pick<NextAction, 'status' | 'dueDate'>, today: string): boolean {
  return !isTerminal(action.status) && text(action.dueDate) !== '' && text(action.dueDate) < today;
}

export function overdueActions(project: Pick<ProjectData, 'nextActions'>, today: string): NextAction[] {
  return project.nextActions.filter((a) => isOverdue(a, today));
}

// Where a problem found later came from. The origin gate must be an EARLIER gate than the one the action is raised on; a change record must be one the
// project has and can still be assessed against (`changeProblem` is `changeLinkProblem(resolveChangeRef(...), 'assessment')`, passed in so this file stays a leaf
// that the gate snapshot can import).
export function originProblems(
  action: Pick<NextAction, 'gateId' | 'originGateId' | 'originReference' | 'linkedChangeId'>,
  changeProblem: (ref: string) => string | undefined,
): string[] {
  const problems: string[] = [];
  const origin = text(action.originGateId);
  if (origin !== '') {
    if (gateIndexOf(origin) < 0) problems.push(`"${origin}" is not a gate`);
    else if (gateIndexOf(origin) >= gateIndexOf(action.gateId)) problems.push('the gate it was found at must be an earlier gate than the one the action is on');
  } else if (text(action.originReference) !== '') {
    problems.push('the gate it was found at (a finding or check reference needs the gate it belongs to)');
  }
  const ref = text(action.linkedChangeId);
  if (ref !== '') {
    const why = changeProblem(ref);
    if (why) problems.push(`the change ${ref}: ${why}`);
  }
  return problems;
}

export const CONDITION_FROZEN_HINT = 'To change it, use "Review a change" — an authorised impact review that is kept on the record.';
