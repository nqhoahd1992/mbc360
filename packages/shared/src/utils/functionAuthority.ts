// Round 5 question 37(b) (SME answer, 2026-11-05): "Record the authorised role matrix and named assignments." The named assignments are the people
// each project holds in ProjectIdentity.reviewers (and the history of who held a function, read from the audit trail); this file is the other half —
// WHAT each function is authorised to decide, as the rules read it today, so a person assigned to a function (and the Lead assigning them) can see what
// that authority is used for.
//
// It is DERIVED from the tables the rules themselves read (ACKNOWLEDGEMENT_FUNCTIONS, SUPERSESSION_FACTS, CHANGE_AREA_FUNCTIONS, IMPACT_FUNCTIONS, ...),
// never retyped, so it cannot say something the rules do not. It lists the decisions that NAME a function; a function the rules do not name yet simply
// has no line (the card says so), which is itself the honest answer. Review-role keys are those of config/reviewers.ts. [ASSUMPTION: R6-Q44]
import { GATE_READINESS } from '../config/gateReadiness';
import { REVIEW_ROLES } from '../config/reviewers';
import { ACKNOWLEDGEMENT_FUNCTIONS } from './readinessAck';
import { SUPERSESSION_COORDINATOR, SUPERSESSION_FACTS } from './formulaLifecycle';
import { CHANGE_AREA_FUNCTIONS } from './changeAreaAssessments';
import { CHANGE_TRIAGE_FUNCTION_KEYS } from './changeTriage';
import { IMPACT_DATASET_LABELS, IMPACT_FUNCTIONS } from './impactAssessments';
import { MARKET_ADDITION_FUNCTION_KEYS } from './marketAdditions';
import { SCALE_UP_WAIVER_ROLES } from './scaleUpAssessments';
import { REVISION_APPROVAL_FUNCTIONS } from './claimEvidence';
import { TRANSFER_REVIEW_FUNCTION_KEYS } from './evidenceStandard';

const GATE_OF_ITEM = /^sg(\d{2})-/;

// Every decision that names this function, one short sentence each.
export function functionAuthority(roleKey: string): string[] {
  const lines: string[] = [];

  const acknowledged = Object.entries(ACKNOWLEDGEMENT_FUNCTIONS)
    .filter(([, slots]) => slots.some((slot) => slot.includes(roleKey)))
    .map(([item]) => item);
  // One line per item, naming it, so the person sees WHICH "not applicable" they are answerable for, not just how many.
  for (const itemId of acknowledged) {
    const gate = GATE_OF_ITEM.exec(itemId)?.[1];
    const label = Object.values(GATE_READINESS).flat().find((i) => i.id === itemId)?.label ?? itemId;
    lines.push(`Acknowledges the generated "not applicable" of "${label}"${gate ? ` (Gate ${Number(gate)})` : ''}`);
  }

  const facts = SUPERSESSION_FACTS.filter((f) => f.functions.includes(roleKey));
  if (facts.length > 0) lines.push(`Confirms ${facts.length} fact${facts.length === 1 ? '' : 's'} when a formula version is superseded in a market (${facts.map((f) => f.label.toLowerCase()).join('; ')})`);
  if (roleKey === SUPERSESSION_COORDINATOR) lines.push('Coordinates the supersession of a formula version in each market');

  const areas = Object.entries(CHANGE_AREA_FUNCTIONS).filter(([, keys]) => keys.includes(roleKey)).map(([area]) => area);
  if (areas.length > 0) lines.push(`Assesses a change's impact on ${areas.join(', ')}`);
  if ((CHANGE_TRIAGE_FUNCTION_KEYS as readonly string[]).includes(roleKey)) lines.push('Records the impact triage of a change, and reopens the gates it affects');

  const datasets = Object.entries(IMPACT_FUNCTIONS).filter(([, keys]) => keys.includes(roleKey)).map(([dataset]) => IMPACT_DATASET_LABELS[dataset as keyof typeof IMPACT_DATASET_LABELS]);
  if (datasets.length > 0) lines.push(`Assesses what a change to ${datasets.join(', ')} means for the projects that rely on it`);

  if ((MARKET_ADDITION_FUNCTION_KEYS as readonly string[]).includes(roleKey)) lines.push('Records the Regulatory impact assessment of a market added after Gate 1');
  if (SCALE_UP_WAIVER_ROLES.some((r) => r.functionKey === roleKey)) lines.push('Confirms the waiver of a separate scale-up pilot on a new formula');
  const approvals = Object.values(REVISION_APPROVAL_FUNCTIONS).filter((a) => a.functionKey === roleKey);
  if (approvals.length > 0) lines.push(`Approves a claim revision (${approvals.map((a) => a.label).join(', ')})`);
  if ((TRANSFER_REVIEW_FUNCTION_KEYS as readonly string[]).includes(roleKey)) lines.push('Confirms the transferability of the evidence behind a claim');
  if (roleKey === 'commercial-approver') lines.push('Accepts a costing result or authorises a revision on a commercially dependent project (Gate 5)');
  return lines;
}

// Review-role keys that appear in a decision above but are not review roles at all — a typo would silently give a decision to nobody.
export function unknownFunctionKeys(): string[] {
  const known = new Set(REVIEW_ROLES.map((r) => r.key));
  const used = new Set<string>();
  for (const slots of Object.values(ACKNOWLEDGEMENT_FUNCTIONS)) for (const slot of slots) for (const k of slot) used.add(k);
  for (const f of SUPERSESSION_FACTS) for (const k of f.functions) used.add(k);
  used.add(SUPERSESSION_COORDINATOR);
  for (const keys of Object.values(CHANGE_AREA_FUNCTIONS)) for (const k of keys) used.add(k);
  for (const k of CHANGE_TRIAGE_FUNCTION_KEYS) used.add(k);
  for (const keys of Object.values(IMPACT_FUNCTIONS)) for (const k of keys) used.add(k);
  for (const k of MARKET_ADDITION_FUNCTION_KEYS) used.add(k);
  for (const r of SCALE_UP_WAIVER_ROLES) used.add(r.functionKey);
  for (const a of Object.values(REVISION_APPROVAL_FUNCTIONS)) used.add(a.functionKey);
  for (const k of TRANSFER_REVIEW_FUNCTION_KEYS) used.add(k);
  return [...used].filter((k) => !known.has(k));
}
