import { assessmentAnchor, assessmentForTrigger } from '../config/assessments';
import type { GateRecord, NaAcknowledgement, NextAction, ProjectData, RegisterRow, RequirementItem } from '../types';
import { GATE_SIGNOFF_ROLES, NEXT_ACTION_TERMINAL_STATUSES, UNSTRUCTURED_PMS_CONDITIONS, familyUseAgeGroupList, isRegisterClosed, isSignedOff } from '../types';
import type { GateSignOffRole } from '../types';
import { COSTING_STATUS_NOT_APPLICABLE, GATES, REQUIREMENT_NOT_APPLICABLE } from '../config/gates';
import { GATE_PASSING_DECISIONS, PER_MARKET_GATES, findGateSignOff, gateSignOffMarkets, isGateSignOffSigned, isPerMarketGate } from '../config/gateSignOff';
import { gateActionStates, gateEvidenceSnapshot, snapshotChanges } from './gateSnapshot';
import { READINESS_WORKFLOW_ORDER } from '../config/readinessOrder';
import { gateRefGateIds } from './gateRefs';
import { acknowledgementState, isCriticalForAcknowledgement, type AcknowledgementSlot } from './readinessAck';
import { requirementNaAckSettled } from './requirementNaAck';
import { costingCarriedGaps, costingNotApplicableGaps, costingPlainProceedOk } from './commercialFeasibility';
import { untrackedDeferrals } from './requirementDeferral';
import { GENERAL_CAUTION_REGISTER, generalCautionBlockers } from './generalCaution';
import { restrictedCautionMatchesNotTakenUp } from './restrictedCaution';
import { assessmentMarkets, isPendingAnswer } from './changeControlAssessments';
export { gateRefGateIds } from './gateRefs';
import { isChangeOpen } from '../config/changeTriggers';
import { changesHoldingGate } from './changeTriage';
import {
  CLAIM_CATEGORIES_NEEDING_PERFORMANCE_EVIDENCE,
  EVIDENCE_BASIS_COLUMN,
  EVIDENCE_BASIS_NOT_PRODUCT_LEVEL,
  FINAL_SAFETY_NA,
  FINAL_SAFETY_PREGNANCY_ROW,
  FINAL_SAFETY_REGISTER,
  GATE4_DISPOSITION_OPTIONS,
  REGISTER_CONFIGS,
  SAFETY_COVERAGE_INDIVIDUAL,
  createEmptyRegisterRow,
  getRegisterConfig,
  type RegisterConfig,
} from '../config/registers';
import { closureStateAt, registerClosureRoles, requiredRegisterClosures } from './registerClosures';
import {
  CLAIM_CATEGORIES_NEEDING_REVIEW,
  CLAIM_REVIEWED_WORDING_COLUMN,
  CLAIM_REVIEW_COLUMNS,
  CLAIM_REVIEW_OUTCOMES_PASSING,
  CLAIM_TECHNICAL_REVIEW_COLUMNS,
  CLAIM_RISKS_NEEDING_REVIEW,
  CLAIM_WORDING_COLUMN,
  claimConditionsGaps,
  claimHasReviewableSubject,
  claimIsExcluded,
  claimLibraryReuseHolds,
  marketRestrictsClaims,
} from '../config/claimReview';
import {
  claimCoveredByLibrary,
  marketRequiresEnhancedSurveillance,
  rmCodesUnclassified,
  rmCodesWithRiskFlags,
} from '../config/referenceData';
import { VULNERABLE_REGISTER, expectedVulnerableGroups, groupOf, namesVulnerableGroup } from './vulnerableUsers';
import { bomWatchMatches } from './ingredientWatch';
import {
  RM_EVIDENCE_REGISTER,
  conditionallyAcceptedRmRows,
  hasUsableRmRow,
  isRmNotApproved,
  rmRowsInFormula,
  rmRowsNotInFormula,
  unresolvedRmRows,
} from './rmEvidence';
import {
  WATCHLIST_REGISTER,
  WATCHLIST_REGISTERS,
  watchlistConditionalRows,
  watchlistHardBlockers,
  watchlistRowInScope,
  watchlistRowsInScope,
} from './watchlistReview';
import { conditionalSafetyFindings, hardBlockingSafetyFindings } from './safetyFindings';
import { activeMarketTracks, currentMarketTracks, isMarketLaunched, onMarketTracks, overdueReviews } from './postLaunch';
import {
  POST_MARKET_TRENDS_REGISTER,
  capaFindingGaps,
  capaTriageGaps,
  isPerformanceFinding,
  openCriticalCapa,
  postMarketSignalsBringingReviewForward,
  trendRowGaps,
} from './postMarketReview';
import { impactHolds } from './impactAssessments';
import { pendingPreWork } from './preWork';
import { RELEASE_AUTHORISATION_REGISTER, marketsWithoutReleaseAuthorisation } from './releaseAuthorisation';
import { ARTWORK_REGISTER, RELEASED_LABEL_REGISTER, marketsWithoutApprovedArtwork, releasedLabelApprovalGaps } from './artworkApproval';
import { releasedLabelChangeGaps } from './artworkChangeLinks';
import { ARTWORK_CHECKLIST_REGISTER, artworkChecklistGaps } from './artworkChecklist';
import { decisionSubstitutes, noClaimsVerified, registerApplicable } from './registerApplicability';
import { evidenceRedoGateState } from './evidenceRedo';
import {
  CLAIMS_LEDGER,
  NEEDS_REGISTER,
  SEARCH_REGISTER,
  claimFinalGradeGapsAtTesting,
  claimFormulaGaps,
  claimLabelGaps,
  claimPreliminaryGradeGaps,
  needGradeGaps,
  searchCoverageGaps,
  searchRevisionGaps,
} from './evidenceStandard';
import { MARKET_PACK_REGISTER, marketPackComplianceGaps, marketPackIdentificationGaps, marketPackTrigger } from './marketPack';
import { DEVIATION_REGISTER, deviationsAwaitingReview, unresolvedBlockingDeviations, unresolvedCriticalDeviations } from './deviations';
import { PHASE_CONFIGS, PRODUCT_FORM_UNDER_EVALUATION } from '../config/phases';
import { artworkClaimBlockers, unconfirmedExemptionRows } from './claimEvidence';
import { isDoneStatus } from './doneStatus';
import { gate11ConditionalChanges, gate11HardBlockingChanges } from './changeImpact';
import { listMessage } from './messageList';
import { hasAffectedArea, isNoAffectedArea, isScaleUpPending, scaleUpListState } from './scaleUpAssessments';
import { pendingMarketAdditions } from './marketAdditions';
import { watchlistConclusionStale } from './registerDerived';
import {
  ASEAN_CHECKLIST_REGISTER,
  MARKET_DOSSIER_REGISTER,
  aseanChecklistIncomplete,
  marketLaunchHolds,
  marketRegulatorySummary,
  marketsWithoutChecklist,
  projectHasAseanMarket,
} from './marketDossier';
import {
  GATE_READINESS,
  PER_MARKET_ITEM_IDS,
  type ReadinessCheck,
  type ReadinessRequirement,
  type ReadinessSource,
  type ReadinessTier,
  type ReadinessTrigger,
  type RmEvidenceScope,
  type TriggerState,
} from '../config/gateReadiness';

// Progression rules (confirmed by the subject-matter team — see
// docs/rules/Business_Rules_Confirmation_EN.md, decisions B1-B4/C1):
//  - A gate is PASSED only when (B1): Stage status is Complete, a positive gate
//    decision (Proceed / Proceed with Conditions) is recorded, AND no blockers
//    remain — open next actions block a plain Proceed (they may stay open only
//    under Proceed with Conditions), and the Skincare-for-Two safety screen
//    hard-blocks Gate 07 when triggered (C1).
//  - Complete without a decision = Pending (not passed).
//  - A Gap prevents a normal Proceed decision (enforced in the gate flow UI).
//  - A phase is COMPLETE only when (B3): all its gates are passed, all key gate
//    checks are done or justified N/A, all 8 angles are covered or justified
//    N/A, next actions are closed (unless Proceed with Conditions), and all
//    three sign-off roles (Prepared / Reviewed / Approved) are signed.
//    Sign-off only becomes available once the other conditions are met.
//  - Gates unlock strictly in order: a gate opens only when every earlier gate
//    is passed and every earlier phase is complete.
//  - Backtrack (B4) reopens an earlier gate range for rework and invalidates
//    affected approvals, but never deletes: prior values are preserved in the
//    project's backtrackEvents audit log ("no silent corrections").

const PASSING_DECISIONS = ['Proceed', 'Proceed with Conditions'];

export function gateIndex(gateId: string): number {
  return GATES.findIndex((g) => g.id === gateId);
}

// ---------------------------------------------------------------------------
// Next actions (rule B2)
// ---------------------------------------------------------------------------

// "Open" = any action not in a terminal status (Closed / Cancelled) — rule F8.
export function openNextActions(project: ProjectData, gateId: string): NextAction[] {
  return project.nextActions.filter(
    (a) => a.gateId === gateId && !NEXT_ACTION_TERMINAL_STATUSES.includes(a.status),
  );
}

// ---------------------------------------------------------------------------
// Skincare for Two (rule C1)
// ---------------------------------------------------------------------------

// Auto-trigger: the confirmed maternal life-stage selections on the Gate 02
// target-user checklist. ("Infant 0+" alone is follow-up question F2.)
const SKINCARE_FOR_TWO_TRIGGERS = ['Pregnancy', 'Breastfeeding', 'Postpartum'];
// E1's infant pathway keys off this one option, separately from the three above.
const INFANT_TARGET_USER = 'Infant 0+';
// Round 4 question 25(c): the target-user option that asks a question rather than
// answering one — see the `infantContact` trigger.
const FAMILY_USE_TARGET_USER = 'Family use';
// Round 4 question 10 (2026-08-24, built 2026-08-29) split the sixteen mixed
// options into source / issue type / resulting action, which is what lets this
// limb be expressed properly at last. The answer's own PV/PMS mapping is:
// "Adverse event or PV signal · PMS trend · Complaint WITH A SAFETY COMPONENT ·
// consumer, HCP or social-media feedback TAGGED AS a potential safety issue."
//
// All four of those are now one condition, because with a separate issue-type
// list they are the same statement: an issue type of "Safety or adverse event".
// The old flat list could not say "complaint with a safety component" at all — it
// counted every complaint, which is why this limb used to over-fire.
const PV_PMS_SAFETY_ISSUE = 'Safety or adverse event';
// B5's register (VULNERABLE_REGISTER, imported from vulnerableUsers.ts) — a row
// naming a group means a vulnerable-user population was assessed.

// Round 4 question 4's enhanced-surveillance conditions that read the Gate 02
// target-user list, in the answer's own words: infant or young child · pregnancy,
// breastfeeding or postpartum · intimate use · sensitive, eczema-prone or
// compromised skin. `Dry skin` is deliberately absent — question 25(b) says dry
// skin alone is not a vulnerable group, and the two were split for that reason.
const ENHANCED_PMS_TARGET_USERS = [
  'Infant 0+',
  'Child 2+',
  'Child 3+',
  'Pregnancy',
  'Breastfeeding',
  'Postpartum',
  'Intimate area',
  'Sensitive skin',
  'Eczema-prone or compromised skin',
];

// "Eye-area product or product with foreseeable eye exposure" — the target-area
// half. Foreseeable exposure beyond the eye area itself has no data source.
const ENHANCED_PMS_TARGET_AREAS = ['Eyes'];

// Round 4 question 15: the issue types that make product-performance feedback
// mandatory — "a formula, packaging or quality issue affects performance", plus
// the performance and claim-performance ones named directly.
// 'Product optimisation opportunity' added 2026-10-04 (SME rule audit D): question
// 15 names "product optimisation is proposed", and question 10 makes it an issue
// type as well as an action. 'Claim or communication question' stays although
// question 10 says only a claim question "concerning actual performance" counts —
// nothing records what a claim question concerns, so the broad reading is kept
// rather than missing a performance one [ASSUMPTION: R5-Q45].
// Round 5 question 22(b)(iii) removed 'Claim or communication question' from this list: "a routine wording query can be handled without advancing the whole
// review schedule" — a question about actual performance is a post-market record of the kind Performance or efficacy question, which does fire it below.
const PERFORMANCE_ISSUE_TYPES = [
  'Product performance',
  'Packaging issue',
  'Formula issue',
  'Quality issue',
  'Product optimisation opportunity',
];

// Question 13: "A review must occur earlier if a significant adverse event,
// complaint trend, regulatory request or quality signal arises." Read as: an
// adverse-event or quality issue, or feedback from a regulator. A complaint TREND
// has no record to read yet [ASSUMPTION: R5-Q45].
// Round 5 question 22(b)(i): only a SIGNIFICANT event, a MATERIAL quality signal, a regulator request or a MEANINGFUL trend brings it forward, and "every
// minor query need not start a full review". So a ticked Quality issue no longer does by itself — a quality signal counts through a post-market record that
// is significant or escalated (postMarketSignalsBringingReviewForward). A ticked safety or adverse-event issue still does: nothing in a tick says it is
// minor, and urgent safety triage must not wait [ASSUMPTION: R6-Q30].
const EARLY_REVIEW_ISSUE_TYPES = ['Safety or adverse event'];
const EARLY_REVIEW_SOURCES = ['Regulator'];

// Today, as 'YYYY-MM-DD'. The one place the engine reads a clock — the review
// SCHEDULE is a function of dates, so "is a milestone due" cannot be answered
// without one. `overdueReviews` still takes `asOf` as a parameter so it stays a
// pure, testable function; only the trigger supplies the real day.
function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function skincareForTwoTriggers(project: ProjectData): string[] {
  const targetUsers = project.checklists['targetUsers'] ?? [];
  return targetUsers
    .filter((item) => item.selected && SKINCARE_FOR_TWO_TRIGGERS.includes(item.label))
    .map((item) => item.label);
}

export function isSkincareForTwoTriggered(project: ProjectData): boolean {
  return skincareForTwoTriggers(project).length > 0;
}

// The foreseeable-contact question (Round 5 question 1(d)) is asked only while NO maternal or infant target user is ticked: a tick is
// already a person's answer that such contact is intended. Takes labels so the Target Users card can ask it of its unsaved draft.
export function foreseeableContactAsked(selectedTargetUsers: readonly string[]): boolean {
  return !selectedTargetUsers.some((u) => SKINCARE_FOR_TWO_TRIGGERS.includes(u) || u === INFANT_TARGET_USER);
}

// The written reason that no maternal or infant contact is reasonably foreseeable, and the person who confirmed it (project owner,
// 2026-11-09, same shape as Administrative-only [ASSUMPTION: R6-Q5]). Blank, or only whitespace, is neither: a reason nobody has
// confirmed is a claim, not a recorded exclusion, so it does not switch the pathways off.
export function foreseeableContactExcluded(project: ProjectData): boolean {
  return (
    (project.assessments.foreseeableContactRationale ?? '').trim() !== '' &&
    (project.assessments.foreseeableContactConfirmedBy ?? '').trim() !== ''
  );
}

// Round 4 question 11: exempt from competitor/benchmark review only when "confirmed as administrative-only" by an authorised reviewer.
// Three things must all be recorded: the answer Yes, the reason the reviewer is confirming (that nothing in the SME's second list
// changes), and the person who confirmed it.
export function administrativeOnlyConfirmed(project: ProjectData): boolean {
  const a = project.assessments;
  return (
    (a.administrativeOnly ?? '').trim() === 'Yes' &&
    (a.administrativeOnlyRationale ?? '').trim() !== '' &&
    (a.administrativeOnlyConfirmedBy ?? '').trim() !== ''
  );
}

// A Key Gate Check row that the project's own recorded answers make not applicable (project owner, 2026-11-09). The Gate 03 row
// "Concept direction and benchmark/competitor review recorded" carries the competitor/benchmark review that Round 4 question 11
// exempts from a confirmed administrative-only change. Before this the exemption only freed the item that names the review
// (sg03-benchmark) while "Product concept" still demanded the very same row, so the review had to be ticked as done on a project that
// is exempt from it, and the Assessment that decides it sits far from the row, so nobody saw the two were linked. While the
// exemption stands the row is not required and not editable, and every reader of it (readiness items, the phase key-check
// count, the API) treats it as satisfied. Withdrawing the confirmation brings it back exactly as it was left.
// Returns the reason to show, or undefined when the row applies normally. Our reading that the concept-direction half of this row
// is exempt with it is [ASSUMPTION: R6-Q5]: the SME exempted only the competitor/benchmark review.
export const BENCHMARK_GATE_CHECK = { gate: '03', check: 'Concept direction and benchmark/competitor review recorded' } as const;
export function gateCheckExemption(project: ProjectData, gate: string, check: string): string | undefined {
  if (gate !== BENCHMARK_GATE_CHECK.gate || check !== BENCHMARK_GATE_CHECK.check) return undefined;
  if (!administrativeOnlyConfirmed(project)) return undefined;
  return `Not required: confirmed administrative-only by ${(project.assessments.administrativeOnlyConfirmedBy ?? '').trim()} (Administrative-only change, above)`;
}

export function foreseeableContactAskedFor(project: ProjectData): boolean {
  return foreseeableContactAsked((project.checklists['targetUsers'] ?? []).filter((i) => i.selected).map((i) => i.label));
}

// Requirement sections (Phase 3 config keys) that must be fully Completed
// before Gate 07 can pass once Skincare for Two is triggered. Maternal safety
// AND infant-contact assessment are both mandatory.
const SKINCARE_FOR_TWO_SECTIONS: { key: string; title: string; trigger?: string[] }[] = [
  { key: 'skincareForTwo', title: 'Skincare for Two - Mandatory Safety Checks' },
  { key: 'infantSafety', title: 'Compartment 3 - Infant / Baby-Contact Safety' },
  { key: 'pregnancySafety', title: 'Compartment 1 - Pregnancy Safety', trigger: ['Pregnancy'] },
  { key: 'breastfeedingSafety', title: 'Compartment 2 - Breastfeeding Safety', trigger: ['Breastfeeding', 'Postpartum'] },
];

// Titles of the mandatory safety sections that are not yet fully Completed.
export function skincareForTwoIncompleteSections(project: ProjectData): string[] {
  const triggers = skincareForTwoTriggers(project);
  if (triggers.length === 0) return [];
  return SKINCARE_FOR_TWO_SECTIONS.filter((section) => {
    if (section.trigger && !section.trigger.some((t) => triggers.includes(t))) return false;
    const rows = project.requirements[section.key] ?? [];
    return rows.some((r) => !isDoneStatus(r.status));
  }).map((s) => s.title);
}

// ---------------------------------------------------------------------------
// Gate readiness — mandatory evidence per gate (rule F1 / C7)
// ---------------------------------------------------------------------------

// Which of the three states does a named trigger hold for this project?
// (Round 4 question 7, option (b) — see `TriggerState` in config/gateReadiness.ts.)
//
// Of the ten triggers below, exactly THREE can return `notAssessed` today:
//   - `microbiologicallySusceptible` — its field is empty until a person picks one
//     of five values, so empty IS "not yet assessed". The one case question 7
//     names outright, and the shape the other seven should copy;
//   - `openChangeControl` and `humanStudyPlanned` — explicit Yes/No/Pending fields
//     from questions 8 and 9.
// The other SEVEN are inferred from a checklist, a register or `identity.markets`,
// where an empty source is indistinguishable from a considered no; they are listed
// in `TRIGGERS_WITHOUT_UNASSESSED_STATE` and keep two-state behaviour until R5-Q5
// answers. That is a disclosed shortfall, not an oversight.
//
// Question 12 supplies a trigger for `sg09-scaleup`, which has none at all today,
// rather than a third state for an existing one.
// A trigger that can only answer yes-or-no. Every call site is a trigger listed in
// `TRIGGERS_WITHOUT_UNASSESSED_STATE`, so the shortfall is visible in the code
// rather than only in a doc — `return twoState(…)` reads as "this one cannot tell
// an empty source from a considered no yet".
const twoState = (applies: boolean): TriggerState => (applies ? 'applies' : 'doesNotApply');

// Exported since 2026-08-29 so a screen can ask the same question the engine asks
// — the Post-Launch Review card needs to know whether this product is under
// enhanced surveillance, and re-deriving question 4's ten conditions there would
// be a second copy of the rule.
// A person's Yes/No answer, its reason and the person who confirmed it. A No counts only with both: "no" is a claim that something
// does not apply, and an unexplained or unconfirmed one is what these questions exist to stop (project owner, 2026-11-06, and the
// confirmer 2026-11-09 so it matches Administrative-only [ASSUMPTION: R6-Q5]). A Yes needs neither — it only switches a pathway on.
export function personAnswer(answer?: string, rationale?: string, confirmedBy?: string): 'yes' | 'no' | 'open' {
  const a = (answer ?? '').trim();
  if (a === 'Yes') return 'yes';
  if (a === 'No' && (rationale ?? '').trim() !== '' && (confirmedBy ?? '').trim() !== '') return 'no';
  return 'open';
}

export function evaluateTrigger(project: ProjectData, trigger: ReadinessTrigger): TriggerState {
  switch (trigger) {
    case 'skincareForTwo': {
      if (isSkincareForTwoTriggered(project)) return 'applies';
      // Only an infant is ticked: the target users themselves say no maternal contact is intended, and the question is not asked.
      if (!foreseeableContactAskedFor(project)) return 'doesNotApply';
      // No maternal or infant user is ticked. Round 5 question 1(d): an exclusion "must consider intended and reasonably foreseeable
      // contact, not only marketing ticks" — so it is a person's written reason that settles it, never the absence of a tick. There is
      // no Yes: foreseeable contact is recorded by ticking the user. One reason covers both pathways [ASSUMPTION: R6-Q5].
      return foreseeableContactExcluded(project) ? 'doesNotApply' : 'notAssessed';
    }

    // E1's third line, "Infant-only products should trigger the Infant/Baby Safety
    // pathway instead". Deliberately independent of skincareForTwo: a maternal
    // project already reaches the same section through
    // skincareForTwoIncompleteSections, while an infant-only one reached nothing.
    // E2: the built-in ASEAN checklist applies only where an ASEAN market is sold
    // into. Everything else is covered by the per-market register instead.
    // A3, Gate 12, first limb only: a change control record IS open. The second
    // limb — "or should be opened because of the post-market finding" — is a
    // judgement no rule can make, and dropping it silently is the mistake CLAUDE.md
    // names, so the item carries a coverageNote saying which half is checked.
    // ✅ Round 4 question 8 (2026-08-24) closed the "or should be opened" half by
    // recording the judgement instead of inferring it. Two independent limbs now:
    // an OPEN record (the machine-readable half, unchanged), or a reviewer having
    // answered Yes. `Pending assessment` — and no answer at all — is the third
    // state, which blocks rather than passing.
    case 'openChangeControl': {
      // One assessment per post-market finding (Round 5 question 2(a), 2026-11-05). A finding still Pending — or never
      // answered — dominates everything else: "must block closure of the post-market finding" cannot be satisfied by some OTHER
      // finding having a record open. An empty list is not "nothing to assess" — a review that found nothing records one entry
      // answered No — and "an existing open CHG record does not waive assessment of a new finding", so an open record does not
      // stand in for that entry either. Only then does an open record, or a Yes, make the item apply.
      const entries = project.changeControlAssessments ?? [];
      if (entries.length === 0 || entries.some((e) => isPendingAnswer(e))) return 'notAssessed';
      const recordOpen = project.changes.some(
        (c) => (!c.projectId || c.projectId === project.identity.id) && isChangeOpen(c.status),
      );
      if (recordOpen || entries.some((e) => (e.answer ?? '').trim() === 'Yes')) return 'applies';
      return 'doesNotApply';
    }

    // A3, Gate 12: three of seven limbs. The Post-Market Sources checklist carries
    // the safety-signal and complaint-trend limbs; B5's Vulnerable-User Assessment
    // carries the vulnerable-population one. An OR-trigger can be wired limb by
    // limb and stay correct — it just catches fewer cases until the rest arrive.
    // Round 4 question 4 (2026-08-24) reshaped this from A3's seven limbs into
    // fourteen, and — more importantly — changed what the trigger is FOR. "MBc360
    // requires a BASELINE post-market surveillance review for every marketed
    // product"; this Conditional trigger is about the ENHANCED one. The baseline
    // is its own unconditional item (`sg12-pms-baseline`), so nothing here decides
    // whether a review happens at all, only whether it must be the enhanced kind.
    //
    // Ten of the fourteen conditions are readable today, in the answer's order:
    //   infant / young child           -> targetUsers, and the family-use answer
    //   pregnancy / breastfeeding /
    //     postpartum                   -> targetUsers
    //   intimate use                   -> targetUsers
    //   eye area                       -> targetArea
    //   sensitive / eczema-prone /
    //     compromised skin             -> targetUsers (both split options)
    //   medically vulnerable           -> the Vulnerable-User Assessment register
    //   high-risk or therapeutic-
    //     adjacent claim               -> the claim ledger's own risk/category
    //   safety signal / adverse event /
    //     significant complaint trend  -> the new issue-type checklist
    //   market-specific vigilance      -> the Regulatory market profile's
    //                                     `enhancedSurveillance` flag, which is
    //                                     exactly the "configurable market profile"
    //                                     the answer asks for instead of a
    //                                     hard-coded country list
    // Four are not: "new or unusual active ingredient", "recurring quality or
    // performance issue" and "requirement in an approved surveillance plan" have
    // no controlled data source, so the item discloses them in its coverageNote.
    case 'pvPmsRequired': {
      const users = selectedChecklistLabels(project, 'targetUsers');
      const areas = selectedChecklistLabels(project, 'targetArea');
      const issues = selectedChecklistLabels(project, 'postMarketIssueType');
      const familyGroups = users.includes(FAMILY_USE_TARGET_USER)
        ? familyUseAgeGroupList(project.assessments)
        : [];
      const vulnerableUser = [...users, ...familyGroups].some((u) => ENHANCED_PMS_TARGET_USERS.includes(u));
      if (vulnerableUser) return 'applies';
      if (areas.some((a) => ENHANCED_PMS_TARGET_AREAS.includes(a))) return 'applies';
      if (issues.includes(PV_PMS_SAFETY_ISSUE)) return 'applies';
      // A row that NAMES a vulnerable group (Q4: "a medically vulnerable
      // population"). Fixed 2026-10-04: this used to count any row, including the
      // "No vulnerable-user group identified" row Gate 2 requires of an ordinary
      // product, so every project was put on enhanced surveillance.
      if ((project.registers[VULNERABLE_REGISTER] ?? []).some(namesVulnerableGroup)) return 'applies';
      if ((project.registers['claimEvidenceTraceability'] ?? []).some(claimNeedsReview)) return 'applies';
      if (marketRequiresEnhancedSurveillance(project.identity.markets, project.reference.marketProfiles)) {
        return 'applies';
      }
      // None of the conditions the application CAN read applies. Round 5 question 1(d): "Enhanced-surveillance N/A must assess all
      // applicable triggers, including those not yet structured in the app" — new or unusual active ingredient, recurring quality or
      // performance issue, a requirement in an approved surveillance plan. A person answers for those; silence is not a pass.
      // Four questions, one per condition, each with its reason when the answer is No.
      const unstructured = UNSTRUCTURED_PMS_CONDITIONS.map((c) =>
        personAnswer(project.assessments[c.answer], project.assessments[c.rationale], project.assessments[c.confirmer]),
      );
      if (unstructured.includes('yes')) return 'applies';
      return unstructured.every((u) => u === 'no') ? 'doesNotApply' : 'notAssessed';
    }

    // Round 4 question 36(a), 2026-08-29. 'Cosmetic' joined the category list, but
    // with the exemption the answer attaches to it: "a purely ingredient-level
    // statement may rely on ingredient evidence only where clearly presented as an
    // ingredient statement". So a claim in a triggering category is skipped when
    // its recorded evidence basis says it does not rest on the finished product —
    // a declared position, not an inference from wording.
    case 'claimNeedsPerformanceEvidence':
      return twoState(
        (project.registers['claimEvidenceTraceability'] ?? []).some((c) => {
          if (!CLAIM_CATEGORIES_NEEDING_PERFORMANCE_EVIDENCE.includes(String(c.claimCategory ?? '').trim())) {
            return false;
          }
          // Round 5 question 28(a): "A claimed finished-product effect cannot be exempted merely by selecting ingredient-level evidence" — the exemption also
          // needs the claim's own statement that it claims no effect of the finished product. [ASSUMPTION: R6-Q36]
          const exempt = EVIDENCE_BASIS_NOT_PRODUCT_LEVEL.includes(String(c[EVIDENCE_BASIS_COLUMN] ?? '').trim()) && String(c.claimsProductEffect ?? '').trim() === 'No';
          return !exempt;
        }),
      );

    case 'aseanMarket':
      return twoState(projectHasAseanMarket(project));

    // Two routes in, since Round 4 question 25(c) (2026-08-29). Selecting
    // `Infant 0+` outright is the first and always has been. The second is
    // `Family use`, which "does not automatically mean a vulnerable population,
    // but must prompt confirmation of the actual age groups included; if infants
    // or young children are included, the relevant pathway activates".
    //
    // That second route is what gives this trigger a real `notAssessed` state: a
    // family product whose age groups nobody has confirmed is not a product
    // without infants, it is a product nobody has asked about. Before this, an
    // unanswered family-use project silently skipped the whole infant pathway.
    case 'infantContact': {
      const selected = (project.checklists['targetUsers'] ?? []).filter((i) => i.selected).map((i) => i.label);
      if (selected.includes(INFANT_TARGET_USER)) return 'applies';
      // Where a maternal user is ticked the question is not asked, so only the ticks and the family-use age groups speak.
      const asked = foreseeableContactAsked(selected);
      // What the target users and age groups say on their own...
      let fromTicks: TriggerState;
      if (!selected.includes(FAMILY_USE_TARGET_USER)) fromTicks = 'doesNotApply';
      else {
        const groups = familyUseAgeGroupList(project.assessments);
        fromTicks = groups.length === 0 ? 'notAssessed' : groups.includes(INFANT_TARGET_USER) ? 'applies' : 'doesNotApply';
      }
      if (fromTicks !== 'doesNotApply') return fromTicks;
      if (!asked) return 'doesNotApply';
      // ...is not enough to exclude: a person writes why no foreseeable contact is reasonably expected.
      return foreseeableContactExcluded(project) ? 'doesNotApply' : 'notAssessed';
    }

    // A3: mandatory "before ANY study involving human participants". Study
    // Protocol Setup is `mode: 'fixed'`, so its rows are seeded — the signal is
    // a row someone has actually filled a planned value into, never row count,
    // which would be true from creation.
    //
    // ✅ Round 4 question 9 (2026-08-24) keeps that reasoning but adds the explicit
    // field we offered as the alternative. A started Study Protocol still counts —
    // "Creating a Study Protocol automatically sets the answer to Yes" — so it
    // remains one input rather than the whole trigger, and it is checked FIRST so a
    // stale 'No' can never mask a protocol somebody has begun filling in.
    //
    // `Undecided` is `notAssessed`, which is what makes it "prevent Gate 8 from
    // closing": Gate 8's `sg08-human-study` is Conditional, and a Conditional item
    // whose trigger is unassessed blocks.
    case 'humanStudyPlanned': {
      const protocolStarted = (project.registers['studyProtocolSetup'] ?? []).some(
        (r) => String(r.plannedValue ?? '').trim() !== '',
      );
      if (protocolStarted) return 'applies';
      const answer = project.assessments.humanStudyPlanned?.trim() ?? '';
      if (answer === '' || answer === 'Undecided') return 'notAssessed';
      return answer === 'Yes' ? 'applies' : 'doesNotApply';
    }

    // A3, Gates 5 and 9. Only 'Susceptible' triggers; the other four values are
    // the N/A route the team allowed, and each already demands a rationale
    // before it can be saved.
    //
    // ✅ FIXED 2026-08-24. This is the case Round 4 question 7 names outright: "A
    // formula with no microbiological-susceptibility assessment must not
    // automatically bypass preservative-strategy or preservative-efficacy
    // requirements." An unset property used to return false, so `sg05-preservative`
    // and `sg09-pet` auto-passed on every project nobody had classified — "not yet
    // assessed" read as "assessed and does not apply", exactly what option (b)
    // rejects. Empty now means what it says.
    //
    // The other four values ARE the assessed-and-does-not-apply answer, and each
    // already demands a rationale before it can be saved, so no second field is
    // needed to tell "anhydrous" from "nobody looked".
    case 'microbiologicallySusceptible': {
      const susceptibility = project.formulaProperties.microSusceptibility?.trim() ?? '';
      if (susceptibility === '') return 'notAssessed';
      if (susceptibility === 'Susceptible') return 'applies';
      // Round 5 question 1(d): "An anhydrous formula needs a documented microbiological-risk conclusion before a
      // preservative/PET waiver." The conclusion is the rationale on Formula Properties. The screen already asks for it; the rule
      // did not, so a direct call could record Anhydrous with nothing behind it and the waiver passed.
      if (susceptibility === 'Anhydrous' && !(project.formulaProperties.microRationale?.trim() ?? '')) return 'notAssessed';
      return 'doesNotApply';
    }

    // A3: "new product, claim extension, repositioning project,
    // customer/distributor-led request, or where a benchmark/reference product
    // is named. Not mandatory for a purely administrative change." Three
    // independent limbs, any one of which fires.
    //
    // ✅ Round 4 question 11 (2026-08-24) replaced the exemption test. Which project
    // natures counted as administrative used to be our reading; the answer is that
    // NONE of the six is automatically administrative, so the exemption now needs
    // two things recorded rather than inferred — the classification, AND its
    // confirmation by an authorised reviewer. Unconfirmed means not exempt, which
    // is the safe direction: an unclassified project gets the competitor review.
    //
    // The first two limbs read gate-01 CHECKLIST sections (2026-08-10, moved off
    // two single-valued identity fields — see config/phases.ts). Both use
    // `selected`, matching skincareForTwoTriggers above; ChecklistSection sets
    // status Y from the same tick, so the two signals move together.
    // C1: three of its seven conditions, the ones reading B7's per-claim
    // classification. The other four have no data source — they are listed on the
    // item itself (coverageNote) so a green tick never claims more than it checked.
    case 'claimNeedsRegulatoryReview': {
      const claims = project.registers['claimEvidenceTraceability'] ?? [];
      // Every condition below now lives in `claimReviewableInProject`, which the
      // readiness check reads too — before 2026-10-04 the library and market
      // conditions fired the trigger without putting any claim into the set the
      // check reviewed, so the item satisfied itself (SME rule audit B20). The
      // per-condition notes below are kept as the record of why each limb exists.
      if (claims.some((c) => claimReviewableInProject(c, project))) return 'applies';
      // C1's per-claim conditions: category, risk, or wording reworded since its
      // last review.
      // C1's FIRST condition, evaluable since 2026-08-30 (question 28): "wording is
      // not in the approved Claims Library". A claim counts as covered only by a
      // link to an entry that is currently Approved — a Proposed entry has not been
      // through the two-party gate, and a Withdrawn one is exactly what question
      // 28(5) says must "flag affected material for re-review".
      //
      // Evaluated only once at least one claim exists, for the same reason the
      // market condition below is: with no claims declared there is nothing for a
      // library to cover.
      // C1's sixth condition — "the market imposes a specific restriction" — became
      // evaluable with question 4's market profile (2026-08-24). It is a property of
      // the PROJECT's markets, not of one claim, so it can only make the review
      // required once at least one claim has been declared: with no claims there is
      // nothing for a restriction to apply to.
      return 'doesNotApply';
    }

    case 'newOrRepositionedProject': {
      const natures = selectedChecklistLabels(project, 'projectNature');
      const origins = selectedChecklistLabels(project, 'requestOrigin');
      const benchmark = (project.requirements['projectRequirements'] ?? []).find(
        (r) => r.requirement === 'Benchmark or reference product',
      );
      // A3's own three limbs, unchanged: a development/change type is recorded, the
      // request came from a customer or distributor, or a benchmark is named.
      const limbFires =
        natures.length > 0 || origins.some((o) => CUSTOMER_LED_ORIGINS.includes(o)) || !!benchmark?.notes?.trim();
      // No development / change type, no customer-led request and no benchmark named: nothing has been RECORDED, which is not the
      // same as nothing applying. Round 5 question 1(d): "Missing development/change data cannot justify N/A for competitor
      // review." So it is not-yet-assessed and blocks, where it used to pass on its own — unless the change has been confirmed
      // administrative-only by a named person, which is a recorded answer.
      if (!limbFires) {
        return administrativeOnlyConfirmed(project) ? 'doesNotApply' : 'notAssessed';
      }
      // Question 11's exemption, which is now the only way out: confirmed
      // administrative-only, by a named reviewer. Anything less and the review
      // applies — including "Yes" with nobody's name against it.
      return administrativeOnlyConfirmed(project) ? 'doesNotApply' : 'applies';
    }

    // Question 12 (2026-08-24), Gate 9. `sg09-scaleup` had NO trigger at all — it
    // was one of the three Conditional items that could never block — so this is a
    // new trigger rather than a third state for an existing one.
    //
    // A Major formula change counts on its own: "A formula change classified Major
    // also counts as a major reformulation for the Gate 9 scale-up trigger."
    // ⚠️ TWO of the answer's three limbs are here. The third is a list of EIGHTEEN
    // affected areas that also trigger scale-up or pilot review — manufacturing
    // site · equipment type or scale · batch size · order of addition · mixing
    // speed or time · homogenisation · heating or cooling profile · maximum
    // temperature · hold time · pre-processing · transfer method · filling method
    // · water quality · process aid · packaging/filling interface, and more.
    //
    // Round 5 question 7 (answered 2026-11-05): the eighteen areas are DATA now — an assessment entry picks its area from them — and the
    // assessment is a list. What switches it on:
    //   - "New development" in either primary or secondary scope, or a Major reformulation (question 7(b));
    //   - a plain reformulation too: "other reformulations still require a documented risk screen and pilot/scale-up work if the change
    //     can affect manufacture or performance", so the screen (at least the reviewed "no affected area" entry) has to exist;
    //   - any affected area picked on an entry: "area selection triggers assessment" (7(a)), whatever the project's type.
    // Otherwise an empty list is not-yet-assessed, and a list that holds only the reviewed "no affected area / no scale-up activity
    // required" record means it does not apply. The change type is "a trigger, not the only evidence used" (7(b)), which is why a
    // project of any other type that has an area picked is switched on too. [ASSUMPTION: R6-Q13]
    // (R5-Q48, "what is a new formula", is answered by 7(b): New development in either scope, [ASSUMPTION: R5-Q48] kept so the sweep
    // sees the answered question referenced.)
    case 'scaleUpRiskIdentified': {
      // `formulaVersionHistory` holds every version EXCEPT the current one (the server's mapper leaves it out), so a Major change that IS the
      // current version is read from `currentFormulaVersionRecord`. The first version (F1.0) revises nothing and is not a change. (Found
      // 2026-12-07: reading the history alone meant the trigger never fired for a project standing on a Major version.)
      const current = project.currentFormulaVersionRecord;
      const majorChange =
        project.formulaVersionHistory.some((v) => v.changeType === 'Major') ||
        (!!current && current.previousVersion !== '' && current.changeType === 'Major');
      if (majorChange) return 'applies';
      const natures = selectedChecklistLabels(project, 'projectNature');
      if (natures.includes('New development') || natures.includes('Reformulation')) return 'applies';
      if (hasAffectedArea(project)) return 'applies';
      const list = project.scaleUpAssessments ?? [];
      // Nothing recorded, or the "nothing affected" record is itself still Pending: not assessed.
      if (list.length === 0 || list.some((e) => isNoAffectedArea(e) && isScaleUpPending(e))) return 'notAssessed';
      return 'doesNotApply';
    }

    // Round 4 question 17, Gate 4. Reads the company Raw Material Risk Overlay
    // against the materials this project uses, and is one of the few triggers that
    // expresses all three of question 7's states from real data:
    //
    //   applies       at least one material carries a risk classification
    //   notAssessed   at least one material has NO overlay entry, or the project
    //                 has recorded no materials at all
    //   doesNotApply  every material is classified, none carries a flag
    //
    // Note the order: a flagged material wins over an unclassified one. Both
    // outcomes block, and "there IS an allergen risk here" is the more useful thing
    // to tell the reader than "one other material is unclassified".
    //
    // The empty case deliberately resolves to `notAssessed`, not `doesNotApply`. A
    // project with no materials entered has assessed nothing, and auto-satisfying
    // the item there would be exactly the vacuous pass sweep S2 exists to catch —
    // this is Gate 4, the gate at which materials get screened in the first place.
    case 'rmRiskFlagged': {
      const rmCodes = projectRmCodes(project);
      if (rmCodes.length === 0) return 'notAssessed';
      if (rmCodesWithRiskFlags(rmCodes, project.reference.rmRisk).length > 0) return 'applies';
      return rmCodesUnclassified(rmCodes, project.reference.rmRisk).length > 0 ? 'notAssessed' : 'doesNotApply';
    }

    // Round 4 question 36(b), Gate 5: is this project "specifically designated as
    // commercially dependent on a defined cost or margin"? The answer's own next
    // sentence names where that is recorded — "where that commercial requirement
    // is a Must" — and question 21 gives every Phase 1 requirement row exactly
    // that priority, so the designation needed no field of its own.
    //
    // All three of question 7's states come from real data here: a priority is
    // recorded (Must, or one of the other two), the row is dispositioned N/A
    // (assessed as not applicable to this project), or nobody has prioritised it
    // yet — which blocks, because an unprioritised commercial boundary is the one
    // case where "we did not look" must not read as "it does not matter".
    // Round 4 question 4: the baseline review applies to a MARKETED product.
    // Three states from real data — launched somewhere · Gate 11 approved a launch
    // but nobody has recorded the actual commercial date · nothing approved yet.
    // The middle one is the case question 14 exists to separate: an approval is
    // permission to sell, not selling.
    case 'productMarketed': {
      // F4: on sale in any version counts; an approval waiting for a launch date is
      // read on the current version's tracks.
      if (onMarketTracks(project).length > 0) return 'applies';
      // "Approved but not launched" means exactly that: a track that HAS an actual launch date (and was then withdrawn) keeps its approval but is
      // not waiting for a launch, so it must not read as not-yet-assessed (it used to block Gate 12 for good on a product withdrawn from its only market).
      const approved = currentMarketTracks(project).some((t) => t.launchApproval === 'Approved' && !isMarketLaunched(t));
      return approved ? 'notAssessed' : 'doesNotApply';
    }

    // Round 4 questions 13 and 15: "mandatory once the applicable post-launch
    // review milestone is reached OR a relevant signal occurs". Both limbs, and
    // the signal limb reads the same issue-type list the PV/PMS trigger does.
    case 'postLaunchReviewDue': {
      if (onMarketTracks(project).length === 0) return 'doesNotApply';
      const issues = selectedChecklistLabels(project, 'postMarketIssueType');
      const sources = selectedChecklistLabels(project, 'postMarketSources');
      if (issues.some((i) => EARLY_REVIEW_ISSUE_TYPES.includes(i))) return 'applies';
      if (postMarketSignalsBringingReviewForward(project).length > 0) return 'applies';
      if (sources.some((src) => EARLY_REVIEW_SOURCES.includes(src))) return 'applies';
      // The 1-month milestone exists only for an enhanced-surveillance product; this
      // passed `enhanced: false`, so that milestone never made the trigger fire
      // (SME rule audit D, 2026-10-04). Same derivation as postLaunchReviewsRecorded.
      const due = overdueReviews(project, {
        enhanced: evaluateTrigger(project, 'pvPmsRequired') === 'applies',
        asOf: todayIso(),
        profiles: project.reference.marketProfiles,
      });
      return due.length > 0 ? 'applies' : 'doesNotApply';
    }

    // Round 4 question 15's five conditions for product-performance feedback,
    // in the answer's order. Four read the post-market lists that question 10
    // split apart; the first reads the review schedule.
    // Round 5 question 30: three states. A market whose profile says nothing is UNASSESSED ("Blank is unassessed"), not "no requirements".
    case 'marketPackRequirements':
      return marketPackTrigger(project);

    case 'productFormUnderEvaluation':
      return selectedChecklistLabels(project, 'productType').includes(PRODUCT_FORM_UNDER_EVALUATION)
        ? 'applies'
        : 'doesNotApply';

    case 'productPerformanceFeedback': {
      const issues = selectedChecklistLabels(project, 'postMarketIssueType');
      const actions = selectedChecklistLabels(project, 'postMarketAction');
      if (issues.some((i) => PERFORMANCE_ISSUE_TYPES.includes(i))) return 'applies';
      if (project.capa.some(isPerformanceFinding)) return 'applies';
      if (actions.includes('Product optimisation')) return 'applies';
      if (onMarketTracks(project).length === 0) return 'doesNotApply';
      // The 1-month milestone exists only for an enhanced-surveillance product; this
      // passed `enhanced: false`, so that milestone never made the trigger fire
      // (SME rule audit D, 2026-10-04). Same derivation as postLaunchReviewsRecorded.
      const due = overdueReviews(project, {
        enhanced: evaluateTrigger(project, 'pvPmsRequired') === 'applies',
        asOf: todayIso(),
        profiles: project.reference.marketProfiles,
      });
      return due.length > 0 ? 'applies' : 'doesNotApply';
    }

    case 'commercialRequirementIsMust': {
      const row = (project.requirements[PHASE1_REQUIREMENTS_SECTION] ?? []).find(
        (r) => r.requirement === COMMERCIAL_BOUNDARY_REQUIREMENT,
      );
      if (!row) return 'notAssessed';
      if (row.status === REQUIREMENT_NOT_APPLICABLE) return 'doesNotApply';
      const priority = row.priority?.trim() ?? '';
      if (priority === '') return 'notAssessed';
      return priority === 'Must' ? 'applies' : 'doesNotApply';
    }
  }
}

// The Phase 1 (B6) requirements section and the one row question 36(b) reads.
// Named constants rather than inline strings: `verify:readiness` sweep S1 checks
// config references, not engine ones, so a typo here would be silent.
const PHASE1_REQUIREMENTS_SECTION = 'projectRequirements';
const COMMERCIAL_BOUNDARY_REQUIREMENT = 'Target cost or commercial boundary';

// Round 4 question 31(f): the rmCodes of the CURRENT formula, as opposed to
// `projectRmCodes` below which is the union of formula and candidate register.
// The two exist for opposite reasons — that one widens a screen so nothing slips
// through, this one narrows a release block to what the product actually contains.
function bomRmCodes(project: ProjectData): string[] {
  return project.bom.map((line) => (line.rmCode ?? '').trim()).filter((code) => code !== '');
}

function rmRowsInScope(project: ProjectData, scope: RmEvidenceScope | undefined): RegisterRow[] {
  const rows = project.registers[RM_EVIDENCE_REGISTER] ?? [];
  return scope === 'formula' ? rmRowsInFormula(rows, bomRmCodes(project)) : rows;
}

export const SAFETY_MATRIX_REGISTER = 'formulationSafetyMatrix';

// Round 4 question 23(b): formula lines with no safety coverage recorded against
// them. Exported because the Ingredient-Level Safety Matrix screen shows the same
// list — a blocker that names the gate but not the ingredient is a scavenger hunt.
//
// Matched by rmCode first and INCI second. The matrix's own identity column is
// `inciName` (it predates rmCode existing anywhere), while a BOM line reliably has
// rmCode. When the BOM line carries a code, ONLY a matrix row carrying that same code
// matches it (falling back to INCI solely for a row with no code of its own, i.e. typed
// before the code column existed) — otherwise two materials sharing an INCI name, say two
// suppliers, would be joined to each other's row. A line without a code falls back to INCI.
// [ASSUMPTION: R5-Q64] — code as the identity is our reading.
export function uncoveredFormulaLines(project: ProjectData): { label: string; reason: string }[] {
  const matrix = project.registers[SAFETY_MATRIX_REGISTER] ?? [];
  const out: { label: string; reason: string }[] = [];
  for (const line of project.bom) {
    const code = (line.rmCode ?? '').trim();
    const inci = (line.inciName ?? '').trim();
    const label = inci || code || '(unnamed formula line)';
    const row = matrix.find((r) => {
      const rowCode = String(r.rmCode ?? '').trim();
      const rowInci = String(r.inciName ?? '').trim();
      const inciMatches = inci !== '' && rowInci.toLowerCase() === inci.toLowerCase();
      if (code !== '') return rowCode === code || (rowCode === '' && inciMatches);
      return inciMatches;
    });
    if (!row) {
      out.push({ label, reason: 'no safety-matrix row' });
      continue;
    }
    const route = String(row.coverageRoute ?? '').trim();
    if (route === '') {
      out.push({ label, reason: 'no coverage route recorded' });
      continue;
    }
    // Question 23(b): "every ingredient in the final formula must have a safety
    // disposition" — named per line here (SME rule audit D, 2026-10-04), so the
    // blocker says which ingredient lacks one instead of only that some row does.
    const decision = String(row.safetyDecision ?? '').trim();
    if (decision === 'Needs Review') {
      out.push({ label, reason: 'safety decision is still "Needs Review" — it matches a watch-list and waits for a conclusion' });
      continue;
    }
    if (['', 'Not Started'].includes(decision)) {
      out.push({ label, reason: 'no safety decision recorded' });
      continue;
    }
    // "Every formula line must show it has been covered AND LINKED to the relevant
    // assessment." An individual assessment IS this row; the other three routes
    // name something elsewhere, so they have to say what.
    if (route !== SAFETY_COVERAGE_INDIVIDUAL && String(row.coverageReference ?? '').trim() === '') {
      out.push({ label, reason: `"${route}" but no assessment referenced` });
    }
  }
  return out;
}

// Round 4 questions 18 and 29 — the lanes of a gate that are not fully and
// currently signed. A "lane" is one market at Gates 10-12 and the single
// market-less lane everywhere else.
//
// A lane counts as signed only when all three roles are signed AND none of the
// three has gone stale, which is question 29(1)'s own consequence: "if evidence
// within the signed snapshot changes after a signature … the signature becomes
// stale/invalidated … re-signing is required". A stale signature is deliberately
// not deleted — what was signed and when stays on the record; it simply stops
// counting, and `staleGateSignOffs` says what changed.
export function unsignedGateLanes(project: ProjectData, gateId: string): { market?: string; reason: string }[] {
  const lanes = gateSignOffMarkets(project, gateId);
  if (lanes.length === 0) {
    return [{ reason: 'no market recorded on this project, so there is nothing to sign off per market' }];
  }
  const out: { market?: string; reason: string }[] = [];
  for (const market of lanes) {
    const missing = GATE_SIGNOFF_ROLES.filter((role) => !isGateSignOffSigned(findGateSignOff(project, gateId, market, role)));
    if (missing.length > 0) {
      out.push({ market, reason: `not signed: ${missing.join(', ')}` });
      continue;
    }
    // Signed is not the same as approved (SME rule audit B1, 2026-10-04): an
    // approver who signs Hold has signed, and the lane used to count — so a
    // decision written onto the gate afterwards passed it on a Hold signature.
    const approverDecision = findGateSignOff(project, gateId, market, 'Approved by')?.decision ?? '';
    if (!GATE_PASSING_DECISIONS.includes(approverDecision)) {
      out.push({ market, reason: `the approver recorded "${approverDecision || 'no decision'}", not Proceed or Proceed with Conditions` });
      continue;
    }
    const stale = GATE_SIGNOFF_ROLES.filter((role) => gateSignOffStaleChanges(project, gateId, market, role).length > 0);
    if (stale.length > 0) {
      out.push({ market, reason: `evidence changed since signing: ${stale.join(', ')} must re-sign` });
    }
  }
  return out;
}

// What has changed under one signature since it was given — empty when it is
// still current, and the list question 29(1) asks the system to identify when it
// is not. A signature with no stored snapshot is treated as current rather than
// stale: that can only be a record predating this mechanism, and inventing
// staleness for it would invalidate signatures on evidence nobody has touched.
export function gateSignOffStaleChanges(
  project: ProjectData,
  gateId: string,
  market: string | undefined,
  role: GateSignOffRole,
): string[] {
  const signOff = findGateSignOff(project, gateId, market, role);
  if (!signOff?.signedAt || !signOff.snapshot) return [];
  return snapshotChanges(signOff.snapshot, gateEvidenceSnapshot(project, gateId, market), gateActionStates(project, gateId));
}

// SW-24: does a signature currently stand on this gate? Only a signature that is still current counts — one
// whose evidence has since changed (a stale one) holds nothing, exactly as the server's
// `assertSignedContentUnchanged` reads it. The UI uses this to show the gate's own evidence as read-only,
// so a person is not offered an edit the server will refuse with a 403.
// With `market`, only that market's lane counts: a row that belongs to one market of a per-market gate (Gates 10-12) is signed only by
// that market's lane, so another market's signature does not freeze it (the server already judges this per lane).
export function isGateSignedStanding(project: ProjectData, gateId: string, market?: string): boolean {
  return project.gateSignOffs.some(
    (s) =>
      s.gateId === gateId &&
      !!s.signedAt &&
      (!market || (s.market ?? undefined) === market) &&
      // An older formula version's per-market lanes do not hold the current gate.
      (!s.market || s.formulaVersion === project.formulaVersion) &&
      gateSignOffStaleChanges(project, gateId, s.market, s.role).length === 0,
  );
}

// Every raw material this project uses, by the rmCode the overlay is keyed on.
//
// The union of two surfaces on purpose. Supplier & RM Evidence is the Gate 4
// screening register — where a material first appears, before the formula is locked
// at Gate 5 — and the Formula BOM is the formula itself. A material in either is
// one this project uses; taking the union can only make the screen stricter, never
// let a material through unscreened.
export function projectRmCodes(project: ProjectData): string[] {
  const codes = new Set<string>();
  for (const row of project.registers['supplierRmEvidence'] ?? []) {
    const code = String(row.rmCode ?? '').trim();
    if (code !== '') codes.add(code);
  }
  for (const line of project.bom) {
    const code = (line.rmCode ?? '').trim();
    if (code !== '') codes.add(code);
  }
  return [...codes];
}

// A claim C1 makes reviewable: borderline/therapeutic category, high risk, or
// still unclassified (the last is our reading — see CLAIM_RISKS_NEEDING_REVIEW).
function claimNeedsReview(row: RegisterRow): boolean {
  // Round 5 question 18(a): a claim excluded as a rejected concept is out of the active scope, so nothing about it is reviewed.
  if (claimIsExcluded(row)) return false;
  const category = String(row.claimCategory ?? '').trim();
  const risk = String(row.claimRisk ?? '').trim();
  return (
    CLAIM_CATEGORIES_NEEDING_REVIEW.includes(category) ||
    CLAIM_RISKS_NEEDING_REVIEW.includes(risk) ||
    // C1's seventh condition — "the claim relates to pregnancy, breastfeeding,
    // infant use, disease, treatment, prevention, healing or medical endorsement".
    // Unevaluable until question 27's structured flags shipped (2026-08-29),
    // because it had only free-text wording to infer from.
    claimHasReviewableSubject(row) ||
    claimWordingChangedSinceReview(row)
  );
}

// Every C1 condition for ONE claim on THIS project: the per-claim ones above,
// plus the two that depend on project data — the claim is not covered by an
// Approved Claims Library entry (C1's first condition, question 28), or one of the
// project's markets restricts claims (question 4's market profile). The latter is a
// property of the markets, so it makes every declared claim reviewable.
function claimReviewableInProject(row: RegisterRow, project: ProjectData): boolean {
  if (claimIsExcluded(row)) return false; // Round 5 question 18(a)
  const claimId = String(row.claimId ?? '').trim();
  return (
    claimNeedsReview(row) ||
    // Round 4 question 19(b): "a market or channel may impose an additional review
    // requirement" — recorded on the claim-use row, and read nowhere until
    // 2026-10-04 (SME rule audit D).
    (claimId !== '' &&
      (project.registers['skuClaimsPifRegister'] ?? []).some(
        (u) => String(u.claimId ?? '').trim() === claimId && String(u.regulatoryReviewRequired ?? '').trim() === 'Y',
      )) ||
    !claimCoveredByLibrary(row, project.reference.claimsLibrary) ||
    marketRestrictsClaims(project.identity.markets, project.reference.marketProfiles)
  );
}

// C1's "varies from previously approved wording": the wording no longer matches
// the snapshot taken when the review was recorded. Only meaningful once a review
// exists — before that there is nothing it could vary FROM, which is exactly why
// this condition cannot be about the moment a claim is declared.
function claimWordingChangedSinceReview(row: RegisterRow): boolean {
  const reviewed = String(row[CLAIM_REVIEWED_WORDING_COLUMN] ?? '').trim();
  if (reviewed === '') return false;
  return String(row[CLAIM_WORDING_COLUMN] ?? '').trim() !== reviewed;
}

// Labels a project has ticked in a checklist section.
function selectedChecklistLabels(project: ProjectData, section: string): string[] {
  return (project.checklists[section] ?? []).filter((i) => i.selected).map((i) => i.label);
}

// ~~The three project natures we read as NOT "a purely administrative change".~~
// DELETED 2026-08-24. Round 4 question 11 rejected the premise the list rested on:
// "None of the six project types is automatically administrative. A packaging
// change, lifecycle improvement or reformulation can be technically and
// commercially significant." So there was nothing to re-tune — a list mapping
// types to administrative-ness cannot exist. The exemption moved to
// `assessments.administrativeOnly`, a recorded classification confirmed by a named
// reviewer, which `newOrRepositionedProject` reads above.
//
// Worth keeping the shape of the mistake: the old list quietly decided that a
// Packaging change project needs no competitor review, which is a business
// judgement nobody had made. It looked like configuration and behaved like a rule.

// A3's "customer/distributor-led request" limb, against B1's option list.
const CUSTOMER_LED_ORIGINS = ['Customer request', 'Distributor request'];

// Why a trigger isn't currently active, in plain language for the readiness
// panel (2026-07-27) — keyed so a new ReadinessTrigger can't silently ship
// without updating this message too.
const TRIGGER_INACTIVE_EXPLANATIONS: Record<ReadinessTrigger, string> = {
  skincareForTwo:
    'no Pregnancy/Breastfeeding/Postpartum target user selected, and it has been recorded, with a reason, that no maternal contact is reasonably foreseeable',
  humanStudyPlanned: 'no human study is planned — the Study Protocol has no planned values recorded',
  newOrRepositionedProject: 'the change was assessed as administrative only and confirmed by a named person',
  microbiologicallySusceptible:
    'the formula is recorded as anhydrous (with its documented microbiological-risk conclusion), self-preserving, sterile or single-use',
  infantContact:
    'no Infant 0+ target user selected, no family-use product whose confirmed age groups include infants, and it has been recorded, with a reason, that no infant contact is reasonably foreseeable',
  aseanMarket: 'no ASEAN market selected, so the ASEAN PIF checklist does not apply',
  openChangeControl: 'no change control record is open for this project',
  claimNeedsPerformanceEvidence:
    'no declared claim is categorised as depending on product performance or sensory evidence',
  pvPmsRequired:
    'no safety signal, complaint or PMS trend recorded on Post-Market Sources, no vulnerable-user population assessed, and each of the four conditions the application cannot read has been answered No with a reason',
  scaleUpRiskIdentified:
    'this is not a New development, no Major formula change has been recorded and the scale-up risk assessment says no risk was identified',
  claimNeedsRegulatoryReview:
    'no declared claim is borderline, therapeutic-adjacent, high risk, still unclassified, or reworded since its last review',
  rmRiskFlagged:
    'every raw material in this project is classified in the Raw Material Risk Overlay and none carries a fragrance, allergen, botanical, protein, residue, heavy-metal, microbiological or variable-source classification',
  commercialRequirementIsMust:
    'the "Target cost or commercial boundary" requirement is not a Must for this project, so it is not commercially dependent on a defined cost or margin',
  productMarketed: 'no market has an actual commercial launch date recorded, so the product is not on sale anywhere yet',
  postLaunchReviewDue:
    'no post-launch review milestone has come due in any launched market, and no safety or adverse-event issue has been recorded',
  productPerformanceFeedback:
    'no performance, packaging, formula or quality issue has been recorded, no product optimisation is proposed, and no scheduled review is due',
  productFormUnderEvaluation: 'the Gate 2 brief names a product form rather than leaving it under evaluation',
  marketPackRequirements: "Regulatory has recorded, on every market profile this project sells into, that there are no market-specific pack requirements",
};

// Why a trigger has not been evaluated yet, in plain language — the third state
// Round 4 question 7 requires (2026-08-24). Keyed like the map above, so a new
// ReadinessTrigger cannot ship without a message for both states.
//
// Every entry says what to GO AND DO, not just what is missing: this text is the
// only thing on screen between a user and a blocked gate, and "not assessed" on
// its own tells them nothing about where to click.
//
// The seven triggers in `TRIGGERS_WITHOUT_UNASSESSED_STATE` can never return
// `notAssessed` today, so their messages are unreachable until R5-Q5 answers.
// They are written now rather than left as TODOs, because a message written when
// the rule is fresh is better than one written months later by whoever wires it.
const TRIGGER_UNASSESSED_EXPLANATIONS: Record<ReadinessTrigger, string> = {
  skincareForTwo:
    'Nobody has recorded, with a reason, whether contact with a pregnant, breastfeeding or postpartum user is reasonably foreseeable.\nNo such user is ticked as a target user either.\nRecord it at Phase 1 → Gate 02, "Foreseeable maternal and infant contact".',
  humanStudyPlanned: 'Nobody has answered whether this project involves a human-participant study.\nRecord it at Phase 3 → Gate 08.',
  newOrRepositionedProject:
    'The development / change type has not been recorded.\nSo it is unknown whether this is a new product, a claim change or an administrative-only change.',
  microbiologicallySusceptible:
    'The formula has not been classified as susceptible, anhydrous, self-preserving, sterile or single-use.\nOr it is recorded as anhydrous without a documented microbiological-risk conclusion (the rationale on Formula Properties).',
  infantContact:
    'Nobody has recorded, with a reason, whether infant contact is reasonably foreseeable.\nFor a Family use product, nobody has confirmed which age groups it is for.\nSo it is unknown whether infants are included.\nRecord it at Phase 1 → Gate 02.',
  aseanMarket: 'No market has been recorded for this project yet.',
  openChangeControl:
    'A post-market finding has not been assessed for a change control, or none has been recorded at all.\nA review that found nothing records one assessment answered No.\nRecord it at Phase 4 → Gate 12.',
  claimNeedsPerformanceEvidence: 'No claim has been declared yet, so no claim carries an evidence category.',
  pvPmsRequired:
    'The four enhanced-surveillance conditions the application cannot read have not each been answered:\n   a new or unusual active;\n   a significant complaint trend;\n   a recurring quality or performance issue;\n   a requirement in an approved surveillance plan.\nA No needs its reason. So it is unknown whether enhanced surveillance applies.\nRecord it at Phase 4 → Gate 12.',
  claimNeedsRegulatoryReview: 'No claim has been declared yet, so no claim carries a category or risk level.',
  scaleUpRiskIdentified:
    'No scale-up or pilot assessment has been recorded.\nRecord one entry for each affected area — or one reviewed "no affected area" entry — at Phase 3 → Gate 09.\nAn empty list is incomplete.',
  rmRiskFlagged:
    'One or more raw materials in this project have no entry in the Raw Material Risk Overlay.\nSo their allergen, impurity and contaminant risk is unclassified.\nRecord it at Company Reference Data → Raw material risk.',
  commercialRequirementIsMust:
    'The "Target cost or commercial boundary" row of the Phase 1 requirements table has no Must / Should / Could priority yet.\nSo it is unknown whether this project depends on a defined cost or margin.',
  productMarketed:
    'A launch has been approved for at least one market, but nobody has recorded the actual commercial launch date.\nSo it is unknown whether the product is on sale.\nRecord it at Phase 4 → Market Regulatory & Launch Tracking.',
  postLaunchReviewDue: 'Nobody has recorded an actual commercial launch date, so no review schedule exists yet.',
  productPerformanceFeedback: 'Nobody has recorded the post-market feedback issue types for this product yet.',
  productFormUnderEvaluation: 'Nobody has recorded a product type at Gate 2 yet.',
  marketPackRequirements:
    'Regulatory has not assessed the pack requirements of every market this project sells into (blank is unassessed).\nRecord them, or a reviewed "not applicable" with its rationale, on the market profile (Company Reference Data → Market profiles).',
};

// Rule C3: watch-list groups the current formula matches whose register row is
// still at the status a row ships with — i.e. nobody has looked at the flag.
// Any other status is a person's call (present within restriction, flagged for
// review, not present with evidence, …) and the other Gate 7 items judge it.
const UNTOUCHED_WATCHLIST_STATUS: Record<'prohibited' | 'pbCaution', { register: string; status: string }> = {
  prohibited: { register: 'prohibitedIngredients', status: 'No formula match recorded' },
  pbCaution: { register: 'pbCautionLimits', status: 'Not assessed' },
};
export function bomMatchesNotTakenUp(project: ProjectData, list: 'prohibited' | 'pbCaution', gateId?: string): string[] {
  const { register, status } = UNTOUCHED_WATCHLIST_STATUS[list];
  const rows = project.registers[register] ?? [];
  const groups = new Set(
    bomWatchMatches(project).flatMap((m) => m.hits.filter((h) => h.kind === list).map((h) => h.group)),
  );
  return [...groups].filter((group) => {
    const row = rows.find((r) => String(r.ingredientGroup ?? '').trim() === group);
    if (row && !watchlistRowInScope(row, gateId)) return false;
    return !row || String(row.productStatus ?? '').trim() === status;
  });
}

// Round 4 question 19(d): the product explicitly proposes no claims — the claim
// ledger is empty AND the Gate 3 claims Key Gate Check is N/A with a reason.
// Both halves matter: the N/A alone, beside a ledger that has claims in it, is
// a contradiction rather than a record, and an empty ledger alone is
// indistinguishable from "nobody has started".
export function noClaimsDeclared(project: ProjectData): boolean {
  if ((project.registers['claimEvidenceTraceability'] ?? []).length > 0) return false;
  // Round 5 question 31: "No claims" is recorded only after the label, website and other intended material were checked for express or implied efficacy claims.
  if (!noClaimsVerified(project)) return false;
  const row = project.gateChecks.find(
    (c) => c.gate === '03' && c.check === 'Claim/benefit areas selected and evidence route identified',
  );
  return !!row && row.ynna === 'NA' && !!row.notes?.trim();
}

// Adds `trigger` to every `gateCheckDone` leg's `naInvalidWhenTrigger`, through
// `allOf` / `anyOf`, so a row the trigger makes applicable no longer accepts N/A.
function withNaInvalidWhen(check: ReadinessCheck, trigger: ReadinessTrigger): ReadinessCheck {
  if (check.kind === 'allOf' || check.kind === 'anyOf') {
    return { ...check, checks: check.checks.map((c) => withNaInvalidWhen(c, trigger)) };
  }
  if (check.kind === 'gateCheckDone') {
    const existing = check.naInvalidWhenTrigger ?? [];
    return existing.includes(trigger) ? check : { ...check, naInvalidWhenTrigger: [...existing, trigger] };
  }
  return check;
}

// Gate 7 Final Safety Sign-off rows that are not done (Round 3 E1). N/A counts
// only on the pregnancy / breastfeeding row, only with a rationale, and only
// once the maternal trigger has been ASSESSED as not applying — "not yet
// assessed" (Round 4 Q7) is not a reason to skip it.
export function finalSafetySignOffGaps(project: ProjectData): string[] {
  const maternalOff = evaluateTrigger(project, 'skincareForTwo') === 'doesNotApply';
  return (project.registers[FINAL_SAFETY_REGISTER] ?? [])
    .filter((r) => {
      const status = String(r.status ?? '').trim();
      if (isDoneStatus(status)) return false;
      return !(
        status === FINAL_SAFETY_NA &&
        r.safetyQuestion === FINAL_SAFETY_PREGNANCY_ROW &&
        maternalOff &&
        String(r.notes ?? '').trim() !== ''
      );
    })
    .map((r) => String(r.safetyQuestion ?? ''));
}

// ---------------------------------------------------------------------------
// One market's slice of a project (Round 5 question 2(c): "unrelated markets may continue where their own requirements are met").
// Everything keyed by market is cut down to that market; a record that names no market belongs to every market (the SW-54 convention),
// so it can only hold a lane, never release one. Registers are NOT cut here — their rows are cut by the check that reads them
// (rowsOfMarket), because "does the register have any rows" is a project-wide fact while "are this market's rows complete" is not.
// A pure view: nothing is stored, so removing the lane rule later costs nothing.
// ---------------------------------------------------------------------------
export function marketView(project: ProjectData, market: string): ProjectData {
  const inMarket = (markets?: readonly string[]) => !markets || markets.length === 0 || markets.includes(market);
  return {
    ...project,
    identity: { ...project.identity, markets: project.identity.markets.filter((m) => m === market) },
    marketTracks: project.marketTracks.filter((t) => t.market === market),
    postLaunchReviews: project.postLaunchReviews.filter((r) => r.market === market),
    supersessionDecisions: project.supersessionDecisions.filter((d) => d.market === market),
    changeControlAssessments: project.changeControlAssessments.filter((a) => inMarket(assessmentMarkets(a))),
    changes: project.changes.filter((c) => inMarket(c.markets)),
    // The requirement rows of the product plus this market's own rows; a next action of this market or of every market.
    requirements: Object.fromEntries(
      Object.entries(project.requirements).map(([section, rows]) => [section, rows.filter((r) => !r.market || r.market === market)]),
    ),
    nextActions: project.nextActions.filter((a) => !a.market || a.market === market),
    // The Key Gate Checks and checklists the configuration makes per market: the gate's shared ones plus this market's own.
    gateChecks: project.gateChecks.filter((c) => !c.market || c.market === market),
    checklists: Object.fromEntries(
      Object.entries(project.checklists).map(([section, items]) => [section, items.filter((i) => !i.market || i.market === market)]),
    ),
    capa: project.capa.filter((c) => !c.market || c.market === market),
    gateSignOffs: project.gateSignOffs.filter((s) => !s.market || s.market === market),
    impactAssessments: (project.impactAssessments ?? []).filter((a) => inMarket(a.markets)),
  };
}

// The rows of a register that belong to a market. A register with no market column is not split; a row that names no market belongs to
// every market, and a row naming several (`markets`, comma-joined) belongs to each of them.
export function rowsOfMarket<T extends Record<string, unknown>>(register: string, rows: readonly T[], market?: string): T[] {
  if (!market) return [...rows];
  const column = REGISTER_CONFIGS.find((c) => c.key === register)?.columns.find((c) => c.type === 'market' || c.type === 'markets');
  if (!column) return [...rows];
  return rows.filter((r) => {
    const value = String(r[column.key] ?? '').trim();
    if (value === '') return true;
    return value.split(',').map((m) => m.trim()).includes(market);
  });
}

// Evaluate a requirement's check against live project data. `evaluable` is false
// for `manual` checks (no linked data source yet — shown for confirmation, never
// hard-blocks); when false, `satisfied` is meaningless (reported as false/pending).
export function evaluateReadinessCheck(
  project: ProjectData,
  check: ReadinessCheck,
  // Which gate is being evaluated. Only `gateSignedOff` needs it — every other
  // kind names its own data source — but it is threaded rather than looked up,
  // because a check that had to work out which gate it belongs to would be a
  // check that could get it wrong.
  gateId: string,
  // The market whose lane is being judged. Only the checks that read a register with a market column need it (the rest of a market's
  // slice is already in `project`, see marketView); omitted, every row counts.
  market?: string,
): { evaluable: boolean; satisfied: boolean } {
  switch (check.kind) {
    case 'manual':
      return { evaluable: false, satisfied: false };
    case 'registerNoBadRows': {
      // A watch-list row counts only from the gate it is linked to (SW-33).
      const all = project.registers[check.register] ?? [];
      const rows = (WATCHLIST_REGISTERS as readonly string[]).includes(check.register) ? watchlistRowsInScope(all, gateId) : all;
      const bad = rows.some((r) => check.badValues.includes(String(r[check.column])));
      return { evaluable: true, satisfied: !bad };
    }
    case 'skincareForTwo':
      return { evaluable: true, satisfied: skincareForTwoIncompleteSections(project).length === 0 };
    case 'nextActionsClosed':
      return { evaluable: true, satisfied: openNextActions(project, '').length === 0 };
    case 'bomReconciled':
      // F14: satisfied when no manual line remains unreconciled (a fromCosmetri
      // line is inherently reconciled).
      return {
        evaluable: true,
        satisfied: !project.bom.some((l) => !l.fromCosmetri && !l.reconciled),
      };
    // D4. Both read the same register; they are separate checks because Gate 4
    // treats them at different severities (see `clearedByConditions`).
    case 'rmEvidenceDispositioned': {
      const rows = rmRowsInScope(project, check.scope);
      // `scope: 'formula'` over an EMPTY formula would be vacuously true, which is
      // the failure sweep S2 exists to catch — and it would land at Gate 7, after
      // the formula was supposed to be locked at Gate 5. An empty formula means
      // nothing has been assessed, not that everything has.
      if (check.scope === 'formula' && project.bom.length === 0) {
        return { evaluable: true, satisfied: false };
      }
      // A material the formula actually uses cannot rest on a refusal: a Not Approved row in the formula holds the gates that rely on the formula (Round 5
      // question 41(b)); at Gate 4 (every candidate) a refusal is a conclusion like any other.
      if (check.scope === 'formula' && rows.some(isRmNotApproved)) return { evaluable: true, satisfied: false };
      return { evaluable: true, satisfied: unresolvedRmRows(rows, project.nextActions).length === 0 };
    }
    case 'rmEvidenceNoneConditional': {
      const rows = rmRowsInScope(project, check.scope);
      if (check.scope === 'formula' && project.bom.length === 0) {
        return { evaluable: true, satisfied: false };
      }
      return { evaluable: true, satisfied: conditionallyAcceptedRmRows(rows).length === 0 };
    }
    // Question 31(f)'s warning half. Vacuously true when every candidate IS in the
    // formula, which is correct here and harmless: this item is Supporting, so a
    // true value blocks nothing either way.
    case 'rmEvidenceNonFormulaResolved': {
      const rows = rmRowsNotInFormula(project.registers[RM_EVIDENCE_REGISTER] ?? [], bomRmCodes(project));
      return {
        evaluable: true,
        satisfied: unresolvedRmRows(rows, project.nextActions).length === 0 && conditionallyAcceptedRmRows(rows).length === 0,
      };
    }
    // Round 4 question 6: every row of a watch-list register carries one of the six
    // Gate 4 dispositions. Non-vacuous by construction — both registers this is
    // used on are `mode: 'fixed'` and ship their rows at project creation, so an
    // empty register cannot arise; and unlike `productStatus`, `gate4Disposition`
    // has no seeded value, so no row starts out satisfying it (sweep S3's hazard
    // read the other way round).
    case 'watchlistDispositioned': {
      const all = project.registers[check.register] ?? [];
      const rows = watchlistRowsInScope(all, gateId);
      return {
        evaluable: true,
        // Membership, not merely non-empty. A rule that accepts any non-blank
        // string is satisfied by a value nobody can have picked from the dropdown
        // — which is the failure sweep S1 exists to catch in config, and it
        // applies just as much to data arriving through the API.
        satisfied:
          // The register itself is fixed and never empty; it is only the rows in scope AT THIS GATE that may be none (every
          // caution row is linked to Gate 7, so at Gate 4 there is nothing to disposition there yet).
          all.length > 0 &&
          // A conclusion reached on a different match than today's counts as not given (Round 5 question 4(a): "a changed formula must
          // mark a prior conclusion for reassessment where its basis changes") — so a passed Gate 4 reopens when a new material matches.
          rows.every(
            (r) =>
              (GATE4_DISPOSITION_OPTIONS as readonly string[]).includes(String(r.gate4Disposition ?? '').trim()) &&
              !watchlistConclusionStale(project, check.register, r),
          ),
      };
    }
    // Round 4 question 23(b): every line of the current formula has a safety-matrix
    // row naming a coverage route — and, for the three routes that point at an
    // assessment elsewhere, naming what it points at.
    // Round 4 questions 18 and 29. Satisfied only when every lane of this gate
    // carries all three signatures and none has gone stale. A per-market gate has
    // one lane per market — and none at all on a project with no markets, which
    // resolves to unsatisfied rather than vacuously true: a project that has not
    // said where it sells has not signed anything off for anywhere.
    case 'gateSignedOff':
      return { evaluable: true, satisfied: unsignedGateLanes(project, gateId).length === 0 };
    // Round 4 questions 13 and 14: every milestone that has come due in a launched
    // market has a completed review against it. Vacuously true before any launch,
    // which is correct and harmless — the item carrying it is Conditional on
    // `productMarketed`, so it is not even evaluated until the product is on sale.
    case 'artworkClaimsSupported':
      return {
        evaluable: true,
        satisfied:
          artworkClaimBlockers(
            rowsOfMarket('packagingSpecsArtwork', project.registers['packagingSpecsArtwork'] ?? [], market),
            project.registers['claimEvidenceTraceability'] ?? [],
            project.registers['skuClaimsPifRegister'] ?? [],
          ).length === 0,
      };
    case 'claimExemptionsConfirmed':
      return {
        evaluable: true,
        satisfied: unconfirmedExemptionRows(project.registers['publishedInfoApproval'] ?? []).length === 0,
      };
    case 'postLaunchReviewsRecorded': {
      const enhanced = evaluateTrigger(project, 'pvPmsRequired') === 'applies';
      return {
        evaluable: true,
        satisfied:
          overdueReviews(project, { enhanced, asOf: todayIso(), profiles: project.reference.marketProfiles }).length ===
          0,
      };
    }
    case 'safetyMatrixCoversFormula': {
      // Same empty-formula guard as the two `scope: 'formula'` D4 checks above,
      // and for the same reason: "every formula line is covered" is vacuously
      // true of a formula with no lines, which would show a green tick on the
      // Gate 7 panel for a product that has not been formulated. `bomHasLines` at
      // Gate 5 makes this unreachable for a project that got here properly — the
      // panel is readable for any gate at any time, which is when it would show.
      if (project.bom.length === 0) return { evaluable: true, satisfied: false };
      return { evaluable: true, satisfied: uncoveredFormulaLines(project).length === 0 };
    }
    case 'requirementSectionComplete': {
      const rows = project.requirements[check.section] ?? [];
      return { evaluable: true, satisfied: rows.every((r) => isDoneStatus(r.status)) };
    }
    // Round 4 question 1: Completed, or 'N/A' with a rationale. The rationale is
    // not optional — without it "N/A" is a way to clear a row by clicking, which
    // is the opposite of what a disposition is.
    case 'requirementSectionDispositioned': {
      const rows = (project.requirements[check.section] ?? []).filter(
        (r) => check.gate === undefined || r.gate === check.gate,
      );
      return {
        evaluable: true,
        satisfied:
          rows.length > 0 &&
          rows.every(
            (r) =>
              isDoneStatus(r.status) ||
              (r.status === REQUIREMENT_NOT_APPLICABLE &&
                (r.naRationale ?? '').trim() !== '' &&
                !(check.strictRows ?? []).includes(r.requirement) &&
                requirementNaAckSettled(check.section, r)),
          ),
      };
    }
    case 'marketChecklistRecorded':
      return { evaluable: true, satisfied: marketsWithoutChecklist(project).length === 0 };
    case 'marketLaunchHoldsClear':
      return { evaluable: true, satisfied: marketLaunchHolds(project).length === 0 };
    // Round 5 question 22: every post-market record is triaged (kind, significance, reviewer, escalation decision) and every recorded trend is complete.
    // An empty list is a legitimate answer (nothing was reported), so this is satisfied then; the Gate 12 Key Gate Check is the record that somebody looked.
    case 'postMarketRecordsTriaged':
      return {
        evaluable: true,
        satisfied:
          project.capa.every((c) => capaTriageGaps(c).length === 0) &&
          rowsOfMarket(POST_MARKET_TRENDS_REGISTER, project.registers[POST_MARKET_TRENDS_REGISTER] ?? [], market).every((r) => trendRowGaps(r).length === 0),
      };
    // "The performance finding also needs a recorded assessment, conclusion, evidence, impact on claims/quality and CHG decision. Corrective work requires
    // verified closure, or an explicitly accepted non-critical open action with a due date in the current review."
    case 'postMarketFindingsDealtWith':
      return { evaluable: true, satisfied: project.capa.every((c) => capaFindingGaps(c).length === 0) };
    // "A Critical unresolved issue blocks closure."
    case 'noOpenCriticalCapa':
      return { evaluable: true, satisfied: openCriticalCapa(project).length === 0 };
    case 'marketReleaseAuthorised':
      return { evaluable: true, satisfied: marketsWithoutReleaseAuthorisation(project, market).length === 0 };
    case 'releasedLabelMatchesApproval':
      return { evaluable: true, satisfied: releasedLabelApprovalGaps(project, market).length === 0 };
    case 'artworkApprovedForMarket':
      return { evaluable: true, satisfied: marketsWithoutApprovedArtwork(project, market).length === 0 };
    case 'releasedLabelChangeLinks':
      return { evaluable: true, satisfied: releasedLabelChangeGaps(project, market, check.mode).length === 0 };
    case 'artworkChecklist':
      return { evaluable: true, satisfied: artworkChecklistGaps(project, check.stage).length === 0 };
    // Round 5 question 30: pack requirements identified and assigned (Gate 6), verified on the final artwork / dossier (Gate 10) and for release (Gate 11).
    case 'marketPackIdentified':
      return { evaluable: true, satisfied: marketPackIdentificationGaps(project, market).length === 0 };
    case 'marketPackVerified':
      return { evaluable: true, satisfied: marketPackComplianceGaps(project, market, check.stage).length === 0 };
    // Round 5 question 26: deviations, judged on the market's lane.
    case 'noUnresolvedDeviation':
      return { evaluable: true, satisfied: unresolvedBlockingDeviations(project, market).length === 0 };
    case 'deviationsReviewed':
      return { evaluable: true, satisfied: deviationsAwaitingReview(project, market).length === 0 };
    case 'noCriticalDeviation':
      return { evaluable: true, satisfied: unresolvedCriticalDeviations(project, market).length === 0 };
    case 'aseanChecklistComplete':
      return { evaluable: true, satisfied: !aseanChecklistIncomplete(project) };
    case 'finalSafetySignOffComplete':
      return { evaluable: true, satisfied: finalSafetySignOffGaps(project).length === 0 };
    case 'noClaimsDeclared':
      return { evaluable: true, satisfied: noClaimsDeclared(project) };
    // Round 5 question 7: the scale-up assessment list is recorded — an empty list is incomplete, a Pending entry blocks, an entry
    // not properly recorded (a Yes with no verification, a new formula's No with no waiver) is not an assessment yet.
    case 'scaleUpAssessed':
      return { evaluable: true, satisfied: scaleUpListState(project) === 'complete' };
    // Round 5 question 12: no market added after Gate 1 is still waiting for Regulatory's impact assessment.
    case 'marketAdditionsAssessed':
      // On a market's own lane only that market's pending assessment counts ("existing markets continue"); the whole-project view needs them all. [ASSUMPTION: R6-Q18]
      return { evaluable: true, satisfied: (market ? pendingMarketAdditions(project).filter((a) => a.market === market) : pendingMarketAdditions(project)).length === 0 };
    case 'bomMatchesTakenUp':
      return { evaluable: true, satisfied: bomMatchesNotTakenUp(project, check.list, gateId).length === 0 };
    case 'everyMarket': {
      // Non-vacuous: a project with no active market has nothing approved.
      const tracks = activeMarketTracks(project);
      return {
        evaluable: true,
        // Round 5 question 20: the regulatory status of a market is DERIVED from its dossier components, so it is read from them here too —
        // whatever a track happens to hold, the rule never has two approval values to disagree.
        satisfied: tracks.length > 0 && tracks.every((t) => ['Approved', 'N/A'].includes(check.field === 'regulatoryStatus' ? marketRegulatorySummary(project, t.market) : t[check.field])),
      };
    }
    case 'everyMarketGateSignedOff':
      return { evaluable: true, satisfied: unsignedGateLanes(project, check.gate).length === 0 };
    case 'registerSomeRow':
      return {
        evaluable: true,
        satisfied: (project.registers[check.register] ?? []).some((r) =>
          check.values.includes(String(r[check.column] ?? '').trim()),
        ),
      };
    case 'studyApprovalsComplete': {
      const approving = ['Approve', 'Approve with conditions'];
      const roles = ['Study Author', 'Department Reviewer', 'Independent Reviewer'];
      return {
        evaluable: true,
        satisfied: roles.every((role) => {
          const a = project.studyApprovals.find((x) => x.role === role);
          return !!a?.name?.trim() && approving.includes(a.decision ?? '');
        }),
      };
    }
    case 'nextActionAtGate':
      return {
        evaluable: true,
        satisfied: project.nextActions.some((a) => a.gateId === check.gate && a.status !== 'Cancelled'),
      };
    // Read LIVE: an open change opened AFTER Gate 11 was signed makes this item fail again, and `isGatePassed`
    // recomputes from the blockers, so the gate can stop being passed with no Backtrack and no record of why.
    // Whether that is intended is [ASSUMPTION: R5-Q20].
    case 'changeControlNoHardImpact':
      return { evaluable: true, satisfied: gate11HardBlockingChanges(project, project.changes).length === 0 };
    case 'changeControlNoAdminImpact':
      return { evaluable: true, satisfied: gate11ConditionalChanges(project, project.changes).length === 0 };
    case 'noOpenCriticalSafetyFinding':
      return { evaluable: true, satisfied: hardBlockingSafetyFindings(project).length === 0 };
    case 'noOpenMediumSafetyFinding':
      return { evaluable: true, satisfied: conditionalSafetyFindings(project).length === 0 };
    case 'watchlistReviewed':
      return { evaluable: true, satisfied: watchlistHardBlockers(project, gateId).length === 0 };
    case 'watchlistNoneConditional':
      return { evaluable: true, satisfied: watchlistConditionalRows(project, gateId).length === 0 };
    case 'rmEvidenceHasUsable':
      return { evaluable: true, satisfied: hasUsableRmRow(project.registers[RM_EVIDENCE_REGISTER] ?? []) };
    case 'gateCheckDone': {
      // A Key Gate Check can be several rows — one per market, when the configuration makes it a market's own — and is done when EVERY one is,
      // so the project is ready exactly when all its markets are, and a lane (see marketView) sees only its own.
      const rows = project.gateChecks.filter((c) => c.gate === check.gate && c.check === check.check);
      // Same rule as the existing phase-level keyChecksDone: done+Y, or
      // NA+justified (a note explaining why it's not applicable) — except where
      // the row declares a trigger that makes N/A untrue. See
      // `naInvalidWhenTrigger`: on a project the trigger touches, "not applicable"
      // is a statement the app can see is wrong, so only done+Y counts.
      // Any one active trigger is enough to make "not applicable" untrue — Gate 7's
      // row names two subjects, pregnancy/breastfeeding AND baby contact.
      //
      // Only `applies` invalidates N/A, deliberately not `notAssessed` (2026-08-24):
      // an unevaluated trigger means we do not know whether the row is applicable,
      // and refusing the user's N/A on that basis would assert the opposite. The
      // gate is not let off either — the item that OWNS that trigger blocks in its
      // own right, which is the correct place for "nobody has assessed this".
      const naAllowed =
        !check.strict &&
        !(check.naInvalidWhenTrigger ?? []).some((t) => evaluateTrigger(project, t) === 'applies');
      const satisfied =
        !!gateCheckExemption(project, check.gate, check.check) ||
        (rows.length > 0 &&
          rows.every(
            (row) =>
              (row.done && row.ynna === 'Y' && (!check.needsEvidence || (!!row.evidenceRef?.trim() && !!row.initials?.trim()))) ||
              (naAllowed && row.ynna === 'NA' && !!row.notes?.trim()),
          ));
      return { evaluable: true, satisfied };
    }
    case 'checklistHasSelection': {
      const rows = project.checklists[check.section] ?? [];
      return { evaluable: true, satisfied: rows.some((r) => r.status === 'Y') };
    }
    case 'registerHasRows': {
      const rows = project.registers[check.register] ?? [];
      // Round 5 question 31: a reviewed decision (reuse of an approved record / not applicable) stands in for entries where the table allows it.
      return { evaluable: true, satisfied: rows.length > 0 || decisionSubstitutes(project, check.register) };
    }
    case 'registerApplicable':
      return { evaluable: true, satisfied: registerApplicable(project, check.register) };
    // 2026-12-07: a Major version's earlier evidence is decided (redo / reuse) by Quality and every "Redo" item this gate reads is redone.
    case 'evidenceRedone': {
      const state = evidenceRedoGateState(project, gateId);
      return { evaluable: true, satisfied: state.decided && state.open.length === 0 };
    }
    // Round 5 question 34: the evidence standard. The failures are listed by the same functions the server and the screen use.
    case 'needsGraded':
      return { evaluable: true, satisfied: needGradeGaps(project).length === 0 };
    case 'claimsPreliminaryGraded':
      return { evaluable: true, satisfied: claimPreliminaryGradeGaps(project).length === 0 };
    case 'claimsEvidenceStandard': {
      const gaps = check.stage === 'formula' ? claimFormulaGaps(project) : check.stage === 'testing' ? claimFinalGradeGapsAtTesting(project) : claimLabelGaps(project);
      return { evaluable: true, satisfied: gaps.length === 0 };
    }
    case 'evidenceSearchComplete':
      return { evaluable: true, satisfied: (check.stage === 'coverage' ? searchCoverageGaps(project) : searchRevisionGaps(project)).length === 0 };
    case 'bomHasLines':
      return { evaluable: true, satisfied: project.bom.length > 0 };
    case 'bomIdentityComplete':
      return { evaluable: true, satisfied: project.bom.every((l) => !!l.inciName?.trim()) };
    case 'registerColumnFilled': {
      const rows = rowsOfMarket(check.register, project.registers[check.register] ?? [], market);
      if (decisionSubstitutes(project, check.register)) return { evaluable: true, satisfied: true };
      return { evaluable: true, satisfied: rows.every((r) => String(r[check.column] ?? '').trim() !== '') };
    }
    case 'registerRowsComplete': {
      const allRows = project.registers[check.register] ?? [];
      if (decisionSubstitutes(project, check.register)) return { evaluable: true, satisfied: true };
      // Unlike registerColumnFilled, an empty register must NOT vacuously
      // satisfy this — it backs sign-off-style hard blocks (NPD Front-End
      // Roadmap, 2026-07-24) where "no rows yet" must read as incomplete.
      if (allRows.length === 0) return { evaluable: true, satisfied: false };
      // For one market's lane, only that market's rows have to be complete. A market with no row of its own in a register that does have
      // rows has nothing of its own to complete: the register-wide "somebody looked" is what the paired registerHasRows still asks.
      const rows = rowsOfMarket(check.register, allRows, market);
      if (market && rows.length === 0) return { evaluable: true, satisfied: true };
      // `when` (2026-08-11) narrows the check to the rows it applies to, so a
      // register whose rows are ALL skipped reports satisfied — correct, because
      // the requirement genuinely does not apply, and the paired registerHasRows
      // (required by sweep S2 whenever `when` is used) still guarantees the
      // register is not simply untouched.
      const scoped = check.when
        ? rows.filter((r) => !check.when!.notIn.includes(String(r[check.when!.column] ?? '').trim()))
        : rows;
      const blank = check.blankValues ?? [];
      const satisfied = scoped.every((r) =>
        check.columns.every((c) => {
          const v = String(r[c] ?? '').trim();
          return v !== '' && !blank.includes(v);
        }),
      );
      return { evaluable: true, satisfied };
    }
    case 'claimsRegulatoryReviewed': {
      const reviewable = (project.registers['claimEvidenceTraceability'] ?? []).filter((c) =>
        claimReviewableInProject(c, project),
      );
      const passed = (row: RegisterRow, columns: string[], outcomeColumn: string) =>
        columns.every((column) => String(row[column] ?? '').trim() !== '') &&
        CLAIM_REVIEW_OUTCOMES_PASSING.includes(String(row[outcomeColumn] ?? '').trim());
      // Satisfied when nothing is reviewable — correct, and not vacuous in
      // practice: the item only becomes mandatory when its trigger says at least
      // one claim IS reviewable.
      return {
        evaluable: true,
        // Recorded AND still current: a review whose wording has since been
        // edited does not count, or approving a safe wording and quietly
        // rewriting it afterwards would pass unnoticed.
        satisfied: reviewable.every(
          (row) =>
            passed(row, CLAIM_REVIEW_COLUMNS, 'regulatoryReviewOutcome') &&
            // Question 28(2): a new claim also needs the Technical review. Question 18(b): a link to an Approved library entry spares it
            // only while the reuse is recorded as fitting this product, evidence, market and channel at the entry's current revision.
            (claimLibraryReuseHolds(row, project.reference.claimsLibrary) ||
              passed(row, CLAIM_TECHNICAL_REVIEW_COLUMNS, 'technicalReviewOutcome')) &&
            // Question 18(a): Approved with Conditions needs the evidence plan, the conditions and their acceptance on record.
            claimConditionsGaps(row).length === 0 &&
            !claimWordingChangedSinceReview(row),
        ),
      };
    }
    case 'vulnerableGroupsCovered': {
      // One source for "which groups are owed a row" (2026-10-04, SME rule audit
      // A8): this case used to re-derive them from the ticked target users only,
      // so a Family use product's confirmed age groups (Round 4 question 25(c))
      // were missed here while the register page's preset offered them.
      const expected = expectedVulnerableGroups(project);
      const recorded = new Set((project.registers[VULNERABLE_REGISTER] ?? []).map(groupOf));
      // Vacuously satisfied when no selected target user implies a vulnerable
      // group, which is correct — a general-adult project has nothing to cover.
      // The paired registerHasRows in the same item still forces the explicit
      // "none" row B5 demands, so this can never be the only thing standing
      // between an untouched register and a passed gate.
      return { evaluable: true, satisfied: expected.every((g) => recorded.has(g)) };
    }
    case 'requirementDone': {
      // A requirement can be several rows — one per market, when the section makes it a market's own row. It is done when EVERY row of
      // that name is, so the project is ready exactly when all its markets are, and a lane (see marketView) sees only its own.
      const named = (project.requirements[check.section] ?? []).filter((r) => r.requirement === check.requirement);
      // "Must-have product requirements" is `strict`: question 21 says that row "is
      // always mandatory", so N/A never satisfies it. On every other row of a
      // section that offers N/A, N/A with a rationale is a disposition
      // [ASSUMPTION: R5-Q22].
      return {
        evaluable: true,
        satisfied: named.length > 0 && named.every((r) => requirementRowSettled(check.section, r, check.strict === true)),
      };
    }
    // Round 4 question 21's four hard conditions, in the answer's own order.
    // Vacuous only on a section with no rows, which cannot happen here: the rows
    // are scaffolded at project creation and `verify:scaffold` guards that.
    case 'requirementsDispositioned': {
      const rows = project.requirements[check.section] ?? [];
      return {
        evaluable: true,
        satisfied: rows.every((r) => {
          // "Every row must be reviewed."
          if (r.status === 'Not Started') return false;
          // "Every non-applicable row must be marked N/A with rationale."
          if (r.status === REQUIREMENT_NOT_APPLICABLE) return (r.naRationale ?? '').trim() !== '';
          // An applicable row carries a priority. The answer does not say this in
          // so many words — it says which values a priority takes and what each
          // one obliges — but "every Must requirement must be complete" cannot be
          // checked on rows nobody has prioritised, and question 36(b) reads the
          // same column to decide whether a project is commercially dependent
          // [ASSUMPTION: R5-Q23].
          if ((r.priority ?? '').trim() === '') return false;
          // "Every Must requirement must be complete."
          return r.priority !== 'Must' || isDoneStatus(r.status);
        }),
      };
    }
    // Question 21's fifth condition. Everything the row above lets through that is
    // still open — a Should or Could not yet Completed — lands here, where
    // `clearedByConditions` lets Proceed with Conditions carry it.
    // Round 5 question 16: the rows of the general restricted and caution screen are dispositioned (Gate 4) or closed (Gate 7).
    case 'generalCautionScreened':
      return { evaluable: true, satisfied: generalCautionBlockers(project, check.gate).length === 0 };
    case 'restrictedCautionTakenUp':
      return { evaluable: true, satisfied: restrictedCautionMatchesNotTakenUp(project).length === 0 };
    // Round 5 question 15: a deferral is carried by a tracked Next Action linked to the row.
    case 'requirementDeferralsTracked':
      return { evaluable: true, satisfied: untrackedDeferrals(project, check.section).length === 0 };
    case 'requirementsNoOpenDeferrals': {
      const rows = project.requirements[check.section] ?? [];
      return {
        evaluable: true,
        satisfied: rows.every(
          (r) =>
            r.priority === 'Must' || // already covered, strictly, above
            isDoneStatus(r.status) ||
            r.status === REQUIREMENT_NOT_APPLICABLE,
        ),
      };
    }
    // Round 4 question 22(b): exactly one SELECTED option is the Primary one.
    case 'checklistPrimarySelected': {
      const primary = (project.checklists[check.section] ?? []).filter((i) => i.isPrimary && i.selected);
      return { evaluable: true, satisfied: primary.length === 1 };
    }
    // Round 4 question 24: Countries / Markets, no longer guaranteed by the create
    // form, must be recorded before Gate 1 passes.
    case 'identityMarketsRecorded':
      return {
        evaluable: true,
        satisfied: project.identity.markets.some((m) => m.trim() !== ''),
      };
    // Round 4 question 36(b). 'Not Started' is the seeded default, so it is the one
    // value that cannot count as an answer; the N/A value names its own condition
    // ("N/A — rationale required"), so it needs the rationale field filled.
    case 'costingStatusRecorded': {
      const status = project.costing.feasibilityStatus?.trim() ?? '';
      if (status === '' || status === 'Not Started') return { evaluable: true, satisfied: false };
      // Round 5 question 21: a plain Proceed needs Commercially Feasible (or an N/A whose scope decision is recorded); a Proceed with Conditions
      // may carry the other statuses only with what each needs (utils/commercialFeasibility.ts). "N/A requires a justified scope decision".
      if (check.carried) return { evaluable: true, satisfied: costingCarriedGaps(project).length === 0 };
      if (status === COSTING_STATUS_NOT_APPLICABLE) {
        return { evaluable: true, satisfied: costingNotApplicableGaps(project).length === 0 };
      }
      if (check.feasibleOnly) return { evaluable: true, satisfied: costingPlainProceedOk(project) };
      return { evaluable: true, satisfied: true };
    }
    case 'identityFieldFilled':
      return { evaluable: true, satisfied: !!project.identity[check.field]?.trim() };
    case 'formulaPropertyFilled':
      return { evaluable: true, satisfied: !!project.formulaProperties[check.field]?.trim() };
    case 'gateFieldFilled': {
      const record = project.gates.find((g) => g.gateId === `SG${check.gate}`);
      return { evaluable: true, satisfied: !!record?.[check.field]?.trim() };
    }
    case 'allOf': {
      const results = check.checks.map((c) => evaluateReadinessCheck(project, c, gateId, market));
      return { evaluable: results.every((r) => r.evaluable), satisfied: results.every((r) => r.satisfied) };
    }
    case 'anyOf': {
      const results = check.checks.map((c) => evaluateReadinessCheck(project, c, gateId, market));
      return { evaluable: results.every((r) => r.evaluable), satisfied: results.some((r) => r.satisfied) };
    }
    default:
      return { evaluable: false, satisfied: false };
  }
}

// ---------------------------------------------------------------------------
// Required-field UX helper (not a rule — a display aid for the Key Gate
// Checks table): which (gate, check) rows back a Mandatory F1/C7 readiness
// item, independent of any project's live data. Used to show a red asterisk
// on a required-but-empty field, regardless of which project is open.
// ---------------------------------------------------------------------------

// `allOf` merges several signals into ONE readiness item (e.g. Gate 2's
// "Target user and life stage" needs both the Key Gate Check ticked AND the
// underlying checklist actually touched, but the F1 appendix lists it as one
// item — 2026-07-26, user-requested). Expand it to its constituents so the
// mandatory-field UX helpers below still find every check a composite item
// is backed by, not just its top-level `allOf` wrapper.
function flattenChecks(check: ReadinessCheck): ReadinessCheck[] {
  return check.kind === 'allOf' || check.kind === 'anyOf' ? check.checks.flatMap(flattenChecks) : [check];
}

const MANDATORY_CHECKS = Object.values(GATE_READINESS)
  .flat()
  .filter((r) => r.tier === 'Mandatory')
  .flatMap((r) => flattenChecks(r.check));

const MANDATORY_GATE_CHECK_KEYS = new Set(
  MANDATORY_CHECKS.filter(
    (c): c is { kind: 'gateCheckDone'; gate: string; check: string } => c.kind === 'gateCheckDone',
  ).map((c) => `${c.gate}|${c.check}`),
);

export function isMandatoryGateCheck(gate: string, check: string): boolean {
  return MANDATORY_GATE_CHECK_KEYS.has(`${gate}|${check}`);
}

// Same idea for `checklistHasSelection` requirements — which checklist
// section keys (e.g. 'targetUsers') back a Mandatory F1/C7 item.
const MANDATORY_CHECKLIST_SECTIONS = new Set(
  MANDATORY_CHECKS.filter(
    (c): c is { kind: 'checklistHasSelection'; section: string } => c.kind === 'checklistHasSelection',
  ).map((c) => c.section),
);

export function isMandatoryChecklistSection(section: string): boolean {
  return MANDATORY_CHECKLIST_SECTIONS.has(section);
}

// Same idea for `requirementDone` requirements — which (section, requirement)
// pairs back a Mandatory F1/C7 item.
const MANDATORY_REQUIREMENT_KEYS = new Set(
  MANDATORY_CHECKS.filter(
    (c): c is { kind: 'requirementDone'; section: string; requirement: string } => c.kind === 'requirementDone',
  ).map((c) => `${c.section}|${c.requirement}`),
);

export function isMandatoryRequirementRow(section: string, requirement: string): boolean {
  return MANDATORY_REQUIREMENT_KEYS.has(`${section}|${requirement}`);
}

// Rows whose Mandatory item refuses N/A even on a section that offers it.
const STRICT_REQUIREMENT_KEYS = new Set(
  MANDATORY_CHECKS.filter(
    (c): c is { kind: 'requirementDone'; section: string; requirement: string; strict?: boolean } =>
      c.kind === 'requirementDone' && c.strict === true,
  ).map((c) => `${c.section}|${c.requirement}`),
);

// Round 5 question 14: rows that never accept N/A, whatever tier the item reading them has — a universally required assessment, and the core
// infant safety conclusion. Read by the rule and by the Status dropdown, so the screen never offers what the rule would refuse.
const NEVER_NA_KEYS = new Set(
  Object.values(GATE_READINESS)
    .flat()
    .flatMap((r) => flattenChecks(r.check))
    .flatMap((c) =>
      c.kind === 'requirementDone' && c.strict
        ? [`${c.section}|${c.requirement}`]
        : c.kind === 'requirementSectionDispositioned'
          ? (c.strictRows ?? []).map((row) => `${c.section}|${row}`)
          : [],
    ),
);
export const requirementNeverNotApplicable = (section: string, requirement: string): boolean => NEVER_NA_KEYS.has(`${section}|${requirement}`);

// The same for a Key Gate Check: the general restriction and caution screening never accepts N/A (Round 5 question 14). The Y/N/NA list does not
// offer N/A for it, the server refuses it, and neither the gate nor the phase counts one that is already there.
const NEVER_NA_GATE_CHECKS = new Set(
  Object.values(GATE_READINESS)
    .flat()
    .flatMap((r) => flattenChecks(r.check))
    .flatMap((c) => (c.kind === 'gateCheckDone' && c.strict ? [`${c.gate}|${c.check}`] : [])),
);
export const gateCheckNeverNotApplicable = (gate: string, check: string): boolean => NEVER_NA_GATE_CHECKS.has(`${gate}|${check}`);

function requirementSectionOffersNotApplicable(section: string): boolean {
  for (const phase of Object.values(PHASE_CONFIGS)) {
    const found = phase.requirementSections.find((s) => s.key === section);
    if (found) return !!found.allowNotApplicable;
  }
  return false;
}

// Is this requirement row settled for the check reading it: Complete, or — where the section offers N/A and the check is not
// strict — N/A with a rationale. The one predicate both the rule and the red-asterisk hint on the row read.
export function requirementRowSettled(
  section: string,
  row: { requirement?: string; gate?: string; status?: unknown; naRationale?: string; naAcknowledgements?: NaAcknowledgement[] } | undefined,
  strict = row?.requirement !== undefined && STRICT_REQUIREMENT_KEYS.has(`${section}|${row.requirement}`),
): boolean {
  if (!row) return false;
  if (isDoneStatus(row.status)) return true;
  return (
    !strict &&
    requirementSectionOffersNotApplicable(section) &&
    row.status === REQUIREMENT_NOT_APPLICABLE &&
    (row.naRationale ?? '').trim() !== '' &&
    // Round 5 question 14: on a critical item the holder of the relevant function has acknowledged this rationale.
    requirementNaAckSettled(section, { gate: row.gate ?? '', status: REQUIREMENT_NOT_APPLICABLE, naRationale: row.naRationale, naAcknowledgements: row.naAcknowledgements })
  );
}

export type ReadinessResult = 'Not Ready' | 'Ready with Conditions' | 'Ready for Decision' | 'Passed';

export interface EvaluatedRequirement {
  id: string;
  label: string;
  tier: ReadinessTier;
  active: boolean; // Conditional item whose trigger is on; Mandatory/Supporting are always active
  evaluable: boolean; // has a real data source (not a `manual` check)
  satisfied: boolean; // for evaluable checks; false/pending for manual checks
  blocking: boolean; // active + evaluable + Mandatory + not satisfied → hard block
}

export interface GateReadiness {
  gateId: string;
  requirements: EvaluatedRequirement[];
  blockingGaps: EvaluatedRequirement[]; // evaluable Mandatory failures (hard blocks)
  warnings: EvaluatedRequirement[]; // evaluable Conditional/Supporting failures
  pendingConfirmation: EvaluatedRequirement[]; // active manual items awaiting a wired data source
  result: ReadinessResult;
}

// Evaluate every readiness requirement declared for a gate. Pure over config +
// project data (no call to gateBlockers/isGatePassed) so gateBlockers can reuse
// it without recursion.
export function evaluateReadinessRequirements(
  project: ProjectData,
  gateId: string,
): EvaluatedRequirement[] {
  const reqs: ReadinessRequirement[] = GATE_READINESS[gateId] ?? [];
  return reqs.map((req) => {
    const active = req.trigger ? evaluateTrigger(project, req.trigger) === 'applies' : true;
    const { evaluable, satisfied } = evaluateReadinessCheck(project, req.check, gateId);
    return {
      id: req.id,
      label: req.label,
      tier: req.tier,
      active,
      evaluable,
      satisfied,
      blocking: active && evaluable && req.tier === 'Mandatory' && !satisfied,
    };
  });
}

// The Gate Readiness panel model (rule F1 / C7): mandatory items, conditional
// items triggered, blocking gaps, warnings, and an overall readiness result.
export function gateReadiness(project: ProjectData, gateId: string): GateReadiness {
  const requirements = evaluateReadinessRequirements(project, gateId);
  const blockingGaps = requirements.filter((r) => r.blocking);
  const warnings = requirements.filter(
    (r) => r.active && r.evaluable && r.tier !== 'Mandatory' && !r.satisfied,
  );
  const pendingConfirmation = requirements.filter((r) => r.active && !r.evaluable);
  const record = project.gates.find((g) => g.gateId === gateId);

  let result: ReadinessResult;
  if (isGatePassed(project, gateId)) {
    result = 'Passed';
  } else if (gateBlockers(project, gateId).length > 0) {
    result = 'Not Ready';
  } else if (
    record?.decision === 'Proceed with Conditions' ||
    pendingConfirmation.some((r) => r.tier === 'Mandatory') ||
    warnings.length > 0
  ) {
    // No hard block remains, but Mandatory items still need manual confirmation
    // (data source not yet wired) or Supporting/Conditional items are open.
    result = 'Ready with Conditions';
  } else {
    result = 'Ready for Decision';
  }

  return { gateId, requirements, blockingGaps, warnings, pendingConfirmation, result };
}

// ---------------------------------------------------------------------------
// Gate pass (rule B1 + C1 + F1/C7)
// ---------------------------------------------------------------------------

// A deep link to where a blocker should actually be resolved. `scrollToId`
// is a DOM anchor id (see PhasePage.tsx's `sec-*` anchors) the target page
// scrolls to and briefly highlights after navigation — used for sections
// that live inline on a phase page rather than their own route.
export interface GateBlockerLink {
  href: string;
  scrollToId?: string;
  // Links are relative to /projects/:id unless this is set (kept for a page outside any project; none uses it today).
  absolute?: boolean;
}

export interface GateBlocker {
  id: string;
  label: string;
  // Further sentences about the label, one per line. The label says WHAT is blocking in a few words; this says why and where to fix it.
  detail?: string;
  // True for blockers even "Proceed with Conditions" cannot clear (mirrors
  // the old hardGateBlockers/gateBlockers split, but carried per-item now
  // instead of requiring a separate string-identity comparison downstream).
  hardBlock: boolean;
  link?: GateBlockerLink;
}

// Every item bearing on this gate — both satisfied and unsatisfied — so the
// UI can keep showing a gate's full readiness checklist after it passes
// (satisfied items in green) instead of the list disappearing once nothing
// is left to complain about. `hardGateBlockers`/`gateBlockers` below are
// just this list filtered to `!satisfied`, so the two can never drift.
// One condition inside a composite (`allOf`) readiness item (2026-10-05, user-
// raised: "Initial product scope" showed as ONE line though it needs four
// things in three different places). `label` says what to DO, not what is wrong.
export interface GateReadinessPart {
  label: string;
  satisfied: boolean;
  link?: GateBlockerLink;
  // Present when the part is satisfied ONLY because its register has no rows ("every row is filled"
  // is vacuously true over nothing). Says so in plain words, so a green tick is not read as "reviewed".
  emptyNote?: string;
}

export interface GateReadinessItem extends GateBlocker {
  satisfied: boolean;
  // True for an item only signing can satisfy (a gate sign-off or a required reviewer's approval): always listed last.
  signature?: boolean;
  // A visible link under the item that takes the person to where it is done (a "not yet assessed" item: the assessment itself).
  action?: string;
  // Only set when the list was built for one market's lane: 'market' = judged on that market's own data, 'project' = judged on the
  // whole project and so shared by every lane ("All markets" on screen).
  scope?: 'market' | 'project';
  // The conditions a composite item is made of, in config order. Present only when
  // there are at least two and every one could be described in words — a partial
  // list would suggest the item is smaller than it is.
  parts?: GateReadinessPart[];
  // True for a Mandatory item whose check is still `manual` (no wired data
  // source yet). Shown on the readiness panel for visibility — the team
  // asked to see these too, not just the ones we can actually verify — but
  // rendered distinctly (amber, "not yet enforced") and NEVER treated as a
  // blocker: `hardGateBlockers`/`gateBlockers` explicitly exclude it, so a
  // manual item can never silently start blocking Proceed just by being
  // listed here. Only ever true when `satisfied` is false and `hardBlock` is
  // false.
  pending?: boolean;
  // See `ReadinessSource` on the config side — undefined for an item named in
  // the SME's own F1 appendix. Items grouped below the F1 ones (2026-07-26,
  // user-requested), so the panel visibly separates "what the SME asked for"
  // from everything else, instead of interleaving them with no distinction.
  source?: ReadinessSource;
  // True for a Conditional or Supporting tier item (2026-07-27) — these are
  // named in the F1 appendix same as Mandatory ones, but the confirmed rule
  // is they may be incomplete WITHOUT blocking the gate (Conditional: only
  // blocks once its trigger applies; Supporting: never blocks at all).
  // **2026-08-07:** a Conditional item that declares a `trigger` and whose
  // trigger is ACTIVE is no longer advisory — it blocks exactly like a
  // Mandatory item, which is what the confirmed definition always said. This
  // became enforceable only once the SME supplied a trigger condition per
  // item; before that no Conditional item had anything to evaluate, so all of
  // them were advisory and the only trigger-driven teeth in the system came
  // from the dedicated Skincare-for-Two item pushed above. A Conditional item
  // that still declares no `trigger` remains advisory for the same reason as
  // before. Previously these tiers were silently left off the
  // panel entirely (`gateReadinessChecklist` only walked Mandatory items),
  // which made several of the SME's own named Gate 3 items (e.g. "Competitor
  // or benchmark review where applicable") vanish rather than show as
  // non-blocking. Like `pending`, `hardGateBlockers`/`gateBlockers` exclude
  // it so it can never silently start blocking Proceed.
  advisory?: boolean;
  // The F1/C7 tier this item was declared at (2026-07-27) — lets the UI badge
  // each line with the SME's own 3-way classification (Mandatory/Conditional/
  // Supporting) rather than just implying it through color. Undefined for the
  // two Next Actions rows (rule B2/F8, not F1 evidence at all — no tier
  // applies). The Skincare for Two dedicated line is tagged 'Conditional'
  // since it stands in for the matching Conditional config item it replaces
  // in the loop below (a more specific message, same underlying tier).
  tier?: ReadinessTier;
  // True on an item the review team classified as critical (Round 5 question 1(a)): were its "not applicable" generated by
  // the system it would have to be acknowledged by the responsible reviewer. Shown on the item whatever state it is in
  // today (applies, not yet assessed, not applicable), so people can see which items carry that obligation. It rates
  // nothing about the project's risk.
  critical?: boolean;
  // Set when the app enforces only part of the rule (C1 today): the conditions it
  // cannot evaluate, so a green tick never reads as "the whole rule is met".
  coverageNote?: string;
  // Present only on an auto-generated "not applicable" item that is CRITICAL
  // (Round 4 question 16): the generated reason must be acknowledged by the
  // responsible reviewer before the gate can close. `state` says whether it has
  // been; `rationale` is the exact text being acknowledged (the server writes this
  // value, never the client's); `by`/`at` describe the current acknowledgement.
  // An item that is really a LIST of things to open one by one (today: every register that must be closed
  // before the gate can pass — 70 of them at Gate 7). The panel shows it as a short line and opens a list so the
  // person can go straight to the register that is still open, instead of reading a truncated run of names.
  list?: {
    title: string;
    rows: { key: string; title: string; done: boolean; href: string }[];
  };
  acknowledgement?: {
    state: 'acknowledged' | 'stale' | 'missing';
    rationale: string;
    by?: string;
    at?: string;
    // One entry per function that has to acknowledge (Round 5 question 1(a)), each with who holds it on this project.
    slots: AcknowledgementSlot[];
  };
}

// Anchor id of ONE Key Gate Check row on the phase page, so a readiness item
// that reads that check can highlight the row rather than the whole table.
// Format `sec-gate-check-<gate>-<slug>`; PhasePage parses the gate back out.
export function gateCheckAnchor(gate: string, check: string): string {
  const slug = check.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `sec-gate-check-${gate.toLowerCase()}-${slug}`;
}

// Resolve a per-gate phase-page anchor link for the phase that owns `gateId`.
function phaseSectionLink(gateId: string, scrollToId: string): GateBlockerLink | undefined {
  const phase = GATES.find((g) => g.id === gateId)?.phase;
  return phase ? { href: `/phase/${phase}`, scrollToId } : undefined;
}

// "Not yet assessed" as a short list of what to DO, like any item made of several conditions, instead of a paragraph (project owner,
// 2026-12-06). Only the infant-contact trigger has more than one thing to record: the Family use age groups (when Family use is a target
// user) and the written reason that infant contact is not reasonably foreseeable (when the question is asked at all). Other triggers keep
// their one-paragraph explanation.
function unassessedSteps(project: ProjectData, trigger: ReadinessTrigger): GateReadinessPart[] {
  if (trigger !== 'infantContact') return [];
  const selected = (project.checklists['targetUsers'] ?? []).filter((i) => i.selected).map((i) => i.label);
  const steps: GateReadinessPart[] = [];
  if (selected.includes(FAMILY_USE_TARGET_USER)) {
    steps.push({
      label: 'Confirm which age groups the Family use product is for',
      satisfied: familyUseAgeGroupList(project.assessments).length > 0,
      link: phaseSectionLink('SG02', assessmentAnchor('familyUse')),
    });
  }
  if (foreseeableContactAsked(selected)) {
    steps.push({
      label: 'Record, with a reason, whether infant contact is reasonably foreseeable',
      satisfied: foreseeableContactExcluded(project),
      link: phaseSectionLink('SG02', assessmentAnchor('foreseeableContact')),
    });
  }
  return steps;
}

function assessmentLink(trigger: ReadinessTrigger): GateBlockerLink | undefined {
  const home = assessmentForTrigger(trigger);
  return home ? phaseSectionLink(home.gateId, assessmentAnchor(home.key)) : undefined;
}

// Where a `ReadinessCheck` should be resolved by a user — a register page,
// the Formula BOM page, or a specific section anchor on the gate's phase
// page. `manual` checks have no linked data source yet, so no link.
function resolveCheckLink(gateId: string, check: ReadinessCheck): GateBlockerLink | undefined {
  switch (check.kind) {
    case 'checklistHasSelection':
    case 'checklistPrimarySelected':
      return phaseSectionLink(gateId, `sec-checklist-${check.section}`);
    case 'requirementDone':
    case 'requirementSectionComplete':
    case 'requirementSectionDispositioned':
    case 'requirementsDispositioned':
    case 'requirementsNoOpenDeferrals':
    case 'requirementDeferralsTracked':
      return phaseSectionLink(gateId, `sec-requirement-${check.section}`);
    case 'gateCheckDone':
      return phaseSectionLink(gateId, gateCheckAnchor(check.gate, check.check));
    case 'nextActionsClosed':
      return phaseSectionLink(gateId, 'sec-next-actions');
    case 'gateSignedOff':
      return phaseSectionLink(gateId, 'sec-gate-flow');
    case 'postLaunchReviewsRecorded':
      return phaseSectionLink(gateId, 'sec-post-launch');
    case 'registerHasRows':
    case 'registerColumnFilled':
    case 'registerNoBadRows':
    case 'registerRowsComplete':
    case 'registerApplicable':
      return { href: `/registers/reg/${check.register}` };
    case 'evidenceRedone':
      return { href: '/change-control' };
    case 'vulnerableGroupsCovered':
      return { href: '/registers/reg/vulnerableUserAssessment' };
    case 'generalCautionScreened':
    case 'restrictedCautionTakenUp':
      return { href: `/registers/reg/${GENERAL_CAUTION_REGISTER}` };
    case 'rmEvidenceDispositioned':
    case 'rmEvidenceNoneConditional':
    case 'rmEvidenceHasUsable':
    case 'rmEvidenceNonFormulaResolved':
      return { href: `/registers/reg/${RM_EVIDENCE_REGISTER}` };
    case 'watchlistDispositioned':
      return { href: `/registers/reg/${check.register}` };
    case 'safetyMatrixCoversFormula':
      return { href: `/registers/reg/${SAFETY_MATRIX_REGISTER}` };
    case 'watchlistReviewed':
    case 'watchlistNoneConditional':
      return { href: `/registers/reg/${WATCHLIST_REGISTER}` };
    case 'noOpenCriticalSafetyFinding':
    case 'noOpenMediumSafetyFinding':
      return { href: '/formulation-safety' };
    case 'marketChecklistRecorded':
    case 'marketLaunchHoldsClear':
      return { href: `/registers/reg/${MARKET_DOSSIER_REGISTER}` };
    case 'postMarketRecordsTriaged':
    case 'postMarketFindingsDealtWith':
    case 'noOpenCriticalCapa':
      return { href: '/post-market' };
    case 'marketReleaseAuthorised':
      return { href: `/registers/reg/${RELEASE_AUTHORISATION_REGISTER}` };
    case 'artworkApprovedForMarket':
      return { href: `/registers/reg/${ARTWORK_REGISTER}` };
    case 'releasedLabelMatchesApproval':
    case 'releasedLabelChangeLinks':
      return { href: `/registers/reg/${RELEASED_LABEL_REGISTER}` };
    case 'artworkChecklist':
      return { href: `/registers/reg/${ARTWORK_CHECKLIST_REGISTER}` };
    case 'marketPackIdentified':
    case 'marketPackVerified':
      return { href: `/registers/reg/${MARKET_PACK_REGISTER}` };
    case 'needsGraded':
      return { href: `/registers/reg/${NEEDS_REGISTER}` };
    case 'claimsPreliminaryGraded':
    case 'claimsEvidenceStandard':
      return { href: `/registers/reg/${CLAIMS_LEDGER}` };
    case 'evidenceSearchComplete':
      return { href: `/registers/reg/${SEARCH_REGISTER}` };
    case 'noUnresolvedDeviation':
    case 'deviationsReviewed':
    case 'noCriticalDeviation':
      return { href: `/registers/reg/${DEVIATION_REGISTER}` };
    case 'aseanChecklistComplete':
      return { href: `/registers/reg/${ASEAN_CHECKLIST_REGISTER}` };
    case 'finalSafetySignOffComplete':
      return { href: '/formulation-safety' };
    case 'noClaimsDeclared':
      return phaseSectionLink(gateId, 'sec-gate-checks');
    case 'scaleUpAssessed':
      return phaseSectionLink(gateId, 'sec-assessment-scaleUp');
    case 'marketAdditionsAssessed':
      return phaseSectionLink(gateId, 'sec-market-assessment');
    case 'everyMarket':
      return phaseSectionLink(gateId, 'sec-market-tracking');
    case 'everyMarketGateSignedOff':
      return phaseSectionLink(check.gate, 'sec-gate-flow');
    case 'nextActionAtGate':
      return phaseSectionLink(check.gate, 'sec-next-actions');
    case 'studyApprovalsComplete':
      return phaseSectionLink('SG08', assessmentAnchor('humanStudy'));
    case 'registerSomeRow':
      return { href: `/registers/reg/${check.register}` };
    case 'bomMatchesTakenUp':
      return { href: `/registers/reg/${check.list === 'prohibited' ? 'prohibitedIngredients' : 'pbCautionLimits'}` };
    case 'changeControlNoHardImpact':
    case 'changeControlNoAdminImpact':
      return { href: '/change-control' };
    case 'claimsRegulatoryReviewed':
      return { href: '/evidence-claim-support' };
    case 'artworkClaimsSupported':
      return { href: '/registers/reg/packagingSpecsArtwork' };
    case 'claimExemptionsConfirmed':
      return { href: '/registers/reg/publishedInfoApproval' };
    case 'bomHasLines':
    case 'bomIdentityComplete':
    case 'bomReconciled':
      return { href: '/bom/formula' };
    case 'skincareForTwo':
      return phaseSectionLink(gateId, 'sec-requirement-skincareForTwo');
    case 'identityFieldFilled':
      // The Gate 01 opportunity fields moved out of Project Identification into
      // their own card on 2026-08-11, so the blocker link follows them.
      return phaseSectionLink(gateId, 'sec-opportunity');
    case 'formulaPropertyFilled':
      return { href: '/bom/formula' };
    case 'costingStatusRecorded':
      return { href: '/bom/costing' };
    case 'identityMarketsRecorded':
      // Countries / Markets lives on the Project Identification card, not the
      // Gate 01 opportunity block the sibling identity check points at.
      return phaseSectionLink(gateId, 'sec-identification');
    case 'gateFieldFilled':
      return phaseSectionLink(gateId, 'sec-gate-flow');
    case 'anyOf':
    case 'allOf':
      // By convention the composite's LAST check is the more specific one
      // (e.g. [gateCheckDone, checklistHasSelection] — the detail checklist,
      // not the coarse Key Gate Check row) — link there.
      return resolveCheckLink(gateId, check.checks[check.checks.length - 1]);
    case 'manual':
    default:
      return undefined;
  }
}

function checklistSectionTitle(section: string): string {
  for (const phase of Object.values(PHASE_CONFIGS)) {
    const found = phase.checklistSections.find((c) => c.key === section);
    if (found) return found.title;
  }
  return section;
}

function requirementSectionTitle(section: string): string {
  for (const phase of Object.values(PHASE_CONFIGS)) {
    const found = phase.requirementSections.find((c) => c.key === section);
    if (found) return found.title;
  }
  return section;
}

function registerTitle(key: string): string {
  return REGISTER_CONFIGS.find((c) => c.key === key)?.title ?? key;
}

const IDENTITY_FIELD_LABELS: Record<string, string> = {
  initialScope: 'Initial product scope',
  initialTargetUsers: 'Initial target user / life-stage',
};

// What a user has to DO for one sub-check, or undefined when no plain wording
// exists yet (the caller then shows the composite as a single line rather than
// an incomplete list).
function describeReadinessCheck(check: ReadinessCheck): string | undefined {
  switch (check.kind) {
    case 'scaleUpAssessed':
      return 'Record a scale-up assessment for each affected area, with none pending';
    case 'generalCautionScreened':
      return check.gate === 'SG04'
        ? 'Give every row of the General Restricted & Caution Assessment an outcome, and a reviewer trail where it is flagged'
        : 'Close every row of the General Restricted & Caution Assessment (a Restricted row corrected, a flagged one accepted by a qualified reviewer)';
    case 'restrictedCautionTakenUp':
      return "Add a row to the General Restricted & Caution Assessment for each formula ingredient on the company's approved restricted and caution list";
    case 'requirementDeferralsTracked':
      return 'Link a tracked Next Action (owner, due date, completion criteria, escalation trigger) to each deferred Should / Could requirement';
    case 'marketAdditionsAssessed':
      return 'Complete Regulatory\'s impact assessment for each market added after Gate 1';
    case 'gateCheckDone':
      return check.needsEvidence ? `Tick the Key Gate Check "${check.check}" with its evidence reference and initials` : `Tick the Key Gate Check "${check.check}"`;
    case 'identityFieldFilled':
      return `Fill in "${IDENTITY_FIELD_LABELS[check.field] ?? check.field}"`;
    case 'identityMarketsRecorded':
      return 'Record at least one country / market';
    case 'checklistHasSelection':
      return `Select at least one option in "${checklistSectionTitle(check.section)}"`;
    case 'checklistPrimarySelected':
      return `Mark exactly one option as Primary in "${checklistSectionTitle(check.section)}"`;
    case 'requirementDone':
      return check.strict ? `Complete "${check.requirement}"` : `Complete "${check.requirement}", or mark it N/A with a rationale`;
    case 'requirementsDispositioned':
      return `Complete or mark N/A every row in "${requirementSectionTitle(check.section)}"`;
    case 'registerHasRows':
      return `Add at least one row to "${registerTitle(check.register)}"`;
    case 'needsGraded':
      return 'Grade every scientific need (A to E), or mark it as not an efficacy / scientific assertion with its rationale';
    case 'claimsPreliminaryGraded':
      return 'Give every claim its preliminary evidence grade (A to E)';
    case 'claimsEvidenceStandard':
      return check.stage === 'formula'
        ? 'Grade every claim and show how its evidence applies to this product (a confirmed transferability check, or an explicit inference capped at Grade C)'
        : check.stage === 'testing'
          ? 'Update the evidence grade of each claim that rests on a performance test from the completed testing'
          : 'Give every claim its final evidence grade; a claim on Grade D or E evidence, or with none, cannot be Supported';
    case 'evidenceSearchComplete':
      return check.stage === 'coverage'
        ? 'Link every scientific need and claim to a complete, dated search record (every standard source Searched, or Not applicable with a reason)'
        : 'Update or re-confirm the search record of each claim whose revision has moved on';
    case 'evidenceRedone':
      return 'Open the change that created this formula version and record which evidence no longer holds (Quality / change-control), then redo what it marked "Redo"';
    case 'registerApplicable':
      return `Add entries to "${registerTitle(check.register)}", or record a reviewed decision on that page: the approved record being reused, or why it does not apply`;
    case 'registerColumnFilled': {
      const column = REGISTER_CONFIGS.find((c) => c.key === check.register)?.columns.find((c) => c.key === check.column);
      return `Fill "${column?.label ?? check.column}" on every row of "${registerTitle(check.register)}"`;
    }
    case 'registerRowsComplete': {
      // Names the columns (two steps on one register used to read identically: "Complete every row of …") and, where only some rows
      // owe them, which rows are exempt.
      const config = REGISTER_CONFIGS.find((c) => c.key === check.register);
      const labelOf = (key: string) => config?.columns.find((c) => c.key === key)?.label ?? key;
      const columns = check.columns.map(labelOf);
      const list = columns.length > 1 ? `${columns.slice(0, -1).join(', ')} and ${columns[columns.length - 1]}` : columns[0];
      const exempt = check.when ? ` except rows where ${labelOf(check.when.column)} is ${check.when.notIn.map((v) => `"${v}"`).join(' or ')}` : '';
      return `Fill in ${list} on every row of "${registerTitle(check.register)}"${exempt}`;
    }
    case 'registerNoBadRows':
      return `Resolve the flagged rows in "${registerTitle(check.register)}"`;
    case 'registerSomeRow':
      return `"${registerTitle(check.register)}" needs a row marked ${check.values.join(' / ')}`;
    case 'watchlistDispositioned':
      return `Disposition every flagged row in "${registerTitle(check.register)}"`;
    case 'bomHasLines':
      return 'Add at least one Formula BOM line';
    case 'bomIdentityComplete':
      return 'Give every Formula BOM line an ingredient (INCI) name';
    case 'studyApprovalsComplete':
      return 'Complete the study approval (all three roles)';
    case 'vulnerableGroupsCovered':
      return 'Cover every vulnerable group implied by the target users';
    case 'rmEvidenceDispositioned':
      return 'Disposition every raw-material evidence row';
    case 'rmEvidenceNoneConditional':
      return 'Leave no raw material on the conditional route';
    case 'postLaunchReviewsRecorded':
      return 'Record the post-launch reviews that are due';
    default:
      return undefined;
  }
}

// Flatten nested allOf so each leaf condition is its own part.
function leafChecks(check: ReadinessCheck): ReadinessCheck[] {
  return check.kind === 'allOf' ? check.checks.flatMap(leafChecks) : [check];
}

function readinessParts(project: ProjectData, check: ReadinessCheck, gateId: string, market?: string): GateReadinessPart[] | undefined {
  if (check.kind !== 'allOf') return undefined;
  const leaves = leafChecks(check);
  if (leaves.length < 2) return undefined;
  const parts: GateReadinessPart[] = [];
  for (const leaf of leaves) {
    const label = describeReadinessCheck(leaf);
    if (!label) return undefined;
    const satisfied = evaluateReadinessCheck(project, leaf, gateId, market).satisfied;
    const part: GateReadinessPart = { label, satisfied, link: resolveCheckLink(gateId, leaf) };
    // Only the two "every row ..." kinds can be satisfied by an empty register. (registerRowsComplete
    // deliberately is not: it treats no rows as incomplete.)
    // The general restricted and caution screen (Round 5 question 16) is the same case: green on an empty register, with the Key Gate Check as the record.
    const emptyRegister =
      leaf.kind === 'registerColumnFilled' || leaf.kind === 'registerNoBadRows'
        ? (project.registers[leaf.register] ?? []).length === 0
        : leaf.kind === 'generalCautionScreened'
          ? (project.registers[GENERAL_CAUTION_REGISTER] ?? []).length === 0
          : false;
    if (satisfied && emptyRegister) {
      part.emptyNote = leaves.some((l) => l.kind === 'gateCheckDone')
        ? 'No rows recorded, so there is nothing to check here. The Key Gate Check in this list is what records that it was reviewed.'
        : 'No rows recorded yet, so there is nothing to check here.';
    }
    parts.push(part);
  }
  return parts;
}

// The wording the engine writes when a Conditional item's trigger does not apply — ONE function, because an
// acknowledgement counts only while it equals this text, so the readiness list, the acknowledgement block and the
// server must all produce it identically.
// The wording says the item does not APPLY, not that it passes by itself: for an item the review team made critical, a named person still
// has to acknowledge this reason before the gate closes, and "passes automatically" beside "Waiting for acknowledgement" contradicted itself.
export function generatedNaRationale(req: { label: string; trigger?: ReadinessTrigger }): string {
  return `${req.label} — not triggered for this project (${TRIGGER_INACTIVE_EXPLANATIONS[req.trigger!]}), so it does not apply`;
}

// Where, on screen, the data behind a readiness check lives — as a key a block can recognise itself by, so the
// acknowledgement of a generated "not applicable" can be made in that block rather than in the readiness list
// (project owner, 2026-11-05). A composite check is homed by its LAST part, the same convention resolveCheckLink uses.
//   requirement:<section>   a requirement table of a phase page          register:<key>   a register's table
//   gatecheck:<gate>|<name> a Key Gate Check row                         formulaProperties · postLaunch   their cards
export function acknowledgementHome(check: ReadinessCheck): string | undefined {
  switch (check.kind) {
    case 'allOf':
    case 'anyOf':
      return acknowledgementHome(check.checks[check.checks.length - 1]);
    case 'requirementDone':
    case 'requirementSectionComplete':
    case 'requirementSectionDispositioned':
    case 'requirementsDispositioned':
    case 'requirementsNoOpenDeferrals':
    case 'requirementDeferralsTracked':
      return `requirement:${check.section}`;
    case 'skincareForTwo':
      return 'requirement:skincareForTwo';
    case 'gateCheckDone':
      return `gatecheck:${check.gate}|${check.check}`;
    case 'registerHasRows':
    case 'registerColumnFilled':
    case 'registerNoBadRows':
    case 'registerRowsComplete':
    case 'registerSomeRow':
    case 'registerApplicable':
    case 'watchlistDispositioned':
      return `register:${check.register}`;
    case 'rmEvidenceDispositioned':
    case 'rmEvidenceNoneConditional':
    case 'rmEvidenceHasUsable':
    case 'rmEvidenceNonFormulaResolved':
      return `register:${RM_EVIDENCE_REGISTER}`;
    case 'aseanChecklistComplete':
      return `register:${ASEAN_CHECKLIST_REGISTER}`;
    case 'bomMatchesTakenUp':
      return `register:${check.list === 'prohibited' ? 'prohibitedIngredients' : 'pbCautionLimits'}`;
    case 'claimsRegulatoryReviewed':
      return 'register:claimEvidenceTraceability';
    case 'formulaPropertyFilled':
      return 'formulaProperties';
    case 'postLaunchReviewsRecorded':
      return 'postLaunch';
    // The scale-up assessment list is the block that holds the data behind the item (Round 5 question 7).
    case 'scaleUpAssessed':
      return 'scaleUp';
    default:
      return undefined;
  }
}

// Requirement tables that exist ONLY for a trigger — the Infant & Baby Safety pathway tables. While the trigger does NOT
// apply the table is read-only (UI and API), and acknowledging the generated "not applicable" clears what was entered in
// it (project owner, 2026-11-05, SW-56). Deliberately NOT every block a critical item reads: Supplier & RM Evidence, the claims
// register, Formula Properties and the Key Gate Check rows also serve items and screens that do apply, so clearing them would
// destroy data nothing here has declared void. (The maternal caution register is dedicated to its trigger and is handled by
// TRIGGER_DEDICATED_REGISTERS below.) A section is added
// to this list only when it is dedicated to its trigger, never because a critical item happens to read it.
export const TRIGGER_DEDICATED_SECTIONS: Record<string, ReadinessTrigger> = {
  infantUseContext: 'infantContact',
  infantIngredientSuitability: 'infantContact',
  infantFormulaAssessment: 'infantContact',
  infantPackaging: 'infantContact',
  infantSafety: 'infantContact',
  infantTesting: 'infantContact',
  infantPif: 'infantContact',
};

// Registers dedicated to a trigger, treated like the tables above (project owner, 2026-11-06): the Pregnancy / Breastfeeding
// Caution Limits register IS the maternal pathway ("this whole register is that pathway", registers.ts), so while no maternal
// target user applies its entered columns are read-only (UI and API) and acknowledging the generated "not applicable" clears
// them. The rows themselves are the workbook's reference list and stay, as does the live Formula BOM match shown against them.
export const TRIGGER_DEDICATED_REGISTERS: Record<string, ReadinessTrigger> = {
  pbCautionLimits: 'skincareForTwo',
};

export function registerLockedAsNotApplicable(project: ProjectData, registerKey: string): boolean {
  const trigger = TRIGGER_DEDICATED_REGISTERS[registerKey];
  return !!trigger && evaluateTrigger(project, trigger) === 'doesNotApply';
}

// The columns a person enters on a register row: the editable ones, but not a signature (a signature is its own act) and not a
// column the server derives. A fixed row's reference cells are `editable: false`, so they are never in this list.
export function registerEnteredColumnKeys(registerKey: string): string[] {
  const config = getRegisterConfig(registerKey);
  return (config?.columns ?? []).filter((c) => c.editable !== false && c.type !== 'signature').map((c) => c.key);
}

// What a column holds on a row nobody has touched: the seeded value of the same fixed row, else the column's own default.
function registerDefaultCell(registerKey: string, rowIndex: number, key: string): unknown {
  const seeded = getRegisterConfig(registerKey)?.fixedRows?.[rowIndex]?.[key];
  return seeded !== undefined ? seeded : createEmptyRegisterRow(registerKey)[key];
}

const emptyCell = (value: unknown): string => (value === undefined || value === null || value === false ? '' : String(value).trim());

export function registerRowHasData(registerKey: string, rowIndex: number, row: RegisterRow): boolean {
  return registerEnteredColumnKeys(registerKey).some((key) => emptyCell(row[key]) !== emptyCell(registerDefaultCell(registerKey, rowIndex, key)));
}

export function registerRowsWithData(project: ProjectData, registerKey: string): number {
  return (project.registers[registerKey] ?? []).filter((row, index) => registerRowHasData(registerKey, index, row)).length;
}

// The rows with every entered column back to what an untouched row holds, and what was in the cells that changed (for the audit
// event). Pure, so the server and the tests use the same reset.
export function clearRegisterEnteredColumns(
  registerKey: string,
  rows: RegisterRow[],
): { rows: RegisterRow[]; cleared: { rowIndex: number; was: Record<string, string | null> }[] } {
  const keys = registerEnteredColumnKeys(registerKey);
  const cleared: { rowIndex: number; was: Record<string, string | null> }[] = [];
  const next = rows.map((row, rowIndex) => {
    const out: RegisterRow = { ...row };
    const was: Record<string, string | null> = {};
    for (const key of keys) {
      const fresh = registerDefaultCell(registerKey, rowIndex, key);
      if (emptyCell(row[key]) === emptyCell(fresh)) continue;
      was[key] = row[key] === undefined || row[key] === null ? null : String(row[key]);
      if (fresh === undefined) delete out[key];
      else out[key] = fresh as RegisterRow[string];
    }
    if (Object.keys(was).length > 0) cleared.push({ rowIndex, was });
    return out;
  });
  return { rows: next, cleared };
}

// Target users that void an acknowledgement (project owner, 2026-11-06). An acknowledgement says "this does not apply to this
// project" about an item whose trigger reads the Gate 02 target users. Ticking a target user that makes the trigger apply (a
// pregnancy, breastfeeding or postpartum user; an infant) would leave that acknowledgement standing over something untrue, and the
// block that held it would vanish until the user was un-ticked again. So while such an acknowledgement exists the user cannot be
// ticked: the acknowledgement is withdrawn first. The same rule covers the infant trigger, which reads the target users in the
// same way.
export const TARGET_USER_TRIGGERS: ReadinessTrigger[] = ['skincareForTwo', 'infantContact', 'pvPmsRequired'];

export interface VoidedAcknowledgement {
  gateId: string;
  itemId: string;
  label: string;
  by: string;
}

export function acknowledgementsVoidedByTargetUsers(
  project: ProjectData,
  proposed: { label: string; selected: boolean }[],
  // The same rule for an answer (foreseeable contact "Yes", surveillance conditions "One or more apply"): changing it must not leave
  // an acknowledgement standing over something it has made untrue.
  assessmentPatch: Partial<ProjectData['assessments']> = {},
): VoidedAcknowledgement[] {
  const current = project.checklists['targetUsers'] ?? [];
  const next: ProjectData = {
    ...project,
    assessments: { ...project.assessments, ...assessmentPatch },
    checklists: {
      ...project.checklists,
      targetUsers: current.map((i) => ({ ...i, selected: proposed.find((p) => p.label === i.label)?.selected ?? i.selected })),
    },
  };
  const out: VoidedAcknowledgement[] = [];
  for (const trigger of TARGET_USER_TRIGGERS) {
    if (evaluateTrigger(project, trigger) !== 'doesNotApply') continue;
    if (evaluateTrigger(next, trigger) === 'doesNotApply') continue;
    for (const [gateId, reqs] of Object.entries(GATE_READINESS)) {
      for (const req of reqs) {
        if (req.trigger !== trigger) continue;
        const acks = (project.readinessAcknowledgements ?? []).filter((a) => a.gateId === gateId && a.itemId === req.id);
        if (acks.length === 0) continue;
        out.push({ gateId, itemId: req.id, label: req.label, by: [...new Set(acks.map((a) => a.acknowledgedByName))].join(', ') });
      }
    }
  }
  return out;
}

export function voidedAcknowledgementsMessage(voided: VoidedAcknowledgement[]): string {
  return listMessage(
    'Withdraw the acknowledgement first:',
    voided.map((v) => `${v.label} (Gate ${Number(v.gateId.replace('SG', ''))}, acknowledged by ${v.by})`),
    'It says this does not apply to the project, and this change would make it apply.',
  );
}

// Locked only when the trigger CERTAINLY does not apply. "Not yet assessed" leaves the table editable: the answer that
// decides it may not be in yet, and a locked table would stop the person who needs to fill it.
export function requirementSectionLockedAsNotApplicable(project: ProjectData, section: string): boolean {
  const trigger = TRIGGER_DEDICATED_SECTIONS[section];
  return !!trigger && evaluateTrigger(project, trigger) === 'doesNotApply';
}

// A row counts as having data when anything a person can enter on it differs from a fresh row. The owner is config-set
// on these tables, not entered, so it does not count and is never cleared.
export function requirementItemHasData(item: RequirementItem): boolean {
  return (
    (item.status ?? 'Not Started') !== 'Not Started' ||
    !!item.priority ||
    !!item.requirementText ||
    !!item.naRationale ||
    !!item.ynna ||
    !!item.evidenceLink ||
    !!item.notes
  );
}

export function requirementSectionRowsWithData(project: ProjectData, section: string): number {
  return (project.requirements[section] ?? []).filter(requirementItemHasData).length;
}

function dedicatedSectionOf(project: ProjectData, home: string | undefined): GeneratedNaEntry['dedicatedSection'] {
  if (home?.startsWith('register:')) {
    const registerKey = home.slice('register:'.length);
    if (!(registerKey in TRIGGER_DEDICATED_REGISTERS)) return undefined;
    return {
      key: registerKey,
      title: getRegisterConfig(registerKey)?.title ?? registerKey,
      rowsWithData: registerRowsWithData(project, registerKey),
      kind: 'register',
    };
  }
  if (!home?.startsWith('requirement:')) return undefined;
  const key = home.slice('requirement:'.length);
  if (!(key in TRIGGER_DEDICATED_SECTIONS)) return undefined;
  const title =
    Object.values(PHASE_CONFIGS)
      .flatMap((p) => p.requirementSections)
      .find((r) => r.key === key)?.title ?? key;
  return { key, title, rowsWithData: requirementSectionRowsWithData(project, key) };
}

// One critical item whose "not applicable" the system wrote and that therefore waits for an acknowledgement
// (or has one). Derived from the config, NOT from the readiness list, so a block can ask for "my" entries without
// evaluating every gate's whole checklist.
export interface GeneratedNaEntry {
  gateId: string;
  itemId: string;
  label: string; // the item's own name
  rationale: string; // the wording that is to be acknowledged
  home?: string;
  state: 'acknowledged' | 'stale' | 'missing';
  by?: string;
  at?: string;
  /** One per function that has to acknowledge this reason, each with who holds it and where it stands. */
  slots: AcknowledgementSlot[];
  /** Set when the block is a table that exists ONLY for the trigger (TRIGGER_DEDICATED_SECTIONS): it is locked while the
   *  trigger does not apply, and acknowledging the N/A clears what was entered in it. */
  dedicatedSection?: { key: string; title: string; rowsWithData: number; kind?: 'register' };
}

export function generatedNaEntries(project: ProjectData): GeneratedNaEntry[] {
  const out: GeneratedNaEntry[] = [];
  for (const [gateId, reqs] of Object.entries(GATE_READINESS)) {
    for (const req of reqs) {
      if (req.tier !== 'Conditional' || !req.trigger || !isCriticalForAcknowledgement(gateId, req.id)) continue;
      if (evaluateTrigger(project, req.trigger) !== 'doesNotApply') continue;
      const rationale = generatedNaRationale(req);
      const { state, slots, by, at } = acknowledgementState(project, gateId, req.id, rationale);
      out.push({
        gateId,
        itemId: req.id,
        label: req.label,
        rationale,
        home: acknowledgementHome(req.check),
        state,
        by,
        at,
        slots,
        dedicatedSection: dedicatedSectionOf(project, acknowledgementHome(req.check)),
      });
    }
  }
  return out;
}

// Every item that bears on whether this gate can pass — Critical next
// actions (F8), the Skincare for Two safety screen (C1), F1/C7 Mandatory
// evidence, and open non-critical next actions (B2) — each carrying whether
// it's currently satisfied. Always includes the always-applicable items
// (next actions) even when there's nothing open, so the UI has a full
// checklist to render (all green) rather than an empty list once the gate
// passes. `decisionOverride` lets a caller ask "if this decision were
// recorded, would the open-next-actions item still be unsatisfied?" without
// having committed it yet — used to validate a pending (unsaved) decision in
// the Phase Gate Flow draft before Save is enabled, and by the store guards
// before committing it. Defaults to the gate's currently committed decision
// when omitted.
// A gate that has been stamped passed (Complete with a Proceed decision) is judged against the company lists as they stood when it
// passed, so a later edit to the Overlay, a market profile or the Claims Library cannot change what it decided (SW-52, Round 5
// question 1(d)). Open gates, and gates with no snapshot, read the live lists.
export function referenceAsOfGate(project: ProjectData, gateId: string): ProjectData {
  const snapshot = project.gateReference?.[gateId];
  if (!snapshot) return project;
  const record = project.gates.find((g) => g.gateId === gateId);
  const stamped = record?.status === 'Complete' && !!record.decision && PASSING_DECISIONS.includes(record.decision);
  return stamped ? { ...project, reference: snapshot } : project;
}

export function gateReadinessChecklist(
  liveProject: ProjectData,
  gateId: string,
  decisionOverride?: GateRecord['decision'],
  // One market's lane (Gates 10-12). The items listed in PER_MARKET_ITEM_IDS are judged on that market's slice; every other item is
  // judged on the whole project, so it still blocks every lane. Omitted: the whole project, exactly as before.
  market?: string,
): GateReadinessItem[] {
  const project = referenceAsOfGate(liveProject, gateId);
  const items: GateReadinessItem[] = [];

  // C1: Skincare for Two hard-blocks Gate 07 until the mandatory maternal and
  // infant-contact safety sections are fully completed — only shown at all
  // when actually triggered for this project (otherwise it isn't part of
  // this gate's readiness). Gives a detailed per-section message; the
  // equivalent F1 readiness check is skipped in the loop below to avoid a
  // duplicate, less specific line.
  if (gateId === 'SG07' && isSkincareForTwoTriggered(project)) {
    const incomplete = skincareForTwoIncompleteSections(project);
    items.push({
      id: 'skincare-for-two',
      label: incomplete.length > 0 ? 'Skincare for Two safety screen incomplete' : 'Skincare for Two safety screen complete',
      ...(incomplete.length > 0 ? { detail: `Still to complete:\n${incomplete.map((i) => `• ${i}`).join('\n')}` } : {}),
      satisfied: incomplete.length === 0,
      hardBlock: true,
      tier: 'Conditional',
      link: phaseSectionLink(gateId, 'sec-requirement-skincareForTwo'),
    });
  }

  // Round 5 question 1(d): a Critical change to the company lists puts release on hold until the impact review is concluded. The
  // release gates cannot pass while it stands, and Proceed with Conditions does not clear it. [ASSUMPTION: R6-Q6]
  if (gateId === 'SG10' || gateId === 'SG11' || gateId === 'SG12') {
    // A hold names the markets it covers (none = all of them): in a market's lane only the holds that reach it count.
    const holds = impactHolds(project).filter((h) => !market || h.markets.length === 0 || h.markets.includes(market));
    items.push({
      id: 'impact-hold',
      label: holds.length > 0 ? 'Release is on hold pending an impact review of a Critical change' : 'No release on hold pending an impact review',
      ...(holds.length > 0
        ? { detail: `On hold for:\n${holds.map((h) => `• ${h.subject} (${h.markets.join(', ') || 'all markets'})`).join('\n')}` }
        : {}),
      satisfied: holds.length === 0,
      hardBlock: true,
      tier: 'Mandatory',
      link: { href: '/' },
    });
  }

  // Round 5 question 10: a change that awaits impact triage holds the readiness of every gate from its earliest affected one onward that
  // has not passed. A gate already recorded as passed keeps its record — it is reopened only when the impact is CONFIRMED. Shown only while
  // a hold exists, so a project with no change in flight sees no extra row. [ASSUMPTION: R6-Q16]
  {
    const holding = changesHoldingGate(project, gateId);
    if (holding.length > 0) {
      items.push({
        id: 'change-hold',
        label: 'A change is awaiting impact triage',
        detail: `Held by:\n${holding.map((c) => `• ${c.changeId} — ${c.trigger || c.affectedArea || 'change'}`).join('\n')}\nQuality's change-control reviewer records whether it is material, and which gates it invalidates.`,
        satisfied: false,
        hardBlock: true,
        tier: 'Mandatory',
        link: { href: `/projects/${project.identity.id}/change-control` },
      });
    }
  }

  // F1 / C7: every item declared for this gate, always shown (2026-07-27:
  // previously a Conditional item whose trigger wasn't active was left off
  // the panel entirely — user-reported as confusing, since it looked like
  // the item was simply missing rather than "checked, and not applicable
  // here". Every item now shows; an inactive trigger reads as satisfied with
  // an explanation, not as absent). Mandatory ones always evaluated for
  // real; Conditional/Supporting ones are marked `advisory` (never blocks —
  // see that field's doc on GateReadinessItem). Two groups, each preserving
  // its own declared order (2026-07-26, user-requested): items the SME
  // actually named in the F1 appendix (`source` omitted) first, exactly as
  // they read it; anything else (`source` set — B3-derived, NPD Roadmap, or
  // a dev decision — see `ReadinessSource`) after. `manual` items (no data
  // source yet) are shown as `pending` instead (also never blocks). The
  // skincareForTwo check is already covered by the dedicated C1 item above,
  // at every tier.
  // The dedicated item above stands in for a skincareForTwo item only while the screen APPLIES. When it does not, the
  // item's generated "not applicable" still has to reach the loop, or a critical one (Gate 7, "Maternal and
  // infant-contact assessment") could never be acknowledged — it used to vanish here (2026-11-05).
  const relevantReqs = (GATE_READINESS[gateId] ?? []).filter(
    (req) => req.check.kind !== 'skincareForTwo' || (!!req.trigger && evaluateTrigger(project, req.trigger) === 'doesNotApply'),
  );
  const orderedReqs = [
    ...relevantReqs.filter((req) => !req.source),
    ...relevantReqs.filter((req) => req.source),
  ];
  for (const req of orderedReqs) {
    // Which items actually block (2026-08-07, rule A1/A3): Mandatory always;
    // Conditional ONLY once its declared trigger is active — which is what the
    // confirmed definition says ("hard-blocks only when its defined trigger
    // applies") and is now enforceable because the SME supplied a trigger
    // condition for every Conditional item. Until then no trigger condition
    // existed at all, so every Conditional item was left advisory; a
    // Conditional item that still declares no `trigger` keeps that treatment,
    // since there is nothing to evaluate. Supporting never blocks.
    // The inactive-trigger branch below returns early, so reaching the
    // evaluated push with a declared trigger means the trigger IS active.
    const blocks = req.tier === 'Mandatory' || (req.tier === 'Conditional' && !!req.trigger);
    const advisory = !blocks || undefined; // omit (not `false`) when it blocks, to keep satisfied items tidy
    // A market's own requirement is judged on that market's slice; anything else on the whole project (see PER_MARKET_ITEM_IDS).
    const laneMarket = market && PER_MARKET_ITEM_IDS.has(req.id) ? market : undefined;
    const laneProject = laneMarket ? marketView(project, laneMarket) : project;
    const triggerState = req.trigger ? evaluateTrigger(laneProject, req.trigger) : undefined;

    // Round 4 question 7, option (b): "not yet assessed" is NOT "does not apply".
    // A Mandatory or Conditional item whose trigger has never been evaluated
    // blocks — "we have not checked" cannot be a reason to pass. A Supporting one
    // warns instead, which is the answer's own carve-out.
    //
    // Rendered as unsatisfied and NOT `pending`: `pending` means "we have no data
    // source for this rule", which is a statement about the app. This is a
    // statement about the project — the data source exists and is empty — and the
    // fix is somebody filling it in, so it must not read as a gap in the software.
    if (triggerState === 'notAssessed') {
      const steps = unassessedSteps(laneProject, req.trigger!);
      items.push({
        id: req.id,
        label: req.label,
        // Two or more things to record: the steps are the instruction (listed under the item); one or none: the paragraph.
        detail:
          steps.length >= 2
            ? 'Not yet assessed: it is unknown whether infants are included. Until every step is recorded, this cannot be treated as not applicable.'
            : steps.length === 1
              ? `Not yet assessed. To do: ${steps[0].label.charAt(0).toLowerCase()}${steps[0].label.slice(1)}.\nUntil it is recorded, this cannot be treated as not applicable.`
              : `Not yet assessed.\n${TRIGGER_UNASSESSED_EXPLANATIONS[req.trigger!]}\nUntil it is recorded, this cannot be treated as not applicable.`,
        ...(steps.length >= 2 ? { parts: steps } : {}),
        satisfied: false,
        hardBlock: req.tier !== 'Supporting',
        advisory: req.tier === 'Supporting' || undefined,
        // The fix is the assessment itself, so link there when the trigger is
        // one of the recorded assessments — it may sit on another gate's tab
        // (the family-use age groups decide the infant pathway at Gates 2–10
        // but are answered at Gate 02).
        // With steps, the link goes to the first one still to do: that block is on the page (a block that does not apply is not drawn).
        link: steps.find((x) => !x.satisfied)?.link ?? assessmentLink(req.trigger!) ?? resolveCheckLink(gateId, req.check),
        ...(assessmentLink(req.trigger!) ? { action: 'Go to the assessment' } : {}),
        source: req.source,
        tier: req.tier,
        coverageNote: req.coverageNote,
      });
      continue;
    }

    // Assessed, and the condition does not hold: automatically satisfied, with the
    // label saying exactly why, rather than being hidden — "not shown" used to read
    // as "forgotten", not "checked and not applicable here".
    //
    // This auto-generated explanation is exactly what Round 4 question 16
    // (2026-08-24) permits — "Users should not be required to retype a reason
    // already deterministically generated by the system" — but the same answer
    // adds that for a safety-, regulatory-, claims- or release-critical item the
    // generated rationale "must still be acknowledged by the responsible reviewer
    // before gate closure". Who the responsible reviewer of an ITEM is (as opposed
    // to a gate, which question 29 defines) is decided in utils/readinessAck.ts
    // [ASSUMPTION: R5-Q6].
    if (triggerState === 'doesNotApply') {
      const rationale = generatedNaRationale(req);
      // The acknowledgement is of a "not applicable" the system wrote for the PROJECT. A lane where the item does not apply while it still
      // applies elsewhere has no such record to acknowledge, so asking for one would deadlock the lane; it is simply not that market's.
      const projectNa = !laneMarket || (req.trigger ? evaluateTrigger(project, req.trigger) === 'doesNotApply' : true);
      if (projectNa && isCriticalForAcknowledgement(gateId, req.id)) {
        // A critical item's generated reason does not close by itself: the
        // responsible reviewer must acknowledge THIS wording. It is a hard block
        // that Proceed with Conditions does not clear — the answer says "before gate
        // closure", and a conditional proceed is a way of closing it.
        const { state, slots, by, at } = acknowledgementState(project, gateId, req.id, rationale);
        const done = state === 'acknowledged';
        items.push({
          id: req.id,
          label: done
            ? rationale
            : `${req.label} — not triggered for this project (${TRIGGER_INACTIVE_EXPLANATIONS[req.trigger!]}); ${
                state === 'stale'
                  ? 'the earlier acknowledgement no longer matches, so it must be acknowledged again'
                  : `${slots.map((x) => x.label).join(' and ')} must acknowledge this reason before the gate can close`
              }`,
          satisfied: done,
          hardBlock: !done,
          advisory: done || undefined,
          // Links to the block that holds the data behind this "not applicable", like every other item: the person who has
          // to acknowledge it, or who disagrees with it, needs to get to that data (2026-11-05).
          link: resolveCheckLink(gateId, req.check),
          source: req.source,
          tier: req.tier,
          coverageNote: req.coverageNote,
          acknowledgement: { state, rationale, by, at, slots },
        });
        continue;
      }
      items.push({
        id: req.id,
        label: rationale,
        satisfied: true,
        hardBlock: false,
        // Deliberately NOT `advisory` from `blocks` above: an item whose
        // trigger does not apply is genuinely non-blocking here, whatever its
        // tier, and rendering it as an ordinary blocking item that happens to
        // be satisfied would overstate what was checked.
        advisory: true,
        link: resolveCheckLink(gateId, req.check),
        source: req.source,
        tier: req.tier,
        coverageNote: req.coverageNote,
      });
      continue;
    }
    if (req.check.kind === 'manual') {
      items.push({ id: req.id, label: req.label, satisfied: false, hardBlock: false, pending: true, advisory, source: req.source, tier: req.tier, coverageNote: req.coverageNote });
      continue;
    }
    // `clearedByConditions` (D4's conditional-acceptance route) gets exactly the
    // treatment the open-non-critical-next-action item below has always had:
    // hardBlock false, and satisfied once Proceed with Conditions is the decision
    // on the table. `decisionOverride` is what makes the Save-guard able to ask
    // "would the decision I am about to record be rejected?".
    // A Conditional item whose trigger APPLIES cannot be closed as "not
    // applicable" (SME rule audit B8, 2026-10-04): the app has just established
    // that it applies, so an N/A on its Key Gate Check row contradicts the record.
    // This is the project owner's 2026-08-12 reasoning for `sg07-screen-check`
    // ("the project already knows"), extended from that one row to every
    // triggered Conditional item [ASSUMPTION: R5-Q29].
    const effectiveCheck =
      req.tier === 'Conditional' && req.trigger && triggerState === 'applies'
        ? withNaInvalidWhen(req.check, req.trigger)
        : req.check;
    const satisfiedNow = evaluateReadinessCheck(laneProject, effectiveCheck, gateId, laneMarket).satisfied;
    const decisionOnTable =
      decisionOverride !== undefined ? decisionOverride : project.gates.find((g) => g.gateId === gateId)?.decision;
    items.push({
      id: req.id,
      label: req.clearedByConditions && !satisfiedNow ? `${req.label} — or record Proceed with Conditions` : req.label,
      satisfied:
        satisfiedNow || (req.clearedByConditions === true && decisionOnTable === 'Proceed with Conditions'),
      hardBlock: blocks && !req.clearedByConditions,
      advisory,
      link: resolveCheckLink(gateId, req.check),
      parts: readinessParts(laneProject, effectiveCheck, gateId, laneMarket),
      ...(req.explain ? { detail: req.explain } : {}),
      source: req.source,
      tier: req.tier,
      coverageNote: req.coverageNote,
    });
  }

  // Next Actions (B2 + F8) — kept last (user-requested, 2026-07-26): every
  // other item above is specific evidence tied to this gate's own subject
  // matter, while Next Actions are a general project-management backstop
  // that applies at every gate the same way. Two separate items, kept next
  // to each other, because they differ in severity: Critical ones hard-block
  // regardless of decision, while the rest only block a plain Proceed and
  // are specifically allowed to stay open under Proceed with Conditions.
  // Merging them into one item would hide which severity is actually the
  // problem and make the "clears with Proceed with Conditions" note (only
  // true for the non-critical item) ambiguous.
  // [ASSUMPTION: R5-Q60] (answered, Round 5 question 24(a): it blocks both decisions) F8 says only that Critical actions "prevent normal gate
  // closure"; reading "normal" as every decision is ours.
  // [ASSUMPTION: R5-Q61] Only OPEN Critical actions block. Once a Critical action is
  // Closed or Cancelled it no longer counts, so the gate can pass on a plain Proceed.
  // The SME's B2 says all actions should normally be completed before closure and F8
  // names only open Critical actions as blocking; that a once-Critical gate must still
  // use Proceed with Conditions is not in either, so it is not enforced.
  // In a market's lane only the actions of that market and the ones that name no market count.
  const actionsView = market ? marketView(project, market) : project;
  const criticalOpen = openNextActions(actionsView, gateId).filter((a) => a.priority === 'Critical');
  items.push({
    id: 'critical-next-actions',
    label:
      criticalOpen.length > 0
        ? `${criticalOpen.length} open Critical next action${criticalOpen.length > 1 ? 's' : ''} — must be closed before the gate can pass (Critical blocks even Proceed with Conditions)`
        : 'No open Critical next actions',
    satisfied: criticalOpen.length === 0,
    hardBlock: true,
    link: phaseSectionLink(gateId, 'sec-next-actions'),
  });

  const record = project.gates.find((g) => g.gateId === gateId);
  const decision = decisionOverride !== undefined ? decisionOverride : record?.decision;
  // [ASSUMPTION: R6-Q59] Only this gate's own actions count: an action carried past an earlier gate never blocks a later one, and no gate
  // requires every carried action to be closed. Which gate should is the SME's decision (the SME's B2 answer names none).
  const otherOpen = openNextActions(actionsView, gateId).filter((a) => a.priority !== 'Critical');
  items.push({
    id: 'open-next-actions',
    label:
      otherOpen.length > 0
        ? `${otherOpen.length} open next action${otherOpen.length > 1 ? 's' : ''} — complete them or record Proceed with Conditions`
        : 'No open next actions',
    satisfied: otherOpen.length === 0 || decision === 'Proceed with Conditions',
    hardBlock: false,
    link: phaseSectionLink(gateId, 'sec-next-actions'),
  });

  // Register closing (2026-08-27, user-requested) — kept last, alongside Next
  // Actions: a general precondition that applies the same way at every gate,
  // not evidence specific to this gate's own subject matter. Always a hard
  // block, never cleared by Proceed with Conditions — closing is the whole
  // point of the mechanism, not a soft nicety.
  items.push(...unclosedRegistersBlocking(project, gateId));

  // `everyMarketGateSignedOff` (Gate 11 needs Gate 10 signed for every market) is NOT a signature of this gate: it is a prerequisite, so it is
  // listed first among the work, not last (2026-12-05).
  // The gate sign-off goes LAST (user-reported 2026-10-07): the panel reads as
  // the order the work happens — evidence, then next actions, then the three
  // signatures that attest to all of it. Declared order in GATE_READINESS has
  // the sign-off item ahead of the B3-derived evidence items, which put it above
  // work that has to be finished before anyone can sign.
  const signOffIds = new Set(
    relevantReqs.filter((r) => r.check.kind === 'gateSignedOff').map((r) => r.id),
  );
  const criticalIds = new Set(
    relevantReqs
      .filter((r) => r.tier === 'Conditional' && !!r.trigger && isCriticalForAcknowledgement(gateId, r.id))
      .map((r) => r.id),
  );
  for (const item of items) if (criticalIds.has(item.id)) item.critical = true;
  for (const item of items) if (signOffIds.has(item.id)) item.signature = true;
  const ordered = sortByWorkflow(gateId, items);
  if (market) {
    const marketItems = new Set(['impact-hold', 'critical-next-actions', 'open-next-actions']);
    for (const i of ordered) i.scope = PER_MARKET_ITEM_IDS.has(i.id) || marketItems.has(i.id) ? 'market' : 'project';
  }
  return ordered;
}

// The order the readiness list is shown in: the order the work happens (config/readinessOrder.ts). Holds first, then the gate's content items in
// the order the table gives them, then the open next actions, the registers still to close, the Phase Gate Flow card, and the signatures
// last. Stable: items the table does not name keep their relative position, after the named ones.
export function workflowRank(gateId: string, item: { id: string; signature?: boolean }): number {
  if (item.signature) return 5000;
  if (item.id.endsWith('-gate-flow')) return 1100;
  if (item.id === 'change-hold' || item.id === 'impact-hold') return 0;
  const tail = ['critical-next-actions', 'open-next-actions', 'unclosed-registers'].indexOf(item.id);
  if (tail >= 0) return 1000 + tail;
  const at = (READINESS_WORKFLOW_ORDER[gateId] ?? []).indexOf(item.id);
  return at >= 0 ? 100 + at : 900;
}
export function sortByWorkflow<T extends { id: string; signature?: boolean }>(gateId: string, items: readonly T[]): T[] {
  return items
    .map((item, index) => ({ item, index, rank: workflowRank(gateId, item) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((x) => x.item);
}

// Every register whose OWN highest listed gate (gateRefHighestGateId) is at
// or before the gate being evaluated must be closed (Review owner + Co-sign
// both signed) before that gate may pass — closing is now a PRECONDITION for
// the gate, not a consequence of it having passed (contrast isGateRefLocked,
// which still applies independently — see the guard in setRegisterRows).
// Cumulative by design: once a register closes it can only reopen via
// Backtrack, which also reopens the gate range that depended on it, so an
// already-closed register showing satisfied at every later gate is the
// steady-state, not clutter — an unsatisfied item this far down the gate
// sequence means something is genuinely inconsistent (the same class of
// problem verify:scaffold's other sweeps exist to catch).
//
// [ASSUMPTION: R5-Q21] — the whole register-closing mechanism this function
// enforces is a new rule, not transcribed from the workbook; built on the
// project owner's own instruction before asking the SME team — see
// docs/rules/F1_Per_Gate_Open_Questions.md.
//
// ONE combined item, not one per register (2026-08-27, user-reported): a
// project that has closed nothing yet — the state of every project right
// after this feature ships — piled up 72 separate "must be closed..." lines
// on Gate 12 alone (68 closeable registers total), each repeating the same
// boilerplate sentence. The underlying rule stays exactly as strict (Gate 12
// genuinely cannot pass while any of them is open), only the PRESENTATION
// collapses to one line so the panel stays readable.
function unclosedRegistersBlocking(project: ProjectData, gateId: string): GateReadinessItem[] {
  // SW-36: a register is closed PER GATE. This gate needs the closure of every register its readiness reads (and of the registers it
  // is the last gate of), each signed by the Review owner and Co-sign for THIS gate — a closure given for an earlier gate does not count.
  const relevant = requiredRegisterClosures(gateId)
    .map(({ registerKey }) => REGISTER_CONFIGS.find((c) => c.key === registerKey))
    .filter((c): c is RegisterConfig => !!c);
  if (relevant.length === 0) return [];
  const closedOf = (key: string) =>
    isRegisterClosed(closureStateAt(project, key, gateId), registerClosureRoles(REGISTER_CONFIGS.find((c) => c.key === key)!, gateId));
  const unclosed = relevant.filter((config) => !closedOf(config.key));
  // One row per register, in workbook order, each with the page that closes it.
  const list = {
    title: `Registers that must be closed for ${gateId}`,
    rows: relevant.map((c) => ({ key: c.key, title: c.title, done: closedOf(c.key), href: `/registers/reg/${c.key}` })),
  };
  if (unclosed.length === 0) {
    return [
      {
        id: 'unclosed-registers',
        label: `${relevant.length} register(s) closed for this gate (signed by the roles each one names)`,
        satisfied: true,
        hardBlock: true,
        list,
      },
    ];
  }
  return [
    {
      id: 'unclosed-registers',
      label: `${unclosed.length} of ${relevant.length} register(s) must be closed for this gate (signed by the roles each one names) before it can pass`,
      satisfied: false,
      hardBlock: true,
      list,
    },
  ];
}

// Blockers that even a "Proceed with Conditions" decision cannot clear —
// the `gateReadinessChecklist` items still unsatisfied, restricted to the
// ones that hard-block. Used by the UI to disable "Proceed with Conditions"
// too, not just plain "Proceed" — see `gateBlockers` below for the softer,
// PwC-clearable open-next-action case this deliberately excludes.
export function hardGateBlockers(project: ProjectData, gateId: string, market?: string): GateBlocker[] {
  return gateReadinessChecklist(project, gateId, undefined, market)
    .filter((item) => item.hardBlock && !item.satisfied && !item.pending && !item.advisory)
    .map(({ satisfied: _satisfied, ...blocker }) => blocker);
}

// Reasons the gate cannot pass yet even with a positive decision recorded —
// every unsatisfied `gateReadinessChecklist` item (hard and soft alike).
// `decisionOverride` lets a caller ask "if this decision were recorded,
// would it still be blocked?" without having committed it yet — used to
// validate a pending (unsaved) decision in the Phase Gate Flow draft before
// Save is enabled, and by the store guards before committing it.
export function gateBlockers(
  project: ProjectData,
  gateId: string,
  decisionOverride?: GateRecord['decision'],
  market?: string,
): GateBlocker[] {
  return gateReadinessChecklist(project, gateId, decisionOverride, market)
    .filter((item) => !item.satisfied && !item.pending && !item.advisory)
    .map(({ satisfied: _satisfied, ...blocker }) => blocker);
}

export function isGatePassed(project: ProjectData, gateId: string): boolean {
  const r = project.gates.find((g) => g.gateId === gateId);
  if (!(r?.status === 'Complete' && !!r.decision && PASSING_DECISIONS.includes(r.decision))) {
    return false;
  }
  return gateBlockers(project, gateId).length === 0;
}

// ---------------------------------------------------------------------------
// Gates 10-12 per market (Round 5 question 19(b), answered 2026-11-05: "Choose (ii). Gates 10-12 open, sign and pass per market, after the
// shared Gates 1-9 prerequisites. Vietnam can release when its own Gate 10 and Gate 11 are satisfied while Australia remains pending. ...
// Shared formula/safety issues still affect every relevant market; one market's dossier delay does not block the rest.")
//
// A market's lane at a per-market gate PASSES when everything that gate asks of THAT market is met — its own items are judged on its slice
// of the data and every shared item (formula, safety, claims, changes holding the gate) still blocks every lane (PER_MARKET_ITEM_IDS) —
// and its three signatures stand with the approver's Proceed / Proceed with Conditions, which IS that market's gate decision. The project's
// gate row stays a roll-up: it passes when every lane has (isGatePassed above, unchanged), and it is what Phase 4 completion reads. A lane
// OPENS when the shared prerequisites (Gates 1-9, Phase 3) are done and the same market passed the gate before it. Derived from the lanes
// every time, never stored, so the roll-up cannot disagree with them. [ASSUMPTION: R6-Q27]
// ---------------------------------------------------------------------------
export function marketGatePassed(project: ProjectData, gateId: string, market: string): boolean {
  if (!isPerMarketGate(gateId)) return isGatePassed(project, gateId);
  if (!gateSignOffMarkets(project, gateId).includes(market)) return false;
  if (unsignedGateLanes(marketView(project, market), gateId).length > 0) return false;
  return gateBlockers(project, gateId, undefined, market).length === 0;
}

// The shared prerequisites of the per-market gates: every gate before Gate 10 passed, and Phase 3 complete.
export function sharedPrerequisitesDone(project: ProjectData): boolean {
  return currentGateIndex(project) >= gateIndex(PER_MARKET_GATES[0]);
}

// A market's lane at a per-market gate is open for work: the shared prerequisites are done and the market passed the gate before it (Gate 10
// has none before it among the lanes). A market that is not a lane of the gate (withdrawn, or not on the project) has no open lane.
export function isGateLaneOpen(project: ProjectData, gateId: string, market: string): boolean {
  if (!isPerMarketGate(gateId)) return false;
  if (!gateSignOffMarkets(project, gateId).includes(market)) return false;
  if (!sharedPrerequisitesDone(project)) return false;
  const position = PER_MARKET_GATES.indexOf(gateId);
  return position === 0 || marketGatePassed(project, PER_MARKET_GATES[position - 1], market);
}

// Where one market stands across Gates 10-12 and how many are ready — the roll-up the Overview shows. "Ready" is a market that has passed
// Gate 11 (it can release); a market that has passed Gate 12 too has finished its post-launch lane.
export interface MarketGateStanding {
  market: string;
  withdrawn: boolean;
  passed: string[]; // the per-market gates this market has passed
  openGate?: string; // the per-market gate it is working on now
  ready: boolean; // passed Gate 11
}
export function marketGateStandings(project: ProjectData): MarketGateStanding[] {
  const active = new Set(gateSignOffMarkets(project, 'SG10').filter((m): m is string => !!m));
  const lanes = new Set(PER_MARKET_GATES.flatMap((g) => gateSignOffMarkets(project, g)).filter((m): m is string => !!m));
  return project.identity.markets
    .filter((m) => lanes.has(m) || active.has(m))
    .map((market) => {
      const passed = PER_MARKET_GATES.filter((g) => marketGatePassed(project, g, market));
      const openGate = PER_MARKET_GATES.find((g) => !passed.includes(g) && isGateLaneOpen(project, g, market));
      return { market, withdrawn: !active.has(market), passed, openGate, ready: passed.includes('SG11') };
    });
}

export type MarketsReadySummary = 'No markets' | 'No market ready' | 'Some markets ready' | 'All markets ready';
// A derived summary, never a substitute for the per-market records. Markets that left (withdrawn) do not hold it back.
export function marketsReadySummary(project: ProjectData): { state: MarketsReadySummary; ready: number; total: number } {
  const standings = marketGateStandings(project).filter((s) => !s.withdrawn);
  const ready = standings.filter((s) => s.ready).length;
  const total = standings.length;
  const state: MarketsReadySummary = total === 0 ? 'No markets' : ready === 0 ? 'No market ready' : ready === total ? 'All markets ready' : 'Some markets ready';
  return { state, ready, total };
}

// Work is marked Complete but a passing decision (Proceed / Proceed with
// Conditions) has not been recorded yet — the gate is Pending (rule B1).
export function isAwaitingDecision(project: ProjectData, gateId: string): boolean {
  const r = project.gates.find((g) => g.gateId === gateId);
  return r?.status === 'Complete' && !isGatePassed(project, gateId);
}

// ---------------------------------------------------------------------------
// Gate-level evidence edit lock (2026-07-23, user-requested)
// ---------------------------------------------------------------------------
//
// Once a gate has PASSED, the evidence tied to it is READ-ONLY: correcting a
// passed gate's data must go through Backtrack (which un-passes the gate and
// reopens it for rework), never a silent in-place edit ("no silent
// corrections", B4). Not-yet-passed gates (the current gate and future ones)
// stay editable, so entering data early / pre-work on later gates is still
// allowed. A page or register used across SEVERAL gates (config `gate` like
// '04/07' — e.g. Ingredient Substitution Evidence, used at Gate 04 and again
// at Gate 07) only locks once EVERY one of those gates has passed, so it stays
// editable through the last gate that still relies on it.
//
// `gateRef` is a config `gate` string: a single number ('04'), a slash list
// ('04/07', '05/07/10'), 'ALL', or undefined. 'ALL'/undefined never lock
// (cross-cutting evidence like the Evidence Summary or Change Control).
//
// Which gates a config `gate` string refers to, as gate ids. Empty for
// 'ALL'/undefined/unparseable (i.e. "not tied to specific gates" — never
// locks). Exported so the Gate Rules & Sheet Map page can display the same
// lock rule this function enforces without re-implementing the parsing.
// Accepts '/' and '-' as separators: phases.ts writes the Testing Families
// checklist section as '08-09' while every register uses '04/07' — both mean
// the same "these gates" list (fixed 2026-07-25: the dash form used to parse
// to nothing, so that one section could never lock).
export function isGateRefLocked(project: ProjectData, gateRef: string | undefined): boolean {
  const gateIds = gateRefGateIds(gateRef);
  if (gateIds.length === 0) return false;
  return gateIds.every((id) => isGatePassed(project, id));
}

// The HIGHEST gate a config `gate` string refers to, by numeric position —
// NOT the last one written (a spec could in principle list them out of
// order) and NOT the same thing `isGateRefLocked` computes (that one needs
// EVERY listed gate passed; this needs just the furthest one). Added
// 2026-08-27 for register closing (below): a register must be CLOSED before
// this gate may pass, mirroring the same "the register stays relevant
// through its last listed gate" reasoning isGateRefLocked already uses for
// unlocking. Undefined for 'ALL'/unset — those never gate a closing
// requirement either, same as they never lock.
export function gateRefHighestGateId(gateRef: string | undefined): string | undefined {
  const gateIds = gateRefGateIds(gateRef);
  if (gateIds.length === 0) return undefined;
  return gateIds.reduce((highest, id) => (gateIndex(id) > gateIndex(highest) ? id : highest));
}

// ---------------------------------------------------------------------------
// Phase completion (rule B3)
// ---------------------------------------------------------------------------

export function isPhaseApproved(project: ProjectData, phase: number): boolean {
  const closure = project.phaseClosures[phase];
  if (!closure) return false;
  // D1: a signature is an authenticated act, so "approved" keys on the
  // server-recorded signer + timestamp, never on typed text (a name could be
  // typed by anyone, including for somebody else — see isSignedOff).
  // Signed AND positive (SME rule audit B6, 2026-10-04): "Approved by" signing
  // Hold used to close the phase, because only the signature was read.
  const approval = closure.signOffs.find((s) => s.role === 'Approved by');
  return isSignedOff(approval) && GATE_PASSING_DECISIONS.includes(approval?.decision ?? '');
}

// SW-22 (2026-10-09): once any of a phase's three signatures stands, the data that signature covers
// and that no gate locks — the 8 Angles, the evidence summary, the pre-work acceptance and, for
// Phase 4, the requirement rows that belong to no gate ('ALL', the change-control closure checks) —
// is read-only. The gates' own evidence
// is already frozen by the gates, so what the phase signature adds is exactly this list. To change
// any of it the signer withdraws the signature (which needs a reason), so a change can never happen
// silently under a signature.
export function isPhaseDataLocked(project: ProjectData, phase: number): boolean {
  return (project.phaseClosures[phase]?.signOffs ?? []).some((s) => isSignedOff(s));
}

export const PHASE_DATA_LOCKED_REASON =
  'This phase has been signed off, so it is read-only — withdraw its signature first (with a reason) to change it.';

export function isLastGateOfPhase(index: number): boolean {
  const meta = GATES[index];
  return !!meta && GATES[index + 1]?.phase !== meta.phase;
}

function phaseGateNumbers(phase: number): string[] {
  return GATES.filter((g) => g.phase === phase).map((g) => g.number);
}

export interface PhaseCompletionChecklist {
  gatesPassed: boolean;
  keyChecksDone: boolean; // every key gate check done/Y or justified N/A
  anglesCovered: boolean; // every angle covered/Y or justified N/A
  actionsClosed: boolean; // no open next actions, except under Proceed with Conditions
  // F13/B5: for phase > 1, the responsible owner must formally accept any
  // pre-work before the phase can close — always true for phase 1 (nothing
  // can be "pre-work" before the very first phase).
  preWorkAccepted: boolean;
  signOffsComplete: boolean; // Prepared + Reviewed + Approved all signed
  canSignOff: boolean; // sign-off unlocks only once the sections above are done
  complete: boolean;
}

export function phaseCompletionChecklist(project: ProjectData, phase: number): PhaseCompletionChecklist {
  const phaseGates = GATES.filter((g) => g.phase === phase);
  const gatesPassed = phaseGates.every((g) => isGatePassed(project, g.id));

  // N/A counts as complete only when justified (notes / comments recorded).
  const numbers = phaseGateNumbers(phase);
  const checks = project.gateChecks.filter(
    (c) => numbers.includes(c.gate) || (phase === 4 && c.gate === 'ALL'),
  );
  const keyChecksDone = checks.every(
    (c) =>
      (c.done && c.ynna === 'Y') ||
      (c.ynna === 'NA' && !!c.notes?.trim() && !gateCheckNeverNotApplicable(c.gate, c.check)) ||
      !!gateCheckExemption(project, c.gate, c.check),
  );

  const closure = project.phaseClosures[phase];
  const anglesCovered = (closure?.angles ?? []).every(
    (a) => (a.covered && a.ynna === 'Y') || (a.ynna === 'NA' && !!a.comments?.trim()),
  );

  const actionsClosed = phaseGates.every((g) => {
    const record = project.gates.find((r) => r.gateId === g.id);
    const open = openNextActions(project, g.id);
    // F8: a Critical action is never "closed enough" — it blocks even under
    // Proceed with Conditions.
    if (open.some((a) => a.priority === 'Critical')) return false;
    return open.length === 0 || record?.decision === 'Proceed with Conditions';
  });

  const signOffsComplete =
    (closure?.signOffs ?? []).length > 0 && (closure?.signOffs ?? []).every(isSignedOff);

  // Round 5 question 27: pre-work is settled when no marked entry of the phase is still waiting for its owner's decision (or was rejected and not redone).
  const preWorkAccepted = phase === 1 || pendingPreWork(project, phase).length === 0;

  const canSignOff = gatesPassed && keyChecksDone && anglesCovered && actionsClosed && preWorkAccepted;

  return {
    gatesPassed,
    keyChecksDone,
    anglesCovered,
    actionsClosed,
    preWorkAccepted,
    signOffsComplete,
    canSignOff,
    complete: canSignOff && signOffsComplete,
  };
}

export function isPhaseComplete(project: ProjectData, phase: number): boolean {
  return phaseCompletionChecklist(project, phase).complete;
}

// ---------------------------------------------------------------------------
// Sequential unlocking
// ---------------------------------------------------------------------------

// Index of the gate currently open for work: the first gate that is not yet
// passed, or a phase-closing gate whose phase is not yet fully complete.
export function currentGateIndex(project: ProjectData): number {
  for (let i = 0; i < GATES.length; i++) {
    const meta = GATES[i];
    if (!isGatePassed(project, meta.id)) return i;
    if (isLastGateOfPhase(i) && !isPhaseComplete(project, meta.phase)) return i;
  }
  return GATES.length;
}

// B4 ("no silent corrections"): only the single gate currently open for work
// may have its Phase Gate Flow fields edited directly. An already-PASSED
// gate is not "unlocked" for editing — correcting it must go through
// Backtrack (which snapshots the prior state and invalidates downstream
// approvals), never a silent direct edit. Previously this allowed any gate
// at or before the current index (`<=`), which let earlier passed gates be
// edited in place with no audit trail — tightened to `===` to match this
// function's own documented intent ("the single gate currently open for
// work", see CLAUDE.md).
export function isGateUnlocked(project: ProjectData, gateId: string): boolean {
  if (gateIndex(gateId) === currentGateIndex(project)) return true;
  // Round 5 question 19(b): a per-market gate is also open while some market's lane at it is — Vietnam works Gate 11 while Australia is
  // still at Gate 10 — so the gate row and the lane can be worked without waiting for the slowest market.
  return isPerMarketGate(gateId) && gateSignOffMarkets(project, gateId).some((m) => !!m && isGateLaneOpen(project, gateId, m) && !marketGatePassed(project, gateId, m));
}

// The readiness items of a gate that read its own sign-off. They can only be satisfied BY signing, so the screen must not count them among what blocks signing: Gate 7
// has two (`sg07-signoff` and `sg07-reviewer`), and the panel excluded only the first, which left Gate 7 impossible to sign (found 2026-12-02).
export function gateSignOffItemIds(gateId: string): string[] {
  return (GATE_READINESS[gateId] ?? []).filter((r) => r.check.kind === 'gateSignedOff' || r.check.kind === 'everyMarketGateSignedOff').map((r) => r.id);
}

// A closing signature attests to a register as a gate's evidence, so it is given when that gate is open for work — not while the project is still at an
// earlier gate (the Evidence Plan page offered the Gate 5 and Gate 8 closings at Gate 3 and accepted the signature). Entering data ahead of time stays
// possible (pre-work); only the attestation waits. Returns the reason in words, or undefined when it is time.
export function closureNotYetDue(project: ProjectData, gateId: string): string | undefined {
  if (gateIndex(gateId) <= currentGateIndex(project) || isGateUnlocked(project, gateId)) return undefined;
  const current = GATES[currentGateIndex(project)];
  return `${gateId} is not open yet${current ? ` — the project is at ${current.id}` : ''}. A close-out is signed once its gate is open for work.`;
}

// The gate `number` (e.g. '01') of the gate currently open for work, for UI
// highlighting — undefined once every gate has passed.
export function currentGateNumber(project: ProjectData): string | undefined {
  return GATES[currentGateIndex(project)]?.number;
}

export type GateState = 'passed' | 'current' | 'locked' | 'hold' | 'gap';

export function gateState(project: ProjectData, gateId: string): GateState {
  const record = project.gates.find((g) => g.gateId === gateId);
  if (record?.status === 'Hold') return 'hold';
  if (record?.status === 'Gap') return 'gap';
  if (isGatePassed(project, gateId)) return 'passed';
  const idx = gateIndex(gateId);
  const current = currentGateIndex(project);
  // A per-market gate ahead of the project's current gate is still current for the markets that reached it (question 19(b)).
  if (idx > current && isPerMarketGate(gateId) && isGateUnlocked(project, gateId)) return 'current';
  return idx > current ? 'locked' : 'current';
}

export type PhaseProgressState = 'completed' | 'current' | 'locked';

export interface PhaseProgress {
  state: PhaseProgressState;
  passedGates: number;
  totalGates: number;
  approved: boolean;
  awaitingApproval: boolean; // all gates passed but closure conditions/sign-off pending
}

export function phaseProgress(project: ProjectData, phase: number): PhaseProgress {
  const phaseGates = GATES.filter((g) => g.phase === phase);
  const passedGates = phaseGates.filter((g) => isGatePassed(project, g.id)).length;
  const checklist = phaseCompletionChecklist(project, phase);
  const allPassed = passedGates === phaseGates.length;
  const current = currentGateIndex(project);
  const firstIdx = gateIndex(phaseGates[0].id);

  let state: PhaseProgressState;
  if (checklist.complete) state = 'completed';
  else if (current >= firstIdx) state = 'current';
  else state = 'locked';

  return {
    state,
    passedGates,
    totalGates: phaseGates.length,
    approved: isPhaseApproved(project, phase),
    awaitingApproval: allPassed && !checklist.complete,
  };
}

export function hasReachedPhase(project: ProjectData, phase: number): boolean {
  return phaseProgress(project, phase).state !== 'locked';
}

export function positionSentence(project: ProjectData): string {
  const idx = currentGateIndex(project);
  if (idx >= GATES.length) return 'All 12 gates are complete.';
  const meta = GATES[idx];
  return `The project is currently at Gate ${meta.number} (Phase ${meta.phase}).`;
}
