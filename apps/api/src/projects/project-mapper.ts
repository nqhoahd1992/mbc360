// Prisma rows -> the frontend's `ProjectData` shape (M3 Phase 1, 2026-07-26).
//
// Two consumers, one mapper on purpose:
//   1. GET /api/projects/:id returns this object, so the frontend keeps its
//      existing types and components unchanged (BACKEND_PLAN §1: "giữ nguyên
//      chữ ký các store action... để UI gần như không đổi").
//   2. The server-side guards call the SAME rule engine the browser does
//      (gateProgress.ts's gateBlockers / hardGateBlockers / isGateUnlocked),
//      which are pure functions over `ProjectData`. Rebuilding that object here
//      is what lets the API enforce B1/F9/F1/C7 without re-implementing a line
//      of rule logic (BACKEND_PLAN §3 principle 1, "never fork a copy").
//
// Every field is read, not just the ones Phase 1 can WRITE: the rule engine
// needs checklists/gateChecks/registers/bom/nextActions to evaluate readiness,
// and a response missing them would make pages for later phases render empty.
import { MARKET_CHECKLIST_SECTION, marketChecklistFor } from '@mbc360/shared/utils/marketChecklist';
import { GATES } from '@mbc360/shared/config/gates';
import { EVIDENCE_AREAS } from '@mbc360/shared/config/evidence';
import {
  NP_APPROVAL_APPROVED,
  NP_APPROVAL_PENDING,
  REGISTER_CONFIGS,
  signatureColumns,
  signatureFieldKeys,
} from '@mbc360/shared/config/registers';
import { registerContentHashOf, registerContentStillStands, registerRowContentHashOf } from './content-hash';
import { closureKey } from '@mbc360/shared/utils/registerClosures';
import { deriveRegisterRows } from '@mbc360/shared/utils/registerDerived';
import { marketRegulatorySummary } from '@mbc360/shared/utils/marketDossier';
import { FORMULATION_CHANGE_VIEW, applyChangeView } from '@mbc360/shared/utils/changeViews';
import { derivedVersionState } from '@mbc360/shared/utils/formulaLifecycle';
import { SAFETY_MATRIX_KEY, refreshStoredSafetyMatrix } from '@mbc360/shared/utils/safetyMatrixSync';
import { REVIEW_ROLE_KEYS } from '@mbc360/shared/config/reviewers';
import { sameReference } from '@mbc360/shared/utils/referenceSnapshot';
import type {
  GateHoldEntry,
  BacktrackEvent,
  BomLine,
  ChecklistItem,
  EvidenceItem,
  GateChangeLogEntry,
  GateSignOffEvent,
  PhaseSignOffEvent,
  FormulaVersionRecord,
  GateEvidenceSnapshot,
  GateSignOff,
  GateCheck,
  GateRecord,
  ProjectData,
  ProjectReferenceData,
  ImpactAssessmentRecord,
  RegisterClosureSignOff,
  RegisterClosureState,
  RegisterRow,
  NaAcknowledgement,
  RequirementItem,
  SignOff,
  ReadinessAckEvent,
  FunctionAssignmentEvent,
  SupersessionDecision,
  ProjectStopGround,
  FeedbackReassignment,
} from '@mbc360/shared/types';
import type { Prisma } from '../generated/prisma/client';

// Everything GET /projects/:id and the guards need, in one query.
export const PROJECT_INCLUDE = {
  markets: { orderBy: { market: 'asc' } },
  reviewers: true,
  archivedBy: { select: { displayName: true } },
  stoppedBy: { select: { displayName: true } },
  gates: true,
  checklistItems: { orderBy: [{ sectionKey: 'asc' }, { itemOrder: 'asc' }] },
  requirementItems: { orderBy: [{ sectionKey: 'asc' }, { itemOrder: 'asc' }] },
  gateChecks: { orderBy: { id: 'asc' } },
  phaseClosures: {
    include: {
      // `assignedTo` is included for its displayName only — the authoritative
      // check is on the id (see signSignOff).
      signOffs: { include: { assignedTo: { select: { displayName: true } } } },
      angles: true,
      keyLinks: true,
    },
    orderBy: { phase: 'asc' },
  },
  nextActions: { orderBy: { createdAt: 'asc' } },
  backtrackEvents: { orderBy: { occurredAt: 'asc' } },
  marketTracks: { orderBy: { market: 'asc' } },
  studyApprovals: true,
  packagingBom: { orderBy: { line: 'asc' } },
  costing: true,
  postLaunchReviews: { orderBy: [{ market: 'asc' }, { dueDate: 'asc' }] },
  supersessionDecisions: { orderBy: [{ version: 'asc' }, { market: 'asc' }] },
  readinessAcknowledgements: { orderBy: [{ acknowledgedAt: 'asc' }, { id: 'asc' }] },
  // Only the active snapshots: the superseded ones are history, kept in the table and not read by the rules.
  referenceSnapshots: { where: { supersededAt: null } },
  impactAssessments: { include: { signal: { include: { raisedBy: { select: { displayName: true } } } } }, orderBy: { createdAt: 'asc' } },
  changeControlAssessments: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
  scaleUpAssessments: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
  marketAdditionAssessments: { orderBy: { addedAt: 'asc' } },
  formulaVersionProposal: true,
  pifRevisions: { orderBy: { openedAt: 'asc' } },
  preWorkEntries: { orderBy: [{ phase: 'asc' }, { enteredAt: 'asc' }] },
  conditionChanges: { orderBy: { reviewedAt: 'asc' } },
  gateSignOffs: {
    orderBy: [{ gateId: 'asc' }, { market: 'asc' }, { role: 'asc' }],
    include: { assignedTo: { select: { displayName: true } } },
  },
  evidenceItems: { orderBy: { id: 'asc' } },
  registerRows: { orderBy: [{ registerKey: 'asc' }, { rowOrder: 'asc' }] },
  registerClosures: { include: { signOffs: { include: { assignedTo: { select: { displayName: true } } } } }, orderBy: { registerKey: 'asc' } },
  formulaVersions: { include: { bomLines: { orderBy: { line: 'asc' } } }, orderBy: { createdAt: 'asc' } },
  capaRecords: { orderBy: { id: 'asc' } },
  changeRecords: { orderBy: { createdAt: 'asc' } },
  feedbackEntries: { orderBy: { id: 'asc' } },
  feedbackSamples: { orderBy: { sampleOrder: 'asc' } },
} satisfies Prisma.ProjectInclude;

export type ProjectWithAll = Prisma.ProjectGetPayload<{ include: typeof PROJECT_INCLUDE }>;

function toImpactAssessment(a: ProjectWithAll['impactAssessments'][number]): ImpactAssessmentRecord {
  return {
    id: a.id,
    dataset: a.signal.dataset as ImpactAssessmentRecord['dataset'],
    subject: a.signal.subject,
    summary: a.signal.summary,
    critical: a.signal.critical,
    criticality: (a.signal.criticality ?? (a.signal.critical ? 'Critical' : 'Medium')) as ImpactAssessmentRecord['criticality'],
    ...(a.signal.urgent ? { urgent: true } : {}),
    ...(a.signal.safetyIssue ? { safetyIssue: true } : {}),
    ...(a.criticalConfirmed ? { criticalConfirmed: a.criticalConfirmed as unknown as ImpactAssessmentRecord['criticalConfirmed'] } : {}),
    ...(a.signal.reason ? { reason: a.signal.reason } : {}),
    dueDate: a.signal.dueDate,
    raisedBy: a.signal.raisedBy?.displayName ?? '',
    ...(a.signal.raisedById ? { raisedById: a.signal.raisedById } : {}),
    raisedAt: a.signal.raisedAt.toISOString(),
    functionKeys: a.functionKeys,
    markets: a.markets,
    conclusions: (Array.isArray(a.conclusions) ? a.conclusions : []) as unknown as ImpactAssessmentRecord['conclusions'],
    ...(a.concludedAt ? { concludedAt: a.concludedAt.toISOString() } : {}),
  };
}

// Prisma returns `null` for an unset column; the frontend types use optional
// (`?`) properties, and the difference is visible in JSON (`"owner": null` vs
// absent). Normalising to undefined keeps the API response byte-identical in
// shape to what the store used to hold locally.
// Position of an evidence area in the workbook's Product Evidence Summary; an area it does not list goes last.
function evidenceAreaOrder(area: string): number {
  const i = EVIDENCE_AREAS.findIndex((a) => a.area === area);
  return i === -1 ? Number.MAX_SAFE_INTEGER : i;
}

function opt(value: string | null): string | undefined {
  return value ?? undefined;
}

// Date columns are `@db.Date`; the frontend stores plain 'YYYY-MM-DD' strings.
function dateOnly(value: Date | null): string | undefined {
  return value ? value.toISOString().slice(0, 10) : undefined;
}

function dateTime(value: Date): string {
  // Same 'YYYY-MM-DD HH:mm' shape the store used for change-log entries.
  return value.toISOString().slice(0, 16).replace('T', ' ');
}

// One place turns a stored supersession decision into the shared shape (Round 4
// question 2). `ProjectsService.setSupersessionDecision` re-derives the version's
// state from the same rows and needs the identical conversion — it used to repeat
// this inline behind an `as` cast, which is how `confirmedAt` came to be compared
// as a `Date` against a `string` field and why the cast was needed at all.
export function toSupersessionDecision(
  d: ProjectWithAll['supersessionDecisions'][number],
): SupersessionDecision {
  return {
    id: d.id,
    version: d.version,
    market: d.market,
    replacementVersion: d.replacementVersion ?? '',
    effectiveTransitionDate: dateOnly(d.effectiveTransitionDate) ?? '',
    lastReleaseDate: dateOnly(d.lastReleaseDate) ?? '',
    stockDisposition: d.stockDisposition ?? '',
    regulatoryNotificationStatus: d.regulatoryNotificationStatus ?? '',
    artworkTransition: d.artworkTransition ?? '',
    pifUpdate: d.pifUpdate ?? '',
    salesMarketingCommunication: d.salesMarketingCommunication ?? '',
    distributorCommunication: d.distributorCommunication ?? '',
    noFurtherBatchesConfirmed: d.noFurtherBatchesConfirmed,
    factConfirmations: (d.factConfirmations ?? {}) as Record<string, { by: string; at: string }>,
    ...(d.coordinatedBy ? { coordinatedBy: d.coordinatedBy } : {}),
    ...(d.coordinatedAt ? { coordinatedAt: d.coordinatedAt.toISOString() } : {}),
    ...(d.finalApprovedBy ? { finalApprovedBy: d.finalApprovedBy } : {}),
    ...(d.finalApprovedAt ? { finalApprovedAt: d.finalApprovedAt.toISOString() } : {}),
    confirmedBy: opt(d.confirmedBy),
    ...(d.confirmedAt ? { confirmedAt: d.confirmedAt.toISOString() } : {}),
    notes: opt(d.notes),
  };
}

function toGateRecord(g: ProjectWithAll['gates'][number]): GateRecord {
  return {
    gateId: g.gateId,
    status: g.status as GateRecord['status'],
    decision: opt(g.decision) as GateRecord['decision'],
    owner: opt(g.owner),
    dueDate: dateOnly(g.dueDate),
    evidenceLink: opt(g.evidenceLink),
    notes: opt(g.notes),
    // Round 4 question 3. `opt` drops nulls, so an ungraded gap arrives with these
    // absent — which is what `gapBlocksDecision` reads as "not assessed".
    gapCriticality: opt(g.gapCriticality) as GateRecord['gapCriticality'],
    gapImpactCategory: opt(g.gapImpactCategory),
    gapAssessor: opt(g.gapAssessor),
    gapAssessmentDate: opt(g.gapAssessmentDate),
    gapRationale: opt(g.gapRationale),
    gapEvidenceLink: opt(g.gapEvidenceLink),
    gapRequiredAction: opt(g.gapRequiredAction),
    gapActionOwner: opt(g.gapActionOwner),
    gapLinkedNextActionId: opt(g.gapLinkedNextActionId),
    gapResolution: opt(g.gapResolution),
    gapResolvedBy: opt(g.gapResolvedBy),
    gapResolvedAt: g.gapResolvedAt ? g.gapResolvedAt.toISOString() : undefined,
  };
}

const PHASE_SIGN_OFF_ORDER: string[] = ['Prepared by', 'Reviewed by', 'Approved by'];

function toSignOff(s: ProjectWithAll['phaseClosures'][number]['signOffs'][number]): SignOff {
  return {
    role: s.role as SignOff['role'],
    assignedToUserId: opt(s.assignedToUserId),
    assignedToName: opt(s.assignedTo?.displayName ?? null),
    name: opt(s.name),
    initials: opt(s.initials),
    date: dateOnly(s.date),
    decision: opt(s.decision) as SignOff['decision'],
    comments: opt(s.comments),
    signedByUserId: opt(s.signedByUserId),
    signedAt: s.signedAt ? s.signedAt.toISOString() : undefined,
    roleAtSigning: opt(s.roleAtSigning),
    recordVersion: s.recordVersion ?? undefined,
    signatureImage: opt(s.signatureImage),
    signatureVerifiedAt: s.signatureVerifiedAt ? s.signatureVerifiedAt.toISOString() : undefined,
  };
}

function toRegisterClosureSignOff(
  s: ProjectWithAll['registerClosures'][number]['signOffs'][number],
): RegisterClosureSignOff {
  return {
    role: s.role as RegisterClosureSignOff['role'],
    assignedToUserId: opt(s.assignedToUserId),
    assignedToName: opt(s.assignedTo?.displayName ?? null),
    name: opt(s.name),
    signedByUserId: opt(s.signedByUserId),
    signedAt: s.signedAt ? s.signedAt.toISOString() : undefined,
    roleAtSigning: opt(s.roleAtSigning),
    recordVersion: s.recordVersion ?? undefined,
    signatureImage: opt(s.signatureImage),
    signatureVerifiedAt: s.signatureVerifiedAt ? s.signatureVerifiedAt.toISOString() : undefined,
  };
}

// gateChangeLog has no table of its own (M3 plan decision #1): every gate write
// already records an append-only audit_events row carrying the field diff, so
// the log is derived from those rows instead of duplicating them.
export function toGateChangeLog(
  events: { id: string; entityId: string; occurredAt: Date; after: Prisma.JsonValue; actor: { displayName: string } | null }[],
): GateChangeLogEntry[] {
  const entries: GateChangeLogEntry[] = [];
  for (const e of events) {
    const after = (e.after ?? {}) as { changes?: GateChangeLogEntry['changes']; changedBy?: string };
    if (!after.changes || after.changes.length === 0) continue;
    entries.push({
      id: e.id,
      gateId: e.entityId,
      date: dateTime(e.occurredAt),
      // Prefer the real actor from the session over anything the client sent.
      changedBy: e.actor?.displayName ?? after.changedBy,
      changes: after.changes,
    });
  }
  return entries;
}

// A passed gate that a change put on hold is audited as gate.held_by_change; the hold log is derived from those rows (Round 5 question 10).
export function toGateHoldLog(
  events: { id: string; entityId: string; occurredAt: Date; after: Prisma.JsonValue; actor: { displayName: string } | null }[],
): GateHoldEntry[] {
  return events.map((e) => {
    const after = (e.after ?? {}) as { changeIds?: string[]; reasons?: string[] };
    return {
      id: e.id,
      gateId: e.entityId,
      date: dateTime(e.occurredAt),
      changedBy: e.actor?.displayName,
      changeIds: after.changeIds ?? [],
      reasons: after.reasons ?? [],
    };
  });
}

// Signing and withdrawing a gate signature are audited too (action gate_sign_off.signed / .withdrawn); the sign-off
// history a gate shows is read from those rows. Older rows lack the new details, so every field is optional.
export function toGateSignOffLog(
  events: { id: string; occurredAt: Date; action: string; after: Prisma.JsonValue; actor: { displayName: string } | null }[],
): GateSignOffEvent[] {
  const out: GateSignOffEvent[] = [];
  for (const e of events) {
    const a = (e.after ?? {}) as Record<string, unknown>;
    const str = (k: string) => (typeof a[k] === 'string' && a[k] !== '' ? (a[k] as string) : undefined);
    const gateId = str('gateId');
    const role = str('role');
    if (!gateId || !role) continue;
    const signed = e.action === 'gate_sign_off.signed';
    out.push({
      id: e.id,
      gateId,
      market: str('market'),
      role,
      kind: signed ? 'signed' : 'withdrawn',
      decision: signed ? str('decision') : str('previousDecision'),
      comment: signed ? str('comment') : str('previousComment'),
      reason: signed ? undefined : str('reason'),
      signedAt: signed ? str('signedAt') : str('previousSignedAt'),
      by: e.actor?.displayName ?? (signed ? undefined : str('previousSigner')),
      date: dateTime(e.occurredAt),
      contentHash: signed ? str('contentHash') : undefined,
    });
  }
  return out;
}

// Signing and withdrawing a PHASE signature are audited too (action sign_off.signed / .withdrawn); the History drawer of
// the phase's sign-off card reads these rows. A withdrawal wipes the signature row, so the audit is the only record of what
// it said. Rows recorded before the audit carried the details have only what was then stored.
export function toPhaseSignOffLog(
  events: { id: string; occurredAt: Date; action: string; after: Prisma.JsonValue; actor: { displayName: string } | null }[],
): PhaseSignOffEvent[] {
  const out: PhaseSignOffEvent[] = [];
  for (const e of events) {
    const a = (e.after ?? {}) as Record<string, unknown>;
    const str = (k: string) => (typeof a[k] === 'string' && a[k] !== '' ? (a[k] as string) : undefined);
    const role = str('role');
    const phase = typeof a['phase'] === 'number' ? (a['phase'] as number) : undefined;
    if (!role || phase === undefined) continue;
    const signed = e.action === 'sign_off.signed';
    out.push({
      id: e.id,
      phase,
      role,
      kind: signed ? 'signed' : 'withdrawn',
      decision: signed ? str('decision') : str('previousDecision'),
      comment: signed ? str('comment') : str('previousComment'),
      reason: signed ? undefined : str('reason'),
      signedAt: signed ? str('signedAt') : str('previousSignedAt'),
      by: e.actor?.displayName ?? (signed ? undefined : str('previousSigner')),
      date: dateTime(e.occurredAt),
    });
  }
  return out;
}

// Every change of who holds a function is audited (project.function_assignees_updated, `after.changes`); the history on the Project team card is read
// from those rows, oldest first.
export function toFunctionAssignmentLog(
  events: { id: string; occurredAt: Date; after: Prisma.JsonValue; actor: { displayName: string } | null }[],
): FunctionAssignmentEvent[] {
  const out: FunctionAssignmentEvent[] = [];
  for (const e of events) {
    const changes = ((e.after ?? {}) as { changes?: { roleKey?: string; before?: string | null; after?: string | null }[] }).changes ?? [];
    changes.forEach((c, i) => {
      if (!c.roleKey || !c.after) return;
      out.push({
        id: `${e.id}:${i}`,
        roleKey: c.roleKey,
        ...(c.before ? { before: c.before } : {}),
        after: c.after,
        by: e.actor?.displayName ?? 'Unknown',
        date: dateTime(e.occurredAt),
      });
    });
  }
  return out;
}

// Every edit of a readiness acknowledgement is audited (action readiness_ack.recorded) with the entry as it is NOW in
// `after`; the history an item shows is read from those rows, oldest first.
export function toReadinessAckLog(
  events: { id: string; occurredAt: Date; after: Prisma.JsonValue; actor: { displayName: string } | null }[],
): ReadinessAckEvent[] {
  const out: ReadinessAckEvent[] = [];
  for (const e of events) {
    const a = (e.after ?? {}) as {
      gateId?: string;
      itemId?: string;
      functionKey?: string;
      withdrawn?: { by?: string };
      after?: { outcome?: string; by?: string };
    };
    // An acknowledgement taken back (readiness_ack.withdrawn) is listed in the history as that, in order.
    if (a.gateId && a.itemId && a.withdrawn) {
      out.push({
        id: e.id,
        gateId: a.gateId,
        itemId: a.itemId,
        ...(a.functionKey ? { functionKey: a.functionKey } : {}),
        kind: 'withdrawn',
        by: e.actor?.displayName ?? 'Unknown',
        date: dateTime(e.occurredAt),
      });
      continue;
    }
    const now = a.after;
    // Events recorded before 2026-11-05 carry an outcome; a "Not acknowledged" one is a refusal, which the application no
    // longer has. It stays in the audit trail itself and is simply not listed as an acknowledgement.
    if (!a.gateId || !a.itemId || !now || now.outcome === 'Not acknowledged') continue;
    out.push({
      id: e.id,
      gateId: a.gateId,
      itemId: a.itemId,
      ...(a.functionKey ? { functionKey: a.functionKey } : {}),
      by: e.actor?.displayName ?? now.by ?? 'Unknown',
      date: dateTime(e.occurredAt),
    });
  }
  return out;
}

// Change Control rows are project-scoped in the database but the store keeps one
// global list, so they are returned alongside ProjectData rather than inside it.
export function toChangeRecords(p: ProjectWithAll) {
  return p.changeRecords.map((c) => ({
    changeId: c.changeId,
    projectId: p.id,
    triggerId: opt(c.triggerId),
    trigger: c.trigger,
    productSku: c.productSku,
    affectedArea: c.affectedArea,
    oldVersion: opt(c.oldVersion),
    riskLevel: c.riskLevel,
    impactAreas: c.impactAreas,
    markets: c.markets,
    requiredAction: opt(c.requiredAction),
    evidenceLink: opt(c.evidenceLink),
    requiredSignOffs: opt(c.requiredSignOffs),
    communicationRequired: c.communicationRequired,
    salesMarketingMessage: opt(c.salesMarketingMessage),
    dueDate: dateOnly(c.dueDate),
    status: c.status,
    closureEvidence: opt(c.closureEvidence),
    closedDate: dateOnly(c.closedDate),
    // Round 4 question 34(c) — the other five parts of a final disposition.
    closureOutcome: opt(c.closureOutcome),
    closureImplementation: opt(c.closureImplementation),
    closureImpactedVersions: opt(c.closureImpactedVersions),
    closureVerifier: opt(c.closureVerifier),
    closureRemainingAction: opt(c.closureRemainingAction),
    impactTriage: opt(c.impactTriage),
    triageReason: opt(c.triageReason),
    triageBy: opt(c.triageBy),
    triageDate: dateOnly(c.triageDate),
    confirmedGates: c.confirmedGates,
    confirmedMarkets: c.confirmedMarkets,
    areaAssessments: (Array.isArray(c.areaAssessments) ? c.areaAssessments : []) as unknown as NonNullable<import('@mbc360/shared/types').ChangeRecord['areaAssessments']>,
    evidenceRedo: (c.evidenceRedo && typeof c.evidenceRedo === 'object' && !Array.isArray(c.evidenceRedo) ? c.evidenceRedo : undefined) as unknown as import('@mbc360/shared/types').ChangeRecord['evidenceRedo'],
    restoreConfirmation: opt(c.restoreConfirmation),
    aliasIds: c.aliasIds,
    requestedBy: opt(c.requestedBy),
    newVersion: opt(c.newVersion),
    dateRequested: dateOnly(c.dateRequested),
    reasons: opt(c.reasons),
    explanation: opt(c.explanation),
    changedBy: opt(c.changedBy),
    communicatedToMarket: opt(c.communicatedToMarket),
    communicationAcknowledgedBy: opt(c.communicationAcknowledgedBy),
    ...(c.retrospective ? { retrospective: true } : {}),
    actualImplementationDate: dateOnly(c.actualImplementationDate),
    approvalGap: opt(c.approvalGap),
    retrospectiveReview: opt(c.retrospectiveReview),
    owner: c.owner,
    notes: opt(c.notes),
  }));
}

// `reference` is a REQUIRED parameter, not an optional one defaulting to empty.
// Round 4 questions 4 and 17 put company reference data inside the rule engine, and
// a call site that forgot to supply it would evaluate those rules against nothing.
// Making it required means the compiler catches that, rather than the gate quietly
// behaving differently on the server than in the browser (BACKEND_PLAN principle 7).
// Everything the rules and the screens read goes through here, so the columns the workbook computes (a watch-list row's formula
// match count and its machine-written status) are applied once, in one place, and cannot be stale against the Formula BOM.
// The snapshots worth sending: those that differ from the lists as they are now. Normally none, so the envelope stays small; each
// differing one is a full copy, since the rules read it in place of `reference`.
function gateReferenceDiffering(
  snapshots: { gateId: string; reference: unknown }[],
  current: ProjectReferenceData,
): { gateReference?: Record<string, ProjectReferenceData> } {
  const out: Record<string, ProjectReferenceData> = {};
  for (const s of snapshots) {
    const ref = s.reference as ProjectReferenceData;
    if (!sameReference(ref, current)) out[s.gateId] = ref;
  }
  return Object.keys(out).length > 0 ? { gateReference: out } : {};
}

export function toProjectData(...args: Parameters<typeof toProjectDataRaw>): ProjectData {
  const project = toProjectDataRaw(...args);
  // A version's state is derived from its markets' (Round 5 question 5(b)), never stored: the stored value is only what a person recorded
  // (Withdrawn, Cancelled, or "never released").
  project.formulaVersionHistory = project.formulaVersionHistory.map((v) => ({ ...v, state: derivedVersionState(project, v) }));
  // Both watch-lists follow the Formula BOM (Round 5 question 4(a)).
  // The Formulation Change Register is a view of the Change Control log (Round 5 question 11): its base columns are the master record's, applied here so
  // every reader of the committed rows — the Final Approver's signature content, the stale and lock checks — sees them, not only the screen.
  // The Regulatory Checklist Status takes its dossier type from the market profile (SW-59), so every reader sees the profile's value.
  for (const watchlist of ['prohibitedIngredients', 'pbCautionLimits', 'formulationChangeRegister', 'regulatoryChecklistStatus', 'productDevelopmentIterations', 'evidenceTransferability', 'batchFormulaTrace', 'artworkLabelReviewChecklist', 'claimEvidenceTraceability']) {
    if (project.registers[watchlist]) {
      project.registers[watchlist] = deriveRegisterRows(watchlist, project.registers[watchlist], project);
    }
  }
  // Round 5 question 30: a market with pack requirements is OFFERED a checklist row, so this register is derived even when nothing has been stored yet.
  project.registers['marketPackChecklist'] = deriveRegisterRows('marketPackChecklist', project.registers['marketPackChecklist'] ?? [], project);
  // Round 5 question 20: a market's regulatory status is ONE summary derived from its dossier components, never a second value typed beside
  // them ("do not maintain contradictory approval fields"): whatever the track holds, every reader sees the derived one.
  project.marketTracks = project.marketTracks.map((t) => ({ ...t, regulatoryStatus: marketRegulatorySummary(project, t.market) }));
  const matrix = SAFETY_MATRIX_KEY;
  if (project.registers[matrix]) project.registers[matrix] = refreshStoredSafetyMatrix(project.bom, project.registers[matrix]);
  // Staleness is worked out LAST, over the same rows every other reader hashes: a signature's hash is taken from what the signer was shown (derived cells included),
  // so hashing the rows before their machine-written columns are applied marked a closure of a watch-list with formula matches stale the moment it was signed.
  annotateStaleSignatures(args[0], project);
  return project;
}

function toProjectDataRaw(
  p: ProjectWithAll,
  gateChangeLog: GateChangeLogEntry[],
  reference: ProjectReferenceData,
  // Display-only history of signing and withdrawing; nothing in the rule engine reads it, so it may be left out.
  gateSignOffLog: GateSignOffEvent[] = [],
  readinessAckLog: ReadinessAckEvent[] = [],
  phaseSignOffLog: PhaseSignOffEvent[] = [],
): ProjectData {
  const checklists: Record<string, ChecklistItem[]> = {};
  for (const item of p.checklistItems) {
    (checklists[item.sectionKey] ??= []).push({
      label: item.label,
      ...(item.market ? { market: item.market } : {}),
      gate: item.gate,
      selected: item.selected,
      ownerFunction: item.ownerFunction,
      status: item.status as ChecklistItem['status'],
      ...(item.isPrimary ? { isPrimary: true } : {}),
      evidenceLink: opt(item.evidenceLink),
      notes: opt(item.notes),
    });
  }

  // SW-74: the Gate 2 market list is the project's Countries / Markets, read from it every time and never stored a second time.
  if (checklists[MARKET_CHECKLIST_SECTION]) {
    checklists[MARKET_CHECKLIST_SECTION] = marketChecklistFor(
      checklists[MARKET_CHECKLIST_SECTION],
      p.markets.map((m) => m.market),
    );
  }

  const requirements: Record<string, RequirementItem[]> = {};
  for (const item of p.requirementItems) {
    (requirements[item.sectionKey] ??= []).push({
      gate: item.gate,
      requirement: item.requirement,
      ...(item.market ? { market: item.market } : {}),
      ...(item.priority ? { priority: item.priority } : {}),
      ...(item.requirementText ? { requirementText: item.requirementText } : {}),
      minimumRequirement: item.minimumRequirement,
      rationale: item.rationale,
      owner: item.owner,
      status: item.status as RequirementItem['status'],
      ...(item.naRationale ? { naRationale: item.naRationale } : {}),
      ...(Array.isArray(item.naAcknowledgements) && item.naAcknowledgements.length > 0 ? { naAcknowledgements: item.naAcknowledgements as unknown as NaAcknowledgement[] } : {}),
      ...(item.deferralActionId ? { deferralActionId: item.deferralActionId } : {}),
      ...(item.scopeChangeId ? { scopeChangeId: item.scopeChangeId } : {}),
      ...(item.ynna ? { ynna: item.ynna } : {}),
      evidenceLink: opt(item.evidenceLink),
      notes: opt(item.notes),
    });
  }

  const registers: Record<string, RegisterRow[]> = {};
  for (const row of p.registerRows) {
    (registers[row.registerKey] ??= []).push(row.data as RegisterRow);
  }

  const registerClosures: Record<string, RegisterClosureState> = {};
  for (const closure of p.registerClosures) {
    registerClosures[closureKey(closure.registerKey, closure.gateId)] = { signOffs: closure.signOffs.map(toRegisterClosureSignOff) };
  }

  const phaseClosures: ProjectData['phaseClosures'] = {};
  for (const closure of p.phaseClosures) {
    phaseClosures[closure.phase] = {
      evidenceSummary: opt(closure.evidenceSummary),
      keyLinks: Object.fromEntries(closure.keyLinks.map((l) => [l.label, l.url])),
      // Prepared, Reviewed, Approved — the order the signatures must be given in. The rows come back in whatever order the database stores them,
      // which changes once a row has been updated (a phase showed Reviewed first, then "waiting for Reviewed to be signed first" under Prepared).
      signOffs: [...closure.signOffs].sort((a, b) => PHASE_SIGN_OFF_ORDER.indexOf(a.role) - PHASE_SIGN_OFF_ORDER.indexOf(b.role)).map(toSignOff),
      angles: closure.angles.map((a) => ({
        angle: a.angle,
        ynna: a.ynna as 'Y' | 'N' | 'NA',
        covered: a.covered,
        date: dateOnly(a.date),
        evidenceRef: opt(a.evidenceRef),
        internalLink: opt(a.internalLink),
        initials: opt(a.initials),
        comments: opt(a.comments),
      })),
      ...(closure.preWorkAcceptedBy || closure.preWorkAcceptedDate
        ? {
            preWork: {
              acceptedBy: opt(closure.preWorkAcceptedBy),
              acceptedDate: dateOnly(closure.preWorkAcceptedDate),
            },
          }
        : {}),
    };
  }

  // "Current" formula version = the NEWEST (the schema deliberately has no scalar
  // field on Project — see the note at the top of schema.prisma). It used to be
  // "the first Active one", which picked the OLD version once two could be Active
  // at once — and since Round 4 question 2 they can: an older version stays Active
  // on the markets where it is sold until the new one is approved there (F4/Q2,
  // SME rule audit D, 2026-10-05).
  const active = p.formulaVersions.at(-1);
  const superseded = p.formulaVersions.filter((v) => v.id !== active?.id);
  const versionById = new Map(p.formulaVersions.map((v) => [v.id, v.version]));

  const toBomLine = (l: ProjectWithAll['formulaVersions'][number]['bomLines'][number]): BomLine => ({
    line: l.line,
    rmCode: l.rmCode,
    inciName: l.inciName,
    casNo: opt(l.casNo),
    functionRole: l.functionRole,
    supplier: l.supplier,
    percentWw: l.percentWw,
    costPerKg: l.costPerKg,
    evidenceLink: opt(l.evidenceLink),
    methodRef: opt(l.methodRef),
    notes: opt(l.notes),
    fromCosmetri: l.fromCosmetri || undefined,
    reconciled: l.reconciled || undefined,
    rmDisplayName: opt(l.rmDisplayName),
  });

  const reviewers: Record<string, string> = {};
  for (const r of p.reviewers) {
    if (REVIEW_ROLE_KEYS.includes(r.roleKey)) reviewers[r.roleKey] = r.name;
  }

  // Gates in canonical SG01..SG12 order regardless of insert order — the rule
  // engine indexes by position (currentGateIndex / isGateUnlocked).
  const gateByIdRow = new Map(p.gates.map((g) => [g.gateId, g]));
  const gates = GATES.map((meta) => {
    const row = gateByIdRow.get(meta.id);
    return row ? toGateRecord(row) : { gateId: meta.id, status: 'Not Started' as const };
  });

  const project: ProjectData = {
    identity: {
      id: p.id,
      productCode: p.productCode ?? '',
      projectLead: p.projectLead,
      productGroup: p.productGroup,
      brandCustomer: p.brandCustomer,
      dateOpened: p.dateOpened.toISOString().slice(0, 10),
      targetLaunchDate: p.targetLaunchDate.toISOString().slice(0, 10),
      productSku: p.productSku,
      ownerDepartment: p.ownerDepartment,
      markets: p.markets.map((m) => m.market),
      // Gate 1 opportunity capture (B1/B2/B3) — nullable in the database,
      // omitted rather than sent as null so the readiness check's `?.trim()`
      // treats "never filled" and "cleared" identically.
      ...(p.requesterName ? { requesterName: p.requesterName } : {}),
      ...(p.requesterDepartment ? { requesterDepartment: p.requesterDepartment } : {}),
      ...(p.initialScope ? { initialScope: p.initialScope } : {}),
      ...(p.initialTargetUsers ? { initialTargetUsers: p.initialTargetUsers } : {}),
      reviewers,
      ...(p.archivedAt
        ? { archived: { at: p.archivedAt.toISOString().slice(0, 10), by: p.archivedBy?.displayName } }
        : {}),
      ...(p.stoppedAt
        ? {
            stopped: {
              at: p.stoppedAt.toISOString().slice(0, 10),
              by: p.stoppedBy?.displayName,
              ...(p.stopAtGate ? { atGate: p.stopAtGate } : {}),
              comment: p.stopComment ?? '',
              grounds: (Array.isArray(p.stopGrounds) ? p.stopGrounds : []) as unknown as ProjectStopGround[],
            },
          }
        : {}),
    },
    gates,
    checklists,
    requirements,
    gateChecks: p.gateChecks.map(
      (c): GateCheck => ({
        gate: c.gate,
        check: c.check,
        ...(c.market ? { market: c.market } : {}),
        done: c.done,
        ynna: c.ynna as GateCheck['ynna'],
        date: dateOnly(c.date),
        evidenceRef: opt(c.evidenceRef),
        methodRef: opt(c.methodRef),
        internalLink: opt(c.internalLink),
        initials: opt(c.initials),
        notes: opt(c.notes),
      }),
    ),
    phaseClosures,
    bom: (active?.bomLines ?? []).map(toBomLine),
    packagingBom: p.packagingBom.map((l) => ({
      line: l.line,
      component: l.component,
      componentType: l.componentType,
      supplier: l.supplier,
      unitsPerFinishedUnit: l.unitsPerFinishedUnit,
      unitCost: l.unitCost,
      wastagePercent: l.wastagePercent,
      leadTime: opt(l.leadTime),
      moq: opt(l.moq),
      evidenceLink: opt(l.evidenceLink),
      methodRef: opt(l.methodRef),
      notes: opt(l.notes),
      approval: opt(l.approval),
    })),
    formulaProperties: {
      ...(p.microSusceptibility ? { microSusceptibility: p.microSusceptibility } : {}),
      ...(p.microRationale ? { microRationale: p.microRationale } : {}),
      ...(p.confirmedProductForm ? { confirmedProductForm: p.confirmedProductForm } : {}),
    },
    // Round 4 questions 8/9/11/12. Omitting a null column rather than mapping it to
    // '' keeps "nobody answered" distinguishable from "answered with nothing" —
    // the engine reads an absent value as `notAssessed` and must not be handed a
    // blank string that looks like a considered answer.
    assessments: {
      ...(p.humanStudyPlanned ? { humanStudyPlanned: p.humanStudyPlanned } : {}),
      ...(p.foreseeableContactRationale ? { foreseeableContactRationale: p.foreseeableContactRationale } : {}),
      ...(p.foreseeableContactConfirmedBy ? { foreseeableContactConfirmedBy: p.foreseeableContactConfirmedBy } : {}),
      ...(p.pmsNewActive ? { pmsNewActive: p.pmsNewActive } : {}),
      ...(p.pmsNewActiveRationale ? { pmsNewActiveRationale: p.pmsNewActiveRationale } : {}),
      ...(p.pmsNewActiveConfirmedBy ? { pmsNewActiveConfirmedBy: p.pmsNewActiveConfirmedBy } : {}),
      ...(p.pmsComplaintTrend ? { pmsComplaintTrend: p.pmsComplaintTrend } : {}),
      ...(p.pmsComplaintTrendRationale ? { pmsComplaintTrendRationale: p.pmsComplaintTrendRationale } : {}),
      ...(p.pmsComplaintTrendConfirmedBy ? { pmsComplaintTrendConfirmedBy: p.pmsComplaintTrendConfirmedBy } : {}),
      ...(p.pmsRecurringIssue ? { pmsRecurringIssue: p.pmsRecurringIssue } : {}),
      ...(p.pmsRecurringIssueRationale ? { pmsRecurringIssueRationale: p.pmsRecurringIssueRationale } : {}),
      ...(p.pmsRecurringIssueConfirmedBy ? { pmsRecurringIssueConfirmedBy: p.pmsRecurringIssueConfirmedBy } : {}),
      ...(p.pmsSurveillancePlan ? { pmsSurveillancePlan: p.pmsSurveillancePlan } : {}),
      ...(p.pmsSurveillancePlanRationale ? { pmsSurveillancePlanRationale: p.pmsSurveillancePlanRationale } : {}),
      ...(p.pmsSurveillancePlanConfirmedBy ? { pmsSurveillancePlanConfirmedBy: p.pmsSurveillancePlanConfirmedBy } : {}),
      ...(p.administrativeOnly ? { administrativeOnly: p.administrativeOnly } : {}),
      ...(p.administrativeOnlyRationale ? { administrativeOnlyRationale: p.administrativeOnlyRationale } : {}),
      ...(p.administrativeOnlyConfirmedBy ? { administrativeOnlyConfirmedBy: p.administrativeOnlyConfirmedBy } : {}),
      ...(p.familyUseAgeGroups ? { familyUseAgeGroups: p.familyUseAgeGroups } : {}),
      ...(p.familyUseConfirmedBy ? { familyUseConfirmedBy: p.familyUseConfirmedBy } : {}),
      ...(p.familyUseConfirmedDate ? { familyUseConfirmedDate: p.familyUseConfirmedDate } : {}),
    },
    costing: {
      batchSizeKg: p.costing?.batchSizeKg ?? 0,
      fillSizeG: p.costing?.fillSizeG ?? 0,
      targetUnits: p.costing?.targetUnits ?? 0,
      packagingCostPerUnit: p.costing?.packagingCostPerUnit ?? 0,
      labourOverheadPerUnit: p.costing?.labourOverheadPerUnit ?? 0,
      freightOtherPerUnit: p.costing?.freightOtherPerUnit ?? 0,
      targetSellPrice: p.costing?.targetSellPrice ?? 0,
      ...(p.costing?.feasibilityStatus ? { feasibilityStatus: p.costing.feasibilityStatus } : {}),
      ...(p.costing?.assessor ? { assessor: p.costing.assessor } : {}),
      ...(p.costing?.reviewDate ? { reviewDate: dateOnly(p.costing.reviewDate) as string } : {}),
      ...(p.costing?.assumptions ? { assumptions: p.costing.assumptions } : {}),
      ...(p.costing?.evidenceLink ? { evidenceLink: p.costing.evidenceLink } : {}),
      ...(p.costing?.conditionActionId ? { conditionActionId: p.costing.conditionActionId } : {}),
      ...(p.costing?.riskBound ? { riskBound: p.costing.riskBound } : {}),
      ...(p.costing?.commercialDecisionBy ? { commercialDecisionBy: p.costing.commercialDecisionBy } : {}),
      ...(p.costing?.commercialDecisionAt ? { commercialDecisionAt: dateOnly(p.costing.commercialDecisionAt) as string } : {}),
      ...(p.costing?.revisionChangeId ? { revisionChangeId: p.costing.revisionChangeId } : {}),
    },
    // The workbook's row order (EVIDENCE_AREAS), not the database's: the rows are created together, so their ids carry no order.
    evidence: [...p.evidenceItems]
      .sort((x, y) => evidenceAreaOrder(x.area) - evidenceAreaOrder(y.area))
      .map((e) => ({
      area: e.area,
      required: e.required as 'Y' | 'Conditional',
      trigger: e.trigger,
      primaryTemplate: e.primaryTemplate,
      owner: e.owner,
      // EvidenceItem's own status, not RequirementItem's — the two were the same
      // type until question 21 gave requirement rows an 'N/A' disposition, and
      // this cast was reading the wrong one.
      status: e.status as EvidenceItem['status'],
      gate: e.gate,
      evidenceLink: opt(e.evidenceLink),
      notes: opt(e.notes),
      ...(e.secondaryInputs ? { secondaryInputs: e.secondaryInputs } : {}),
      ...(e.pifPmfSection ? { pifPmfSection: e.pifPmfSection } : {}),
    })),
    capa: p.capaRecords.map((c) => ({
      id: c.code,
      market: c.market,
      eventType: c.eventType,
      summary: c.summary,
      severity: c.severity as ProjectData['capa'][number]['severity'],
      status: c.status,
      owner: c.owner,
      notes: opt(c.notes),
      ...(c.productSku ? { productSku: c.productSku } : {}),
      ...(c.investigationLink ? { investigationLink: c.investigationLink } : {}),
      ...(c.capaLink ? { capaLink: c.capaLink } : {}),
      ...(c.pifPmfImpact ? { pifPmfImpact: c.pifPmfImpact } : {}),
      ...(c.category ? { category: c.category } : {}),
      ...(c.significance ? { significance: c.significance } : {}),
      ...(c.reviewer ? { reviewer: c.reviewer } : {}),
      ...(c.escalation ? { escalation: c.escalation } : {}),
      ...(c.assessment ? { assessment: c.assessment } : {}),
      ...(c.conclusion ? { conclusion: c.conclusion } : {}),
      ...(c.evidenceLink ? { evidenceLink: c.evidenceLink } : {}),
      ...(c.impactNote ? { impactNote: c.impactNote } : {}),
      ...(c.changeDecision ? { changeDecision: c.changeDecision } : {}),
      ...(c.changeId ? { changeId: c.changeId } : {}),
      ...(c.verifiedBy ? { verifiedBy: c.verifiedBy } : {}),
      ...(c.acceptedOpenBy ? { acceptedOpenBy: c.acceptedOpenBy } : {}),
      ...(c.verifiedAt ? { verifiedAt: dateOnly(c.verifiedAt) as string } : {}),
      ...(c.acceptedOpenDue ? { acceptedOpenDue: dateOnly(c.acceptedOpenDue) as string } : {}),
    })),
    feedbackSamples: p.feedbackSamples.map((s) => ({
      id: s.id,
      ...(s.productSku ? { productSku: s.productSku } : {}),
      ...(s.productFamily ? { productFamily: s.productFamily } : {}),
      ...(s.developmentStage ? { developmentStage: s.developmentStage } : {}),
      ...(s.linkedChangeId ? { linkedChangeId: s.linkedChangeId } : {}),
      ...(s.sampleBatchCode ? { sampleBatchCode: s.sampleBatchCode } : {}),
      ...(s.formulaVersion ? { formulaVersion: s.formulaVersion } : {}),
      ...(s.dateIssued ? { dateIssued: dateOnly(s.dateIssued) ?? '' } : {}),
      ...(s.panelCoordinator ? { panelCoordinator: s.panelCoordinator } : {}),
      ...(s.sampleCode ? { sampleCode: s.sampleCode } : {}),
      ...(s.sampleKind ? { sampleKind: s.sampleKind } : {}),
      ...(s.preparation ? { preparation: s.preparation } : {}),
      ...(s.studyProtocolLink ? { studyProtocolLink: s.studyProtocolLink } : {}),
      ...(s.iterationId ? { iterationId: s.iterationId } : {}),
      ...(s.changeNotApplicable ? { changeNotApplicable: true } : {}),
      ...(s.changeContext ? { changeContext: s.changeContext } : {}),
      ...(s.studyRoute ? { studyRoute: s.studyRoute } : {}),
      ...(s.studyRouteConfirmedBy ? { studyRouteConfirmedBy: s.studyRouteConfirmedBy } : {}),
      ...(s.studyRouteConfirmedAt ? { studyRouteConfirmedAt: dateOnly(s.studyRouteConfirmedAt) ?? '' } : {}),
    })),
    feedback: p.feedbackEntries.map((f) => ({
      id: f.id,
      sampleId: f.sampleId ?? '',
      testerName: f.testerName,
      gender: f.gender as 'M' | 'F',
      dept: f.dept,
      dateTested: dateOnly(f.dateTested) ?? '',
      texture: f.texture,
      fragrance: f.fragrance,
      overall: f.overall,
      tooOilySlippery: f.tooOilySlippery,
      wouldRecommend: f.wouldRecommend,
      ...(f.followUpAction ? { followUpAction: f.followUpAction } : {}),
      bestLiked: opt(f.bestLiked),
      concerns: opt(f.concerns),
      ...(f.originalSampleId ? { originalSampleId: f.originalSampleId } : {}),
      ...(Array.isArray(f.sampleHistory) && f.sampleHistory.length > 0 ? { sampleHistory: f.sampleHistory as unknown as FeedbackReassignment[] } : {}),
    })),
    registers,
    registerClosures,
    nextActions: p.nextActions.map((a) => ({
      id: a.id,
      gateId: a.gateId,
      description: a.description,
      owner: opt(a.owner),
      dueDate: dateOnly(a.dueDate),
      status: a.status as ProjectData['nextActions'][number]['status'],
      priority: a.priority as ProjectData['nextActions'][number]['priority'],
      dateCompleted: dateOnly(a.dateCompleted),
      raisedBy: opt(a.raisedBy),
      verifiedBy: opt(a.verifiedBy),
      completionCriteria: opt(a.completionCriteria),
      escalationTrigger: opt(a.escalationTrigger),
      evidenceLink: opt(a.evidenceLink),
      actionType: opt(a.actionType),
      verifier: opt(a.verifier),
      cancellationReason: opt(a.cancellationReason),
      cancellationImpact: opt(a.cancellationImpact),
      ...(a.cancellationNoResidual ? { cancellationNoResidual: true } : {}),
      ...(a.originGateId ? { originGateId: a.originGateId } : {}),
      ...(a.originReference ? { originReference: a.originReference } : {}),
      ...(a.linkedChangeId ? { linkedChangeId: a.linkedChangeId } : {}),
      ...(a.market ? { market: a.market } : {}),
    })),
    // E3(b): the readiness engine evaluates each open change's impact at Gate 11,
    // so the changes have to travel with the project rather than only in the
    // envelope's separate slice.
    changes: toChangeRecords(p) as ProjectData['changes'],
    backtrackEvents: p.backtrackEvents.map(
      (e): BacktrackEvent => ({
        id: e.id,
        date: dateOnly(e.occurredAt) ?? dateTime(e.occurredAt),
        initiatedBy: opt(e.initiatedBy),
        reason: opt(e.reason),
        fromGateId: e.fromGateId,
        toGateId: e.toGateId,
        reopenedGateIds: e.reopenedGateIds,
        // Snapshots are stored as opaque JSON on purpose (the whole point is an
        // immutable record of what the rows looked like), so the cast goes via
        // unknown rather than pretending Prisma's JsonValue overlaps the type.
        previousGates: (e.previousGates ?? []) as unknown as GateRecord[],
        previousSignOffs: (e.previousSignOffs ?? {}) as unknown as Record<number, SignOff[]>,
      }),
    ),
    gateChangeLog,
    gateSignOffLog,
    readinessAckLog,
    phaseSignOffLog,
    marketTracks: p.marketTracks.map((t) => ({
      market: t.market,
      // F4: one track per market per formula version.
      formulaVersion: (t.formulaVersionId ? versionById.get(t.formulaVersionId) : undefined) ?? active?.version ?? '',
      pifStatus: t.pifStatus as ProjectData['marketTracks'][number]['pifStatus'],
      regulatoryStatus: t.regulatoryStatus as ProjectData['marketTracks'][number]['regulatoryStatus'],
      claimsApproval: t.claimsApproval as ProjectData['marketTracks'][number]['claimsApproval'],
      launchApproval: t.launchApproval as ProjectData['marketTracks'][number]['launchApproval'],
      regulatoryNotes: opt(t.regulatoryNotes),
      pifApprovedDate: dateOnly(t.pifApprovedDate),
      launchApprovedDate: dateOnly(t.launchApprovedDate),
      actualLaunchDate: dateOnly(t.actualLaunchDate),
      withdrawnDate: dateOnly(t.withdrawnDate),
      withdrawnReason: opt(t.withdrawnReason),
      withdrawalClosureCriteria: opt(t.withdrawalClosureCriteria),
      withdrawalClosureUntil: dateOnly(t.withdrawalClosureUntil),
      withdrawalClosureSetBy: opt(t.withdrawalClosureSetBy),
      withdrawalClosedAt: dateOnly(t.withdrawalClosedAt),
      withdrawalClosedBy: opt(t.withdrawalClosedBy),
      approvalSuspendedBy: opt(t.approvalSuspendedBy),
      approvalSuspendedAt: dateOnly(t.approvalSuspendedAt),
      approvalSuspendedReason: opt(t.approvalSuspendedReason),
    })),
    postLaunchReviews: p.postLaunchReviews.map((r) => ({
      id: r.id,
      market: r.market,
      milestone: r.milestone,
      dueDate: dateOnly(r.dueDate) ?? '',
      completedDate: dateOnly(r.completedDate),
      reviewer: opt(r.reviewer),
      outcome: opt(r.outcome),
      evidenceLink: opt(r.evidenceLink),
      notes: opt(r.notes),
      linkedChangeId: opt(r.linkedChangeId),
      formulaVersion: opt(r.formulaVersion),
    })),
    supersessionDecisions: p.supersessionDecisions.map(toSupersessionDecision),
    scaleUpAssessments: p.scaleUpAssessments.map((a) => ({
      id: a.id,
      area: a.area,
      ...(a.description ? { description: a.description } : {}),
      ...(a.before ? { before: a.before } : {}),
      ...(a.after ? { after: a.after } : {}),
      answer: a.answer,
      ...(a.rationale ? { rationale: a.rationale } : {}),
      ...(a.verification ? { verification: a.verification } : {}),
      ...(a.evidenceLink ? { evidenceLink: a.evidenceLink } : {}),
      ...(a.assessor ? { assessor: a.assessor } : {}),
      ...(a.assessedDate ? { assessedDate: a.assessedDate } : {}),
      ...(a.timing ? { timing: a.timing } : {}),
      ...(a.linkedChangeId ? { linkedChangeId: a.linkedChangeId } : {}),
      ...(a.linkedIteration ? { linkedIteration: a.linkedIteration } : {}),
      ...(a.waiverJustification ? { waiverJustification: a.waiverJustification } : {}),
      ...(a.waiverEvidenceLink ? { waiverEvidenceLink: a.waiverEvidenceLink } : {}),
      ...(a.waiverQualityBy ? { waiverQualityBy: a.waiverQualityBy } : {}),
      ...(a.waiverManufacturingBy ? { waiverManufacturingBy: a.waiverManufacturingBy } : {}),
      ...(a.waiverRiBy ? { waiverRiBy: a.waiverRiBy } : {}),
    })),
    marketAdditionAssessments: p.marketAdditionAssessments.map((a) => ({
      id: a.id,
      market: a.market,
      ...(a.addedBy ? { addedBy: a.addedBy } : {}),
      addedAt: a.addedAt.toISOString(),
      differences: a.differences,
      noDifference: a.noDifference,
      extraGates: a.extraGates,
      affectedMarkets: a.affectedMarkets,
      inputFrom: a.inputFrom,
      ...(a.conclusion ? { conclusion: a.conclusion } : {}),
      ...(a.equivalenceConclusion ? { equivalenceConclusion: a.equivalenceConclusion } : {}),
      ...(a.evidenceLink ? { evidenceLink: a.evidenceLink } : {}),
      ...(a.assessedBy ? { assessedBy: a.assessedBy } : {}),
      ...(a.assessedAt ? { assessedAt: a.assessedAt.toISOString() } : {}),
      reopenedGateIds: a.reopenedGateIds,
    })),
    changeControlAssessments: p.changeControlAssessments.map((a) => ({
      id: a.id,
      ...(a.findingId ? { findingId: a.findingId } : {}),
      finding: a.finding,
      ...(a.category ? { category: a.category } : {}),
      ...(a.sourceRecord ? { sourceRecord: a.sourceRecord } : {}),
      ...(a.dateIdentified ? { dateIdentified: a.dateIdentified } : {}),
      ...(a.affected ? { affected: a.affected } : {}),
      ...(a.markets ? { markets: a.markets } : {}),
      ...(a.reviewCycle ? { reviewCycle: a.reviewCycle } : {}),
      ...(a.severity ? { severity: a.severity } : {}),
      ...(a.disposition ? { disposition: a.disposition } : {}),
      answer: a.answer,
      ...(a.linkedRecordId ? { linkedRecordId: a.linkedRecordId } : {}),
      ...(a.reviewer ? { reviewer: a.reviewer } : {}),
      ...(a.reviewDate ? { reviewDate: a.reviewDate } : {}),
      ...(a.rationale ? { rationale: a.rationale } : {}),
      ...(a.evidenceLink ? { evidenceLink: a.evidenceLink } : {}),
    })),
    readinessAcknowledgements: p.readinessAcknowledgements.map((a) => ({
      id: a.id,
      gateId: a.gateId,
      itemId: a.itemId,
      functionKey: a.functionKey,
      rationale: a.rationale,
      ...(a.basis ? { basis: a.basis } : {}),
      ...(a.acknowledgedByUserId ? { acknowledgedByUserId: a.acknowledgedByUserId } : {}),
      acknowledgedByName: a.acknowledgedByName,
      acknowledgedAs: a.acknowledgedAs,
      acknowledgedAt: a.acknowledgedAt.toISOString(),
    })),
    gateSignOffs: p.gateSignOffs.map((g) => ({
      gateId: g.gateId,
      ...(g.market ? { market: g.market } : {}),
      ...(g.formulaVersionId && versionById.get(g.formulaVersionId)
        ? { formulaVersion: versionById.get(g.formulaVersionId) }
        : {}),
      role: g.role as GateSignOff['role'],
      ...(g.assignedToUserId ? { assignedToUserId: g.assignedToUserId } : {}),
      ...(g.assignedTo?.displayName ? { assignedToName: g.assignedTo.displayName } : {}),
      ...(g.signedByUserId ? { signedByUserId: g.signedByUserId } : {}),
      name: opt(g.name),
      initials: opt(g.initials),
      ...(g.signedAt ? { signedAt: g.signedAt.toISOString() } : {}),
      roleAtSigning: opt(g.roleAtSigning),
      decision: opt(g.decision) as GateSignOff['decision'],
      comment: opt(g.comment),
      signatureImage: opt(g.signatureImage),
      ...(g.signatureVerifiedAt ? { signatureVerifiedAt: g.signatureVerifiedAt.toISOString() } : {}),
      ...(g.representsFunction ? { representsFunction: g.representsFunction } : {}),
      ...(g.snapshot ? { snapshot: g.snapshot as unknown as GateEvidenceSnapshot } : {}),
    })),
    studyApprovals: p.studyApprovals.map((s) => ({
      role: s.role as ProjectData['studyApprovals'][number]['role'],
      name: opt(s.name),
      department: opt(s.department),
      date: dateOnly(s.date),
      decision: opt(s.decision) as ProjectData['studyApprovals'][number]['decision'],
      comments: opt(s.comments),
    })),
    formulaVersion: active?.version ?? 'F1.0',
    currentFormulaVersionRecord: active
      ? {
          previousVersion: (active.previousVersionId ? versionById.get(active.previousVersionId) : undefined) ?? '',
          changeType: (active.changeType ?? 'Major') as 'Major' | 'Minor',
          ...(active.linkedChangeId ? { linkedChangeId: active.linkedChangeId } : {}),
          ...(active.documentationOnly ? { documentationOnly: true } : {}),
        }
      : undefined,
    formulaVersionHistory: superseded.map((v) => ({
      version: v.version,
      previousVersion: (v.previousVersionId ? versionById.get(v.previousVersionId) : undefined) ?? '',
      date: dateOnly(v.createdAt) ?? '',
      changeType: (v.changeType ?? 'Minor') as 'Major' | 'Minor',
      reason: opt(v.reason),
      initiatedBy: opt(v.initiatedBy),
      majorCriteria: v.majorCriteria.length > 0 ? v.majorCriteria : undefined,
      classificationConfirmedBy: opt(v.classificationConfirmedBy),
      previousBomSnapshot: v.bomLines.map(toBomLine),
      state: v.status as FormulaVersionRecord['state'],
      ...(v.linkedChangeId ? { linkedChangeId: v.linkedChangeId } : {}),
      ...(v.documentationOnly ? { documentationOnly: true } : {}),
      ...(v.noReleaseConfirmedBy ? { noReleaseConfirmedBy: v.noReleaseConfirmedBy } : {}),
    })),
    conditionChanges: p.conditionChanges.map((c) => ({
      id: c.id,
      actionId: c.actionId,
      gateId: c.gateId,
      kind: c.kind,
      before: c.before,
      after: c.after,
      outcome: c.outcome,
      rationale: c.rationale,
      ...(c.impact ? { impact: c.impact } : {}),
      ...(c.competenceConfirmed ? { competenceConfirmed: true } : {}),
      reviewer: c.reviewer,
      reviewedAt: c.reviewedAt.toISOString(),
      reopenedGateIds: c.reopenedGateIds ? c.reopenedGateIds.split(',').filter(Boolean) : [],
    })),
    preWorkEntries: p.preWorkEntries.map((e) => ({
      id: e.id,
      phase: e.phase,
      kind: e.kind as ProjectData['preWorkEntries'][number]['kind'],
      key: e.key,
      label: e.label,
      ...(e.enteredBy ? { enteredBy: e.enteredBy } : {}),
      enteredAt: e.enteredAt.toISOString(),
      status: e.status as ProjectData['preWorkEntries'][number]['status'],
      ...(e.reviewedBy ? { reviewedBy: e.reviewedBy } : {}),
      ...(e.reviewedAt ? { reviewedAt: e.reviewedAt.toISOString() } : {}),
      ...(e.note ? { note: e.note } : {}),
    })),
    pifRevisions: p.pifRevisions.map((r) => ({
      id: r.id,
      market: r.market,
      formulaVersion: r.formulaVersion,
      changeId: r.changeId,
      reason: r.reason,
      status: r.status as ProjectData['pifRevisions'][number]['status'],
      ...(r.evidenceLink ? { evidenceLink: r.evidenceLink } : {}),
      ...(r.openedBy ? { openedBy: r.openedBy } : {}),
      openedAt: r.openedAt.toISOString(),
      ...(r.approvedBy ? { approvedBy: r.approvedBy } : {}),
      ...(r.approvedAt ? { approvedAt: r.approvedAt.toISOString() } : {}),
    })),
    ...(p.formulaVersionProposal
      ? {
          formulaVersionProposal: {
            version: p.formulaVersionProposal.version,
            changeType: p.formulaVersionProposal.changeType as 'Major' | 'Minor',
            ...(p.formulaVersionProposal.reason ? { reason: p.formulaVersionProposal.reason } : {}),
            majorCriteria: p.formulaVersionProposal.majorCriteria,
            documentationOnly: p.formulaVersionProposal.documentationOnly,
            confirmNoRelease: p.formulaVersionProposal.confirmNoRelease,
            ...(p.formulaVersionProposal.changeId ? { changeId: p.formulaVersionProposal.changeId } : {}),
            proposedBy: p.formulaVersionProposal.proposedBy,
            proposedAt: p.formulaVersionProposal.proposedAt.toISOString(),
          },
        }
      : {}),
    reference,
    impactAssessments: p.impactAssessments.map(toImpactAssessment),
    ...gateReferenceDiffering(p.referenceSnapshots, reference),
  };
  // The Formulation Change Register is a view of the Change Control log (Round 5 question 11): its base columns must be applied before staleness is worked
  // out, because what the Final Approver's signature covers includes them and both sides have to hash the same content.
  if (project.registers[FORMULATION_CHANGE_VIEW_KEY]) {
    project.registers[FORMULATION_CHANGE_VIEW_KEY] = applyChangeView(FORMULATION_CHANGE_VIEW, project.registers[FORMULATION_CHANGE_VIEW_KEY], project);
  }
  return project;
}

const FORMULATION_CHANGE_VIEW_KEY = 'formulationChangeRegister';

// A signature records the hash of what its signer was shown. If what is there now no longer hashes to
// that, the signature is STALE: it still says who signed, and it no longer counts. Computed here, on every
// read, because the browser cannot compute a SHA-256 and the rule engine must read the same answer on
// both sides — `stale` rides on the data so `isRegisterClosed` agrees in the API guard and on the screen.
//
// A signature with no stored hash (recorded before this existed) is never marked stale: nothing was
// captured to compare with, and inventing a hash from today's content would claim the signer saw it.
function annotateStaleSignatures(p: ProjectWithAll, project: ProjectData): void {
  for (const closure of p.registerClosures) {
    const state = project.registerClosures[closureKey(closure.registerKey, closure.gateId)];
    if (!state) continue;
    const current = registerContentHashOf(project, closure.registerKey, closure.gateId);
    closure.signOffs.forEach((s, i) => {
      if (s.signedAt && s.contentHash && current && s.contentHash !== current && !registerContentStillStands(project, closure.registerKey, closure.gateId, s.contentHash)) state.signOffs[i].stale = true;
    });
  }
  for (const config of REGISTER_CONFIGS) {
    const columns = signatureColumns(config);
    if (columns.length === 0) continue;
    (project.registers[config.key] ?? []).forEach((row, index) => {
      for (const column of columns) {
        const keys = signatureFieldKeys(column.key);
        if (!row[keys.userId]) continue;
        const stored = row[keys.hash];
        const current = registerRowContentHashOf(project, config.key, index, column.key);
        const stale = typeof stored === 'string' && stored !== '' && !!current && stored !== current;
        if (stale) row[keys.stale] = true;
        // The derived "approved?" tick follows the signature only while the signature still counts.
        if (column.key === 'npSignOff') row.approvedByNp = stale ? NP_APPROVAL_PENDING : NP_APPROVAL_APPROVED;
      }
    });
  }
}
