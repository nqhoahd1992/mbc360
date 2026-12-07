// Generic work-item status, used by Requirement / Evidence / Change / CAPA rows.
export type WorkStatus = 'Not Started' | 'In Progress' | 'Completed' | 'On Hold' | 'Backtracked';
// A requirement row may additionally be dispositioned 'N/A' where its section
// declares `allowNotApplicable` (Round 4 question 21, 2026-08-29). Kept OUT of
// `WorkStatus` itself: that type is shared with Evidence / Change / CAPA rows,
// and widening it there would silently offer a disposition nobody asked for on
// three other tables.
// Since 2026-10-16 a plain string: the phase tables take the workbook's own lists (Stage status, compartment status), so
// the set depends on the section (`statusOptions` in phases.ts) rather than on one union.
export type RequirementStatus = string;

// Gate "Stage status" — matches the real MBc360 workbook dropdown exactly
// (Not Started, In Progress, Complete, Gap, Hold, N/A).
export type StageStatus = 'Not Started' | 'In Progress' | 'Complete' | 'Gap' | 'Hold' | 'N/A';

// Gate "Gate decision" — matches the real MBc360 workbook dropdown exactly
// (Proceed, Proceed with Conditions, Hold, Backtrack, N/A). Also reused for the
// phase closure sign-off Decision column, which uses the same list in the source file.
export type GateDecision = 'Proceed' | 'Proceed with Conditions' | 'Hold' | 'Backtrack' | 'N/A';

export type YNNA = 'Y' | 'N' | 'NA';

// The company's one severity scale (Round 4 questions 3, 33(a) and 34(a), all
// 2026-08-24). Three separately-asked questions returned the same four levels, and
// all three said the same thing about the top one: "Critical remains a distinct
// level above High" — so folding Critical into High, which `changeImpact.ts` used
// to do, was wrong.
//
// Before this the repo held THREE copies of the idea: this type at three levels,
// `SAFETY_FINDING_SEVERITY_OPTIONS` as a second three-level list, and the various
// two-value Open/Closed lists. One scale now, defined once.
//
// `CapaRecord.severity` shares the type and therefore gains `Critical` as well.
// No answer asked for that, and it is disclosed rather than silent: it changes no
// rule (no readiness check reads CAPA severity — verified) and the alternative was
// a fourth private vocabulary, which is the exact problem this consolidation
// exists to remove.
export const RISK_LEVELS = ['Low', 'Medium', 'High', 'Critical'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

// Graded blocking (question 33 for safety findings, question 3 for gaps, question
// 34 for change controls). The three answers agree on the shape: the top two
// levels stop a gate outright, `Medium` may be carried under Proceed with
// Conditions when formally accepted and controlled, and `Low` warns.
export const RISK_LEVELS_HARD_BLOCKING: readonly RiskLevel[] = ['Critical', 'High'];

// Round 4 question 3 (2026-08-24), which also closes Round-2 A1 — the general
// definition of "critical" that had been open since 21 July.
//
// "A gap must carry its own formal criticality assessment… Criticality is assessed
// by a suitably qualified reviewer, not decided informally during the
// gate-decision step." That last clause is the whole point: a `Gap` status used to
// block a plain Proceed and allow Proceed with Conditions, with nothing anywhere
// recording HOW serious the gap was — so the seriousness was decided implicitly,
// by whoever picked the decision, and left no trace.
export const GAP_IMPACT_CATEGORIES = [
  'Safety',
  'Regulatory',
  'Claims',
  'Quality',
  'Efficacy',
  'Release',
  'Commercial',
  'Other',
] as const;

// ---------------------------------------------------------------------------
// Company-level controlled reference data (Round 4 questions 4, 17 and 28 —
// 2026-08-24).
//
// These shapes live here, in the canonical data model, rather than beside the
// rules that read them, because `ProjectData.reference` below carries them and
// this file imports nothing — see the note there for why a project holds a
// resolved copy at all. The RULES about them (who may edit, the enhanced-PMS
// condition list, the review schedule, the risk-flag predicates) stay in
// `config/referenceData.ts`, which re-exports these types so a caller reading
// about reference data has one place to import from.
// ---------------------------------------------------------------------------

// Round 4 question 4. What Regulatory records per market — "whether each market
// requires particular adverse-event reporting, PMS records or review intervals" —
// plus the two fields other answers need from the same place: question 35(b)'s
// required dossier type, and question 27's per-market claim restriction.
export interface MarketProfile {
  id: string;
  market: string;
  adverseEventReporting: boolean;
  pmsRecordsRequired: boolean;
  // Months. Undefined means "use the company default schedule" from question 13
  // (1 / 3 / 12 then annually), NOT "no review" — every marketed product needs a
  // baseline review, so absence can never mean none.
  reviewIntervalMonths?: number;
  // One of question 4's fourteen enhanced-review conditions is "market-specific
  // vigilance requirement". This is that flag, set by Regulatory per market.
  enhancedSurveillance: boolean;
  dossierType?: string;
  claimRestrictions?: string;
  // SME Round 3 A2 — market-specific pack requirements (language, warnings,
  // ingredient declaration, responsible party, notification numbers, pack size,
  // tamper evidence, barcode, recycling marks, primary/secondary information).
  packRequirements?: string;
  // Round 5 question 30: a blank requirements block is UNASSESSED; "not applicable" is a reviewed answer that needs its rationale.
  // Who reviewed the pack answer and when is written by the server (never taken from the request).
  packRequirementsNa?: boolean;
  packRequirementsRationale?: string;
  packRequirementsReviewedBy?: string;
  packRequirementsReviewedAt?: string;
  effectiveFrom?: string;
  evidenceLink?: string;
  reviewDate?: string;
  notes?: string;
  revision: number;
  updatedBy?: string;
  updatedAt?: string;
}

// Round 4 question 17 (2026-08-24). The eleven risk classifications, transcribed
// verbatim from the answer's own list.
export const RM_RISK_FLAGS = [
  'Fragrance',
  'Essential oil',
  'Botanical extract',
  'Protein',
  'Known allergen',
  'Residual-solvent risk',
  'Heavy-metal risk',
  'Microbiological risk',
  'Restricted impurity',
  'Processing residue',
  'Variable natural-source composition',
] as const;
export type RmRiskFlag = (typeof RM_RISK_FLAGS)[number];

// One material's entry in the shared Raw Material Risk Overlay.
//
// "This is not a second raw-material master. It stores only MBc360-specific risk
// classifications the API does not expose." Hence OVERLAY: keyed to the Cosmetri
// raw-material id, holding nothing Cosmetri already provides — no trade name, no
// supplier, no INCI. If Cosmetri ever exposes these fields, the answer says the
// overlay migrates there, and keying it this way is what makes that possible.
//
// Why this is not a per-project column: we reported to the team ourselves that a
// per-project version would be "the most repetitive data-entry burden in anything
// discussed so far" — whether a material contains essential oils does not change
// from project to project. The answer agreed: "Do not re-enter this per project."
export interface RawMaterialRisk {
  id: string;
  // `RM-{Cosmetri numeric id}` — the same key `BomLine.rmCode` and the Supplier &
  // RM Evidence register already use, so the overlay joins to a material by the
  // identifier the app already carries rather than by trade name (which the
  // Cosmetri join is known to get wrong or blank — see the A3 notes in CLAUDE.md).
  rmCode: string;
  // Kept for the human reading the admin table. Display only: the authority on
  // what this material IS remains Cosmetri, per the read-only rule A3.
  displayName?: string;
  // An entry with an EMPTY list is a real answer — "assessed, no risk flag" — and
  // is not the same as having no entry at all, which means nobody has classified
  // the material. The Gate 4 trigger depends on that distinction.
  flags: RmRiskFlag[];
  evidenceLink?: string;
  reviewDate?: string;
  notes?: string;
  revision: number;
  updatedBy?: string;
  updatedAt?: string;
}

// The company reference data a rule may need while evaluating one project.
//
// Why a project carries this at all: the rule engine in `utils/gateProgress.ts` is
// a set of pure functions over `ProjectData`, called from ~50 places in the web app
// and from every server-side guard. Two Round 4 answers put company data inside
// those rules (question 17's risk overlay at Gate 4, question 4's market
// restriction in C1), so the engine needs to see it. Threading a second argument
// through every call site would have been the alternative; resolving it once, where
// both sides of the join are available, and handing the engine one object keeps the
// functions pure and the signatures unchanged.
//
// It is a READ-ONLY snapshot, filled by the API when it maps a project and
// refreshed on every read. No store action writes it, and it is deliberately not
// somewhere a project can edit — question 28's "projects read from the library but
// do not directly edit it" applies to all three datasets.
// Deliberately NOT narrowed to the project's own markets and materials on the way
// in. Every rule that reads these already does its own filtering
// (`marketRestrictsClaims` by market, `rmCodesWithRiskFlags` by rmCode), and a
// second narrowing step at load time would be a second copy of the same join to
// keep correct — one of which would eventually be wrong. Both tables are
// company-scale, so there is nothing to gain by pre-filtering.
// Round 4 question 28 (2026-08-24), built 2026-08-30. The third and heaviest
// company-level reference dataset: "Company-level. Entries carry applicability
// tags … Projects read from the library but do not directly edit it."
//
// Unlike the other two it has a real WORKFLOW — "Technical AND Regulatory must
// both approve an entry before it becomes Approved Library Wording" — which is
// why `ReferenceDataService` stays a foundation rather than a framework: only this
// dataset carries a two-party gate and a withdrawal cascade.
export const CLAIM_LIBRARY_STATUSES = ['Proposed', 'Approved', 'Withdrawn'] as const;
export type ClaimLibraryStatus = (typeof CLAIM_LIBRARY_STATUSES)[number];

// Question 28(1)'s seven applicability tags, transcribed. Six are free lists (a
// brand or a market is not a fixed vocabulary the app owns); the seventh is a
// closed choice because "consumer or professional use" names its own values.
export const CLAIM_LIBRARY_AUDIENCES = ['Consumer', 'Professional', 'Both'] as const;

export interface ClaimLibraryEntry {
  id: string;
  // The approved wording itself — the thing a project claim reuses. This is what
  // C1's "wording is not in the approved Claims Library" is asking about.
  wording: string;
  claimCategory?: string;
  claimRisk?: string;
  // Question 28(3): "Every entry retains … Evidence requirement".
  evidenceRequirement?: string;
  // Question 28(1)'s applicability tags. Comma-joined lists, the same storage the
  // register `markets` columns use — a tag set is not worth a join table when
  // nothing queries across entries by tag.
  brands?: string;
  productFamilies?: string;
  skus?: string;
  markets?: string;
  languages?: string;
  channels?: string;
  audience?: string;
  // Question 28(3)'s two-party gate. An entry is Approved Library Wording only
  // when BOTH stamps are present — the status is derived from them on write, never
  // set directly, so "approved" cannot be typed into existence.
  status: ClaimLibraryStatus;
  technicalApprovedBy?: string;
  technicalApprovedAt?: string;
  regulatoryApprovedBy?: string;
  regulatoryApprovedAt?: string;
  effectiveDate?: string;
  reviewDate?: string;
  withdrawnAt?: string;
  withdrawnReason?: string;
  // Question 28(5): recorded with a withdrawal.
  withdrawalEffectiveDate?: string;
  withdrawalTransitionPlan?: string;
  // Question 28(4): "project approval must not auto-promote wording. A separate
  // controlled action Propose for Claims Library is required." These record where
  // a proposal came from, so a promoted entry can be traced back to the project
  // and claim that proposed it.
  proposedBy?: string;
  proposedFromProjectId?: string;
  proposedFromClaimId?: string;
  notes?: string;
  revision: number;
  updatedBy?: string;
  updatedAt?: string;
}

// Round 5 question 1(d) — an impact assessment raised by a change to the company lists (our reading of the details: [ASSUMPTION: R6-Q6]).
// A conclusion is either "No impact" or an impact that points at the Change Control record dealing with it.
export const IMPACT_CONCLUSIONS = ['No impact', 'Impact on this project'] as const;
// Round 5 question 6(c): a Claims Library change needs a Change Control "when a change affects approved/released wording, artwork, PIF or
// authorised market use"; "an unused entry or editorial correction can close with a reason and no CHG". What a change affects is recorded
// as one or more of these.
export const IMPACT_AFFECTS = ['Approved or released wording', 'Artwork', 'PIF', 'Authorised market use'] as const;
export const IMPACT_AFFECTS_NONE = 'None — unused entry or editorial correction';
export interface ImpactConclusionRecord {
  functionKey: string;
  conclusion: (typeof IMPACT_CONCLUSIONS)[number];
  rationale: string;
  // Claims Library only: what the change affects on this project.
  affects?: string[];
  // Required for an impact: the Change Control record that deals with it.
  linkedChangeId?: string;
  concludedBy: string;
  concludedById?: string;
  concludedAt: string;
}
export interface ImpactAssessmentRecord {
  id: string;
  dataset: 'rm-risk' | 'market-profile' | 'claims-library' | 'restricted-caution' | 'pi-names';
  subject: string;
  summary: string;
  // A Critical change puts the release of the markets below on hold until every function has concluded — once a qualified function has
  // confirmed it, or at once when it is urgent (an urgent safety issue or a mandatory restriction).
  critical: boolean;
  // The criticality the person who changed the list proposed (Round 5 question 6(a): the same four words as everywhere).
  criticality?: 'Low' | 'Medium' | 'High' | 'Critical';
  urgent?: boolean;
  safetyIssue?: boolean;
  // Who on this project confirmed that the proposed Critical change is critical (question 6(b)).
  criticalConfirmed?: { by: string; functionKey: string; at: string };
  reason?: string;
  dueDate: string;
  raisedBy: string;
  raisedById?: string;
  raisedAt: string;
  functionKeys: string[];
  markets: string[];
  conclusions: ImpactConclusionRecord[];
  concludedAt?: string;
}

// Round 5 question 16(a): the company's controlled restricted and caution ingredient list. "Regulatory and Safety supply and approve the controlled
// sources and company overlays, with versions and effective dates ... Load only the approved current company list." The twelve-row workbook lists
// are screening prompts, not this. An entry counts only while it is Approved (both functions have approved it) and its effective dates include today.
export const RESTRICTED_CAUTION_KINDS = ['Prohibited', 'Restricted', 'Caution'] as const;
export const RESTRICTED_CAUTION_STATUSES = ['Proposed', 'Approved', 'Withdrawn'] as const;
export type RestrictedCautionStatus = (typeof RESTRICTED_CAUTION_STATUSES)[number];
export interface RestrictedCautionEntry {
  id: string;
  ingredient: string; // INCI name
  casNo?: string;
  kind: string; // one of RESTRICTED_CAUTION_KINDS
  condition?: string; // the limit or condition: "max 0.5% leave-on", "not in products for under-3s"
  markets: string[]; // the markets the restriction applies to; empty = every market
  sourceReference: string; // the controlled source it comes from (regulation, annex, SCCS opinion)
  version: string; // the source's version label
  effectiveFrom: string; // YYYY-MM-DD
  effectiveTo?: string; // YYYY-MM-DD; absent = no end date
  status: RestrictedCautionStatus; // derived on every write: Approved only with BOTH approvals standing
  approvedByRegulatory?: string;
  approvedBySafety?: string;
  revision: number;
  updatedBy?: string;
  updatedAt?: string;
}

// Round 5 question 40: the company's controlled list of proprietary-ingredient (PI) names — the name to print for an ingredient the company sells under its
// own trade name. "R&I maintains ingredient identity and preparation mapping; Regulatory checks INCI/market labelling; the authorised brand/trademark
// owner approves trade names. Record the effective date, approved name/spelling, trademark form, market/context and transition rule." An entry counts
// only while it is Approved (Regulatory AND the brand owner) and effective. [ASSUMPTION: R6-Q47]
export const PI_TRADEMARK_FORMS = ['™', '®', 'None'] as const;
export const PI_NAME_STATUSES = ['Proposed', 'Approved', 'Withdrawn'] as const;
export type PiNameStatus = (typeof PI_NAME_STATUSES)[number];
export interface PiNameEntry {
  id: string;
  inciName: string; // the technical description of the preparation as the sheet gives it — NOT a verified INCI name until Regulatory has approved the entry
  botanical?: string; // botanical identity / preparation (what the ingredient is)
  tradeName: string; // the approved name and spelling to print
  trademarkForm?: string; // one of PI_TRADEMARK_FORMS
  context?: string; // where the name applies: claims, label copy, a market's wording
  markets: string[]; // the markets it applies to; empty = every market
  transitionRule?: string; // how a changed name reaches existing stock and artwork (a change record decides, never an instant rewrite)
  effectiveFrom?: string; // YYYY-MM-DD; needed before the entry can be approved
  effectiveTo?: string;
  status: PiNameStatus; // derived on every write: Approved only with BOTH approvals standing
  approvedByRegulatory?: string; // checked the INCI name and the market labelling
  approvedByBrand?: string; // the authorised brand / trademark owner approved the trade name
  revision: number;
  updatedBy?: string;
  updatedAt?: string;
}

export interface ProjectReferenceData {
  marketProfiles: MarketProfile[];
  // The overlay. An rmCode the project uses that is ABSENT here has not been
  // classified — which is not the same as carrying no risk.
  rmRisk: RawMaterialRisk[];
  // The Claims Library, read-only from a project's point of view (question 28(1)).
  claimsLibrary: ClaimLibraryEntry[];
  // The company's restricted and caution list (Round 5 question 16(a)). Absent on a snapshot taken before it existed: read it as empty.
  restrictedCaution?: RestrictedCautionEntry[];
  // The company's controlled proprietary-ingredient name list (Round 5 question 40). Absent on a snapshot taken before it existed: read it as empty.
  piNames?: PiNameEntry[];
}

export interface GateRecord {
  gateId: string; // SG01..SG12
  status: StageStatus;
  decision?: GateDecision;
  owner?: string;
  dueDate?: string;
  evidenceLink?: string;
  notes?: string;
  // The eight fields question 3 lists, all only meaningful while `status` is
  // 'Gap'. They live on the gate record rather than in a register because a gap
  // IS a state of the gate, not an item someone adds — there is exactly one per
  // gate, and it appears and disappears with the status.
  //
  // `gapCriticality` empty means NOT ASSESSED, and that blocks: question 3 says
  // the assessment is a reviewer's act, so an unassessed gap cannot inherit the
  // old permissive behaviour. Same principle as question 7.
  gapCriticality?: RiskLevel;
  gapImpactCategory?: string;
  gapAssessor?: string;
  gapAssessmentDate?: string;
  gapRationale?: string;
  gapEvidenceLink?: string;
  // Before Round 5 question 9 these two held the action as plain text. They are kept so older records still read, but a gap
  // is now carried by a tracked Next Action (`gapLinkedNextActionId`), whose owner and due date it displays instead of storing
  // competing copies.
  gapRequiredAction?: string;
  gapActionOwner?: string;
  gapLinkedNextActionId?: string;
  // Round 5 question 9: "A Low/Medium gap resolved before signing needs its resolution/evidence recorded" — what was done about it. The evidence is
  // `gapEvidenceLink`. A gap that is NOT resolved is carried by a tracked Next Action instead (`gapLinkedNextActionId`).
  gapResolution?: string;
  // SW-39: who resolved the gap and when (ISO). Written by the server's Resolve act only; a client value is discarded.
  gapResolvedBy?: string;
  gapResolvedAt?: string;
}

// Audit trail for ordinary Phase Gate Flow edits (status/decision/owner/due
// date/evidence link/notes) — every field a save actually changes gets its
// own immutable entry (who, when, old value, new value). Deliberately
// separate from BacktrackEvent: a backtrack is its own richer, specialized
// event (reopened range + snapshots + invalidated sign-offs) and is not
// duplicated here.
// Round 5 question 10: "Gates 11-12 follow the same recorded-history principle". A gate that had passed and stopped counting as passed because a change
// was raised or edited is recorded here — which gate, which change, what it now waits on, and who made the save — instead of simply changing state. Derived
// from the append-only audit trail (action gate.held_by_change), like the gate change log.
export interface GateHoldEntry {
  id: string;
  gateId: string;
  date: string;
  changedBy?: string;
  changeIds: string[];
  reasons: string[];
}

export interface GateFieldChange {
  field: keyof Omit<GateRecord, 'gateId'>;
  from?: string;
  to?: string;
}

// One signing or withdrawing act on a gate's three-role sign-off, read from the append-only audit trail. A withdrawal wipes
// the signature row itself (decision, comment, snapshot), so THIS is the only place what was withdrawn stays readable
// (B4 — no silent corrections). Entries recorded before the audit carried the details have only what was then stored.
// One signing or withdrawing act on a PHASE's three-role sign-off, read from the audit trail (same idea as GateSignOffEvent).
export interface PhaseSignOffEvent {
  id: string;
  phase: number;
  role: string;
  kind: 'signed' | 'withdrawn';
  decision?: string;
  comment?: string;
  reason?: string;
  signedAt?: string;
  by?: string;
  date: string;
}

export interface GateSignOffEvent {
  id: string;
  gateId: string;
  market?: string;
  role: string;
  kind: 'signed' | 'withdrawn';
  // The signature's decision and comment — for a withdrawal, those of the signature that was withdrawn.
  decision?: string;
  comment?: string;
  // Withdrawals only: why.
  reason?: string;
  // When the signature was given (ISO). Present on a withdrawal, and on a signing recorded since the content began to be kept.
  // With the gate, market and role it names the signed content that can be opened.
  signedAt?: string;
  // Who did it (the account that signed, or that withdrew) and when.
  by?: string;
  date: string;
  // The content fingerprint the signature was bound to (signing only).
  contentHash?: string;
}

// The exact content a gate signature attested to, kept at the moment of signing: it stays readable after the signature
// is withdrawn (the row itself is wiped).
export interface GateSignedContent {
  gateId: string;
  market?: string;
  role: string;
  signedAt: string;
  hash: string;
  snapshot: GateEvidenceSnapshot;
}

export interface GateChangeLogEntry {
  id: string;
  gateId: string;
  date: string;
  changedBy?: string;
  changes: GateFieldChange[];
}

export interface ChecklistItem {
  label: string;
  gate: string;
  // The market this option belongs to, on a checklist the configuration makes per market (ChecklistSectionConfig.marketScope): the
  // same options, once for each market. Absent = the checklist is one list for the project.
  market?: string;
  selected: boolean;
  ownerFunction: string;
  status: YNNA;
  // Round 4 question 22(b), 2026-08-29: on a section declaring `requiresPrimary`
  // exactly one SELECTED option must carry this. Named `isPrimary` rather than
  // `primary` only because PRIMARY is a reserved word in SQL and the column
  // would need quoting everywhere it appears.
  isPrimary?: boolean;
  evidenceLink?: string;
  notes?: string;
}

export interface RequirementItem {
  gate: string;
  requirement: string;
  // The market this row belongs to, for a row the section declares per market (RequirementRowConfig.marketScope). Absent = the row is
  // about the product, the same for every market. Set by the system when the row is created; never typed (project owner, 2026-11-11:
  // "a market's own rows belong to that market, so one market is not held by another's").
  market?: string;
  // Phase 1 only (2026-08-09, SME Round 3 B6). Optional rather than a separate
  // type: the difference from Phases 2-4 is one column, and this repo's rule is
  // to drive columns from config rather than fork the table. Values reuse the
  // NextAction priority vocabulary confirmed under F8 — B6 asks for a priority
  // column but names no values, and reusing an already-confirmed list seemed a
  // much weaker assumption than inventing one.
  //
  // Round 4 question 21(a) (2026-08-24) rejected that reuse — "criticality
  // remains a risk concept, not a requirements-priority value" — so the values
  // are REQUIREMENT_PRIORITIES (Must / Should / Could) since 2026-08-29. Still a
  // plain string rather than a union: Phases 2-4 rows carry no priority at all,
  // and a union would invite a non-null assertion at every read site.
  priority?: string;
  // Phase 1 only (2026-08-11). B6's own shape is "category, requirement,
  // priority, owner and notes": the 16 rows the team listed ARE the categories,
  // so `requirement` above holds the CATEGORY and this holds what that category
  // means for this project. Until now there was nowhere to write it, and it was
  // being typed into Notes, which then did double duty.
  requirementText?: string;
  minimumRequirement: string;
  rationale: string;
  owner: string;
  status: RequirementStatus;
  // Why this row is not applicable to this project. Required (and only shown)
  // when `status === 'N/A'` on a section declaring `allowNotApplicable`; a plain
  // free-text field of its own rather than a convention inside `notes`, which
  // was already doing double duty once before (see `requirementText`).
  naRationale?: string;
  // Round 5 question 15: a Should or Could requirement carried past the gate names the tracked Next Action that carries it (an action of the row's own
  // gate), and once the requirements have been approved a changed requirement names the approved scope change (a Change Control id).
  deferralActionId?: string;
  scopeChangeId?: string;
  // Round 5 question 14: on a critical item an N/A a person entered counts once the holder of the relevant function has acknowledged THIS
  // rationale (utils/requirementNaAck.ts). Written by the server only; the client's copy is discarded.
  naAcknowledgements?: NaAcknowledgement[];
  // The compartment tables' own Y/N/NA column (Phase 3, v2 workbook); absent on every other section.
  ynna?: string;
  evidenceLink?: string;
  notes?: string;
}

// An acknowledgement of one row's N/A rationale, by the person holding one function on the project.
export interface NaAcknowledgement {
  functionKey: string; // the function acknowledged AS
  rationale: string; // the rationale that was acknowledged, verbatim — it counts only while the row still carries exactly this
  byName: string;
  byUserId?: string;
  as: string; // the function's label at the time
  at: string; // ISO timestamp, server clock
}

export interface GateCheck {
  gate: string;
  check: string;
  // The market this row belongs to, for a Key Gate Check the configuration makes per market (KeyGateCheckConfig.marketScope). Absent =
  // one row for the whole gate. Set by the system when the row is created.
  market?: string;
  done: boolean;
  ynna: YNNA;
  date?: string;
  evidenceRef?: string;
  methodRef?: string;
  internalLink?: string;
  initials?: string;
  notes?: string;
}

export interface AngleRow {
  angle: string;
  ynna: YNNA;
  covered: boolean;
  date?: string;
  evidenceRef?: string;
  internalLink?: string;
  initials?: string;
  comments?: string;
}

export type SignOffRole = 'Prepared by' | 'Reviewed by' | 'Approved by';

// D1 (2026-08-07): a sign-off is an authenticated ACT, not a typed name. Every
// signature records the six fields D1 names — authenticated user, the role that
// user held at the moment of signing, date/time, decision, the record version
// the signature attests to, and a comment where required.
//
// Everything below `comments` is written by the SERVER from the session and the
// locked project row; a client cannot set any of it, and `name`/`initials` (the
// workbook's own two columns) are DERIVED from the signer's account rather than
// typed — before this they were free text, so a row could name one person while
// the session recorded another.
export interface SignOff {
  role: SignOffRole;
  // Who the project's Lead nominated to sign this row. Only that person may
  // sign it — see `signSignOff` in apps/api/src/projects/projects.service.ts.
  assignedToUserId?: string;
  assignedToName?: string;
  name?: string;
  initials?: string;
  date?: string;
  decision?: string;
  comments?: string;
  signedByUserId?: string;
  signedAt?: string; // ISO timestamp, server clock
  roleAtSigning?: string; // role label(s) held when signed — NOT re-read later
  recordVersion?: number; // projects.version the signature attests to
  // Saved-signature + email step-up (2026-08-21): a snapshot of the signer's
  // saved signature image AT THE MOMENT OF SIGNING — never a live reference,
  // same principle as roleAtSigning/recordVersion above. Both stay undefined
  // on the common path (no image attached).
  signatureImage?: string;
  signatureVerifiedAt?: string; // ISO timestamp — set only when the email step-up succeeded for this act
}

export function isSignedOff(signOff: SignOff | undefined): boolean {
  return !!(signOff?.signedByUserId && signOff.signedAt);
}

// Register closing (2026-08-27). Two roles, same authenticated-signature
// shape as SignOff — but no `assignedToUserId`/`assignedToName`: unlike a
// phase sign-off (which needs the project's Lead to nominate a signer), the
// signer here is derived directly from the register's own ReviewOwnerSpec
// (owner.role for "Review owner", coSign[0]?.role — or Project Manager if
// none — for "Co-sign"), the same resolution composeReviewOwner() already
// uses for the on-screen caption.
//
// A register page that carries its OWN sign-off block in the workbook (Needs & Scientific Basis, Target Product & Tech Platform:
// three named roles) declares those roles in `RegisterConfig.closureRoles`, and then the project's Lead NOMINATES a person for
// each one, exactly as for a phase sign-off — the block is the workbook's, the signature is a real authenticated one.
export type RegisterClosureRole = string;

export const DEFAULT_REGISTER_CLOSURE_ROLES: readonly string[] = ['Review owner', 'Co-sign'];

export interface RegisterClosureSignOff {
  role: RegisterClosureRole;
  // Only for a register that declares its own roles: who the Lead nominated to sign this role.
  assignedToUserId?: string;
  assignedToName?: string;
  name?: string;
  signedByUserId?: string;
  signedAt?: string; // ISO timestamp, server clock
  roleAtSigning?: string;
  recordVersion?: number;
  signatureImage?: string;
  signatureVerifiedAt?: string;
  // Set by the SERVER on every read, never stored: the register no longer hashes to what this signer
  // was shown when they signed. A stale signature does not count (see isRegisterClosureSigned).
  stale?: boolean;
}

export interface RegisterClosureState {
  signOffs: RegisterClosureSignOff[]; // 0-2 rows; missing role = not yet signed
}

// A signature that exists but whose register changed afterwards: it records who signed, and it no longer
// counts. Re-signing (or withdrawing) is how it is cleared.
export function isRegisterClosureStale(signOff: RegisterClosureSignOff | undefined): boolean {
  return !!(signOff?.signedByUserId && signOff.signedAt && signOff.stale);
}

export function isRegisterClosureSigned(signOff: RegisterClosureSignOff | undefined): boolean {
  return !!(signOff?.signedByUserId && signOff.signedAt) && !signOff?.stale;
}

// ANY closing signature that still counts. While one stands, the register is read-only: both signers must
// have attested to the same content, so it cannot move under the first signature (project owner,
// 2026-10-11). Withdrawing the signature is how it is opened again.
export function hasStandingClosureSignature(state: RegisterClosureState | undefined): boolean {
  return !!state?.signOffs.some((s) => isRegisterClosureSigned(s));
}

// Closed = BOTH roles signed. A register with no RegisterClosureState at all
// (not yet scaffolded, or a register with no specific gate — see
// gateRefHighestGateId) is never closed.
export function isRegisterClosed(
  state: RegisterClosureState | undefined,
  roles: readonly string[] = DEFAULT_REGISTER_CLOSURE_ROLES,
): boolean {
  if (!state) return false;
  return roles.every((role) => isRegisterClosureSigned(state.signOffs.find((s) => s.role === role)));
}

// A single free-text "next action" field used to live here, but rule B2
// (confirmed) overturned that assumption: next actions are their own
// controlled, multi-record list per gate — see NextAction / ProjectData.nextActions.
export interface PhaseClosure {
  evidenceSummary?: string;
  signOffs: SignOff[];
  angles: AngleRow[];
  // F13 / B5: pre-work (data entered before the phase formally opened) is
  // allowed, but once the phase opens the responsible owner must review and
  // accept it before it contributes to completion. This records that acceptance.
  preWork?: { acceptedBy?: string; acceptedDate?: string };
  // Links recorded against this phase's banner shortcuts, keyed by the workbook's
  // own label (`PhaseKeyLinkConfig.label`). Only the shortcuts with no in-app
  // equivalent are stored — the workbook prints "(provide link here)" under each
  // of the four, and for the rest this app IS the destination.
  keyLinks?: Record<string, string>;
}

export interface BomLine {
  line: number;
  rmCode: string;
  inciName: string;
  casNo?: string; // CAS number — filled by the Cosmetri import; used for exact watch-list matching (C3)
  functionRole: string;
  supplier: string;
  percentWw: number;
  costPerKg: number;
  evidenceLink?: string;
  methodRef?: string;
  notes?: string;
  // Set by the Cosmetri import (never by manual entry) — Cosmetri's own
  // composition/supplier/identity fields become read-only on this line, since
  // corrections belong in Cosmetri, not a silent local edit (A3, read-only).
  // functionRole and costPerKg stay editable either way (MBc360-side entries).
  fromCosmetri?: boolean;
  // F14: a manually-entered line is "Draft - Not Reconciled with Cosmetri"
  // until reconciled against a controlled Cosmetri formula. Manual lines must
  // be reconciled before Gate 7 final safety approval, and Gates 10/11 must use
  // the controlled Cosmetri formula. A `fromCosmetri` line is inherently
  // reconciled; a manual line needs this flag set.
  reconciled?: boolean;
  // Human-readable Cosmetri identity ("{trade name} | {code}", matching how
  // Cosmetri's own UI labels a raw material), captured once at import time
  // (CosmetriImportModal) or pick time (the raw-material picker in
  // BomCosting) — NOT re-derived from a live catalogue fetch on every render,
  // so it stays correct even if that fetch is incomplete/unavailable later.
  // `rmCode` (`RM-{Cosmetri numeric id}`) remains the internal join key; this
  // is what a human should actually see.
  rmDisplayName?: string;
}

export interface PackagingBomLine {
  line: number;
  component: string;
  componentType: string;
  supplier: string;
  unitsPerFinishedUnit: number;
  unitCost: number;
  wastagePercent: number;
  leadTime?: string;
  moq?: string;
  evidenceLink?: string;
  methodRef?: string;
  notes?: string;
  approval?: string;
}

export interface CostingInputs {
  batchSizeKg: number;
  fillSizeG: number;
  targetUnits: number;
  packagingCostPerUnit: number;
  labourOverheadPerUnit: number;
  freightOtherPerUnit: number;
  targetSellPrice: number;
  // Round 4 question 36(b), 2026-08-29: "Add a status field to the costing
  // screen", with four supporting fields beside it. Until this, every number
  // above was pre-filled at project creation, so nothing on this screen could
  // distinguish "costed" from "never opened" — which is why the Gate 5 item that
  // reads it had stayed `manual` since the readiness engine was built.
  //
  // COSTING_FEASIBILITY_STATUSES; optional because existing projects predate it.
  feasibilityStatus?: string;
  assessor?: string;
  // 'YYYY-MM-DD'.
  reviewDate?: string;
  // "Assumptions or conditions" — also where the rationale goes when the status
  // is 'N/A — rationale required'.
  assumptions?: string;
  // "Evidence or costing-version link."
  evidenceLink?: string;
  // Round 5 question 21 (SME answer, 2026-11-05) — what lets a Gate 5 Proceed with Conditions CARRY a costing that is not Commercially Feasible on a
  // commercially dependent project: "Feasible with Conditions can use Proceed with Conditions with commercial acceptance and tracked actions. In
  // Progress needs enough assessed costing to bound the outstanding risk, otherwise Hold. Not Feasible normally means Hold or an explicit authorised
  // revision of the commercial requirement/business decision; a conditional signature alone cannot declare a failed Must requirement met. N/A
  // requires a justified scope decision, not missing costing."
  // The tracked action carrying the conditions (Feasible with Conditions).
  conditionActionId?: string;
  // The outstanding costing risk and its bound — a figure or range, not "to be confirmed" (In Progress). [ASSUMPTION: R6-Q29]
  riskBound?: string;
  // Who took the commercial decision this status needs — the acceptance of the conditions (Feasible with Conditions), the authorised revision of
  // the requirement (Not Feasible) or the scope decision (N/A) — and when. Written by the server from the project's Commercial Approver, never typed.
  commercialDecisionBy?: string;
  commercialDecisionAt?: string;
  // The Change Control record that revises the commercial requirement (Not Feasible), approved to implement.
  revisionChangeId?: string;
}

// Properties of the formula itself that gate readiness has to reason about,
// as opposed to its composition (BomLine) or its cost (CostingInputs). Kept as
// its own singleton so a future trigger needing another formula property has an
// obvious home rather than widening CostingInputs.
//
// Project-level, not per formula version: a version-specific value would need
// the readiness engine to know which version it is evaluating, which it does
// not today. Worth revisiting alongside the per-market work.
// Explicit assessment answers (Round 4 questions 8, 9, 11 and 12, 2026-08-24).
//
// All four exist for the same reason — question 7's rule that "a missing
// assessment must never be treated as meaning the condition does not apply". Each
// records a judgement that the app was previously inferring from other data, so
// that "not yet assessed" becomes a state a person can see and the engine can
// block on, rather than a silent pass.
//
// The three option lists are deliberately NOT unified into one enum. The reply
// writes them differently — "Pending assessment" for questions 8 and 12,
// "Undecided" for question 9, and question 11 offers only Yes/No — and this repo
// transcribes controlled values verbatim rather than tidying them. An empty string
// is the fourth, unwritten answer in every case: nobody has answered yet.
//
// Kept as one object beside `FormulaProperties` rather than four scattered fields:
// they share a lifecycle (a person answers them, the engine reads them) and a
// single `PUT :id/assessments` route serves all four.
export const CHANGE_CONTROL_REQUIRED_OPTIONS = ['Yes', 'No', 'Pending assessment'] as const;
// Round 5 question 2(b), transcribed in the answer's order: "a finding is an issue requiring a documented review".
export const POST_MARKET_FINDING_CATEGORIES = [
  'Individual complaint or adverse event',
  'Complaint trend',
  'Quality deviation',
  'Regulator request',
  'Substantiated claim challenge',
  'Performance or packaging concern',
  // Not one of the SME's six: a review that found nothing still has to record one entry (answered No), and none of the six describes "nothing". [ASSUMPTION: R6-Q57]
  'No finding — the review found nothing',
] as const;
export const POST_MARKET_NO_FINDING = 'No finding — the review found nothing';
export const HUMAN_STUDY_PLANNED_OPTIONS = ['Yes', 'No', 'Undecided'] as const;
// Round 5 question 1(d): "Maternal/infant exclusions must consider intended and reasonably foreseeable contact, not only marketing
// ticks." The answer to "is contact with this group reasonably foreseeable?", given by a person; blank and Pending are both "not yet
// assessed". A tick on the target users is not the answer. The values and where they are asked are our reading [ASSUMPTION: R6-Q5].
// Round 5 question 1(d): "Enhanced-surveillance N/A must assess all applicable triggers, including those not yet structured in the
// app." The four conditions the application cannot read (new or unusual active ingredient, recurring quality or performance issue, a
// requirement in an approved surveillance plan, and any other the review team names) are assessed by a person.
export const UNSTRUCTURED_PMS_OPTIONS = ['No', 'Yes'] as const;
// The four conditions of Round 4 question 4 that the application has no controlled data source for, asked one by one (project owner,
// 2026-11-06) so that nobody can answer for all four with one click. [ASSUMPTION: R6-Q5]
export type UnstructuredPmsField = 'pmsNewActive' | 'pmsComplaintTrend' | 'pmsRecurringIssue' | 'pmsSurveillancePlan';
// Each carries the same three things as Administrative-only and foreseeable contact (project owner, 2026-11-09): the answer, its reason,
// and the person who confirmed a No. A Yes only switches the surveillance on, so it needs neither. [ASSUMPTION: R6-Q5]
export const UNSTRUCTURED_PMS_CONDITIONS: readonly {
  answer: UnstructuredPmsField;
  rationale: `${UnstructuredPmsField}Rationale`;
  confirmer: `${UnstructuredPmsField}ConfirmedBy`;
  label: string;
}[] = [
  { answer: 'pmsNewActive', rationale: 'pmsNewActiveRationale', confirmer: 'pmsNewActiveConfirmedBy', label: 'Is there a new or unusual active ingredient?' },
  { answer: 'pmsComplaintTrend', rationale: 'pmsComplaintTrendRationale', confirmer: 'pmsComplaintTrendConfirmedBy', label: 'Is there a significant complaint trend?' },
  { answer: 'pmsRecurringIssue', rationale: 'pmsRecurringIssueRationale', confirmer: 'pmsRecurringIssueConfirmedBy', label: 'Is there a recurring quality or performance issue?' },
  { answer: 'pmsSurveillancePlan', rationale: 'pmsSurveillancePlanRationale', confirmer: 'pmsSurveillancePlanConfirmedBy', label: 'Does an approved surveillance plan require enhanced surveillance?' },
];
export const ADMINISTRATIVE_ONLY_OPTIONS = ['Yes', 'No'] as const;
export const SCALE_UP_RISK_OPTIONS = ['Yes', 'No', 'Pending assessment'] as const;

// Round 4 question 25(c), 2026-08-29: "Family use does not automatically mean a
// vulnerable population, but must prompt confirmation of the actual age groups
// included; if infants or young children are included, the relevant pathway
// activates."
//
// So this is a QUESTION, not a mapping — which is why `Family use` is still absent
// from TARGET_USER_TO_VULNERABLE_GROUP. The values reuse the Gate 02 target-user
// vocabulary rather than inventing an age scale, so "family use includes infants"
// and "Infant 0+ is a target user" mean the same thing to the engine.
export const FAMILY_USE_AGE_GROUPS = ['Infant 0+', 'Child 2+', 'Child 3+', 'Adults only'] as const;

// Per-gate sign-off (Round 4 questions 18 and 29, built 2026-08-29). Distinct
// from the PHASE-level `SignOff`, which stays: question 29's answer describes the
// gate act, and D1 says the phase block "remains as an additional phase-closure
// approval and is not replaced".
//
// Three roles per gate, in sequence — "Preparer confirms the record is complete
// and recommends a decision · Reviewer confirms the evidence and records a
// recommendation · Approver records the final gate decision", and "the approver's
// decision IS the gate decision".
export const GATE_SIGNOFF_ROLES = ['Prepared by', 'Reviewed by', 'Approved by'] as const;
export type GateSignOffRole = (typeof GATE_SIGNOFF_ROLES)[number];

export interface GateSignOff {
  gateId: string;
  // Question 18: Gates 10, 11 and 12 are signed PER MARKET, because each market
  // may differ in dossier status, regulatory decision, claims, artwork, formula
  // version and launch date. Absent on every other gate — deliberately nullable
  // rather than a placeholder value, so the two shapes stay visibly different.
  market?: string;
  // F4: a per-market lane belongs to one formula version, so the old version's
  // signatures stay as history and do not count for the new one. Absent on
  // Gates 1-9.
  formulaVersion?: string;
  role: GateSignOffRole;
  // Nominated signer (the project Lead nominates; only that person may sign),
  // stored as the user id because this one is an authorisation input.
  assignedToUserId?: string;
  assignedToName?: string;
  signedByUserId?: string;
  name?: string;
  initials?: string;
  signedAt?: string;
  roleAtSigning?: string;
  decision?: GateRecord['decision'];
  comment?: string;
  signatureImage?: string;
  signatureVerifiedAt?: string;
  // Critical gates: the independent function this slot's person represents (safety | regulatory | quality | technical).
  representsFunction?: string;
  // Question 29(1): the gate-scoped evidence snapshot this signature attests to.
  // Held in full rather than hashed, because the answer requires the system to
  // "identify what changed" — a hash can only say that something did.
  snapshot?: GateEvidenceSnapshot;
}

// The eight components question 29(1) lists, in its own order. Everything here is
// derived from ProjectData by `gateEvidenceSnapshot()`; nothing is entered.
export interface GateEvidenceSnapshot {
  gateId: string;
  market?: string;
  status: string;
  // NOT the gate record's `decision`. That field is the OUTPUT of the sign-off —
  // question 29(5) makes the approver's decision the gate decision — so including
  // it would mean the act of approving changed the snapshot the preparer and
  // reviewer signed, making both stale the instant the gate was approved and the
  // gate permanently unsignable: approve, all three go stale, re-sign, approve,
  // stale again. The answer's "gate status and proposed decision" is still
  // recorded: each signature carries its own `decision`, which is precisely the
  // recommendation that role made [ASSUMPTION: R5-Q7].
  // The Key Gate Check rows belonging to this gate.
  gateChecks: { check: string; done: boolean; ynna: string; notes?: string }[];
  // "Applicable checklist results" — the checklist sections and requirement rows
  // this gate owns, each reduced to a stable string.
  //
  // Captured as EVIDENCE rather than as the readiness engine's verdict on it, and
  // that is not a stylistic choice: a snapshot containing the readiness list would
  // contain the sign-off item itself, so evaluating "is this gate signed off"
  // would have to evaluate a snapshot that contains the answer to that question.
  // Reading the underlying records directly breaks the loop and is closer to what
  // question 29(1) actually names.
  checklists: Record<string, string>;
  requirements: Record<string, string>;
  // "Evidence links and document revisions" — the gate row's own evidence link
  // plus every register row this gate reads, reduced to a stable string.
  evidenceLinks: string[];
  registers: Record<string, string>;
  // The same registers reduced to what THIS gate is accountable for (SW-5): every column
  // owned by this gate or an earlier one, over the rows that belong to it (SW-4). A change to
  // these makes the signature stale. A later gate completing its own columns does not — that
  // part is in `registerLater`. Absent on signatures taken before this existed — those are
  // compared on `registers` above, exactly as before, instead of being declared stale.
  registerCells?: Record<string, string>;
  // The columns owned by a LATER gate, as they were when the signer approved the content.
  // Recorded because the signer approves everything filled in at that moment, but compared
  // for information only: the later gate is still to finish them.
  registerLater?: Record<string, string>;
  // The same two-part record for the parts of the project that are not registers but that
  // readiness reads: the Formula BOM, costing, formula properties, the assessments, the study
  // approval trail, the identity fields and the per-market / change records. `projectData`
  // is what this gate is accountable for (owned by it or an earlier gate); `projectDataLater`
  // is recorded but informational (owned by a later gate, or by none because that data has no
  // gate lock yet). Absent on signatures taken before this existed.
  projectData?: Record<string, string>;
  projectDataLater?: Record<string, string>;
  // Everything the gate's own page shows that the lists above leave out (2026-10-11, project owner:
  // "put all of the gate's information in"): the gate card's owner, due date, notes and gap
  // assessment, the requester on Gate 01, and the owner / date / link / notes columns of the Key Gate
  // Checks, checklist options and requirement rows. Structured rather than digested to a string so the
  // signing review can print it as it appears on the page. Absent on signatures taken before this
  // existed — those are compared on what they did record, exactly as before, never declared stale.
  fullRecord?: GateFullRecord;
  // "Open actions and conditions".
  // Round 5 question 36: the accepted condition as it stood — owner, due date, priority and completion criteria are kept in the signed record; its current
  // execution status is shown beside it and is never part of what the signature stands on. Absent on a signature taken before this.
  openActions: { id: string; title: string; status: string; priority: string; owner?: string; dueDate?: string; completionCriteria?: string }[];
  // Recorded only from Gate 05 on, where the formula is locked and versions begin to mean something; absent
  // on earlier gates (and on signatures made before this rule), which are then never compared on it.
  formulaVersion?: string;
  artworkVersion?: string;
}

export interface GateFullRecord {
  // The gate card's own fields. NOT `decision` (the sign-off's output, see above) and not `status`
  // (already recorded above).
  gate: Record<string, string>;
  // Gate 01 only: the requester, from the Opportunity & Request card.
  request?: Record<string, string>;
  // Key Gate Check columns beyond done / Y-N-NA / notes, by check name.
  gateChecks: Record<string, Record<string, string>>;
  // Per checklist section, every option with its owner / function and notes.
  checklists: Record<string, { label: string; owner: string; notes: string }[]>;
  // Per requirement section, the rows' free-text columns.
  requirements: Record<string, { requirement: string; requirementText: string; minimumRequirement: string; rationale: string; owner: string; notes: string }[]>;
}

// What the signer is shown before signing, and the hash their signature is bound to. The hash covers
// the part of the snapshot the signer is accountable for (see gateSnapshotSignedPart); `snapshot`
// carries everything, including what later gates own, which the screen shows for information.
export interface GateSigningPreview {
  gateId: string;
  market?: string;
  hash: string;
  previewedAt: string;
  snapshot: GateEvidenceSnapshot;
}

// What a register-closing signature attests to, read before signing (the register's rows as they are
// now) and the hash the signature is then bound to.
export interface RegisterClosePreview {
  registerKey: string;
  gateId: string;
  title: string;
  hash: string;
  previewedAt: string;
  columns: { key: string; label: string }[];
  rows: Record<string, string>[];
  // The other registers this signature closes with it, when the page is one sheet of several tables; `tableTitle` then names the
  // anchor's own table, since `title` names the whole.
  tableTitle?: string;
  sections?: { registerKey: string; title: string; columns: { key: string; label: string }[]; rows: Record<string, string>[] }[];
}

// What a signature cell on one register row attests to: that row, as it is now, and the hash the
// signature is bound to.
export interface RegisterRowSignPreview {
  registerKey: string;
  title: string;
  rowIndex: number;
  column: string;
  columnLabel: string;
  hash: string;
  previewedAt: string;
  columns: { key: string; label: string }[];
  row: Record<string, string>;
}

// The exact content a PHASE signature attested to, kept at the moment of signing: it stays readable after the signature
// is withdrawn (the row itself is wiped). Same idea as GateSignedContent.
export interface PhaseSignedContent {
  phase: number;
  role: string;
  signedAt: string;
  hash: string;
  sections: { title: string; columns: { key: string; label: string }[]; rows: Record<string, string>[] }[];
}

// The body of the refusal when a phase changed between the preview and the submit.
export interface PhaseContentChangedBody {
  code: 'PHASE_CONTENT_CHANGED';
  message: string;
}

// What a phase signature attests to, read before signing (everything the phase page shows for that
// phase, as it is now) and the hash the signature is bound to.
export interface PhaseSignPreview {
  phase: number;
  hash: string;
  previewedAt: string;
  sections: { title: string; columns: { key: string; label: string }[]; rows: Record<string, string>[] }[];
}

// The body of the refusal when a register's content changed between the preview and the submit.
export interface RegisterContentChangedBody {
  code: 'REGISTER_CONTENT_CHANGED';
  message: string;
}

// The body of the refusal when the content changed between the preview and the submit.
export interface GateContentChangedBody {
  code: 'GATE_CONTENT_CHANGED';
  message: string;
  changes: string[];
  editedBy: { by: string; action: string; at: string }[];
}

// One Change Control assessment of a post-market finding (Round 4 question 8), listed per finding.
// `finding` and `market` are our addition (the answer lists neither) — they say which finding an entry
// is about, which matters once there can be several and Gate 12 runs per market. [ASSUMPTION: R5-Q11]
export interface ChangeControlAssessment {
  id: string;
  // Round 5 question 2(c): "a generated Finding ID" — written by the server (FND-001, FND-002 …), never by the client.
  findingId?: string;
  finding: string;
  category?: string; // one of POST_MARKET_FINDING_CATEGORIES
  sourceRecord?: string; // link to the complaint / report / request the finding came from
  dateIdentified?: string; // YYYY-MM-DD
  affected?: string; // the affected SKU, formula or batch, in words
  markets?: string; // the affected market(s), comma-joined: one finding may affect several
  reviewCycle?: string; // 'market|milestone' of the post-launch review it belongs to
  severity?: string; // the shared Low / Medium / High / Critical scale
  disposition?: string; // what was done about the finding, in words — the SME gave no values [ASSUMPTION: R6-Q7]
  answer: string; // 'Yes' | 'No' | 'Pending assessment' ('' counts as Pending)
  linkedRecordId?: string; // a change record of this project; required when Yes
  reviewer?: string; // required with any answer
  reviewDate?: string; // YYYY-MM-DD, required with any answer
  rationale?: string; // required with any answer
  evidenceLink?: string;
}

// One scale-up / pilot assessment of an affected area (Round 4 question 12, as a list since Round 5 question 7(a): "an entry for each
// affected area, recording before/after details, Yes/No/Pending risk, reason, required pilot/verification, evidence, assessor and date").
// The area is one of the eighteen of SCALE_UP_REVIEW_AREAS, or the reviewed "no affected area / no scale-up activity required" record;
// choosing an area TRIGGERS an assessment and never predetermines a Yes verdict. Which fields each answer needs is decided by ONE function,
// scaleUpAssessmentProblems (utils/scaleUpAssessments.ts), read by the screen and the API.
export const SCALE_UP_TIMINGS = ['Before formula lock', 'After formula lock'] as const;
export interface ScaleUpAssessment {
  id: string;
  area: string;
  // What the change is. Required for the open-ended area ("any change identified by Manufacturing, Quality or R&I ...").
  description?: string;
  before?: string;
  after?: string;
  answer: string; // 'Yes' | 'No' | 'Pending assessment' ('' counts as Pending)
  rationale?: string; // the reason, required with Yes or No
  verification?: string; // the pilot or verification the risk needs, required with Yes
  evidenceLink?: string;
  assessor?: string; // the signed-in person who assessed it
  assessedDate?: string;
  // "Post-lock changes link the assessment to CHG; pre-lock work may link to the iteration" — said by the person: when the change happened.
  timing?: string; // one of SCALE_UP_TIMINGS
  linkedChangeId?: string; // a change record of this project; required when the change was after the formula lock
  linkedIteration?: string; // optional: the development iteration it belongs to
  // On a NEW formula a No cannot switch the assessment off ("a bare No cannot waive manufacture-readiness evidence"): waiving a separate
  // pilot needs the justification (equivalence to a qualified process), the supporting verification, and Quality, Manufacturing and R&I.
  waiverJustification?: string;
  waiverEvidenceLink?: string;
  waiverQualityBy?: string;
  waiverManufacturingBy?: string;
  waiverRiBy?: string;
}

// Round 5 question 12: a market added after Gate 1 is an approved scope amendment to the Gate 1 baseline. It gets its own Gates 10-12
// track AND a mandatory Regulatory impact assessment (Safety / R&I / Quality input as needed); until that is complete the new market
// cannot release. What the assessment finds decides which earlier reviews reopen or extend (utils/marketAdditions.ts). One per market.
export interface MarketAdditionAssessment {
  id: string;
  market: string;
  addedBy?: string; // who added the market (the session, never the client)
  addedAt?: string;
  differences: string[]; // labels from MARKET_DIFFERENCE_KINDS; empty when Regulatory found no substantive difference
  noDifference: boolean; // Regulatory's conclusion that the market's requirements do not differ from the project's other markets
  extraGates: string[]; // the conditional reviews ("if the formula changes...") Regulatory confirms are needed
  affectedMarkets: string[]; // "unless a shared issue is identified": other markets of the project the same finding reaches
  inputFrom: string[]; // Safety / R&I / Quality, where their input was taken
  conclusion?: string; // what differs and why the reviews were chosen
  equivalenceConclusion?: string; // required with noDifference: Regulatory's equivalence reasoning, reusing the approved evidence
  evidenceLink?: string;
  assessedBy?: string; // the signed-in holder of the Regulatory function; absent while the assessment is pending
  assessedAt?: string;
  reopenedGateIds: string[]; // the gates this assessment actually reopened (those that stood passed)
}

export interface ProjectAssessments {
  // Question 8 — "Change Control required?" is NOT held here any more: it is a LIST, one entry per
  // post-market finding (`ProjectData.changeControlAssessments`), since 2026-10-13.
  // Question 9 — set to 'Yes' automatically when a Study Protocol is started, per
  // "Creating a Study Protocol automatically sets the answer to Yes"; a person can
  // still answer it directly before that.
  humanStudyPlanned?: string;
  // Question 11 — "The classification must be confirmed by an authorised
  // reviewer", so the answer alone is not enough; both fields are needed before
  // the competitor-review exemption applies.
  // Round 4 question 11 also says the exemption holds only when "no claim, formula, market positioning, product performance, packaging
  // function or customer-facing meaning changes" — so a Yes carries the written reason the reviewer is confirming that (project owner,
  // 2026-11-09). All three (Yes, reason, confirmer) are needed; editing the answer or the reason withdraws the confirmation.
  administrativeOnly?: string;
  administrativeOnlyRationale?: string;
  administrativeOnlyConfirmedBy?: string;
  // Question 12 — the scale-up trigger Gate 9 has never had. NOT held here any more: since Round 5 question 7 (2026-11-11) it is a
  // LIST, one entry per affected area (`ProjectData.scaleUpAssessments`).
  // Round 5 question 1(d) — three answers a person gives instead of the engine inferring a "not applicable" from what was ticked or
  // from the conditions the application can read. Each is blank until somebody answers; blank blocks.
  // A "No" needs its reason; a "Yes" may have one.
  // ONE record for both (project owner, 2026-11-09 — the SME wrote one sentence): why no contact with a pregnant, breastfeeding or
  // postpartum user, or with an infant, is reasonably foreseeable. Asked only while no such target user is ticked (see
  // foreseeableContactAsked). There is no Yes/No: foreseeable contact is recorded by ticking the user. The text is kept when the
  // question stops being asked, and ignored while it is not.
  // The reason is the person's claim and the confirmer the person who stands behind it — the same shape as Administrative-only
  // [ASSUMPTION: R6-Q5]: the SME did not say a confirmer is needed here.
  foreseeableContactRationale?: string;
  foreseeableContactConfirmedBy?: string;
  pmsNewActive?: string;
  pmsNewActiveRationale?: string;
  pmsNewActiveConfirmedBy?: string;
  pmsComplaintTrend?: string;
  pmsComplaintTrendRationale?: string;
  pmsComplaintTrendConfirmedBy?: string;
  pmsRecurringIssue?: string;
  pmsRecurringIssueRationale?: string;
  pmsRecurringIssueConfirmedBy?: string;
  pmsSurveillancePlan?: string;
  pmsSurveillancePlanRationale?: string;
  pmsSurveillancePlanConfirmedBy?: string;
  // Question 25(c) — which age groups a "Family use" product is actually for.
  // Comma-joined subset of FAMILY_USE_AGE_GROUPS; empty means nobody has
  // confirmed, which is what makes the infant trigger return `notAssessed`
  // rather than quietly deciding that a family product excludes infants.
  familyUseAgeGroups?: string;
  familyUseConfirmedBy?: string;
  familyUseConfirmedDate?: string;
}

// The recorded family-use age groups, as a list. Empty means unanswered.
export function familyUseAgeGroupList(assessments: ProjectAssessments): string[] {
  return (assessments.familyUseAgeGroups ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter((v) => v !== '');
}

export interface FormulaProperties {
  // MICROBIOLOGICAL_SUSCEPTIBILITY_OPTIONS. Empty until someone records it.
  microSusceptibility?: string;
  // Required by A3 whenever the answer is anything but 'Susceptible'.
  microRationale?: string;
  // Round 4 question 23(a): the product form confirmed at Gate 5, required when
  // the Gate 2 brief recorded "Product form under evaluation". One of the Gate 2
  // Product Type options other than that one.
  confirmedProductForm?: string;
}

export interface EvidenceItem {
  area: string;
  // The workbook's own dropdown (EVIDENCE_REQUIRED_OPTIONS): Y / N / N/A / Conditional.
  required: string;
  trigger: string;
  primaryTemplate: string;
  // Reference text the workbook carries beside the template and the PIF/PMF section the evidence feeds.
  secondaryInputs?: string;
  pifPmfSection?: string;
  owner: string;
  // The sheet's own Status list (SHEET_STATUSES in config/gates.ts).
  status: string;
  gate: string;
  evidenceLink?: string;
  notes?: string;
}

export interface CapaRecord {
  id: string;
  market: string;
  eventType: string;
  summary: string;
  severity: RiskLevel;
  // The sheet's own Status list (CAPA_STATUSES in config/gates.ts), not the generic work status.
  status: string;
  owner: string;
  notes?: string;
  // The four columns of the workbook's CAPA sheet that the first transcription dropped.
  productSku?: string;
  investigationLink?: string;
  capaLink?: string;
  pifPmfImpact?: string;
  // Round 5 question 22 (config/postMarketReview.ts). Triage: what kind of report it is, whether it is significant, who reviewed it and what was decided
  // about the review schedule ("record severity, significance, reviewer and escalation decision").
  category?: string;
  significance?: string;
  reviewer?: string;
  escalation?: string;
  // A performance finding is dealt with in this same record, not in a duplicate report: assessment, conclusion, evidence, impact on claims and quality, and
  // the Change Control decision.
  assessment?: string;
  conclusion?: string;
  evidenceLink?: string;
  impactNote?: string;
  changeDecision?: string;
  changeId?: string;
  // Corrective work: verified closure (verifiedBy/verifiedAt are the server's, from the person who did it), or an open action explicitly accepted
  // with its due date in the current review (acceptedOpenBy is the person's own act).
  verifiedBy?: string;
  verifiedAt?: string;
  acceptedOpenBy?: string;
  acceptedOpenDue?: string;
}

// The workbook's "SAMPLE UNDER EVALUATION" block: which sample a panel scored. A project can run several. The id is generated by
// the client (a UUID) so an entry can name a sample that has not been saved yet. [ASSUMPTION: R6-Q49]
export interface FeedbackSample {
  id: string;
  productSku?: string;
  productFamily?: string;
  developmentStage?: string;
  linkedChangeId?: string;
  sampleBatchCode?: string;
  formulaVersion?: string;
  dateIssued?: string; // YYYY-MM-DD
  panelCoordinator?: string;
  // Round 5 question 42. The code is written by the server (S-001, never typed); the confirmation of the approval route is the signed-in person's own.
  sampleCode?: string;
  sampleKind?: string;
  preparation?: string;
  studyProtocolLink?: string;
  iterationId?: string;
  changeNotApplicable?: boolean;
  changeContext?: string;
  studyRoute?: string;
  studyRouteConfirmed?: boolean; // request only: ticking it records the confirmation
  studyRouteConfirmedBy?: string;
  studyRouteConfirmedAt?: string;
}

// A reviewed correction of which sample an entry belongs to; the earlier attributions are never overwritten.
export interface FeedbackReassignment {
  fromSampleId: string;
  toSampleId: string;
  reason: string;
  by: string;
  at: string;
}

export interface FeedbackEntry {
  id: string;
  sampleId: string;
  testerName: string;
  gender: 'M' | 'F';
  dept: string;
  dateTested: string;
  texture: number; // 1-5
  fragrance: number; // 1-5
  overall: number; // 1-5
  // The workbook's dropdowns (FEEDBACK_TOO_OILY_OPTIONS / FEEDBACK_RECOMMEND_OPTIONS), not yes/no switches: a slippery film
  // can be 'Borderline', and a tester can answer 'Maybe'. 'Yes' on the first is the SAFETY flag.
  tooOilySlippery: string;
  wouldRecommend: string;
  bestLiked?: string;
  concerns?: string;
  followUpAction?: string;
  // Round 5 question 42(b): the sample the entry was first recorded against (imported default included) and every reviewed correction since.
  originalSampleId?: string;
  sampleHistory?: FeedbackReassignment[];
}

// Dedicated Study / Human Trial approval workflow (confirmed rule C2) —
// separate from the generic phase sign-off. Roles, not named individuals; the
// Independent Reviewer must not belong to the Study Author's department.
export type StudyApprovalRole = 'Study Author' | 'Department Reviewer' | 'Independent Reviewer';

export interface StudyApproval {
  role: StudyApprovalRole;
  name?: string;
  department?: string;
  date?: string;
  decision?: string;
  comments?: string;
}

// Formula version record (confirmed rule A2): a major formulation change
// creates a new version and reopens Gates 4-9; previous versions are preserved
// for audit history.
//
// Round 4 question 2 (2026-08-24) gave a version a real lifecycle, built
// 2026-08-29: FORMULA_VERSION_STATES below. Approving a replacement moves the old
// version to **Transition in Progress**, NOT Superseded; it becomes Superseded
// only once a `SupersessionDecision` exists for every market it was sold into,
// each confirming the ten facts the answer lists — because "the supersession
// decision must be recorded by a person, never inferred automatically by the
// system", which is why nothing derives it.
//
// Those ten facts span Regulatory, Quality, Supply Chain, Sales & Marketing and
// R&I. Round 5 question 5(a) (answered 2026-11-05): each fact is confirmed by the
// function accountable for it, Quality coordinates the market's supersession, and
// the authorised final approver confirms the completed transition. Which fact
// belongs to which function is our reading, [ASSUMPTION: R6-Q11]; [ASSUMPTION: R5-Q8]
// is answered (the tag stays because the sweep wants every defined question referenced).
// Round 4 question 2, transcribed: the lifecycle a formula version actually has.
// "Approval of the new version places the old version into Transition in Progress
// (not Superseded)", and it becomes Superseded only after a person records the
// per-market supersession decision below.
export const FORMULA_VERSION_STATES = [
  'Active',
  'Transition Approved',
  'Transition in Progress',
  'Superseded',
  'Withdrawn',
  'Cancelled',
] as const;
export type FormulaVersionState = (typeof FORMULA_VERSION_STATES)[number];

// Question 2's ten facts, per market, all of which must be confirmed before an old
// version becomes Superseded — "the supersession decision must be recorded by a
// person, never inferred automatically by the system", which is why nothing here
// has a derived value and why `confirmedBy` is required for the record to count.
export interface SupersessionDecision {
  id: string;
  // The version being superseded, and the market it is being superseded in.
  version: string;
  market: string;
  replacementVersion: string;
  effectiveTransitionDate: string;
  lastReleaseDate: string;
  stockDisposition: string;
  regulatoryNotificationStatus: string;
  artworkTransition: string;
  pifUpdate: string;
  salesMarketingCommunication: string;
  distributorCommunication: string;
  noFurtherBatchesConfirmed: boolean;
  // Round 5 question 5(a): who confirmed each of the ten facts (keyed by the fact's key), for the function accountable for it.
  factConfirmations?: Record<string, { by: string; at: string }>;
  // Quality coordinates the market's supersession once the ten facts stand ...
  coordinatedBy?: string;
  coordinatedAt?: string;
  // ... and the authorised final approver confirms the completed transition.
  finalApprovedBy?: string;
  finalApprovedAt?: string;
  // The final confirmation. For a decision recorded before question 5 was answered this is the one confirmation it ever had.
  confirmedBy?: string;
  confirmedAt?: string;
  notes?: string;
}

// Round 5 question 23(c): the version the initiator proposes. It changes nothing until a DIFFERENT authorised Technical / Quality reviewer confirms
// it; the proposer and the confirmer are recorded separately on the version it creates (initiatedBy / classificationConfirmedBy). [ASSUMPTION: R6-Q31]
export interface FormulaVersionProposal {
  version: string;
  changeType: 'Major' | 'Minor';
  reason?: string;
  majorCriteria: string[];
  documentationOnly: boolean;
  confirmNoRelease: boolean;
  // Round 5 question 32: for a controlled (previously approved) formula, the approved master change record this version implements.
  changeId?: string;
  proposedBy: string;
  proposedAt: string;
}

// One kind of evidence (a register read by Gates 05-11) and what was decided about it for the new formula version.
export interface EvidenceRedoItem {
  key: string;
  decision: 'Redo' | 'Reuse';
  // Why the earlier version's evidence still holds. Required when the item showed a clear sign of belonging to the earlier version.
  reason?: string;
  // A register with no formula-version column cannot show that it was redone, so the holder of the function says so.
  redoneBy?: string;
  redoneAt?: string;
}
export interface EvidenceRedoRecord {
  items: EvidenceRedoItem[];
  decidedBy: string;
  decidedAt: string;
}

export interface FormulaVersionRecord {
  version: string;
  previousVersion: string;
  date: string;
  changeType: 'Major' | 'Minor';
  reason?: string;
  initiatedBy?: string;
  // F5: the Major-change criteria the initiator selected (ids from
  // MAJOR_CHANGE_CRITERIA) and the reviewer who confirmed the classification.
  majorCriteria?: string[];
  classificationConfirmedBy?: string;
  // Formula BOM exactly as it stood at `previousVersion`, captured at the
  // moment of this version bump — lets the UI show/compare an old version's
  // composition later. Absent on history entries created before this field
  // existed. The CURRENT version's BOM is never snapshotted here — it's just
  // `ProjectData.bom` (still live/editable).
  previousBomSnapshot?: BomLine[];
  // Round 4 question 2, 2026-08-29. Absent on records created before this existed;
  // `formulaVersionState()` treats an absent value as 'Superseded' for a historic
  // record and 'Active' for the current one, which is what the app meant before
  // the lifecycle existed — not a guess about what a person would have chosen.
  state?: FormulaVersionState;
  // Round 5 question 11: the formula version history "is linked to its iteration or master CHG; it is not an independent approval route". The master
  // change record a Major version raised.
  linkedChangeId?: string;
  // Round 5 question 5(c): a correction to documents only — the manufactured formula is unchanged. A document revision, so the version it
  // replaces needs no stock transition.
  documentationOnly?: boolean;
  // Round 5 question 5(d): a person confirmed that the version this one replaced was never released.
  noReleaseConfirmedBy?: string;
}

// Controlled follow-up action attached to a gate (confirmed rules B2 + F8).
// Open actions block a plain "Proceed" pass — they may stay open only under a
// "Proceed with Conditions" decision. A **Critical** action blocks normal gate
// closure even under Proceed with Conditions (F8; consistent with F7's rule
// that critical gaps force Hold/Backtrack/Reject). "Open" for blocking purposes
// means any status other than the two terminal ones (Closed / Cancelled).
export type NextActionStatus =
  | 'Open'
  | 'In Progress'
  | 'Awaiting Information'
  | 'Ready for Verification'
  | 'Closed'
  | 'Cancelled';
export const NEXT_ACTION_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'] as const;
export type NextActionPriority = (typeof NEXT_ACTION_PRIORITIES)[number];

// Terminal statuses — an action in one of these no longer blocks a gate.
export const NEXT_ACTION_TERMINAL_STATUSES: NextActionStatus[] = ['Closed', 'Cancelled'];

export interface NextAction {
  id: string;
  gateId: string; // SG01..SG12
  description: string;
  owner?: string; // responsible for COMPLETING the action (F8)
  dueDate?: string;
  status: NextActionStatus;
  priority: NextActionPriority;
  dateCompleted?: string;
  // F8: the action owner may not unilaterally verify closure where independent
  // confirmation is required — the raiser / gate owner / an authorised reviewer
  // verifies and closes it. `raisedBy`/`verifiedBy` record that trail; the
  // owner ≠ verifier authorisation itself is enforced once real roles land (F6).
  raisedBy?: string;
  verifiedBy?: string;
  // Round 5 question 9: what a controlled action holds besides an owner, due date and priority — how completion is judged, the
  // escalation trigger, and the closure evidence. [ASSUMPTION: R6-Q15]
  completionCriteria?: string;
  escalationTrigger?: string;
  evidenceLink?: string;
  // Round 5 question 23(b): the kind of action (Administrative, Safety, Regulatory, Claims, Release, Material quality, Other), the verifier nominated
  // where closure needs independent verification, and what cancelling a substantive action carries. [ASSUMPTION: R6-Q31]
  actionType?: string;
  verifier?: string;
  cancellationReason?: string;
  cancellationImpact?: string;
  // Round 5 question 24(b): cancelling a Critical action also needs the authorised person's confirmation that no residual issue remains and that any
  // associated finding was resolved — never cancelled merely to remove a block. [ASSUMPTION: R6-Q32]
  cancellationNoResidual?: boolean;
  // Round 5 question 36: a problem found after a gate passed is recorded on the gate then open and keeps where it came from — the gate it was
  // found at, what was found (a finding or check) and the Change Control record. [ASSUMPTION: R6-Q43]
  originGateId?: string;
  originReference?: string;
  linkedChangeId?: string;
  // Gates 10-12 are signed per market, so an action belongs to ONE market or to all of them (project owner, 2026-11-11: an open
  // action in one market must not hold another). Absent = every market, which holds every lane — the same convention as a change
  // record that names no market (SW-54). Always absent on a gate that is not signed per market.
  market?: string;
}

// Round 5 question 36: an authorised review of a change to a condition that a passed gate accepted. Append-only. [ASSUMPTION: R6-Q43]
export interface ConditionChange {
  id: string;
  actionId: string;
  gateId: string;
  kind: string;
  before: string;
  after: string;
  outcome: string;
  rationale: string;
  impact?: string;
  competenceConfirmed?: boolean;
  reviewer: string;
  reviewedAt: string;
  reopenedGateIds: string[];
}

// Immutable audit record of a backtrack (confirmed rule B4 — "no silent
// corrections"): approvals/decisions are invalidated on the live records but
// their pre-backtrack values are preserved here, never deleted.
export interface BacktrackEvent {
  id: string;
  date: string;
  initiatedBy?: string;
  reason?: string;
  fromGateId: string;
  toGateId: string;
  reopenedGateIds: string[];
  previousGates: GateRecord[]; // snapshot of the affected gates before reset
  previousSignOffs: Record<number, SignOff[]>; // snapshot of un-approved phase sign-offs
}

// Per-market regulatory/launch tracking for Gates 10-12 (confirmed rule A1).
// Launch approval is hard-blocked until the market's PIF status is Approved
// (confirmed rule C5).
// Runtime list as well as a type, so a register column can offer these values
// (rule E2's per-market Regulatory approval) without a second copy going stale.
export const MARKET_APPROVAL_STATUSES = ['Not Started', 'In Progress', 'Approved', 'Blocked', 'N/A'] as const;
export type MarketApprovalStatus = (typeof MARKET_APPROVAL_STATUSES)[number];

export interface MarketTrack {
  market: string;
  // F4: the formula version this track belongs to — one track per market per
  // version, so an older version stays on the market beside the new one.
  formulaVersion: string;
  pifStatus: MarketApprovalStatus;
  regulatoryStatus: MarketApprovalStatus;
  claimsApproval: MarketApprovalStatus;
  launchApproval: MarketApprovalStatus;
  regulatoryNotes?: string;
  pifApprovedDate?: string;
  launchApprovedDate?: string;
  // Round 4 questions 13 and 14, 2026-08-29. The ACTUAL commercial launch date,
  // which is a different fact from `launchApprovedDate` above: approval is
  // permission to sell, this is the day selling started, and every post-launch
  // review interval is measured from it. "A product has launched in a market when
  // the actual commercial launch date for that market is recorded."
  actualLaunchDate?: string;
  // Question 14's per-market lifecycle beyond launch. Absent means "still selling".
  withdrawnDate?: string;
  withdrawnReason?: string;
  // Round 5 question 19(a): product already sold in a market keeps that market's Gate 12 obligations after withdrawal, for a closure period
  // and by criteria that Regulatory / Quality set from the remaining stock, the last supply and expiry and the applicable obligations, until
  // the closure is confirmed. A market the product never launched in needs none (its withdrawal reason is the closing reason). All five are
  // written by the server (the closure routes), never by the market-tracking save. [ASSUMPTION: R6-Q27]
  withdrawalClosureCriteria?: string;
  withdrawalClosureUntil?: string;
  withdrawalClosureSetBy?: string;
  withdrawalClosedAt?: string;
  withdrawalClosedBy?: string;
  // Round 5 question 25: when new information undermines the version on sale, Regulatory or Quality SUSPEND the affected approval and record why. The
  // launch approval then reads Blocked; these three say who suspended it, when and why. Server-written by the suspension route only, cleared when the
  // approval is given again. [ASSUMPTION: R6-Q33]
  approvalSuspendedBy?: string;
  approvalSuspendedAt?: string;
  approvalSuspendedReason?: string;
}

// Round 5 question 27: data saved in a phase before it opened is PRE-WORK. Each saved table of the phase (a checklist section, a requirement section, a gate's
// Key Gate Checks, a register) is one marked entry — who entered it and when — until the accountable owner decides it: Accepted, Updated (accepted after
// the reviewer corrected it) or Rejected (to be redone). [ASSUMPTION: R6-Q35]
export const PRE_WORK_STATUSES = ['Pre-work', 'Accepted', 'Updated', 'Rejected'] as const;
export type PreWorkStatus = (typeof PRE_WORK_STATUSES)[number];
export interface PreWorkEntry {
  id: string;
  phase: number;
  kind: 'checklist' | 'requirement' | 'gateChecks' | 'register';
  key: string;
  label: string;
  enteredBy?: string;
  enteredAt?: string;
  status: PreWorkStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  note?: string;
}

// Round 5 question 25: updating the PIF of a market already on sale does not withdraw what is approved. The approved PIF and the market's launch decision
// stay as they are; the update is a SEPARATE draft revision, raised under a Change Control record, and it takes effect only once it is approved.
export const PIF_REVISION_STATUSES = ['Draft', 'Under Review', 'Approved', 'Withdrawn'] as const;
export type PifRevisionStatus = (typeof PIF_REVISION_STATUSES)[number];
export interface PifRevision {
  id: string;
  market: string;
  formulaVersion: string;
  changeId: string; // the master Change Control record it was raised under
  reason: string;
  status: PifRevisionStatus;
  evidenceLink?: string;
  openedBy?: string;
  openedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
}

// Round 4 question 14's project-level roll-up, transcribed. Explicitly a summary
// of the per-market records and never a substitute: "the launch of the first
// market must not cause all other markets to be treated as launched", and
// question 18 adds that a project-level Phase 4 summary "may remain, but only as
// a roll-up — it must not replace the per-market approvals".
export const PROJECT_LAUNCH_STATUSES = [
  'Not launched',
  'Partially launched',
  'Launched in all active markets',
  'Market transition in progress',
  'Withdrawn',
] as const;
export type ProjectLaunchStatus = (typeof PROJECT_LAUNCH_STATUSES)[number];

// Round 4 question 13: a post-launch review that has come due for one market, and
// what was recorded against it. Held per project because the schedule is per
// market and the reviews accumulate over the product's life.
export interface PostLaunchReview {
  id: string;
  market: string;
  // Which milestone this review answers: '1m' | '3m' | '12m' | 'annual-N' |
  // 'signal'. A signal review is unscheduled — question 13's "a review must occur
  // earlier if a significant adverse event, complaint trend, regulatory request or
  // quality signal arises".
  milestone: string;
  dueDate: string;
  completedDate?: string;
  reviewer?: string;
  outcome?: string;
  evidenceLink?: string;
  notes?: string;
  // The change that opened this review and the formula version it is about (Round 5 question 10); absent on scheduled reviews.
  linkedChangeId?: string;
  formulaVersion?: string;
}

// ---------------------------------------------------------------------------
// Integrations (decision A3): MBc360 integrates with specialist systems rather
// than replacing them. Cosmetri is read-only master data via its API.
//
// The Cosmetri connection itself (base URL, tokens, refresh state) is NOT
// modeled here: it's a single org-wide server-held credential, never the
// browser's business (A3) — see apps/api/src/cosmetri/. The frontend only
// ever reads its status from GET /api/integrations/cosmetri/status.
// ---------------------------------------------------------------------------

export interface PowerAppsSettings {
  // "Create new raw material" change-request app: request -> approval ->
  // entered in Cosmetri -> available via the API (decision F12/d).
  newRawMaterialUrl: string;
}

// Tenant/client identity is NOT recorded here: the app registration used for
// Graph calls is the same one already configured server-side (AUTH_TENANT_ID /
// AUTH_CLIENT_ID in apps/api/.env, see apps/api/src/mailer/mailer-config.ts)
// — extended with Graph scopes (e.g. Sites.Read.All) when this sync is built,
// not a second app entered per-browser-session. Only non-identity, per-sync
// settings live here.
export interface GraphSettings {
  sharepointSiteUrl?: string;
  rawMaterialListName?: string;
}

export interface IntegrationSettings {
  powerApps: PowerAppsSettings;
  graph: GraphSettings;
}

// Change-control lifecycle status (confirmed rule F9). "Open" statuses soft-lock
// the gates the change affects; the four terminal states are treated as closed
// once a final disposition is recorded. (See isChangeOpen / CHANGE_CLOSED_STATUSES
// in config/changeTriggers.ts.)
export type ChangeStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Approved - Implementation Pending'
  | 'In Implementation'
  | 'Verification Pending'
  | 'On Hold'
  | 'Completed'
  | 'Rejected'
  | 'Cancelled'
  | 'Superseded';

export interface ChangeRecord {
  changeId: string;
  projectId?: string;
  triggerId?: string; // links to a CHANGE_TRIGGERS entry (affected gates/phases)
  trigger: string;
  productSku: string;
  affectedArea: string;
  oldVersion?: string;
  riskLevel: RiskLevel;
  // Rule E3(b): "Gate 11 requires more than a duplicate warning. It must evaluate
  // the impact classification and closure status of each open Change Control."
  // Neither riskLevel (Low/Medium/High) nor the free-text affectedArea is that
  // classification, so this holds it — values are E3(b)'s own list of impacted
  // subjects (see CHANGE_IMPACT_AREAS). Several may apply at once.
  impactAreas?: string[];
  // The project's markets this change concerns (F9). Empty or absent = not market-specific, i.e. every market (SW-54).
  markets?: string[];
  requiredAction?: string;
  evidenceLink?: string;
  requiredSignOffs?: string;
  communicationRequired: boolean;
  salesMarketingMessage?: string;
  dueDate?: string;
  status: ChangeStatus;
  // Round 4 question 34(c) (2026-08-24): "A closing date or short note alone is
  // insufficient. Final disposition includes: Final status · Outcome · What was
  // implemented or why no implementation was required · Verification evidence ·
  // Impacted formula/artwork/claim/market versions · Responsible verifier ·
  // Closure date · Remaining action or transition requirement, if any."
  //
  // Three of the eight already existed — `status` is the final status,
  // `closureEvidence` is the verification evidence, `closedDate` is the closure
  // date. `isChangeDispositionRecorded` used to accept ANY ONE of the last two,
  // which is exactly the "closing date alone" the answer rejects. The five below
  // are new; all are needed before a terminal status stops blocking Gate 11.
  closureEvidence?: string;
  closedDate?: string;
  closureOutcome?: string;
  closureImplementation?: string;
  closureImpactedVersions?: string;
  closureVerifier?: string;
  // The one field the answer marks optional — "if any" — so it is deliberately NOT
  // required by `isChangeDispositionRecorded`. A change with nothing left to
  // transition should not be blocked into inventing something.
  closureRemainingAction?: string;
  // Round 5 question 10 (2026-11-11): the controlled impact assessment of a change. `impactTriage` is blank until Quality's
  // change-control reviewer assesses it; the four fields after it are WRITTEN BY THE SERVER from the triage act (a client value
  // is discarded). `confirmedGates` is the full scope Quality confirmed (the trigger only suggests a minimum), and the gates a
  // Material outcome reopened. [ASSUMPTION: R6-Q16]
  impactTriage?: string;
  triageReason?: string;
  triageBy?: string;
  triageDate?: string;
  confirmedGates?: string[];
  // Gates 10-12 are decided market by market, so a Material outcome can name the markets it reaches; only those markets lanes of the
  // per-market gates in the scope are reopened. Empty = every market. [ASSUMPTION: R6-Q16]
  confirmedMarkets?: string[];
  // Area-specific assessments of this change, each recorded by the holder of the accountable function (Round 5 question 11). Server-written.
  areaAssessments?: { area: string; outcome: string; note?: string; assessedBy: string; assessedAt: string }[];
  // Which recorded evidence no longer holds for the formula version this change creates, decided by Quality / change-control (2026-12-07,
  // `utils/evidenceRedo.ts`). Server-written. [ASSUMPTION: R6-Q58]
  evidenceRedo?: EvidenceRedoRecord;
  // "Rejected/Cancelled changes need recorded confirmation that no controlled implementation occurred and no residual impact
  // remains" — or, if implementation did occur, that its reversal or correction was verified.
  restoreConfirmation?: string;
  // Round 5 question 11: the master change record is the CHG; the numbers other books used for the same change (an FC- number of the
  // Formulation Change Register) are its aliases, so a link to FC-001 resolves to this record. Written by the server only.
  aliasIds?: string[];
  // Round 5 question 32: a change that HAPPENED before it was recorded. The real implementation date and the approval gap are preserved as first
  // recorded (never edited afterwards); the record holds the readiness it can affect until its impact has been reviewed, and the reviewer states
  // whether a deviation is needed.
  retrospective?: boolean;
  actualImplementationDate?: string;
  approvalGap?: string;
  retrospectiveReview?: string;
  // Round 5 question 11: the base data every change-control view reads — who asked for the change and when, what changed and why, who made it,
  // and the communication to the market. Kept on the master record so a view (the Formulation Change Register) never stores a second copy.
  requestedBy?: string;
  // The formula or artwork version the change leads to (the old one is `oldVersion`). Occurrence-specific, so it belongs on the change record,
  // not on the rulebook sheet that lists the TYPES of change (Round 5 question 11).
  newVersion?: string;
  dateRequested?: string;
  explanation?: string;
  reasons?: string;
  changedBy?: string;
  communicatedToMarket?: string;
  communicationAcknowledgedBy?: string;
  owner: string;
  notes?: string;
}

// One reason the system found for stopping a project (SW-31). Today only a Critical gap assessment
// qualifies; the list lives in `utils/projectStop.ts` so a further ground is added in one place.
export interface ProjectStopGround {
  kind: 'critical-gap';
  gateId: string;
  criticality: string;
  impactCategory?: string;
  rationale?: string;
  assessor?: string;
  assessmentDate?: string;
  requiredAction?: string;
}

export interface ProjectIdentity {
  id: string;
  productCode: string;
  projectLead: string;
  productGroup: string;
  brandCustomer: string;
  dateOpened: string;
  targetLaunchDate: string;
  productSku: string;
  ownerDepartment: string;
  markets: string[];
  // Per-project review owners / co-signers, keyed by REVIEW_ROLES[].key (see
  // packages/shared/src/config/reviewers.ts). Entered (all required) on the
  // Create New Project form; each page composes its "Review owner · Co-sign: …"
  // caption from these via composeReviewOwner(). Replaces the old hardcoded
  // demo-name strings that used to live in config.
  reviewers: Record<string, string>;
  // Set while the project is archived (2026-07-26). Archiving is reversible and
  // hides the project from the default list; only a role holding
  // `project|archive` may set it. Absent = active.
  archived?: { at: string; by?: string };
  // Set when the project was stopped (SW-31): the final end of a project that can no longer go on.
  // Irreversible and read-only. `grounds` is what the SYSTEM found at that moment, written by the server,
  // beside the `comment` the person who stopped it gave.
  stopped?: { at: string; by?: string; atGate?: string; comment: string; grounds: ProjectStopGround[] };
  // ---------------------------------------------------------------------
  // Gate 1 "Opportunity & Request" capture (2026-08-09, SME Round 3 B1/B2/B3).
  // Deliberately OPTIONAL here and NOT required on the Create New Project form,
  // even though they are Mandatory at Gate 1: the appendix lists them as GATE 1
  // requirements, not creation requirements, and at the opportunity stage some
  // genuinely are not known yet. Making them create-form-mandatory would repeat
  // the sg01-owner mistake — a check that reads a field the form guarantees is
  // vacuously satisfied by construction and can never actually block. Someone
  // must go and fill these in for Gate 1 to pass.
  //
  // CONFIRMED by Round 4 question 20, 2026-08-24: "Current approach is correct —
  // fields optional when the project shell is first created, mandatory before
  // Gate 1 passes." A project may be opened with a temporary name or identifier,
  // creator, date and initial owner; Gate 1 then requires the substantive
  // opportunity and request information. Nothing to change here.
  // ---------------------------------------------------------------------
  // B1 — the requester, kept as separate fields per "the requester's name and
  // department should remain separate fields". Where the request ORIGINATED is
  // NOT here: it is the `requestOrigin` checklist section (gate 01), because an
  // option list belongs in the workbook's option-table shape, with a per-option
  // owner / status / evidence link / rationale a single field cannot hold.
  requesterName?: string;
  requesterDepartment?: string;
  // B2 — the prose half of the "Initial product scope defined" Key Gate Check:
  // proposed product type, intended purpose and the known boundaries of the
  // request. The fourth thing B2 asks for (new development / reformulation /
  // claim change / …) is the `projectNature` checklist section, for the same
  // reason as above plus the trigger that must read it. The checklist-table shape
  // is CONFIRMED by Round 4 question 22(a), and keeping these five free-text
  // fields in their own "Opportunity & Request — Gate 1" block rather than moving
  // them into the Project Identification table is confirmed by 22(e).
  initialScope?: string;
  // B3 — deliberately lightweight and SEPARATE from the Gate 02 target-user /
  // target-market checklists: "These are preliminary fields and do not replace
  // the complete Gate 2 assessment. Gate 2 should confirm, refine and formally
  // approve them." Wiring Gate 1 to the Gate 02 checklists would have forced the
  // team to finish Gate 2's work before Gate 1 could close.
  initialTargetUsers?: string;
  // There is deliberately no `initialTargetMarkets` beside it. Round 4 question
  // 24 (2026-08-24, built 2026-08-29) removed that field: "Use the existing
  // Countries / Markets parameter as the single source of truth." `markets`
  // above therefore stopped being mandatory to create the project shell and
  // became mandatory before Gate 1 passes instead — which is what keeps
  // `sg01-market-user` from being decoration, the exact concern that had put a
  // second free-text field here. `initialTargetUsers` stays: it duplicates
  // nothing, and B3's "preliminary, does not replace Gate 2" reasoning still
  // holds for the user half.
}

// Generic evidence-register row (Supplier_RM_Evidence, Prohibited_Ingredients,
// Test_Report_Index, PIF_Checklist_ASEAN, ...). Shape varies per register, so it's a
// free-form record; RegisterConfig (config/registers.ts) declares the real columns.
export type RegisterRow = Record<string, string | number | boolean | undefined>;

// A responsible reviewer's assessment of an AUTO-GENERATED "not applicable"
// reason (Round 4 question 16: for a safety-, regulatory-, claims- or
// release-critical item the generated rationale "must still be acknowledged by the
// responsible reviewer before gate closure"). ONE row per (gate, item), edited in
// place by whoever is the nominated reviewer at the time — acknowledging it, or
// recording that they do NOT with a reason. Nothing is deleted: every edit is an
// audit event carrying the values before and after. The row only counts while its
// `rationale` still equals the rationale the engine generates today — if the facts
// behind the "not applicable" changed, it is an assessment of words nobody is
// reading any more. Who may edit it is decided in utils/readinessAck.ts
// [ASSUMPTION: R5-Q6].
// One edit of a readiness acknowledgement, read from the append-only audit trail (the row itself is edited in
// place, so this is the only place what it said before stays readable — B4, no silent corrections). Oldest first.
// Round 5 question 37(b): who held a function on a project, and when it changed hands — read from the audit trail, never written by a store action.
export interface FunctionAssignmentEvent {
  id: string;
  roleKey: string;
  before?: string; // absent when nobody held it before
  after: string;
  by: string;
  date: string; // ISO
}

export interface ReadinessAckEvent {
  id: string;
  gateId: string;
  itemId: string;
  functionKey?: string; // which function acknowledged (absent on events recorded before 2026-11-06)
  kind?: 'withdrawn'; // absent = an acknowledgement; 'withdrawn' = the acknowledgement was taken back
  by: string;
  date: string; // ISO
}

export interface ReadinessAcknowledgement {
  id: string;
  gateId: string;
  itemId: string;
  functionKey: string; // the function this person acknowledged AS (one row per gate, item and function)
  rationale: string; // the generated explanation that was acknowledged, verbatim
  // The project facts this was acknowledged against: target users, markets and the major formula version (acknowledgementBasis).
  // Absent on a row from before it existed, which is judged by its wording as it always was.
  basis?: string;
  acknowledgedByUserId?: string; // undefined once that account has been deleted
  acknowledgedByName: string; // snapshot — survives a rename or deletion
  acknowledgedAs: string; // the function's label, e.g. "Safety / Scientific Review" — snapshot of the capacity
  acknowledgedAt: string; // ISO timestamp, server clock, of the LAST edit
}

export interface ProjectData {
  identity: ProjectIdentity;
  gates: GateRecord[];
  checklists: Record<string, ChecklistItem[]>;
  requirements: Record<string, RequirementItem[]>;
  gateChecks: GateCheck[];
  phaseClosures: Record<number, PhaseClosure>; // keyed by phase 1..4
  bom: BomLine[];
  packagingBom: PackagingBomLine[];
  costing: CostingInputs;
  formulaProperties: FormulaProperties;
  assessments: ProjectAssessments;
  evidence: EvidenceItem[];
  capa: CapaRecord[];
  feedbackSamples: FeedbackSample[];
  feedback: FeedbackEntry[];
  registers: Record<string, RegisterRow[]>; // keyed by RegisterConfig.key
  // Register closing (2026-08-27) — keyed by RegisterConfig.key, present only
  // for registers with a specific `gate` (gateRefHighestGateId(config.gate)
  // !== undefined). A key missing from this map means "not yet scaffolded /
  // not closeable", same as an empty registers[key] means "no rows".
  registerClosures: Record<string, RegisterClosureState>;
  nextActions: NextAction[]; // controlled per-gate follow-up actions (rule B2)
  // Change Control records for THIS project. Added 2026-08-12 for rule E3(b),
  // which makes Gate 11 evaluate each open change's impact classification — a
  // rule the readiness engine cannot apply to data it cannot see. Until then
  // changes lived only in a global store slice (a leftover from the demo), and
  // the API already loaded them per project without putting them here.
  changes: ChangeRecord[];
  backtrackEvents: BacktrackEvent[]; // immutable backtrack audit log (rule B4)
  gateChangeLog: GateChangeLogEntry[]; // immutable log of ordinary Phase Gate Flow field edits
  functionAssignmentLog?: FunctionAssignmentEvent[]; // who held each function and when it changed hands (Round 5 question 37(b))
  gateHoldLog?: GateHoldEntry[]; // a passed gate that a change put on hold, recorded when it happened (Round 5 question 10)
  gateSignOffLog: GateSignOffEvent[]; // immutable log of gate sign-off signatures and withdrawals
  marketTracks: MarketTrack[]; // per-market Gate 10-12 tracking (rules A1/C5)
  studyApprovals: StudyApproval[]; // dedicated study approval workflow (rule C2)
  // Per-gate sign-off records (Round 4 questions 18/29). Sparse: a row exists only
  // once somebody has been nominated or has signed, so an absent (gate, market,
  // role) is simply unsigned — which is what the readiness check reads.
  gateSignOffs: GateSignOff[];
  formulaVersion: string; // current formula version, e.g. "F1.0" (rule A2)
  formulaVersionHistory: FormulaVersionRecord[];
  // The current version's own kind. The history holds every version but this one, and the lifecycle needs to know whether the current
  // version was a Major change, a Minor one or a documentation-only correction (Round 5 question 5).
  currentFormulaVersionRecord?: Pick<FormulaVersionRecord, 'previousVersion' | 'changeType' | 'documentationOnly' | 'linkedChangeId'>; // prior versions, audit history (rule A2)
  // Round 4 question 2 — per-market supersession decisions, and question 13's
  // post-launch reviews. Both are append-mostly records of acts, not settings.
  supersessionDecisions: SupersessionDecision[];
  postLaunchReviews: PostLaunchReview[];
  // Reviewer acknowledgements of auto-generated N/A reasons — append-only.
  readinessAcknowledgements: ReadinessAcknowledgement[];
  // Round 4 question 8, listed per post-market finding (2026-10-13) — see ChangeControlAssessment.
  changeControlAssessments: ChangeControlAssessment[];
  // Round 5 question 7, one per affected area — see ScaleUpAssessment.
  scaleUpAssessments: ScaleUpAssessment[];
  // Round 5 question 12, one per market added after Gate 1 — see MarketAdditionAssessment.
  marketAdditionAssessments: MarketAdditionAssessment[];
  // Round 5 question 23(c): the formula version waiting for a different reviewer's confirmation, if any.
  formulaVersionProposal?: FormulaVersionProposal;
  // Round 5 question 25: the draft and approved revisions of a market's PIF.
  pifRevisions: PifRevision[];
  // Round 5 question 27: the marked pre-work entries of every phase.
  preWorkEntries: PreWorkEntry[];
  // Round 5 question 36: reviewed changes to the conditions a passed gate accepted.
  conditionChanges: ConditionChange[];
  // The edit history of those entries, read from the audit trail (never written by a store action).
  readinessAckLog: ReadinessAckEvent[];
  phaseSignOffLog: PhaseSignOffEvent[]; // immutable log of phase sign-off signatures and withdrawals
  // Company reference data resolved for THIS project — read-only, refreshed on
  // every read, never written by a store action. See ProjectReferenceData above.
  reference: ProjectReferenceData;
  // The company lists as they stood when a gate PASSED, for each passed gate where they differ from `reference` now (SW-52,
  // Round 5 question 1(d)). A passed gate is judged by this copy, not by the live lists; absent when nothing differs.
  gateReference?: Record<string, ProjectReferenceData>;
  // Impact assessments raised by changes to the company lists (Round 5 question 1(d)).
  impactAssessments: ImpactAssessmentRecord[];
}
