// Round 5 question 34 (SME answer, 2026-11-05): enforcing evidence grades, transferability and search records.
//
//   (a) Gate 2 needs the graded scientific basis for the proposed need; Gate 3 the preliminary claim grade and evidence plan; Gate 5 is "progress to formula"; Gate 8
//       updates the grade from completed testing; Gate 10 is before approval of external claims / label information; Gate 11 verifies the authorised final revision.
//       Development hypotheses may remain exploratory but cannot appear as established efficacy.
//   (b) The standard applies to scientific need statements and to claims; a purely commercial preference is marked "not an efficacy / scientific assertion".
//   (c) A grade under the controlled A-E hierarchy at the gate that relies on the assertion; preliminary and final / current grades recorded separately; inadequate
//       evidence is a hypothesis and cannot authorise an efficacy claim.
//   (d) Six structured transferability checks, each Pass / Fail / Unknown (or a justified N/A) with rationale and evidence; an overall conclusion derived and confirmed
//       by a qualified reviewer; an unresolved mismatch or unknown caps the inference at C.
//   (e) One project search register, each entry complete (question, source and coverage, string, date and person, criteria, counts, results, key and contradictory
//       evidence, reviewer and conclusion), linked to the need or claim and to the sources; every standard source Searched or Not applicable with a reason.
//
// One reading for the screen and the server. Where the answer leaves a choice open the reading is ours, `[ASSUMPTION: R6-Q42]`: the grade of a need lives on the
// Needs -> Technology matrix and the grade of a claim on the claim ledger (the other efficacy sheets reference the claim, so they inherit it); "qualified reviewer" is the
// holder of Technical Claims (or the Technical claims reviewer) on the project; transferability applies to claims, the needs sheet being the scientific premise that
// the search record supports; and an inference may not carry a Grade A or B.
import { claimIsExcluded } from '../config/claimReview';
import {
  BASIS_CHECKED,
  BASIS_INFERENCE,
  EVIDENCE_GRADES,
  HYPOTHESIS_GRADES,
  INFERENCE_CAP_GRADE,
  INFERENCE_ONLY,
  NEED_NOT_ASSERTION,
  NEED_SCIENTIFIC,
  SEARCH_NA,
  SEARCH_SEARCHED,
  SEARCH_SOURCES,
  SEARCH_SUPPLIER_SOURCE,
  TRANSFERABLE,
  TRANSFER_CHECKS,
  TRANSFER_NA,
  TRANSFER_PASS,
  TRANSFER_RESULTS,
  EVIDENCE_TRANSFER_BASES,
} from '../config/evidenceStandard';
import { CLAIM_CATEGORIES_NEEDING_PERFORMANCE_EVIDENCE, EVIDENCE_BASIS_COLUMN, EVIDENCE_BASIS_NOT_PRODUCT_LEVEL } from '../config/registers';
import type { ProjectData, RegisterRow } from '../types';

export const NEEDS_REGISTER = 'needsTechnologyTraceability';
export const CLAIMS_LEDGER = 'claimEvidenceTraceability';
export const SEARCH_REGISTER = 'needsLiteratureSearchMethod';
export const TRANSFER_REGISTER = 'evidenceTransferability';
// The functions whose holder is "a qualified reviewer" of a transferability conclusion.
export const TRANSFER_REVIEW_FUNCTION_KEYS = ['technical-claims', 'technical-claims-reviewer'] as const;

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : v === undefined || v === null ? '' : String(v).trim());
const isGrade = (v: unknown): boolean => (EVIDENCE_GRADES as readonly string[]).includes(text(v));
const rowsOf = (project: ProjectData, key: string): RegisterRow[] => project.registers[key] ?? [];
const isBlankRow = (row: RegisterRow): boolean => Object.values(row).every((v) => v === undefined || v === null || text(v) === '' || v === false);

// ---------------------------------------------------------------------------------------------------------------------------------------------------
// Needs (Gate 2)
// ---------------------------------------------------------------------------------------------------------------------------------------------------
export function needGradeGaps(project: ProjectData): string[] {
  const out: string[] = [];
  rowsOf(project, NEEDS_REGISTER).forEach((row, i) => {
    if (isBlankRow(row)) return;
    const label = `Need ${text(row.needId) || i + 1}`;
    const kind = text(row.assertionKind);
    if (kind === '') out.push(`${label}: say whether it is a scientific / efficacy premise or not an efficacy / scientific assertion`);
    else if (kind === NEED_SCIENTIFIC && !isGrade(row.needEvidenceGrade)) out.push(`${label}: a scientific premise needs its evidence grade (A to E)`);
    else if (kind === NEED_NOT_ASSERTION && text(row.assertionRationale) === '') out.push(`${label}: the rationale for "not an efficacy / scientific assertion"`);
  });
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------
// Transferability (Gate 5, 10)
// ---------------------------------------------------------------------------------------------------------------------------------------------------
// The result of one check is complete when it is chosen and carries what the answer asks: rationale and evidence, or — for N/A — its justification.
export function transferRowGaps(row: RegisterRow): string[] {
  const out: string[] = [];
  const label = `Transferability check ${text(row.transferId) || ''}`.trim();
  if (text(row.claimId) === '') out.push(`${label}: the claim it concerns`);
  if (text(row.sourceRef) === '') out.push(`${label}: the source (DOI, PMID, URL or report ID)`);
  for (const check of TRANSFER_CHECKS) {
    const result = text(row[`${check.key}Result`]);
    if (!(TRANSFER_RESULTS as readonly string[]).includes(result)) {
      out.push(`${label}: "${check.label}" has no answer (Pass, Fail, Unknown or N/A)`);
      continue;
    }
    if (text(row[`${check.key}Rationale`]) === '') out.push(`${label}: "${check.label}" needs its ${result === TRANSFER_NA ? 'justification for N/A' : 'rationale'}`);
    if (result !== TRANSFER_NA && text(row[`${check.key}Evidence`]) === '') out.push(`${label}: "${check.label}" needs its evidence`);
  }
  return out;
}

// Derived, never typed: Transferable only when every check passed or is a justified N/A.
export function deriveTransferConclusion(row: RegisterRow): string {
  const ok = TRANSFER_CHECKS.every((c) => {
    const result = text(row[`${c.key}Result`]);
    if (result === TRANSFER_PASS) return true;
    return result === TRANSFER_NA && text(row[`${c.key}Rationale`]) !== '';
  });
  return ok ? TRANSFERABLE : INFERENCE_ONLY;
}
export const deriveTransferRows = (rows: RegisterRow[]): RegisterRow[] => rows.map((r) => ({ ...r, conclusion: deriveTransferConclusion(r) }));

// A qualified reviewer has confirmed it, and nothing in it is missing.
export const transferConfirmed = (row: RegisterRow): boolean => text(row.confirmedBy) !== '' && transferRowGaps(row).length === 0;

export function transferRowsFor(project: ProjectData, claimId: string): RegisterRow[] {
  return rowsOf(project, TRANSFER_REGISTER).filter((r) => text(r.claimId) === claimId && !isBlankRow(r));
}

// What a person editing a transferability row changed (the checks, the claim, the source) withdraws the confirmation of: the reviewer confirmed THIS assessment.
const TRANSFER_CONTENT = ['claimId', 'sourceRef', 'ingredient', ...TRANSFER_CHECKS.flatMap((c) => [`${c.key}Result`, `${c.key}Rationale`, `${c.key}Evidence`])];
export function clearStaleTransferConfirmations(committed: RegisterRow[], rows: RegisterRow[]): RegisterRow[] {
  const before = new Map(committed.filter((r) => text(r.transferId) !== '').map((r) => [text(r.transferId), r]));
  return rows.map((row) => {
    const old = before.get(text(row.transferId));
    if (!old || text(row.confirmedBy) === '') return row;
    const changed = TRANSFER_CONTENT.some((k) => text(old[k]) !== text(row[k]));
    return changed && text(old.confirmedBy) === text(row.confirmedBy) ? { ...row, confirmedBy: '', confirmedDate: '' } : row;
  });
}
// Newly confirmed rows (someone just set the reviewer), for the "holds the function" check and the server-written date.
export function newlyConfirmedTransfers(committed: RegisterRow[], rows: RegisterRow[]): RegisterRow[] {
  const before = new Map(committed.filter((r) => text(r.transferId) !== '').map((r) => [text(r.transferId), r]));
  return rows.filter((row) => text(row.confirmedBy) !== '' && text(before.get(text(row.transferId))?.confirmedBy) !== text(row.confirmedBy));
}
export function stampTransferConfirmations(committed: RegisterRow[], rows: RegisterRow[], today: string): RegisterRow[] {
  const fresh = new Set(newlyConfirmedTransfers(committed, rows));
  return rows.map((row) => {
    if (text(row.confirmedBy) === '') return { ...row, confirmedDate: '' };
    if (fresh.has(row)) return { ...row, confirmedDate: today };
    const old = committed.find((c) => text(c.transferId) === text(row.transferId) && text(row.transferId) !== '');
    return { ...row, confirmedDate: text(old?.confirmedDate) || today };
  });
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------
// Claims: preliminary grade (Gate 3), basis + transferability (Gate 5), final grade (Gate 8 / 10)
// ---------------------------------------------------------------------------------------------------------------------------------------------------
export function claimsInScope(project: ProjectData): RegisterRow[] {
  return rowsOf(project, CLAIMS_LEDGER).filter((c) => text(c.claimId) !== '' && !claimIsExcluded(c));
}
const claimLabel = (c: RegisterRow): string => text(c.claimId) || 'A claim';
export const effectiveGrade = (c: RegisterRow): string => text(c.evidenceGrade) || text(c.preliminaryEvidenceGrade);
const claimNeedsPerformance = (c: RegisterRow): boolean => {
  if (!CLAIM_CATEGORIES_NEEDING_PERFORMANCE_EVIDENCE.includes(text(c.claimCategory))) return false;
  const exempt = EVIDENCE_BASIS_NOT_PRODUCT_LEVEL.includes(text(c[EVIDENCE_BASIS_COLUMN])) && text(c.claimsProductEffect) === 'No';
  return !exempt;
};

// Gate 3.
export function claimPreliminaryGradeGaps(project: ProjectData): string[] {
  return claimsInScope(project)
    .filter((c) => !isGrade(c.preliminaryEvidenceGrade))
    .map((c) => `${claimLabel(c)}: the preliminary evidence grade (A to E)`);
}

// What caps or refuses the grade a claim carries, from how its evidence applies to the product.
function gradeAndBasisGaps(project: ProjectData, c: RegisterRow, grade: string): string[] {
  const out: string[] = [];
  const basis = text(c.evidenceTransferBasis);
  if (basis === '') {
    out.push(`${claimLabel(c)}: how the evidence applies to this product — direct evidence on the finished product, a passed transferability check, or an explicit inference`);
    return out;
  }
  if (!(EVIDENCE_TRANSFER_BASES as readonly string[]).includes(basis)) return [`${claimLabel(c)}: an unknown evidence basis "${basis}"`];
  if (basis === BASIS_INFERENCE && (grade === 'A' || grade === 'B')) {
    out.push(`${claimLabel(c)}: an inference is capped at Grade ${INFERENCE_CAP_GRADE}, so Grade ${grade} is not allowed (use the controlled "designed to" wording)`);
  }
  if (basis === BASIS_CHECKED) {
    const rows = transferRowsFor(project, text(c.claimId));
    if (rows.length === 0) {
      out.push(`${claimLabel(c)}: it says its transferability was checked, but no transferability check is recorded for it`);
    } else {
      const open = rows.filter((r) => !transferConfirmed(r) || deriveTransferConclusion(r) !== TRANSFERABLE);
      if (open.length > 0) {
        const unconfirmed = open.some((r) => !transferConfirmed(r));
        out.push(
          `${claimLabel(c)}: ${unconfirmed ? 'a transferability check is incomplete or not confirmed by a qualified reviewer' : 'a transferability check concludes "inference only / insufficient"'}${
            grade === 'A' || grade === 'B' ? ` — a Grade ${grade} finished-product conclusion cannot rest on it (capped at ${INFERENCE_CAP_GRADE})` : ''
          }`,
        );
      }
    }
  }
  return out;
}

// A hypothesis cannot authorise an efficacy claim: a claim marked Supported needs a grade of A, B or C.
function hypothesisGaps(c: RegisterRow, grade: string): string[] {
  if (text(c.status) !== 'Supported') return [];
  if (grade === '' || HYPOTHESIS_GRADES.includes(grade)) {
    return [`${claimLabel(c)}: it is marked Supported on ${grade === '' ? 'no evidence grade' : `Grade ${grade} evidence`} — a hypothesis cannot authorise an efficacy claim`];
  }
  return [];
}

// Gate 5 — "progress to formula": every claim has a grade, says how its evidence applies, and is not authorised on hypothesis-grade evidence.
export function claimFormulaGaps(project: ProjectData): string[] {
  return claimsInScope(project).flatMap((c) => {
    const grade = effectiveGrade(c);
    if (!isGrade(grade)) return [`${claimLabel(c)}: an evidence grade (preliminary or final)`];
    return [...gradeAndBasisGaps(project, c, grade), ...hypothesisGaps(c, grade)];
  });
}

// Gate 8 — the grade is updated from completed testing, for a claim that rests on a performance test.
export function claimFinalGradeGapsAtTesting(project: ProjectData): string[] {
  return claimsInScope(project)
    .filter((c) => claimNeedsPerformance(c) && !isGrade(c.evidenceGrade))
    .map((c) => `${claimLabel(c)}: the final / current evidence grade, updated from the completed testing`);
}

// Gate 10 — before approval of external claims: every claim has its final grade, and the grade stands on how the evidence applies.
export function claimLabelGaps(project: ProjectData): string[] {
  return claimsInScope(project).flatMap((c) => {
    if (!isGrade(c.evidenceGrade)) return [`${claimLabel(c)}: the final / current evidence grade`];
    const grade = text(c.evidenceGrade);
    return [...gradeAndBasisGaps(project, c, grade), ...hypothesisGaps(c, grade)];
  });
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------
// The search register
// ---------------------------------------------------------------------------------------------------------------------------------------------------
const numberOf = (v: unknown): number | undefined => {
  if (v === undefined || v === null || text(v) === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

export function searchRowGaps(row: RegisterRow): string[] {
  const out: string[] = [];
  const label = `Search ${text(row.searchId) || text(row.topic).slice(0, 30) || ''}`.trim();
  const status = text(row.sourceStatus);
  if (text(row.topic) === '') out.push(`${label}: the question or topic`);
  if (text(row.database) === '') out.push(`${label}: the source`);
  if (status === SEARCH_NA) {
    if (text(row.naReason) === '') out.push(`${label}: the reason this source is not applicable`);
    return out;
  }
  if (status !== SEARCH_SEARCHED) {
    out.push(`${label}: say whether the source was searched or is not applicable (a blank row is not allowed)`);
    return out;
  }
  const need: [string, string][] = [
    ['coverage', 'the source and coverage'],
    ['searchString', 'the exact search string and filters'],
    ['searchDate', 'the search date'],
    ['searcher', 'who ran the search'],
    ['inclusionCriteria', 'the inclusion criteria'],
    ['exclusionCriteria', 'the exclusion criteria'],
    ['resultsLink', 'the results, export or record link'],
    ['keyIncluded', 'the key included evidence'],
    ['contradictory', 'the contradictory or null evidence (or "none found")'],
    ['reviewer', 'the reviewer'],
    ['conclusion', 'the reviewer conclusion'],
    ['supports', 'the need or claim it supports'],
  ];
  for (const [key, what] of need) if (text(row[key]) === '') out.push(`${label}: ${what}`);
  const screened = numberOf(row.screenedCount);
  const included = numberOf(row.includedCount);
  if (screened === undefined || screened < 0) out.push(`${label}: the number of records screened`);
  if (included === undefined || included < 0) out.push(`${label}: the number of records included (zero is a result)`);
  else if (screened !== undefined && included > screened) out.push(`${label}: more records included than screened`);
  if ((included ?? 0) > 0 && text(row.sourceIds) === '') out.push(`${label}: the sources found (DOI, PMID, URL or report ID) — counts alone are insufficient`);
  if (text(row.database) === SEARCH_SUPPLIER_SOURCE && text(row.qualityAssessment) === '') out.push(`${label}: the quality assessment of supplier or grey-literature evidence`);
  return out;
}

export const searchTokens = (v: unknown): string[] =>
  text(v)
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

const topicKey = (row: RegisterRow): string => text(row.topic).toLowerCase().replace(/\s+/g, ' ');
export interface SearchTopic {
  topic: string;
  rows: RegisterRow[];
  gaps: string[];
  supports: Set<string>;
}
// One topic = every entry sharing its question text. It is complete when every standard source has an entry and every entry is complete.
export function searchTopics(project: ProjectData): SearchTopic[] {
  const groups = new Map<string, RegisterRow[]>();
  for (const row of rowsOf(project, SEARCH_REGISTER)) {
    if (isBlankRow(row) || topicKey(row) === '') continue;
    groups.set(topicKey(row), [...(groups.get(topicKey(row)) ?? []), row]);
  }
  return [...groups.values()].map((rows) => {
    const present = new Set(rows.map((r) => text(r.database)));
    const missing = SEARCH_SOURCES.filter((s) => !present.has(s));
    const gaps = [
      ...missing.map((s) => `"${text(rows[0].topic).slice(0, 40)}": no entry for ${s} — record Searched, or Not applicable with a reason`),
      ...rows.flatMap(searchRowGaps),
    ];
    return { topic: text(rows[0].topic), rows, gaps, supports: new Set(rows.flatMap((r) => searchTokens(r.supports)).map((t) => t.toLowerCase())) };
  });
}
export const searchTopicGaps = (project: ProjectData): string[] => searchTopics(project).flatMap((t) => t.gaps);

// "Complete, dated, linked" (Gate 5): every scientific need and every claim in scope is linked from a COMPLETE topic.
export function searchCoverageGaps(project: ProjectData): string[] {
  const complete = searchTopics(project).filter((t) => t.gaps.length === 0);
  const covered = (id: string) => complete.some((t) => t.supports.has(id.toLowerCase()));
  const out: string[] = [];
  for (const row of rowsOf(project, NEEDS_REGISTER)) {
    const id = text(row.needId);
    if (isBlankRow(row) || text(row.assertionKind) !== NEED_SCIENTIFIC) continue;
    if (id === '') out.push('A scientific need has no Need ID, so no search can be linked to it');
    else if (!covered(id)) out.push(`Need ${id}: no complete search topic is linked to it`);
  }
  for (const c of claimsInScope(project)) {
    if (!covered(text(c.claimId))) out.push(`${claimLabel(c)}: no complete search topic is linked to it`);
  }
  return out;
}

// The claim revision a search entry was recorded against (server-written; see stampSearchRevisions). Gate 10: the search must not predate the claim's
// current revision — a different question or a change of scope needs a new or updated search.
const revisionOf = (c: RegisterRow): string => String(typeof c.revision === 'number' ? c.revision : Number(text(c.revision)) || 1);
export function searchRevisionGaps(project: ProjectData): string[] {
  const complete = searchTopics(project).filter((t) => t.gaps.length === 0);
  const out: string[] = [];
  for (const c of claimsInScope(project)) {
    const id = text(c.claimId);
    const wanted = `${id} r${revisionOf(c)}`.toLowerCase();
    const rows = complete.flatMap((t) => t.rows).filter((r) => searchTokens(r.supports).map((t) => t.toLowerCase()).includes(id.toLowerCase()));
    if (rows.length === 0) continue; // the Gate 5 coverage check says so
    const current = rows.some((r) => text(r.supportsRevisions).toLowerCase().split(/\s*,\s*/).includes(wanted));
    if (!current) out.push(`${id}: its search was recorded against an earlier revision — update or re-confirm the search for revision ${revisionOf(c)}`);
  }
  return out;
}

// The ids a search entry may name: the project's Need IDs and Claim IDs.
export function searchSupportProblems(project: ProjectData, rows: RegisterRow[]): string[] {
  const known = new Set([...rowsOf(project, NEEDS_REGISTER), ...rowsOf(project, CLAIMS_LEDGER)].flatMap((r) => [text(r.needId), text(r.claimId)]).filter(Boolean).map((t) => t.toLowerCase()));
  const out: string[] = [];
  rows.forEach((row, i) => {
    const unknown = searchTokens(row.supports).filter((t) => !known.has(t.toLowerCase()));
    if (unknown.length > 0) out.push(`row ${i + 1}: ${unknown.join(', ')} ${unknown.length === 1 ? 'is not a Need ID or Claim ID' : 'are not Need IDs or Claim IDs'} of this project`);
  });
  return out;
}

// The server records the claim revisions a search entry stood on; it is renewed when the entry is re-confirmed or re-linked, never typed.
export function stampSearchRevisions(project: ProjectData, committed: RegisterRow[], rows: RegisterRow[]): RegisterRow[] {
  const claims = new Map(rowsOf(project, CLAIMS_LEDGER).map((c) => [text(c.claimId).toLowerCase(), c]));
  const before = new Map(committed.filter((r) => text(r.searchId) !== '').map((r) => [text(r.searchId), r]));
  const sig = (r: RegisterRow | undefined) => [r?.supports, r?.reviewer, r?.conclusion, r?.searchDate].map(text).join('|');
  return rows.map((row) => {
    const stamped = searchTokens(row.supports)
      .map((t) => claims.get(t.toLowerCase()))
      .filter((c): c is RegisterRow => !!c)
      .map((c) => `${text(c.claimId)} r${revisionOf(c)}`)
      .join(', ');
    const old = before.get(text(row.searchId));
    if (old && sig(old) === sig(row) && text(old.supportsRevisions) !== '') return { ...row, supportsRevisions: text(old.supportsRevisions) };
    return { ...row, supportsRevisions: stamped };
  });
}
