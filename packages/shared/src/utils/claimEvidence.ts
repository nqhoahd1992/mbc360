// Gate 3 rule (F1 appendix, docs/rounds/2026-07-21-sme-reply-F1-F14.txt): "A claim may remain under
// development, but unsupported wording must not be marked as approved."
// Hard-blocked 2026-07-27 (user-requested) at the point that rule actually
// bites — Published Information Approval (rules C6/F11), which already
// covers every public-facing channel including labels and sales material
// (see that register's own description).
//
// Extended 2026-08-12 to the rest of rule D2 (SME Round 3), which governs how
// OTHER records use a claim rather than the claim ledger itself. Three
// conditions now decide whether a Published Info row may sit at a released
// state, all evaluated by `publishedInfoViolations` so the UI (save-guard) and
// the API (authoritative) can never drift:
//
//   1. Claim ID linkage — "every external product-benefit, safety, efficacy,
//      performance or suitability statement should be required to link to a
//      Claim ID. Linkage may remain optional only for genuinely non-product
//      corporate information that contains no product claim or technical
//      statement." Blank Claim ID used to be both the default AND the
//      exemption, so a row escaped every rule below by leaving it empty. The
//      exemption is now asserted (`noProductClaim`) and attributed
//      (`noProductClaimBy`, filled server-side).
//   2. Claim status — the original 2026-07-27 rule, unchanged.
//   3. Wording equivalence — "do not enforce an absolute character-for-
//      character lock… retain master approved wording, proposed channel
//      wording, comparison/review status, reviewer approval. Minor adaptation
//      may be allowed where the meaning, scope, qualifiers and evidence burden
//      remain unchanged. Any material change must create a new or revised claim
//      record. Automated similarity checking may be used as a warning, but
//      final equivalence must be confirmed by an authorised reviewer."
//
// Two parts of D2 are deliberately NOT here, because neither had a record to
// attach to and inventing one would have been guessing: "final artwork approval"
// (packagingSpecsArtwork has no claim linkage at all) and "external publication"
// as a separate act from reaching a released state.
//
// Round 4 question 30 (2026-08-24) answered both, and both are built (2026-08-29):
//   (c) final artwork approval IS the Packaging/Artwork Approval record, which now
//       carries a `claimIds` column and is hard-blocked by `artworkClaimBlockers`
//       below where any linked claim is Pending · Unsupported · Not approved for
//       the market · Superseded · Not approved for the intended wording or channel;
//   (d) external publication is a separate event from Approval for Release, held
//       in the new `publicationRecord` register (date · channel · market · URL,
//       file or artwork reference · published version · person responsible ·
//       withdrawal or supersession date). For printed packaging the equivalent
//       event is Release to Print, which is a channel value there.
import type { ProjectData, RegisterRow } from '../types';
import { claimIsExcluded, claimLibraryReuseHolds } from '../config/claimReview';
import { artworkClaimRevisionDrift } from './artworkApproval';
import {
  CLAIM_STATUSES_BLOCKING_ARTWORK,
  CLAIM_USE_APPROVING,
  EVIDENCE_BASIS_NOT_PRODUCT_LEVEL,
  PACKAGING_LABEL_CHANNEL,
  PUBLICATION_EVENTS_PUTTING_OUT,
  PUBLICATION_EVENT_RELEASE_TO_PRINT,
  RELEASED_INFO_STATES,
  WORDING_EQUIVALENT_VALUES,
  WORDING_MATERIAL_CHANGE,
} from '../config/registers';

export interface PublishedInfoViolation {
  row: RegisterRow;
  // Which of the three conditions failed — lets the UI colour the right cell
  // instead of only reddening the whole row.
  kind: 'unlinked' | 'unsupported' | 'wording' | 'use' | 'workflow';
  reason: string;
}

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

// Any cell value as a comparable string. Unlike `text` above — which deliberately
// treats a non-string as absent, because the columns it reads are text fields —
// this keeps numbers and booleans, so a `number` column can be compared at all.
const cell = (value: unknown): string => (value === undefined || value === null ? '' : String(value).trim());

// Compared after normalising, so a trailing space or a double space is not a
// "difference" anyone should have to classify. Case and punctuation ARE
// significant: "supports skin health" vs "Supports skin health." is trivial,
// but so is asking a reviewer to tick a box for it, whereas treating
// "helps soothe" and "soothes" as equal would be the app deciding equivalence —
// which D2 explicitly reserves for a person.
const normaliseWording = (value: unknown): string => text(value).replace(/\s+/g, ' ');

// Round 5 question 6(c): "Suspend further use of withdrawn wording". A claim cannot be NEWLY linked to a Claims Library entry that has been
// withdrawn; a link it already had stays on record (and the claim goes back to review, since it is no longer covered). Returns the Claim IDs
// whose link was just changed to a withdrawn entry.
export function newLinksToWithdrawnWording(
  committed: readonly Record<string, unknown>[],
  incoming: readonly Record<string, unknown>[],
  library: readonly { id: string; status: string }[],
): string[] {
  const withdrawn = new Set(library.filter((e) => e.status === 'Withdrawn').map((e) => e.id));
  const before = new Map(committed.map((r) => [String(r.claimId ?? '').trim(), String(r.libraryEntryId ?? '').trim()]));
  return incoming
    .filter((r) => {
      const entry = String(r.libraryEntryId ?? '').trim();
      return entry !== '' && withdrawn.has(entry) && before.get(String(r.claimId ?? '').trim()) !== entry;
    })
    .map((r) => String(r.claimId ?? '').trim() || '(no Claim ID)');
}

export function wordingDiffers(master: unknown, proposed: unknown): boolean {
  const m = normaliseWording(master);
  const p = normaliseWording(proposed);
  if (m === '' || p === '') return false; // nothing to compare against yet
  return m !== p;
}

// D2: "Automated similarity checking may be used as a warning, but final
// equivalence must be confirmed by an authorised reviewer." So this returns a
// number for the UI to show and NEVER decides anything — no caller branches on
// it. Word-overlap (Jaccard) rather than character distance, because the
// adaptations D2 has in mind are shortenings and re-orderings for a channel,
// where shared vocabulary is the signal.
export function wordingSimilarity(master: unknown, proposed: unknown): number {
  const tokens = (value: unknown) =>
    new Set(
      normaliseWording(value)
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, '')
        .split(' ')
        .filter(Boolean),
    );
  const a = tokens(master);
  const b = tokens(proposed);
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  return shared / (a.size + b.size - shared);
}

// "This record makes no product claim" and "this record's claim is CL-01" cannot
// both be true. Unlike everything in `publishedInfoViolations`, this is not a
// release condition — it is incoherent at any workflow state, so it is checked on
// every save.
//
// The UI prevents it structurally (ticking is disabled while a claim is linked,
// and the picker is disabled once ticked) and this is the API's matching refusal.
// Deliberately NOT resolved by clearing the Claim ID when the box is ticked:
// silently dropping a link someone recorded is the "no silent corrections"
// failure (B4). The person unlinks it themselves, or leaves the box alone.
export function contradictoryClaimRows(publishedInfoRows: RegisterRow[]): RegisterRow[] {
  return publishedInfoRows.filter((row) => !!row.noProductClaim && text(row.claimId) !== '');
}

// Round 4 question 30(e): "the content owner may PROPOSE 'No product claim or
// technical statement'. The exemption must be CONFIRMED by a Technical or
// Regulatory reviewer before release." Until 2026-08-29 anyone who could edit the
// register could tick it and release on it — the claim of "there is no claim here"
// was the one claim nobody checked.
//
// The confirmer is recorded server-side from the session (like every other
// attributed act in this app), and the capability is what the Role Editor grants.
export const CLAIM_EXEMPTION_CAPABILITY = 'claim-exemption|confirm';

export function unconfirmedExemptionRows(publishedInfoRows: RegisterRow[]): RegisterRow[] {
  return publishedInfoRows.filter(
    (row) =>
      RELEASED_INFO_STATES.includes(String(row.workflowState)) &&
      !!row.noProductClaim &&
      text(row.noProductClaimConfirmedBy) === '',
  );
}

// Round 4 questions 26 and 30(b), 2026-08-29. "Once a claim revision receives
// Regulatory or Gate 10 approval, that revision becomes read-only. A new wording
// or evidence position creates a new revision or new Claim ID."
//
// So an approved revision is frozen at the level of the REVISION, not the row: the
// row stays editable, but changing anything the approval covers requires bumping
// the revision — which is what makes "a new wording creates a new revision" a
// mechanic rather than an instruction nobody can be held to.
//
// What the approval covers is the claim as approved: its wording, its
// classification and the evidence position that classification rests on. The
// review-trail columns are deliberately NOT frozen — a later review is exactly how
// a claim is reassessed, and freezing them would make the "must invalidate the
// previous review" rule of question 27 unimplementable.
export const REVISION_CONTROLLED_COLUMNS = [
  { key: 'approvedWording', label: 'Approved claim wording' },
  { key: 'claimCategory', label: 'Claim category' },
  { key: 'claimRisk', label: 'Claim risk' },
  { key: 'claimSubjects', label: 'Claim subjects' },
  { key: 'evidenceBasisRequired', label: 'Evidence basis required' },
] as const;

// Who approved the revision, and when. Frozen with the revision (see below), and
// on the server only ever recorded as the signed-in person (`revisionApprovalForgeries`).
export const REVISION_APPROVAL_COLUMNS = ['revisionApprovedBy', 'revisionApprovedDate', 'revisionTechnicalApprovedBy', 'revisionTechnicalApprovedDate'] as const;

// Round 5 question 18(c): "The authorised Regulatory reviewer approves market/wording compliance and the authorised Technical reviewer approves
// substantiation where required. Gate 10 confirms those decisions; being a gate approver does not itself grant Regulatory authority."
// So the Regulatory approval of a revision (`revisionApprovedBy`) is recorded by the holder of Regulatory Claims on the project and the
// Technical one (`revisionTechnicalApprovedBy`) by the holder of Technical Claims, each in their own name; the right to decide Gate 10 and the
// administrator role grant neither. Our reading of who is "authorised" is the function holders named when the project is created [ASSUMPTION: R6-Q26].
export const REVISION_APPROVAL_FUNCTIONS = {
  revisionApprovedBy: { functionKey: 'regulatory-claims', label: 'Regulatory Claims' },
  revisionTechnicalApprovedBy: { functionKey: 'technical-claims', label: 'Technical Claims' },
} as const;

// Question 26: a revision is frozen once it "receives Regulatory or Gate 10 approval" (first reading: a Regulatory representative or someone who
// may decide Gate 10 — [ASSUMPTION: R5-Q37]). Round 5 question 18(c) replaced that: the Regulatory and Technical reviewers approve, Gate 10 only
// confirms, and the right to decide a gate grants neither authority. See REVISION_APPROVAL_FUNCTIONS below.

// Rows whose "Revision approved by" is newly set or changed in this save to
// anyone other than `actorName`. An approval names the person who gave it; a
// picker that lets one person record another's approval is the free-text
// signature D1 rejected, in a different column.
export function revisionApprovalForgeries(before: RegisterRow[], after: RegisterRow[], actorName: string): string[] {
  const previous = new Map(before.filter((r) => text(r.claimId) !== '').map((r) => [text(r.claimId), r]));
  const out: string[] = [];
  for (const row of after) {
    for (const column of Object.keys(REVISION_APPROVAL_FUNCTIONS) as (keyof typeof REVISION_APPROVAL_FUNCTIONS)[]) {
      const by = text(row[column]);
      if (by === '') continue;
      const old = previous.get(text(row.claimId));
      if (old && text(old[column]) === by) continue;
      if (by !== actorName) out.push(`${text(row.claimId) || '(no Claim ID)'} (${REVISION_APPROVAL_FUNCTIONS[column].label})`);
    }
  }
  return out;
}

// The approvals newly recorded in this save, each with the function whose holder alone may record it (REVISION_APPROVAL_FUNCTIONS).
export function newRevisionApprovals(
  before: RegisterRow[],
  after: RegisterRow[],
): { claimId: string; column: keyof typeof REVISION_APPROVAL_FUNCTIONS }[] {
  const previous = new Map(before.filter((r) => text(r.claimId) !== '').map((r) => [text(r.claimId), r]));
  const out: { claimId: string; column: keyof typeof REVISION_APPROVAL_FUNCTIONS }[] = [];
  for (const row of after) {
    for (const column of Object.keys(REVISION_APPROVAL_FUNCTIONS) as (keyof typeof REVISION_APPROVAL_FUNCTIONS)[]) {
      if (text(row[column]) !== '' && text(previous.get(text(row.claimId))?.[column]) !== text(row[column])) {
        out.push({ claimId: text(row.claimId) || '(no Claim ID)', column });
      }
    }
  }
  return out;
}

// A revision is approved once the Regulatory reviewer or the Technical reviewer has approved it (with the date): either approval stands for the
// exact words, so either one freezes them (question 18(c): "freeze the exact approved revision").
export function isRevisionApproved(row: RegisterRow): boolean {
  return (
    (text(row.revisionApprovedBy) !== '' && text(row.revisionApprovedDate) !== '') ||
    (text(row.revisionTechnicalApprovedBy) !== '' && text(row.revisionTechnicalApprovedDate) !== '')
  );
}

// The columns a confirmed evidence plan freezes.
const PLAN_COLUMNS = ['evidenceBasisRequired'];

// Round 5 question 28(a): "A claimed finished-product effect cannot be exempted merely by selecting ingredient-level evidence." A claim that says it claims an
// effect of the finished product cannot also rest on an evidence basis that exempts it from product-level evidence. [ASSUMPTION: R6-Q36]
export function evidenceBasisContradictions(rows: RegisterRow[]): string[] {
  return rows
    .filter((r) => text(r.claimsProductEffect) === 'Yes' && EVIDENCE_BASIS_NOT_PRODUCT_LEVEL.includes(text(r.evidenceBasisRequired)))
    .map((r) => `${text(r.claimId) || '(new claim)'}: it claims an effect of the finished product, so its evidence basis cannot be "${text(r.evidenceBasisRequired)}"`);
}

// A revision bump withdraws the confirmation of the evidence plan of THAT claim alone (a targeted re-review), nothing later and nothing elsewhere.
export function clearConfirmedPlansOnNewRevision(before: RegisterRow[], after: RegisterRow[]): RegisterRow[] {
  const previous = new Map(before.filter((r) => text(r.claimId) !== '').map((r) => [text(r.claimId), r]));
  return after.map((row) => {
    const old = previous.get(text(row.claimId));
    if (!old || text(old.evidencePlanConfirmedBy) === '' || cell(row.revision) === cell(old.revision)) return row;
    return { ...row, evidencePlanConfirmedBy: '', evidencePlanConfirmedDate: '' };
  });
}

// Changes made to an approved revision without bumping it. Empty when every edit
// is legitimate — either the revision moved on, or nothing controlled changed.
export function frozenRevisionEdits(
  before: RegisterRow[],
  after: RegisterRow[],
): { claimId: string; changed: string[] }[] {
  const previous = new Map(
    before.filter((r) => text(r.claimId) !== '').map((r) => [text(r.claimId), r]),
  );
  const out: { claimId: string; changed: string[] }[] = [];
  for (const row of after) {
    const id = text(row.claimId);
    const old = id === '' ? undefined : previous.get(id);
    // Round 5 question 28(a): once the evidence PLAN is confirmed (before Gate 5), the evidence basis and the finished-product-effect statement change only
    // through a new revision, even before the revision is approved. [ASSUMPTION: R6-Q36]
    const planConfirmed = !!old && text(old.evidencePlanConfirmedBy) !== '';
    if (!old || (!isRevisionApproved(old) && !planConfirmed)) continue;
    // Bumping the revision is the sanctioned route, so an edit that comes with a
    // new revision number is not a frozen edit at all — it is question 30(b)'s
    // "new revision of the same Claim ID".
    //
    // Compared with `cell`, not the module's `text` helper: `revision` is a
    // `number` column, and `text` returns '' for anything that is not a string —
    // so every revision compared equal to every other and the bump was never
    // detected. Found by an end-to-end test, not by reading the code.
    if (cell(row.revision) !== cell(old.revision)) continue;
    const changed: string[] = (isRevisionApproved(old) ? REVISION_CONTROLLED_COLUMNS : REVISION_CONTROLLED_COLUMNS.filter((c) => PLAN_COLUMNS.includes(c.key)))
      .filter((c) => cell(row[c.key]) !== cell(old[c.key]))
      .map((c) => c.label);
    if (!isRevisionApproved(old) && cell(row.claimsProductEffect) !== cell(old.claimsProductEffect)) changed.push('Claims an effect of the finished product');
    // The approval itself is frozen too (SME rule audit B21, 2026-10-04). It was
    // not, so two saves walked straight round the rule: the first cleared
    // "Revision approved by", which made the revision unapproved, and the second
    // re-worded it freely. An approval is withdrawn by moving to a new revision.
    // Question 18(c): the Regulatory and the Technical approval are two acts, so the second may be ADDED to an approved revision; what is
    // already recorded cannot be changed or cleared.
    if (isRevisionApproved(old) && REVISION_APPROVAL_COLUMNS.some((k) => cell(old[k]) !== '' && cell(row[k]) !== cell(old[k]))) changed.push('Revision approval');
    if (changed.length > 0) out.push({ claimId: id, changed });
  }
  return out;
}

// Round 4 question 30(c)'s two USE conditions — "not approved for the market"
// and "not approved for the intended … channel" — plus a Regulatory review that
// said no (SME rule audit B22, 2026-10-04). The claim's own status can read
// "Supported" while its Regulatory review outcome is "Not Approved"; and a claim
// cleared for one market is not cleared for another.
//
// The market/channel record is the SKU claim register: one row per claim × SKU ×
// market × intended channel. Round 5 question 17(b) (answered 2026-11-05) replaced the
// first reading ("Completed is approved"): "'Complete' is a work status, not approval.
// Add an explicit claim-use decision ... Artwork/publication reads that decision and
// the matching revision; a Complete row alone cannot authorise a claim." A use is
// authorised by a row for that claim, market and channel whose decision is Approved
// (or Approved with Conditions with the conditions confirmed met) and whose recorded
// revision is the claim's CURRENT one. Everything else — Pending, Not Approved,
// Withdrawn, a blank decision, conditions not yet met, a claim revised since — does
// not. (The first reading, "a Completed row is approved", was [ASSUMPTION: R5-Q38].) [ASSUMPTION: R6-Q25]
const CLAIM_REVIEW_REFUSED = ['Not Approved', 'Further Information Required'];

// A blank decision is Pending (question 17(b) lists Pending first, and nothing has been decided).
export const claimUseDecisionOf = (row: RegisterRow): string => text(row.claimUseDecision) || 'Pending';

// Why one claim-use row does NOT authorise its claim, or undefined when it does.
export function claimUseRowRefusal(row: RegisterRow, claim: RegisterRow): string | undefined {
  // Round 5 question 18(a): an excluded (rejected) concept is outside the active scope and authorises no use whatever the row says.
  if (claimIsExcluded(claim)) return 'the claim is excluded from the active scope as a rejected concept';
  const decision = claimUseDecisionOf(row);
  if (decision === 'Pending') return 'the claim-use decision is still Pending (a Complete work status is not an approval)';
  if (decision === 'Not Approved' || decision === 'Withdrawn') return `the claim-use decision is "${decision}"`;
  if (decision === 'Approved with Conditions' && text(row.conditionsMet) !== 'Y') return 'its conditions are not yet confirmed as met';
  const decided = cell(row.approvedRevision);
  const current = cell(claim.revision);
  if (decided !== current) return `the decision covers revision ${decided || '(none recorded)'}, and the claim is now at revision ${current || '(none)'}`;
  return undefined;
}

export function claimUseBlocker(
  claim: RegisterRow,
  use: { market?: unknown; channel?: unknown },
  skuClaimRows: RegisterRow[],
): string | undefined {
  const id = text(claim.claimId);
  const outcome = text(claim.regulatoryReviewOutcome);
  if (CLAIM_REVIEW_REFUSED.includes(outcome)) return `claim ${id}'s Regulatory review outcome is "${outcome}"`;
  const market = text(use.market);
  if (market === '') return undefined;
  const rows = skuClaimRows.filter((r) => text(r.claimId) === id && text(r.market) === market);
  // The SKU Claims / PIF Register belongs to Gates 3 and 10 and is read-only once Gate 10 has passed, so a use that was not recorded there by then needs a
  // Backtrack to Gate 10 — said where the person is blocked. Whether a later gate may add a channel is asked as R6-Q55. [ASSUMPTION: R6-Q55]
  const lateNote = ' — the SKU Claims / PIF Register is read-only once Gate 10 has passed, so a use recorded after that needs a Backtrack to Gate 10';
  if (rows.length === 0) return `claim ${id} is not approved for ${market} on the SKU claim register${lateNote}`;
  const channel = text(use.channel);
  // One row per channel: a use names the channel it goes out on, and only a decision recorded for that channel counts.
  const forChannel = channel === '' ? rows : rows.filter((r) => text(r.intendedChannel) === channel);
  if (forChannel.length === 0) return `claim ${id} is not approved for the "${channel}" channel in ${market}${lateNote}`;
  const refusals = forChannel.map((r) => claimUseRowRefusal(r, claim));
  if (refusals.some((r) => r === undefined)) return undefined;
  return `claim ${id} is not approved for ${market}${channel ? ` on the "${channel}" channel` : ''}: ${refusals[0]}`;
}

// ---------------------------------------------------------------------------
// The claim-use decision and the publication record (Round 5 question 17)
// ---------------------------------------------------------------------------
const useLabel = (row: RegisterRow, index: number): string =>
  [text(row.productSku), text(row.market), text(row.claimId)].filter((p) => p !== '').join(' · ') || `row ${index + 1}`;

// What a claim-use row still needs before its decision can stand: "Technical/Regulatory approvals as required" (17(b)). Regulatory when the
// row says Regulatory review is required; Technical when the claim is NOT covered by an Approved Claims Library entry — the same condition that
// makes a new claim need a Technical review (question 28(2)). [ASSUMPTION: R6-Q25]
export function claimUseRowProblems(project: ProjectData, rows: RegisterRow[]): string[] {
  const claims = new Map((project.registers['claimEvidenceTraceability'] ?? []).map((c) => [text(c.claimId), c]));
  const out: string[] = [];
  rows.forEach((row, i) => {
    if (!CLAIM_USE_APPROVING.includes(claimUseDecisionOf(row))) return;
    const label = useLabel(row, i);
    const claim = claims.get(text(row.claimId));
    if (!claim) {
      out.push(`${label} — link the claim this decision is about`);
      return;
    }
    if (text(row.regulatoryReviewRequired) === 'Y' && text(row.useRegulatoryApprover) === '') {
      out.push(`${label} — Regulatory approval is needed (Regulatory review required is Y)`);
    }
    if (!claimLibraryReuseHolds(claim, project.reference?.claimsLibrary ?? []) && text(row.useTechnicalApprover) === '') {
      out.push(`${label} — Technical approval is needed (the claim does not reuse a current Approved Claims Library entry with its fit recorded)`);
    }
  });
  return out;
}

// What a decision stands on is written by the server when the decision is recorded or re-recorded (its decision or its date changes), never
// typed: the claim's revision and wording as they were, and the formula the product was on. Rows are carried over by Claim-use ID; a value the
// request carries for these is never trusted.
export function stampClaimUseDecisions(project: ProjectData, committed: RegisterRow[], rows: RegisterRow[]): RegisterRow[] {
  const before = new Map(committed.filter((r) => text(r.useId) !== '').map((r) => [text(r.useId), r]));
  const claims = new Map((project.registers['claimEvidenceTraceability'] ?? []).map((c) => [text(c.claimId), c]));
  return rows.map((row) => {
    const old = before.get(text(row.useId));
    const decision = claimUseDecisionOf(row);
    const recorded = CLAIM_USE_APPROVING.includes(decision);
    const fresh = recorded && (!old || claimUseDecisionOf(old) !== decision || text(old.useDecisionDate) !== text(row.useDecisionDate) || cell(old.approvedRevision) === '' && text(old.approvedWording) === '');
    if (!fresh) {
      return {
        ...row,
        approvedRevision: old?.approvedRevision ?? '',
        approvedWording: old?.approvedWording ?? '',
        decisionFormulaVersion: old?.decisionFormulaVersion ?? '',
      };
    }
    const claim = claims.get(text(row.claimId));
    return {
      ...row,
      approvedRevision: cell(claim?.revision),
      approvedWording: text(claim?.approvedWording),
      decisionFormulaVersion: text(project.formulaVersion),
    };
  });
}

// One row of the Publication / Deployment Record is ONE event of a channel (question 17(a)): print release and market deployment are separate
// rows; Release to Print belongs to the Packaging/label channel alone; an event that puts something out needs its date and a market and — for a
// claim — a claim-use decision that covers that market and channel (the publication reads the decision, 17(b)); one that takes it down needs
// the withdrawal or supersession date. [ASSUMPTION: R6-Q25]
export function publicationRecordProblems(project: ProjectData, rows: RegisterRow[]): string[] {
  const claims = new Map((project.registers['claimEvidenceTraceability'] ?? []).map((c) => [text(c.claimId), c]));
  const sku = project.registers['skuClaimsPifRegister'] ?? [];
  const out: string[] = [];
  rows.forEach((row, i) => {
    const label = [text(row.claimId), text(row.event), text(row.channel)].filter((p) => p !== '').join(' · ') || `row ${i + 1}`;
    const event = text(row.event);
    const channel = text(row.channel);
    if (event === '') out.push(`${label} — choose the event`);
    if (channel === '') out.push(`${label} — choose the channel`);
    if (event === PUBLICATION_EVENT_RELEASE_TO_PRINT && channel !== '' && channel !== PACKAGING_LABEL_CHANNEL) {
      out.push(`${label} — Release to Print is an event of the "${PACKAGING_LABEL_CHANNEL}" channel only`);
    }
    if (!PUBLICATION_EVENTS_PUTTING_OUT.includes(event)) return;
    if (text(row.market) === '') out.push(`${label} — choose the market`);
    const claim = claims.get(text(row.claimId));
    if (!claim || text(row.market) === '' || channel === '') return;
    const blocker = claimUseBlocker(claim, { market: row.market, channel }, sku);
    if (blocker) out.push(`${label} — ${blocker}`);
  });
  return out;
}

// Round 4 question 30(c). Every claim named on an artwork row, with why it blocks.
// Two kinds of state are checked, because the answer's five values are not all
// properties of the same record: three are the CLAIM's own status, and the other
// two ("not approved for the market", "not approved for the intended wording or
// channel") are properties of a market/channel USE — which the SKU claim register
// holds, and which the app can only check where such a row exists.
export function artworkClaimBlockers(
  artworkRows: RegisterRow[],
  claimRows: RegisterRow[],
  skuClaimRows: RegisterRow[],
): { row: RegisterRow; claimId: string; reason: string }[] {
  const claimById = new Map(claimRows.map((c) => [text(c.claimId), c]));
  const out: { row: RegisterRow; claimId: string; reason: string }[] = [];
  for (const row of artworkRows) {
    // Only rows that have reached artwork APPROVAL are judged: a specification
    // being drafted may legitimately name a claim still under development, which
    // is the same reasoning that keeps the Published Info checks at release only.
    //
    // "Approved" is read as the register's own `approval` column being filled in —
    // it is free text in the workbook and the Gate 10 item already treats a filled
    // cell as the approval. Turning it into a controlled list would be inventing a
    // vocabulary nobody supplied, on the one column an existing rule depends on.
    if (text(row.approval) === '') continue;
    const ids = text(row.claimIds)
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    // SW-67: "no product claim on this artwork" is a recorded statement by a named person, and it cannot stand beside linked claims.
    const noClaim = !!row.noProductClaim;
    if (noClaim && ids.length > 0) {
      out.push({ row, claimId: '', reason: 'approved artwork says it carries no product claim and also links claims — untick "No product claim" or remove the Claim IDs' });
      continue;
    }
    if (ids.length === 0) {
      if (noClaim && text(row.noProductClaimConfirmedBy) !== '') continue;
      out.push({
        row,
        claimId: '',
        reason: noClaim
          ? 'approved artwork is marked as carrying no product claim, but nobody has confirmed it — the person who checked records themselves in "No-claim confirmed by"'
          : 'approved artwork with no Claim ID linked — link every claim on the artwork, or tick "No product claim on this artwork" and record who confirmed it',
      });
      continue;
    }
    for (const id of ids) {
      const claim = claimById.get(id);
      if (!claim) {
        out.push({ row, claimId: id, reason: `claim ${id} does not exist in Claim -> Evidence Traceability` });
        continue;
      }
      const status = text(claim.status);
      if (status === '' || CLAIM_STATUSES_BLOCKING_ARTWORK.includes(status)) {
        out.push({ row, claimId: id, reason: `claim ${id} is "${status || 'unclassified'}", not Supported` });
        continue;
      }
      // Artwork is the Packaging/label channel: the claim-use decision has to cover that channel in the market (question 17).
      const useBlock = claimUseBlocker(claim, { market: row.market, channel: PACKAGING_LABEL_CHANNEL }, skuClaimRows);
      if (useBlock) out.push({ row, claimId: id, reason: useBlock });
    }
  }
  // Round 5 question 29: an approval given on claim revisions that have since moved on is stale. [ASSUMPTION: R6-Q37]
  out.push(...artworkClaimRevisionDrift(artworkRows, claimRows));
  return out;
}

// What C6/F11 still needs on a Published Info row before it may be released.
const WORKFLOW_STEPS: { key: string; label: string }[] = [
  { key: 'terminologyChecked', label: 'step 1 (terminology / claims guidance) is not Y' },
  { key: 'evidenceVerified', label: 'step 2 (evidence linked & verified) is not Y' },
  { key: 'technicalReview', label: 'step 3 (Technical review) is not Y' },
  { key: 'finalApproval', label: 'step 5 (final approval) is not Y' },
];
export function publishedInfoWorkflowGaps(row: RegisterRow): string[] {
  const gaps = WORKFLOW_STEPS.filter(({ key }) => text(row[key]) !== 'Y').map(({ label }) => label);
  const hasProductStatement = text(row.claimId) !== '';
  const regulatory = text(row.regulatoryReview);
  if (regulatory !== 'Y' && !(regulatory === 'N/A' && !hasProductStatement)) {
    gaps.push(
      hasProductStatement
        ? 'step 4 (Regulatory review) is not Y — required because the row carries a product claim'
        : 'step 4 (Regulatory review) is neither Y nor N/A',
    );
  }
  if (text(row.technicalReviewer) === '') gaps.push('no Technical Reviewer named');
  if (text(row.finalApprover) === '') gaps.push('no Final Approver named');
  if (regulatory === 'Y' && text(row.regulatoryReviewer) === '') gaps.push('no Regulatory Reviewer named');
  return gaps;
}

// F11 also says "releasing without approval generates a deviation/violation
// record". In the app that cannot happen — the checks below refuse the released
// state — so no deviation record is built. A release made OUTSIDE the app, or
// released material that stops being valid later, has no record of its own yet;
// until the review team says what they want, such an incident is logged as a
// CAPA (project owner's choice, 2026-10-04) [ASSUMPTION: R5-Q41].
//
// Every reason a Published Info row may not sit at a released state. Non-empty
// and never mutates its inputs, so both layers can call it on the same data and
// agree.
export function publishedInfoViolations(
  publishedInfoRows: RegisterRow[],
  claimEvidenceRows: RegisterRow[],
  skuClaimRows: RegisterRow[],
): PublishedInfoViolation[] {
  const supportedClaimIds = new Set(
    claimEvidenceRows
      .filter((c) => c.status === 'Supported' && text(c.claimId) !== '')
      .map((c) => text(c.claimId)),
  );
  const claimById = new Map(claimEvidenceRows.filter((c) => text(c.claimId) !== '').map((c) => [text(c.claimId), c]));

  const violations: PublishedInfoViolation[] = [];
  for (const row of publishedInfoRows) {
    // Every condition below is about RELEASE. Earlier workflow states stay
    // freely editable on purpose: a claim may not exist yet when the content is
    // first drafted, and D2's own picker rule exists so an intended claim can be
    // documented early rather than blocking early work.
    if (!RELEASED_INFO_STATES.includes(String(row.workflowState))) continue;

    // C6's five steps and F11's roles (SME rule audit B23, 2026-10-04). The
    // register has carried every one of these columns since F11 shipped, and the
    // state could still be set to "Approved for Release" with all of them blank —
    // the workflow existed only as a list of columns. Regulatory may be N/A only
    // where nothing on the row is a product statement: F11 says the Regulatory
    // Reviewer is needed "whenever content includes claims", and that "marketing-
    // only aesthetic content may skip Regulatory".
    const workflowGaps = publishedInfoWorkflowGaps(row);
    if (workflowGaps.length > 0) {
      violations.push({ row, kind: 'workflow', reason: `release workflow incomplete — ${workflowGaps.join('; ')}` });
      continue;
    }

    const claimId = text(row.claimId);

    if (claimId === '') {
      if (!row.noProductClaim) {
        violations.push({
          row,
          kind: 'unlinked',
          reason:
            'no Claim ID, and not declared as non-product information — link a claim, or tick "No product claim or technical statement" if this record genuinely contains neither',
        });
      }
      continue; // nothing further to check on an exempt row
    }

    if (!supportedClaimIds.has(claimId)) {
      violations.push({
        row,
        kind: 'unsupported',
        reason: `claim ${claimId} is not 'Supported' in Claim -> Evidence Traceability`,
      });
      continue; // the wording check below would be noise on top of this
    }

    const useBlock = claimUseBlocker(claimById.get(claimId)!, { market: row.market, channel: row.channel }, skuClaimRows);
    if (useBlock) {
      violations.push({ row, kind: 'use', reason: useBlock });
      continue;
    }

    // Master wording comes from the claim, live — not from the row's own stored
    // copy, which could be stale if the claim was edited afterwards.
    const master = claimById.get(claimId)?.approvedWording;
    if (!wordingDiffers(master, row.exactWording)) continue;

    const verdict = text(row.wordingEquivalence);
    if (verdict === WORDING_MATERIAL_CHANGE) {
      violations.push({
        row,
        kind: 'wording',
        reason: `wording for claim ${claimId} is recorded as a material change — D2 requires a new or revised claim record, not a re-worded row`,
      });
      continue;
    }
    if (!WORDING_EQUIVALENT_VALUES.includes(verdict)) {
      violations.push({
        row,
        kind: 'wording',
        reason: `proposed wording differs from claim ${claimId}'s master wording and has not been classified — an authorised reviewer must record the comparison before release`,
      });
      continue;
    }
    if (text(row.equivalenceConfirmedBy) === '' || text(row.equivalenceConfirmedDate) === '') {
      violations.push({
        row,
        kind: 'wording',
        reason: `wording for claim ${claimId} is marked equivalent but nobody is recorded as having confirmed it — D2 requires an authorised reviewer`,
      });
    }
  }
  return violations;
}

// `unsupportedClaimRows()` used to live here — the narrow 2026-07-27 predicate
// for the claim-status rule alone. Removed 2026-08-12: both of its call sites
// (the API guard and this register's save-guard) now call
// `publishedInfoViolations`, and no gate-readiness check ever read it, so keeping
// it would have left an exported function that nothing calls and whose result
// silently omits two of D2's three conditions — the next caller to reach for the
// shorter name would have enforced a third of the rule.
