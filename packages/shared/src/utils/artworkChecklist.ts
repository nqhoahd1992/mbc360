// Round 5 question 40(b) (SME answer, 2026-11-05): the Artwork / Label Review Checklist and when it is required.
//
//   "Identify applicable checks at Gate 6, complete regulatory/claims review at Gate 10, and require all applicable checks complete before Gate 11 Final proof
//    release. Conditional N/A needs rationale and appropriate reviewer. Keep the eight review tasks, including one 'PI names match the approved company list'
//    check with an Owner and Status; do not count each reference name as another task."
//
// One reading for the screen, the rule engine and the server. Our readings (`[ASSUMPTION: R6-Q47]`):
//   - "identified" (Gate 6): every row has had its Status chosen — it applies (In Progress and onward) or it does not (Not Applicable) — rather than being left at
//     Not Started; a Not Applicable row carries its rationale and the person who reviewed it (the signed-in person, as themselves);
//   - "regulatory / claims review" (Gate 10): the rows whose owner includes Regulatory, plus the proprietary-ingredient names row (Regulatory checks the INCI
//     and market labelling), are complete or reviewed Not Applicable;
//   - "complete" (Gate 11): every row is Complete with its evidence link, or Not Applicable with its rationale and reviewer;
//   - the eighth workbook row, "Tags for Proprietary Extracts on Labels", IS the "PI names match the approved company list" check: it shows the names the
//     artwork must print for this formula, may not be Not Applicable while the formula carries a listed ingredient, and once Complete stands on the revision of
//     the list the server stamped — an entry that changes afterwards makes it stale until it is looked at again.
import type { ProjectData, RegisterRow } from '../types';
import { piListRevision } from './piNames';

export const ARTWORK_CHECKLIST_REGISTER = 'artworkLabelReviewChecklist';
export const PI_NAMES_ROW_ITEM = 'Tags for Proprietary Extracts on Labels';
export const ARTWORK_CHECKLIST_NOT_APPLICABLE = 'Not Applicable';
export const ARTWORK_CHECKLIST_NOT_STARTED = 'Not Started';

export type ArtworkChecklistStage = 'identified' | 'regulatory' | 'complete';

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : v === undefined || v === null ? '' : String(v).trim());

export const isPiNamesRow = (row: RegisterRow): boolean => text(row.reviewItem) === PI_NAMES_ROW_ITEM;

// The rows the Gate 10 review reads: Regulatory-owned rows and the PI names row.
export const isRegulatoryRow = (row: RegisterRow): boolean => /regulatory/i.test(text(row.owner)) || isPiNamesRow(row);

// Why this row is not done for the stage, in a short phrase. Empty = nothing in the way.
export function artworkChecklistRowGaps(project: ProjectData, row: RegisterRow, stage: ArtworkChecklistStage): string[] {
  const label = text(row.reviewItem) || '(unnamed row)';
  const status = text(row.status) || ARTWORK_CHECKLIST_NOT_STARTED;
  const out: string[] = [];
  const notApplicable = status === ARTWORK_CHECKLIST_NOT_APPLICABLE;
  if (stage === 'regulatory' && !isRegulatoryRow(row)) return out;

  if (stage === 'identified') {
    if (status === ARTWORK_CHECKLIST_NOT_STARTED) out.push(`${label}: not yet marked as applicable or Not Applicable`);
  }
  if (notApplicable) {
    if (text(row.naRationale) === '') out.push(`${label}: Not Applicable needs its rationale`);
    if (text(row.naReviewer) === '') out.push(`${label}: Not Applicable needs the person who reviewed it`);
    if (isPiNamesRow(row) && piListRevision(project) !== '') out.push(`${label}: the formula carries an ingredient on the company list of proprietary-ingredient names, so this check applies`);
    return out;
  }
  if (stage === 'identified') return out;

  // regulatory and complete: the row is Complete with its evidence link.
  if (status !== 'Complete') out.push(`${label}: ${status === ARTWORK_CHECKLIST_NOT_STARTED ? 'not started' : status.toLowerCase()}`);
  else if (text(row.evidenceLink) === '') out.push(`${label}: Complete needs its evidence link`);
  // The PI names check stands on the revision of the list the server stamped when it was completed.
  if (isPiNamesRow(row) && status === 'Complete') {
    const current = piListRevision(project);
    if (current !== '' && text(row.piListRevision) === '') out.push(`${label}: completed without a record of the company list it was checked against — complete it again`);
    else if (current !== text(row.piListRevision) && text(row.piListRevision) !== '') out.push(`${label}: the company list of proprietary-ingredient names changed after this was completed — check it again`);
  }
  return out;
}

export function artworkChecklistGaps(project: ProjectData, stage: ArtworkChecklistStage): string[] {
  const rows = project.registers[ARTWORK_CHECKLIST_REGISTER] ?? [];
  if (rows.length === 0) return ['no Artwork / Label Review Checklist rows'];
  return rows.flatMap((r) => artworkChecklistRowGaps(project, r, stage));
}

// Derived cells of a checklist row: what the artwork must print, on the PI names row.
export const PI_NAMES_COLUMN = 'piNames';
