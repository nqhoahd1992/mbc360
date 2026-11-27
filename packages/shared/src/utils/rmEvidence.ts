// Rule D4 (SME Round 3) and Round 5 question 41, the parts that decide whether a gate may pass.
//
// D4 gives Gate 4 two ways through: a raw material is either "adequately reviewed" or "formally accepted through a controlled conditional decision".
// Implementing only the first would drop half the rule — the same mistake as recording "a Change Control record has been opened" while quietly
// ignoring "or should be opened" (see CLAUDE.md). So both routes are represented, and they differ in severity: a reviewed material lets the gate pass
// outright, a conditionally accepted one only under Proceed with Conditions.
//
// Round 5 question 41 (SME answer, 2026-11-05) settled how the state is held:
//   (a) "Store 'Incomplete - evidence review required' as an explicit default state and display it clearly in the row, readiness list, filters and
//       exports ... An incomplete imported record must block the relevant Gate 4 acceptance."
//   (b) "Keep a distinct evidence disposition because workflow Status and 'Approved for Use?' answer different questions. Use Incomplete - evidence
//       review required; Under Review; Approved for Use; Conditionally accepted - controlled action open; Not Approved; Considered - not used in this
//       formula. Derive the Approved for Use flag from an authorised decision; do not allow contradictory values. Conditional acceptance requires
//       qualified review, bounded non-critical residual risk, a linked action and scope/expiry. Missing essential safety/regulatory identity or
//       composition evidence cannot be cleared merely by selecting conditional acceptance."
//
// So the disposition (`evidenceStatus`) is the stored fact and the `approvedForUse` flag follows from it on every write; a row saved before this
// existed has a blank disposition and is read as its tick says. Our readings (`[ASSUMPTION: R6-Q48]`): the "authorised decision" is a decision recorded
// under the signed-in person's own name, written by the server with the date (who is authorised beyond that is asked); "bounded non-critical residual
// risk" is a residual risk graded Low, Medium or High (never Critical) with the bound written down; "essential evidence" is the INCI name (identity),
// the SDS link (safety), the TDS / specification link (composition) and a regulatory status that is not Not Started (regulatory) — the optional
// evidence columns (micro, origin, CoA) plainly do not apply to every material, so they are not part of it.
import type { NextAction, RegisterRow } from '../types';
import {
  RM_EVIDENCE_APPROVED,
  RM_EVIDENCE_CONDITIONAL,
  RM_EVIDENCE_INCOMPLETE,
  RM_EVIDENCE_NOT_APPROVED,
  RM_EVIDENCE_NOT_USED,
  RM_EVIDENCE_UNDER_REVIEW,
} from '../config/registers';
import { controlledActionGaps } from './controlledActions';

export const RM_EVIDENCE_REGISTER = 'supplierRmEvidence';

const text = (v: unknown): string => String(v ?? '').trim();
const status = (row: RegisterRow): string => text(row.evidenceStatus);

// The disposition the row stands at. A row saved before the disposition was stored has none: it reads as its Approved-for-use tick says.
export function rmDisposition(row: RegisterRow): string {
  const s = status(row);
  if (s !== '') return s;
  return row.approvedForUse === true ? RM_EVIDENCE_APPROVED : RM_EVIDENCE_INCOMPLETE;
}

// Reviewed and usable — D4's "adequately reviewed".
export function isRmApproved(row: RegisterRow): boolean {
  return rmDisposition(row) === RM_EVIDENCE_APPROVED;
}

// Screened, and deliberately not part of this formula. Not a D4 concept; see the note on RM_EVIDENCE_NOT_USED for why the rule is unsatisfiable without it.
export function isRmNotUsed(row: RegisterRow): boolean {
  return status(row) === RM_EVIDENCE_NOT_USED;
}

// Reviewed and refused. A conclusion, but one the formula cannot rest on.
export function isRmNotApproved(row: RegisterRow): boolean {
  return status(row) === RM_EVIDENCE_NOT_APPROVED;
}

// Someone has started on the review but not reached a conclusion.
export function isRmUnderReview(row: RegisterRow): boolean {
  return status(row) === RM_EVIDENCE_UNDER_REVIEW;
}

// D4's "formally accepted through a controlled conditional decision".
export function isRmConditionallyAccepted(row: RegisterRow): boolean {
  return status(row) === RM_EVIDENCE_CONDITIONAL;
}

// Essential safety / regulatory identity and composition evidence: the INCI name, the SDS, the TDS / specification and a regulatory status that has
// been given. A material missing any of these cannot be cleared by a conditional acceptance.
export function rmEssentialEvidenceGaps(row: RegisterRow): string[] {
  const gaps: string[] = [];
  if (text(row.inciName) === '') gaps.push('the INCI name (identity)');
  if (text(row.sdsLink) === '') gaps.push('the SDS (safety)');
  if (text(row.tdsLink) === '') gaps.push('the TDS / specification (composition)');
  if (text(row.regulatoryStatus) === '' || text(row.regulatoryStatus) === 'Not Started') gaps.push('a regulatory status');
  return gaps;
}

// The residual risks a conditional acceptance can carry: bounded and non-critical.
export const RM_RESIDUAL_RISK_OPTIONS = ['Low', 'Medium', 'High'] as const;

// What a conditional acceptance still needs, in the words a person can act on: qualified review (the decision is recorded under a name), a bounded
// non-critical residual risk, a linked controlled action, its scope and its expiry — and the essential evidence it cannot stand in for.
export function rmConditionalGaps(row: RegisterRow, nextActions: readonly NextAction[]): string[] {
  const gaps: string[] = [];
  gaps.push(...rmEssentialEvidenceGaps(row).map((g) => `${g} (a conditional acceptance cannot stand in for missing essential evidence)`));
  if (!(RM_RESIDUAL_RISK_OPTIONS as readonly string[]).includes(text(row.residualRisk))) gaps.push('a bounded, non-critical residual risk (Low, Medium or High)');
  if (text(row.residualRiskBound) === '') gaps.push('what bounds the residual risk');
  const linked = text(row.linkedNextActionId);
  const action = linked === '' ? undefined : nextActions.find((a) => a.id === linked);
  if (linked === '') gaps.push('a linked controlled Next Action');
  else if (!action) gaps.push('a linked Next Action that exists');
  else if (action.status === 'Cancelled') gaps.push('a linked Next Action that has not been cancelled');
  else gaps.push(...controlledActionGaps(action).map((g) => `the linked Next Action needs ${g}`));
  if (text(row.conditionScope) === '') gaps.push('the scope of the acceptance (the lots, uses or products it covers)');
  if (text(row.conditionExpiry) === '') gaps.push('when the acceptance expires');
  return gaps;
}

// Someone has reached a conclusion about this material, whichever it is — and a conditional one is complete. A row still at "Incomplete — evidence
// review required", Under Review, or with a conditional acceptance that lacks what it needs, has not been dispositioned: D4 calls exactly that an
// "unresolved identity-only stub".
export function isRmDispositioned(row: RegisterRow, nextActions: readonly NextAction[] = []): boolean {
  if (isRmConditionallyAccepted(row)) return rmConditionalGaps(row, nextActions).length === 0;
  return isRmApproved(row) || isRmNotUsed(row) || isRmNotApproved(row);
}

export function unresolvedRmRows(rows: RegisterRow[], nextActions: readonly NextAction[] = []): RegisterRow[] {
  return rows.filter((row) => !isRmDispositioned(row, nextActions));
}

// Round 4 question 31(f), 2026-08-29: at Gates 7, 10 and 11 "the hard block applies to materials ACTUALLY PRESENT in the current formula. Materials
// formally dispositioned as not used should not block those gates."
//
// The join is by `rmCode`, the same key the Raw Material Risk Overlay and the Formula BOM's own picker use. A BOM line with no rmCode therefore matches
// nothing — which is safe in the direction that matters: it can only make this set SMALLER, and the un-narrowed check at Gate 4 (`scope: 'all'`) has
// already had to pass on every candidate before the formula could be locked at Gate 5.
export function rmRowsInFormula(rows: RegisterRow[], bomRmCodes: string[]): RegisterRow[] {
  const codes = new Set(bomRmCodes.filter((c) => c !== ''));
  return rows.filter((row) => codes.has(rmCodeOf(row)));
}

export function rmRowsNotInFormula(rows: RegisterRow[], bomRmCodes: string[]): RegisterRow[] {
  const codes = new Set(bomRmCodes.filter((c) => c !== ''));
  return rows.filter((row) => !codes.has(rmCodeOf(row)));
}

export function conditionallyAcceptedRmRows(rows: RegisterRow[]): RegisterRow[] {
  return rows.filter(isRmConditionallyAccepted);
}

// At least one material the formula could actually be built from.
//
// Project owner spotted the hole this closes (2026-08-12): a register where EVERY row is "Considered — not used" satisfies both checks above — every
// row has a conclusion, and none is conditional — so Gate 4 would pass having screened everything and cleared nothing. Screening that concluded "nothing
// is usable" is not finished screening.
//
// "Usable" deliberately includes a conditional acceptance. The obvious form of the rule — at least one row Approved for use — would contradict D4, which
// allows a material through Gate 4 on the conditional route alone; a project whose materials are all conditionally accepted has zero approved rows and is
// nevertheless exactly what D4 describes.
//
// This is a cardinality rule, which is a thing this config normally avoids inventing — but `sg04-supplier` already requires at least one ROW at this
// gate, so the precedent for "Gate 4 needs some materials" is pre-existing; this only says they cannot all be rejected. CONFIRMED by Round 4 question
// 31(e), 2026-08-24: "Gate 4 must not Proceed where every candidate has been rejected; the project should Hold or Backtrack to ingredient sourcing. At
// least one suitable or conditionally suitable route must remain" — including the reading that a conditional acceptance counts as usable. Non-vacuous
// by construction: an empty register fails it, unlike the two `.every()` checks above.
export function hasUsableRmRow(rows: RegisterRow[]): boolean {
  return rows.some((row) => isRmApproved(row) || isRmConditionallyAccepted(row));
}

// Guard, not a readiness check: the Approved-for-use flag follows the disposition, so a request cannot NEWLY assert approval while its disposition says
// anything else. A row that was approved and whose disposition is moved away from Approved for Use still carries the old flag in the draft; that is the flag
// following, not a contradiction. Enforced in the UI (the flag is not editable) and in the API, because "the UI disables it" is not enforcement.
export function rmEvidenceContradictions(committed: RegisterRow[], rows: RegisterRow[]): RegisterRow[] {
  const byRm = new Map(committed.filter((r) => rmCodeOf(r) !== '').map((r) => [rmCodeOf(r), r]));
  return rows.filter((row, i) => {
    if (row.approvedForUse !== true || status(row) === '' || status(row) === RM_EVIDENCE_APPROVED) return false;
    const before = (rmCodeOf(row) !== '' ? byRm.get(rmCodeOf(row)) : undefined) ?? committed[i];
    return before?.approvedForUse !== true;
  });
}

// Every write brings the row to one shape: the flag follows the disposition (a legacy client that sends only the tick is read as its tick says), the
// decision is stamped with who recorded it and when whenever the disposition moves to a conclusion, and the stamp is cleared when it moves back to
// Incomplete or Under Review. `actor` and `today` are the server's.
const CONCLUSIONS = [RM_EVIDENCE_APPROVED, RM_EVIDENCE_CONDITIONAL, RM_EVIDENCE_NOT_APPROVED, RM_EVIDENCE_NOT_USED];
export function normalizeRmEvidenceRows(committed: RegisterRow[], incoming: RegisterRow[], actor: string, today: string): RegisterRow[] {
  const byRm = new Map(committed.filter((r) => rmCodeOf(r) !== '').map((r) => [rmCodeOf(r), r]));
  return incoming.map((row, i) => {
    const before = (rmCodeOf(row) !== '' ? byRm.get(rmCodeOf(row)) : undefined) ?? committed[i];
    const disposition = rmDisposition(row);
    const wasDisposition = before ? rmDisposition(before) : RM_EVIDENCE_INCOMPLETE;
    const next: RegisterRow = { ...row, evidenceStatus: disposition, approvedForUse: disposition === RM_EVIDENCE_APPROVED };
    if (!CONCLUSIONS.includes(disposition)) {
      next.evidenceDecidedBy = '';
      next.evidenceDecidedAt = '';
    } else if (disposition !== wasDisposition || text(before?.evidenceDecidedBy) === '') {
      next.evidenceDecidedBy = actor;
      next.evidenceDecidedAt = today;
    } else {
      // The stamp belongs to the server: whatever the request carried, the recorded decision stands.
      next.evidenceDecidedBy = text(before?.evidenceDecidedBy);
      next.evidenceDecidedAt = text(before?.evidenceDecidedAt);
    }
    return next;
  });
}

// The rows whose conditional acceptance is new or changed in this save and still lacks what it needs. An acceptance already on file that nobody touched is
// left alone here (the readiness check still reads it).
export function newConditionalGaps(committed: RegisterRow[], next: RegisterRow[], nextActions: readonly NextAction[]): string[] {
  const out: string[] = [];
  next.forEach((row, i) => {
    if (!isRmConditionallyAccepted(row)) return;
    const before = (rmCodeOf(row) !== '' ? committed.find((c) => rmCodeOf(c) === rmCodeOf(row)) : undefined) ?? committed[i];
    const unchanged = before && isRmConditionallyAccepted(before) && JSON.stringify(pickConditional(before)) === JSON.stringify(pickConditional(row));
    if (unchanged) return;
    const gaps = rmConditionalGaps(row, nextActions);
    if (gaps.length > 0) out.push(`${text(row.rmCode) || text(row.inciName) || `Row ${i + 1}`} needs ${gaps.join('; ')}`);
  });
  return out;
}

const pickConditional = (row: RegisterRow) => ({
  s: status(row),
  r: text(row.residualRisk),
  b: text(row.residualRiskBound),
  a: text(row.linkedNextActionId),
  c: text(row.conditionScope),
  e: text(row.conditionExpiry),
});

export function rmCodeOf(row: RegisterRow): string {
  return String(row.rmCode ?? '').trim();
}
