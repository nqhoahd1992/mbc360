import { RISK_LEVELS, type RegisterRow } from '../types';
import { FORMULATION_CHANGE_VIEW, type ChangeViewConfig } from '../utils/changeViews';
import { CLAIM_REVIEW_OUTCOMES, CLAIM_SCOPE_EXCLUDED, CLAIM_SCOPE_OPTIONS, CLAIM_SUBJECT_FLAGS } from './claimReview';
import { TREND_CONCLUSIONS } from './postMarketReview';
import { BASIS_SUPPORT_OPTIONS, FINISHED_PRODUCT_EFFECT_OPTIONS, RELEASE_AUTHORISATIONS, STABILITY_CONCLUSIONS } from './releaseAuthorisation';
import { DEVIATION_DISPOSITIONS, DEVIATION_ISSUE_TYPES, DEVIATION_SEVERITIES, DEVIATION_SOURCES, VALIDITY_DISPOSITIONS } from './deviations';
import { CLAIM_LIBRARY_LINK_OPTIONS } from './referenceData';
import { REVIEW_SPECS, type ReviewOwnerSpec } from './reviewers';
import { registersWithDecisions } from './registerApplicability';
import { EVIDENCE_GRADE_HELP, BASIS_CHECKED, BASIS_DIRECT, BASIS_INFERENCE, EVIDENCE_GRADES, NEED_ASSERTION_KINDS, SEARCH_SOURCES, SEARCH_STATUSES, TRANSFER_CHECKS, TRANSFER_CONCLUSIONS, TRANSFER_RESULTS } from './evidenceStandard';

// `user` = a person, picked from the app's active users (UserSelect); the
// stored value is their displayName, exactly what these columns held as free
// text before 2026-08-11. Deliberately NOT applied to the seeded owner cells of
// mode: 'fixed' registers: those carry a FUNCTION ("Regulatory", "Safety / R&I"),
// not a person, and are read-only reference text copied from the source sheet.
// `market` / `markets` = one (or several) of THIS project's markets, picked from
// ProjectIdentity.markets rather than typed (2026-08-11). Typed values made
// "Vietnam", "VN" and "vietnam" three different markets, and let a row name a
// market the project does not sell into. `markets` stores a comma-joined
// string, which is what those columns already held as free text.
// `multiSelect` (2026-08-29, Round 4 question 27): several values from one
// controlled list, comma-joined in the cell — the shape `markets` already had, but
// over the column's own `options` rather than the project's market list. Added
// because eleven separate checkbox columns for question 27's claim-subject flags
// would be eleven columns that always move together.
// `claimsLibraryRef` (2026-10-02): an id in the company Claims Library, picked
// rather than typed — the stored value is the entry id the Gate 3 rule reads.
// `restrictedCautionRef` (2026-11-23, SW-59): the id of an entry of the company's restricted and caution list, picked rather than typed, or the
// declaration that the row is not on that list. Its entry-derived cells (`inheritFromEntry`) are filled from the entry and read-only.
// `rowRef` (2026-10-02): the identifying value of a row in ANOTHER register of
// the same project (`refRegister` + `refColumn`), picked rather than typed.
export type ColumnType = 'text' | 'textarea' | 'select' | 'multiSelect' | 'date' | 'checkbox' | 'number' | 'user' | 'market' | 'markets' | 'claimRef' | 'needClaimRefs' | 'changeRef' | 'nextActionRef' | 'claimsLibraryRef' | 'restrictedCautionRef' | 'rowRef' | 'signature';

export interface RegisterColumn {
  key: string;
  label: string;
  type: ColumnType;
  width?: number;
  options?: readonly string[];
  // Values the app itself writes into a select column that a person is not offered to pick (still valid to hold).
  machineValues?: readonly string[];
  // Hint shown in an empty text / textarea cell. `placeholderBy` makes it follow another column of the SAME row (e.g. the
  // example wording of the section a need belongs to); with that column empty, `fallback` shows instead.
  placeholder?: string;
  placeholderBy?: { column: string; values: Readonly<Record<string, string>>; fallback?: string };
  editable?: boolean; // default true; false = static reference text from the source sheet
  // A `user` column that records an ACT — "confirmed by", "assessed by" (SME rule
  // audit C6, 2026-10-04). Only the signed-in person may put themselves in it;
  // the API refuses any other name, and the table offers "Record as me" instead
  // of a picker of everyone.
  selfAttest?: boolean;
  // Round 5 question 26(b): "preserve evidence of the original incident". Once a row has been SAVED the cell is read-only (the server refuses a change too).
  lockedOnceSaved?: boolean;
  // Worked out from the rest of the row on every read and never stored (a status). It is not part of what a signature on the row covers: a status that
  // changes when the signature is recorded would make the signature stale the moment it was given.
  computed?: boolean;
  // Round 5 question 38(c): a `changeRef` column that holds several change references (the first is the primary one).
  multiple?: boolean;
  // Required only while another column of the SAME row holds one of these values — e.g. the approval date of a brief that is
  // marked Approved. Shown with a required mark, refused on save in the table and again by the API (guard parity).
  // An identifier: no two rows of the register may hold the same value (blank is not a value). Refused on save in the
  // table and again by the API; compared without regard to case or surrounding spaces.
  unique?: true;
  // A `market` column that only takes the markets its sheet is about: 'nonAsean' leaves the ASEAN countries out (they are
  // covered by the ASEAN PIF checklist and need no row). The picker offers only those, and a save naming an ASEAN market is
  // refused in the table and again by the API; a value the register already holds is left alone so an old row can still be saved.
  marketScope?: 'nonAsean';
  // The row's own identifier, assigned by the SERVER as PREFIX-001, PREFIX-002... when the row is first saved (highest number in the
  // register + 1). Never typed: a value arriving from a client is kept only if that register already holds it, so an ID cannot be
  // forged, reused or renumbered. Pair with `editable: false` (shown as a fixed reference) and `unique: true`.
  autoId?: { prefix: string; digits?: number };
  // A text column whose value names workbook sheets ("Formula_BOM; Mechanism_Claims_Map"), separated by ";". Shown as the app's own pages, each a link.
  sheetRefs?: true;
  // A read-only second text column is normally the drawer's subtitle; this keeps it under Reference instead.
  inReference?: true;
  // Whether changing this column needs the register's assigned people (SW-34). Left unset it follows the column's kind: a status,
  // an assessment, an approval tick, a signature, or a person who recorded an act is important; text, dates, numbers and links are not.
  sensitive?: boolean;
  // A line under each option of a `select`, shown in the dropdown beside the value (the value is what is stored and what the cell shows).
  optionHelp?: Record<string, string>;
  // A line of guidance under the field in the row's drawer.
  help?: string;
  // The review-role keys whose holders on the project may change THIS important column even though they are not the register's assigned people: the review
  // itself belongs to the function (the Regulatory reviewer records the Regulatory review), not to whoever owns the sheet. Rows can still not be added or
  // removed by them. [ASSUMPTION: R6-Q51]
  accountableFunctions?: readonly string[];
  // A workbook gate reference ("04_Ingredient_Screening") shown as "Gate 04 · <name>" and linking to that gate's page.
  gateLink?: true;
  // `and` adds a second condition that must hold too (e.g. Closed AND High/Critical severity).
  requiredWhen?: { column: string; values: readonly string[]; and?: { column: string; values: readonly string[] } };
  // Shown in the row's drawer (a register with `drawerSections`) only while another column of the SAME row says so: `values` given = that
  // column holds one of them, omitted = it holds anything; `or` adds a second column that also switches it on. A field that already holds a
  // value is shown whatever the condition, so recorded data never disappears. Nothing is validated differently: this only keeps a field out
  // of sight while it cannot apply (a reason for an exclusion on a claim that is not excluded).
  shownWhen?: { column: string; values?: readonly string[]; or?: { column: string; values?: readonly string[] } };
  // Read from the linked claim (Claim -> Evidence Traceability) instead of being
  // entered here, once the row's `claimRef` column names one — added 2026-08-11 so a
  // claim is classified ONCE, where it is declared, and every later use inherits.
  // Without a link the cell is disabled rather than free: classifying an
  // unlinked row is how the two copies drifted apart in the first place.
  //
  // `true` copies the claim's column of the same key; a string names the claim's
  // column to copy (Round 4 question 19(c): master wording, current revision and
  // evidence status are inherited too, and their keys differ on the claim). The
  // API copies them on every save, so the inheritance is not only a display.
  inheritFromClaim?: true | string;
  // Read from the company restricted and caution list entry the row's `restrictedCautionRef` column names (SW-59), instead of being typed:
  // the API copies it on every save and the cell is read-only while the entry holds a value for it. Only a cell the entry holds
  // nothing for (the markets of an entry that names none) is typed by hand; there is no "not on the list" option.
  inheritFromEntry?: 'ingredient' | 'basis' | 'sourceReference' | 'version' | 'markets';
  // Read from the company Claims Library entry the row's `claimsLibraryRef` column names (SW-59, 2026-11-23): filled when the entry is picked, read-only
  // while it holds a value, copied again by the API. A claim with NO library link is a genuinely new claim (Round 4 question 28(2)) and is typed.
  inheritFromLibrary?: 'wording' | 'claimCategory' | 'claimRisk' | 'linkStatus';
  // Read from the Regulatory market profile of the row's `market` (SW-59): the profile is keyed by market, so choosing the market IS the link.
  // Derived on every read and save; typed only while the profile holds nothing for it.
  inheritFromMarketProfile?: 'dossierType';
  // For `type: 'rowRef'` only: which register this column points into, and the
  // column of that register whose value identifies a row (and is what is stored).
  refRegister?: string;
  refColumn?: string;
  // Round 5 question 39: what the picker shows for each row it offers, beyond the identifier — "BT-007 | batch 24B017 | SKU | formula 2.0 | 2026-10-01". The pieces are
  // read from the referenced register's own columns, in this order; a piece the row leaves empty is skipped.
  refLabelColumns?: { key: string; prefix?: string }[];
  // Which gate this COLUMN belongs to, for a register whose own gate spans
  // several (2026-08-11, user-raised: "a claim row is formed across 3/10/11, so
  // to pass Gate 3 only some columns are needed — the columns should be split by
  // gate too"). RegisterConfig.gate answers "when does this table freeze";
  // this answers "which part of it is due when". Shown as a tag on the column
  // header, and it is what a per-gate readiness check should reference so Gate 3
  // is not blocked on evidence that cannot exist until Gate 8.
  gate?: string;
  // Value a brand-new row starts at (`createEmptyRegisterRow`), for a column whose
  // empty state would be misleading. Added 2026-08-12 for D4: an unreviewed
  // Supplier & RM Evidence row must read "Incomplete — evidence review required"
  // from the moment it exists, whether a person added it or a Cosmetri import did.
  // Generic rather than special-cased on import, because a half-filled manual row
  // is exactly as unreviewed as a stub — the old code gave both `Not Started`,
  // which is also what a finished-but-unapproved row showed.
  defaultValue?: string | boolean;
  // `signature` columns only: the capability a user must hold to sign, written
  // `resource|action` (e.g. `formulation-change|approve-commercial`). A signature
  // column with no capability would be signable by anyone, which is the free-text
  // field it replaces wearing a different hat, so it is required in practice —
  // `verifyRegisterSignatureColumn` on the API refuses a column that omits it.
  signCapability?: string;
  // A column whose value is DERIVED from a signature column (the "Approved by NP?" tick follows the NP
  // signature). It is not part of what that signature vouches for: counting it would make the row look
  // edited the instant it was signed, because signing is what sets it.
  derivedFromSignature?: string;
}

// ---------------------------------------------------------------------------
// Register-row signatures (2026-08-26)
// ---------------------------------------------------------------------------
//
// The workbook records an approval as a cell someone types their name into
// (`NP sign-off (name)`). Digitised that is not a signature: any editor can type
// any name, and can change it afterwards with nothing recorded. D1 already
// rejected exactly this shape for the phase block, and the same reasoning
// applies wherever an approval is claimed — the authority does not depend on
// which table the cell happens to sit in.
//
// A `signature` column is therefore never typed. It is written by the server
// from the session, as four flat fields on the row (RegisterRow is a flat
// Record, so a nested object is not an option):
//
//   <key>            the signer's display name — the existing column key, so an
//                    already-recorded typed value stays readable
//   <key>__userId    the authenticated account that signed
//   <key>__role      the roles held AT SIGNING, snapshotted, never re-read
//   <key>__at        ISO timestamp
//   <key>__image     the signer's saved signature image at that moment
//
// The double underscore marks them as machine-managed: `isRegisterRowBlank` and
// the API's carry-over both key off `SIGNATURE_FIELD_SUFFIXES` rather than a
// per-register list that would drift.
export const SIGNATURE_FIELD_SUFFIXES = ['__userId', '__role', '__at', '__image', '__hash', '__stale'] as const;

export function signatureFieldKeys(columnKey: string): {
  name: string;
  userId: string;
  role: string;
  at: string;
  image: string;
  // The content hash of the row at the moment it was signed (server-written). Missing on a signature
  // recorded before staleness was tracked, which reads as "unknown", never as "stale".
  hash: string;
  // NEVER stored. The server sets it on every read when the row no longer hashes to `hash`, so the
  // screen can say the signature is out of date without being able to compute a SHA-256 itself.
  stale: string;
} {
  return {
    name: columnKey,
    userId: `${columnKey}__userId`,
    role: `${columnKey}__role`,
    at: `${columnKey}__at`,
    image: `${columnKey}__image`,
    hash: `${columnKey}__hash`,
    stale: `${columnKey}__stale`,
  };
}

export function signatureColumns(config: RegisterConfig): RegisterColumn[] {
  return config.columns.filter((c) => c.type === 'signature');
}

// Every field on a row that only the sign/withdraw endpoints may write. The
// bulk register save carries these over from the committed row rather than
// trusting the client copy — otherwise a plain table save could forge or erase
// a signature, which is the whole point of moving it off a text cell.
export function signatureManagedKeys(config: RegisterConfig): string[] {
  return signatureColumns(config).flatMap((c) => Object.values(signatureFieldKeys(c.key)));
}

export function isRegisterRowSigned(row: RegisterRow, columnKey: string): boolean {
  return !!row[signatureFieldKeys(columnKey).userId];
}

export interface RegisterConfig {
  key: string;
  title: string;
  // The columns (by key, after the first) the register's table shows for each row; the whole row opens in the drawer. A free-text column
  // listed here is a two-line preview. Wherever the register is drawn, the editing page and a read-only copy alike, this applies.
  listColumns?: string[];
  // How a row's drawer groups its fields (key lists, in order). A section marked `rail` sits in a narrow column beside the others and
  // widens the drawer — for the part of a row that is a status to follow (an approval), not a form to fill. A column no section
  // names is still shown, after the last one, so a field added to `columns` is never hidden.
  drawerSections?: { title: string; hint?: string; columns: string[]; rail?: true }[];
  // Draw the (non-rail) drawer sections as tabs, one concern per tab, instead of stacking them: for a register whose row has too many fields to
  // scroll through (the shared DrawerTabs, the app's rule for a drawer of mixed kinds). A tab that still has a required field empty gets a dot.
  drawerTabs?: true;
  // The owner-NEUTRAL sheet name, and the only one the app displays. The V18
  // workbook prefixes its tabs with a person (`Tuan-Formula_BOM`) because a
  // spreadsheet has nowhere else to record who looks after a tab; digitised,
  // that person is per-project data (ProjectIdentity.reviewers) and the AREA is
  // `reviewOwner` below, so a name here would assert on every project something
  // that is only true of the demo file (project owner's rule, 2026-08-20).
  sheetName: string;
  // The literal tab string in the V18 file, kept ONLY so the Sheet Map can say
  // "this is the tab to open in the Excel". Provenance, never responsibility —
  // do not render it as an owner, and do not read a person out of it.
  workbookTab?: string;
  description?: string;
  mode: 'register' | 'fixed'; // register = user adds/removes rows; fixed = predefined rows
  // The gates that ENTER data in this register (software rules SW-5 and SW-20). Decides when a
  // column freezes (the gate that owns it passing) and when the whole register locks and has to
  // be closed (the last gate in the list).
  gate?: string;
  // Gates whose readiness only READS this register: they re-check what an earlier gate entered
  // and change nothing, so they must not keep the register open. Every gate whose readiness
  // reads a register is in `gate` or here — verify:readiness sweep S8 fails otherwise, so that
  // "entered or only read?" is always a decision somebody wrote down. Not shown on screen.
  referenceGates?: string;
  // A sheet made of several registers on ONE page is closed by ONE signature. The register that holds it names the others in
  // `closedWith` on THEIR side: set on a member, it points at that anchor. A member has no closing block of its own; the anchor's
  // signature attests to and locks all of them (registerClosures.ts). `closureTitle` is what the anchor's block calls the whole.
  closedWith?: string;
  closureTitle?: string;
  // The workbook's OWN sign-off block for this page (three named roles), made the page's closing signature: the closing block shows
  // these roles instead of "Review owner" / "Co-sign", the project's Lead nominates a person for each, and only that person signs
  // (a real authenticated signature, like every other closing). Set on the anchor. Without it the roles are the review owner's.
  closureRoles?: string[];
  // Round 5 question 13: a register that already has its OWN approval route (a workflow, a signature column, a dedicated approval card) is not
  // closed a second time — "use existing report/register approvals where available", and "do not duplicate the same approval". The value says
  // which route. [ASSUMPTION: R6-Q19]
  approvalRoute?: string;
  // A register whose saved rows are never removed — a record of what happened is closed, not deleted. The text says why, where the Remove button is.
  neverRemoveRows?: string;
  // A free-form register that a later gate legitimately adds rows to — one per market, say, as a market is added after the first closure: a closing
  // signature at an EARLIER gate (not the register's last) then keeps the saved rows but lets new ones be added. Without it a closure freezes the rows
  // for good, which is deliberate for a ledger such as claims or raw materials (a new one after its gate means going back). SW-72.
  rowsOpenToLaterGates?: boolean;
  // Round 5 question 11: this register is a VIEW of the Change Control log — its rows are master change records of one kind with an overlay of
  // this register's own fields; the `base` columns are read from the master record and never stored here. See utils/changeViews.ts.
  changeView?: ChangeViewConfig;
  columns: RegisterColumn[];
  fixedRows?: RegisterRow[];
  // "REVIEW OWNER" of the source sheet, as a STRUCTURE (which role owns/co-
  // reviews/co-signs) — the actual people are per-project (identity.reviewers)
  // and composed at display time via composeReviewOwner(). See reviewers.ts.
  reviewOwner?: ReviewOwnerSpec;
}

// A freshly-added row (createEmptyRegisterRow, apps/web/src/store/factory.ts)
// pre-fills checkbox columns to `false` and the `status` column to
// "Not Started" — neither indicates the row was actually filled in. A row
// counts as blank when every OTHER column is still empty, so "Add row" then
// "Save" with nothing typed can be blocked without false-flagging normal
// partial entry (e.g. only a status set, or only one column filled).
// Every `select` cell whose value is not one of that column's own options
// (2026-08-29). A dropdown is a controlled vocabulary, but only the UI was
// enforcing it: `PUT /registers/:key` accepted any string, so a direct call could
// store a value nobody could have picked — and a readiness rule reading that
// column would then be deciding a gate on a value that is not in its own list.
//
// Found while verifying Round 4 question 6: `gate4Disposition` is a rule input, and
// a garbage value satisfied "every row is dispositioned". The rule was tightened to
// check membership, but the class is wider than one column, so the guard belongs
// here — the same reason `verify:readiness` sweep S1 checks `badValues` against the
// column's own options rather than trusting whoever wrote the check.
//
// Blank is always allowed: it is how an unanswered cell reads, and several rules
// depend on being able to tell blank from answered.
export function invalidSelectValues(
  config: RegisterConfig,
  rows: RegisterRow[],
): { row: number; column: string; label: string; value: string }[] {
  const bad: { row: number; column: string; label: string; value: string }[] = [];
  rows.forEach((row, index) => {
    for (const col of config.columns) {
      if ((col.type !== 'select' && col.type !== 'multiSelect') || !col.options) continue;
      const value = row[col.key];
      if (typeof value !== 'string' || value.trim() === '') continue;
      // A multiSelect cell holds several values, comma-joined — each is checked on
      // its own, so one bad entry among five is named rather than the whole cell.
      const values = col.type === 'multiSelect' ? value.split(',').map((v) => v.trim()).filter(Boolean) : [value];
      for (const one of values) {
        if (!col.options.includes(one) && !col.machineValues?.includes(one)) {
          bad.push({ row: index, column: col.key, label: col.label, value: one });
        }
      }
    }
  });
  return bad;
}

// Is this column required on this row, because of what another column of the row says (`requiredWhen`)?
export function isColumnRequiredFor(column: RegisterColumn, row: RegisterRow): boolean {
  const rule = column.requiredWhen;
  if (!rule) return false;
  const holds = (r: { column: string; values: readonly string[] }) => {
    const v = row[r.column];
    return typeof v === 'string' && r.values.includes(v);
  };
  return holds(rule) && (!rule.and || holds(rule.and));
}

// The columns a row must fill in but has not, per `requiredWhen`. A blank is empty or whitespace.
export function missingRequiredColumns(config: RegisterConfig, row: RegisterRow): RegisterColumn[] {
  return config.columns.filter((col) => {
    if (!isColumnRequiredFor(col, row)) return false;
    const v = row[col.key];
    return v == null || String(v).trim() === '';
  });
}

// Plain sentences, one per row and column, for the person who has to fix them (also the API's 400).
export function missingRequiredProblems(config: RegisterConfig, rows: RegisterRow[]): string[] {
  const problems: string[] = [];
  rows.forEach((row, index) => {
    for (const col of missingRequiredColumns(config, row)) {
      const rule = col.requiredWhen!;
      const trigger = config.columns.find((c) => c.key === rule.column)?.label ?? rule.column;
      const also = rule.and ? ` and ${config.columns.find((c) => c.key === rule.and!.column)?.label ?? rule.and.column} is ${String(row[rule.and.column])}` : '';
      problems.push(`Row ${index + 1}: "${col.label}" is required when ${trigger} is ${String(row[rule.column])}${also}`);
    }
  });
  return problems;
}

// Plain sentences for every row of a `marketScope` column that names a market the sheet does not take (also the API's 400).
// `committedRows` are the rows already saved: a value they hold is not a new mistake.
export function marketScopeProblems(config: RegisterConfig, rows: RegisterRow[], committedRows: RegisterRow[] = []): string[] {
  const problems: string[] = [];
  for (const col of config.columns.filter((c) => c.marketScope === 'nonAsean')) {
    const kept = new Set(committedRows.map((r) => String(r[col.key] ?? '').trim()));
    rows.forEach((row, index) => {
      const v = String(row[col.key] ?? '').trim();
      if (v !== '' && ASEAN_MARKETS.includes(v) && !kept.has(v)) {
        problems.push(`Row ${index + 1}: "${col.label}" ${v} is an ASEAN market — it is covered by the ASEAN PIF checklist and needs no row here`);
      }
    });
  }
  return problems;
}

// Plain sentences for every value that appears on more than one row of a `unique` column (also the API's 400).
export function duplicateValueProblems(config: RegisterConfig, rows: RegisterRow[]): string[] {
  const problems: string[] = [];
  for (const col of config.columns.filter((c) => c.unique)) {
    const seen = new Map<string, number[]>();
    rows.forEach((row, index) => {
      const raw = row[col.key];
      const v = raw == null ? '' : String(raw).trim();
      if (v === '') return;
      const key = v.toLowerCase();
      seen.set(key, [...(seen.get(key) ?? []), index + 1]);
    });
    for (const [, at] of seen) {
      if (at.length < 2) continue;
      const shown = rows[at[0] - 1][col.key];
      problems.push(`"${col.label}" ${String(shown).trim()} is used on rows ${at.join(', ')} — it must be different on every row`);
    }
  }
  return problems;
}

export function isRegisterRowBlank(config: RegisterConfig, row: RegisterRow): boolean {
  return config.columns.every((col) => {
    // A signature is not typed, so it can never make a row non-blank — and a
    // row cannot be signed before it exists in the first place.
    if (col.type === 'checkbox' || col.type === 'signature' || col.key === 'status') return true;
    // A generated ID is not typed either: a row holding only its ID is still an untouched row.
    if (col.autoId) return true;
    // A value the row was created with is not something a person typed.
    if (col.defaultValue !== undefined && row[col.key] === col.defaultValue) return true;
    const v = row[col.key];
    return v == null || String(v).trim() === '';
  });
}

// The six values the V18 workbook's data validation offers on the watch-list sheets' status cells.
export const WATCHLIST_ROW_STATUS_OPTIONS = ['Not Started', 'In Progress', 'Needs Review', 'Complete', 'Not Applicable', 'Blocked'] as const;
// The Status list the workbook's own data validation offers on most register sheets (v2 workbook). It replaced the app's older generic
// list (Not Started, In Progress, Completed, On Hold, Backtracked): rows saved as On Hold / Backtracked were mapped to Blocked /
// Needs Review, the nearest states, and 'Completed' to 'Complete' (isDoneStatus reads both). Migrations 20261027190000 and 20261027210000.
const SHEET_STATUS_OPTIONS = ['Not Started', 'In Progress', 'Needs Review', 'Complete', 'Not Applicable', 'Blocked'] as const;

// Status lists the workbook gives its own sheets (v2 workbook data validation). Where a sheet carries both the generic list above and
// one written for it, the one written for it is used (it names states the generic one has no word for).
const LABEL_STATUS_OPTIONS = ['Not Started', 'In Progress', 'On Hold', 'Complete'] as const;
// The Overall status dropdown of the Product_Dev_Report sheet (v2 workbook data validation, I7:L7).
export const PRODUCT_DEV_OVERALL_STATUS_OPTIONS = ['Not Started', 'In development', 'Under evaluation', 'Approved', 'On hold', 'Cancelled'] as const;
const PUBLICATION_STATUS_OPTIONS = ['Not Started', 'In Progress', 'Awaiting Guideline', 'Awaiting Evidence', 'Under Review', 'Approved', 'Approved with Limits', 'Rejected', 'Superseded', 'Closed'] as const;
const ASEAN_MAP_STATUS_OPTIONS = ['Not Started', 'In Progress', 'Complete', 'Missing', 'N/A', 'Needs Regulatory Review'] as const;

// Formulation Change Register, "Approved by NP? (commercial)": the workbook's four values, with the person written as the
// role (NP = whoever holds Final Approver, project owner 2026-10-16). 'Approved' is only ever set by the signature below it.
// The decision list the workbook offers on its Conclusion / Decision / Approval columns (v2 workbook data validation).
export const DECISION_OPTIONS = ['Not Started', 'Approved', 'Conditional', 'Rejected', 'Needs Review', 'Not Applicable'] as const;

// The Ingredient-Level Safety Matrix's own list: what a person can pick, which is a conclusion. The workbook's two computed values,
// "Needs Review" and "No listed match", are the app's alone — see `machineValues` on the column — and a person gets back to them with the
// Clear decision button, not by choosing one.
export const SAFETY_MATRIX_DECISION_OPTIONS = ['Not Started', 'Approved', 'Conditional', 'Rejected', 'Not Applicable'] as const;
export const SAFETY_MATRIX_MACHINE_DECISIONS = ['No listed match', 'Needs Review'] as const;

export const NP_APPROVAL_APPROVED = 'Approved';
export const NP_APPROVAL_PENDING = 'Pending Final Approver decision';
export const NP_APPROVAL_OPTIONS = [NP_APPROVAL_APPROVED, 'Rejected', NP_APPROVAL_PENDING, 'On hold'] as const;

// Final Safety Sign-off (Gate 7). Round 3 E1: "The pregnancy/breastfeeding
// assessment at Gate 7 should not be unconditional for every project. It is
// mandatory when Pregnancy, Breastfeeding or Postpartum is selected … General
// products should record N/A with rationale where neither pathway applies."
export const FINAL_SAFETY_REGISTER = 'formulationSafetyFinalSignOff';
export const FINAL_SAFETY_PREGNANCY_ROW = 'Pregnancy / breastfeeding assessment';
// The workbook's own word for it on this sheet's Status list.
export const FINAL_SAFETY_NA = 'Not Applicable';

// Rule D4 (SME Round 3) on the identity-only Supplier & RM Evidence record a
// Cosmetri formula import creates: "The stub must be clearly labelled Incomplete
// — evidence review required. It must not default to Approved for Use. Missing
// evidence must appear in Gate Readiness. Gate 4 must not pass until all
// applicable raw materials are adequately reviewed or formally accepted through a
// controlled conditional decision. Gate 7 final safety approval must use the
// completed evidence status. Gates 10 and 11 must not rely on unresolved
// identity-only stubs."
//
// Why a column of its own rather than a value added to the Status list: that
// list is shared by ~30 registers, so a Supplier-RM-specific value would appear
// on all of them. And why a DISPOSITION column rather than reusing `status`:
// before this, a freshly imported stub, a manually added row somebody abandoned
// half-filled, and a fully reviewed row awaiting its approval tick all read
// `Not Started`. Three different situations, one label.
//
// `approvedForUse` stays exactly as it was — it is the approval act, read by the
// Formula BOM picker and its delete/un-approve guards. This column describes where
// an UNAPPROVED row stands, which is what D4 needs and the checkbox cannot say.
// D4's own words, and the STORED default of every new row (Round 5 question 41(a): "Store 'Incomplete - evidence review required' as an explicit default state and
// display it clearly in the row, readiness list, filters and exports. A grey hint on an empty cell is too easy to lose outside the editing screen"). This
// reverses the 2026-10-27 decision to show it only as an empty cell's hint. [ASSUMPTION: R6-Q48]
export const RM_EVIDENCE_INCOMPLETE = 'Incomplete — evidence review required';
// Round 5 question 41(b): the rest of the evidence dispositions. Approved for Use is a DECISION the flag `approvedForUse` follows from; Not Approved is a
// review that refused the material; Under Review is work in progress that has reached no conclusion.
export const RM_EVIDENCE_UNDER_REVIEW = 'Under Review';
export const RM_EVIDENCE_APPROVED = 'Approved for Use';
export const RM_EVIDENCE_NOT_APPROVED = 'Not Approved';
// D4's second route through Gate 4. The wording ("controlled conditional
// decision") is theirs; that we implement it as this value plus a Proceed with
// Conditions decision — rather than a bespoke per-row approval field — reuses the
// F9/D3 mechanism they already specified for the same situation. CONFIRMED by
// Round 4 question 31(c), 2026-08-24: "Proceed with Conditions plus a linked
// controlled action is correct. No separate duplicate approval field is required."
export const RM_EVIDENCE_CONDITIONAL = 'Conditionally accepted — controlled action open';
// Not in D4 at all, and required to make its Gate 4 rule satisfiable: a candidate
// material that was screened and then not used would otherwise block Gate 4
// forever, since at Gate 4 the register IS the candidate ingredient set (the BOM
// does not exist until Gate 5). Deliberately a state rather than deleting the row
// — deleting it would destroy the evidence that the material was screened.
// CONFIRMED by Round 4 questions 31(a) and 31(b), 2026-08-24: every row in the
// candidate register must be dispositioned before Gate 4 passes, and "Considered
// — not used in this formula" is retained, with the record not deleted.
export const RM_EVIDENCE_NOT_USED = 'Considered — not used in this formula';

// Rule E2 (SME Round 3), Gate 10. The team chose option (b): "Enforce the ASEAN
// checklist only where an ASEAN market is selected. For non-ASEAN markets,
// require a temporary Regulatory Checklist Status with: applicable market;
// required dossier type; owner; checklist or evidence link; status; Regulatory
// approval. The absence of a built-in country template should not mean the item
// is unenforced. Regulatory may use an approved linked external checklist until
// the relevant app profile is configured."
//
// The ten ASEAN member states. A fact, not a judgement — but only six of them
// appear in the workbook's own market list (Malaysia, Vietnam, Singapore,
// Thailand, Indonesia, Philippines); the rest are listed so that adding one to
// that list later needs no change here. A market recorded as "Other - specify"
// is treated as non-ASEAN, which is the safe direction: it requires a row in the
// register below rather than silently falling under the ASEAN checklist.
export const ASEAN_MARKETS: readonly string[] = [
  'Brunei',
  'Cambodia',
  'Indonesia',
  'Laos',
  'Malaysia',
  'Myanmar',
  'Philippines',
  'Singapore',
  'Thailand',
  'Vietnam',
];

// Rule E1 (SME Round 3), Gate 7: "Please add a distinct safety-finding control
// rather than relying solely on the Final Safety Sign-off… Gate 7 cannot pass
// while any critical safety finding is open."
//
// Note "solely": the Final Safety Sign-off stays exactly as it was and remains
// Mandatory. It answers "has the safety review been done?"; the register below
// answers "is anything still open?" — which is why a project with no findings
// legitimately has an empty register and is not blocked by it. Before this,
// sg07-no-critical shared sg07-final-safety's check, so a green tick reading "no
// unresolved critical safety finding" was really only saying the ten sign-off
// questions were Completed.
//
// The nine field names are E1's. The two value lists were ours — E1 names
// "Severity" and "Status" without enumerating either — and Round 4 question 33
// (2026-08-24) supplied both, wider than what we had. Both now come from one
// place: the severity scale from `RISK_LEVELS` in types, and the lifecycle below.
//
// Every old value survives in the new lists ('Low'/'Medium'/'High' and
// 'Open'/'Closed' are all still there), so nothing stored needed migrating — the
// change is purely additive to four option lists.
export const SAFETY_FINDING_YES = 'Yes';
export const SAFETY_FINDING_SEVERITY_OPTIONS = RISK_LEVELS;

// The resolution lifecycle questions 32(b) and 33(b) both return. Five states for
// a watch-list finding, and the same five plus `Superseded` for a safety finding —
// question 33(b)'s own list, and the difference is real: a safety finding can be
// replaced by a later assessment of the same hazard, while a watch-list hit is
// either resolved or not.
//
// Two values used to be enough because the only rule turned on "open or not".
// Graded blocking needs more: an action still being worked and one awaiting
// verification are both "not closed", but they are not the same thing to the
// person deciding whether the gate can move.
export const RESOLUTION_LIFECYCLE = [
  'Open',
  'Under Review',
  'Action Pending',
  'Verification Pending',
  'Closed',
] as const;
// Anything other than a terminal state counts as open for blocking purposes —
// derived rather than listed, so adding a state above cannot silently make it
// count as closed. Same principle as NEXT_ACTION_TERMINAL_STATUSES.
export const RESOLUTION_CLOSED_STATES: readonly string[] = ['Closed', 'Superseded'];
export const SAFETY_FINDING_STATUS_OPEN = 'Open';
export const SAFETY_FINDING_STATUS_OPTIONS = [...RESOLUTION_LIFECYCLE, 'Superseded'] as const;

// Round 5 question 3(b): "confirmation that each outstanding action is transferred, retained or validly cancelled". The first three are the
// answer's own words; "No outstanding action" is OURS, so that a finding with no action to account for can still be confirmed
// [ASSUMPTION: R6-Q9].
export const SUPERSESSION_ACTION_OPTIONS = ['Transferred to the replacement', 'Retained on this finding', 'Validly cancelled', 'No outstanding action'] as const;

// Rule D3 (SME Round 3) on a flagged watch-list result at Gate 4. Transcribed:
// "Please add the following fields to each flagged watch-list result: Reviewer
// assessment: Critical / Non-critical / Not a true match / Further information
// required; Reviewer; Review date; Rationale; Evidence link; Linked Next Action
// ID; Resolution status. A genuine controlled Next Action must be used. A note
// alone is not sufficient."
//
// The four values are theirs, verbatim and in their order.
export const WATCHLIST_ASSESSMENT_CRITICAL = 'Critical';
export const WATCHLIST_ASSESSMENT_NON_CRITICAL = 'Non-critical';
export const WATCHLIST_ASSESSMENT_NOT_A_MATCH = 'Not a true match';
export const WATCHLIST_ASSESSMENT_MORE_INFO = 'Further information required';
export const WATCHLIST_ASSESSMENT_OPTIONS = [
  WATCHLIST_ASSESSMENT_CRITICAL,
  WATCHLIST_ASSESSMENT_NON_CRITICAL,
  WATCHLIST_ASSESSMENT_NOT_A_MATCH,
  WATCHLIST_ASSESSMENT_MORE_INFO,
] as const;

// D3 names "Resolution status" as a field but gives no values. Two was enough to
// express what its own rules need — "Not a true match may be CLOSED after
// reviewer rationale and evidence are recorded".
//
// ✅ Round 4 question 32(b) (2026-08-24) supplied five, and they are the same
// lifecycle question 33(b) gives safety findings, so both now read one list. The
// reply also separates the two ideas explicitly, which this register already did:
// resolution status is the WORKFLOW, and a separate assessment field records the
// VERDICT (Critical / Non-critical / Not a true match / Further information
// required — `WATCHLIST_ASSESSMENT_OPTIONS` below).
export const WATCHLIST_RESOLUTION_OPTIONS = RESOLUTION_LIFECYCLE;

// Which `productStatus` values make a row "a flagged watch-list result" — i.e.
// which rows D3's fields and rules apply to. `REVIEW - possible formula match` is
// the case D3's own heading names. `Needs Regulatory Review` is included because
// it is the same situation (a row escalated to a qualified reviewer and not yet
// resolved) and excluding it would leave that escalation blocking nothing at Gate
// 4 at all — but D3 does not name it.
//
// `Prohibited - remove` is deliberately NOT here: it is not a *possible* match,
// and `sg04-no-remove` already hard-blocks it outright. CONFIRMED by Round 4
// question 32(a), 2026-08-24: "Prohibited — remove remains a separate direct hard
// block", and including Needs Regulatory Review was right.
//
// ✅ The same answer named a THIRD status this list was missing — **Needs Safety
// Review** — which escalated to a qualified reviewer and blocked nothing at Gate 4,
// the exact hole that including Needs Regulatory Review was meant to close. Added
// 2026-08-24, along with the option itself on `prohibitedIngredients`, which did
// not have it: the value existed only on the PB Caution Limits register, so a
// Safety escalation was not even recordable on the watch-list.
//
// Question 6 lands on the SAME column from the other direction: at Gate 4 every row
// must carry one of six dispositions (below). Those six do NOT include `REVIEW -
// possible formula match`, while the flagged list does — so `productStatus` would
// be asked to hold both a machine screening result and a human disposition. Built
// 2026-08-29 as the TWO-COLUMN option: `productStatus` keeps the screening result
// and a separate `gate4Disposition` holds the human verdict. Which of the two
// shapes the team meant is (SW-47) — the two-column build is the one
// that can be undone without losing a recorded answer, since collapsing two
// columns into one is a data migration while splitting one into two is guesswork.
export const WATCHLIST_FLAGGED_STATUSES: readonly string[] = [
  'REVIEW - possible formula match',
  'Needs Safety Review',
  'Needs Regulatory Review',
];

// Round 4 question 6 (2026-08-24), transcribed verbatim and in the answer's order.
// "Gate 4 must not pass with unassessed rows" — so an empty value is the
// unassessed state, and `watchlistDispositioned` blocks on it regardless of the
// gate decision. Gate 4 keeps its lighter close-out; the full close-out of every
// restricted or caution issue relevant to the final formula stays Gate 7's job.
// Round 4 question 23(b) (2026-08-24), transcribed verbatim: the four ways a
// formula line's safety disposition may be covered at Gate 7.
export const SAFETY_COVERAGE_ROUTES = [
  'Individual assessment',
  'Reference to an existing approved ingredient assessment',
  'Group or class assessment',
  'Reference to an accepted regulatory/safety conclusion',
] as const;

// The one route that stands on its own row. The other three point somewhere else,
// so `safetyMatrixCoversFormula` additionally requires a reference for them —
// "linked to the relevant assessment" is not satisfied by naming a route.
export const SAFETY_COVERAGE_INDIVIDUAL = 'Individual assessment';

// Round 4 question 35(a), transcribed verbatim. Two lists, because they answer two
// different questions — how far the paperwork has got, and what the authority
// said — and the single reused scale made "Approved" ambiguous between them.
export const CHECKLIST_WORK_STATUSES = [
  'Not Started',
  'In Progress',
  'Awaiting Information',
  'Complete',
  'On Hold',
  'Blocked',
  'N/A — rationale required',
] as const;

export const REGULATORY_APPROVAL_STATUSES = [
  'Pending',
  'Approved',
  'Approved with Conditions',
  'Not Approved',
  'Withdrawn',
  'N/A — rationale required',
] as const;

// The one value in both lists that demands the rationale + authorised reviewer of
// 35(c). Named once so the two columns cannot drift apart on the spelling.
export const CHECKLIST_NOT_APPLICABLE = 'N/A — rationale required';

// Round 5 question 20: "Regulatory decision Approved with Conditions can pass Gate 10 only where the conditions are documented, permitted at that
// stage, and linked to controlled actions. A condition required before launch blocks Gate 11 until met." So an approval with conditions records
// the conditions, when they must be met (before launch, or after it where the decision permits), and the controlled Next Action that carries them.
export const REGULATORY_APPROVAL_WITH_CONDITIONS = 'Approved with Conditions';
export const CONDITION_BEFORE_LAUNCH = 'Before launch';
export const CONDITION_AFTER_LAUNCH = 'After launch (permitted by the decision)';
export const CONDITION_TIMING_OPTIONS = [CONDITION_BEFORE_LAUNCH, CONDITION_AFTER_LAUNCH] as const;
// "Separate internal Regulatory compliance approval from any external notification/authorisation evidence; they are not interchangeable." The
// internal approval is the row's Regulatory approval; the market's own notification or authorisation is recorded beside it, never instead of it.
export const EXTERNAL_NOT_REQUIRED = 'Not required';
export const EXTERNAL_REQUIRED_PENDING = 'Required — not yet notified';
export const EXTERNAL_NOTIFIED = 'Notified / submitted';
export const EXTERNAL_AUTHORISED = 'Authorised / accepted';
export const EXTERNAL_AUTHORISATION_OPTIONS = [EXTERNAL_NOT_REQUIRED, EXTERNAL_REQUIRED_PENDING, EXTERNAL_NOTIFIED, EXTERNAL_AUTHORISED] as const;

// 35(b): the Target Markets option that is not a market. A row on it is incomplete
// until the real country or jurisdiction is named.
export const OTHER_MARKET_OPTION = 'Other - specify';

export const GATE4_DISPOSITION_OPTIONS = [
  'No issue identified',
  'Needs Safety Review',
  'Needs Regulatory Review',
  'Prohibited — remove',
  'Considered — not selected',
  'Further information required',
] as const;

// The one Gate 4 disposition that is an outright rejection rather than a verdict
// awaiting work. Kept as a named constant because `sg04-no-remove` already
// hard-blocks the equivalent `productStatus` value and the two must agree.
export const GATE4_DISPOSITION_PROHIBITED = 'Prohibited — remove';

// The six evidence dispositions, in the order the review team gave them (Round 5 question 41(b)).
export const RM_EVIDENCE_STATUS_OPTIONS = [
  RM_EVIDENCE_INCOMPLETE,
  RM_EVIDENCE_UNDER_REVIEW,
  RM_EVIDENCE_APPROVED,
  RM_EVIDENCE_CONDITIONAL,
  RM_EVIDENCE_NOT_APPROVED,
  RM_EVIDENCE_NOT_USED,
] as const;

// SME Round 3 B7, transcribed verbatim. Two axes, because the team asked for both
// and said explicitly why a single project-level label will not do: "different
// claims within one project can carry different risk" — Moisturising is cosmetic
// and low risk while Itch relief support may be borderline and high risk, so one
// label per project would either miss the risky claim or drag the whole project
// into review.
//
// Applied to BOTH claim registers (dev decision 2026-08-11, project owner):
// skuClaimsPifRegister already had a column literally named "Claim category" as
// free text, so it becomes this dropdown rather than gaining a second, competing
// one; claimEvidenceTraceability gets the same two columns because the
// classification is a property of the CLAIM, not of one SKU/market use of it.
// See the duplication caveat in docs/rules/F1_Per_Gate_Open_Questions.md R4-Q16.
export const CLAIM_CATEGORY_OPTIONS = [
  'Cosmetic',
  'Product performance',
  'Sensory',
  'Ingredient-level',
  'Safety/tolerance',
  'Environmental or sustainability',
  'Professional or technical information',
  'Borderline / therapeutic-adjacent',
  'Therapeutic — not permitted within the cosmetic claim pathway',
  'Other — Regulatory review required',
] as const;

// A3, Gate 10: "Mandatory where any external claim depends on PRODUCT-LEVEL
// efficacy, performance, sensory, clinical, instrumental, in vitro, in vivo,
// consumer-use or comparative evidence."
//
// Read literally against B7's category list: "performance" and "sensory" appear
// in both, word for word. 'Ingredient-level' is excluded because A3 says
// PRODUCT-level. 'Cosmetic' is the genuine boundary — a cosmetic claim such as
// "moisturising" arguably depends on performance evidence too — and it is left
// OUT rather than guessed in: taking their words at face value is the narrower
// reading, and widening a rule on our own is how a gate starts demanding
// evidence nobody asked for.
//
// Round 4 question 36(a) (2026-08-24) settled the boundary the other way, built
// 2026-08-29: a **Cosmetic** claim DOES trigger product-level evidence "where it
// asserts an outcome or performance of the finished product". So 'Cosmetic' joins
// the list — but NOT as a flat third entry, because "a purely ingredient-level
// statement may rely on ingredient evidence only where clearly presented as an
// ingredient statement". The distinction is carried per claim by the answer's own
// **Evidence basis required** field (EVIDENCE_BASIS_OPTIONS below): a Cosmetic
// claim whose basis is 'Ingredient-level evidence' or 'No performance claim' is
// the case the sentence protects, and the trigger reads that rather than assuming.
export const CLAIM_CATEGORIES_NEEDING_PERFORMANCE_EVIDENCE: readonly string[] = [
  'Product performance',
  'Sensory',
  // Added 2026-08-29 (question 36(a)): "Product performance, Sensory and Cosmetic
  // claims describing a finished-product effect trigger the product-level evidence
  // requirement." The qualifier is what `EVIDENCE_BASIS_NOT_PRODUCT_LEVEL` below
  // carries — a Cosmetic claim declared as an ingredient statement is exempt.
  'Cosmetic',
];

// Round 4 question 36(a)'s "Evidence basis required" field, transcribed verbatim.
export const EVIDENCE_BASIS_OPTIONS = [
  'Finished-product evidence',
  'Ingredient-level evidence',
  'Formula/mechanism rationale',
  'Consumer-perception evidence',
  'Regulatory or compositional evidence',
  'No performance claim',
  'Combination of evidence types',
] as const;

// The two bases that mean this claim does NOT rest on the finished product —
// "a purely ingredient-level statement may rely on ingredient evidence only where
// clearly presented as an ingredient statement and it does not imply the finished
// product delivers the same measured result".
//
// 'Formula/mechanism rationale' is deliberately NOT here: a mechanism rationale is
// about the finished formula, which is exactly what the sentence excludes from the
// exemption. Widening it would let a performance claim escape the requirement on a
// rationale rather than evidence.
export const EVIDENCE_BASIS_NOT_PRODUCT_LEVEL: readonly string[] = [
  'Ingredient-level evidence',
  'No performance claim',
];

export const EVIDENCE_BASIS_COLUMN = 'evidenceBasisRequired';

// Round 4 question 30(b): "the Technical/Regulatory reviewer decides which route
// applies" when wording changes — so the route is RECORDED, not derived. The two
// values are the answer's own two headings; the criteria under each are what the
// reviewer weighs, and are not conditions software can evaluate ("meaning
// changes", "scope expands", "evidence burden changes materially").
// Question 30(d) named no channel list, so the first build used one of our own [ASSUMPTION: R5-Q25]; question 17(a) of Round 5 supplied the real one.
// Round 5 question 17(a) answered (2026-11-05): the company's own list, worded as the team wrote it. "Release to Print" is NOT a channel: it is an
// EVENT of the Packaging/label channel (PUBLICATION_EVENTS), recorded separately from the market deployment.
export const PUBLICATION_CHANNELS = [
  'Packaging/label',
  'Website',
  'Social media',
  'Sales/distributor material',
  'HCP/professional material',
  'Retailer/e-commerce listing',
  'Advertising',
  'Other - specify',
] as const;
export const PACKAGING_LABEL_CHANNEL = PUBLICATION_CHANNELS[0];

// Question 17(a): "Treat 'Release to Print' as an event for the Packaging/label channel, alongside Published/Deployed, Updated, Withdrawn and
// Superseded. Record actual print release separately from actual market deployment."
export const PUBLICATION_EVENTS = ['Release to Print', 'Published/Deployed', 'Updated', 'Withdrawn', 'Superseded'] as const;
export const PUBLICATION_EVENT_RELEASE_TO_PRINT = PUBLICATION_EVENTS[0];
// The events that put something out (they need the claim-use decision to cover it); Withdrawn and Superseded take something down.
export const PUBLICATION_EVENTS_PUTTING_OUT: readonly string[] = ['Release to Print', 'Published/Deployed', 'Updated'];
export const PUBLICATION_EVENTS_TAKING_DOWN: readonly string[] = ['Withdrawn', 'Superseded'];

// Question 17(b): "'Complete' is a work status, not approval. Add an explicit claim-use decision: Pending; Approved; Approved with Conditions; Not
// Approved; Withdrawn." A blank decision reads as Pending.
export const CLAIM_USE_DECISIONS = ['Pending', 'Approved', 'Approved with Conditions', 'Not Approved', 'Withdrawn'] as const;
export const CLAIM_USE_DECIDED: readonly string[] = ['Approved', 'Approved with Conditions', 'Not Approved', 'Withdrawn'];
export const CLAIM_USE_APPROVING: readonly string[] = ['Approved', 'Approved with Conditions'];

export const CLAIM_REVISION_ROUTES = [
  'New revision of the same Claim ID',
  'New Claim ID',
] as const;

// Question 30(c) hard-blocks artwork where a linked claim is "Pending ·
// Unsupported · Not approved for the market · Superseded · Not approved for the
// intended wording or channel". Three of those five are states of the CLAIM, so
// the claim's own status column has to be able to hold them; the other two are
// properties of a market/channel use and live on the SKU claim record.
export const CLAIM_STATUSES = [
  'Pending',
  'Supported',
  'Unsupported',
  'Superseded',
  'Withdrawn',
] as const;

// The claim states that block artwork approval (question 30(c)). 'Supported' is
// the only one that does not.
export const CLAIM_STATUSES_BLOCKING_ARTWORK: readonly string[] = CLAIM_STATUSES.filter((s) => s !== 'Supported');

export const CLAIM_RISK_OPTIONS = ['Low', 'Medium', 'High', 'Prohibited / not acceptable', 'Pending classification'] as const;
const YNNA = ['Y', 'N', 'N/A'] as const;
// The Released_Label_Ctrl sheet's own Y / N list, which writes "NA" where the other sheets write "N/A".
const YNNA_LABEL = ['Y', 'N', 'NA'] as const;

// Published Information Approval workflow states (confirmed rule F11), in
// lifecycle order. Terminal-published states: "Approved for Release" / "Released".
export const PUBLISHED_INFO_STATES = [
  'Draft',
  'Evidence Gathering',
  'Technical Review',
  'Regulatory Review Required',
  'Regulatory Review Complete',
  'Revision Required',
  'Final Approval Pending',
  'Approved for Release',
  'Released',
  'Expired',
  'Withdrawn',
  'Superseded',
] as const;

// The two "this is actually public now" states — shared by the C6/F11
// publish-without-approval check (RegisterHubPage) and the claim-support
// hard block (utils/claimEvidence.ts) so the two checks can't drift apart.
export const RELEASED_INFO_STATES: readonly string[] = ['Approved for Release', 'Released'];

// D2 (SME Round 3): "Do not enforce an absolute character-for-character lock
// across every channel… Minor adaptation may be allowed where the meaning,
// scope, qualifiers and evidence burden remain unchanged. Any material change
// must create a new or revised claim record. Automated similarity checking may
// be used as a warning, but final equivalence must be confirmed by an
// authorised reviewer."
//
// So the app compares master wording against the proposed channel wording,
// warns when they differ, and requires a person to say WHICH of the two it is.
// The three values were ours — D2 names the two outcomes (minor adaptation /
// material change) but gives no vocabulary. CONFIRMED verbatim by Round 4
// question 30(a), 2026-08-24, which also confirms that the requirements apply at
// RELEASE rather than first entry, and that whitespace-only changes may be
// ignored while every other difference goes to a person.
export const WORDING_EQUIVALENCE_OPTIONS = [
  'Identical to master wording',
  'Minor adaptation — meaning, scope, qualifiers and evidence burden unchanged',
  'Material change — a new or revised claim record is required',
] as const;

export const WORDING_EQUIVALENT_VALUES: readonly string[] = [
  'Identical to master wording',
  'Minor adaptation — meaning, scope, qualifiers and evidence burden unchanged',
];

export const WORDING_MATERIAL_CHANGE = 'Material change — a new or revised claim record is required';

// ---------------------------------------------------------------------------
// Category 1: Ingredient & Supplier Safety (Gate 04/07)
// ---------------------------------------------------------------------------

const supplierRmEvidence: RegisterConfig = {
  key: 'supplierRmEvidence',
  title: 'Supplier & Raw Material Evidence',
  sheetName: 'Supplier_RM_Evidence',
  description: 'Capture supplier documents once per material and link them into Formula_BOM, Formulation_Safety and PIF evidence.',
  mode: 'register',
  // SME Round 4 question 31: Gate 4 gives every candidate a conclusion, a conditional acceptance is closed before Gate 7 (entered at Gate 7), and Gates 10 and 11 only re-check the materials in the formula. Conclusion columns are Gate 7's, the rest Gate 4's.
  gate: '04/07',
  referenceGates: '10/11',
  columns: [
    { key: 'rmCode', label: 'RM code', type: 'text', width: 90, gate: '04' },
    { key: 'inciName', label: 'Ingredient / INCI', type: 'text', width: 180, gate: '04' },
    // The workbook's own column for the link to the Raw Material Evaluation (v2 workbook, Supplier_RM sheet).
    { key: 'rmEvaluationLink', label: 'Raw Material Evaluation Link', type: 'text', width: 160, gate: '04' },
    // Round 5 question 41(b): "Derive the Approved for Use flag from an authorised decision; do not allow contradictory values." The flag is the server's:
    // it is true exactly when the disposition below is Approved for Use, so it is no longer something a person ticks.
    { key: 'approvedForUse', label: 'Approved for use?', type: 'checkbox', width: 90, gate: '07', editable: false },
    // D4 and Round 5 question 41. The evidence disposition — a column of its own because workflow Status and "Approved for Use?" answer different questions.
    // Every new row starts at "Incomplete — evidence review required", stored, so it is visible in the row, the readiness list and anywhere the data is read.
    {
      key: 'evidenceStatus',
      gate: '07',
      label: 'Evidence disposition',
      type: 'select',
      width: 240,
      options: RM_EVIDENCE_STATUS_OPTIONS,
      defaultValue: RM_EVIDENCE_INCOMPLETE,
    },
    // Who recorded the decision and when: written by the server when the disposition moves to a conclusion, never typed.
    { key: 'evidenceDecidedBy', label: 'Decided by', type: 'text', width: 140, gate: '07', editable: false },
    { key: 'evidenceDecidedAt', label: 'Decided on', type: 'text', width: 110, gate: '07', editable: false },
    // A conditional acceptance needs a bounded, non-critical residual risk, a linked controlled action, its scope and its expiry (Round 5 question 41(b)).
    { key: 'residualRisk', label: 'Residual risk (non-critical)', type: 'select', width: 140, gate: '07', options: ['Low', 'Medium', 'High'], requiredWhen: { column: 'evidenceStatus', values: [RM_EVIDENCE_CONDITIONAL] }, shownWhen: { column: 'evidenceStatus', values: [RM_EVIDENCE_CONDITIONAL] } },
    { key: 'residualRiskBound', label: 'What bounds the residual risk', type: 'textarea', width: 220, gate: '07', requiredWhen: { column: 'evidenceStatus', values: [RM_EVIDENCE_CONDITIONAL] }, shownWhen: { column: 'evidenceStatus', values: [RM_EVIDENCE_CONDITIONAL] } },
    { key: 'linkedNextActionId', label: 'Linked controlled action', type: 'nextActionRef', width: 220, gate: '07', requiredWhen: { column: 'evidenceStatus', values: [RM_EVIDENCE_CONDITIONAL] }, shownWhen: { column: 'evidenceStatus', values: [RM_EVIDENCE_CONDITIONAL] } },
    { key: 'conditionScope', label: 'Scope of the acceptance', type: 'textarea', width: 220, gate: '07', requiredWhen: { column: 'evidenceStatus', values: [RM_EVIDENCE_CONDITIONAL] }, shownWhen: { column: 'evidenceStatus', values: [RM_EVIDENCE_CONDITIONAL] } },
    { key: 'conditionExpiry', label: 'Acceptance expires', type: 'date', width: 130, gate: '07', requiredWhen: { column: 'evidenceStatus', values: [RM_EVIDENCE_CONDITIONAL] }, shownWhen: { column: 'evidenceStatus', values: [RM_EVIDENCE_CONDITIONAL] } },
    { key: 'supplier', label: 'Supplier', type: 'text', width: 140, gate: '04' },
    { key: 'grade', label: 'Grade / trade name', type: 'text', width: 140, gate: '04' },
    { key: 'sdsLink', label: 'SDS link', type: 'text', width: 120, gate: '04' },
    { key: 'coaLink', label: 'CoA link', type: 'text', width: 120, gate: '04' },
    { key: 'tdsLink', label: 'TDS / spec link', type: 'text', width: 120, gate: '04' },
    { key: 'allergenStatement', label: 'Allergen statement', type: 'text', width: 150, gate: '04' },
    { key: 'impurities', label: 'Impurities / heavy metals', type: 'text', width: 150, gate: '04' },
    { key: 'microInfo', label: 'Micro / preservative info', type: 'text', width: 150, gate: '04' },
    { key: 'originProof', label: 'Origin / vegan / natural proof', type: 'text', width: 160, gate: '04' },
    { key: 'regulatoryStatus', label: 'Regulatory status', type: 'select', width: 150, options: SHEET_STATUS_OPTIONS, gate: '04' },
    { key: 'owner', label: 'Owner', type: 'user', width: 130 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 200 },
  ],
};

// Round 5 question 4(a): the matching result is kept apart from the reviewer's classification — what matched, against which formula and list
// version, and whether the conclusion on file was reached on a different basis. All derived by the server; none is typed. `basisAtReview` is
// the snapshot the comparison reads (written when the reviewer records the classification or the review date). [ASSUMPTION: R6-Q10]
const WATCHLIST_MATCH_COLUMNS: RegisterColumn[] = [
  { key: 'matchBasis', label: 'Match basis', type: 'textarea', width: 220, editable: false },
  { key: 'matchedAgainst', label: 'Matched against', type: 'text', width: 200, editable: false },
  { key: 'reassessmentNeeded', label: 'Reassessment needed', type: 'select', width: 110, options: ['Yes'], editable: false },
  { key: 'basisAtReview', label: 'Match basis at review', type: 'textarea', width: 200, editable: false },
];

const prohibitedIngredients: RegisterConfig = {
  key: 'prohibitedIngredients',
  title: 'Prohibited Ingredient Watch-list',
  sheetName: 'Prohibited_Ingredients',
  description: 'Product-specific absence proof. Regulatory must confirm current market status before external use.',
  mode: 'fixed',
  // SME Round 4 question 6: Gate 4 screens and dispositions every row, and Gate 7 formally closes every restricted or caution issue. [ASSUMPTION: R5-Q63] productStatus is a screening result updated until Gate 7; reading it as Gate 7's column is ours.
  gate: '04/07',
  columns: [
    { key: 'ingredientGroup', label: 'Ingredient / group', type: 'text', width: 170, editable: false },
    { key: 'functionRole', label: 'Function', type: 'text', width: 150, editable: false },
    { key: 'statusLevel', label: 'Level', type: 'text', width: 200, editable: false },
    { key: 'whyItMatters', label: 'Why it matters for maternal skincare', type: 'text', width: 220, editable: false },
    { key: 'applicableProducts', label: 'Applicable products', type: 'text', width: 160, editable: false },
    // The sheet's own "Reference / source" column (F) — dropped in the first transcription and put back 2026-10-13.
    { key: 'referenceSource', label: 'Reference / source', type: 'text', width: 200, editable: false },
    {
      key: 'productStatus',
      gate: '07',
      label: 'Product status',
      type: 'select',
      width: 200,
      options: [
        'No formula match recorded',
        'Not present - evidence linked',
        'Present within restriction',
        'REVIEW - possible formula match',
        'Prohibited - remove',
        // Round 4 question 32(a) (2026-08-24) names three statuses as "flagged",
        // and this was the missing one. It already existed on the PB Caution Limits
        // register but not here — so an escalation to Safety could not even be
        // recorded on the watch-list, let alone block Gate 4. Adding it to
        // WATCHLIST_FLAGGED_STATUSES without adding it here would have produced a
        // dead entry that never matches, which is exactly the silent failure sweep
        // S1 exists to catch.
        'Needs Safety Review',
        'Needs Regulatory Review',
      ],
    },
    // The workbook's COUNTIF: how many Formula BOM lines match this row. Computed, not entered.
    { key: 'formulaMatchCount', label: 'Formula match count', type: 'number', width: 90, editable: false },
    ...WATCHLIST_MATCH_COLUMNS,
    // Round 4 question 6 (2026-08-29). Sits beside `productStatus`, not inside it:
    // that column holds the SCREENING result (does the formula match this row),
    // this one holds the reviewer's DISPOSITION of that result. Blank is the
    // unassessed state Gate 4 must not pass with, so it deliberately has no
    // `defaultValue` (SW-47).
    { key: 'gate4Disposition', label: 'Classification', type: 'select', width: 190, options: [...GATE4_DISPOSITION_OPTIONS], gate: '04' },
    // Rule D3 — the reviewer trail a flagged result must carry before Gate 4 can
    // move. Every field here is one D3 names; only the Resolution status VALUES
    // and the flagged-status scope are ours (see WATCHLIST_* in this file).
    { key: 'reviewerAssessment', label: 'Reviewer assessment', type: 'select', width: 190, options: WATCHLIST_ASSESSMENT_OPTIONS, gate: '04' },
    // The person who will review this finding, picked from the users who hold the authority the finding needs (SW-32).
    { key: 'reviewer', label: 'Reviewer', type: 'user', width: 140, gate: '04' },
    // Round 5 question 8: where a finding needs BOTH Safety and Regulatory, the second function's reviewer records themselves here
    // (selfAttest: only the signed-in person may name themselves). Blank where one function is enough. [ASSUMPTION: R6-Q14]
    { key: 'secondReviewer', label: 'Second reviewer', type: 'user', width: 140, selfAttest: true, gate: '04' },
    { key: 'reviewDate', label: 'Review date', type: 'date', width: 120, gate: '04' },
    { key: 'reviewRationale', label: 'Rationale', type: 'textarea', width: 220, gate: '04' },
    // "A genuine controlled Next Action must be used. A note alone is not
    // sufficient." So this is a picker over the project's real Next Actions, and
    // an id that resolves to nothing is rejected — not free text.
    { key: 'linkedNextActionId', label: 'Linked Next Action', type: 'nextActionRef', width: 220, gate: '04' },
    // Round 5 question 8(b): "Further information required" alone is not acceptance; a qualified reviewer must separately conclude the
    // remaining uncertainty is non-critical, bounded and safe to carry. Ticked by that reviewer. [ASSUMPTION: R6-Q14]
    { key: 'carriedConclusion', label: 'Safe to carry', type: 'checkbox', width: 130, gate: '04' },
    { key: 'resolutionStatus', label: 'Resolution status', type: 'select', width: 120, options: WATCHLIST_RESOLUTION_OPTIONS },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 140, gate: '04' },
    // The workbook's Owner is the DEPARTMENT that maintains this row, a note that splits responsibility — never a person (project owner,
    // 2026-10-14). It is read-only here, and SW-32 reads it to decide which authority a finding needs.
    { key: 'owner', label: 'Owner (department)', type: 'text', width: 110, editable: false },
    { key: 'linkedGate', label: 'Linked gate', type: 'text', width: 130, editable: false, gateLink: true },
    // The sheet's work-status dropdown (workbook data validation on the sheet's combined "Status / level" column, which holds
    // descriptive text): kept as a column of its own so the description stays intact (project owner, 2026-10-14).
    { key: 'status', label: 'Status', type: 'select', width: 130, options: [...WATCHLIST_ROW_STATUS_OPTIONS] },
    // The workbook's Notes cells are preset reference text, not somewhere to write (project owner, 2026-10-14): read-only.
    { key: 'notes', label: 'Notes', type: 'textarea', width: 200, editable: false, sheetRefs: true },
  ],
  fixedRows: [
    { ingredientGroup: 'Parabens', functionRole: 'Preservatives', statusLevel: 'Restricted; example levels include 0.4% individually / 0.14% combined', whyItMatters: 'Endocrine and reproductive-health concerns for longer-chain parabens', applicableProducts: 'All cosmetics', referenceSource: 'Safety validation table / current market reference', productStatus: 'No formula match recorded', formulaMatchCount: 0, owner: 'Regulatory', linkedGate: '04_Ingredient_Screening', notes: 'Confirm current market limits before release.' },
    { ingredientGroup: 'Phthalates', functionRole: 'Plasticizers / solvents / fragrance stabilizers', statusLevel: 'Restricted/prohibited for DEHP, DBP, DIBP, BBP under REACH classifications', whyItMatters: 'Endocrine disruption and reproductive toxicity concerns', applicableProducts: 'Fragrances, nail polish, sprays, washes, lotions', referenceSource: 'Safety validation table / current market reference', productStatus: 'No formula match recorded', formulaMatchCount: 0, owner: 'Regulatory', linkedGate: '04_Ingredient_Screening', notes: 'Check fragrance and packaging-contact documents.' },
    { ingredientGroup: 'Cyclomethicone D4/D5/D6', functionRole: 'Emollients / solvents', statusLevel: 'D4 banned; D5/D6 restricted in some contexts', whyItMatters: 'Bioaccumulation, reproductive and PBT/vPvB concerns', applicableProducts: 'Wash-off and leave-on cosmetics', referenceSource: 'Safety validation table / current market reference', productStatus: 'No formula match recorded', formulaMatchCount: 0, owner: 'Regulatory', linkedGate: '04_Ingredient_Screening', notes: 'Check exact substance and product type.' },
    { ingredientGroup: 'Triclosan', functionRole: 'Preservative / antimicrobial', statusLevel: 'Restricted in specific product types', whyItMatters: 'Endocrine/thyroid and fetal neurodevelopment concerns', applicableProducts: 'Toothpaste, soaps, deodorants, nail products', referenceSource: 'Safety validation table / current market reference', productStatus: 'No formula match recorded', formulaMatchCount: 0, owner: 'Regulatory', linkedGate: '04_Ingredient_Screening', notes: 'Confirm product-specific permissibility.' },
    { ingredientGroup: 'Benzophenone', functionRole: 'UV filter / light stabilizer / fragrance ingredient', statusLevel: 'Prohibited/restricted in some markets', whyItMatters: 'Carcinogenicity, endocrine activity and transplacental-exposure concern', applicableProducts: 'Sunscreens, anti-ageing creams, fragrances', referenceSource: 'Safety validation table / current market reference', productStatus: 'No formula match recorded', formulaMatchCount: 0, owner: 'Regulatory', linkedGate: '04_Ingredient_Screening', notes: 'Also review oxybenzone/BP-3 caution rows.' },
    { ingredientGroup: 'Methanol', functionRole: 'Denaturant', statusLevel: 'Restricted level in denatured alcohol systems', whyItMatters: 'Neurotoxicity and placental-transfer concern at high exposure', applicableProducts: 'Products containing denatured alcohol', referenceSource: 'Safety validation table / current market reference', productStatus: 'No formula match recorded', formulaMatchCount: 0, owner: 'Regulatory', linkedGate: '04_Ingredient_Screening', notes: 'Check CoA/specification.' },
    { ingredientGroup: 'Heavy metals Pb Hg Cd As', functionRole: 'Contaminants / impurities', statusLevel: 'Prohibited; trace limits vary by market', whyItMatters: 'Neurotoxicity, nephrotoxicity, carcinogenicity and fetal-development concern', applicableProducts: 'All cosmetics', referenceSource: 'CoA/heavy metal test / market reference', productStatus: 'No formula match recorded', formulaMatchCount: 0, owner: 'Quality', linkedGate: '04_Ingredient_Screening', notes: 'Attach CoA or finished-product heavy metal report.' },
    { ingredientGroup: 'Lilial BMHCA', functionRole: 'Fragrance ingredient', statusLevel: 'Prohibited in EU and high concern for maternal products', whyItMatters: 'Reproductive toxicity classification and breast milk detection concern', applicableProducts: 'Fragranced cosmetics', referenceSource: 'IFRA / allergen / market reference', productStatus: 'No formula match recorded', formulaMatchCount: 0, owner: 'Regulatory', linkedGate: '04_Ingredient_Screening', notes: 'Attach fragrance declaration.' },
    { ingredientGroup: 'Retinol Retinyl Palmitate Tretinoin', functionRole: 'Anti-ageing active', statusLevel: 'Restricted; pregnancy caution / contraindication logic', whyItMatters: 'Teratogenicity and cumulative exposure concerns', applicableProducts: 'Body lotions, face creams, serums', referenceSource: 'Safety validation table / current market reference', productStatus: 'No formula match recorded', formulaMatchCount: 0, owner: 'Regulatory / Safety', linkedGate: '07_Maternal_Baby_Safety', notes: 'Assess with PB_Caution_Limits and label warnings.' },
    { ingredientGroup: '4-Methylbenzylidene Camphor 4-MBC', functionRole: 'UV filter', statusLevel: 'Prohibited/restricted in some markets', whyItMatters: 'Endocrine disruption and breast milk detection concern', applicableProducts: 'Sunscreens, SPF day creams', referenceSource: 'Safety validation table / current market reference', productStatus: 'No formula match recorded', formulaMatchCount: 0, owner: 'Regulatory', linkedGate: '04_Ingredient_Screening', notes: 'Confirm exact market status.' },
    { ingredientGroup: 'Formaldehyde releasers', functionRole: 'Preservative / hardening agent', statusLevel: 'Prohibited/restricted as preservative depending on market/product', whyItMatters: 'Carcinogenicity, sensitisation and reproductive concern', applicableProducts: 'Hair straightening, eyelash glues, preserved products', referenceSource: 'Safety validation table / current market reference', productStatus: 'No formula match recorded', formulaMatchCount: 0, owner: 'Regulatory / Safety', linkedGate: '04_Ingredient_Screening', notes: 'Check preservative system and supplier declaration.' },
    { ingredientGroup: 'Bisphenol S', functionRole: 'Plasticizer / stabilizer', statusLevel: 'Prohibited/restricted in some contexts', whyItMatters: 'Endocrine/reproductive toxicity concern', applicableProducts: 'Packaging-contact risk, nail products, coatings', referenceSource: 'Packaging/contact-material reference', productStatus: 'No formula match recorded', formulaMatchCount: 0, owner: 'Regulatory', linkedGate: '06_Packaging_Artwork', notes: 'Review packaging-contact evidence.' },
  ],
};

const pbCautionLimits: RegisterConfig = {
  key: 'pbCautionLimits',
  title: 'Pregnancy / Breastfeeding Caution Limits',
  sheetName: 'PB_Caution_Limits',
  description: 'Product-specific concentration and exposure check for maternal products. Use alongside Formula_BOM and Formulation_Safety.',
  mode: 'fixed',
  // Same split as the prohibited list (SME Round 4 question 6 and 32(e)). [ASSUMPTION: R5-Q63]
  gate: '04/07',
  columns: [
    { key: 'ingredientGroup', label: 'Ingredient / group', type: 'text', width: 190, editable: false },
    { key: 'functionRole', label: 'Function', type: 'text', width: 160, editable: false },
    { key: 'statusLimitGuidance', label: 'Default limit guidance', type: 'text', width: 220, editable: false },
    { key: 'whyCautionRequired', label: 'Why caution is required', type: 'text', width: 220, editable: false },
    { key: 'applicableProducts', label: 'Applicable products', type: 'text', width: 160, editable: false },
    // The sheet's own "Reference / source" column (F) — dropped in the first transcription and put back 2026-10-13.
    { key: 'referenceSource', label: 'Reference / source', type: 'text', width: 200, editable: false },
    {
      key: 'productStatus',
      gate: '07',
      label: 'Product status',
      type: 'select',
      width: 200,
      options: [
        'Not assessed',
        'Not present',
        'Within limit - evidence linked',
        // Set by the system when the Formula BOM matches the row (Round 5 question 4(a): both lists), as on the Prohibited list.
        'REVIEW - possible formula match',
        'Exceeds limit - reformulate',
        'Needs Safety Review',
        'Needs Regulatory Review',
      ],
    },
    { key: 'formulaMatchCount', label: 'Formula match count', type: 'number', width: 90, editable: false },
    ...WATCHLIST_MATCH_COLUMNS,
    { key: 'formulaExposure', label: 'Formula % / exposure', type: 'text', width: 130 },
    // Round 4 question 6 (2026-08-29) — same column, same reason, as on the
    // Prohibited Ingredient Watch-list above. Required at Gate 4 only when the
    // maternal pathway is triggered, since this whole register is that pathway.
    { key: 'gate4Disposition', label: 'Classification', type: 'select', width: 190, options: [...GATE4_DISPOSITION_OPTIONS], gate: '04' },
    // Round 4 question 32(e) (2026-08-24): "The Pregnancy/Breastfeeding Caution
    // list uses the same reviewer-trail fields for flagged findings." We asked
    // this ourselves — D3's wording said "each flagged watch-list result" while
    // its heading named only the formula match — and the answer is yes.
    //
    // Deliberately the SAME column keys as `prohibitedIngredients` above, not
    // parallel ones: `watchlistReview.ts` reads rows by key, so identical keys mean
    // one implementation serves both registers instead of two that can drift.
    { key: 'reviewerAssessment', label: 'Reviewer assessment', type: 'select', width: 190, options: WATCHLIST_ASSESSMENT_OPTIONS, gate: '04' },
    // The person who will review this finding, picked from the users who hold the authority the finding needs (SW-32).
    { key: 'reviewer', label: 'Reviewer', type: 'user', width: 140, gate: '04' },
    // Round 5 question 8: where a finding needs BOTH Safety and Regulatory, the second function's reviewer records themselves here
    // (selfAttest: only the signed-in person may name themselves). Blank where one function is enough. [ASSUMPTION: R6-Q14]
    { key: 'secondReviewer', label: 'Second reviewer', type: 'user', width: 140, selfAttest: true, gate: '04' },
    { key: 'reviewDate', label: 'Review date', type: 'date', width: 120, gate: '04' },
    { key: 'reviewRationale', label: 'Rationale', type: 'textarea', width: 220, gate: '04' },
    { key: 'linkedNextActionId', label: 'Linked Next Action', type: 'nextActionRef', width: 220, gate: '04' },
    // Round 5 question 8(b): "Further information required" alone is not acceptance; a qualified reviewer must separately conclude the
    // remaining uncertainty is non-critical, bounded and safe to carry. Ticked by that reviewer. [ASSUMPTION: R6-Q14]
    { key: 'carriedConclusion', label: 'Safe to carry', type: 'checkbox', width: 130, gate: '04' },
    { key: 'resolutionStatus', label: 'Resolution status', type: 'select', width: 120, options: WATCHLIST_RESOLUTION_OPTIONS },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 140, gate: '04' },
    // The workbook's Owner is the DEPARTMENT that maintains this row, a note that splits responsibility — never a person (project owner,
    // 2026-10-14). It is read-only here, and SW-32 reads it to decide which authority a finding needs.
    { key: 'owner', label: 'Owner (department)', type: 'text', width: 130, editable: false },
    { key: 'linkedGate', label: 'Linked gate', type: 'text', width: 150, editable: false, gateLink: true },
    // The sheet's work-status dropdown (workbook data validation on the sheet's combined "Status / level" column, which holds
    // descriptive text): kept as a column of its own so the description stays intact (project owner, 2026-10-14).
    { key: 'status', label: 'Status', type: 'select', width: 130, options: [...WATCHLIST_ROW_STATUS_OPTIONS] },
    // The workbook's Notes cells are preset reference text, not somewhere to write (project owner, 2026-10-14): read-only.
    { key: 'notes', label: 'Notes', type: 'textarea', width: 200, editable: false },
  ],
  fixedRows: [
    { ingredientGroup: 'Oxybenzone (Benzophenone-3)', functionRole: 'Chemical UV filter', statusLimitGuidance: 'Caution; mineral alternatives often preferred for pregnancy positioning', whyCautionRequired: 'Systemic absorption, breast milk detection and endocrine activity concerns', applicableProducts: 'Sunscreens, SPF moisturizers', referenceSource: 'Caution table / current market reference', productStatus: 'Not assessed', owner: 'Regulatory / Safety', linkedGate: '07_Maternal_Baby_Safety', notes: 'Record exact % and market limits.' },
    { ingredientGroup: 'Homosalate', functionRole: 'Chemical UV filter', statusLimitGuidance: 'Restricted/caution in some markets', whyCautionRequired: 'Endocrine and systemic absorption concerns', applicableProducts: 'SPF face products', referenceSource: 'Caution table / current market reference', productStatus: 'Not assessed', owner: 'Regulatory / Safety', linkedGate: '07_Maternal_Baby_Safety', notes: 'Check current SCCS/market status.' },
    { ingredientGroup: 'Hydroquinone', functionRole: 'Skin-lightening active', statusLimitGuidance: 'Caution/avoid pregnancy; high absorption concern', whyCautionRequired: 'High dermal absorption and insufficient pregnancy data', applicableProducts: 'Melasma/brightening products', referenceSource: 'Caution table / current market reference', productStatus: 'Not assessed', owner: 'Regulatory / Safety', linkedGate: '07_Maternal_Baby_Safety', notes: 'Use substitution sheet if excluded.' },
    { ingredientGroup: 'Essential oils', functionRole: 'Fragrance / therapeutic / antimicrobial', statusLimitGuidance: 'Caution; specify exact oil and level', whyCautionRequired: 'Placental transfer potential and specific oil/lactation concerns', applicableProducts: 'Fragranced skincare, body oils', referenceSource: 'Caution table / IFRA / supplier declaration', productStatus: 'Not assessed', owner: 'Safety / R&I', linkedGate: '07_Maternal_Baby_Safety', notes: 'Attach IFRA/allergen details.' },
    { ingredientGroup: 'Caffeine topical', functionRole: 'Antioxidant / vasoconstrictor', statusLimitGuidance: 'Caution; consider total caffeine exposure', whyCautionRequired: 'Cumulative exposure with dietary caffeine', applicableProducts: 'Eye/body/scalp products', referenceSource: 'Caution table / tox rationale', productStatus: 'Not assessed', owner: 'Safety', linkedGate: '07_Maternal_Baby_Safety', notes: 'Record MoS/exposure rationale.' },
    { ingredientGroup: 'Arnica montana', functionRole: 'Anti-inflammatory / anti-bruising botanical', statusLimitGuidance: 'Caution; topical only; avoid near nipples', whyCautionRequired: 'Neonatal/breastfeeding transfer and sensitisation concerns', applicableProducts: 'Anti-bruising creams, massage balms', referenceSource: 'Caution table / botanical safety', productStatus: 'Not assessed', owner: 'Safety', linkedGate: '07_Maternal_Baby_Safety', notes: 'Define use-area restrictions.' },
    { ingredientGroup: 'BHT', functionRole: 'Antioxidant / stabiliser', statusLimitGuidance: 'Caution; check current max and endocrine review', whyCautionRequired: 'Systemic organ effects at high doses and weak endocrine signals', applicableProducts: 'Moisturisers, SPF, lip products', referenceSource: 'Caution table / market reference', productStatus: 'Not assessed', owner: 'Safety / Regulatory', linkedGate: '07_Maternal_Baby_Safety', notes: 'Attach concentration justification.' },
    { ingredientGroup: 'BHA', functionRole: 'Antioxidant / preservative', statusLimitGuidance: 'Caution; low permitted level contexts', whyCautionRequired: 'Carcinogenicity/endocrine/reproductive concern in animal data', applicableProducts: 'Leave-on skincare, lip balms', referenceSource: 'Caution table / market reference', productStatus: 'Not assessed', owner: 'Safety / Regulatory', linkedGate: '07_Maternal_Baby_Safety', notes: 'Attach concentration justification.' },
    { ingredientGroup: 'Kojic acid', functionRole: 'Brightening active', statusLimitGuidance: 'Caution; check current limit', whyCautionRequired: 'Limited pregnancy data and endocrine thyroid flags', applicableProducts: 'Brightening/melasma products', referenceSource: 'Caution table / market reference', productStatus: 'Not assessed', owner: 'Safety / Regulatory', linkedGate: '07_Maternal_Baby_Safety', notes: 'Assess if safer substitute exists.' },
    { ingredientGroup: 'Licorice root extract', functionRole: 'Brightening / soothing botanical', statusLimitGuidance: 'Caution; check glycyrrhizin content', whyCautionRequired: 'Placental cortisol-barrier mechanism and oral exposure concerns', applicableProducts: 'Brightening/soothing products', referenceSource: 'Caution table / supplier spec', productStatus: 'Not assessed', owner: 'Safety / R&I', linkedGate: '07_Maternal_Baby_Safety', notes: 'Attach botanical spec and active content.' },
    { ingredientGroup: 'Salicylic acid / salicylates', functionRole: 'BHA exfoliant / anti-acne', statusLimitGuidance: 'Caution; topical limits and product type matter', whyCautionRequired: 'Dermal absorption, breast milk transfer and high-dose salicylate concern', applicableProducts: 'Acne, toners, cleansers', referenceSource: 'Caution/substitution table', productStatus: 'Not assessed', owner: 'Safety / Regulatory', linkedGate: '07_Maternal_Baby_Safety', notes: 'Assess total salicylate exposure.' },
    { ingredientGroup: 'Glycerin for vulvovaginal use', functionRole: 'Humectant / solvent', statusLimitGuidance: 'Caution for intimate products', whyCautionRequired: 'Vaginal epithelial permeability/osmotic concerns', applicableProducts: 'Feminine washes/intimate products', referenceSource: 'Caution table / tox rationale', productStatus: 'Not assessed', owner: 'Safety / R&I', linkedGate: '07_Maternal_Baby_Safety', notes: 'Only relevant to intimate-use products.' },
  ],
};

// The two watch-list sheets present their fields in the workbook's own order (project owner, 2026-10-14): the twelve columns of the sheet
// first, then what the app adds after them (classification, the review trail, resolution and work status).
const WATCHLIST_FIELD_ORDER = ['ingredientGroup', 'functionRole', 'statusLevel', 'statusLimitGuidance', 'whyItMatters', 'whyCautionRequired', 'applicableProducts', 'referenceSource', 'formulaMatchCount', 'formulaExposure', 'productStatus', 'evidenceLink', 'owner', 'linkedGate', 'notes'];
for (const watchlist of [prohibitedIngredients, pbCautionLimits]) {
  const rank = (key: string) => {
    const at = WATCHLIST_FIELD_ORDER.indexOf(key);
    return at === -1 ? WATCHLIST_FIELD_ORDER.length : at;
  };
  watchlist.columns = watchlist.columns
    .map((column, index) => ({ column, index }))
    .sort((a, b) => rank(a.column.key) - rank(b.column.key) || a.index - b.index)
    .map(({ column }) => column);
}

// Round 4 question 5 (2026-08-24), option (b), built 2026-08-29. Gate 7 requires a
// **general** restricted-and-caution ingredient assessment for EVERY product; the
// Pregnancy/Breastfeeding list above is "an additional conditional layer", and the
// infant compartment is a third. The app had the first and third layers already —
// `prohibitedIngredients` is Mandatory and unconditional at Gate 7, and the
// INF-01..08 compartment is Conditional on infant contact — but nothing general
// covered *caution*: every caution row in the app belonged to the maternal list.
//
// Free-form (`mode: 'register'`) and NOT seeded with substances, deliberately. The
// two existing watch-lists ship 12 reference rows each because the V18 workbook
// ships those rows; there is no such list for general caution, and inventing one
// would be fabricating regulatory reference data in a system built to control it.
// So this register holds the findings for THIS product, and the record that
// somebody looked and found nothing is the Key Gate Check row added alongside it
// ("General restricted and caution ingredient assessment completed") — the same
// division `criticalSafetyFindings` already uses, and the reason an empty register
// here is not read as a pass.
//
// Column KEYS deliberately mirror the two watch-lists (`reviewerAssessment`,
// `reviewer`, `reviewDate`, `reviewRationale`, `linkedNextActionId`,
// `resolutionStatus`) so the D3 reviewer-trail helpers in `utils/watchlistReview.ts`
// read it without a branch if it is ever added to WATCHLIST_REGISTERS. It is NOT
// added today: that array drives Gate 4 items, and question 5 is about Gate 7 —
// widening Gate 4 on our own initiative is the kind of quiet scope change the
// working agreement exists to stop [ASSUMPTION: R5-Q24].
const generalRestrictedCaution: RegisterConfig = {
  key: 'generalRestrictedCaution',
  title: 'General Restricted & Caution Assessment',
  // No workbook tab of its own — this control comes from Round 4 question 5, not
  // from V18 — so it borrows the nearest one, exactly as `regulatoryChecklistStatus`
  // borrows PIF_Checklist_ASEAN for the same reason.
  sheetName: 'Prohibited_Ingredients',
  description:
    'Every product, at Gate 7: restricted or caution ingredients in the final formula, and how each was closed. The maternal and infant screens are additional layers on top of this one.',
  mode: 'register',
  // Gate 4 does the initial screening and disposition, Gate 7 the closure of the final formula (Round 5 question 16(c)). [ASSUMPTION: R6-Q22]
  gate: '04/07',
  // No `reviewOwner`: like the two watch-lists it sits beside, it takes the one
  // its nav group declares.
  columns: [
    // Read from the company list entry the row is linked to (SW-59); never typed (there is no "not on the list" option).
    { key: 'ingredientInci', label: 'Ingredient / INCI', type: 'text', width: 180, inheritFromEntry: 'ingredient' },
    { key: 'restrictedCautionId', label: 'Company list entry', type: 'restrictedCautionRef', width: 240 },
    { key: 'restrictionBasis', label: 'Restriction / caution basis', type: 'textarea', width: 220, inheritFromEntry: 'basis' },
    { key: 'sourceReference', label: 'Source / reference', type: 'text', width: 170, inheritFromEntry: 'sourceReference' },
    // The version of the company list (or source) this row was assessed against (Round 5 question 16(c): "keep updates linked to formula, market and source versions").
    { key: 'sourceVersion', label: 'Source / list version', type: 'text', width: 130, inheritFromEntry: 'version' },
    { key: 'markets', label: 'Markets affected', type: 'markets', width: 170, inheritFromEntry: 'markets', requiredWhen: { column: 'assessmentOutcome', values: ['Within limit - evidence linked'] } },
    // "Within limit" needs concentration / exposure, market basis and evidence, not only a status selection (Round 5 question 16(d)).
    { key: 'formulaExposure', label: 'Formula % / exposure', type: 'text', width: 130, requiredWhen: { column: 'assessmentOutcome', values: ['Within limit - evidence linked'] } },
    {
      key: 'assessmentOutcome',
      label: 'Assessment outcome',
      type: 'select',
      width: 200,
      // Blank is the unassessed state; the readiness item treats blank and the
      // three unresolved values alike, so a row added and left alone blocks Gate 7
      // rather than counting as a closed finding.
      options: [
        'No issue identified',
        'Within limit - evidence linked',
        'Restricted - reformulate',
        'Needs Safety Review',
        'Needs Regulatory Review',
        // Added by Round 5 question 16(d), for consistency with question 4.
        'Further information required',
        'Considered - not selected',
      ],
    },
    { key: 'reviewerAssessment', label: 'Reviewer assessment', type: 'select', width: 190, options: WATCHLIST_ASSESSMENT_OPTIONS },
    // Only the signed-in person may name themselves: a qualified reviewer's acceptance is theirs alone (Round 5 questions 8 and 16(d)).
    { key: 'reviewer', label: 'Reviewer', type: 'user', width: 140, selfAttest: true },
    { key: 'reviewDate', label: 'Review date', type: 'date', width: 120 },
    { key: 'reviewRationale', label: 'Rationale', type: 'textarea', width: 220 },
    { key: 'linkedNextActionId', label: 'Linked Next Action', type: 'nextActionRef', width: 220 },
    { key: 'resolutionStatus', label: 'Resolution status', type: 'select', width: 130, options: WATCHLIST_RESOLUTION_OPTIONS },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 140, requiredWhen: { column: 'assessmentOutcome', values: ['Within limit - evidence linked'] } },
    { key: 'owner', label: 'Owner', type: 'user', width: 130 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
};

const ingredientSubstitution: RegisterConfig = {
  key: 'ingredientSubstitution',
  title: 'Ingredient Substitution Evidence',
  sheetName: 'Ingredient_Substitution',
  description: 'Use only when an ingredient is excluded, replaced or materially changed. This prevents repeated substitution notes across safety, claims and change sheets.',
  mode: 'register',
  gate: '04/07',
  columns: [
    { key: 'triggerIngredient', label: 'Trigger ingredient', type: 'text', width: 160 },
    { key: 'reason', label: 'Reason for substitution', type: 'text', width: 180 },
    { key: 'proposedSubstitute', label: 'Proposed substitute', type: 'text', width: 160 },
    { key: 'functionReplaced', label: 'Function replaced', type: 'text', width: 140 },
    { key: 'requiredProof', label: 'Required proof', type: 'text', width: 160 },
    { key: 'formulaImpact', label: 'Formula impact', type: 'text', width: 150 },
    { key: 'safetyImpact', label: 'Safety impact', type: 'text', width: 150 },
    { key: 'efficacyImpact', label: 'Efficacy / claim impact', type: 'text', width: 160 },
    { key: 'costImpact', label: 'Cost impact', type: 'text', width: 120 },
    { key: 'evidenceLinks', label: 'Evidence links', type: 'text', width: 140 },
    // Round 5 question 11: "Technical evidence for a substitution; link to the iteration before lock or CHG after lock." Before the formula lock
    // (Gate 05) the substitution belongs to a trial in the Development Iteration Log; after it, a change to an approved formula needs a CHG
    // (utils/formulaBaseline.ts). The server holds a row saved after the lock to a valid CHG link. [ASSUMPTION: R6-Q17]
    { key: 'linkedIterationId', label: 'Development iteration (before lock)', type: 'rowRef', refRegister: 'productDevelopmentIterations', refColumn: 'iterationNo', width: 180 },
    { key: 'linkedChangeId', label: 'Linked Change ID (after lock)', type: 'changeRef', width: 160 },
    { key: 'decision', label: 'Decision', type: 'select', options: DECISION_OPTIONS, width: 130 },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
};

// ---------------------------------------------------------------------------
// Category 2: Formulation Quality & Stability (Gate 07/08/09)
// ---------------------------------------------------------------------------

const eyeSafetyEvidence: RegisterConfig = {
  key: 'eyeSafetyEvidence',
  title: 'Eye Safety Evidence',
  sheetName: 'Eye_Safety_Evidence',
  description: 'Use where eye-area use, baby-contact use, low-irritation or eye-safe language is relevant.',
  mode: 'register',
  gate: '07/08',
  columns: [
    { key: 'productSku', label: 'Product/SKU', type: 'text', width: 150 },
    { key: 'formulaVersion', label: 'Formula version', type: 'text', width: 110 },
    { key: 'useScenario', label: 'Use scenario', type: 'text', width: 160 },
    { key: 'method', label: 'Method / model', type: 'text', width: 140 },
    { key: 'endpointScore', label: 'Endpoint / score', type: 'text', width: 130 },
    { key: 'safeZoneLimit', label: 'Safe-zone limit', type: 'text', width: 130 },
    { key: 'result', label: 'Result', type: 'text', width: 130 },
    { key: 'conclusion', label: 'Conclusion', type: 'select', options: DECISION_OPTIONS, width: 150 },
    { key: 'reportLink', label: 'Report link', type: 'text', width: 130 },
    { key: 'rawDataLink', label: 'Raw data link', type: 'text', width: 130 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
};

export const fragranceSafety: RegisterConfig = {
  key: 'fragranceSafety',
  title: 'Fragrance Workflow',
  sheetName: 'Fragrance_Safety',
  description: 'Six-step fragrance workflow from supplier selection through post-market surveillance.',
  mode: 'fixed',
  gate: '04/07',
  columns: [
    { key: 'step', label: 'Step', type: 'text', width: 50, editable: false },
    { key: 'controlPoint', label: 'Control point', type: 'text', width: 180, editable: false },
    { key: 'minimumRequirement', label: 'Minimum requirement', type: 'text', width: 260, editable: false },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 150 },
    { key: 'owner', label: 'Owner', type: 'text', width: 140, editable: false },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
  fixedRows: [
    { step: '1', controlPoint: 'Supplier qualification', minimumRequirement: 'Supplier approved; IFRA/allergen/quality docs available', owner: 'R&I / Procurement' },
    { step: '2', controlPoint: 'Fragrance composition screen', minimumRequirement: 'Prohibited and PB caution ingredients checked', owner: 'Regulatory / Safety' },
    { step: '3', controlPoint: 'IFRA category review', minimumRequirement: 'Applicable category and max use level documented', owner: 'Regulatory' },
    { step: '4', controlPoint: 'Allergen label review', minimumRequirement: 'Allergens and thresholds reviewed for each market', owner: 'Regulatory / Artwork' },
    { step: '5', controlPoint: 'Formula and sensory impact', minimumRequirement: 'Use level, odour profile, stability and compliance checked', owner: 'R&I / Quality' },
    { step: '6', controlPoint: 'Post-market surveillance', minimumRequirement: 'Fragrance complaint/AE trends monitored', owner: 'Quality / PV-PMS' },
  ],
};

export const fragranceAllergenLog: RegisterConfig = {
  key: 'fragranceAllergenLog',
  title: 'Fragrance / Allergen Log',
  sheetName: 'Fragrance_Safety',
  description: 'One row per fragrance used — IFRA category, allergen statement and PB caution review.',
  mode: 'register',
  gate: '04/07',
  columns: [
    { key: 'fragranceCode', label: 'Fragrance code', type: 'text', width: 130 },
    { key: 'supplier', label: 'Supplier', type: 'text', width: 140 },
    { key: 'useLevelPercent', label: 'Use level %', type: 'number', width: 100 },
    { key: 'ifraCategory', label: 'IFRA category', type: 'text', width: 130 },
    { key: 'ifraLink', label: 'IFRA link', type: 'text', width: 120 },
    { key: 'allergenStatementLink', label: 'Allergen statement link', type: 'text', width: 160 },
    { key: 'pbCautionReview', label: 'PB caution review', type: 'text', width: 150 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 170 },
  ],
};

const microPetEvidence: RegisterConfig = {
  key: 'microPetEvidence',
  title: 'Microbiology & PET Evidence',
  sheetName: 'Micro_PET_Evidence',
  description: 'Capture micro limits, PET/challenge testing and preservation rationale once. Link reports to Test_Report_Index and PIF export.',
  mode: 'register',
  gate: '08/09',
  columns: [
    { key: 'productSku', label: 'Product/SKU', type: 'text', width: 150 },
    { key: 'formulaVersion', label: 'Formula version', type: 'text', width: 110 },
    { key: 'batchSample', label: 'Batch / sample', type: 'text', width: 120 },
    { key: 'testType', label: 'Test type', type: 'text', width: 130 },
    { key: 'methodLab', label: 'Method / lab', type: 'text', width: 130 },
    { key: 'acceptanceCriteria', label: 'Acceptance criteria', type: 'text', width: 160 },
    { key: 'resultScore', label: 'Result / score', type: 'text', width: 120 },
    { key: 'conclusion', label: 'Conclusion', type: 'select', options: DECISION_OPTIONS, width: 150 },
    { key: 'reportLink', label: 'Report link', type: 'text', width: 130 },
    { key: 'rawDataLink', label: 'Raw data link', type: 'text', width: 130 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
};

const stabilityRelease: RegisterConfig = {
  key: 'stabilityRelease',
  title: 'Stability, Compatibility & Release Evidence',
  sheetName: 'Stability_Release',
  description: 'Use for accelerated/real-time stability, package compatibility and final release evidence. Do not duplicate raw reports; link them.',
  mode: 'register',
  // Round 5 question 28(b): Gate 9 records the technical stability and compatibility CONCLUSION; the authorisation to release is a separate, market- and
  // version-specific record at Gate 11 (the Release Authorisation register), so a successful test is never mistaken for launch permission.
  gate: '09',
  columns: [
    { key: 'productSku', label: 'Product/SKU', type: 'text', width: 150, gate: '09' },
    { key: 'formulaVersion', label: 'Formula version', type: 'text', width: 110, gate: '09' },
    { key: 'packComponent', label: 'Pack / component', type: 'text', width: 130, gate: '09' },
    { key: 'batch', label: 'Batch', type: 'text', width: 100, gate: '09' },
    { key: 'condition', label: 'Condition', type: 'text', width: 120, gate: '09' },
    { key: 'timepoint', label: 'Timepoint', type: 'text', width: 100, gate: '09' },
    { key: 'parameter', label: 'Parameter', type: 'text', width: 120, gate: '09' },
    { key: 'acceptanceCriteria', label: 'Acceptance criteria', type: 'text', width: 150, gate: '09' },
    { key: 'result', label: 'Result', type: 'text', width: 120, gate: '09' },
    { key: 'reportLink', label: 'Report link', type: 'text', width: 130, gate: '09' },
    { key: 'stabilityConclusion', label: 'Stability / compatibility conclusion', type: 'select', options: [...STABILITY_CONCLUSIONS], width: 210, gate: '09' },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
};

// Round 5 question 28(b): the authorisation to RELEASE, recorded at Gate 11 per market and formula version, linked to the approved Gate 9 evidence and the Quality
// release pathway. A passing stability conclusion is not launch permission; actual batch release stays in the external GMP / Quality record, which this
// row only links. [ASSUMPTION: R6-Q36]
const releaseAuthorisation: RegisterConfig = {
  key: 'releaseAuthorisation',
  title: 'Release Authorisation (per market)',
  sheetName: 'Stability_Release',
  description:
    'One row per market and formula version: the authorisation to release, linked to the approved Gate 9 stability and compatibility evidence and to the Quality release pathway. Separate from the Gate 9 conclusion — a passing test is not launch permission. Actual batch release stays in the external GMP / Quality record, linked here.',
  mode: 'register',
  gate: '11',
  columns: [
    { key: 'authorisationId', label: 'Authorisation ID', type: 'text', width: 120 },
    { key: 'market', label: 'Market', type: 'market', width: 140 },
    { key: 'formulaVersion', label: 'Formula version', type: 'text', width: 120 },
    { key: 'authorisation', label: 'Authorisation to release', type: 'select', width: 170, options: [...RELEASE_AUTHORISATIONS] },
    { key: 'stabilityEvidence', label: 'Approved Gate 9 evidence it rests on', type: 'textarea', width: 260 },
    { key: 'qualityPathway', label: 'Quality release pathway', type: 'textarea', width: 240 },
    { key: 'authorisedBy', label: 'Release authorised by', type: 'user', width: 170, selfAttest: true, sensitive: true },
    { key: 'authorisedDate', label: 'Authorised on', type: 'date', width: 130 },
    { key: 'batchReleaseRecord', label: 'External GMP / Quality batch release record', type: 'text', width: 260 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 200 },
  ],
};

const potencyProcessControl: RegisterConfig = {
  key: 'potencyProcessControl',
  title: 'Potency & Process Control Evidence',
  sheetName: 'Potency_Process_Control',
  description: 'Control supply quality, active markers, heat/light/oxygen/pH/process risks and GMP evidence.',
  mode: 'register',
  gate: '05/08',
  columns: [
    { key: 'ingredientActive', label: 'Ingredient / active', type: 'text', width: 150 },
    { key: 'marker', label: 'Marker or critical attribute', type: 'text', width: 170 },
    { key: 'riskFactor', label: 'Risk factor', type: 'text', width: 150 },
    { key: 'targetSpec', label: 'Target / spec', type: 'text', width: 130 },
    { key: 'processControl', label: 'Process control', type: 'text', width: 150 },
    { key: 'testMethod', label: 'Test / method', type: 'text', width: 130 },
    { key: 'supplierGmpEvidence', label: 'Supplier/GMP evidence', type: 'text', width: 160 },
    { key: 'batchEvidenceLink', label: 'Batch evidence link', type: 'text', width: 140 },
    { key: 'impactOnClaim', label: 'Impact on claim', type: 'text', width: 140 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
};

// ---------------------------------------------------------------------------
// Category 3: Efficacy & Claims Evidence (Gate 03/08/10)
// ---------------------------------------------------------------------------

const mechanismClaimsMap: RegisterConfig = {
  key: 'mechanismClaimsMap',
  title: 'Mechanism & Claims Evidence Map',
  sheetName: 'Mechanism_Claims_Map',
  description: 'Map each claim to the underlying problem, mechanism, ingredients, evidence level and approved wording before external use.',
  mode: 'register',
  gate: '03/10',
  columns: [
    // Round 4 question 19(g), 2026-08-29: this register REFERENCES a Claim ID
    // rather than retyping wording. The free-text claim column beside it stays —
    // it is the local shorthand a person reads, and deleting recorded text to make
    // room for a link would lose what somebody wrote — but the link is what the
    // rules follow. See `claimEvidenceTraceability`: the ledger is the source of
    // truth (19c) and this is one of the seven registers the answer names.
    { key: 'claimId', label: 'Claim ID', type: 'claimRef', width: 200 },
    { key: 'claim', label: 'Claim / benefit', type: 'text', width: 160 },
    { key: 'userProblem', label: 'User problem', type: 'text', width: 160 },
    { key: 'mechanism', label: 'Mechanism of action', type: 'text', width: 180 },
    { key: 'keyIngredient', label: 'Key ingredient / technology', type: 'text', width: 170 },
    { key: 'formulaProcessControl', label: 'Formula/process control', type: 'text', width: 170 },
    { key: 'evidenceLevel', label: 'Evidence level', type: 'text', width: 140 },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 130 },
    { key: 'approvedWording', label: 'Approved wording / limitation', type: 'textarea', width: 200 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
};

const twinkle5ClaimsMap: RegisterConfig = {
  key: 'twinkle5ClaimsMap',
  title: 'Twinkle 5 Claims Map',
  sheetName: 'Twinkle5_Claims_Map',
  description: 'Connect skin-quality principles to evidence and claim controls. Use only where Twinkle 5 language is relevant.',
  mode: 'fixed',
  gate: '03/10',
  columns: [
    { key: 'principle', label: 'Principle', type: 'text', width: 130, editable: false },
    { key: 'plainBenefit', label: 'Plain-English benefit', type: 'text', width: 200, editable: false },
    { key: 'allowedWording', label: 'Allowed wording', type: 'textarea', width: 200 },
    { key: 'evidenceType', label: 'Evidence type', type: 'text', width: 140 },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 140 },
    { key: 'limitations', label: 'Limitations / do-not-say', type: 'textarea', width: 200 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
  fixedRows: [
    { principle: 'Barrier', plainBenefit: 'Skin barrier support / comfort' },
    { principle: 'Hydration', plainBenefit: 'Water retention / moisturisation' },
    { principle: 'Texture', plainBenefit: 'Smoothness / softness / sensory' },
    { principle: 'Tone / appearance', plainBenefit: 'Even-looking skin / glow' },
    { principle: 'Protection', plainBenefit: 'Support against environmental stressors' },
  ],
};

const efficacyAssurance: RegisterConfig = {
  key: 'efficacyAssurance',
  title: 'Efficacy Assurance Control',
  sheetName: 'Efficacy_Assurance',
  description: 'Use this first to check that efficacy is controlled as clearly as safety. Do not duplicate reports; link to the source sheet.',
  mode: 'fixed',
  gate: '05/08',
  columns: [
    { key: 'controlRoute', label: 'Control route', type: 'text', width: 180, editable: false },
    { key: 'minimumRequirement', label: 'Minimum requirement', type: 'text', width: 260, editable: false },
    { key: 'primaryEvidenceSource', label: 'Primary evidence source', type: 'text', width: 260, editable: false, sheetRefs: true },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 140 },
    { key: 'owner', label: 'Owner', type: 'text', width: 140, editable: false },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
  fixedRows: [
    { controlRoute: 'Formula efficacy route', minimumRequirement: 'Formula contains mechanism-relevant ingredients at justified levels', primaryEvidenceSource: 'Formula_BOM; Mechanism_Claims_Map', owner: 'R&I' },
    { controlRoute: 'Ingredient evidence route', minimumRequirement: 'Ingredient evidence is relevant to dose, format and use area', primaryEvidenceSource: 'Supplier_RM_Evidence; literature/evidence link', owner: 'R&I / Claims' },
    { controlRoute: 'Process/potency route', minimumRequirement: 'Active markers and process conditions protect efficacy', primaryEvidenceSource: 'Potency_Process_Control', owner: 'R&I / Manufacturing' },
    { controlRoute: 'Functional testing route', minimumRequirement: 'In-vitro/in-use assay proves the functional outcome', primaryEvidenceSource: 'Functional_Efficacy; Test_Report_Index', owner: 'Quality / R&I' },
    { controlRoute: 'Human evidence route', minimumRequirement: 'Human or consumer evidence supports user-facing claims', primaryEvidenceSource: 'Clinical_Human_Evidence; Study_Protocol', owner: 'Clinical / R&I' },
    { controlRoute: 'Approved wording route', minimumRequirement: 'Claim wording matches evidence strength and limitations', primaryEvidenceSource: 'Published_Info_Approval; SKU_Claims_PIF_Register', owner: 'Regulatory / Claims' },
  ],
};

const functionalEfficacy: RegisterConfig = {
  key: 'functionalEfficacy',
  title: 'Functional Efficacy Evidence',
  sheetName: 'Functional_Efficacy',
  description: 'Record controlled functional assay evidence such as chlorine reduction, copper/mineral residue, moisturisation, barrier or other product-specific endpoints.',
  mode: 'register',
  gate: '08/10',
  columns: [
    { key: 'productSku', label: 'Product/SKU', type: 'text', width: 150 },
    { key: 'claimEndpoint', label: 'Claim / endpoint', type: 'text', width: 160 },
    { key: 'method', label: 'Method', type: 'text', width: 130 },
    { key: 'comparator', label: 'Comparator / control', type: 'text', width: 140 },
    { key: 'acceptanceCriteria', label: 'Acceptance criteria', type: 'text', width: 150 },
    { key: 'result', label: 'Result', type: 'text', width: 120 },
    { key: 'conclusion', label: 'Conclusion', type: 'select', options: DECISION_OPTIONS, width: 140 },
    { key: 'reportLink', label: 'Report link', type: 'text', width: 130 },
    { key: 'rawDataLink', label: 'Raw data link', type: 'text', width: 130 },
    { key: 'approvedWording', label: 'Approved wording', type: 'textarea', width: 180 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
};

const clinicalHumanEvidence: RegisterConfig = {
  key: 'clinicalHumanEvidence',
  title: 'Clinical / Human Evidence',
  sheetName: 'Clinical_Human_Evidence',
  description: 'Use for human, consumer, HCP or in-use evidence. Participant details live in Study_Protocol.',
  mode: 'register',
  gate: '08/10',
  columns: [
    // Round 4 question 19(g), 2026-08-29: this register REFERENCES a Claim ID
    // rather than retyping wording. The free-text claim column beside it stays —
    // it is the local shorthand a person reads, and deleting recorded text to make
    // room for a link would lose what somebody wrote — but the link is what the
    // rules follow. See `claimEvidenceTraceability`: the ledger is the source of
    // truth (19c) and this is one of the seven registers the answer names.
    { key: 'claimId', label: 'Claim ID', type: 'claimRef', width: 200 },
    { key: 'evidenceId', label: 'Evidence ID', type: 'text', width: 100, unique: true },
    { key: 'productSku', label: 'Product/SKU', type: 'text', width: 140 },
    { key: 'studyProtocol', label: 'Study / protocol', type: 'text', width: 140 },
    { key: 'claimSupported', label: 'Claim supported', type: 'text', width: 150 },
    { key: 'design', label: 'Design', type: 'text', width: 130 },
    { key: 'population', label: 'Population', type: 'text', width: 130 },
    { key: 'endpoint', label: 'Endpoint', type: 'text', width: 130 },
    { key: 'result', label: 'Result', type: 'text', width: 130 },
    { key: 'acceptanceBenchmark', label: 'Acceptance / benchmark', type: 'text', width: 160 },
    { key: 'safetyFindings', label: 'Safety findings', type: 'text', width: 150 },
    { key: 'reportLink', label: 'Report link', type: 'text', width: 130 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
};

export const studyProtocolSetup: RegisterConfig = {
  key: 'studyProtocolSetup',
  approvalRoute: 'The three-role study approval trail (rule C2)',
  title: 'Protocol Setup',
  sheetName: 'Study_Protocol',
  description: 'What the study is, how it is run and how it is measured. The approval route (study proposal, Head/HOD sign-off, independent reviewer) is on the Gate 08 tab of Phase 3.',
  mode: 'fixed',
  gate: '08',
  columns: [
    { key: 'protocolItem', label: 'Protocol item', type: 'text', width: 170, editable: false },
    { key: 'plannedValue', label: 'Planned value / requirement', type: 'textarea', width: 240 },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 140 },
    { key: 'owner', label: 'Owner', type: 'text', width: 140, editable: false },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
  fixedRows: [
    { protocolItem: 'Study objective', owner: 'R&I / Clinical' },
    { protocolItem: 'Claim / question', evidenceLink: 'Mechanism_Claims_Map', owner: 'Claims owner' },
    { protocolItem: 'Study design', owner: 'Clinical / R&I' },
    { protocolItem: 'Sample size rationale', owner: 'Clinical' },
    { protocolItem: 'Inclusion / exclusion', owner: 'Clinical' },
    { protocolItem: 'Endpoint / measurement', owner: 'R&I / Quality' },
    { protocolItem: 'Safety / AE monitoring', owner: 'Clinical / Quality' },
    { protocolItem: 'Data handling / report', owner: 'Clinical' },
  ],
};

export const studyParticipantLog: RegisterConfig = {
  key: 'studyParticipantLog',
  title: 'Participant / Sample Log',
  sheetName: 'Study_Protocol',
  description: 'One row per participant/sample. Consent, coded registry and AE tracking.',
  mode: 'register',
  gate: '08',
  columns: [
    { key: 'participantId', label: 'Participant / sample ID', type: 'text', width: 130 },
    { key: 'demographicGroup', label: 'Demographic group', type: 'text', width: 140 },
    { key: 'consentLink', label: 'Consent / ethics link', type: 'text', width: 150 },
    { key: 'inclusionStatus', label: 'Inclusion status', type: 'text', width: 130 },
    { key: 'baselineDetails', label: 'Baseline details', type: 'text', width: 150 },
    { key: 'visitTimepoint', label: 'Visit / timepoint', type: 'text', width: 130 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'aeIssue', label: 'AE / issue', type: 'text', width: 140 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
};

const efficacyStudyPlan: RegisterConfig = {
  key: 'efficacyStudyPlan',
  title: 'Efficacy Study Plan',
  sheetName: 'Efficacy_Study_Plan',
  description: 'Use when claims need proof beyond ingredient rationale. Link final protocols and reports rather than duplicating them.',
  mode: 'register',
  gate: '08',
  columns: [
    // Round 4 question 19(g), 2026-08-29: this register REFERENCES a Claim ID
    // rather than retyping wording. The free-text claim column beside it stays —
    // it is the local shorthand a person reads, and deleting recorded text to make
    // room for a link would lose what somebody wrote — but the link is what the
    // rules follow. See `claimEvidenceTraceability`: the ledger is the source of
    // truth (19c) and this is one of the seven registers the answer names.
    { key: 'claimId', label: 'Claim ID', type: 'claimRef', width: 200 },
    { key: 'claimEndpoint', label: 'Claim / endpoint', type: 'text', width: 150 },
    { key: 'studyType', label: 'Study type', type: 'text', width: 130 },
    { key: 'methodInstrument', label: 'Method / instrument', type: 'text', width: 150 },
    { key: 'comparator', label: 'Comparator / control', type: 'text', width: 140 },
    { key: 'samplePlan', label: 'Sample / participant plan', type: 'text', width: 160 },
    { key: 'acceptanceCriteria', label: 'Acceptance criteria', type: 'text', width: 150 },
    { key: 'timeline', label: 'Timeline', type: 'text', width: 120 },
    { key: 'protocolLink', label: 'Protocol link', type: 'text', width: 130 },
    { key: 'reportLink', label: 'Report link', type: 'text', width: 130 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
};

const testReportIndex: RegisterConfig = {
  key: 'testReportIndex',
  title: 'Test Report Index',
  sheetName: 'Test_Report_Index',
  description: 'Record method, score, acceptance limit, conclusion and final report link once. All other tabs should link back to this index.',
  mode: 'register',
  gate: '08/12',
  columns: [
    { key: 'reportId', label: 'Report ID', type: 'text', width: 100, unique: true },
    { key: 'productSku', label: 'Product/SKU', type: 'text', width: 140 },
    { key: 'evidenceType', label: 'Evidence type', type: 'text', width: 130 },
    { key: 'testStudyName', label: 'Test / study name', type: 'text', width: 150 },
    { key: 'methodProtocol', label: 'Method / protocol', type: 'text', width: 140 },
    { key: 'endpoint', label: 'Endpoint', type: 'text', width: 120 },
    { key: 'acceptanceCriteria', label: 'Acceptance criteria', type: 'text', width: 150 },
    { key: 'resultScore', label: 'Result / score', type: 'text', width: 120 },
    { key: 'conclusion', label: 'Conclusion', type: 'select', options: DECISION_OPTIONS, width: 140 },
    { key: 'reportLink', label: 'Report link', type: 'text', width: 130 },
    { key: 'rawDataLink', label: 'Raw data link', type: 'text', width: 130 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'linkedGate', label: 'Linked gate', type: 'text', width: 100 },
    { key: 'pifAttached', label: 'PIF attached?', type: 'select', width: 90, options: ['Y', 'N', 'N/A', 'Conditional'] },
  ],
};

// ---------------------------------------------------------------------------
// Category 4: Packaging, Artwork & Change Triggers (Gate 06/09/11)
// ---------------------------------------------------------------------------

export const packagingSpecsArtwork: RegisterConfig = {
  key: 'packagingSpecsArtwork',
  title: 'Packaging Specs & Artwork Evidence',
  sheetName: 'Packaging_Specs_Artwork',
  description: 'Use for planned package/artwork evidence. Use Artwork_Change_Control only when a released or controlled version changes.',
  mode: 'register',
  // A market added after Gate 6 needs its own approved artwork record at Gate 10, so rows stay open to the later gates (SW-72).
  rowsOpenToLaterGates: true,
  listColumns: ['market', 'approval', 'noProductClaim'],
  // Columns the readiness of Gate 6 (specification) and Gate 10 (artwork approval and claims) demand carry their
  // own gate; Gate 11 is part of the list because the label is still being finished there.
  gate: '06/10/11',
  columns: [
    // Round 5 question 29: this register holds the APPROVED artwork record — its revision, file and the claims (with their revisions) it carries — and a
    // released label names the record it releases by this generated ID. [ASSUMPTION: R6-Q37]
    { key: 'artworkId', label: 'Artwork ID', type: 'text', width: 100, gate: '10' },
    // Round 4 question 30(c), 2026-08-29: "final artwork approval is represented
    // in the Packaging/Artwork Approval record, which must link EVERY Claim ID on
    // the artwork" and must hard-block where any linked claim is Pending ·
    // Unsupported · Not approved for the market · Superseded · Not approved for
    // the intended wording or channel. One row can carry several claims, so this
    // is the multi-value form; `artworkClaimBlockers` reads it.
    { key: 'claimIds', label: 'Claim IDs on this artwork', type: 'text', width: 220, gate: '10' },
    // SW-67: an artwork that carries no product claim or technical statement (a carton with only the name, volume and barcode) records that, with the person who checked.
    { key: 'noProductClaim', label: 'No product claim on this artwork', type: 'checkbox', width: 130, gate: '10' },
    { key: 'noProductClaimConfirmedBy', label: 'No-claim confirmed by', type: 'user', width: 150, selfAttest: true, gate: '10' },
    { key: 'component', label: 'Component', type: 'text', width: 140 },
    { key: 'materialConstruction', label: 'Material / construction', type: 'text', width: 150 },
    { key: 'supplier', label: 'Supplier', type: 'text', width: 130, gate: '06' },
    { key: 'specLink', label: 'Spec link', type: 'text', width: 120, gate: '06' },
    { key: 'compatibilityEvidence', label: 'Compatibility evidence', type: 'text', width: 160, gate: '06' },
    { key: 'migrationRisk', label: 'Migration/contact risk', type: 'text', width: 160 },
    { key: 'artworkVersion', label: 'Artwork / label version', type: 'text', width: 150, gate: '06' },
    { key: 'artworkFile', label: 'Approved artwork file', type: 'text', width: 180, gate: '10' },
    { key: 'packCodeBarcode', label: 'Pack code / barcode', type: 'text', width: 140 },
    { key: 'market', label: 'Market', type: 'market', width: 110, gate: '10' },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 130 },
    { key: 'approval', label: 'Approval', type: 'select', options: DECISION_OPTIONS, width: 120, gate: '10' },
    // Written by the server when the artwork is approved: the revision of every claim it names, as it stood then. A claim that moves on makes the approval stale.
    { key: 'approvedClaimRevisions', label: 'Claim revisions approved', type: 'text', width: 200, gate: '10', editable: false },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
};

// The second table of the workbook's Packaging_Specs_Artwork sheet ("ARTWORK / LABEL REVIEW CHECKLIST"): seven review items and the proprietary-extract tag
// text. The workbook's five "Correct names for PI" rows are NOT rows of this checklist: they are a company-wide controlled reference list (Round 5 question 40,
// `Proprietary Ingredient Names`), and the tag-text row is the one check that the names on the label match it. Drawn under the component evidence on one page.
export const artworkLabelReviewChecklist: RegisterConfig = {
  key: 'artworkLabelReviewChecklist',
  title: 'Artwork / Label Review Checklist',
  sheetName: 'Packaging_Specs_Artwork',
  description: 'Review each item of the artwork or label before the final proof is released: mark which checks apply at Gate 6, complete the regulatory and claims review at Gate 10, and complete every check that applies before the final proof is released at Gate 11. The row on proprietary-extract tags is also the check that the proprietary-ingredient (PI) names on the label match the company list.',
  mode: 'fixed',
  gate: '06/10/11',
  // The list shows each check's Status; who reviewed a Not Applicable one, and why, are in its drawer and only while it is Not Applicable.
  listColumns: ['status'],
  columns: [
    { key: 'reviewItem', label: 'Review item', type: 'text', width: 190, editable: false },
    { key: 'requirement', label: 'Requirement', type: 'text', width: 380, editable: false, sheetRefs: true },
    // The Regulatory-owned checks (Gate 10 compliance, the proprietary-extract tags) are completed by the person who holds the Regulatory area, who is not the
    // register's own assigned person (Packaging). A holder of the area may therefore record the evidence, the status and the reason on any check. [ASSUMPTION: R6-Q56]
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 140, accountableFunctions: ['regulatory'] },
    { key: 'owner', label: 'Owner', type: 'text', width: 140, editable: false },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS, accountableFunctions: ['regulatory'] },
    // A check that does not apply says why and who reviewed that (Round 5 question 40(b): "Conditional N/A needs rationale and appropriate reviewer").
    { key: 'naRationale', label: 'Why it does not apply', type: 'textarea', width: 200, accountableFunctions: ['regulatory'], requiredWhen: { column: 'status', values: ['Not Applicable'] }, shownWhen: { column: 'status', values: ['Not Applicable'] } },
    { key: 'naReviewer', label: 'Reviewed by (Not Applicable)', type: 'user', width: 140, selfAttest: true, requiredWhen: { column: 'status', values: ['Not Applicable'] }, shownWhen: { column: 'status', values: ['Not Applicable'] } },
    // On the proprietary-extract tag row: what the label must print for this formula, from the company list (derived), and the revision of that list the check was
    // completed against (written by the server when the row becomes Complete).
    { key: 'piNames', label: 'Names the label must print (company list)', type: 'textarea', width: 280, editable: false, computed: true },
    { key: 'piListRevision', label: 'Company list revision checked', type: 'text', width: 160, editable: false },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
  fixedRows: [
    { reviewItem: "Product identity", requirement: "Product name, SKU, net content and market match project record", owner: "Regulatory / Brand" },
    { reviewItem: "Ingredient list / INCI", requirement: "Formula_BOM version and INCI order reviewed", owner: "Regulatory / R&I" },
    { reviewItem: "Directions / warnings", requirement: "Use instructions, pregnancy/BF restrictions and safety warnings included", owner: "Regulatory / Safety" },
    { reviewItem: "Claims and benefit wording", requirement: "All claims match approved wording and evidence level", owner: "Marketing / Regulatory" },
    { reviewItem: "Barcode / pack codes", requirement: "Barcode, item code, lot/date coding and pack dimensions verified", owner: "Packaging / Supply" },
    { reviewItem: "Market language / symbols", requirement: "Local language, mandatory marks and distributor/importer details checked", owner: "Regulatory" },
    { reviewItem: "Final proof release", requirement: "Approved print-ready file released and obsolete versions archived", owner: "Packaging / QA" },
    { reviewItem: "Tags for Proprietary Extracts on Labels", requirement: "* SALVOTECT™, ** STACREGENIX™, ***MBC BIOFLORAL HONEY (lovingly harvested from our resident bees). Proprietary ingredients exclusive to Max Biocare Research Parks, Gippsland ****UVALIFE ANTIOXIDANT BLEND™ Proprietary ingredient exclusive to Max Biocare Pty Ltd", owner: "Packaging / QA", notes: "Use exactly as is" },
  ],
};

const artworkChangeControl: RegisterConfig = {
  key: 'artworkChangeControl',
  title: 'Artwork Change Control',
  sheetName: 'Artwork_Change_Control',
  description: 'Use only when artwork, label, carton, pack copy, proof or printer file changes. Planned artwork evidence belongs in Packaging_Specs_Artwork.',
  mode: 'fixed',
  gate: '06/10/11',
  columns: [
    { key: 'trigger', label: 'Trigger / event', type: 'text', width: 170, editable: false },
    { key: 'examples', label: 'Examples', type: 'text', width: 220, editable: false },
    { key: 'immediateAction', label: 'Immediate action', type: 'text', width: 220, editable: false, sheetRefs: true },
    { key: 'personInCharge', label: 'Person in charge', type: 'text', width: 140, editable: false },
    { key: 'requiredSignOffs', label: 'Required sign-offs', type: 'text', width: 180, editable: false },
    { key: 'evidenceToSave', label: 'Evidence to save', type: 'text', width: 200, editable: false },
    { key: 'communicationRequired', label: 'Communication required', type: 'text', width: 200, editable: false },
    { key: 'templateForm', label: 'Template / form', type: 'text', width: 170, editable: false },
    { key: 'closureCriteria', label: 'Closure criteria', type: 'text', width: 200, editable: false },
    { key: 'gateSheetLink', label: 'Gate / sheet link', type: 'text', width: 110, editable: false, sheetRefs: true },
    // Round 5 question 11: this sheet lists the TYPES of change. The occurrence-specific old/new version, status and Change Control number belong to the
    // change records, so they are read from the Change Control log here and never typed. Whatever was typed in those columns before stays in the data,
    // untouched (imported text is preserved), but is no longer shown. [ASSUMPTION: R6-Q17]
    { key: 'openChanges', label: 'Changes of this type (from the Change Control log)', type: 'textarea', width: 280, editable: false, computed: true },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
  fixedRows: [
    { trigger: 'Artwork error discovered', examples: 'Wrong wording, typo, ingredient list, warning, barcode or country text', immediateAction: 'Raise Change_Control_Comm; freeze current file; create redline', personInCharge: 'Artwork / Packaging owner', requiredSignOffs: 'Regulatory + Quality + Marketing/Sales where label-facing', evidenceToSave: 'Old proof, redline, corrected proof, approval trail', communicationRequired: 'Notify impacted functions and distributor if affected', templateForm: 'Artwork Change Sign-off Form', closureCriteria: 'Final PDF released and obsolete file archived', gateSheetLink: '06/10/11' },
    { trigger: 'Formula change affects label', examples: 'INCI order, ingredient addition/removal, active level, allergen/fragrance', immediateAction: 'Link Formula_Change_Control and hold label release until formula locked', personInCharge: 'R&I + Artwork owner', requiredSignOffs: 'R&I + Regulatory + QA', evidenceToSave: 'Formula comparison, label impact assessment', communicationRequired: 'Sales/Marketing approved explanation', templateForm: 'Formula Change Comparison', closureCriteria: 'Label/PIF/claim materials updated', gateSheetLink: '05/06/10' },
    { trigger: 'Regulatory or market update', examples: 'New country label requirement, warning, language or symbol', immediateAction: 'Identify affected SKUs/materials and route to review', personInCharge: 'Regulatory owner', requiredSignOffs: 'Regulatory + QA + market owner', evidenceToSave: 'Regulatory note, translation, final proof', communicationRequired: 'Notify market/distributor/sales', templateForm: 'Regulatory Artwork Change Form', closureCriteria: 'Market-specific artwork and dossier updated', gateSheetLink: '10/11' },
    { trigger: 'Marketing/claim copy change', examples: 'New or revised claim/HCP/website/leaflet wording', immediateAction: 'Map claim to evidence; no live use until approved', personInCharge: 'Marketing/Claims owner', requiredSignOffs: 'Regulatory + Scientific Review', evidenceToSave: 'Claim substantiation and approved copy', communicationRequired: 'Notify Sales/Marketing and training owner', templateForm: 'Claims Change Control Form', closureCriteria: 'All collateral uses approved wording', gateSheetLink: '03/10' },
    { trigger: 'Released label / market image mismatch', examples: 'Live product image or shipped label does not match current released label (e.g. website/marketplace out-of-date)', immediateAction: 'Log in Released_Label_Ctrl (Block A); freeze wrong image; raise Change_Control_Comm', personInCharge: 'Packaging + Digital / Platforms', requiredSignOffs: 'Regulatory + Quality + Marketing/Sales', evidenceToSave: 'Current vs new artwork files, platform screenshots, corrected proof, approval trail', communicationRequired: 'Notify Sales/Marketing, distributor and affected markets', templateForm: 'Released Label Control', closureCriteria: 'All platforms and shipments carry the current released label; obsolete image archived', gateSheetLink: '06/10/11 -> Released_Label_Ctrl' },
  ],
};

const formulaChangeControl: RegisterConfig = {
  key: 'formulaChangeControl',
  title: 'Formula Change Control',
  sheetName: 'Formula_Change_Control',
  description: 'Use for any formula, ingredient, supplier, pH, process, potency, preservative, fragrance, active-level or manufacturing instruction change.',
  mode: 'fixed',
  gate: '05',
  columns: [
    { key: 'trigger', label: 'Formula change trigger', type: 'text', width: 190, editable: false },
    { key: 'examples', label: 'Examples', type: 'text', width: 220, editable: false },
    { key: 'impactAreas', label: 'Potential impact areas', type: 'text', width: 200, editable: false },
    { key: 'mandatoryActions', label: 'Mandatory actions', type: 'text', width: 220, editable: false, sheetRefs: true },
    { key: 'personInCharge', label: 'Person in charge', type: 'text', width: 140, editable: false },
    { key: 'technicalSignOff', label: 'Technical sign-off', type: 'text', width: 150, editable: false },
    { key: 'regQaSignOff', label: 'Reg/QA sign-off', type: 'text', width: 160, editable: false },
    { key: 'salesMarketingRequired', label: 'Sales/Marketing output required', type: 'text', width: 170, editable: false },
    { key: 'templateForm', label: 'Template/form', type: 'text', width: 170, editable: false },
    { key: 'evidenceRequired', label: 'Evidence required', type: 'text', width: 200, editable: false },
    { key: 'closureCriteria', label: 'Closure criteria', type: 'text', width: 200, editable: false },
    // Round 5 question 11: this sheet lists the TYPES of change. The occurrence-specific old/new version, status and Change Control number belong to the
    // change records, so they are read from the Change Control log here and never typed. Whatever was typed in those columns before stays in the data,
    // untouched (imported text is preserved), but is no longer shown. [ASSUMPTION: R6-Q17]
    { key: 'openChanges', label: 'Changes of this type (from the Change Control log)', type: 'textarea', width: 280, editable: false, computed: true },
  ],
  fixedRows: [
    { trigger: 'Ingredient added or removed', examples: 'New active, preservative, fragrance or problematic ingredient removed', impactAreas: 'Safety, efficacy, claims, label INCI, PIF, stability, cost', mandatoryActions: 'Update Formula_BOM; screen safety lists; assess claim and label impact', personInCharge: 'R&I / Formulation', technicalSignOff: 'R&I', regQaSignOff: 'Regulatory + Quality', salesMarketingRequired: 'Yes', templateForm: 'Formula Change Comparison', evidenceRequired: 'Old/new formula, rationale, safety evidence', closureCriteria: 'Updated version controlled' },
    { trigger: 'Ingredient percentage or active level changed', examples: 'Active increase/decrease, preservative or humectant balance', impactAreas: 'Efficacy, irritation, preservation, stability, cost', mandatoryActions: 'Re-check claim map, potency controls and evidence need', personInCharge: 'R&I', technicalSignOff: 'R&I / Scientific Review', regQaSignOff: 'Quality + Regulatory where impacted', salesMarketingRequired: 'Yes if claim/label/customer-facing', templateForm: 'Formula Change Comparison', evidenceRequired: 'Batch trial, pH, stability/micro plan', closureCriteria: 'Evidence updated before release' },
    { trigger: 'pH range or process changed', examples: 'Heat/cool order, addition temperature, homogenisation, hold time', impactAreas: 'Potency, microbiology, stability, repeatability', mandatoryActions: 'Update process instructions and critical control points', personInCharge: 'R&I + Manufacturing', technicalSignOff: 'R&I + Manufacturing', regQaSignOff: 'Quality', salesMarketingRequired: 'If customer-facing', templateForm: 'Process Change Control', evidenceRequired: 'Process redline, batch record, trial result', closureCriteria: 'Manufacturing instructions updated' },
    { trigger: 'Supplier/raw material/manufacturer change', examples: 'New supplier, grade, site or manufacturer', impactAreas: 'Contaminants, allergens, potency, claims, cost, availability', mandatoryActions: 'Re-qualify material and compare specs', personInCharge: 'Procurement + R&I', technicalSignOff: 'R&I', regQaSignOff: 'Quality + Regulatory', salesMarketingRequired: 'If story/claim/cost/supply impacted', templateForm: 'Supplier/RM Change Form', evidenceRequired: 'SDS, CoA, TDS, allergen, spec comparison', closureCriteria: 'Supplier approved and evidence filed' },
    { trigger: 'Fragrance/allergen/sensory change', examples: 'Perfume changed/removed, essential oil level, odour/colour/texture', impactAreas: 'Allergen declaration, PBW caution, consumer perception, complaints', mandatoryActions: 'Update allergen and caution checks; update artwork if needed', personInCharge: 'R&I + Regulatory', technicalSignOff: 'R&I', regQaSignOff: 'Regulatory + Quality', salesMarketingRequired: 'Yes', templateForm: 'Sensory/Fragrance Change Form', evidenceRequired: 'IFRA/allergen data, label impact', closureCriteria: 'Sales/Marketing notified' },
  ],
};

// ---------------------------------------------------------------------------
// Category 5: Regulatory / PIF (Gate 10)
// ---------------------------------------------------------------------------

const aseanPifMap: RegisterConfig = {
  key: 'aseanPifMap',
  title: 'ASEAN PIF / Dossier Map',
  sheetName: 'ASEAN_PIF_Map',
  description: 'High-level dossier overview. The detailed closure checklist is PIF_Checklist_ASEAN.',
  mode: 'fixed',
  gate: '10',
  columns: [
    { key: 'requirement', label: 'PIF / dossier requirement', type: 'text', width: 200, editable: false },
    { key: 'requiredDocument', label: 'Required document / record', type: 'text', width: 240, editable: false },
    { key: 'owner', label: 'Owner', type: 'text', width: 140, editable: false },
    { key: 'locationLink', label: 'Location / link', type: 'text', width: 140 },
    { key: 'linkedGate', label: 'Linked gate', type: 'text', width: 150, editable: false, gateLink: true },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 140 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: ASEAN_MAP_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
  fixedRows: [
    { requirement: 'Part I - Product Summary', requiredDocument: 'Product name, product type, intended use, presentation, responsible person', owner: 'Regulatory', linkedGate: '10_Dossier_Claims', notes: 'Use market-specific template where applicable' },
    { requirement: 'Product notification / acknowledgement', requiredDocument: 'Notification receipt or acknowledgement', owner: 'Regulatory', linkedGate: '10_Dossier_Claims', notes: 'Country-specific' },
    { requirement: 'NIB / company registration', requiredDocument: 'NIB, company registration or equivalent', owner: 'Regulatory', linkedGate: '10_Dossier_Claims', notes: 'Indonesia/market-specific where needed' },
    { requirement: 'Letter of Appointment / authorisation', requiredDocument: 'LoA, importer/distributor authorisation', owner: 'Regulatory / Commercial', linkedGate: '10_Dossier_Claims', notes: 'Required where distributor/agent acts for company' },
    { requirement: 'Ownership confirmation', requiredDocument: 'Brand/product ownership confirmation', owner: 'Regulatory / Legal', linkedGate: '10_Dossier_Claims', notes: 'Attach signed ownership/authority file' },
    { requirement: 'Formula / composition', requiredDocument: 'Full formula, INCI, % range, function and supplier', owner: 'R&I', linkedGate: '05_Formula_BOM_Costing', notes: 'Formula_BOM must be current' },
    { requirement: 'Manufacturing method', requiredDocument: 'Process flow, manufacturing instruction, batch record link', owner: 'Manufacturing / Quality', linkedGate: '11_Launch_SignOff', notes: 'Controlled manufacturing version' },
    { requirement: 'GMP evidence', requiredDocument: 'GMP certificate, site evidence, manufacturer qualification', owner: 'Quality', linkedGate: '11_Launch_SignOff', notes: 'Link site qualification' },
    { requirement: 'Safety assessment / CPSR', requiredDocument: 'Safety assessment and toxicological review', owner: 'Safety / Regulatory', linkedGate: '07_Maternal_Baby_Safety', notes: 'Use Formulation_Safety' },
    { requirement: 'Raw material documentation', requiredDocument: 'SDS, CoA, TDS/spec, allergens, impurities, heavy metals', owner: 'R&I / Procurement', linkedGate: '04_Ingredient_Screening', notes: 'Use Supplier_RM_Evidence' },
    { requirement: 'Stability and compatibility', requiredDocument: 'Accelerated/real-time stability, pack compatibility', owner: 'Quality / R&I', linkedGate: '09_Stability_Release', notes: 'Attach protocol and report' },
    { requirement: 'Micro / PET / preservative efficacy', requiredDocument: 'Micro specs, PET/challenge, preservation rationale', owner: 'Quality', linkedGate: '08_Testing_Validation', notes: 'Required for aqueous/preserved products' },
    { requirement: 'Packaging and artwork', requiredDocument: 'Label, carton, component specs and artwork approval', owner: 'Packaging / Regulatory', linkedGate: '06_Packaging_Artwork', notes: 'Country-specific label checks' },
    { requirement: 'Claim substantiation', requiredDocument: 'Claim matrix, clinical/literature/internal evidence', owner: 'Marketing / Regulatory / R&I', linkedGate: '03_Concept_Claims', notes: 'Do not approve unsupported claims' },
    { requirement: 'Adverse event / post-market system', requiredDocument: 'Complaint, AE, PV/PMS and CAPA pathway', owner: 'Quality / PV-PMS', linkedGate: '12_PostMarket_Improve', notes: 'Must be live after launch' },
  ],
};

// Round 4 question 30(d), 2026-08-29: "Approval for Release and actual external
// publication are separate events. 'Approved for Release' means AUTHORISED for
// use." Until now the app had only the first — a Published Information row
// reaching a released workflow state was the whole record, so nothing said whether
// anything had actually gone out, where, or when it came down again.
//
// Seven fields, transcribed. Free-form (`mode: 'register'`) because a claim may be
// published many times across channels and markets, and a product may legitimately
// never publish anything.
//
// `claimId` rather than wording, per 19(g)'s list — the artwork/label claim list
// and this record are the two the app did not have at all.
const publicationRecord: RegisterConfig = {
  key: 'publicationRecord',
  title: 'Publication / Deployment Record',
  // No workbook tab: this control comes from question 30(d). Borrows the sheet its
  // subject belongs to, as `regulatoryChecklistStatus` does.
  sheetName: 'Published_Info_Approval',
  description:
    'What actually went out, and when. Separate from "Approved for Release", which only means authorised for use. For printed packaging the equivalent event is Release to Print.',
  mode: 'register',
  gate: '10/11',
  columns: [
    { key: 'claimId', label: 'Claim ID', type: 'claimRef', width: 200 },
    // Question 17(a): one row is ONE event of a channel — print release and market deployment are separate rows. Release to Print belongs to the
    // Packaging/label channel alone (publicationRecordProblems). [ASSUMPTION: R6-Q25]
    { key: 'event', label: 'Event', type: 'select', width: 170, options: [...PUBLICATION_EVENTS] },
    { key: 'publicationDate', label: 'Actual date of the event', type: 'date', width: 170, requiredWhen: { column: 'event', values: PUBLICATION_EVENTS_PUTTING_OUT } },
    { key: 'channel', label: 'Channel', type: 'select', width: 180, options: [...PUBLICATION_CHANNELS] },
    { key: 'market', label: 'Market', type: 'market', width: 140 },
    { key: 'reference', label: 'URL, file or artwork reference', type: 'text', width: 220 },
    { key: 'publishedVersion', label: 'Published version', type: 'text', width: 150 },
    { key: 'responsible', label: 'Person responsible', type: 'user', width: 150 },
    { key: 'withdrawalDate', label: 'Withdrawal / supersession date', type: 'date', width: 180, requiredWhen: { column: 'event', values: PUBLICATION_EVENTS_TAKING_DOWN } },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 200 },
  ],
};

// Rule E2 — the temporary per-market record for markets with no built-in profile.
// Six columns, all named by E2 — CONFIRMED by Round 4 question 35(c), 2026-08-24,
// which also adds that where N/A is used the rationale AND an authorised reviewer
// must be recorded.
//
// Status and Regulatory approval originally reused vocabularies the app already
// had (WorkStatus and the market-track approval scale) rather than inventing two
// more. Question 35(a) rejected that reuse and supplied both lists, built
// 2026-08-29 as CHECKLIST_WORK_STATUSES and REGULATORY_APPROVAL_STATUSES — the
// two are genuinely different questions (how far the paperwork has got, and what
// the authority said), and collapsing them onto one scale had made "Approved"
// mean either.
//
// 35(b) is the `otherMarketName` column: a market entered as "Other - specify"
// must also record the actual country or jurisdiction, and until it is named and
// the dossier type identified the record is incomplete and blocks Gate 10.
const regulatoryChecklistStatus: RegisterConfig = {
  key: 'regulatoryChecklistStatus',
  title: 'Regulatory Checklist Status (per market)',
  sheetName: 'PIF_Checklist_ASEAN',
  description:
    'One row per dossier component of each market the project is pursued in, ASEAN markets included (rules E2 and R5 question 20). Regulatory may point at an approved external checklist here; Gate 10 will not pass while such a market has no row, or has a row that is incomplete. The ASEAN PIF checklist is shared evidence and does not replace a market\'s own rows. The authority\'s own notification or authorisation is recorded here at Gate 11, after the internal decision; one that is required and not yet made holds Gate 11.',
  mode: 'register',
  listColumns: ['market', 'externalAuthorisation', 'regulatoryApproval'],
  // Gate 10 settles the dossier and the internal decision; Gate 11 owns the authority's own notification, because that is made AFTER the internal
  // approval and before launch (found walking a project to Gate 11: with the whole register closed at Gate 10, a required notification could never be
  // recorded as made). The columns say which gate enters them below. [ASSUMPTION: R6-Q54]
  gate: '10/11',
  columns: [
    // Round 5 question 20: "Allow several dossier/compliance components per market, each with a component/dossier type, version and unique ID;
    // assess all applicable components. Keep one derived market summary." So a market has one row per component (the generated ID is the
    // row's own), every one of them is assessed, and the market's regulatory status on the tracking card is derived from them
    // (utils/marketDossier.ts) — there is no second approval field to contradict them. Every market of the project, ASEAN ones included,
    // needs its own country-specific conclusion: the ASEAN PIF checklist is shared evidence, not that conclusion. [ASSUMPTION: R6-Q28]
    { key: 'componentId', label: 'Component ID', type: 'text', width: 110 },
    { key: 'market', label: 'Applicable market', type: 'market', width: 140 },
    // The market's own dossier type, from its Regulatory market profile while that profile names one (SW-59); typed otherwise.
    { key: 'dossierType', label: 'Required dossier type', type: 'text', width: 200, inheritFromMarketProfile: 'dossierType' },
    // The component this row assesses (a product compliance record, an AICIS status, a labelling and claim review, a Product Master File...).
    { key: 'component', label: 'Dossier component', type: 'text', width: 200 },
    { key: 'componentVersion', label: 'Component version', type: 'text', width: 130 },
    { key: 'owner', label: 'Owner', type: 'user', width: 140 },
    { key: 'checklistLink', label: 'Checklist or evidence link', type: 'text', width: 200 },
    // 35(b): only meaningful when `market` is the catch-all option, but present
    // on every row — a column that appears and disappears is harder to reason
    // about than one that is simply empty where it does not apply.
    { key: 'otherMarketName', label: 'Actual country / jurisdiction', type: 'text', width: 190 },
    { key: 'status', label: 'Status', type: 'select', width: 160, options: [...CHECKLIST_WORK_STATUSES] },
    { key: 'regulatoryApproval', label: 'Regulatory approval', type: 'select', width: 180, options: [...REGULATORY_APPROVAL_STATUSES] },
    // Round 5 question 20: an approval with conditions is documented, says when its conditions must be met, and is carried by a controlled action.
    { key: 'approvalConditions', label: 'Conditions of the approval', type: 'textarea', width: 240, requiredWhen: { column: 'regulatoryApproval', values: [REGULATORY_APPROVAL_WITH_CONDITIONS] }, shownWhen: { column: 'regulatoryApproval', values: [REGULATORY_APPROVAL_WITH_CONDITIONS] } },
    { key: 'conditionTiming', label: 'Conditions must be met', type: 'select', width: 200, options: [...CONDITION_TIMING_OPTIONS], requiredWhen: { column: 'regulatoryApproval', values: [REGULATORY_APPROVAL_WITH_CONDITIONS] }, shownWhen: { column: 'regulatoryApproval', values: [REGULATORY_APPROVAL_WITH_CONDITIONS] } },
    { key: 'conditionActionId', label: 'Controlled action carrying the conditions', type: 'nextActionRef', width: 220, requiredWhen: { column: 'regulatoryApproval', values: [REGULATORY_APPROVAL_WITH_CONDITIONS] }, shownWhen: { column: 'regulatoryApproval', values: [REGULATORY_APPROVAL_WITH_CONDITIONS] } },
    // "Where N/A is used, the rationale and authorised reviewer must also be
    // recorded" (35(c)) — one pair covering both N/A values above, because the
    // reviewer authorising an N/A is authorising the row, not one of its columns.
    { key: 'naRationale', label: 'N/A rationale', type: 'textarea', width: 220 },
    { key: 'naReviewer', label: 'N/A authorised by', type: 'user', width: 150 },
    // Kept apart from the approval above: the authority's own notification or authorisation, with its own evidence.
    { key: 'externalAuthorisation', label: 'External notification / authorisation', type: 'select', width: 220, options: [...EXTERNAL_AUTHORISATION_OPTIONS] },
    { key: 'externalEvidenceLink', label: 'External evidence link', type: 'text', width: 200, shownWhen: { column: 'externalAuthorisation', values: [EXTERNAL_NOTIFIED, EXTERNAL_AUTHORISED] } },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ].map((c) => ({ ...c, gate: c.key === 'externalAuthorisation' || c.key === 'externalEvidenceLink' || c.key === 'notes' ? '11' : '10' })) as RegisterColumn[],
  drawerSections: [
    { title: 'Component', columns: ['componentId', 'market', 'dossierType', 'component', 'componentVersion', 'owner', 'checklistLink', 'otherMarketName'] },
    { title: 'Internal regulatory decision', columns: ['status', 'regulatoryApproval', 'approvalConditions', 'conditionTiming', 'conditionActionId', 'naRationale', 'naReviewer'] },
    { title: 'External notification / authorisation', columns: ['externalAuthorisation', 'externalEvidenceLink'] },
    { title: 'Notes', columns: ['notes'] },
  ],
};

const pifChecklistAsean: RegisterConfig = {
  key: 'pifChecklistAsean',
  title: 'ASEAN PIF Checklist (Closure)',
  sheetName: 'PIF_Checklist_ASEAN',
  description: 'Detailed checklist for PIF closure. It should point to source evidence tabs rather than repeat their content.',
  mode: 'fixed',
  gate: '10',
  columns: [
    { key: 'pifId', label: 'PIF ID', type: 'text', width: 80, editable: false },
    { key: 'pifSection', label: 'PIF section', type: 'text', width: 160, editable: false },
    { key: 'requirement', label: 'Requirement', type: 'text', width: 240, editable: false },
    { key: 'owner', label: 'Owner', type: 'text', width: 150, editable: false },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 140 },
    { key: 'gate', label: 'Gate', type: 'text', width: 80, editable: false },
    { key: 'reviewer', label: 'Reviewer', type: 'user', width: 130 },
    { key: 'closureDate', label: 'Closure date', type: 'date', width: 130 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
  fixedRows: [
    { pifId: 'PIF-01', pifSection: 'Product summary', requirement: 'Product name, type, presentation, intended use, markets', owner: 'Regulatory', gate: '10' },
    { pifId: 'PIF-02', pifSection: 'Formula', requirement: 'Full composition, INCI, function, concentration/range', owner: 'R&I / Regulatory', gate: '05/10' },
    { pifId: 'PIF-03', pifSection: 'Safety assessment', requirement: 'Formulation safety assessment and final sign-off', owner: 'Safety / Regulatory', gate: '07/10' },
    { pifId: 'PIF-04', pifSection: 'Raw materials', requirement: 'SDS, CoA, TDS/spec, allergen, impurity evidence', owner: 'R&I / Procurement', gate: '04/10' },
    { pifId: 'PIF-05', pifSection: 'Manufacturing', requirement: 'GMP evidence, manufacturing method, batch record link', owner: 'Quality / Manufacturing', gate: '11' },
    { pifId: 'PIF-06', pifSection: 'Stability', requirement: 'Stability/compatibility reports and release conclusion', owner: 'Quality', gate: '09/10' },
    { pifId: 'PIF-07', pifSection: 'Micro/PET', requirement: 'Micro limits, challenge/PET, preservation rationale', owner: 'Quality', gate: '08/10' },
    { pifId: 'PIF-08', pifSection: 'Packaging/artwork', requirement: 'Label/artwork, component specs, warnings and directions', owner: 'Packaging / Regulatory', gate: '06/10' },
    { pifId: 'PIF-09', pifSection: 'Claims', requirement: 'Claim wording, evidence and limitations', owner: 'Claims / Regulatory', gate: '03/10' },
    { pifId: 'PIF-10', pifSection: 'Post-market', requirement: 'Complaint/AE/CAPA process and live owner', owner: 'Quality / PV-PMS', gate: '12' },
  ],
};

const pifEvidenceExport: RegisterConfig = {
  key: 'pifEvidenceExport',
  title: 'PIF Evidence Export',
  sheetName: 'PIF_Evidence_Export',
  description: 'Use this as the export pack when reports, claims or safety/performance evidence are moved into the product PIF / Product Master File.',
  mode: 'register',
  gate: '10/11',
  columns: [
    { key: 'productSku', label: 'Product/SKU', type: 'text', width: 150 },
    { key: 'market', label: 'Market', type: 'market', width: 110 },
    { key: 'pifSection', label: 'PIF section', type: 'text', width: 140 },
    { key: 'evidenceItem', label: 'Evidence item', type: 'text', width: 160 },
    { key: 'sourceTemplate', label: 'Source template', type: 'text', width: 140 },
    { key: 'sourceEvidenceLink', label: 'Source evidence link', type: 'text', width: 150 },
    { key: 'pifFolderLink', label: 'PIF folder link', type: 'text', width: 140 },
    { key: 'versionDate', label: 'Version / date', type: 'text', width: 110 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
};

const skuClaimsPifRegister: RegisterConfig = {
  key: 'skuClaimsPifRegister',
  title: 'SKU Claims / PIF Register',
  sheetName: 'SKU_Claims_PIF_Register',
  description: 'Register each SKU-level claim and the PIF evidence that supports it. No claim is external until evidence and wording are approved.',
  mode: 'register',
  gate: '03/10',
  columns: [
    // Generated (AUTO_ROW_IDS): a decision's stamps (revision, wording, formula) are carried over by this id (Round 5 question 17(b)).
    { key: 'useId', label: 'Claim-use ID', type: 'text', width: 100 },
    { key: 'productSku', label: 'Product/SKU', type: 'text', width: 140 },
    { key: 'market', label: 'Market', type: 'market', width: 110 },
    // 2026-08-11: this register records where a claim is USED (SKU x market x
    // channel). What the claim IS — its wording, category and risk — belongs to
    // the claim itself, so the row points at one instead of restating it.
    { key: 'claimId', label: 'Claim ID (Claim -> Evidence Traceability)', type: 'claimRef', width: 220 },
    // Round 4 question 19(c) (SME rule audit D, 2026-10-04): the claim-use row
    // inherits, read-only, category · risk · master wording · current revision ·
    // evidence status. Only the first two were inherited; the wording was retyped.
    { key: 'claimWording', label: 'Master wording', type: 'textarea', width: 180, inheritFromClaim: 'approvedWording' },
    { key: 'claimCategory', label: 'Claim category', type: 'select', width: 200, options: CLAIM_CATEGORY_OPTIONS, inheritFromClaim: true },
    { key: 'claimRisk', label: 'Claim risk', type: 'select', width: 150, options: CLAIM_RISK_OPTIONS, inheritFromClaim: true },
    { key: 'claimRevision', label: 'Current revision', type: 'text', width: 100, inheritFromClaim: 'revision' },
    { key: 'claimEvidenceStatus', label: 'Evidence status', type: 'text', width: 130, inheritFromClaim: 'status' },
    // B7's "intended channel" and "Regulatory review required Y/N" — the two of
    // its nine attributes that had no home. Both belong to the USE of a claim
    // rather than the claim itself: the same wording is held to a different
    // standard on-pack than in a social caption, and review may be required for
    // one market/channel and not another.
    // A picked channel since 2026-11-23 (Round 5 question 17(a)): the use is matched to a channel by name, so it cannot be free text. One row
    // per claim x SKU x market x channel; required once a decision approves the use.
    { key: 'intendedChannel', label: 'Intended channel', type: 'select', width: 190, options: [...PUBLICATION_CHANNELS], requiredWhen: { column: 'claimUseDecision', values: CLAIM_USE_APPROVING } },
    { key: 'regulatoryReviewRequired', label: 'Regulatory review required', type: 'select', width: 150, options: YNNA },
    // Round 5 question 17(b): "'Complete' is a work status, not approval." The decision is its own field; artwork and publication read it and the
    // matching revision, so a Complete row alone authorises nothing (claimUseBlocker). A blank decision is Pending. [ASSUMPTION: R6-Q25]
    { key: 'claimUseDecision', label: 'Claim-use decision', type: 'select', width: 190, options: [...CLAIM_USE_DECISIONS] },
    { key: 'useDecisionDate', label: 'Decision date', type: 'date', width: 130, requiredWhen: { column: 'claimUseDecision', values: CLAIM_USE_DECIDED } },
    // What the decision stands on, written by the server when a decision is recorded and never typed: the claim's revision and wording as they
    // were, and the formula the product was on.
    { key: 'approvedRevision', label: 'Approved claim revision', type: 'text', width: 120, editable: false },
    { key: 'approvedWording', label: 'Approved wording', type: 'textarea', width: 200, editable: false },
    { key: 'decisionFormulaVersion', label: 'Formula version', type: 'text', width: 110, editable: false },
    // "Technical/Regulatory approvals as required": only the signed-in person may record themselves, and only the holder of the function on this
    // project (Regulatory Claims / Technical Claims, named when the project is created) — enforced by the API.
    { key: 'useRegulatoryApprover', label: 'Regulatory approval by', type: 'user', width: 150, selfAttest: true, accountableFunctions: ['regulatory-claims'] },
    { key: 'useTechnicalApprover', label: 'Technical approval by', type: 'user', width: 150, selfAttest: true, accountableFunctions: ['technical-claims'] },
    // "Conditions must be met for the intended use": an Approved with Conditions decision names its conditions, and authorises the use only once
    // they are confirmed met.
    { key: 'useConditions', label: 'Conditions', type: 'textarea', width: 200, requiredWhen: { column: 'claimUseDecision', values: ['Approved with Conditions'] } },
    { key: 'conditionsMet', label: 'Conditions met', type: 'select', width: 110, options: ['Y', 'N'] },
    { key: 'useReviewDate', label: 'Review date', type: 'date', width: 120, requiredWhen: { column: 'claimUseDecision', values: CLAIM_USE_APPROVING } },
    { key: 'evidenceType', label: 'Evidence type', type: 'text', width: 130 },
    { key: 'evidenceSource', label: 'Evidence source', type: 'text', width: 140 },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 130 },
    // Question 17(b)'s "restrictions".
    { key: 'approvedLimitation', label: 'Approved limitation / restrictions', type: 'text', width: 160 },
    { key: 'pifLink', label: 'PIF link', type: 'text', width: 120 },
    // A WORK status ("Complete" is not approval, question 17(b)); the decision above is what authorises the use.
    { key: 'status', label: 'Work status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
};

const pifEvidenceClosure: RegisterConfig = {
  key: 'pifEvidenceClosure',
  title: 'PIF Evidence Closure (Workflow)',
  sheetName: 'PIF_Evidence_Closure',
  description: 'Workflow control sheet for moving MBc360 evidence into the PIF / Product Master File.',
  mode: 'fixed',
  gate: '10/11',
  columns: [
    { key: 'trigger', label: 'Trigger', type: 'text', width: 190, editable: false },
    { key: 'requiredAction', label: 'Required action', type: 'text', width: 240, editable: false, sheetRefs: true, inReference: true },
    { key: 'personInCharge', label: 'Person in charge', type: 'text', width: 160, editable: false },
    { key: 'supportingTemplate', label: 'Supporting template / sheet', type: 'text', width: 180, editable: false, sheetRefs: true },
    { key: 'linkedGate', label: 'Linked gate', type: 'text', width: 90, editable: false, gateLink: true },
    { key: 'blocksExternalUse', label: 'Blocks external use until closed?', type: 'select', width: 90, options: ['Y', 'N', 'N/A', 'Conditional'], editable: false },
    { key: 'closureEvidence', label: 'Closure evidence', type: 'text', width: 150 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
  fixedRows: [
    { trigger: 'New product launch or new market', requiredAction: 'Open PIF_Evidence_Export; confirm mandatory sections and attachments', personInCharge: 'Regulatory / PIF owner', supportingTemplate: 'PIF_Checklist_ASEAN; PIF_Evidence_Export', linkedGate: '10/11', blocksExternalUse: 'Y' },
    { trigger: 'In-market catch-up review', requiredAction: 'Attach current claims, safety and performance reports to each SKU PIF', personInCharge: 'Regulatory / Project owner', supportingTemplate: 'PIF_Evidence_Export', linkedGate: '10/12', blocksExternalUse: 'Y' },
    { trigger: 'New or changed claim', requiredAction: 'Add claim to SKU_Claims_PIF_Register and attach support', personInCharge: 'Regulatory / Claims owner', supportingTemplate: 'SKU_Claims_PIF_Register', linkedGate: '03/10', blocksExternalUse: 'Y' },
    { trigger: 'New test report', requiredAction: 'Index report and attach to PIF if required', personInCharge: 'R&I / Quality', supportingTemplate: 'Test_Report_Index', linkedGate: '08/10', blocksExternalUse: 'Y' },
    { trigger: 'Formula/supplier/fragrance/pH/process/artwork change', requiredAction: 'Assess evidence validity and update linked PIF records', personInCharge: 'R&I / Regulatory / QA', supportingTemplate: 'Change_Control_Comm', linkedGate: 'ALL', blocksExternalUse: 'Y' },
    { trigger: 'Distributor/pharmacy/HCP question', requiredAction: 'Answer only from approved PMF/PIF evidence and wording', personInCharge: 'Regulatory / Scientific Review', supportingTemplate: 'HCP_Test_Report_Pack', linkedGate: '10/11', blocksExternalUse: 'Y' },
    { trigger: 'Updated public information', requiredAction: 'Check publication approval and attach final record', personInCharge: 'Content owner / Regulatory', supportingTemplate: 'Published_Info_Approval', linkedGate: '10/11', blocksExternalUse: 'Y' },
  ],
};

export const publicationRules: RegisterConfig = {
  key: 'publicationRules',
  title: 'Publication Rules',
  sheetName: 'Published_Info_Approval',
  description: 'Reference rules applied by the register below.',
  mode: 'fixed',
  gate: '10/11',
  columns: [
    { key: 'rule', label: 'Publication rule', type: 'text', width: 200, editable: false },
    { key: 'requirement', label: 'Requirement', type: 'text', width: 500, editable: false },
  ],
  fixedRows: [
    { rule: 'What may be published', requirement: 'Only approved wording, terminology, claim category, evidence level, limitation, applicable SKU/market/version and final public link.' },
    { rule: 'What must not be published', requirement: 'Draft data, unsupported superlatives, unreviewed translations, therapeutic implications, raw report excerpts without approved interpretation, confidential formula details or claims without PMF/PIF support.' },
    { rule: 'Minimum sign-off', requirement: 'Content owner, technical/safety reviewer where technical claims are made, regulatory/claims reviewer, quality where safety/release/PIF is affected, brand owner and final approver where required.' },
  ],
};

export const publishedInfoApproval: RegisterConfig = {
  key: 'publishedInfoApproval',
  approvalRoute: 'Its own 12-state approval workflow with Technical and Regulatory reviewers (F11)',
  title: 'Publication Approval Register',
  sheetName: 'Published_Info_Approval',
  description:
    'Mandatory approval workflow (confirmed rules C6 / F11) for ANY information intended for public release — websites, social media, brochures, catalogues, presentations, distributor/pharmacy & HCP documents, training, advertisements, AI-generated content, label/artwork text and external technical summaries. No public information may be released until the workflow reaches "Approved for Release". Acceptable terminology comes from the controlled Claims Library (maintained by Technical + Regulatory — content pending, F11/§B). If "Claim ID" is filled in, that claim must be \'Supported\' in Claim -> Evidence Traceability before this row can reach a released state (Gate 3 rule: "a claim may remain under development, but unsupported wording must not be marked as approved" — hard-blocked, 2026-07-27). Rule D2, enforced 2026-08-12: every row stating a product benefit, safety, efficacy, performance or suitability point MUST link a Claim ID — leaving it blank is only allowed for genuinely non-product corporate information, and then only by ticking "No product claim or technical statement", which records who declared it. Proposed channel wording may differ from the claim\'s master wording (there is no character-for-character lock), but a difference must be classified by an authorised reviewer before release, and a material change requires a new or revised claim record rather than a re-worded row.',
  mode: 'register',
  gate: '10/11',
  drawerSections: [
    { title: 'What is being published', hint: 'Which item, where it goes and who reads it.', columns: ['productSku', 'market', 'materialType', 'channel', 'publishedItem', 'audience', 'claimCategory'] },
    {
      title: 'Claim and wording',
      hint: 'Link to the claim, then the wording as it will appear.',
      columns: ['noProductClaim', 'noProductClaimBy', 'noProductClaimConfirmedBy', 'noProductClaimConfirmedAt', 'claimId', 'masterWording', 'exactWording', 'wordingEquivalence', 'equivalenceConfirmedBy', 'equivalenceConfirmedDate'],
    },
    { title: 'Evidence and release', hint: 'What proves it, where it went live and when to look again.', columns: ['evidenceTypeRequired', 'evidenceLink', 'finalPublishedLink', 'expiryReviewDate', 'notes'] },
    // Round 5 question 26(d): what the owner did when a warning came up on released content. [ASSUMPTION: R6-Q34]
    { title: 'Validity review', hint: 'Record what was done when this content comes up for review, or its claim or wording is no longer valid.', columns: ['validityDisposition', 'validityReviewedDate', 'useRestriction'] },
    {
      title: 'Approval',
      rail: true,
      columns: ['workflowState', 'terminologyChecked', 'evidenceVerified', 'technicalReview', 'regulatoryReview', 'finalApproval', 'allowed', 'contentOwner', 'technicalReviewer', 'regulatoryReviewer', 'finalApprover', 'status', 'dateApproved'],
    },
  ],
  columns: [
    { key: 'recordId', label: 'Record ID', type: 'text', width: 90, unique: true },
    // F11: the workflow lifecycle state (drives release — see the violation check).
    { key: 'workflowState', label: 'Workflow state', type: 'select', width: 180, options: PUBLISHED_INFO_STATES },
    { key: 'productSku', label: 'Product/SKU', type: 'text', width: 140 },
    { key: 'materialType', label: 'Material type', type: 'text', width: 130 },
    // The company's channel list (Round 5 question 17(a)), so a claim-use decision can be matched to it by name.
    { key: 'channel', label: 'Channel', type: 'select', width: 190, options: [...PUBLICATION_CHANNELS] },
    { key: 'market', label: 'Market', type: 'market', width: 100 },
    { key: 'publishedItem', label: 'Published information item', type: 'text', width: 180 },
    { key: 'audience', label: 'Audience', type: 'text', width: 120 },
    { key: 'claimCategory', label: 'Claim / terminology category', type: 'text', width: 160 },
    // D2: "Every external product-benefit, safety, efficacy, performance or
    // suitability statement should be required to link to a Claim ID. Linkage
    // may remain optional ONLY for genuinely non-product corporate information
    // that contains no product claim or technical statement."
    //
    // Blank used to be the default AND the exemption, so any row escaped the
    // whole rule by leaving Claim ID empty (claimEvidence.ts read blank as
    // "makes no claim"). The exemption is now something a person asserts and
    // owns: unticked + no Claim ID blocks release. `noProductClaimBy` is filled
    // server-side from the session, never typed — the same reason
    // `reviewedWording` is derived rather than entered.
    //
    // Sits BEFORE Claim ID (2026-08-12, user-requested) because it is the prior
    // question: does this record make a product statement at all? Only if it does
    // is a Claim ID the next thing to fill in. The two are mutually exclusive and
    // guarded both ways — see `contradictoryClaimRows`.
    { key: 'noProductClaim', label: 'No product claim or technical statement', type: 'checkbox', width: 130 },
    { key: 'noProductClaimBy', label: 'Exemption declared by', type: 'user', width: 150, editable: false },
    // Round 4 question 30(e), 2026-08-29: "the content owner may PROPOSE 'No
    // product claim or technical statement'. The exemption must be CONFIRMED by a
    // Technical or Regulatory reviewer before release." Two people, two columns —
    // the proposer above and the confirmer here — because a single field cannot
    // record that anyone checked. Written server-side from the session, so it is
    // read-only here for the same reason `noProductClaimBy` is.
    { key: 'noProductClaimConfirmedBy', label: 'Exemption confirmed by', type: 'user', width: 160, editable: false },
    { key: 'noProductClaimConfirmedAt', label: 'Exemption confirmed', type: 'date', width: 140, editable: false },
    // Links this row to a specific row in Claim -> Evidence Traceability
    // (claimEvidenceTraceability.claimId) — hard-blocks release until that
    // claim's own status is 'Supported'.
    // `claimRef`, not `text`, since 2026-08-29. The bespoke PublishedInfoApprovalTable
    // has rendered a live claim picker here since 2026-08-11 (it special-cases the
    // column by KEY, so this type never reached the screen) — but question 19(g)
    // names this register as one of the seven that reference a Claim ID, and a
    // config that says "text" while the app shows a picker is a config nothing else
    // can trust. Found by a test counting the seven.
    { key: 'claimId', label: 'Claim ID (Claim -> Evidence Traceability)', type: 'claimRef', width: 150 },
    // D2's "master approved wording" — the linked claim's own approved text,
    // mirrored here so the record shows what the channel wording is being
    // compared against. Derived, never typed.
    { key: 'masterWording', label: 'Master approved wording (from claim)', type: 'textarea', width: 200, editable: false },
    // D2's "proposed channel wording". Keeps its original key so no existing
    // data moves; it is no longer locked to the claim's text (see D2: "do not
    // enforce an absolute character-for-character lock across every channel").
    { key: 'exactWording', label: 'Proposed wording as published', type: 'textarea', width: 220 },
    // D2's "comparison/review status" + "reviewer approval". A row whose
    // proposed wording differs from master cannot be released until an
    // authorised reviewer has recorded which kind of difference it is.
    { key: 'wordingEquivalence', label: 'Wording comparison', type: 'select', width: 200, options: [...WORDING_EQUIVALENCE_OPTIONS] },
    { key: 'equivalenceConfirmedBy', label: 'Equivalence confirmed by', type: 'user', width: 150, selfAttest: true },
    { key: 'equivalenceConfirmedDate', label: 'Equivalence confirmed date', type: 'date', width: 130 },
    { key: 'evidenceTypeRequired', label: 'Evidence type required', type: 'text', width: 150 },
    { key: 'evidenceLink', label: 'Evidence / PMF / PIF link', type: 'text', width: 150 },
    // C6/F11 workflow steps — all must be Y before final approval / release.
    { key: 'terminologyChecked', label: '1. Terminology / claims guidance checked', type: 'select', width: 130, options: YNNA },
    { key: 'evidenceVerified', label: '2. Evidence linked & verified', type: 'select', width: 120, options: YNNA },
    { key: 'technicalReview', label: '3. Technical review', type: 'select', width: 110, options: YNNA },
    { key: 'regulatoryReview', label: '4. Regulatory review (where applicable)', type: 'select', width: 130, options: YNNA },
    { key: 'finalApproval', label: '5. Final approval before publication', type: 'select', width: 120, options: YNNA },
    { key: 'allowed', label: 'Allowed?', type: 'select', width: 90, options: ['Yes', 'No', 'Conditional', 'N/A'] },
    // F11: the required reviewer roles per record.
    { key: 'contentOwner', label: 'Content owner / author', type: 'user', width: 150 },
    { key: 'technicalReviewer', label: 'Technical reviewer', type: 'user', width: 140 },
    { key: 'regulatoryReviewer', label: 'Regulatory reviewer', type: 'user', width: 140 },
    { key: 'finalApprover', label: 'Final authorised approver', type: 'text', width: 150 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: PUBLICATION_STATUS_OPTIONS },
    { key: 'dateApproved', label: 'Date approved', type: 'date', width: 120 },
    { key: 'expiryReviewDate', label: 'Expiry / review date', type: 'date', width: 120 },
    { key: 'validityDisposition', label: 'Validity review: what was decided', type: 'select', width: 190, options: [...VALIDITY_DISPOSITIONS] },
    { key: 'validityReviewedDate', label: 'Validity reviewed on', type: 'date', width: 150 },
    { key: 'useRestriction', label: 'Defined use restriction', type: 'text', width: 200 },
    { key: 'finalPublishedLink', label: 'Final published link', type: 'text', width: 150 },
    { key: 'notes', label: 'Closure / notes', type: 'textarea', width: 170 },
  ],
};

export const medicalSummary: RegisterConfig = {
  key: 'medicalSummary',
  title: 'Safety / Medical Summary',
  sheetName: 'Medical_Summary',
  description: 'Ready-to-answer HCP/distributor evidence pack. Use approved wording and links, not draft data.',
  mode: 'fixed',
  gate: '10',
  columns: [
    { key: 'summaryItem', label: 'Summary item', type: 'text', width: 190, editable: false },
    { key: 'approvedSummary', label: 'Approved summary', type: 'textarea', width: 240 },
    { key: 'evidenceSource', label: 'Evidence source', type: 'text', width: 190, editable: false, sheetRefs: true },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 140 },
    { key: 'owner', label: 'Owner', type: 'text', width: 140, editable: false },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
  fixedRows: [
    { summaryItem: 'Product identity and use', evidenceSource: 'Stage_Map / Formula_BOM', owner: 'Project owner' },
    { summaryItem: 'Formulation safety conclusion', evidenceSource: 'Formulation_Safety', owner: 'Safety' },
    { summaryItem: 'Pregnancy / breastfeeding position', evidenceSource: 'PB_Caution_Limits', owner: 'Safety / Regulatory' },
    { summaryItem: 'Fragrance/allergen position', evidenceSource: 'Fragrance_Safety', owner: 'Regulatory' },
    { summaryItem: 'Micro/stability/release position', evidenceSource: 'Micro_PET_Evidence; Stability_Release', owner: 'Quality' },
    { summaryItem: 'Adverse event / post-market pathway', evidenceSource: 'PostMarket_CAPA', owner: 'Quality / PV-PMS' },
  ],
};

// The second table of the workbook's Medical_Summary sheet ("READY-TO-ANSWER PACK", 8 blank rows there).
export const medicalReadyAnswerPack: RegisterConfig = {
  key: 'medicalReadyAnswerPack',
  title: 'Ready-to-Answer Pack',
  sheetName: 'Medical_Summary',
  description: 'Audience questions with approved answers. Use approved wording and links, not draft data.',
  mode: 'register',
  gate: '10',
  columns: [
    { key: 'audienceQuestion', label: 'Audience question', type: 'text', width: 200 },
    { key: 'approvedAnswer', label: 'Approved answer', type: 'textarea', width: 240 },
    { key: 'sourceEvidence', label: 'Source evidence', type: 'text', width: 180 },
    { key: 'approvedWordingLink', label: 'Approved wording link', type: 'text', width: 150 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
};

const hcpEfficacyAnswer: RegisterConfig = {
  key: 'hcpEfficacyAnswer',
  title: 'HCP / Distributor Efficacy Answer',
  sheetName: 'HCP_Efficacy_Answer',
  description: 'Generate answers only from approved evidence and approved wording. Keep raw reports in the evidence source tabs.',
  mode: 'register',
  gate: '10/11',
  columns: [
    { key: 'question', label: 'Question / objection', type: 'text', width: 180 },
    { key: 'approvedAnswer', label: 'Approved answer', type: 'textarea', width: 220 },
    { key: 'evidenceSource', label: 'Evidence source', type: 'text', width: 150 },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 130 },
    { key: 'approvedWordingLink', label: 'Approved wording link', type: 'text', width: 150 },
    { key: 'doNotSay', label: 'Do-not-say / limitation', type: 'textarea', width: 180 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 150 },
  ],
};

const hcpTestReportPack: RegisterConfig = {
  key: 'hcpTestReportPack',
  title: 'HCP Test Report Pack',
  sheetName: 'HCP_Test_Report_Pack',
  description: 'Compile approved test-report links and plain-English interpretations for HCP/distributor use.',
  mode: 'register',
  gate: '10/11',
  columns: [
    { key: 'packItem', label: 'Pack item', type: 'text', width: 150 },
    { key: 'claimSupported', label: 'Claim / question supported', type: 'text', width: 180 },
    { key: 'reportSource', label: 'Report / evidence source', type: 'text', width: 160 },
    { key: 'interpretation', label: 'Plain-English interpretation', type: 'textarea', width: 220 },
    { key: 'approvedLimitation', label: 'Approved limitation', type: 'text', width: 160 },
    { key: 'pifLink', label: 'PIF / PMF link', type: 'text', width: 130 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 150 },
  ],
};

// ---------------------------------------------------------------------------
// Category 6: Change Control Extras & Production Records
// ---------------------------------------------------------------------------

const batchFormulaTrace: RegisterConfig = {
  key: 'batchFormulaTrace',
  title: 'Batch Formula Trace',
  sheetName: 'Batch_Formula_Trace',
  description: 'Link production batch records, formula version and release evidence. Keep GMP records in the controlled GMP system.',
  mode: 'register',
  gate: '11',
  // The list shows the lot and, beside it, the duplicate flag, so a repeated trace row is seen without opening it (Round 5 question 39).
  listColumns: ['batchLot', 'possibleDuplicate', 'productSku'],
  columns: [
    // The workbook sheet has no row ID; Shipment Label & Batch Verification points at a trace row, so each one needs a name to be picked by [ASSUMPTION: R5-Q78].
    { key: 'traceId', label: 'Trace ID', type: 'text', width: 90, unique: true },
    { key: 'productSku', label: 'Product/SKU', type: 'text', width: 140 },
    { key: 'formulaVersion', label: 'Formula version', type: 'text', width: 110 },
    { key: 'batchLot', label: 'Batch / lot', type: 'text', width: 110 },
    // One bulk lot can be filled into several pack sizes / SKUs / allocations, so it is the lot together with the site and the product that tells two rows
    // apart (Round 5 question 39: "use lot + site/manufacturer + product/allocation context as needed"). [ASSUMPTION: R6-Q46]
    { key: 'manufacturingSite', label: 'Manufacturer / site', type: 'text', width: 140 },
    { key: 'manufacturingDate', label: 'Manufacturing date', type: 'date', width: 130 },
    { key: 'masterBomVersion', label: 'Master Formula_BOM version', type: 'text', width: 160 },
    { key: 'actualBatchRecordLink', label: 'Actual batch record link', type: 'text', width: 160 },
    { key: 'deviationCapaLink', label: 'Deviation / CAPA link', type: 'text', width: 150 },
    { key: 'coaReleaseLink', label: 'CoA / release link', type: 'text', width: 140 },
    { key: 'stabilitySampleLink', label: 'Stability sample link', type: 'text', width: 150 },
    { key: 'pifLink', label: 'PIF / PMF link', type: 'text', width: 120 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
    // A genuine duplicate — the same lot, site and product on more than one row — is flagged, never silently merged or refused (Round 5 question 39).
    { key: 'possibleDuplicate', label: 'Possible duplicate', type: 'text', width: 200, editable: false, computed: true },
  ],
};

const productFamilyRegister: RegisterConfig = {
  key: 'productFamilyRegister',
  title: 'Product Family & Version Register',
  sheetName: 'Product_Family_Register',
  description: 'One family = one consumer-facing product. Every formula change that manufacturing treats as a NEW product code is recorded here as a NEW VERSION of the SAME family, so Sales, Marketing, distributors and the market can see all versions of a product together.',
  mode: 'register',
  gate: '05/06',
  columns: [
    { key: 'familyName', label: 'Product Family Name', type: 'text', width: 160 },
    { key: 'familyCode', label: 'Family Code', type: 'text', width: 110 },
    { key: 'versionFormulaNo', label: 'Version / Formula No.', type: 'text', width: 140 },
    { key: 'manufacturingProductCode', label: 'Manufacturing Product Code', type: 'text', width: 160 },
    { key: 'formulaVersion', label: 'Formula version (Formula_BOM)', type: 'text', width: 170 },
    { key: 'effectiveDate', label: 'Effective date', type: 'date', width: 120 },
    { key: 'supersededDate', label: 'Superseded date', type: 'date', width: 120 },
    { key: 'currentMarketVersion', label: 'Current market version? (Y/N)', type: 'select', width: 130, options: ['Yes', 'No'] },
    { key: 'changeRegisterId', label: 'Change register ID', type: 'changeRef', width: 160 },
    { key: 'marketCommNeeded', label: 'Market communication needed?', type: 'select', width: 150, options: ['Yes', 'No', 'NA', 'To assess'] },
    { key: 'communicatedToMarket', label: 'Communicated to market? (Y/N)', type: 'select', width: 150, options: ['Yes', 'No', 'NA', 'In progress'] },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 170 },
  ],
};

const formulationChangeRegister: RegisterConfig = {
  key: 'formulationChangeRegister',
  approvalRoute: "The Final Approver's authenticated signature on each row",
  title: 'Formulation Change Register (Final Approver Controlled)',
  sheetName: 'Formulation_Change_Register',
  description: 'Every formulation change (preservative system, active up/down, any ingredient change) must be recorded here BEFORE implementation. Manufacturing treating a change as a new code does NOT remove the need to control and communicate it. Note: formula changes require ~6 months re-registration for Vietnam (VN) - the Final Approver must be involved for commercial implications.',
  mode: 'register',
  gate: '05/07/10',
  changeView: FORMULATION_CHANGE_VIEW,
  columns: [
    { key: 'changeId', label: 'Change ID', type: 'text', width: 100, unique: true },
    // Round 5 question 11: an FC- row is an ALIAS of the master Change Control record; this names it. Written by the server when a Major
    // formula version raises the change; a row with no master is an isolated FC row, which counts for nothing. [ASSUMPTION: R6-Q17]
    { key: 'masterChangeId', label: 'Master change (CHG)', type: 'text', width: 130, editable: false },
    { key: 'productFamilySku', label: 'Product Family / SKU', type: 'text', width: 150, editable: false },
    { key: 'requestedByNpd', label: 'Change requested by NPD team', type: 'user', width: 160, editable: false },
    { key: 'dateRequested', label: 'Date change requested by NPD', type: 'date', width: 120, editable: false },
    // The workbook's decision list. 'Approved' can only come from the signature at the end of the row (the server sets it on
    // signing and takes it back on withdrawal), so a typed name or a picked value never reads as an approval; the other three
    // are the Final Approver's own decision (2026-08-26 signature rule, 2026-10-16 restored list).
    { key: 'approvedByNp', label: 'Approved by Final Approver? (commercial)', type: 'select', width: 190, options: NP_APPROVAL_OPTIONS, defaultValue: NP_APPROVAL_PENDING, derivedFromSignature: 'npSignOff' },
    // Set from the signature (server-written), not typed.
    { key: 'npApprovalDate', label: 'Final Approver approval date', type: 'date', width: 130, editable: false, derivedFromSignature: 'npSignOff' },
    { key: 'changeTitle', label: 'Change title', type: 'text', width: 160, editable: false },
    { key: 'explanation', label: 'Explanation - exactly what changed', type: 'textarea', width: 220, editable: false },
    { key: 'reasons', label: 'Reasons', type: 'textarea', width: 180, editable: false },
    { key: 'changedBy', label: 'Changed by', type: 'user', width: 140, editable: false },
    { key: 'actionNpd', label: 'Action: NPD', type: 'text', width: 140 },
    {
      key: 'actionReg',
      label: 'Action: Reg - new registration/label? (Regulatory Affairs Manager)',
      type: 'select',
      width: 220,
      options: ['New registration + new label required', 'New label only', 'No change', 'To be assessed by Regulatory Affairs Manager'],
    },
    { key: 'actionManufacturing', label: 'Action: Manufacturing (inform only)', type: 'text', width: 160 },
    { key: 'actionMarketingSales', label: 'Action: Marketing & Sales (Final Approver decides)', type: 'text', width: 180 },
    { key: 'vnRegistrationRequired', label: 'New VN registration required? (~6 months)', type: 'select', width: 150, options: ['Yes', 'No', 'To assess'] },
    { key: 'marketCommRequired', label: 'Market communication required?', type: 'select', width: 140, options: ['Yes', 'No', 'NA', 'To assess'] },
    { key: 'communicatedToMarket', label: 'Communicated to market? (Y/N)', type: 'select', width: 140, editable: false, options: ['Yes', 'No', 'NA', 'In progress'] },
    { key: 'closed', label: 'Closed? (Y/N)', type: 'select', width: 100, options: ['Yes', 'No'], editable: false },
    // Computed from the row (utils/registerDerived.ts), as the workbook's formula does.
    { key: 'overallStatus', label: 'Overall status', type: 'text', width: 190, editable: false, computed: true },
    // Was a free-text name box until 2026-08-26. The Final Approver is the company's final commercial authority, which
    // made this the worst remaining place in the app to accept a typed name: anyone could enter it, and change it afterwards
    // with nothing recorded. Now the same act the phase block requires — authenticated identity, an authenticator code,
    // the signer's saved signature, role and timestamp captured by the server.
    //
    // Whether the approval belongs on THIS register at all, or is an authority exercised on the one Change Control log, is a
    // separate and still-open question [ASSUMPTION: R5-Q18] — the signature is right either way, so it is not waiting on
    // the answer. "NP" is whoever holds the Final Approver role (project owner, 2026-10-16), which is what
    // `signCapability` below is granted to.
    {
      key: 'npSignOff',
      label: 'Final Approver sign-off',
      type: 'signature',
      width: 190,
      signCapability: 'formulation-change|approve-commercial',
    },
    { key: 'communicationAcknowledgedBy', label: 'Communication acknowledged by (name / date)', type: 'text', width: 190, editable: false },
  ],
};

const changeTemplates: RegisterConfig = {
  key: 'changeTemplates',
  title: 'Change Templates / Forms',
  sheetName: 'Change_Templates',
  description: 'Copy the relevant section into a controlled form, email, approval workflow or ticket. Each completed form must link back to Change_Control_Comm.',
  mode: 'fixed',
  gate: 'ALL',
  columns: [
    { key: 'templateForm', label: 'Template / form', type: 'text', width: 180, editable: false },
    { key: 'useWhen', label: 'Use when', type: 'text', width: 220, editable: false },
    { key: 'requiredFields', label: 'Required fields', type: 'text', width: 260, editable: false },
    { key: 'approvalRecipients', label: 'Approval / recipients', type: 'text', width: 200, editable: false },
    { key: 'savedEvidence', label: 'Saved evidence', type: 'text', width: 200, editable: false, sheetRefs: true },
    { key: 'closureRule', label: 'Closure rule', type: 'text', width: 220, editable: false, sheetRefs: true },
    { key: 'linkedSheets', label: 'Linked sheets', type: 'text', width: 160, editable: false, sheetRefs: true },
    { key: 'status', label: 'Status (adopted?)', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
  ],
  fixedRows: [
    { templateForm: 'Change Request Form', useWhen: 'Any artwork, formula, label, claim, supplier, process or market change', requiredFields: 'Change ID; trigger; product/SKU; old version; new version; reason; risk level; owner; due date; affected areas', approvalRecipients: 'Project owner plus required technical/QA/regulatory approvers', savedEvidence: 'Completed request, log row, attachments', closureRule: 'Actions, approvals, communications and obsolete version control complete', linkedSheets: 'Change_Control_Comm' },
    { templateForm: 'Artwork Change Sign-off Form', useWhen: 'Artwork/label/carton/proof/pack copy change', requiredFields: 'Old proof; new proof; redline; affected markets/SKUs; label/PIF/claim impact', approvalRecipients: 'Artwork owner; Regulatory; QA; Marketing/Sales where customer-facing', savedEvidence: 'Redline, final PDF, approval trail, printer release email', closureRule: 'Only approved final artwork may be printed/released', linkedSheets: 'Artwork_Change_Control' },
    { templateForm: 'Formula Change Comparison Summary', useWhen: 'Formula, ingredient, supplier, pH, process, active, preservative or fragrance change', requiredFields: 'Old vs new formula; INCI impact; reason; safety/efficacy/regulatory/label/stability/cost impact', approvalRecipients: 'R&I, Quality, Regulatory, Scientific Review, Manufacturing, Sales/Marketing acknowledgement', savedEvidence: 'Formula comparison, updated Formula_BOM, evidence and sign-offs', closureRule: 'Summary sent to Sales/Marketing when commercial/customer-facing impact exists', linkedSheets: 'Formula_Change_Control' },
    { templateForm: 'Sales & Marketing Change Notification', useWhen: 'Formula, label, artwork, claims, sensory, benefit story or market wording changes', requiredFields: 'What changed; why; what remains unchanged; affected SKUs/markets; customer talking points; do/don\'t say', approvalRecipients: 'Project owner sends; Sales/Marketing acknowledges; Regulatory approves wording where claim-facing', savedEvidence: 'Email/Teams/deck link and acknowledgement record', closureRule: 'No closure until acknowledgement saved or N/A rationale approved', linkedSheets: 'Change_Control_Comm; Medical_Summary' },
    { templateForm: 'Closure Checklist', useWhen: 'Before change is marked closed', requiredFields: 'Actions done; sign-offs complete; comms complete; final version linked; obsolete versions archived; linked sheets updated', approvalRecipients: 'Change owner; QA/Document Control; Project owner', savedEvidence: 'Closed log row and closure note', closureRule: 'Closed date/closed by entered in Change_Control_Comm', linkedSheets: 'Change_Control_Comm' },
  ],
};

// Gate 2 "Approved development brief" (2026-08-09, SME Round 3 B4, option a).
// Modelled as a register rather than fields on the project, because the team
// asked for "a discrete controlled record or linked document, not merely an
// inference from completed checklists" — and because a register brings its own
// CRUD, gate lock and API route for free. `mode: 'register'` (not 'fixed') so
// the check on it cannot be vacuously satisfied by seeded rows: an untouched
// brief register is genuinely empty.
const developmentBrief: RegisterConfig = {
  key: 'developmentBrief',
  title: 'Development Brief',
  sheetName: 'Development_Brief',
  description:
    'The approved development brief as a controlled record. The four Phase 1 checklist sections contribute to the brief but do not substitute for formal brief approval.',
  mode: 'register',
  gate: '02',
  // No explicit reviewOwner — inherits dept-npd-frontend's group default
  // (Project Manager). Was REVIEW_SPECS.salesMarketing when this register
  // sat under Sales & Marketing/Nguyen; moved 2026-08-27, see the note on
  // dept-npd-frontend in registers.ts.
  columns: [
    { key: 'briefStatus', label: 'Brief status', type: 'select', width: 150, options: ['Draft', 'In Review', 'Approved', 'Superseded'] },
    { key: 'briefLink', label: 'Brief link', type: 'text', width: 200 },
    { key: 'briefVersion', label: 'Brief version', type: 'text', width: 110 },
    { key: 'briefOwner', label: 'Brief owner', type: 'user', width: 140 },
    // A date picker, and required once the brief is marked Approved — an approval with no date is not a record of one.
    { key: 'approvalDate', label: 'Approval date', type: 'date', width: 120, requiredWhen: { column: 'briefStatus', values: ['Approved'] } },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 200 },
  ],
};

// Gate 2 "Vulnerable-user flags" (2026-08-09, SME Round 3 B5, option b).
// The team rejected the previous behaviour outright: the item used to be
// satisfied as soon as the Target Users checklist had ANY selection, so a plain
// General adult product counted as "vulnerable users considered". They asked for
// "selecting a target user" and "explicitly recognising a vulnerable-use
// context" to stop being the same signal — and for a general-adult project to
// still have to record "No vulnerable-user group identified" rather than
// passing by default.
const vulnerableUserAssessment: RegisterConfig = {
  key: 'vulnerableUserAssessment',
  title: 'Vulnerable-User Assessment',
  sheetName: 'Vulnerable_User_Assessment',
  description:
    'Explicit recognition of whether this product touches a vulnerable-use group. A general-adult product must still record "No vulnerable-user group identified".',
  mode: 'register',
  // SME Round 3 B5 puts the vulnerable-user flags at Gate 2. Gate 12 only reads which groups the product serves, for post-market surveillance.
  gate: '02',
  referenceGates: '12',
  // No explicit reviewOwner — inherits dept-npd-frontend's group default
  // (Project Manager). Was REVIEW_SPECS.quality (Sankar) when this register
  // briefly sat under Production Support; moved 2026-08-27, see the note on
  // dept-npd-frontend in registers.ts.
  columns: [
    {
      key: 'vulnerableGroup',
      label: 'Vulnerable group',
      type: 'select',
      width: 200,
      // Transcribed from B5's own list, plus the explicit "none" value the team
      // asked for so an absence is recorded rather than inferred from silence.
      options: [
        'No vulnerable-user group identified',
        'Pregnancy',
        'Breastfeeding',
        'Postpartum',
        'Infant 0+',
        'Young child',
        'Sensitive or compromised skin',
        'Oncology or medically vulnerable support context',
        'Renal or other health-related support context',
        'Other population identified by Safety or Regulatory',
      ],
    },
    { key: 'safetyPathway', label: 'Applicable safety pathway', type: 'text', width: 190 },
    { key: 'responsibleReviewer', label: 'Responsible reviewer', type: 'user', width: 160 },
    { key: 'additionalAssessments', label: 'Additional assessments required', type: 'textarea', width: 230 },
  ],
};

// The workbook's "Linked MBc360 gate / sheet" values of GMP_Links, written with the app's own gate and page names.
export const GMP_LINKED_GATE_SHEETS = [
  'Gate 10 / Gate 11 / PIF',
  'Formula BOM / Gate 11',
  'Gate 11',
  'Batch Formula Trace',
  'Microbiology & PET Evidence / Stability, Compatibility & Release Evidence',
  'Stability, Compatibility & Release Evidence / PIF Evidence Export',
  'Post-Market / CAPA / Change Control',
] as const;

const gmpLinks: RegisterConfig = {
  key: 'gmpLinks',
  title: 'GMP Links',
  sheetName: 'GMP_Links',
  description: 'Controlled GMP records remain in the GMP manufacturing system. MBc360 records links, status and traceability only.',
  mode: 'register',
  gate: '11',
  columns: [
    { key: 'productSku', label: 'Product/SKU', type: 'text', width: 130 },
    { key: 'market', label: 'Market', type: 'market', width: 100 },
    { key: 'manufacturingSite', label: 'Manufacturing site', type: 'text', width: 130 },
    { key: 'gmpSystemRef', label: 'GMP system reference', type: 'text', width: 150 },
    { key: 'gmpFileType', label: 'GMP file type', type: 'text', width: 150 },
    { key: 'gmpFileName', label: 'GMP file / document name', type: 'text', width: 160 },
    { key: 'gmpOwnerSystem', label: 'GMP owner / system', type: 'text', width: 150 },
    { key: 'link', label: 'Link / location', type: 'text', width: 140 },
    { key: 'versionDate', label: 'Version / batch / date', type: 'text', width: 140 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: PUBLICATION_STATUS_OPTIONS },
    { key: 'linkedGateSheet', label: 'Linked MBc360 gate / sheet', type: 'select', width: 150, options: GMP_LINKED_GATE_SHEETS },
    { key: 'notes', label: 'Notes / action', type: 'textarea', width: 170 },
  ],
};

// ---------------------------------------------------------------------------
// Category 7: Marketing & Development Records
// ---------------------------------------------------------------------------

const campaignsSocialMedia: RegisterConfig = {
  key: 'campaignsSocialMedia',
  title: 'Social Media & Marketing Campaign Register',
  sheetName: 'Campaigns_Social_Media',
  description: 'Declare every social media post and marketing campaign here (links are enough). Where a campaign references a formula/label/pack change, link the Change ID so external messaging stays aligned with what has actually been approved and communicated to the market.',
  mode: 'register',
  gate: '03/11',
  columns: [
    { key: 'campaignPostId', label: 'Campaign / Post ID', type: 'text', width: 120, unique: true },
    { key: 'productFamilySku', label: 'Product Family / SKU', type: 'text', width: 150 },
    {
      key: 'channel',
      label: 'Channel / platform',
      type: 'select',
      width: 150,
      options: ['Facebook', 'Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Website', 'Email/EDM', 'Distributor material', 'In-store', 'Other'],
    },
    { key: 'title', label: 'Campaign / post title', type: 'text', width: 160 },
    { key: 'objective', label: 'Objective / message', type: 'text', width: 170 },
    { key: 'link', label: 'Link (URL / asset)', type: 'text', width: 150 },
    { key: 'startDate', label: 'Start date', type: 'date', width: 110 },
    { key: 'endDate', label: 'End date', type: 'date', width: 110 },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'linkedChangeId', label: 'Linked Change ID', type: 'changeRef', width: 160 },
    { key: 'claimsApproved', label: 'Claims approved? (Reg)', type: 'select', width: 130, options: ['Yes', 'No', 'Pending', 'NA'] },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: ['Planned', 'Live', 'Paused', 'Completed', 'Cancelled'] },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 160 },
  ],
};

export const productDevelopmentProfile: RegisterConfig = {
  key: 'productDevelopmentProfile',
  closureTitle: 'Product Development Report',
  title: 'Product / Project Identification',
  sheetName: 'Product_Development_Report',
  description: 'Identification of the product and the development effort.',
  mode: 'fixed',
  gate: '04/05/08',
  columns: [
    { key: 'field', label: 'Field', type: 'text', width: 200, editable: false },
    { key: 'value', label: 'Value', type: 'text', width: 260 },
  ],
  // The ten fields of the workbook's Product / Project Identification block, in its order. Which of them the page fills from
  // the project and which it asks for is the page's business (ProductDevelopmentReport.tsx); the rows themselves are all here.
  fixedRows: [
    { field: 'Product / SKU' },
    { field: 'Project ID' },
    { field: 'NPD lead (formulator)' },
    { field: 'Project owner' },
    { field: 'Competitor benchmarks', value: 'e.g. Massata, Kangaroo Mommy' },
    { field: 'Product Family' },
    { field: 'Formula version (current)' },
    { field: 'Target markets' },
    { field: 'Report date' },
    { field: 'Overall status' },
  ],
};

export const productDevelopmentIterations: RegisterConfig = {
  key: 'productDevelopmentIterations',
  closedWith: 'productDevelopmentProfile',
  title: 'Development Iteration Log',
  sheetName: 'Product_Development_Report',
  description: 'Each improved formula version and the driving feedback, benchmark or decision behind it.',
  mode: 'register',
  gate: '04/05/08',
  columns: [
    { key: 'iterationNo', label: 'Iteration #', type: 'text', width: 90 },
    { key: 'date', label: 'Date', type: 'date', width: 110 },
    { key: 'formulaVersion', label: 'Formula version', type: 'text', width: 110 },
    { key: 'whatChanged', label: 'What changed (formula / process)', type: 'textarea', width: 200 },
    { key: 'reasonTrigger', label: 'Reason / trigger (feedback source)', type: 'text', width: 180 },
    { key: 'feedbackRef', label: 'Feedback ref', type: 'text', width: 140 },
    { key: 'resultObservation', label: 'Result / observation', type: 'textarea', width: 180 },
    { key: 'decision', label: 'Decision', type: 'select', width: 190, options: ['Iterate again', 'Adopt this version', 'Reject', 'Hold for testing', 'Escalate to Final Approver'] },
    { key: 'nextAction', label: 'Next action', type: 'text', width: 150 },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'linkedChangeId', label: 'Linked Change ID', type: 'changeRef', width: 160 },
    // Round 5 question 32: an evaluation sample made under a change record that is not approved yet is shown as an unapproved trial; it cannot be adopted.
    { key: 'trialMark', label: 'Trial status', type: 'text', width: 220, editable: false, computed: true },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: ['Open', 'In progress', 'Superseded', 'Adopted', 'On hold', 'Closed'] },
  ],
};

export const productDevelopmentFeedback: RegisterConfig = {
  key: 'productDevelopmentFeedback',
  closedWith: 'productDevelopmentProfile',
  title: 'Team Feedback & Competitor Benchmark Notes',
  sheetName: 'Product_Development_Report',
  description: 'Feedback and competitor benchmarking notes that feed the development iteration log.',
  mode: 'register',
  gate: '04/05/08',
  columns: [
    { key: 'date', label: 'Date', type: 'date', width: 110 },
    { key: 'source', label: 'Source (name / dept / market)', type: 'text', width: 170 },
    { key: 'feedbackNote', label: 'Feedback / benchmark note', type: 'textarea', width: 220 },
    { key: 'competitor', label: 'Competitor (if any)', type: 'text', width: 140 },
    { key: 'ourPosition', label: 'Our position vs competitor', type: 'text', width: 170 },
    { key: 'actionTaken', label: 'Action taken / planned', type: 'text', width: 170 },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: ['Open', 'In progress', 'Actioned', 'Closed'] },
  ],
};

// ---------------------------------------------------------------------------
// Formulation_Safety (special composite page — profile + ingredient matrix + sign-off)
// ---------------------------------------------------------------------------

export const formulationSafetyProfile: RegisterConfig = {
  key: 'formulationSafetyProfile',
  title: 'Product Safety Profile',
  sheetName: 'Formulation_Safety',
  description: 'Pulls ingredient, exposure and use-context basics that drive the safety matrix below.',
  mode: 'fixed',
  gate: '07/10',
  columns: [
    { key: 'field', label: 'Field', type: 'text', width: 200, editable: false },
    { key: 'value', label: 'Value', type: 'text', width: 220 },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 160 },
    { key: 'owner', label: 'Owner', type: 'text', width: 150, editable: false },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 200 },
  ],
  fixedRows: [
    { field: 'Product/SKU', owner: 'Project owner' },
    { field: 'Formula version', owner: 'R&I', notes: 'Must match Formula_BOM.' },
    { field: 'Target user / restriction', value: 'Pregnancy / breastfeeding / baby-contact as applicable', owner: 'Marketing + Safety' },
    { field: 'Use area and leave-on/rinse-off', owner: 'R&I / Regulatory' },
  ],
};

export const formulationSafetyMatrix: RegisterConfig = {
  key: 'formulationSafetyMatrix',
  title: 'Ingredient-Level Safety Matrix',
  sheetName: 'Formulation_Safety',
  description: 'One row per ingredient — mirrors Formula_BOM with prohibited/caution match, irritation and allergen evidence.',
  mode: 'register',
  gate: '07/10',
  columns: [
    // [ASSUMPTION: R5-Q64] Added 2026-10-09: `uncoveredFormulaLines` has always tried
    // rmCode before INCI, but this register had no such column, so only the INCI
    // join ever ran and two materials sharing an INCI name matched the same row.
    // The matrix follows the Formula BOM (utils/safetyMatrixSync.ts): the identity columns come from the BOM line and the two matches are
    // computed from the ingredient, as in the workbook's formulas. None of them is entered.
    { key: 'line', label: 'Line', type: 'text', width: 70, editable: false },
    { key: 'rmCode', label: 'RM code', type: 'text', width: 110, editable: false },
    { key: 'inciName', label: 'Ingredient / INCI', type: 'text', width: 160, editable: false },
    { key: 'percentWw', label: '% w/w', type: 'number', width: 80, editable: false },
    { key: 'functionRole', label: 'Function', type: 'text', width: 130, editable: false },
    { key: 'supplier', label: 'Supplier', type: 'text', width: 130, editable: false },
    // The workbook's COUNTIF columns: how many watch-list entries the ingredient matches (a number, 0 = none).
    { key: 'prohibitedMatch', label: 'Prohibited match', type: 'number', width: 130, editable: false },
    { key: 'pbCautionMatch', label: 'PB caution match', type: 'number', width: 130, editable: false },
    { key: 'exposureRationale', label: 'Exposure / MoS rationale', type: 'textarea', width: 180 },
    { key: 'irritationSensitisation', label: 'Irritation / sensitisation', type: 'text', width: 150 },
    { key: 'allergenIfra', label: 'Allergen / IFRA', type: 'text', width: 130 },
    { key: 'impurityProof', label: 'Impurity / heavy metal proof', type: 'text', width: 170 },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 130 },
    // Round 4 question 23(b), 2026-08-29: "At Gate 7, every ingredient in the final
    // formula must have a safety disposition. Low-risk excipients do not each need
    // a lengthy monograph." The four routes below are the answer's own list, and
    // they are what makes that second sentence true — an excipient can be covered
    // by a group assessment or an accepted regulatory conclusion instead of its own
    // write-up, and the row still SHOWS it was covered, which is the requirement.
    //
    // Blank is "not covered": `safetyMatrixCoversFormula` reads this column, not
    // the free-text `safetyDecision` beside it, precisely because a free-text cell
    // cannot distinguish a considered disposition from a stray note.
    { key: 'coverageRoute', label: 'Coverage route', type: 'select', width: 220, options: [...SAFETY_COVERAGE_ROUTES] },
    // "Every formula line must show it has been covered and LINKED to the relevant
    // assessment." For the individual route that link is this row's own evidence;
    // for the other three it names the group, the existing approved assessment or
    // the regulatory conclusion being relied on, which `evidenceLink` cannot hold
    // because it is a URL field and the reference is often a document id.
    { key: 'coverageReference', label: 'Assessment referenced', type: 'text', width: 200 },
    // The workbook computes this from the two counts ("Needs Review" / "No listed match"). Here the app writes those two when nobody has
    // concluded (utils/safetyMatrixSync.ts) and a person's conclusion stands. "Needs Review" is waiting, not a conclusion. [ASSUMPTION: R5-Q75]
    { key: 'safetyDecision', label: 'Safety decision', type: 'select', options: SAFETY_MATRIX_DECISION_OPTIONS, machineValues: SAFETY_MATRIX_MACHINE_DECISIONS, width: 160 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 170 },
  ],
};

// Rule E1 — the distinct safety-finding control. Free-form (`mode: 'register'`)
// because a project may legitimately have no critical safety finding at all; the
// confirmation that someone LOOKED is the Final Safety Sign-off, per E1's "not
// solely".
// Question 33(e): closing a High or Critical finding needs the six facts, so each is marked required (and refused on
// save) once the row is Closed or Superseded AND graded High or Critical. Medium and Low are not asked.
// Round 5 question 3 (2026-11-05) then separated the two: a SUPERSEDED High or Critical finding is not asked for the closure
// package ("Use a supersession date rather than falsely recording hazard closure") but for a supersession record of its own.
const CLOSED_HIGH = {
  column: 'findingStatus',
  values: ['Closed'],
  and: { column: 'severity', values: ['High', 'Critical'] },
} as const;
const SUPERSEDED_HIGH = {
  column: 'findingStatus',
  values: ['Superseded'],
  and: { column: 'severity', values: ['High', 'Critical'] },
} as const;
// The safety reviewer's conclusion is asked of both: the reason or conclusion at closure, the reason for the replacement at supersession.
const CONCLUDED_HIGH = {
  column: 'findingStatus',
  values: ['Closed', 'Superseded'],
  and: { column: 'severity', values: ['High', 'Critical'] },
} as const;

export const criticalSafetyFindings: RegisterConfig = {
  key: 'criticalSafetyFindings',
  title: 'Critical Safety Findings',
  sheetName: 'Formulation_Safety',
  description:
    'One row per safety finding raised in the review (rule E1). Gate 7 cannot pass while a High or Critical finding is open; no findings is a valid answer.',
  mode: 'register',
  gate: '07',
  // A finding is open, closed or superseded, and each of those is a different record: the drawer is split the same way, and a field that cannot apply to the
  // row's status stays out of sight (it still shows when it already holds a value).
  drawerTabs: true,
  listColumns: ['severity', 'findingStatus', 'supersededBy'],
  drawerSections: [
    { title: 'Finding', columns: ['findingId', 'criticalFinding', 'findingDescription', 'affectedContext', 'severity', 'findingStatus', 'owner'] },
    { title: 'Action', columns: ['requiredAction', 'linkedNextActionId'] },
    { title: 'Closure', columns: ['safetyReviewerConclusion', 'evidenceLink', 'verification', 'verifier', 'closureDate'] },
    { title: 'Supersession', columns: ['supersededBy', 'replaces', 'supersessionDate', 'supersessionLink', 'supersessionActions', 'supersessionAuthorisedBy', 'supersessionVerifiedBy'] },
  ],
  columns: [
    // E1's own first field, verbatim as a two-value list rather than a checkbox:
    // an unticked box cannot be told apart from "nobody has judged this yet",
    // which is the state that has to block.
    // The row's own identifier, so another finding can point at it (a Superseded finding names its replacement).
    { key: 'findingId', label: 'Finding ID', type: 'text', width: 100, unique: true },
    { key: 'criticalFinding', label: 'Critical safety finding identified', type: 'select', width: 170, options: ['Yes', 'No'] },
    { key: 'findingDescription', label: 'Finding description', type: 'textarea', width: 240 },
    { key: 'affectedContext', label: 'Affected ingredient / formula / use context', type: 'textarea', width: 220 },
    { key: 'severity', label: 'Severity', type: 'select', width: 110, options: SAFETY_FINDING_SEVERITY_OPTIONS },
    // E1 said "Required action" and, unlike D3, did NOT say a controlled Next
    // Action must be used — so this stayed free text rather than borrowing D3's
    // picker, flagged as a difference worth confirming.
    //
    // ✅ Round 4 question 33(c) (2026-08-24) says the bar IS the same: "A controlled
    // Next Action is required for Critical findings · High findings · Medium
    // findings requiring corrective activity. **Free text may describe the action
    // but must not replace the controlled action record.**"
    //
    // Both columns therefore stay — the sentence explicitly permits the free text,
    // it just refuses to let it stand alone. The picker is what Gate 7 reads.
    { key: 'requiredAction', label: 'Required action (description)', type: 'textarea', width: 200 },
    { key: 'linkedNextActionId', label: 'Linked Next Action', type: 'nextActionRef', width: 200, requiredWhen: CLOSED_HIGH },
    { key: 'owner', label: 'Owner', type: 'user', width: 140 },
    { key: 'findingStatus', label: 'Status', type: 'select', width: 110, options: SAFETY_FINDING_STATUS_OPTIONS },
    // A superseded finding is one a LATER assessment replaced, so it has to say which one (project owner, 2026-10-13).
    // Picked from this register's own Finding IDs rather than typed, so a typo cannot point at nothing. The team's answer (Round 5
    // question 3(b)) requires a valid replacement Finding ID and forbids circular chains.
    // [ASSUMPTION: R5-Q12] (answered 2026-11-05; the tag stays because the sweep wants every defined question referenced)
    {
      key: 'supersededBy',
      label: 'Superseded by',
      type: 'rowRef',
      refRegister: 'criticalSafetyFindings',
      refColumn: 'findingId',
      width: 150,
      requiredWhen: { column: 'findingStatus', values: ['Superseded'] },
      shownWhen: { column: 'findingStatus', values: ['Superseded'] },
    },
    // The other direction, for reading only: which findings point at THIS one as their replacement. Never stored — it is
    // worked out from the other rows' "Superseded by" (see `findingsReplacedBy`), so it cannot disagree with them.
    { key: 'replaces', label: 'Replaces', type: 'text', width: 130, editable: false, shownWhen: { column: 'replaces' } },
    { key: 'safetyReviewerConclusion', label: 'Safety reviewer conclusion', type: 'textarea', width: 220, requiredWhen: CONCLUDED_HIGH, shownWhen: { column: 'findingStatus', values: ['Closed', 'Superseded'] } },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 150, requiredWhen: CLOSED_HIGH, shownWhen: { column: 'findingStatus', values: ['Closed'] }, },
    // The other three things question 33(e) lists for closing a High or Critical finding: "Verification · Verifier
    // · Closure date". They had no columns, so the rule checked only three of the six and said so on the readiness
    // item. Added 2026-10-13 — they are NOT required of every row (only a High or Critical finding that is closed
    // needs them, which `requiredWhen` cannot express because it ignores severity), so the rule engine reads them,
    // not the table's required mark.
    { key: 'verification', label: 'Verification', type: 'textarea', width: 220, requiredWhen: CLOSED_HIGH, shownWhen: { column: 'findingStatus', values: ['Closed'] }, },
    { key: 'verifier', label: 'Verifier', type: 'user', width: 150, selfAttest: true, requiredWhen: CLOSED_HIGH, shownWhen: { column: 'findingStatus', values: ['Closed'] }, },
    { key: 'closureDate', label: 'Closure date', type: 'date', width: 130, requiredWhen: CLOSED_HIGH, shownWhen: { column: 'findingStatus', values: ['Closed'] }, },
    // The supersession record of a High or Critical finding (Round 5 question 3(b)): a replacement Finding ID (above), the safety
    // reviewer's reason (the conclusion column), the date of supersession, the link to the replacement assessment/evidence, the
    // confirmation about each outstanding action, and who authorised and who verified it. The date is NOT the closure date: the hazard
    // is not recorded as closed. Required only of High and Critical, so, like the closure facts, the rule engine reads them.
    { key: 'supersessionDate', label: 'Date of supersession', type: 'date', width: 130, requiredWhen: SUPERSEDED_HIGH, shownWhen: { column: 'findingStatus', values: ['Superseded'] }, },
    { key: 'supersessionLink', label: 'Link to replacement assessment / evidence', type: 'text', width: 190, requiredWhen: SUPERSEDED_HIGH, shownWhen: { column: 'findingStatus', values: ['Superseded'] }, },
    { key: 'supersessionActions', label: 'Outstanding actions', type: 'select', width: 190, options: SUPERSESSION_ACTION_OPTIONS, requiredWhen: SUPERSEDED_HIGH, shownWhen: { column: 'findingStatus', values: ['Superseded'] }, },
    { key: 'supersessionAuthorisedBy', label: 'Supersession authorised by', type: 'user', width: 160, selfAttest: true, requiredWhen: SUPERSEDED_HIGH, shownWhen: { column: 'findingStatus', values: ['Superseded'] }, },
    { key: 'supersessionVerifiedBy', label: 'Supersession verified by', type: 'user', width: 160, selfAttest: true, requiredWhen: SUPERSEDED_HIGH, shownWhen: { column: 'findingStatus', values: ['Superseded'] }, },
  ],
};

export const formulationSafetyFinalSignOff: RegisterConfig = {
  key: FINAL_SAFETY_REGISTER,
  title: 'Final Safety Sign-off',
  sheetName: 'Formulation_Safety',
  mode: 'fixed',
  gate: '07/10',
  columns: [
    { key: 'safetyQuestion', label: 'Safety question / gate', type: 'text', width: 200, editable: false },
    { key: 'acceptanceRequirement', label: 'Acceptance requirement', type: 'text', width: 260, editable: false, sheetRefs: true },
    { key: 'requiredEvidence', label: 'Required evidence', type: 'text', width: 200, editable: false, sheetRefs: true },
    { key: 'evidenceLink', label: 'Evidence link', type: 'text', width: 140 },
    // Not Applicable counts for one row only — the pregnancy / breastfeeding assessment on a
    // product with no maternal target user (Round 3 E1). Recorded on any other
    // row it does not satisfy Gate 7 (see `finalSafetySignOffComplete`).
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'owner', label: 'Owner', type: 'text', width: 150, editable: false },
    { key: 'decisionDate', label: 'Decision date', type: 'date', width: 130 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 170 },
  ],
  fixedRows: [
    { safetyQuestion: 'Formula identity locked', acceptanceRequirement: 'Current formula version and Formula_BOM match', requiredEvidence: 'Formula_BOM / batch formula / version record', owner: 'R&I' },
    { safetyQuestion: 'Toxicology / safety assessment', acceptanceRequirement: 'Safety assessment or CPSR-style rationale covers all ingredients', requiredEvidence: 'Safety assessment link', owner: 'Safety / Regulatory' },
    { safetyQuestion: FINAL_SAFETY_PREGNANCY_ROW, acceptanceRequirement: 'PB caution table reviewed and risks addressed', requiredEvidence: 'PB_Caution_Limits + rationale link', owner: 'Safety' },
    { safetyQuestion: 'Baby-contact / nipple-use assessment', acceptanceRequirement: 'Use area, transfer risk and warnings assessed where applicable', requiredEvidence: 'Use scenario / safety rationale', owner: 'Safety / Regulatory' },
    { safetyQuestion: 'Preservation / microbiology', acceptanceRequirement: 'Micro/PET evidence supports formula and pack', requiredEvidence: 'Micro_PET_Evidence / report link', owner: 'Quality' },
    { safetyQuestion: 'Impurities / heavy metals', acceptanceRequirement: 'Supplier CoA or finished test confirms limits', requiredEvidence: 'Supplier_RM_Evidence / report link', owner: 'Quality' },
    { safetyQuestion: 'Fragrance / allergen', acceptanceRequirement: 'IFRA, allergen and PB caution review complete', requiredEvidence: 'Fragrance_Safety link', owner: 'Regulatory / R&I' },
    { safetyQuestion: 'Stability / compatibility', acceptanceRequirement: 'Formula remains safe and in specification across shelf life', requiredEvidence: 'Stability_Release link', owner: 'Quality' },
    { safetyQuestion: 'Label warnings / directions', acceptanceRequirement: 'Safety restrictions transferred to artwork/public wording', requiredEvidence: 'Packaging_Specs_Artwork / Published_Info_Approval', owner: 'Regulatory' },
    { safetyQuestion: 'Final safety release', acceptanceRequirement: 'All safety gaps closed or formally risk-accepted', requiredEvidence: 'Final sign-off link', owner: 'Accountable approver' },
  ],
};

// ---------------------------------------------------------------------------
// Released Label Control (new in V18) — workbook tab Lily-Released_Label_Ctrl.
// Three blocks share one sheet, mirroring the Formulation_Safety composite.
// ---------------------------------------------------------------------------

const RELEASED_LABEL_OWNER = REVIEW_SPECS.releasedLabel;

export const releasedLabelRegister: RegisterConfig = {
  key: 'releasedLabelRegister',
  title: 'Released Label vs Current Artwork Register',
  sheetName: 'Released_Label_Ctrl',
  workbookTab: 'Lily-Released_Label_Ctrl',
  description: 'Separate control project for label/artwork changes. Record what has changed or will change (incl. LEMC serum cartoon), current vs new label, market-release status, 3D asset status, platform rollout with stock confirmation, and per-shipment label + batch verification. No silent label changes - use Artwork_Change_Control for the formal change record.',
  mode: 'register',
  gate: '06/11',
  reviewOwner: RELEASED_LABEL_OWNER,
  columns: [
    { key: 'recordId', label: 'Record ID', type: 'text', width: 100, unique: true },
    { key: 'productSku', label: 'Product / SKU', type: 'text', width: 150 },
    { key: 'productCode', label: 'Product code', type: 'text', width: 110 },
    { key: 'changeType', label: 'Change type', type: 'text', width: 130 },
    { key: 'whatChanged', label: 'What has changed / will change', type: 'textarea', width: 220 },
    { key: 'currentLabelVersion', label: 'Current label version', type: 'text', width: 130 },
    { key: 'currentArtworkFile', label: 'Current artwork file', type: 'text', width: 150 },
    { key: 'newLabelVersion', label: 'New label version', type: 'text', width: 130 },
    { key: 'newArtworkFile', label: 'New artwork file', type: 'text', width: 150 },
    // Round 5 question 29: which approved artwork record this label releases, and on which formula version. Gate 11 compares them with the approval.
    { key: 'approvedArtworkId', label: 'Approved artwork record', type: 'rowRef', refRegister: 'packagingSpecsArtwork', refColumn: 'artworkId', width: 170, gate: '11' },
    { key: 'formulaVersion', label: 'Formula version', type: 'text', width: 110, gate: '11' },
    // "A Yes and actual market-release date are recorded after deployment, not required before first-launch authorisation." Gate 11 never reads them;
    // the two go together once deployed.
    { key: 'newLabelReleased', label: 'New label released to market?', type: 'select', width: 120, options: YNNA_LABEL, help: 'Choose Y only once the label is on sale. From then on this row is a controlled baseline: changing it needs an open Artwork or Packaging change.' },
    { key: 'marketReleaseDate', label: 'Market release date', type: 'date', width: 130, requiredWhen: { column: 'newLabelReleased', values: ['Yes'] } },
    { key: 'marketsAffected', label: 'Markets affected', type: 'markets', width: 190 },
    { key: 'assetExists', label: '3D asset exists?', type: 'select', width: 110, options: YNNA_LABEL },
    { key: 'assetLink', label: '3D asset link', type: 'text', width: 130 },
    // The reference is the master Change Control record (Round 5 question 38(a)), not the name of one of the five triggers; one label may implement several
    // changes and one change may touch several labels, so several can be linked (the first is the primary one), and Gate 11 checks every one of them
    // [ASSUMPTION: R6-Q45].
    { key: 'artworkChangeRef', label: 'Artwork Change Control ref', type: 'changeRef', multiple: true, width: 200 },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: LABEL_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes / action', type: 'textarea', width: 200 },
  ],
};

export const labelPlatformRollout: RegisterConfig = {
  key: 'labelPlatformRollout',
  title: 'Platform / Channel Rollout & Stock Confirmation',
  sheetName: 'Released_Label_Ctrl',
  workbookTab: 'Lily-Released_Label_Ctrl',
  description: 'Update every platform only when correct new-label stock is available (Digital / Platforms).',
  mode: 'register',
  gate: '06/11',
  reviewOwner: RELEASED_LABEL_OWNER,
  columns: [
    { key: 'rolloutId', label: 'Rollout ID', type: 'text', width: 100, unique: true },
    // Block A is the Released Label Register; its rows are identified by Record ID.
    { key: 'linkedRecordId', label: 'Linked Released Label ID', type: 'rowRef', refRegister: 'releasedLabelRegister', refColumn: 'recordId', width: 150 },
    { key: 'productSku', label: 'Product / SKU', type: 'text', width: 150 },
    { key: 'platform', label: 'Platform / channel', type: 'text', width: 140 },
    { key: 'platformUrl', label: 'Platform URL / location', type: 'text', width: 160 },
    { key: 'currentImage', label: 'Current image on platform', type: 'text', width: 160 },
    { key: 'correctArtwork', label: 'Correct new artwork file', type: 'text', width: 160 },
    { key: 'stockAvailable', label: 'New-label stock available?', type: 'select', width: 120, options: YNNA_LABEL },
    { key: 'stockConfirmedBy', label: 'Stock confirmed by', type: 'user', width: 140 },
    { key: 'oldImageRemoved', label: 'Old image removed?', type: 'select', width: 110, options: YNNA_LABEL },
    { key: 'imageUpdated', label: 'Image updated on platform?', type: 'select', width: 120, options: YNNA_LABEL },
    { key: 'dateUpdated', label: 'Date updated', type: 'date', width: 120 },
    { key: 'verifiedBy', label: 'Verified by', type: 'user', width: 130 },
    { key: 'screenshotLink', label: 'Screenshot / evidence link', type: 'text', width: 160 },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: LABEL_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
    { key: 'followUpDate', label: 'Follow-up date', type: 'date', width: 120 },
  ],
};

export const labelShipmentVerification: RegisterConfig = {
  key: 'labelShipmentVerification',
  title: 'Shipment Label & Batch Verification',
  sheetName: 'Released_Label_Ctrl',
  workbookTab: 'Lily-Released_Label_Ctrl',
  description: 'Every shipment out must record exact batch details and the exact label artwork version.',
  mode: 'register',
  gate: '06/11',
  reviewOwner: RELEASED_LABEL_OWNER,
  columns: [
    { key: 'shipmentId', label: 'Shipment ID', type: 'text', width: 100, unique: true },
    // Block A is the Released Label Register; its rows are identified by Record ID.
    { key: 'linkedRecordId', label: 'Linked Released Label ID', type: 'rowRef', refRegister: 'releasedLabelRegister', refColumn: 'recordId', width: 150 },
    { key: 'productSku', label: 'Product / SKU', type: 'text', width: 150 },
    { key: 'destination', label: 'Destination / customer / market', type: 'text', width: 180 },
    { key: 'shipDate', label: 'Ship date', type: 'date', width: 120 },
    { key: 'batchNo', label: 'Batch / lot no.', type: 'text', width: 120 },
    { key: 'batchRecordLink', label: 'Batch record link', type: 'text', width: 140 },
    { key: 'labelVersionShipped', label: 'Label artwork version shipped', type: 'text', width: 160 },
    { key: 'labelFileLink', label: 'Label artwork file / proof link', type: 'text', width: 170 },
    { key: 'artworkMatches', label: 'Artwork matches current released label?', type: 'select', width: 130, options: YNNA_LABEL },
    { key: 'batchMatches', label: 'Batch details match physical stock?', type: 'select', width: 130, options: YNNA_LABEL },
    { key: 'verifiedBy', label: 'Verified by', type: 'user', width: 130 },
    // The pick is the generated Trace ID, shown with the lot, product, formula version and date so the verifier can recognise it; one lot may be used across
    // pack sizes / SKUs / allocations, so the lot alone never identifies a row (Round 5 question 39). [ASSUMPTION: R6-Q46]
    {
      key: 'batchTraceRef',
      label: 'Batch Formula Trace ref',
      type: 'rowRef',
      refRegister: 'batchFormulaTrace',
      refColumn: 'traceId',
      refLabelColumns: [
        { key: 'batchLot', prefix: 'batch ' },
        { key: 'productSku' },
        { key: 'formulaVersion', prefix: 'formula ' },
        { key: 'manufacturingDate' },
      ],
      width: 220,
    },
    { key: 'photoLink', label: 'Photo / evidence link', type: 'text', width: 150 },
    { key: 'owner', label: 'Owner', type: 'user', width: 120 },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: LABEL_STATUS_OPTIONS },
    { key: 'holdRelease', label: 'Hold / release', type: 'text', width: 120 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
};

// ---------------------------------------------------------------------------
// System reference sheets (front-matter + feedback) — new in V18.
// ---------------------------------------------------------------------------

const templateIndex: RegisterConfig = {
  key: 'templateIndex',
  title: 'Evidence Template Index',
  sheetName: 'Template_Index',
  description: 'Map of every evidence template: concept, tab, what it captures, when, gate and owner.',
  mode: 'fixed',
  // System reference sheet — no per-project person to assign (matches the
  // dept-system nav group, which likewise has no review owner).
  columns: [
    { key: 'concept', label: 'Evidence concept', type: 'text', width: 160, editable: false },
    { key: 'templateTab', label: 'Template tab', type: 'text', width: 180, editable: false, sheetRefs: true },
    { key: 'captured', label: 'Evidence captured', type: 'text', width: 240, editable: false },
    { key: 'whenToComplete', label: 'When to complete', type: 'text', width: 180, editable: false },
    { key: 'gate', label: 'Gate', type: 'text', width: 90, editable: false },
    { key: 'owner', label: 'Owner', type: 'text', width: 160, editable: false },
    { key: 'status', label: 'Status', type: 'select', width: 130, options: SHEET_STATUS_OPTIONS },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 220, editable: false, sheetRefs: true },
  ],
  fixedRows: [
    { concept: '1. Commercial costing', templateTab: 'Formula_BOM', captured: 'Formula composition, ingredient cost, evidence links', whenToComplete: 'Complete once per formula version', gate: '05', owner: 'R&I / Finance', notes: 'Feeds Costing_Calc and Formulation_Safety' },
    { concept: '1. Commercial costing', templateTab: 'Packaging_BOM', captured: 'Packaging components, pack cost, spec/artwork links', whenToComplete: 'Complete once per SKU/pack', gate: '06', owner: 'Packaging / Finance', notes: 'Feeds Costing_Calc' },
    { concept: '1. Commercial costing', templateTab: 'Costing_Calc', captured: 'COGS, margin and forecast assumptions', whenToComplete: 'Complete once per SKU scenario', gate: '05', owner: 'Finance / Project owner', notes: 'Inputs only; formulas calculate outputs' },
    { concept: '2. Ingredient evidence', templateTab: 'Supplier_RM_Evidence', captured: 'SDS, CoA, TDS, allergens, origin, impurities', whenToComplete: 'Complete per raw material', gate: '04', owner: 'Procurement / R&I / Quality', notes: 'Links into safety and PIF' },
    { concept: '2. Ingredient evidence', templateTab: 'Prohibited_Ingredients', captured: 'Absence/review evidence for prohibited watch-list', whenToComplete: 'Complete per formula', gate: '07', owner: 'Regulatory', notes: 'Formula match formulas flag possible matches' },
    { concept: '2. Ingredient evidence', templateTab: 'PB_Caution_Limits', captured: 'Pregnancy/breastfeeding caution-limit logic', whenToComplete: 'Complete per formula', gate: '07', owner: 'Safety / Regulatory', notes: 'Use for maternal positioning' },
    { concept: '2. Ingredient evidence', templateTab: 'Ingredient_Substitution', captured: 'Substitution decision and evidence when a material is changed', whenToComplete: 'Use when triggered', gate: '04/07', owner: 'R&I', notes: 'Avoids repeating change-control details' },
    { concept: '3. Product safety', templateTab: 'Formulation_Safety', captured: 'Full formula-level safety matrix and final sign-off', whenToComplete: 'Complete per formula version', gate: '07/10', owner: 'Safety / Regulatory', notes: 'Primary safety evidence tab' },
    { concept: '3. Product safety', templateTab: 'Fragrance_Safety', captured: 'IFRA, allergen, PBW caution and fragrance evidence', whenToComplete: 'Complete where fragranced', gate: '07', owner: 'R&I / Regulatory', notes: 'Feeds artwork and PIF' },
    { concept: '4. Packaging / artwork', templateTab: 'Packaging_Specs_Artwork', captured: 'Component specs, label checks and artwork approval evidence', whenToComplete: 'Complete per SKU/market', gate: '06/10/11', owner: 'Packaging / Regulatory', notes: 'Development evidence, not change log' },
    { concept: '5. Quality testing', templateTab: 'Micro_PET_Evidence', captured: 'Micro, PET/challenge and preservative rationale', whenToComplete: 'Complete where relevant', gate: '08', owner: 'Quality', notes: 'Feeds PIF and release' },
    { concept: '5. Quality testing', templateTab: 'Stability_Release', captured: 'Stability, compatibility and release decision evidence', whenToComplete: 'Complete per formula/pack', gate: '09/11', owner: 'Quality', notes: 'Report links only' },
    { concept: '5. Quality testing', templateTab: 'Eye_Safety_Evidence', captured: 'Eye irritation/safe-zone evidence', whenToComplete: 'Complete where eye-contact risk or claim', gate: '07/08', owner: 'Safety / Quality', notes: 'Separate from broader formulation safety' },
    { concept: '6. Efficacy / claims', templateTab: 'Mechanism_Claims_Map', captured: 'Claim, mechanism, ingredient and evidence mapping', whenToComplete: 'Complete before claim approval', gate: '03/10', owner: 'R&I / Claims', notes: 'Source of approved claim logic' },
    { concept: '6. Efficacy / claims', templateTab: 'Efficacy_Assurance', captured: 'Checks whether efficacy is controlled by formula/process/testing', whenToComplete: 'Complete where efficacy claim', gate: '05/08', owner: 'R&I / Quality', notes: 'Prevents unsupported claim drift' },
    { concept: '6. Efficacy / claims', templateTab: 'Functional_Efficacy', captured: 'Functional assay evidence and claim result', whenToComplete: 'Complete where assay-based claim', gate: '08/10', owner: 'R&I / Quality', notes: 'Links reports in Test_Report_Index' },
    { concept: '6. Efficacy / claims', templateTab: 'Clinical_Human_Evidence', captured: 'Human/consumer/clinical proof', whenToComplete: 'Complete where human support is needed', gate: '08/10', owner: 'Clinical / R&I', notes: 'Study_Protocol holds participant details' },
    { concept: '7. Regulatory / PIF', templateTab: 'ASEAN_PIF_Map', captured: 'High-level dossier map', whenToComplete: 'Complete per market', gate: '10', owner: 'Regulatory', notes: 'Overview only' },
    { concept: '7. Regulatory / PIF', templateTab: 'PIF_Checklist_ASEAN', captured: 'Detailed PIF checklist', whenToComplete: 'Complete per SKU/market', gate: '10', owner: 'Regulatory', notes: 'Full closure checklist' },
    { concept: '7. Regulatory / PIF', templateTab: 'PIF_Evidence_Export', captured: 'Evidence pack for PIF/Product Master File', whenToComplete: 'Use at PIF export', gate: '10/11', owner: 'Regulatory', notes: 'No duplicate reports; link source files' },
    { concept: '8. Change / launch', templateTab: 'Change_Control_Comm', captured: 'Master change log, communication and closure', whenToComplete: 'Use when anything changes', gate: 'ALL', owner: 'Project owner / QA', notes: 'RACI/closure folded in here' },
    { concept: '8. Change / launch', templateTab: 'GMP_Links', captured: 'Controlled GMP file links', whenToComplete: 'Complete at launch/release', gate: '11', owner: 'Quality / Manufacturing', notes: 'Links only, does not replace GMP system' },
    { concept: '9. Post-market', templateTab: 'PostMarket_CAPA', captured: 'Complaints, adverse events, CAPA and trend evidence', whenToComplete: 'Use after launch', gate: '12', owner: 'Quality / PV-PMS', notes: 'Feeds improvement cycle' },
    { concept: '7. Change control', templateTab: 'Product_Family_Register', captured: 'Family name/code linking all versions of one consumer product', whenToComplete: 'Complete per product family', gate: '05/06', owner: 'R&I / NP / Marketing', notes: 'Anki/NP request - see all formula versions of a product together' },
    { concept: '7. Change control', templateTab: 'Formulation_Change_Register', captured: 'NP-controlled log of every formulation change, reasons, actions and closure', whenToComplete: 'Per formulation change', gate: '05/07/10', owner: 'NPD / NP / Reg', notes: 'CEO-mandated. VN needs ~6 months re-registration for formula changes' },
    { concept: '8. Marketing outputs', templateTab: 'Campaigns_Social_Media', captured: 'Social media & marketing campaign declaration with links', whenToComplete: 'Per campaign/post', gate: '03/11', owner: 'Marketing / Sales', notes: 'Links approved messaging to Change IDs' },
    { concept: '9. Development records', templateTab: 'Product_Feedback_Form', captured: 'Staff/panel feedback on development samples (texture, fragrance, oiliness/slipperiness safety)', whenToComplete: 'Per sample evaluation round', gate: '07/08', owner: 'R&I / NPD / Panel', notes: 'Feeds Product_Development_Report; slip-risk safety flag for marketing' },
    { concept: '9. Development records', templateTab: 'Product_Development_Report', captured: 'Iterative formula development record: each improved version, driving feedback and competitor benchmarking', whenToComplete: 'Per SKU under development', gate: '04/05/08', owner: 'NPD / Project owner', notes: 'Answers "is development being recorded?"; links Change Register + Feedback Form' },
  ],
};

const systemRequirements: RegisterConfig = {
  key: 'systemRequirements',
  title: 'System Requirements',
  sheetName: 'Requirements',
  description: 'Controlled system requirements for the MBc360 workbook.',
  mode: 'fixed',
  // System reference sheet — no per-project person to assign (matches the
  // dept-system nav group, which likewise has no review owner).
  columns: [
    { key: 'metric', label: 'Metric', type: 'text', width: 220, editable: false },
    { key: 'value', label: 'Value', type: 'text', width: 200, editable: false },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 360, editable: false, sheetRefs: true },
  ],
  fixedRows: [
    { metric: 'Controlled gates', value: '12', notes: 'Renamed for non-technical navigation; Gate IDs retained in Stage_Map' },
    { metric: 'Skincare for Two checks', value: 'Mandatory', notes: 'Maternal products must include baby-contact/infant exposure assessment' },
    { metric: 'Study approval trail', value: 'Required', notes: 'Proposal + Head sign-off + independent reviewer + saved records' },
    { metric: 'Participant evidence', value: 'Required when claims need human support', notes: 'Sample size target, consent, recruitment log and final report' },
    { metric: 'PIF / dossier mapping', value: 'Required', notes: 'ASEAN_PIF_Map before dossier export' },
    { metric: 'Prohibited ingredient proof', value: 'Required', notes: 'Prohibited_Ingredients formula check and evidence link' },
    { metric: 'Pregnancy/BF caution limits', value: 'Required', notes: 'PB_Caution_Limits concentration/status check' },
    { metric: 'HCP/distributor pack', value: 'Required for partner questions', notes: 'Medical_Summary output' },
    { metric: 'Twinkle 5 claim mapping', value: 'Required where used', notes: 'Twinkle5_Claims_Map and evidence links' },
    { metric: 'Post-market learning', value: 'Required', notes: 'Gate 12/PostMarket feedback and CAPA' },
    { metric: 'Topical efficacy assurance', value: 'Required', notes: 'Problem -> mechanism -> potency/source -> formula/process -> evidence -> claim wording' },
    { metric: 'Mechanism of action map', value: 'Required for benefit claims', notes: 'Use Mechanism_Claims_Map before HCP/distributor use' },
    { metric: 'Potency/process controls', value: 'Required', notes: 'Use Potency_Process_Control for heat-sensitive ingredients, active markers, pH, processing and GMP controls' },
    { metric: 'Efficacy study plan', value: 'Required when claims need proof', notes: 'Use Efficacy_Study_Plan and Study_Protocol with participant number rationale' },
    { metric: 'HCP efficacy answer', value: 'Required for pharmacy/distributor questions', notes: 'Use HCP_Efficacy_Answer and Medical_Summary' },
    { metric: 'Post-market efficacy feedback', value: 'Required', notes: 'Capture real-world benefit feedback, complaints, CAPA and improvements' },
    { metric: 'No silent artwork/formula corrections', value: 'Mandatory', notes: 'Use Change_Control_Comm for any artwork, label, formula, claim, supplier, process, packaging or market change' },
    { metric: 'Artwork change sign-off', value: 'Mandatory', notes: 'Redline, proof approval, regulatory/QA sign-off, final approved PDF and obsolete version control' },
    { metric: 'Formula change comparison', value: 'Mandatory', notes: 'Old vs new formula, impact assessment and Sales/Marketing-ready summary' },
    { metric: 'Sales/Marketing notification', value: 'Required when customer-facing', notes: 'Notify and record acknowledgement where label/formula/claims/story/sensory/customer answers change' },
    { metric: 'Closure evidence', value: 'Required', notes: 'Approvals, evidence links, communications, implementation status and closure notes saved' },
    { metric: 'Product evidence summary', value: 'Required', notes: 'Product_Evidence_Summary shows safety, efficacy, PIF and HCP evidence output status.' },
    { metric: 'Test report index', value: 'Required', notes: 'Test_Report_Index records method, score, acceptance limit, conclusion and final report link.' },
    { metric: 'PIF checklist', value: 'Required', notes: 'PIF_Checklist_ASEAN imports the PIF List into the project file.' },
  ],
};

const systemFeedback: RegisterConfig = {
  key: 'systemFeedback',
  title: 'MBc360 Feedback',
  sheetName: 'MBC360 FEEDBACK',
  description: 'Feedback from users on the MBc360 system itself.',
  mode: 'register',
  columns: [
    { key: 'user', label: 'User', type: 'text', width: 160 },
    { key: 'date', label: 'Date', type: 'date', width: 120 },
    { key: 'department', label: 'Department', type: 'text', width: 160 },
    { key: 'comments', label: 'Comments', type: 'textarea', width: 360 },
  ],
};

// ---------------------------------------------------------------------------
// NPD Front-End Roadmap (v2 workbook, 2026-07-24) — see CLAUDE.md for the
// full rationale. Every register below is transcribed from the new sheets in
// `docs/reference/MBc360 Master Product Development System File v2.xlsx`. `gate` is the
// LOCKING gate(s) — set to cover every gate whose Mandatory readiness check
// (gateReadiness.ts) reads that register, same rule `ingredientSubstitution`
// already follows with '04/07'.
// ---------------------------------------------------------------------------

// Page: "1. Needs & Scientific Basis" (page slug: needs-scientific-basis)

export const needsExecutiveBrief: RegisterConfig = {
  key: 'needsExecutiveBrief',
  closureTitle: 'Needs & Scientific Basis', // one closing signature for the whole page (closedWith on the members)
  // Section 5 of the workbook sheet ("GATE SIGN-OFF"): the three roles that sign the dossier, nominated by the project's Lead.
  closureRoles: ['Prepared by (R&I)', 'Reviewed by (Head of Dept)', 'Independent reviewer'],
  title: 'Needs — Executive Brief',
  sheetName: 'Needs Document', workbookTab: 'Chris Needs Document',
  description: 'Scope: What this product must do, based on the physiology and emotional needs of the intended user(s) (and, for maternal/infant products, BOTH infant and parent). Dot points only. Every need must be referenced (see Endnotes; provide full https links).',
  mode: 'register',
  gate: '02',
  reviewOwner: REVIEW_SPECS.ri,
  columns: [
    { key: 'category', label: 'Need category', type: 'select', width: 200, options: ['User / Infant — Physical', 'User / Infant — Emotional', 'Caregiver — Emotional', 'Caregiver — Practical / Functional', 'Needs -> Design Implication', 'Open Question'] },
    {
      key: 'needPoint', label: 'Need (dot point)', type: 'textarea', width: 320,
      // The example wording each section of the workbook's "Needs Document" sheet carries in its empty rows.
      placeholderBy: {
        column: 'category',
        fallback: 'Pick a need category first, then enter the need as one dot point.',
        values: {
          'User / Infant — Physical': 'Physical/physiological need — e.g. protect the skin barrier, reduce dryness/TEWL, be gentle/low-irritant, safe for hand-to-mouth exposure. Or a need that designs OUT a known formulation risk for this user group.',
          'User / Infant — Emotional': 'Emotional/developmental need — e.g. calming/self-regulation, sleep support, bonding/attachment, comforting sensory cues.',
          'Caregiver — Emotional': 'Emotional need of the parent/caregiver or secondary user — e.g. confidence it is safe, a calming ritual, bonding & competence, trust in claims, ease of use.',
          'Caregiver — Practical / Functional': 'Practical/functional need — e.g. predictable sensory experience, stability & shelf life, clear/honest labelling, allergen transparency.',
          'Needs -> Design Implication': 'Design implication of the needs above — e.g. carrier/backbone direction, active system, stability system, fragrance/allergen approach.',
          'Open Question': 'Unresolved formulation/safety question to confirm before formula work proceeds — e.g. a carrier/ingredient to confirm or replace. Cross-reference the Carrier / Emollient Review.',
        },
      },
    },
    {
      key: 'reference', label: 'Reference', type: 'text', width: 200,
      placeholderBy: {
        column: 'category',
        fallback: 'Reference number or full https link',
        values: {
          'User / Infant — Physical': 'Reference number or full https link',
          'User / Infant — Emotional': 'Reference number or full https link',
          'Caregiver — Emotional': 'Reference number or full https link',
          'Caregiver — Practical / Functional': 'Reference number or full https link',
          'Needs -> Design Implication': 'Reference number or full https link',
          'Open Question': 'Reference number, if any',
        },
      },
    },
  ],
};

export const needsResearchQuestions: RegisterConfig = {
  key: 'needsResearchQuestions',
  closedWith: 'needsExecutiveBrief',
  title: 'Framed Scientific Research Questions',
  sheetName: '1. Needs & Scientific Basis',
  description: 'What must be answered before design. Formula work is HELD until this dossier is reviewed and signed off.',
  mode: 'register',
  gate: '02',
  reviewOwner: REVIEW_SPECS.ri,
  columns: [
    { key: 'needDomain', label: 'Need domain', type: 'select', width: 180, options: ['Physical / physiological', 'Emotional / developmental', 'Caregiver emotional', 'Practical / functional', 'Disease vs cosmetic boundary', 'Exposure / hand-to-mouth'] },
    { key: 'need', label: 'Need (dot point)', type: 'textarea', width: 220 },
    { key: 'researchQuestion', label: 'Framed research question (PICO/PECO)', type: 'textarea', width: 280 },
    { key: 'population', label: 'Population / life stage', type: 'text', width: 160 },
    { key: 'endpoint', label: 'Measurement endpoint', type: 'text', width: 180 },
    { key: 'evidenceFound', label: 'Evidence found (summary)', type: 'textarea', width: 260 },
    { key: 'reference', label: 'Reference', type: 'text', width: 160 },
  ],
};

// Round 5 question 34(e): ONE project search register with several entries (topics), each linked to the need, ingredient, claim and evidence revision it supports;
// reused across pages when it truly covers them. A topic is searched across the standard sources, each recorded as Searched or Not applicable with its reason,
// never a blank row. A complete entry carries the question, source and coverage, the exact search string, date and person, the inclusion / exclusion criteria,
// the screened and included counts (zero included), the results or export, the key included and contradictory evidence, the reviewer and conclusion, and the
// identifiers of what was found (DOI, PMID, stable URL or controlled report ID). Counts alone are insufficient. The key stays 'needsLiteratureSearchMethod': it was
// the fixed five-row Literature-Search Method of the Needs page, and the earlier rows keep their values. [ASSUMPTION: R6-Q42]
export const needsLiteratureSearchMethod: RegisterConfig = {
  key: 'needsLiteratureSearchMethod',
  // Searches are added and re-confirmed up to Gate 10 (a claim's revision moves on), so the Needs page's closing signature must not lock them: each entry carries its own
  // reviewer and conclusion instead.
  approvalRoute: "Each entry's own reviewer and conclusion",
  title: 'Evidence Search Register',
  sheetName: '1. Needs & Scientific Basis',
  description:
    'Record each search so it is reproducible. One entry per topic and source: Searched, or Not applicable with a reason. A complete entry names the question, the exact search string, who ran it and when, what was included and excluded, the counts, the key and contradictory evidence found, and links the need or claim it supports and the sources by DOI, PMID, stable URL or report ID. Counts alone are not enough. Reuse an entry on other pages only where it truly covers them; a different question or a change of scope needs a new or updated search.',
  listColumns: ['topic', 'database', 'sourceStatus'],
  drawerTabs: true,
  drawerSections: [
    { title: 'Entry', hint: 'The question, the source, and what the search supports.', columns: ['searchId', 'topic', 'database', 'sourceStatus', 'naReason', 'ingredient', 'supports', 'supportsRevisions'] },
    { title: 'Search', hint: 'Enough for someone else to repeat it.', columns: ['coverage', 'searchString', 'searchDate', 'searcher', 'inclusionCriteria', 'exclusionCriteria'] },
    { title: 'Results', hint: 'Counts alone are not enough: name what was found.', columns: ['screenedCount', 'includedCount', 'resultsLink', 'keyIncluded', 'contradictory', 'sourceIds', 'qualityAssessment'] },
    { title: 'Review', columns: ['reviewer', 'conclusion', 'recordsScreenedIncluded', 'notes'] },
  ],
  mode: 'register',
  gate: '02/05/10',
  reviewOwner: REVIEW_SPECS.ri,
  columns: [
    { key: 'searchId', label: 'Search ID', type: 'text', width: 90 },
    { key: 'topic', label: 'Question / topic', type: 'textarea', width: 220 },
    { key: 'database', label: 'Source', type: 'select', width: 210, options: [...SEARCH_SOURCES] },
    { key: 'sourceStatus', label: 'Searched / not applicable', type: 'select', width: 160, options: [...SEARCH_STATUSES] },
    { key: 'naReason', label: 'Reason not applicable', type: 'textarea', width: 220 },
    { key: 'coverage', label: 'Coverage (database, years, scope)', type: 'textarea', width: 200 },
    { key: 'searchString', label: 'Exact search string / filters', type: 'textarea', width: 240 },
    { key: 'searchDate', label: 'Search date', type: 'date', width: 130 },
    { key: 'searcher', label: 'Searched by', type: 'user', width: 150, selfAttest: true },
    { key: 'inclusionCriteria', label: 'Inclusion criteria', type: 'textarea', width: 200 },
    { key: 'exclusionCriteria', label: 'Exclusion criteria', type: 'textarea', width: 200 },
    { key: 'screenedCount', label: 'Records screened', type: 'number', width: 110 },
    { key: 'includedCount', label: 'Records included (0 is a result)', type: 'number', width: 130 },
    { key: 'resultsLink', label: 'Results / export or record link', type: 'text', width: 200 },
    { key: 'keyIncluded', label: 'Key included evidence', type: 'textarea', width: 220 },
    { key: 'contradictory', label: 'Contradictory or null evidence (or "none found")', type: 'textarea', width: 220 },
    { key: 'sourceIds', label: 'Sources found: DOI, PMID, URL or report ID', type: 'textarea', width: 240 },
    { key: 'qualityAssessment', label: 'Quality assessment (supplier / grey literature)', type: 'textarea', width: 220 },
    { key: 'supports', label: 'Supports: Need ID(s) and Claim ID(s)', type: 'needClaimRefs', width: 200 },
    { key: 'supportsRevisions', label: 'Claim revisions it was recorded against', type: 'text', width: 180, editable: false },
    { key: 'ingredient', label: 'Ingredient (if the search is about one)', type: 'text', width: 180 },
    { key: 'reviewer', label: 'Reviewer', type: 'user', width: 150, selfAttest: true },
    { key: 'conclusion', label: 'Reviewer conclusion', type: 'textarea', width: 220 },
    // Kept from the earlier fixed table (a single "x / y" text); the two counts above replace it.
    { key: 'recordsScreenedIncluded', label: 'Records screened / included (earlier entry)', type: 'text', width: 160 },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
};

export const needsAnatomyExposureNotes: RegisterConfig = {
  key: 'needsAnatomyExposureNotes',
  closedWith: 'needsExecutiveBrief',
  title: 'Anatomy, Physiology, Exposure Science & Contradictory / Null Evidence',
  sheetName: '1. Needs & Scientific Basis',
  mode: 'fixed',
  gate: '02',
  reviewOwner: REVIEW_SPECS.ri,
  columns: [
    { key: 'topic', label: 'Topic', type: 'text', width: 260, editable: false },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 420 },
  ],
  fixedRows: [
    { topic: 'Relevant anatomy / physiology' },
    { topic: 'Exposure science (dose, frequency, surface area, hand-to-mouth, occlusion)' },
    { topic: 'Population-specific analysis (infant vs adult vs pregnant/BF differences)' },
    { topic: 'Contradictory or null evidence found' },
    { topic: 'Disease vs cosmetic boundary' },
    { topic: 'Evidence gaps & research priorities' },
  ],
};

export const needsTechnologyTraceability: RegisterConfig = {
  key: 'needsTechnologyTraceability',
  listColumns: ['need', 'technologyDirection', 'evidenceStatus'],
  closedWith: 'needsExecutiveBrief',
  title: 'Needs -> Technology Traceability Matrix',
  sheetName: '1. Needs & Scientific Basis',
  description: 'Carries into the Target Product & Tech Platform dossier.',
  mode: 'register',
  gate: '02/05',
  reviewOwner: REVIEW_SPECS.ri,
  columns: [
    { key: 'needId', label: 'Need ID', type: 'text', width: 80, unique: true },
    { key: 'need', label: 'Need', type: 'textarea', width: 200 },
    { key: 'designImplication', label: 'Design implication', type: 'textarea', width: 220 },
    { key: 'technologyDirection', label: 'Backbone / technology direction', type: 'textarea', width: 220 },
    { key: 'criticalAttribute', label: 'Critical attribute + target', type: 'textarea', width: 200 },
    { key: 'evidenceStatus', label: 'Evidence status', type: 'select', width: 150, options: ['Demonstrated', 'Ingredient-only', 'Gap'] },
    { key: 'reference', label: 'Reference', type: 'text', width: 150 },
    // Round 5 question 34(b)(c): "A need's scientific premise needs a grade; a purely commercial preference can be marked 'not an efficacy / scientific assertion' with
    // rationale." The grade is the controlled A-E one, needed at Gate 2 (and so before Gate 5, where the formula is decided). [ASSUMPTION: R6-Q42]
    { key: 'assertionKind', label: 'Kind of statement', type: 'select', width: 230, options: [...NEED_ASSERTION_KINDS], gate: '02' },
    { key: 'needEvidenceGrade', label: 'Evidence grade of the premise', type: 'select', width: 150, options: [...EVIDENCE_GRADES], optionHelp: EVIDENCE_GRADE_HELP, gate: '02' },
    { key: 'assertionRationale', label: 'Rationale (not an efficacy / scientific assertion)', type: 'textarea', width: 240, gate: '02' },
  ],
};

// Page: "Carrier / Emollient System Review" (page: carrier-emollient-review, CarrierEmollientReview.tsx). One workbook sheet with a list of
// carriers and a fixed block of summary questions: two registers (one table shape each), drawn as one page.

export const carrierEmollientReview: RegisterConfig = {
  key: 'carrierEmollientReview',
  title: 'Carrier / Emollient System Review',
  sheetName: 'Ingredient Review', workbookTab: 'Chris Ingredient Review',
  description: 'Are the carriers correct, could they be improved, and are they research-backed? (Actives are reviewed separately.) Feeds Step 3 (Backbone Technology) — no changes are written into the formula file until the Needs sheet is reviewed and signed off.',
  mode: 'register',
  gate: '02',
  reviewOwner: REVIEW_SPECS.ri,
  columns: [
    { key: 'ingredientName', label: 'Carrier / emollient', type: 'text', width: 180 },
    { key: 'percentInDraft', label: '% in current draft', type: 'number', width: 100 },
    { key: 'role', label: 'Role', type: 'text', width: 140 },
    { key: 'assessment', label: "Assessment for target user's skin", type: 'textarea', width: 260 },
    { key: 'researchBacked', label: 'Research-backed?', type: 'select', width: 130, options: ['Yes', 'No'] },
    { key: 'recommendation', label: 'Recommendation', type: 'select', width: 160, options: ['KEEP', 'IMPROVE', 'REVIEW-REDUCE', 'REPLACE'] },
    { key: 'reference', label: 'Reference', type: 'text', width: 180 },
  ],
};

export const carrierReviewSummary: RegisterConfig = {
  key: 'carrierReviewSummary',
  title: 'Carrier Review — Summary',
  sheetName: 'Ingredient Review', workbookTab: 'Chris Ingredient Review',
  mode: 'fixed',
  gate: '02',
  reviewOwner: REVIEW_SPECS.ri,
  columns: [
    { key: 'topic', label: 'Topic', type: 'text', width: 220, editable: false },
    { key: 'answer', label: 'Answer', type: 'textarea', width: 420 },
  ],
  fixedRows: [
    { topic: 'Overall verdict — is the carrier system correct?' },
    { topic: '#1 priority fix' },
    { topic: '#2 consider' },
    { topic: '#3 keep & possibly lift' },
    { topic: 'Actives (separate from carriers)' },
  ],
};

// Page: "2. Competitor Landscape" (page slug: competitor-landscape)

export const competitorLandscape: RegisterConfig = {
  key: 'competitorLandscape',
  closureTitle: 'Competitor Landscape', // one closing signature for the whole page: this register and the three below (closedWith)
  title: 'Competitor Product Register — Identity, Claims & IP',
  sheetName: '2. Competitor Landscape',
  // The source sheet keeps "Purchase & Identity" and "Claims/INCI/IP" as two tables; they are merged here into one row per competitor.
  description: 'One row per competitor product. Every important competitor must be purchased and physically evaluated, not just researched online.',
  mode: 'register',
  gate: '03', // Roadmap "Sign-off gate" for Step 2 is SG03 only
  reviewOwner: REVIEW_SPECS.npdCompetitor,
  columns: [
    { key: 'whySelected', label: 'Why selected / market role', type: 'textarea', width: 200 },
    { key: 'brandProduct', label: 'Brand & exact product', type: 'text', width: 180 },
    { key: 'countryRetailer', label: 'Country / retailer', type: 'text', width: 140 },
    { key: 'purchaseDate', label: 'Purchase date', type: 'date', width: 120 },
    { key: 'batchLotExpiry', label: 'Batch / lot / expiry', type: 'text', width: 150 },
    { key: 'priceCostPerUse', label: 'Price & cost per use', type: 'text', width: 140 },
    { key: 'labelArchivedLink', label: 'Full label archived? (link)', type: 'text', width: 160 },
    { key: 'doseFrequency', label: 'Dose / frequency', type: 'text', width: 140 },
    { key: 'exactClaims', label: 'Exact claims & qualifications', type: 'textarea', width: 220 },
    { key: 'fullInci', label: 'Full INCI', type: 'textarea', width: 220 },
    { key: 'activesPercent', label: 'Highlighted actives & %', type: 'textarea', width: 180 },
    { key: 'patents', label: 'Patents / registered tech', type: 'textarea', width: 180 },
    { key: 'publicationsTrials', label: 'Publications / clinical trials', type: 'textarea', width: 180 },
    { key: 'disclosedTesting', label: 'Disclosed testing', type: 'textarea', width: 180 },
    { key: 'packagingDosingPerformance', label: 'Packaging & dosing performance', type: 'textarea', width: 200 },
    { key: 'strengthsWeaknesses', label: 'Strengths / weaknesses / uncertainties', type: 'textarea', width: 240 },
  ],
};

export const competitorTestingProtocol: RegisterConfig = {
  key: 'competitorTestingProtocol',
  closedWith: 'competitorLandscape',
  title: 'Comparative Testing Protocol',
  sheetName: '2. Competitor Landscape',
  description: 'Blinded where possible — sensory, human-factors, analytical.',
  // Six fixed attribute rows, as printed in the workbook (sheet "2. Competitor Landscape", section 3).
  mode: 'fixed',
  gate: '03',
  reviewOwner: REVIEW_SPECS.npdCompetitor,
  columns: [
    { key: 'attributeTested', label: 'Attribute tested', type: 'text', width: 180, editable: false },
    { key: 'method', label: 'Method / instrument', type: 'textarea', width: 200 },
    { key: 'ourResult', label: 'Our product result', type: 'text', width: 150 },
    { key: 'competitorResult', label: 'Best competitor result', type: 'text', width: 150 },
    { key: 'winner', label: 'Comparator winner', type: 'select', width: 120, options: ['Us', 'Competitor'] },
    { key: 'acceptanceTarget', label: 'Acceptance target', type: 'text', width: 150 },
    { key: 'blinded', label: 'Blinded?', type: 'select', width: 90, options: ['Y', 'N'] },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 180 },
  ],
  fixedRows: [
    { attributeTested: 'Sensory (skin feel/absorption)' },
    { attributeTested: 'Fragrance liking' },
    { attributeTested: 'Spreadability / rub-in' },
    { attributeTested: 'Analytical (pH / viscosity)' },
    { attributeTested: 'Performance endpoint' },
    { attributeTested: 'Packaging dose accuracy' },
  ],
};

export const currentSolutionsStandardOfCare: RegisterConfig = {
  key: 'currentSolutionsStandardOfCare',
  closedWith: 'competitorLandscape',
  title: 'Current Solutions & Standard of Care',
  sheetName: '2. Competitor Landscape',
  description: 'What users do now WITHOUT a specialised product.',
  // Six fixed behaviour rows, as printed in the workbook (sheet "2. Competitor Landscape", section 4).
  mode: 'fixed',
  gate: '03',
  reviewOwner: REVIEW_SPECS.npdCompetitor,
  columns: [
    { key: 'currentBehaviour', label: 'Current behaviour / solution', type: 'text', width: 180, editable: false },
    { key: 'whyUsersDoIt', label: 'Why users do it', type: 'textarea', width: 180 },
    { key: 'whatWorks', label: 'What works adequately', type: 'textarea', width: 180 },
    { key: 'whatFails', label: 'What fails', type: 'textarea', width: 180 },
    { key: 'medicalRecommendation', label: 'Medical / professional recommendation', type: 'textarea', width: 200 },
    { key: 'gapJustifyingProduct', label: 'Gap that justifies a new product', type: 'textarea', width: 220 },
    { key: 'reference', label: 'Evidence / reference', type: 'text', width: 160 },
    { key: 'designDecision', label: 'Design decision', type: 'textarea', width: 200 },
  ],
  fixedRows: [
    { currentBehaviour: 'Water-only / basic wash' },
    { currentBehaviour: 'OTC lotion / cream / oil' },
    { currentBehaviour: 'Home remedy' },
    { currentBehaviour: 'Chelating / specialist product' },
    { currentBehaviour: 'Professional / clinic advice' },
    { currentBehaviour: 'Do nothing' },
  ],
};

export const competitorLandscapeSummary: RegisterConfig = {
  key: 'competitorLandscapeSummary',
  closedWith: 'competitorLandscape',
  title: 'Landscape Decision Summary',
  sheetName: '2. Competitor Landscape',
  mode: 'fixed',
  gate: '03',
  reviewOwner: REVIEW_SPECS.npdCompetitor,
  columns: [
    { key: 'topic', label: 'Topic', type: 'text', width: 260, editable: false },
    { key: 'answer', label: 'Answer', type: 'textarea', width: 400 },
  ],
  fixedRows: [
    { topic: 'Our position vs best competitor' },
    { topic: 'Demonstrated unmet need (not just an internal idea)' },
    { topic: 'Superiority target the backbone technology must beat' },
  ],
};

// Page: "3. Target Product & Tech" (page slug: target-product-tech)

export const targetProductProfile: RegisterConfig = {
  key: 'targetProductProfile',
  closureTitle: 'Target Product & Tech Platform', // one closing signature for the whole page (closedWith on the members)
  // Section 3 of the workbook sheet ("SIGN-OFF"): the three roles that sign the profile, nominated by the project's Lead.
  closureRoles: ['Project Manager', 'Head of Department', 'R&I'],
  title: 'Target Product Profile (TPP)',
  sheetName: '3. Target Product & Tech',
  description: 'Agree BEFORE development; every row measurable. Complete before formula lock (Gate 5).',
  mode: 'fixed',
  // NPD Front-End Roadmap (v2 workbook): the target product profile is completed before the formula lock at Gate 5. Gate 3 only reads it, as a progress nudge.
  gate: '05',
  referenceGates: '03',
  reviewOwner: REVIEW_SPECS.ri,
  columns: [
    { key: 'attribute', label: 'Attribute / parameter', type: 'text', width: 200, editable: false },
    { key: 'minimum', label: 'Minimum (must-have to launch)', type: 'textarea', width: 200 },
    { key: 'target', label: 'Target (the aim)', type: 'textarea', width: 180 },
    { key: 'ideal', label: 'Ideal (stretch)', type: 'textarea', width: 160 },
    { key: 'unacceptable', label: 'Unacceptable (auto-fail)', type: 'textarea', width: 180 },
    { key: 'measurementMethod', label: 'Measurement method / evidence', type: 'textarea', width: 220 },
  ],
  fixedRows: [
    { attribute: 'Core efficacy endpoint' },
    { attribute: 'Onset / time to benefit' },
    { attribute: 'Safety / tolerability (incl. infant contact)' },
    { attribute: 'Sensory / usability' },
    { attribute: 'Stability / shelf life' },
    { attribute: 'Cost / margin' },
    { attribute: 'Claim(s) to be supported' },
  ],
};

export const backbonePlatformTechnology: RegisterConfig = {
  key: 'backbonePlatformTechnology',
  closedWith: 'targetProductProfile',
  title: 'Backbone / Platform Technology',
  sheetName: '3. Target Product & Tech',
  description: 'The proposed superior solution — must be demonstrably superior to the current market (Competitor Landscape).',
  mode: 'fixed',
  gate: '05',
  reviewOwner: REVIEW_SPECS.ri,
  columns: [
    { key: 'question', label: 'Question / field', type: 'text', width: 240, editable: false },
    { key: 'answer', label: 'Answer (dot points)', type: 'textarea', width: 420 },
    // The workbook sheet's own third column, "Reference [n] / evidence link", beside every answer of Section 2.
    { key: 'reference', label: 'Reference [n] / evidence link', type: 'text', width: 220 },
  ],
  fixedRows: [
    { question: 'Precise problem being solved' },
    { question: 'Routes / platforms considered' },
    { question: 'Selected platform & why' },
    { question: 'Mechanism of action' },
    { question: 'Why SUPERIOR to current market' },
    { question: 'Critical-to-quality attributes' },
    { question: 'Evidence maturity' },
    { question: 'Patent / IP landscape' },
    { question: 'SKU / portfolio transfer' },
  ],
};

// Page: "4. Evidence & Claim Support" (page slug: evidence-claim-support)

export const evidencePlanProspective: RegisterConfig = {
  key: 'evidencePlanProspective',
  title: 'Prospective Evidence Plan',
  sheetName: '4. Evidence & Claim Support',
  description: 'Agree BEFORE formula lock (Gate 3/5). Defining pass/fail before results prevents outcome-shopping.',
  mode: 'register',
  gate: '05',
  reviewOwner: REVIEW_SPECS.npdEvidence,
  columns: [
    // Round 4 question 19(g), 2026-08-29: this register REFERENCES a Claim ID
    // rather than retyping wording. The free-text claim column beside it stays —
    // it is the local shorthand a person reads, and deleting recorded text to make
    // room for a link would lose what somebody wrote — but the link is what the
    // rules follow. See `claimEvidenceTraceability`: the ledger is the source of
    // truth (19c) and this is one of the seven registers the answer names.
    { key: 'claimId', label: 'Claim ID', type: 'claimRef', width: 200 },
    { key: 'claim', label: 'Claim / benefit to prove', type: 'textarea', width: 220 },
    { key: 'endpoint', label: 'Endpoint / what is measured', type: 'textarea', width: 200 },
    { key: 'comparator', label: 'Comparator (vs what)', type: 'text', width: 160 },
    { key: 'method', label: 'Method / study type', type: 'text', width: 160 },
    { key: 'minAcceptableResult', label: 'Minimum acceptable result (pass)', type: 'textarea', width: 220 },
    { key: 'failureDefinition', label: 'Failure definition', type: 'textarea', width: 200 },
  ],
};

export const evidenceTestProtocol: RegisterConfig = {
  key: 'evidenceTestProtocol',
  title: 'Detailed Test Protocol',
  sheetName: '4. Evidence & Claim Support',
  description: 'Complete once prototype exists (Gate 8).',
  mode: 'register',
  gate: '08',
  reviewOwner: REVIEW_SPECS.npdEvidence,
  columns: [
    { key: 'testMethod', label: 'Test / method', type: 'text', width: 180 },
    { key: 'sampleSizeRationale', label: 'Sample size & rationale', type: 'textarea', width: 200 },
    { key: 'conditionsTimepoints', label: 'Conditions / timepoints', type: 'textarea', width: 200 },
    { key: 'acceptanceLimit', label: 'Acceptance limit', type: 'text', width: 150 },
    { key: 'reportLink', label: 'Report / evidence link', type: 'text', width: 180 },
    { key: 'owner', label: 'Owner', type: 'user', width: 140 },
  ],
};

export const claimEvidenceTraceability: RegisterConfig = {
  key: 'claimEvidenceTraceability',
  title: 'Claim -> Evidence Traceability',
  sheetName: '4. Evidence & Claim Support',
  description: 'Permanent claim IDs. No claim may appear on artwork, HCP material or sales material unless it has a Claim ID here with status \'Supported\'. A Gate 3 review approves the concept, not publication: a use needs its own claim-use decision (SKU Claims / PIF Register).',
  mode: 'register',
  // ⚠️ The NPD Front-End Roadmap gives this whole sheet "Sign-off gate SG05 /
  // SG08", and its two sibling registers match exactly (evidencePlanProspective
  // = 05, evidenceTestProtocol = 08). This one says 10/11, which is OUR
  // assignment: Section 3's own header names no gate, and unlike its siblings it
  // is not a step with a sign-off — it is a living ledger of claim IDs that keeps
  // being written to. Claims are still created at Gate 10 during PIF and
  // Published Information work (publishedInfoApproval links to a Claim ID here,
  // and publishedInfoViolations blocks release on the claim's status), so locking it
  // after Gate 8 would mean no claim could be added at Gate 10 without a
  // Backtrack.
  //
  // A register's gate drives isGateRefLocked — i.e. WHEN this freezes — so this
  // is a user-visible judgement, not a detail. CONFIRMED by Round 4 question 26,
  // 2026-08-24: "The Claim → Evidence Traceability ledger does not freeze
  // completely at Gate 8; it remains available through Gates 10 and 11." What the
  // answer adds instead of a freeze is per-revision control — an approved claim
  // revision becomes read-only, and new wording creates a new revision or a new
  // Claim ID (question 30(b)) — which is a build item, not a gate change.
  //
  // Widened to 03/10/11 on 2026-08-11 (project owner's decision) when this became
  // the SINGLE place a claim is declared: a Claim ID is now minted at Gate 3,
  // when the claim is first proposed, rather than at Gate 10 after five other
  // registers have already re-typed its wording. Locking still needs EVERY listed
  // gate passed, so the ledger stays writable through PIF and Published
  // Information work exactly as before.
  // Entered at Gates 3, 5, 8 and 10 (each column carries its own gate). Gate 12 only reads the classification for post-market review.
  gate: '03/05/08/10',
  referenceGates: '12',
  reviewOwner: REVIEW_SPECS.npdEvidence,
  // One claim row has ~35 fields over five concerns; as one list it was 2,700px of scrolling. Each concern is its own tab (Round 5 question 18's
  // review, library and approval fields joined an already long list).
  drawerTabs: true,
  drawerSections: [
    { title: 'Claim', columns: ['claimId', 'claimScope', 'scopeExclusionReason', 'approvedWording', 'piNameNote', 'claimCategory', 'claimRisk', 'claimSubjects', 'evidenceBasisRequired', 'claimsProductEffect', 'preliminaryMechanism', 'preliminaryEvidenceRequirement'] },
    { title: 'Library', columns: ['libraryEntryId', 'libraryStatus', 'libraryRevision', 'libraryFitVerification', 'libraryFitVerifiedBy'] },
    {
      title: 'Review',
      columns: [
        'regulatoryReviewOutcome', 'regulatoryReviewer', 'regulatoryReviewDate', 'regulatoryReviewRationale', 'regulatoryReviewEvidence', 'reviewedWording',
        'technicalReviewOutcome', 'technicalReviewer', 'technicalReviewDate', 'technicalReviewRationale', 'technicalReviewEvidence',
        'reviewConditions', 'reviewConditionsAcceptedBy',
      ],
    },
    { title: 'Revision', columns: ['revision', 'revisionRoute', 'revisionApprovedBy', 'revisionApprovedDate', 'revisionTechnicalApprovedBy', 'revisionTechnicalApprovedDate'] },
    { title: 'Evidence and release', columns: ['mechanism', 'evidencePlanConfirmedBy', 'evidencePlanConfirmedDate', 'preliminaryEvidenceGrade', 'evidenceTransferBasis', 'evidenceGrade', 'supportingEvidence', 'evidenceDemonstrated', 'basisSupportsWording', 'basisConfirmedBy', 'status', 'approvedByDate'] },
  ],
  columns: [
    // Per-column gates (2026-08-11). A claim row is filled in over three gates, so
    // requiring the whole row at Gate 3 would block on evidence that cannot exist
    // yet. Which column belongs to which gate was OUR reading — the sheet states
    // no per-column gate. Round 4 question 19(h) (2026-08-24) supplies the real
    // split and it matches on three gates of four; the existing `claimCategory`
    // column is also confirmed as B7's classification, so no second column (19a).
    //
    // One difference, built 2026-08-29: the mechanism "begins as a preliminary
    // hypothesis at Gate 3 and is technically confirmed at Gate 5", so Gate 3 has
    // its own preliminary-mechanism column alongside the Gate 5 one, and Gate 3's
    // completion test has a sixth element — "preliminary evidence requirement".
    //
    // Gate 03 — declaring the claim: it has an id, wording, and B7's
    // classification. `claimRisk` is included because its own vocabulary carries
    // the "not yet" answer ("Pending classification"), so requiring the column is
    // not requiring a premature judgement.
    { key: 'claimId', label: 'Claim ID', type: 'text', width: 100, gate: '03', unique: true },
    // Round 5 question 18(a): a claim reviewed as Not Approved (or still needing information) either leaves the active Gate 3 scope as a
    // rejected concept or is reworded and re-reviewed. Excluding keeps the record and its reason; blank reads as In scope. [ASSUMPTION: R6-Q26]
    { key: 'claimScope', label: 'Claim scope', type: 'select', width: 190, options: [...CLAIM_SCOPE_OPTIONS], gate: '03' },
    { key: 'scopeExclusionReason', label: 'Why it is excluded', type: 'textarea', width: 220, gate: '03', requiredWhen: { column: 'claimScope', values: [CLAIM_SCOPE_EXCLUDED] }, shownWhen: { column: 'claimScope', values: [CLAIM_SCOPE_EXCLUDED] } },
    // Wording, category and risk come from the Claims Library entry the claim is linked to (SW-59, 2026-11-23 — `inheritFromLibrary`); a claim with no
    // link is a new claim and is typed. [ASSUMPTION: R6-Q23]
    { key: 'approvedWording', label: 'Approved claim wording', type: 'textarea', width: 240, gate: '03', inheritFromLibrary: 'wording', help: 'Enter the proposed wording here. It counts as approved only once the Regulatory and Technical reviews and the revision approval are recorded.' },
    // Round 5 question 40(c): the company's proprietary-ingredient name list governs the spelling of a trade name in claims; a claim that spells the ingredient out by its
    // technical description where the list says to print the trade name is flagged (derived, never typed). [ASSUMPTION: R6-Q47]
    { key: 'piNameNote', label: 'Proprietary ingredient names', type: 'text', width: 220, editable: false, computed: true },
    { key: 'claimCategory', label: 'Claim category', type: 'select', width: 200, options: CLAIM_CATEGORY_OPTIONS, gate: '03', inheritFromLibrary: 'claimCategory' },
    { key: 'claimRisk', label: 'Claim risk', type: 'select', width: 150, options: CLAIM_RISK_OPTIONS, gate: '03', inheritFromLibrary: 'claimRisk' },
    // Question 28(2), 2026-08-30: "A project claim links to a library entry where
    // it reuses approved wording. A genuinely new claim may be proposed WITHOUT a
    // library link but must be identified as 'New claim — not yet in Claims
    // Library', which triggers Regulatory and Technical review."
    //
    // Two columns, because the answer describes two different facts: WHICH entry
    // (the link, which C1's library condition reads) and the declaration that
    // there is none. A blank link with no declaration is neither — and it fires
    // C1 exactly as an explicit "not in the library" does, so the declaration
    // buys visibility rather than an escape.
    // A picker over the Claims Library since 2026-10-02: as free text it had to
    // hold an internal entry id that no screen displayed, so it could not
    // realistically be filled in, and a typo silently counted as "not in the
    // library".
    { key: 'libraryEntryId', label: 'Claims Library entry', type: 'claimsLibraryRef', width: 200, gate: '03' },
    // Follows the link: "Linked to Claims Library" while an entry is picked (never typed then); the person declares "New claim" only on a claim with no link.
    // Question 18(b): reusing a library entry's technical substantiation is allowed only for its exact wording and covered context. The
    // revision of the entry reused is written by the server; the fit to THIS product, evidence, market and channel is verified by a person.
    { key: 'libraryRevision', label: 'Library revision reused', type: 'text', width: 120, gate: '03', editable: false, shownWhen: { column: 'libraryEntryId' } },
    { key: 'libraryFitVerification', label: 'Library fit: product, evidence, market, channel', type: 'textarea', width: 240, gate: '03', shownWhen: { column: 'libraryEntryId' } },
    { key: 'libraryFitVerifiedBy', label: 'Library fit verified by', type: 'user', width: 150, gate: '03', selfAttest: true, shownWhen: { column: 'libraryEntryId' } },
    { key: 'libraryStatus', label: 'Claims Library status', type: 'select', width: 220, options: [...CLAIM_LIBRARY_LINK_OPTIONS], gate: '03', inheritFromLibrary: 'linkStatus' },
    // Question 27: the eleven structured claim-subject flags, replacing an
    // inference from free text. Eight of them are C1's seventh review condition,
    // which is what makes that condition evaluable at last.
    { key: 'claimSubjects', label: 'Claim subjects', type: 'multiSelect', width: 240, options: CLAIM_SUBJECT_FLAGS, gate: '03' },
    // Question 19(h): "the mechanism begins as a PRELIMINARY HYPOTHESIS at Gate 3
    // and is technically confirmed at Gate 5." Two columns, not one, because a
    // single column would either block Gate 3 on formula work that has not
    // happened or let Gate 5 pass on a Gate 3 guess.
    { key: 'preliminaryMechanism', label: 'Preliminary mechanism / benefit rationale', type: 'textarea', width: 220, gate: '03' },
    // Question 19(d)'s sixth element.
    { key: 'preliminaryEvidenceRequirement', label: 'Preliminary evidence requirement', type: 'textarea', width: 200, gate: '03' },
    // Question 36(a): what kind of evidence this claim actually rests on. Carries
    // the exemption the answer attaches to Cosmetic claims — see
    // EVIDENCE_BASIS_NOT_PRODUCT_LEVEL.
    { key: 'evidenceBasisRequired', label: 'Evidence basis required', type: 'select', width: 220, options: EVIDENCE_BASIS_OPTIONS, gate: '03' },
    // Round 5 question 28(a): "A claimed finished-product effect cannot be exempted merely by selecting ingredient-level evidence." So the exemption needs the
    // claim's own statement that it claims no effect of the finished product; blank is not an answer. [ASSUMPTION: R6-Q36]
    { key: 'claimsProductEffect', label: 'Claims an effect of the finished product', type: 'select', width: 190, options: [...FINISHED_PRODUCT_EFFECT_OPTIONS], gate: '03' },
    // Questions 26 and 30(b): the revision model. A claim is refined in place
    // until a revision is approved; from then the wording is controlled, and a
    // change either bumps this or mints a new Claim ID — the reviewer decides
    // which, and records it in `revisionRoute` below.
    { key: 'revision', label: 'Revision', type: 'number', width: 90, gate: '03' },
    // Question 18(c): the Regulatory reviewer approves market/wording compliance, the Technical reviewer substantiation where required; each is
    // recorded by the holder of that function in their own name, and Gate 10 only confirms.
    { key: 'revisionApprovedBy', label: 'Revision approved by (Regulatory)', type: 'user', width: 170, gate: '10', selfAttest: true, accountableFunctions: ['regulatory-claims'] },
    { key: 'revisionApprovedDate', label: 'Regulatory approval date', type: 'date', width: 140, gate: '10' },
    { key: 'revisionTechnicalApprovedBy', label: 'Revision approved by (Technical)', type: 'user', width: 170, gate: '10', selfAttest: true, accountableFunctions: ['technical-claims'] },
    { key: 'revisionTechnicalApprovedDate', label: 'Technical approval date', type: 'date', width: 140, gate: '10' },
    { key: 'revisionRoute', label: 'Change route (reviewer decision)', type: 'select', width: 220, options: CLAIM_REVISION_ROUTES, gate: '10' },
    // Round 5 question 28(a): Gate 10 confirms the demonstrated basis supports the FINAL wording.
    { key: 'basisSupportsWording', label: 'Demonstrated basis supports the final wording', type: 'select', width: 230, options: [...BASIS_SUPPORT_OPTIONS], gate: '10' },
    { key: 'basisConfirmedBy', label: 'Basis confirmed by', type: 'user', width: 150, gate: '10', selfAttest: true, sensitive: true },
    // The mechanism comes from the Target Product & Technology work (sheet 3),
    // which the NPD roadmap places at Gate 3 heading into formula lock at Gate 5.
    // Question 19(h) calls this the technically confirmed one.
    { key: 'mechanism', label: 'Confirmed mechanism (formula-specific)', type: 'text', width: 200, gate: '05' },
    // Round 5 question 28(a): the evidence basis is a PLAN proposed at Gate 3 and confirmed before Gate 5 — a versioned planning decision, not a proof.
    // Once confirmed it changes only through a new revision, which asks for the confirmation again for that claim alone. [ASSUMPTION: R6-Q36]
    { key: 'evidencePlanConfirmedBy', label: 'Evidence plan confirmed by', type: 'user', width: 170, gate: '05', selfAttest: true, sensitive: true },
    { key: 'evidencePlanConfirmedDate', label: 'Evidence plan confirmed on', type: 'date', width: 150, gate: '05' },
    // Gate 08 — the evidence itself exists: a grade can be assigned and a report
    // linked only once testing has produced one.
    // Round 5 question 34(c): the PRELIMINARY grade is recorded at Gate 3 and the final / current one at Gate 8, separately; Gate 8 cannot be the first grade if the
    // evidence was already used at Gate 5. A claim whose grade is D or E, or that has none, is a hypothesis and cannot authorise an efficacy claim. [ASSUMPTION: R6-Q42]
    { key: 'preliminaryEvidenceGrade', label: 'Preliminary evidence grade', type: 'select', width: 130, options: [...EVIDENCE_GRADES], optionHelp: EVIDENCE_GRADE_HELP, gate: '03' },
    // How the evidence applies to THIS product: a passed transferability check, or an explicit inference flag. Decided before Gate 5.
    { key: 'evidenceTransferBasis', label: 'How the evidence applies to this product', type: 'select', width: 260, options: [BASIS_DIRECT, BASIS_CHECKED, BASIS_INFERENCE], gate: '05' },
    { key: 'evidenceGrade', label: 'Final / current evidence grade', type: 'select', width: 130, options: [...EVIDENCE_GRADES], optionHelp: EVIDENCE_GRADE_HELP, gate: '08' },
    { key: 'supportingEvidence', label: 'Supporting evidence / report', type: 'text', width: 200, gate: '08' },
    // Round 5 question 28(a): Gate 8 records what was ACTUALLY demonstrated, which may differ from the plan.
    { key: 'evidenceDemonstrated', label: 'What was actually demonstrated', type: 'textarea', width: 240, gate: '08' },
    // Gate 03 — the Regulatory review C1 makes mandatory for a borderline,
    // therapeutic-adjacent or high-risk claim. The shape is borrowed from D3, the
    // one the team specified themselves for the same situation at Gate 4
    // (assessment + reviewer + date + rationale + evidence); C1 gives no
    // equivalent list. CONFIRMED by Round 4 question 27(a)(b), 2026-08-24 — all
    // five fields and all four outcome values accepted.
    { key: 'regulatoryReviewOutcome', label: 'Regulatory review outcome', type: 'select', width: 190, options: CLAIM_REVIEW_OUTCOMES, gate: '03', accountableFunctions: ['regulatory-claims'] },
    { key: 'regulatoryReviewer', label: 'Regulatory reviewer', type: 'user', width: 150, gate: '03', accountableFunctions: ['regulatory-claims'] },
    { key: 'regulatoryReviewDate', label: 'Review date', type: 'date', width: 130, gate: '03' },
    { key: 'regulatoryReviewRationale', label: 'Review rationale', type: 'textarea', width: 220, gate: '03' },
    // Snapshot of the wording as it stood when the review was recorded — written
    // by the API, never typed, which is why it is not editable. Its only job is to
    // make C1's "varies from previously approved wording" checkable: if the
    // wording above no longer matches this, the review no longer covers it.
    { key: 'reviewedWording', label: 'Wording at review', type: 'textarea', width: 220, gate: '03', editable: false },
    { key: 'regulatoryReviewEvidence', label: 'Review evidence link', type: 'text', width: 160, gate: '03' },
    // Gate 03 — Round 4 question 28(2): a claim that is "New claim — not yet in
    // Claims Library" "triggers Regulatory AND Technical review". The Technical
    // half had no fields at all until 2026-10-04 (SME rule audit B20). Shaped
    // after the five Regulatory fields question 27 accepted; that the Technical
    // review takes the same shape is ours [ASSUMPTION: R5-Q36].
    { key: 'technicalReviewOutcome', label: 'Technical review outcome', type: 'select', width: 190, options: CLAIM_REVIEW_OUTCOMES, gate: '03', accountableFunctions: ['technical-claims'] },
    { key: 'technicalReviewer', label: 'Technical reviewer', type: 'user', width: 150, gate: '03', accountableFunctions: ['technical-claims'] },
    { key: 'technicalReviewDate', label: 'Technical review date', type: 'date', width: 130, gate: '03' },
    { key: 'technicalReviewRationale', label: 'Technical review rationale', type: 'textarea', width: 220, gate: '03' },
    { key: 'technicalReviewEvidence', label: 'Technical review evidence link', type: 'text', width: 160, gate: '03' },
    // Question 18(a): "Approved with Conditions requires the recorded evidence plan and accepted conditions" — for either review.
    { key: 'reviewConditions', label: 'Conditions of the review', type: 'textarea', width: 240, gate: '03', shownWhen: { column: 'regulatoryReviewOutcome', values: ['Approved with Conditions'], or: { column: 'technicalReviewOutcome', values: ['Approved with Conditions'] } } },
    { key: 'reviewConditionsAcceptedBy', label: 'Conditions accepted by', type: 'user', width: 150, gate: '03', selfAttest: true, shownWhen: { column: 'regulatoryReviewOutcome', values: ['Approved with Conditions'], or: { column: 'technicalReviewOutcome', values: ['Approved with Conditions'] } } },
    // Gate 10 — release: "Supported" is what publishedInfoViolations() reads before
    // anything may be published, and the approval is the act of releasing it.
    // Question 30(c) names five states an artwork-linked claim may not be in;
    // three of them are claim states this column has to be able to express.
    // 'Pending' and 'Supported' were the whole vocabulary until 2026-08-29.
    { key: 'status', label: 'Status', type: 'select', width: 150, options: [...CLAIM_STATUSES], gate: '10' },
    { key: 'approvedByDate', label: 'Approved by / date', type: 'text', width: 160, gate: '10' },
  ],
};

// Page: "5. Ingredient Monograph" — one row per material, drawn as the workbook sheet (IngredientMonographTable.tsx).

const MONOGRAPH_FIELDS: RegisterColumn[] = [
  { key: 'inciName', label: 'INCI / chemical name', type: 'text', width: 160 },
  { key: 'tradeNameSupplier', label: 'Trade name & supplier', type: 'text', width: 180 },
  { key: 'gradeSpecConcentration', label: 'Grade / spec / concentration used', type: 'text', width: 200 },
  { key: 'formExtractionProcess', label: 'Form / extraction / process', type: 'textarea', width: 200 },
  { key: 'originStory', label: 'Origin / source story', type: 'textarea', width: 200 },
  { key: 'whyChosen', label: 'Why chosen for this product', type: 'textarea', width: 200 },
  { key: 'patentIpStatus', label: 'Patent / IP status', type: 'textarea', width: 200 },
  { key: 'externalTrialHistory', label: 'External clinical / trial history', type: 'textarea', width: 220 },
  { key: 'studyConditions', label: 'Study conditions (dose, vehicle, population)', type: 'textarea', width: 220 },
  { key: 'evidenceTransfers', label: 'Does evidence transfer?', type: 'textarea', width: 200 },
  { key: 'inferenceVsProof', label: 'Inference vs proof', type: 'textarea', width: 200 },
  { key: 'gapTestNeeded', label: 'Gap / test needed in OUR formula', type: 'textarea', width: 200 },
  { key: 'hcpExplanation', label: 'Professional / HCP explanation', type: 'textarea', width: 220 },
  { key: 'consumerExplanation', label: 'Consumer explanation', type: 'textarea', width: 200 },
  { key: 'wordingToAvoid', label: 'Wording to AVOID', type: 'textarea', width: 200 },
];

export const ingredientMonograph: RegisterConfig = {
  key: 'ingredientMonograph',
  title: 'Ingredient Monograph',
  sheetName: '5. Ingredient Monograph',
  description: 'One monograph per key active/functional ingredient. Fixes the exact material used, provenance, patents, external trial history and how far that evidence transfers to OUR product. Complete at Gate 4/5; feeds the Target Product & Tech and Evidence & Claim Support dossiers and Supplier & Raw Material Evidence.',
  mode: 'register',
  gate: '04/05',
  reviewOwner: REVIEW_SPECS.ri,
  // One row = one monograph. Each field of the workbook sheet has its own "Reference [n] / link" cell, held as <field>Ref.
  columns: MONOGRAPH_FIELDS.flatMap((field) => [
    field,
    { key: `${field.key}Ref`, label: `${field.label} — reference [n] / link`, type: 'text' as const, width: 160 },
  ]),
};

// Page: "6. Evidence & Search Rules" — pure corporate rulebook, all
// editable:false (like Template_Index), no gate — never locks.

export const evidenceHierarchyGrades: RegisterConfig = {
  key: 'evidenceHierarchyGrades',
  title: 'Evidence Hierarchy',
  sheetName: '6. Evidence & Search Rules',
  description: 'How strong is the proof? Applies to every efficacy/claim sheet.',
  mode: 'fixed',
  reviewOwner: REVIEW_SPECS.ri,
  columns: [
    { key: 'grade', label: 'Grade', type: 'text', width: 70, editable: false },
    { key: 'evidenceType', label: 'Evidence type', type: 'textarea', width: 300, editable: false },
    { key: 'whenSupportsClaim', label: 'When it may support a claim', type: 'textarea', width: 260, editable: false },
    { key: 'limitations', label: 'Limitations / conditions', type: 'textarea', width: 280, editable: false },
  ],
  fixedRows: [
    { grade: 'A', evidenceType: 'Systematic review / meta-analysis, or ≥2 well-controlled human RCTs on the FINISHED product or identical formula', whenSupportsClaim: 'Directly supports a strong efficacy/benefit claim for this product', limitations: 'Must be on the finished formula or a matrix-equivalent formula; register + protocol on file' },
    { grade: 'B', evidenceType: 'Single well-controlled human study on the product, OR robust human data on the SAME active at the SAME use level/vehicle', whenSupportsClaim: 'Supports a qualified claim (e.g. "shown to…" with method footnote)', limitations: 'Confirm dose, vehicle and exposure match; note sample size and duration' },
    { grade: 'C', evidenceType: 'Ex-vivo / in-vitro / mechanistic data, or human data on the active in a DIFFERENT vehicle or dose', whenSupportsClaim: 'Supports a mechanism or "designed to" statement only — NOT a finished-product efficacy claim', limitations: 'Flag as inference; cannot stand alone for a consumer efficacy claim' },
    { grade: 'D', evidenceType: 'Ingredient-supplier data, monographs, reviews, or secondary/lay sources', whenSupportsClaim: 'Background & hypothesis generation only', limitations: 'Replace with primary source before claims stage; never sole support' },
    { grade: 'E', evidenceType: 'Traditional use / anecdote / marketing collateral', whenSupportsClaim: 'Not usable to support a regulated claim', limitations: 'Record for context only' },
    { grade: '—', evidenceType: 'Safety evidence (tox, CPSR, patch/HRIPT)', whenSupportsClaim: 'Required for safety substantiation regardless of efficacy grade', limitations: 'Governed by the Safety / PIF sheets, not this efficacy scale' },
  ],
};

export const evidenceTransferabilityRules: RegisterConfig = {
  key: 'evidenceTransferabilityRules',
  title: 'Transferability & Inference Rules',
  sheetName: '6. Evidence & Search Rules',
  description: "Does the evidence actually apply to THIS product? If ANY test fails, the claim is an inference (max Grade C) until confirmed on the finished formula. Per the MBc360 'more than one reference' rule, no single source — and no lay source — may be the sole support for a market claim.",
  mode: 'fixed',
  reviewOwner: REVIEW_SPECS.ri,
  columns: [
    { key: 'test', label: 'Test', type: 'text', width: 140, editable: false },
    { key: 'question', label: 'Question to answer', type: 'textarea', width: 300, editable: false },
    { key: 'passCondition', label: 'PASS = transfers directly', type: 'textarea', width: 220, editable: false },
    { key: 'failCondition', label: 'FAIL = inference only (downgrade grade)', type: 'textarea', width: 240, editable: false },
  ],
  fixedRows: [
    { test: 'Same active', question: 'Is it the same molecule/extract (INCI, chemotype, extraction)?', passCondition: 'Identical active', failCondition: 'Different salt, extract or grade' },
    { test: 'Same dose', question: 'Is the use level >= the level shown effective in the source?', passCondition: 'At or above effective level', failCondition: 'Below effective level or unknown' },
    { test: 'Same vehicle', question: 'Is the carrier/matrix comparable (leave-on vs rinse-off, emulsion type)?', passCondition: 'Comparable vehicle', failCondition: 'Different vehicle -> bioavailability differs' },
    { test: 'Same exposure', question: 'Same site, frequency, duration and user group (incl. infant/maternal)?', passCondition: 'Matches intended use', failCondition: 'Different population or regimen' },
    { test: 'Same endpoint', question: 'Does the source measure the SAME outcome being claimed?', passCondition: 'Same measured endpoint', failCondition: 'Surrogate or different endpoint' },
    { test: 'Combination effect', question: 'Could other ingredients enhance/inhibit the effect?', passCondition: 'No material interaction expected', failCondition: 'Interaction plausible -> test on finished formula' },
  ],
};

export const evidenceSearchStandard: RegisterConfig = {
  key: 'evidenceSearchStandard',
  title: 'Literature-Search & Referencing Standard',
  sheetName: '6. Evidence & Search Rules',
  description: 'How we find and record the evidence. Mandatory for Sheets 1-5 and every efficacy/claim sheet.',
  mode: 'fixed',
  reviewOwner: REVIEW_SPECS.ri,
  columns: [
    { key: 'element', label: 'Element', type: 'text', width: 160, editable: false },
    { key: 'standard', label: 'Standard / requirement', type: 'textarea', width: 320, editable: false },
    { key: 'whatToRecord', label: 'What to record on the sheet', type: 'textarea', width: 220, editable: false },
    { key: 'owner', label: 'Owner', type: 'text', width: 110, editable: false },
  ],
  fixedRows: [
    { element: 'Databases', standard: 'Search recognised sources: PubMed / MEDLINE, Embase, Cochrane, Google Scholar, plus patent (Espacenet, Google Patents) and trial registries (ClinicalTrials.gov, ANZCTR)', whatToRecord: 'List every database searched', owner: 'R&I' },
    { element: 'Search strings', standard: 'Record the exact Boolean strings (active AND endpoint AND population) used per question', whatToRecord: 'Paste full search string(s)', owner: 'R&I' },
    { element: 'Search dates', standard: 'Record the date each search was run and the date range covered', whatToRecord: 'dd-mmm-yyyy run date', owner: 'R&I' },
    { element: 'Inclusion / exclusion', standard: 'Define criteria up front: species, human vs in-vitro, language, study design, dose/vehicle relevance', whatToRecord: 'State criteria + count included/excluded', owner: 'R&I' },
    { element: 'Study identifiers', standard: 'Capture DOI and/or PMID for every journal source; register ID for trials', whatToRecord: 'DOI: 10.xxxx / PMID: xxxxxxx', owner: 'R&I' },
    { element: 'Patent citation', standard: 'Cite as: Applicant, Title, Patent no. (e.g. US1234567B2), grant/priority date', whatToRecord: 'Full patent number + status', owner: 'R&I / Legal' },
    { element: 'Full https links', standard: 'Every reference must carry a full working https link for one-click verification', whatToRecord: 'Paste live URL', owner: 'R&I' },
    { element: 'Two-reference rule', standard: "Confirm each need/claim meets the MBc360 'more than one reference' rule; replace any lay/secondary source with the primary article at claims stage", whatToRecord: 'Tick when >=2 primary sources on file', owner: 'R&I -> Regulatory' },
  ],
};

// The "NPD Front-End Roadmap" sheet has no register of its own any more: its four steps (Section A) and the question and note of each
// part (Section B) are shown on the page of the step they describe, and its Gap Register (Section C) is the review record that
// docs/reference/NPD_Front_End_Gap_Register.md keeps — none of it is per-project data.

// ---------------------------------------------------------------------------
// Registry + categories
// ---------------------------------------------------------------------------

// Round 5 question 22(b)(ii): "Record trends in Post-Market Sources/CAPA: source records, period, market, product/version/batches, number of reports,
// denominator where available, comparison period, interpretation, reviewer/date and action. Do not require an arbitrary universal numerical threshold."
// One row is one trend. Whether it is a meaningful trend is the reviewer's interpretation, never a count compared with a number: a meaningful one brings
// the post-launch review forward (utils/postMarketReview.ts). [ASSUMPTION: R6-Q30]
const postMarketTrends: RegisterConfig = {
  key: 'postMarketTrends',
  title: 'Post-Market Trends',
  sheetName: 'PostMarket_CAPA',
  description:
    'Complaint and signal trends, recorded beside the post-market records they are drawn from. A trend the reviewer concludes is meaningful brings the post-launch review forward; there is no numerical threshold.',
  mode: 'register',
  gate: '12',
  reviewOwner: REVIEW_SPECS.supplyChain,
  columns: [
    { key: 'trendId', label: 'Trend ID', type: 'text', width: 100 },
    { key: 'market', label: 'Market', type: 'market', width: 120 },
    { key: 'periodStart', label: 'Period from', type: 'date', width: 130 },
    { key: 'periodEnd', label: 'Period to', type: 'date', width: 130 },
    { key: 'sourceRecords', label: 'Source records', type: 'textarea', width: 220 },
    { key: 'productVersionBatches', label: 'Product, version and batches', type: 'text', width: 220 },
    { key: 'reportCount', label: 'Number of reports', type: 'number', width: 120 },
    { key: 'denominator', label: 'Denominator (where available)', type: 'number', width: 150 },
    { key: 'comparisonPeriod', label: 'Comparison period', type: 'text', width: 180 },
    { key: 'interpretation', label: 'Interpretation', type: 'textarea', width: 240 },
    { key: 'conclusion', label: 'Conclusion', type: 'select', width: 190, options: [...TREND_CONCLUSIONS] },
    { key: 'reviewer', label: 'Reviewer', type: 'user', width: 150, selfAttest: true },
    { key: 'reviewDate', label: 'Review date', type: 'date', width: 130 },
    { key: 'actionId', label: 'Action taken (Next Action)', type: 'nextActionRef', width: 220 },
    { key: 'action', label: 'Action taken (other)', type: 'textarea', width: 200 },
  ],
};

// Round 5 question 26: one row per incident of something released without approval, or released correctly and later no longer valid. The original incident is
// kept as first recorded; what is decided about it is added. A deviation that leaves a safety, compliance, claims or version mismatch unresolved holds that
// market's Gate 11 release; Gate 12 reviews it; a Critical one unresolved holds the closure of that market's review (utils/deviations.ts). [ASSUMPTION: R6-Q34]
const deviationRecords: RegisterConfig = {
  key: 'deviationRecords',
  title: 'Deviation Records',
  sheetName: 'Published_Info_Approval',
  description:
    'Material released without approval, or released correctly and later no longer valid, is logged here as a deviation — never labelled approved afterwards. The original incident is preserved as first recorded and a deviation is closed, not deleted.',
  mode: 'register',
  gate: '11/12',
  approvalRoute: "The reviewer's own disposition and closure on each deviation",
  drawerTabs: true,
  neverRemoveRows: 'A deviation is a record of what happened: close it, do not delete it.',
  drawerSections: [
    {
      title: 'The incident',
      hint: 'What happened, as first recorded. It cannot be changed once saved.',
      columns: ['deviationId', 'source', 'discoveryDate', 'incidentDate', 'reporter', 'sku', 'market', 'channel', 'claimId', 'contentDescription', 'evidenceLink', 'approvalExpected', 'approvalActual'],
    },
    { title: 'Impact and containment', hint: 'How far it went and what was done about it.', columns: ['scopeOfUse', 'issueType', 'severity', 'impactAssessment', 'containment', 'rootCause', 'owner', 'dueDate'] },
    {
      title: 'Review and closure',
      hint: 'Who reviewed it, what was decided, and how it was closed.',
      columns: ['reviewer', 'disposition', 'acceptedActionId', 'acceptedBy', 'capaId', 'changeId', 'verification', 'closureDecision', 'closureDate'],
    },
  ],
  columns: [
    { key: 'deviationId', label: 'Deviation ID', type: 'text', width: 110, lockedOnceSaved: true },
    { key: 'source', label: 'How it was found', type: 'select', width: 220, options: [...DEVIATION_SOURCES], lockedOnceSaved: true },
    { key: 'discoveryDate', label: 'Discovery date', type: 'date', width: 130, lockedOnceSaved: true },
    { key: 'incidentDate', label: 'Incident date', type: 'date', width: 130, lockedOnceSaved: true },
    { key: 'reporter', label: 'Reporter', type: 'user', width: 150, lockedOnceSaved: true },
    { key: 'sku', label: 'SKU', type: 'text', width: 130, lockedOnceSaved: true },
    { key: 'market', label: 'Market', type: 'market', width: 130, lockedOnceSaved: true },
    { key: 'channel', label: 'Channel', type: 'select', width: 190, options: [...PUBLICATION_CHANNELS], lockedOnceSaved: true },
    { key: 'claimId', label: 'Claim ID', type: 'claimRef', width: 200, lockedOnceSaved: true },
    { key: 'contentDescription', label: 'Content or claim, and its revision', type: 'textarea', width: 240, lockedOnceSaved: true },
    { key: 'evidenceLink', label: 'URL, file or screenshot', type: 'text', width: 220, lockedOnceSaved: true },
    { key: 'approvalExpected', label: 'Approval expected', type: 'text', width: 200, lockedOnceSaved: true },
    { key: 'approvalActual', label: 'Approval actually in place', type: 'text', width: 200, lockedOnceSaved: true },
    { key: 'scopeOfUse', label: 'Scope and duration of use', type: 'textarea', width: 220 },
    { key: 'issueType', label: 'Kind of issue', type: 'select', width: 160, options: [...DEVIATION_ISSUE_TYPES] },
    { key: 'severity', label: 'Severity', type: 'select', width: 110, options: [...DEVIATION_SEVERITIES] },
    { key: 'impactAssessment', label: 'Impact assessment', type: 'textarea', width: 240 },
    { key: 'containment', label: 'Containment and correction', type: 'textarea', width: 240 },
    { key: 'rootCause', label: 'Root cause', type: 'textarea', width: 220, requiredWhen: { column: 'severity', values: ['High', 'Critical'] } },
    { key: 'owner', label: 'Owner', type: 'user', width: 150 },
    { key: 'dueDate', label: 'Due date', type: 'date', width: 120 },
    { key: 'reviewer', label: 'Reviewer', type: 'user', width: 150, selfAttest: true },
    { key: 'disposition', label: 'Disposition', type: 'select', width: 230, options: [...DEVIATION_DISPOSITIONS] },
    { key: 'acceptedActionId', label: 'Carrying action (Next Action)', type: 'nextActionRef', width: 230, requiredWhen: { column: 'disposition', values: ['Accepted under controlled action'] } },
    { key: 'acceptedBy', label: 'Accepted by', type: 'user', width: 150, selfAttest: true, sensitive: true, requiredWhen: { column: 'disposition', values: ['Accepted under controlled action'] } },
    { key: 'capaId', label: 'CAPA / improvement link', type: 'text', width: 170 },
    { key: 'changeId', label: 'Change Control', type: 'changeRef', width: 170 },
    { key: 'verification', label: 'Verification / effectiveness', type: 'textarea', width: 220, requiredWhen: { column: 'disposition', values: ['Closed'] } },
    { key: 'closureDecision', label: 'Closure decision', type: 'textarea', width: 220, requiredWhen: { column: 'disposition', values: ['Closed'] } },
    { key: 'closureDate', label: 'Closure date', type: 'date', width: 130, requiredWhen: { column: 'disposition', values: ['Closed'] } },
  ],
};

// Round 5 question 30: the project's packaging / artwork checklist of market-specific requirements. One row per market the project sells into whose Regulatory
// profile states pack requirements (rows are offered automatically). Gate 6 closes identifying and assigning them; Gate 10 verifies the final artwork /
// dossier; Gate 11 the version approved for release. A filled profile field is not proof of compliance. [ASSUMPTION: R6-Q38]
const PACK_COMPLIANCE_STATUSES = ['Not assessed', 'Compliant', 'Not compliant', 'N/A'] as const;
export const marketPackChecklist: RegisterConfig = {
  key: 'marketPackChecklist',
  title: 'Market Pack Requirements Checklist',
  sheetName: 'Packaging_Specs_Artwork',
  description:
    "The pack requirements Regulatory records on each market's profile, carried into this project's packaging / artwork checklist. Gate 6 closes identifying and assigning them; Gate 10 verifies the final artwork or dossier meets them; Gate 11 verifies the approved version being released. A market profile that merely states requirements is not proof the product complies. If a profile changes, identification and verification must be done again.",
  mode: 'register',
  gate: '06/10/11',
  // Each act is recorded on its row by the person who did it (selfAttest), so there is no second closing ceremony on top.
  approvalRoute: 'Identification and verification are each recorded on the row by the person who did them',
  reviewOwner: REVIEW_SPECS.packaging,
  columns: [
    { key: 'market', label: 'Market', type: 'market', width: 130, unique: true, gate: '06' },
    { key: 'requirements', label: 'Requirements (from the market profile)', type: 'textarea', width: 300, editable: false, computed: true },
    { key: 'profileRevision', label: 'Profile revision', type: 'text', width: 110, editable: false, computed: true },
    { key: 'profileChanged', label: 'Profile changed since?', type: 'text', width: 130, editable: false, computed: true },
    { key: 'owner', label: 'Assigned to', type: 'user', width: 150, gate: '06' },
    { key: 'identifiedBy', label: 'Identified and assigned by', type: 'user', width: 170, selfAttest: true, gate: '06' },
    { key: 'identifiedRevision', label: 'Identified on profile revision', type: 'text', width: 150, editable: false, gate: '06' },
    { key: 'complianceStatus', label: 'Compliance of final artwork / dossier', type: 'select', width: 190, options: [...PACK_COMPLIANCE_STATUSES], gate: '10', accountableFunctions: ['regulatory'] },
    { key: 'complianceEvidence', label: 'Final artwork / dossier evidence', type: 'text', width: 220, requiredWhen: { column: 'complianceStatus', values: ['Compliant'] }, gate: '10', accountableFunctions: ['regulatory'] },
    { key: 'complianceRationale', label: 'Reviewed rationale (N/A)', type: 'textarea', width: 240, requiredWhen: { column: 'complianceStatus', values: ['N/A'] }, gate: '10' },
    { key: 'releaseVerifiedVersion', label: 'Approved version verified for release', type: 'text', width: 200, gate: '11' },
    { key: 'verifiedBy', label: 'Verified by', type: 'user', width: 150, selfAttest: true, gate: '10', accountableFunctions: ['regulatory'] },
    { key: 'verifiedRevision', label: 'Verified on profile revision', type: 'text', width: 150, editable: false, gate: '10' },
    { key: 'notes', label: 'Notes', type: 'textarea', width: 200 },
  ],
};

// Round 5 question 34(d): the transferability of evidence to THIS product, recorded as six structured checks (same active / material identity, dose, vehicle,
// exposure / use, endpoint, combination effects), each Pass, Fail or Unknown — or a justified N/A where a test genuinely does not apply — with its rationale and
// evidence. The overall conclusion (Transferable, or Inference only / insufficient) is DERIVED, and a qualified reviewer confirms it. One row per claim and source.
// [ASSUMPTION: R6-Q42]
export const evidenceTransferability: RegisterConfig = {
  key: 'evidenceTransferability',
  title: 'Transferability Checks',
  sheetName: '4. Evidence & Claim Support',
  description:
    'Does the evidence actually apply to THIS product? Answer the six tests for a source and a claim: Pass, Fail or Unknown, or N/A with a justification, each with its rationale and evidence. The conclusion is derived — any Fail, Unknown or missing answer makes it "Inference only / insufficient" — and a qualified reviewer confirms it. An inference is capped at Grade C and uses the controlled "designed to" wording, subject to Regulatory approval; it cannot rescue a prohibited or unsupported claim.',
  mode: 'register',
  gate: '05/10',
  reviewOwner: REVIEW_SPECS.ri,
  approvalRoute: 'The reviewer confirms each assessment in their own name',
  drawerTabs: true,
  drawerSections: [
    { title: 'Source', hint: 'The claim and the source whose evidence is being tested.', columns: ['transferId', 'claimId', 'sourceRef', 'ingredient'] },
    { title: 'Identity · dose · vehicle', columns: TRANSFER_CHECKS.slice(0, 3).flatMap((c) => [c.key + 'Result', c.key + 'Rationale', c.key + 'Evidence']) },
    { title: 'Exposure · endpoint · combination', columns: TRANSFER_CHECKS.slice(3).flatMap((c) => [c.key + 'Result', c.key + 'Rationale', c.key + 'Evidence']) },
    { title: 'Conclusion', hint: 'Derived from the six answers; the reviewer confirms it.', columns: ['conclusion', 'confirmedBy', 'confirmedDate'] },
  ],
  columns: [
    { key: 'transferId', label: 'Check ID', type: 'text', width: 90 },
    { key: 'claimId', label: 'Claim ID', type: 'claimRef', width: 200 },
    { key: 'sourceRef', label: 'Source: DOI, PMID, URL or report ID', type: 'text', width: 240 },
    { key: 'ingredient', label: 'Ingredient / material', type: 'text', width: 180 },
    ...TRANSFER_CHECKS.flatMap((c) => [
      { key: c.key + 'Result', label: c.label, type: 'select' as const, width: 120, options: [...TRANSFER_RESULTS] },
      { key: c.key + 'Rationale', label: c.label + ' — rationale', type: 'textarea' as const, width: 220 },
      { key: c.key + 'Evidence', label: c.label + ' — evidence', type: 'text' as const, width: 200 },
    ]),
    { key: 'conclusion', label: 'Conclusion (derived)', type: 'select', width: 200, options: [...TRANSFER_CONCLUSIONS], editable: false, computed: true },
    { key: 'confirmedBy', label: 'Confirmed by (qualified reviewer)', type: 'user', width: 190, selfAttest: true, sensitive: true },
    { key: 'confirmedDate', label: 'Confirmed on', type: 'date', width: 130, editable: false },
  ],
};

// Round 5 question 31: where a person records that a register's requirement is met by an approved record they are reusing, or does not apply to this project.
// One row per register; entries in the register itself need no decision. The rules per register are config/registerApplicability.ts. [ASSUMPTION: R6-Q39]
const registerApplicability: RegisterConfig = {
  key: 'registerApplicability',
  title: 'Register Applicability Decisions',
  sheetName: 'Requirements',
  description:
    'Where a register does not need entries on this project, record why: a reviewed "not applicable", or a link to the approved record being reused (its version and applicability confirmed). A register with entries needs no decision. "No claims" is recorded here too, after the label, website and other intended material have been checked.',
  mode: 'register',
  // A decision can be recorded or revised at any gate; the register locks only when the last gate has passed.
  gate: '02/03/04/05/06/07/08/09/10/11/12',
  approvalRoute: 'Each decision is recorded on its row by the person who made it',
  columns: [
    { key: 'register', label: 'Register', type: 'select', width: 260, options: [], unique: true },
    { key: 'decision', label: 'Decision', type: 'select', width: 190, options: ['Reuse approved record', 'Not applicable'] },
    { key: 'rationale', label: 'Reviewed rationale', type: 'textarea', width: 280 },
    { key: 'evidenceLink', label: 'Approved record reused (link)', type: 'text', width: 240, requiredWhen: { column: 'decision', values: ['Reuse approved record'] } },
    { key: 'checkedLabel', label: 'Label checked for claims', type: 'checkbox', width: 130 },
    { key: 'checkedWebsite', label: 'Website checked for claims', type: 'checkbox', width: 130 },
    { key: 'checkedOtherMaterial', label: 'Other intended material checked', type: 'checkbox', width: 150 },
    { key: 'decidedBy', label: 'Decided by', type: 'user', width: 150, selfAttest: true },
    { key: 'decidedOn', label: 'Decided on', type: 'date', width: 130, editable: false },
  ],
};

export const REGISTER_CONFIGS: RegisterConfig[] = [
  evidenceTransferability,
  registerApplicability,
  marketPackChecklist,
  deviationRecords,
  releaseAuthorisation,
  formulationSafetyProfile,
  formulationSafetyMatrix,
  criticalSafetyFindings,
  formulationSafetyFinalSignOff,
  publicationRecord,
  supplierRmEvidence,
  prohibitedIngredients,
  generalRestrictedCaution,
  postMarketTrends,
  pbCautionLimits,
  ingredientSubstitution,
  eyeSafetyEvidence,
  fragranceSafety,
  fragranceAllergenLog,
  microPetEvidence,
  stabilityRelease,
  potencyProcessControl,
  mechanismClaimsMap,
  twinkle5ClaimsMap,
  efficacyAssurance,
  functionalEfficacy,
  clinicalHumanEvidence,
  studyProtocolSetup,
  studyParticipantLog,
  efficacyStudyPlan,
  testReportIndex,
  packagingSpecsArtwork,
  artworkLabelReviewChecklist,
  artworkChangeControl,
  formulaChangeControl,
  aseanPifMap,
  regulatoryChecklistStatus,
  pifChecklistAsean,
  pifEvidenceExport,
  skuClaimsPifRegister,
  pifEvidenceClosure,
  publicationRules,
  publishedInfoApproval,
  medicalSummary,
  medicalReadyAnswerPack,
  hcpEfficacyAnswer,
  hcpTestReportPack,
  batchFormulaTrace,
  productFamilyRegister,
  formulationChangeRegister,
  changeTemplates,
  developmentBrief,
  vulnerableUserAssessment,
  gmpLinks,
  campaignsSocialMedia,
  productDevelopmentProfile,
  productDevelopmentIterations,
  productDevelopmentFeedback,
  releasedLabelRegister,
  labelPlatformRollout,
  labelShipmentVerification,
  templateIndex,
  systemRequirements,
  systemFeedback,
  needsExecutiveBrief,
  needsResearchQuestions,
  needsLiteratureSearchMethod,
  needsAnatomyExposureNotes,
  needsTechnologyTraceability,
  carrierEmollientReview,
  carrierReviewSummary,
  competitorLandscape,
  competitorTestingProtocol,
  currentSolutionsStandardOfCare,
  competitorLandscapeSummary,
  targetProductProfile,
  backbonePlatformTechnology,
  evidencePlanProspective,
  evidenceTestProtocol,
  claimEvidenceTraceability,
  ingredientMonograph,
  evidenceHierarchyGrades,
  evidenceTransferabilityRules,
  evidenceSearchStandard,
];

// ---------------------------------------------------------------------------
// Row identifiers the system assigns
// ---------------------------------------------------------------------------
// Each register's own ID column is generated, never typed: PREFIX-001, PREFIX-002... (see RegisterColumn.autoId). One table, so a prefix
// is changed in one place. CLM follows the workbook's own example (CLM-001); FC was already the Formulation Change Register's prefix;
// the rest are ours.
const AUTO_ROW_IDS: Record<string, { column: string; prefix: string }> = {
  testReportIndex: { column: 'reportId', prefix: 'TR' },
  clinicalHumanEvidence: { column: 'evidenceId', prefix: 'CE' },
  publishedInfoApproval: { column: 'recordId', prefix: 'PI' },
  formulationChangeRegister: { column: 'changeId', prefix: 'FC' },
  campaignsSocialMedia: { column: 'campaignPostId', prefix: 'CP' },
  releasedLabelRegister: { column: 'recordId', prefix: 'LBL' },
  labelPlatformRollout: { column: 'rolloutId', prefix: 'RLT' },
  labelShipmentVerification: { column: 'shipmentId', prefix: 'SHP' },
  needsTechnologyTraceability: { column: 'needId', prefix: 'N' },
  claimEvidenceTraceability: { column: 'claimId', prefix: 'CLM' },
  skuClaimsPifRegister: { column: 'useId', prefix: 'CU' },
  criticalSafetyFindings: { column: 'findingId', prefix: 'SF' },
  regulatoryChecklistStatus: { column: 'componentId', prefix: 'RC' },
  postMarketTrends: { column: 'trendId', prefix: 'MT' },
  evidenceTransferability: { column: 'transferId', prefix: 'TF' },
  needsLiteratureSearchMethod: { column: 'searchId', prefix: 'SR' },
  deviationRecords: { column: 'deviationId', prefix: 'DEV' },
  releaseAuthorisation: { column: 'authorisationId', prefix: 'RA' },
  packagingSpecsArtwork: { column: 'artworkId', prefix: 'ART' },
  studyParticipantLog: { column: 'participantId', prefix: 'P' },
  batchFormulaTrace: { column: 'traceId', prefix: 'BT' },
};

// The Applicability Decisions register offers every register that can take a decision, by its title.
{
  const column = registerApplicability.columns.find((c) => c.key === 'register');
  if (column) column.options = registersWithDecisions().map((key) => REGISTER_CONFIGS.find((c) => c.key === key)?.title ?? key);
}

for (const config of REGISTER_CONFIGS) {
  const auto = AUTO_ROW_IDS[config.key];
  if (!auto) continue;
  const column = config.columns.find((c) => c.key === auto.column);
  if (!column) throw new Error(`AUTO_ROW_IDS: ${config.key} has no column ${auto.column}`);
  column.autoId = { prefix: auto.prefix, digits: 3 };
  column.editable = false;
  column.unique = true;
}

// The ID a new row WILL get, shown in the draft before it is saved: the next number after the highest in the rows being edited.
// Only a preview — the server assigns the real one on save (assignAutoIds), which is the same number unless somebody else saved first.
export function previewAutoIds(config: RegisterConfig, rows: RegisterRow[]): RegisterRow[] {
  let out = rows;
  for (const column of config.columns.filter((c) => c.autoId)) {
    const { prefix, digits = 3 } = column.autoId!;
    const key = column.key;
    const re = new RegExp(`^${prefix}-([0-9]+)$`);
    let next = Math.max(0, ...out.map((r) => Number(re.exec(String(r[key] ?? '').trim())?.[1] ?? 0))) + 1;
    out = out.map((r) => (String(r[key] ?? '').trim() === '' ? { ...r, [key]: `${prefix}-${String(next++).padStart(digits, '0')}` } : r));
  }
  return out;
}

// Assign the identifiers of a register save: a row keeps an ID only when the register already held it (once each); every other row
// gets the next number after the highest in use. Pure, so the server applies it and a check can run it.
export function assignAutoIds(config: RegisterConfig, committed: RegisterRow[], incoming: RegisterRow[]): RegisterRow[] {
  let rows = incoming;
  for (const column of config.columns.filter((c) => c.autoId)) {
    const { prefix, digits = 3 } = column.autoId!;
    const key = column.key;
    const number = (v: unknown) => {
      const m = new RegExp(`^${prefix}-([0-9]+)$`).exec(String(v ?? '').trim());
      return m ? Number(m[1]) : undefined;
    };
    const known = new Set(committed.map((r) => String(r[key] ?? '').trim()).filter((v) => number(v) !== undefined));
    const used = new Set<string>();
    rows = rows.map((r) => {
      const v = String(r[key] ?? '').trim();
      if (v && known.has(v) && !used.has(v)) {
        used.add(v);
        return r;
      }
      return { ...r, [key]: '' };
    });
    let next = Math.max(0, ...[...known].map((v) => number(v)!)) + 1;
    rows = rows.map((r) => (String(r[key] ?? '') === '' ? { ...r, [key]: `${prefix}-${String(next++).padStart(digits, '0')}` } : r));
  }
  return rows;
}


// ---------------------------------------------------------------------------
// Fill-in hints of the NPD Front-End sheets
// ---------------------------------------------------------------------------
// The hint text each empty cell of the v2 workbook's sheets 1-4 carries, shown as the cell's placeholder (square brackets
// dropped, sheet numbers and person-prefixed tab names written as the sheet's own name). Held in one table, keyed by register and
// column, so the register definitions above stay the structure alone. A fixed-row register whose hint differs per row names the
// column that holds the row's label (`by`) and gives the hint for each label.

const REFERENCE_HINT = 'Reference number or full https link';

type PlaceholderHint = string | NonNullable<RegisterColumn['placeholderBy']>;

const rowHints = (by: string, values: Record<string, string>): PlaceholderHint => ({ column: by, values });

const PLACEHOLDER_HINTS: Record<string, Record<string, PlaceholderHint>> = {
  needsResearchQuestions: {
    need: 'Need',
    researchQuestion: 'In <population>, does <exposure/ingredient> vs <comparator> change <endpoint>?',
    population: 'Population',
    endpoint: 'Endpoint and instrument',
    evidenceFound: 'Summary and evidence quality',
    reference: REFERENCE_HINT,
  },
  needsLiteratureSearchMethod: {
    searchString: 'Search string used',
    inclusionCriteria: 'Inclusion criteria',
    exclusionCriteria: 'Exclusion criteria',
    recordsScreenedIncluded: 'Number screened / number included',
    notes: 'Notes',
  },
  needsAnatomyExposureNotes: {
    notes: rowHints('topic', {
      'Relevant anatomy / physiology': 'e.g. skin barrier / TEWL / infant skin thinness / scalp exposure',
      'Exposure science (dose, frequency, surface area, hand-to-mouth, occlusion)': 'Dose, frequency, surface area, hand-to-mouth, occlusion',
      'Population-specific analysis (infant vs adult vs pregnant/BF differences)': 'Infant vs adult vs pregnant/breastfeeding differences',
      'Contradictory or null evidence found': 'Record honestly what did NOT show benefit',
      'Disease vs cosmetic boundary': 'Where does a cosmetic claim stop and a therapeutic claim begin?',
      'Evidence gaps & research priorities': 'What is still unknown; what to test first',
    }),
  },
  needsTechnologyTraceability: {
    needId: 'Need ID',
    need: 'Need',
    designImplication: 'Design implication',
    technologyDirection: 'Technology direction',
    criticalAttribute: 'Critical attribute and target',
    reference: REFERENCE_HINT,
  },
  competitorLandscape: {
    whySelected: 'Reason and category role',
    brandProduct: 'Brand and exact SKU',
    countryRetailer: 'Country / retailer',
    batchLotExpiry: 'Batch / lot / expiry',
    priceCostPerUse: 'Price / cost per use',
    labelArchivedLink: 'Y/N and link',
    doseFrequency: 'Dose and frequency',
    exactClaims: 'Claims and qualifications',
    fullInci: 'INCI',
    activesPercent: 'Actives and %',
    patents: 'Patent numbers',
    publicationsTrials: 'References / NCT numbers',
    disclosedTesting: 'What testing',
    packagingDosingPerformance: 'Packaging performance',
    strengthsWeaknesses: 'Strengths, weaknesses and uncertainties',
  },
  competitorTestingProtocol: {
    method: 'Method',
    ourResult: 'Result',
    competitorResult: 'Result',
    acceptanceTarget: 'Target',
    notes: 'Notes',
  },
  currentSolutionsStandardOfCare: {
    whyUsersDoIt: 'Why',
    whatWorks: 'What works',
    whatFails: 'What fails',
    medicalRecommendation: 'Recommendation',
    gapJustifyingProduct: 'The real unmet gap',
    reference: 'Full https link',
    designDecision: 'Max Biocare decision',
  },
  competitorLandscapeSummary: {
    answer: rowHints('topic', {
      'Our position vs best competitor': 'Where we win, lose or match',
      'Demonstrated unmet need (not just an internal idea)': 'State the evidence-based gap',
      'Superiority target the backbone technology must beat': 'The specific bar to clear',
    }),
  },
  targetProductProfile: {
    minimum: rowHints('attribute', {
      'Core efficacy endpoint': 'e.g. measurable improvement in target parameter',
      'Onset / time to benefit': 'e.g. within X days',
      'Safety / tolerability (incl. infant contact)': 'Zero unacceptable AEs; maternal and baby-contact safe',
      'Sensory / usability': 'Minimum acceptable sensory',
      'Stability / shelf life': 'Minimum months at target conditions',
      'Cost / margin': 'Maximum COGS to hit margin',
      'Claim(s) to be supported': 'Minimum defensible claim',
    }),
    target: rowHints('attribute', {
      'Core efficacy endpoint': 'Target value and timepoint',
      'Onset / time to benefit': 'X days',
      'Safety / tolerability (incl. infant contact)': 'Target tolerability',
      'Sensory / usability': 'Target sensory profile',
      'Stability / shelf life': 'Target months',
      'Cost / margin': 'Target COGS',
      'Claim(s) to be supported': 'Target claim set',
    }),
    ideal: rowHints('attribute', {
      'Core efficacy endpoint': 'Stretch value',
      'Onset / time to benefit': 'Faster',
      'Safety / tolerability (incl. infant contact)': 'Best-in-class',
      'Sensory / usability': 'Delightful',
      'Stability / shelf life': 'Stretch',
      'Cost / margin': 'Lower',
      'Claim(s) to be supported': 'Ideal claim',
    }),
    unacceptable: rowHints('attribute', {
      'Core efficacy endpoint': 'Below this = fail',
      'Onset / time to benefit': 'No benefit by X',
      'Safety / tolerability (incl. infant contact)': 'Any serious AE or prohibited ingredient',
      'Sensory / usability': 'Sensory that breaks the ritual',
      'Stability / shelf life': 'Fails the stability spec',
      'Cost / margin': 'Above the margin ceiling',
      'Claim(s) to be supported': 'Claim without evidence',
    }),
    measurementMethod: rowHints('attribute', {
      'Core efficacy endpoint': 'Instrument / clinical / in-vitro method and reference',
      'Onset / time to benefit': 'Study design and endpoint',
      'Safety / tolerability (incl. infant contact)': 'HRIPT / patch / PB caution check',
      'Sensory / usability': 'Consumer panel method',
      'Stability / shelf life': 'ICH stability protocol',
      'Cost / margin': 'Costing_Calc link',
      'Claim(s) to be supported': 'Evidence Plan & Claim Support link',
    }),
  },
  backbonePlatformTechnology: {
    answer: rowHints('question', {
      'Precise problem being solved': 'State the exact physiological/functional problem, from Needs & Scientific Basis',
      'Routes / platforms considered': 'List the candidate technologies, carriers and actives evaluated',
      'Selected platform & why': 'The chosen backbone and the reasoning it won',
      'Mechanism of action': 'How it works at skin/biological level',
      'Why SUPERIOR to current market': 'The specific, demonstrable advantage vs competitors in Competitor Landscape: faster, gentler, higher potency, novel delivery',
      'Critical-to-quality attributes': 'The parameters that MUST be controlled for it to work; feeds Potency_Process_Control',
      'Evidence maturity': 'Proven / emerging / theoretical; grade using the Evidence Hierarchy & Search Rules',
      'Patent / IP landscape': 'Own IP, freedom to operate, competitor patents to design around',
      'SKU / portfolio transfer': 'Which other products this platform can carry into; feeds portfolio architecture',
    }),
    reference: REFERENCE_HINT,
  },
  evidencePlanProspective: {
    claim: 'Intended claim',
    endpoint: 'Objective endpoint',
    comparator: 'Placebo / competitor / baseline',
    method: 'In-vitro / clinical / consumer',
    minAcceptableResult: 'Pass threshold and timepoint',
    failureDefinition: 'What counts as fail',
  },
  evidenceTestProtocol: {
    testMethod: 'Method reference',
    sampleSizeRationale: 'Sample size and justification',
    conditionsTimepoints: 'Conditions',
    acceptanceLimit: 'Limit',
    reportLink: 'Test_Report_Index link',
  },
  gmpLinks: {
    notes: rowHints('linkedGateSheet', {
      'Gate 10 / Gate 11 / PIF': 'Link only; do not recreate in MBc360',
      'Formula BOM / Gate 11': 'GMP team maintains the master file',
      'Gate 11': 'Link the current approved schedule or batch plan',
      'Batch Formula Trace': 'Required for production/release traceability',
      'Microbiology & PET Evidence / Stability, Compatibility & Release Evidence': 'pH, temperature, hold time, mixing/fill records',
      'Stability, Compatibility & Release Evidence / PIF Evidence Export': 'Attach or link the controlled report for the PIF',
      'Post-Market / CAPA / Change Control': 'Closure remains in GMP/QMS',
    }),
  },
  carrierEmollientReview: {
    ingredientName: 'Ingredient name',
    role: 'Role in the formula, e.g. primary carrier, light emollient, antioxidant',
    assessment: "Assessment for the target user's skin: is it appropriate, gentle, suitable?",
    reference: 'Reference link (full https)',
  },
  carrierReviewSummary: {
    answer: rowHints('topic', {
      'Overall verdict — is the carrier system correct?': 'Overall verdict on the carrier/emollient system, e.g. sound / needs fixes. Summarise the backbone logic.',
      '#1 priority fix': 'Record the single most important carrier change for this user group, with the reason and evidence.',
      '#2 consider': 'Second improvement, e.g. reduce/replace an ingredient, with rationale.',
      '#3 keep & possibly lift': 'Note any ingredient(s) to retain or increase, with rationale.',
      'Actives (separate from carriers)': 'Note which actives are retained or excluded and why. Cross-reference the references on Needs & Scientific Basis for evidence.',
    }),
  },
  claimEvidenceTraceability: {
    approvedWording: 'Exact approved wording',
    mechanism: 'Platform mechanism',
    supportingEvidence: 'Report link / DOI / PMID',
    approvedByDate: 'Approver and date',
  },
};

for (const config of REGISTER_CONFIGS) {
  const hints = PLACEHOLDER_HINTS[config.key];
  if (!hints) continue;
  for (const column of config.columns) {
    const hint = hints[column.key];
    if (hint === undefined) continue;
    if (typeof hint === 'string') column.placeholder = hint;
    else column.placeholderBy = hint;
  }
}


// Owner-prefixed tab names + "REVIEW OWNER" strings transcribed from the V18
// workbook, keyed by the historical (unprefixed) sheetName. The app does not
// read the workbook at runtime, so sheetName is only a display/reference label.
// `key` is unchanged to keep persisted localStorage data valid.
const SHEET_METADATA: Record<string, { workbookTab: string; reviewOwner: ReviewOwnerSpec }> = {
  Supplier_RM_Evidence: { workbookTab: 'Chidkamon-Supplier_RM', reviewOwner: REVIEW_SPECS.rawMaterial },
  Ingredient_Substitution: { workbookTab: 'Chidkamon-Ingred_Substit', reviewOwner: REVIEW_SPECS.rawMaterial },
  Product_Family_Register: { workbookTab: 'Chidkamon-Prod_Family_Reg', reviewOwner: REVIEW_SPECS.rawMaterial },
  Prohibited_Ingredients: { workbookTab: 'ChiChu-Prohibited_Ingred', reviewOwner: REVIEW_SPECS.regulatoryWithRi },
  PB_Caution_Limits: { workbookTab: 'ChiChu-PB_Caution_Limits', reviewOwner: REVIEW_SPECS.regulatory },
  Fragrance_Safety: { workbookTab: 'ChiChu-Fragrance_Safety', reviewOwner: REVIEW_SPECS.regulatory },
  ASEAN_PIF_Map: { workbookTab: 'ChiChu-ASEAN_PIF_Map', reviewOwner: REVIEW_SPECS.regulatory },
  PIF_Checklist_ASEAN: { workbookTab: 'ChiChu-PIF_Checklist', reviewOwner: REVIEW_SPECS.regulatory },
  PIF_Evidence_Export: { workbookTab: 'ChiChu-PIF_Evid_Export', reviewOwner: REVIEW_SPECS.regulatory },
  SKU_Claims_PIF_Register: { workbookTab: 'ChiChu-SKU_Claims_PIF', reviewOwner: REVIEW_SPECS.regulatory },
  PIF_Evidence_Closure: { workbookTab: 'ChiChu-PIF_Evid_Closure', reviewOwner: REVIEW_SPECS.regulatory },
  Published_Info_Approval: { workbookTab: 'ChiChu-Published_Info_Ap', reviewOwner: REVIEW_SPECS.regulatory },
  // 2026-08-27: a user report ("sidebar 'Quality' group lists far more items
  // than Sankar's real tab prefix accounts for") led to checking these 5
  // workbookTab strings against `xl/workbook.xml` — but against the WRONG
  // file (the original V18 workbook, not v2). V18 and v2 disagree on exactly
  // these 5 tab prefixes (confirmed: everything else across all ~50 shared
  // sheets is identical between the two files) — apparently a naming pass
  // that landed differently in each. **v2 is the sole authoritative source**
  // per the project owner (2026-08-27): V18 must no longer be used at all.
  // So the values below match v2's `xl/workbook.xml`, not V18's.
  //
  // This also exposed a real, separate bug: Formulation_Safety's reviewOwner
  // was `REVIEW_SPECS.formulation` (Tuan) even though its own tab prefix has
  // always been George's — it sits inside v2's contiguous George- block
  // (between Product_Evid_Summ and Mechanism_Claims), nowhere near Tuan's
  // block, and every neighbour in that block is REVIEW_SPECS.ri. This is a
  // transcription accuracy fix, not a business-rule call — reading the
  // authoritative file correctly is dev's own job, not a question for the
  // SME team (project owner, 2026-08-27).
  Formulation_Safety: { workbookTab: 'George-Formulation_Safety', reviewOwner: REVIEW_SPECS.ri },
  Formula_Change_Control: { workbookTab: 'Tuan-Formula_Chg_Control', reviewOwner: REVIEW_SPECS.formulation },
  Formulation_Change_Register: { workbookTab: 'Tuan-Formulation_Chg_Reg', reviewOwner: REVIEW_SPECS.formulation },
  Batch_Formula_Trace: { workbookTab: 'Tuan-Batch_Formula_Trace', reviewOwner: REVIEW_SPECS.formulation },
  Product_Development_Report: { workbookTab: 'Tuan-Product_Dev_Report', reviewOwner: REVIEW_SPECS.formulationProductDevReport },
  // Same mismatch as Formulation_Safety above, same fix — both tabs sit in
  // v2's George- block, not anywhere near a Sankar-prefixed tab (which per
  // v2 appears exactly once in the whole workbook, on Stability_Release —
  // see the qualityStability note below).
  Test_Report_Index: { workbookTab: 'George-Test_Report_Index', reviewOwner: REVIEW_SPECS.ri },
  Eye_Safety_Evidence: { workbookTab: 'George-Eye_Safety_Evid', reviewOwner: REVIEW_SPECS.ri },
  Micro_PET_Evidence: { workbookTab: 'Sekar-Micro_PET_Evidence', reviewOwner: REVIEW_SPECS.qualityGmpPet },
  // Stability_Release is 'Sankar-' in v2 (unlike GMP_Links/Micro_PET_Evidence
  // above, which are 'Sekar-') — its reviewOwner used to say quality-gmp
  // (Sekar) anyway, contradicting its own tab; corrected in reviewers.ts
  // (qualityGmpStability -> qualityStability, owner quality-gmp -> quality).
  // Stays filed under the "Quality & GMP" nav group regardless — content-
  // grouped with GMP_Links/Micro_PET_Evidence (release-readiness evidence),
  // same pattern as R&I sheets filed under "Quality" — the corrected owner
  // is what makes it badge "· Quality" there instead of silently reading as
  // Sekar's own.
  Stability_Release: { workbookTab: 'Sankar-Stability_Release', reviewOwner: REVIEW_SPECS.qualityStability },
  GMP_Links: { workbookTab: 'Sekar-GMP_Links', reviewOwner: REVIEW_SPECS.qualityGmp },
  Mechanism_Claims_Map: { workbookTab: 'George-Mechanism_Claims', reviewOwner: REVIEW_SPECS.ri },
  Twinkle5_Claims_Map: { workbookTab: 'George-Twinkle5_Claims', reviewOwner: REVIEW_SPECS.ri },
  Efficacy_Assurance: { workbookTab: 'George-Efficacy_Assur', reviewOwner: REVIEW_SPECS.ri },
  Functional_Efficacy: { workbookTab: 'George-Functional_Effic', reviewOwner: REVIEW_SPECS.ri },
  Clinical_Human_Evidence: { workbookTab: 'George-Clinical_Human_Ev', reviewOwner: REVIEW_SPECS.ri },
  Study_Protocol: { workbookTab: 'George-Study_Protocol', reviewOwner: REVIEW_SPECS.ri },
  Efficacy_Study_Plan: { workbookTab: 'George-Efficacy_Std_Plan', reviewOwner: REVIEW_SPECS.ri },
  Potency_Process_Control: { workbookTab: 'George-Potency_Proc_Ctrl', reviewOwner: REVIEW_SPECS.ri },
  Medical_Summary: { workbookTab: 'George-Medical_Summary', reviewOwner: REVIEW_SPECS.ri },
  Packaging_Specs_Artwork: { workbookTab: 'Lily-Packaging_Specs_Art', reviewOwner: REVIEW_SPECS.packaging },
  Artwork_Change_Control: { workbookTab: 'Lily-Artwork_Chg_Control', reviewOwner: REVIEW_SPECS.packaging },
  HCP_Efficacy_Answer: { workbookTab: 'Nguyen-HCP_Efficacy_Ans', reviewOwner: REVIEW_SPECS.salesMarketing },
  HCP_Test_Report_Pack: { workbookTab: 'Nguyen-HCP_Test_Rpt_Pack', reviewOwner: REVIEW_SPECS.salesMarketing },
  Change_Templates: { workbookTab: 'Nguyen-Change_Templates', reviewOwner: REVIEW_SPECS.salesMarketing },
  Campaigns_Social_Media: { workbookTab: 'Nguyen-Campaigns_Social', reviewOwner: REVIEW_SPECS.salesMarketing },
};

for (const config of REGISTER_CONFIGS) {
  const meta = SHEET_METADATA[config.sheetName];
  if (meta) {
    // Only the PROVENANCE gets the prefixed tab name; `sheetName` stays neutral.
    // Until 2026-08-20 this line overwrote `sheetName` itself, so a person's
    // name reached the sidebar, My Sheets and the Sheet Map as though that
    // person owned the sheet on every project.
    config.workbookTab = meta.workbookTab;
    config.reviewOwner = meta.reviewOwner;
  }
}

export function getRegisterConfig(key: string): RegisterConfig | undefined {
  return REGISTER_CONFIGS.find((r) => r.key === key);
}

// A brand-new row of a register, as both the web table's "Add row" and the
// server's Cosmetri import stub create it — one definition, so the two cannot
// start a row differently (moved here from apps/web/src/store/factory.ts on
// 2026-10-04 when the import moved server-side).
export function createEmptyRegisterRow(registerKey: string): RegisterRow {
  const config = getRegisterConfig(registerKey);
  const row: RegisterRow = {};
  if (!config) return row;
  for (const col of config.columns) {
    // An explicit config default wins: D4 needs a new Supplier & RM Evidence row
    // to read "Incomplete — evidence review required" from the moment it exists,
    // and that has to hold for a row a person adds as much as for a Cosmetri
    // import stub — both are equally unreviewed.
    if (col.defaultValue !== undefined) row[col.key] = col.defaultValue;
    else if (col.type === 'checkbox') row[col.key] = false;
    // 'Not Started' only where the column offers it (the workbook's Campaigns sheet, for one, has its own list).
    else if (col.key === 'status' && (col.options as readonly string[] | undefined)?.includes('Not Started')) row[col.key] = 'Not Started';
  }
  return row;
}

// ---------------------------------------------------------------------------
// Navigation groupings
// ---------------------------------------------------------------------------
// The Evidence-register section of the sidebar groups by RESPONSIBILITY
// (department/role) — owner-neutral (no person names, so staff turnover /
// handover doesn't change the navigation) and covers EVERY workbook sheet of
// that department, including ones the app hosts on a dedicated page (BOM &
// Costing, Formulation Safety, Evidence Summary, Panel Feedback, Change
// Control, Post-Market) rather than as an evidence register.
// (A "by type/topic" alternative grouping existed earlier but was removed —
// department is the one authoritative axis.)

// A single navigable workbook sheet inside a group.
//  - registerKey set  -> opens the register hub (`registers/reg/:registerKey`)
//  - page set         -> opens a project-scoped page (`/projects/:id/:page`)
//  - href set         -> opens an absolute route (e.g. the global Change Control)
export interface NavItem {
  title: string;
  sheetName?: string; // owner-neutral, as on RegisterConfig
  workbookTab?: string; // literal V18 tab, provenance only
  registerKey?: string;
  page?: string;
  href?: string;
  gate?: string; // '04', '04/07', or 'ALL'
  // A dedicated page that renders several registers on one screen: their keys,
  // so search can find the page by a register's own title ("Claim -> Evidence
  // Traceability") rather than only by the page's. Keep in step with the
  // registers the page imports.
  contains?: string[];
  // A reference page that is reachable by link (and search, and the Sheet Map) but is NOT listed in the sidebar menu or the group
  // overview — standing rules that other pages link to, which only distract when they sit beside the sheets people work in.
  hidden?: boolean;
  // Only set for a page-based item (no registerKey) whose real owner differs
  // from its containing group's default — a register item's owner already
  // comes from its own RegisterConfig via registerKey (2026-08-27).
  reviewOwner?: ReviewOwnerSpec;
}

// Short gate label for a sheet: 'All' when it spans every gate, 'G04/07' for
// one or more specific gates, null when it isn't tied to a gate.
export function formatGate(gate?: string): string | null {
  if (!gate) return null;
  if (gate.toUpperCase() === 'ALL') return 'All';
  return `G${gate}`;
}

export interface NavGroup {
  key: string;
  title: string;
  description?: string;
  reviewOwner?: ReviewOwnerSpec; // department head + co-sign (composed per project)
  items: NavItem[];
}

// A workbook sheet name ("Supplier_RM_Evidence") -> the page of this app that replaced it. Where one sheet became several pages, the
// one that carries the sheet's name is chosen.
const SHEET_PAGE_OVERRIDES: Record<string, string> = {};
// Cell text writes the sheet "Change_Control_Comm"; its nav item's sheet name is the workbook tab's own "Change_Ctrl_Comm".
// The Template Index writes the feedback sheet as "Product_Feedback_Form"; its page is Product / Sample Feedback.
const SHEET_NAME_ALIASES: Record<string, string> = { Change_Control_Comm: 'Change_Ctrl_Comm', Product_Feedback_Form: 'Product_Feedback' };
export interface SheetRef {
  text: string;
  item?: NavItem;
}
export function resolveSheetRefs(value: string): SheetRef[] {
  const items = getNavGroups().flatMap((g) => g.items);
  return value
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      // Only a workbook sheet name (words joined by underscores) is looked up; "literature/evidence link" stays as written.
      if (!/^[A-Za-z0-9]+(_[A-Za-z0-9]+)+$/.test(part)) return { text: part };
      const override = SHEET_PAGE_OVERRIDES[part];
      const item = override ? items.find((i) => i.registerKey === override) : items.find((i) => i.sheetName === (SHEET_NAME_ALIASES[part] ?? part));
      return item ? { text: item.title, item } : { text: part };
    });
}

// Resolve a NavItem to a concrete route for the given project.
export function navItemHref(item: NavItem, projectId: string): string {
  if (item.registerKey) return `/projects/${projectId}/registers/reg/${item.registerKey}`;
  if (item.href) return item.href;
  if (item.page) return `/projects/${projectId}/${item.page}`;
  return `/projects/${projectId}`;
}

function registerNavItem(registerKey: string): NavItem | null {
  const config = getRegisterConfig(registerKey);
  if (!config) return null;
  return {
    title: config.title,
    sheetName: config.sheetName,
    workbookTab: config.workbookTab,
    registerKey,
    gate: config.gate,
  };
}

// A department item is either a register (its key) or a dedicated page.
// `sheetName` is optional (matching NavItem): almost every entry maps to a
// real workbook tab, but an app-only page with no Excel counterpart (e.g. the
// Gate Rules & Sheet Map, which is generated from config, not transcribed
// from a sheet) must be able to omit it rather than invent one — the sheet map
// itself is built by sheetName, so a placeholder would show up there as a
// workbook sheet that doesn't exist.
// `reviewOwner` is optional and only needed when a dedicated-page item's real
// owner differs from its containing group's default (2026-08-27) — a plain
// register item gets this for free via its own RegisterConfig, but a
// page-based item (`page` set, no `registerKey`) had no way to carry one at
// all, so the sidebar's owner-mismatch badge (App.tsx) could never fire for
// it — found when "Formulation Safety" (really Tuan/Formulation's, per
// SHEET_METADATA above and the real workbook tab) sat under the "Quality"
// group with no badge, silently reading as Quality's own.
type RawDeptItem =
  | string
  | {
      title: string;
      sheetName?: string;
      workbookTab?: string;
      page?: string;
      href?: string;
      gate?: string;
      reviewOwner?: ReviewOwnerSpec;
      contains?: string[];
      hidden?: boolean;
    };

interface RawDept {
  key: string;
  title: string;
  description?: string;
  reviewOwner?: ReviewOwnerSpec;
  items: RawDeptItem[];
}

// Full workbook, grouped by responsible department (see the source workbook's
// owner-prefixed tabs). Dedicated-page sheets link to the page that hosts them.
const DEPARTMENTS: RawDept[] = [
  {
    // NPD Front-End Roadmap (v2 workbook, 2026-07-24) — the 4-step scientific
    // front-end (Needs -> Competitor Landscape -> Target Product & Tech ->
    // Evidence Plan) that must be signed off before Formula BOM/Gate 5 (see
    // gateReadiness.ts SG05 Mandatory items). Placed first since it precedes
    // every other department's work chronologically.
    //
    // Owner changed from 'ri' (R&I) to 'project-manager' (Chris) on
    // 2026-08-27, per the company's real org structure supplied by the
    // project owner — this content is genuinely the Project Manager's, not a
    // placeholder R&I attribution. Title renamed from "NPD Front-End
    // Roadmap" to "Project Manager" the same day (user-requested) once the
    // owner became Chris rather than George — the sheet-name link the old
    // title existed to preserve no longer applies now that this group also
    // hosts content with no single workbook-sheet identity (see the 3 items
    // below).
    //
    // developmentBrief and vulnerableUserAssessment (2026-08-27,
    // user-requested) are 2 of only 3 registers in the whole app with no real
    // workbook tab behind them at all — each exists purely because an SME
    // confirmation (Round 3 B4 and Round 3 B5 respectively) said the app
    // needed a place to record something the workbook itself has no cell
    // for. Both are Gate 02 content (Phase 1, before formula lock), which is
    // why they belong with the Project Manager's own front-end work rather
    // than with whichever group they were previously defaulting into for
    // lack of a better home (developmentBrief was filed under Sales &
    // Marketing/Nguyen, vulnerableUserAssessment under Production
    // Support/Sankar via a stale reviewOwner nobody had verified). The third
    // such register, regulatoryChecklistStatus, was briefly filed here too
    // but moved to dept-regulatory the same day — it's Gate 10 content, a
    // genuinely different stage, and belongs with Regulatory Affairs
    // Manager/Chi Chu instead (see the note there).
    key: 'dept-npd-frontend',
    title: 'Project Manager',
    description: 'Needs & scientific basis, competitor landscape, target product profile/tech platform, evidence planning and development brief / vulnerable-user screening.',
    reviewOwner: REVIEW_SPECS.npdFrontEnd,
    items: [
      { title: 'Needs & Scientific Basis', sheetName: '1. Needs & Scientific Basis', page: 'needs-scientific-basis', gate: '02', contains: ['needsExecutiveBrief', 'needsResearchQuestions', 'needsLiteratureSearchMethod', 'needsAnatomyExposureNotes', 'needsTechnologyTraceability'] },
      { title: 'Competitor Landscape', sheetName: '2. Competitor Landscape', page: 'competitor-landscape', gate: '03', contains: ['currentSolutionsStandardOfCare', 'competitorLandscape', 'competitorLandscapeSummary', 'competitorTestingProtocol'] },
      { title: 'Target Product & Tech Platform', sheetName: '3. Target Product & Tech', page: 'target-product-tech', gate: '05', contains: ['targetProductProfile', 'backbonePlatformTechnology'] },
      { title: 'Evidence Plan & Claim Support', sheetName: '4. Evidence & Claim Support', page: 'evidence-claim-support', gate: '05/08', contains: ['evidencePlanProspective', 'evidenceTestProtocol', 'claimEvidenceTraceability', 'evidenceTransferability'] },
      'ingredientMonograph',
      { title: 'Evidence Hierarchy & Search Rules', sheetName: '6. Evidence & Search Rules', page: 'evidence-search-rules', hidden: true, contains: ['evidenceHierarchyGrades', 'evidenceSearchStandard', 'evidenceTransferabilityRules'] },
      'developmentBrief',
      'vulnerableUserAssessment',
      { title: 'Carrier / Emollient System Review', sheetName: 'Ingredient Review', workbookTab: 'Chris Ingredient Review', page: 'carrier-emollient-review', gate: '02', contains: ['carrierEmollientReview', 'carrierReviewSummary'] },
    ],
  },
  {
    key: 'dept-formulation',
    title: 'Formulation',
    description: 'Formula BOM, change control/registers, batch traceability and the product development report.',
    reviewOwner: REVIEW_SPECS.formulation,
    items: [
      { title: 'Formula BOM', sheetName: 'Formula_BOM', workbookTab: 'Tuan-Formula_BOM', page: 'bom/formula', gate: '05' },
      'batchFormulaTrace',
      'formulationChangeRegister',
      'formulaChangeControl',
      { title: 'Product Development Report', sheetName: 'Product_Development_Report', workbookTab: 'Tuan-Product_Dev_Report', page: 'product-development-report', gate: '04/05/08', reviewOwner: REVIEW_SPECS.formulationProductDevReport, contains: ['productDevelopmentProfile', 'productDevelopmentIterations', 'productDevelopmentFeedback'] },
    ],
  },
  {
    key: 'dept-quality-gmp',
    title: 'Quality & GMP',
    description: 'GMP manufacturing links and microbiology/PET evidence.',
    reviewOwner: REVIEW_SPECS.qualityGmpPet,
    // Stability_Release moved out to dept-production-support (2026-08-27) —
    // its real tab is Sankar's, not Sekar's, confirmed as two different
    // people (see reviewers.ts).
    items: ['gmpLinks', 'microPetEvidence'],
  },
  {
    // New group (2026-08-27): Sankar's real content, split out of the old
    // "Quality" bucket once it turned out Sankar owns exactly one real tab
    // (Stability_Release) and none of the 13 sheets that used to sit
    // alongside it there — those are all George's/R&I's, see dept-quality
    // below. vulnerableUserAssessment briefly sat here too (it had no real
    // tab to check against, so it rode along on a stale reviewOwner nobody
    // had verified) — moved to dept-npd-frontend/Project Manager the same
    // day once it turned out to be one of only 3 registers in the whole app
    // with no workbook tab behind it at all, and its own confirmed rule (B5)
    // ties it to Gate 02 target-user screening, not production/release.
    key: 'dept-production-support',
    title: 'Quality',
    description: 'Stability & release evidence.',
    reviewOwner: REVIEW_SPECS.quality,
    items: ['stabilityRelease', 'releaseAuthorisation'],
  },
  {
    // Renamed from dept-quality (2026-08-27): every real-tab item below is
    // George's/R&I's, confirmed against v2's workbook.xml — none of it is
    // Sankar's/Sekar's. See reviewers.ts and CLAUDE.md for how this was
    // found (a user report that the old "Quality" sidebar group listed sheets
    // that opened to no page actually belonging to Sankar).
    key: 'dept-quality',
    title: 'R&I',
    description: 'Test-report index, eye safety, evidence summary, formulation safety and efficacy/claims evidence.',
    reviewOwner: REVIEW_SPECS.ri,
    items: [
      'testReportIndex',
      'eyeSafetyEvidence',
      { title: 'Product Evidence Summary', sheetName: 'Product_Evid_Summ', workbookTab: 'George-Product_Evid_Summ', page: 'evidence', gate: 'ALL', reviewOwner: REVIEW_SPECS.ri },
      { title: 'Formulation Safety', sheetName: 'Formulation_Safety', workbookTab: 'George-Formulation_Safety', page: 'formulation-safety', gate: '07/10', reviewOwner: REVIEW_SPECS.ri, contains: ['formulationSafetyProfile', 'formulationSafetyMatrix', 'criticalSafetyFindings', 'formulationSafetyFinalSignOff'] },
      'mechanismClaimsMap',
      'twinkle5ClaimsMap',
      'efficacyAssurance',
      'functionalEfficacy',
      'clinicalHumanEvidence',
      { title: 'Study Protocol & Participant Rationale', sheetName: 'Study_Protocol', workbookTab: 'George-Study_Protocol', page: 'study-protocol', gate: '08', contains: ['studyProtocolSetup', 'studyParticipantLog'] },
      'efficacyStudyPlan',
      'potencyProcessControl',
      { title: 'Medical / Safety Summary', sheetName: 'Medical_Summary', workbookTab: 'George-Medical_Summary', page: 'medical-summary', gate: '10', contains: ['medicalSummary', 'medicalReadyAnswerPack'] },
    ],
  },
  {
    key: 'dept-regulatory',
    title: 'Regulatory',
    description: 'Prohibited/caution watch-lists, fragrance, ASEAN PIF closure, claims, publication approval and non-ASEAN regulatory checklist status.',
    reviewOwner: REVIEW_SPECS.regulatoryWithRi,
    items: [
      'prohibitedIngredients',
      'pbCautionLimits',
      // Round 4 question 5, 2026-08-29. Filed with the two watch-lists it is the
      // general layer above, not with the safety registers, because it is the same
      // kind of record — a restriction screen against reference sources.
      'generalRestrictedCaution',
      { title: 'Fragrance Safety & Allergen Evidence', sheetName: 'Fragrance_Safety', workbookTab: 'ChiChu-Fragrance_Safety', page: 'fragrance-safety', gate: '07', contains: ['fragranceSafety', 'fragranceAllergenLog'] },
      'aseanPifMap',
      'pifChecklistAsean',
      'pifEvidenceExport',
      // regulatoryChecklistStatus (2026-08-27, user-requested): one of only 3
      // registers with no real workbook tab (rule E2/Round 4 question 35) —
      // briefly filed under Project Manager alongside the other 2, then
      // moved here since it's Gate 10 regulatory-dossier content, not Gate
      // 02 front-end screening. No reviewOwner override needed — it's
      // genuinely this group's own.
      'regulatoryChecklistStatus',
      'skuClaimsPifRegister',
      'pifEvidenceClosure',
      { title: 'Published Information Approval', sheetName: 'Published_Info_Approval', workbookTab: 'ChiChu-Published_Info_Ap', page: 'published-information', gate: '10/11', contains: ['publicationRules', 'publishedInfoApproval'] },
      // Round 4 question 30(d), 2026-08-29 — the act of publishing, as distinct
      // from the approval that authorises it. Filed beside the approval register
      // it follows on from.
      'publicationRecord',
      // Round 5 question 26: a record of something released without approval (or no longer valid), beside the records of what was approved and published.
      'deviationRecords',
    ],
  },
  {
    key: 'dept-packaging',
    title: 'Packaging / Artwork',
    description: 'Released-label control, packaging BOM, packaging specs/artwork evidence and artwork change control.',
    reviewOwner: REVIEW_SPECS.packaging,
    items: [
      { title: 'Released Label Control', sheetName: 'Released_Label_Ctrl', workbookTab: 'Lily-Released_Label_Ctrl', page: 'released-label-control', gate: '06/11', contains: ['releasedLabelRegister', 'labelPlatformRollout', 'labelShipmentVerification'] },
      { title: 'Packaging BOM', sheetName: 'Packaging_BOM', workbookTab: 'Lily-Packaging_BOM', page: 'bom/packaging', gate: '06' },
      { title: 'Packaging Specs & Artwork Evidence', sheetName: 'Packaging_Specs_Artwork', workbookTab: 'Lily-Packaging_Specs_Art', page: 'packaging-specs-artwork', gate: '06/10/11', contains: ['packagingSpecsArtwork', 'artworkLabelReviewChecklist', 'marketPackChecklist'] },
      'artworkChangeControl',
    ],
  },
  {
    key: 'dept-raw-material',
    title: 'Raw Material Operations',
    description: 'Supplier/raw-material documents, substitutions and product-family versioning.',
    reviewOwner: REVIEW_SPECS.rawMaterial,
    items: ['supplierRmEvidence', 'ingredientSubstitution', 'productFamilyRegister'],
  },
  {
    key: 'dept-sales-marketing',
    title: 'Sales & Marketing',
    description: 'Campaign declarations, HCP/distributor answer packs, panel feedback, change control and templates.',
    reviewOwner: REVIEW_SPECS.salesMarketing,
    // developmentBrief moved to dept-npd-frontend/Project Manager (2026-08-27)
    // — it had no real workbook tab and was only ever defaulting here, see
    // the note on dept-npd-frontend above.
    items: [
      'campaignsSocialMedia',
      'hcpEfficacyAnswer',
      'hcpTestReportPack',
      { title: 'Product / Sample Feedback', sheetName: 'Product_Feedback', workbookTab: 'Nguyen-Product_Feedback', page: 'feedback', gate: '07/08' },
      { title: 'Change Control & Communication', sheetName: 'Change_Ctrl_Comm', workbookTab: 'Nguyen-Change_Ctrl_Comm', page: 'change-control', gate: 'ALL' },
      'changeTemplates',
    ],
  },
  {
    key: 'dept-supply-chain',
    title: 'Supply Chain',
    description: 'Costing calculator and post-market / complaint / CAPA evidence.',
    reviewOwner: REVIEW_SPECS.supplyChain,
    items: [
      { title: 'Costing Calculator', sheetName: 'Costing_Calc', workbookTab: 'Hannah-Costing_Calc', page: 'bom/costing', gate: '05' },
      { title: 'Post-Market / CAPA', sheetName: 'PostMarket_CAPA', workbookTab: 'Hannah-PostMarket_CAPA', page: 'post-market', gate: '12' },
      'postMarketTrends',
    ],
  },
  {
    key: 'dept-system',
    title: 'System Guide & Reference',
    description: 'How to use MBc360, the evidence template index, controlled system requirements and feedback on the system itself.',
    items: [
      // One-page map of every workbook sheet plus the two gate rules that
      // govern them: what hard-blocks a gate, and what becomes read-only once
      // a gate passes (2026-07-25, user-requested). A dedicated page rather
      // than a register — it renders live rule state, it has no rows of its own.
      { title: 'Gate Rules & Sheet Map', page: 'gate-rules-map', gate: 'ALL' },
      // Who holds every role on this project and what each is authorised to do — read-only, generated from the same
      // configuration the rules use (Round 5 question 37(b), 2026-11-06). Like the map above it has no rows of its own.
      { title: 'Role & Authority Matrix', page: 'role-matrix', gate: 'ALL' },
      'systemRequirements',
      'templateIndex',
      // Round 5 question 31: where a register's requirement is met by reusing an approved record or recorded as not applicable.
      'registerApplicability',
      'systemFeedback',
    ],
  },
];

export function getNavGroups(): NavGroup[] {
  return DEPARTMENTS.map((dept) => ({
    key: dept.key,
    title: dept.title,
    description: dept.description,
    reviewOwner: dept.reviewOwner,
    items: dept.items
      .map((it): NavItem | null =>
        typeof it === 'string'
          ? registerNavItem(it)
          : {
              title: it.title,
              sheetName: it.sheetName,
              workbookTab: it.workbookTab,
              page: it.page,
              href: it.href,
              gate: it.gate,
              reviewOwner: it.reviewOwner,
              contains: it.contains,
              hidden: it.hidden,
            },
      )
      .filter((i): i is NavItem => i !== null),
  }));
}

export function getNavGroup(key: string | undefined): NavGroup | undefined {
  if (!key) return undefined;
  return getNavGroups().find((g) => g.key === key);
}

// Which group holds a register — used by the sidebar to resolve the parent
// submenu to open/highlight from a register deep-link (register deep-links
// are category-agnostic: `registers/reg/:key`).
export function findNavGroupForRegister(registerKey: string | undefined): NavGroup | undefined {
  if (!registerKey) return undefined;
  return getNavGroups().find((g) => g.items.some((i) => i.registerKey === registerKey));
}

// Round 4 question 19(c): the values a row inherits from the claim it links,
// copied by the API on every save so the stored row can never disagree with the
// claim. Rows with no Claim ID are left as they are.
export function applyClaimInheritance(config: RegisterConfig, rows: RegisterRow[], claimRows: RegisterRow[]): RegisterRow[] {
  const inherited = config.columns.filter((c) => c.inheritFromClaim);
  if (inherited.length === 0) return rows;
  const byId = new Map(
    claimRows.filter((c) => String(c.claimId ?? '').trim() !== '').map((c) => [String(c.claimId).trim(), c]),
  );
  return rows.map((row) => {
    const claim = byId.get(String(row.claimId ?? '').trim());
    if (!claim) return row;
    const next = { ...row };
    for (const c of inherited) {
      const source = c.inheritFromClaim === true ? c.key : (c.inheritFromClaim as string);
      next[c.key] = claim[source] ?? '';
    }
    return next;
  });
}
