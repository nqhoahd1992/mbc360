import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import ChangeRefSelect from './ChangeRefSelect';
import { changeRefPurposeFor } from '@mbc360/shared/utils/changeLinks';
import { SAFETY_FINDINGS_REGISTER, canChooseSuperseded } from '@mbc360/shared/utils/safetyFindings';
import { Alert, Button, Checkbox, DatePicker, Drawer, Grid, Input, InputNumber, Select, Tooltip } from 'antd';
import { DeleteOutlined, DownOutlined, LockOutlined, PlusOutlined, RightOutlined, UpOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useParams } from 'react-router-dom';
import SheetRefs from './SheetRefs';
import LinkValue from './LinkValue';
import { isWebAddress } from '../utils/webAddress';
import GateLink from './GateLink';
import type { RegisterColumn, RegisterConfig } from '@mbc360/shared/config/registers';
import { isOwnerFunctionColumn, ownerFunctionWithPeople } from '@mbc360/shared/config/reviewers';
import { ASEAN_MARKETS, duplicateValueProblems, isColumnRequiredFor, marketScopeProblems, isRegisterRowBlank, missingRequiredProblems, previewAutoIds } from '@mbc360/shared/config/registers';
import RequiredMark from './RequiredMark';
import DrawerTabs from './DrawerTabs';
import { referenceSourceOf } from '../utils/referenceSource';
import PreWorkMark from './PreWorkMark';
import RegisterApplicabilityBlock from './RegisterApplicabilityBlock';
import ReferenceSource from './ReferenceSource';
import { claimLibraryLinkMismatch } from '@mbc360/shared/config/referenceData';
import type { RegisterRow } from '@mbc360/shared/types';
import { patchArray, useDraft } from '../hooks/useDraft';
import { NUMERIC_CELL } from '../utils/numeric';
import { createEmptyRegisterRow } from '../store/factory';
import DrawerSaveFooter from './DrawerSaveFooter';
import { useCloseDrawerOnPageSave } from '../hooks/useCloseDrawerOnPageSave';
import SaveBar from './SaveBar';
import GeneratedNaAcks from './GeneratedNaAcks';
import UserSelect from './UserSelect';
import SelfAttestField from './SelfAttestField';
import MarketSelect from './MarketSelect';
import ClaimSelect from './ClaimSelect';
import NeedClaimSelect from './NeedClaimSelect';
import { findClaim, useClaimRows } from '../hooks/claimRows';
import NextActionSelect from './NextActionSelect';
import ClaimsLibrarySelect from './ClaimsLibrarySelect';
import RestrictedCautionSelect from './RestrictedCautionSelect';
import { useRestrictedCautionEntries } from '../hooks/restrictedCautionEntries';
import { useClaimsLibraryEntries, useMarketProfiles } from '../hooks/referenceData';
import {
  claimsLibraryInheritedCells,
  claimsLibraryInheritedValue,
  linkedClaimsLibraryEntry,
  marketProfileFor,
  marketProfileInheritedValue,
} from '@mbc360/shared/utils/referenceInheritance';
import { CLAIM_LIBRARY_LINK_OPTIONS } from '@mbc360/shared/config/referenceData';
import {
  findRestrictedCautionEntry,
  restrictedCautionLinkOf,
  restrictedCautionInheritedCells,
  restrictedCautionInheritedValue,
} from '@mbc360/shared/utils/restrictedCaution';
import RowRefSelect from './RowRefSelect';
import RegisterSignatureCell from './RegisterSignatureCell';
import { columnOwnerGateIds, spansSeveralGates } from '@mbc360/shared/utils/registerColumnGates';
import { registerLockReason, registerLocks, registerRowsKeptReason } from '@mbc360/shared/utils/registerClosures';
import { useAppStore } from '../store/useAppStore';
import { useRegisterAccess } from '../hooks/useRegisterAccess';
import '../styles/concept.css';
import './DynamicTable.css';
import { useExclusiveDrawer } from '../hooks/exclusiveDrawer';

// Generic register table, redesigned 2026-10-02 to the concept approved on the
// Prohibited Ingredient Watch-list (WatchlistRegister.tsx): a compact table that
// keeps only the columns a decision is made with, and a drawer holding every
// field. The old version laid all of a register's columns side by side — half
// the registers have more than 8, the widest 37 — so the columns people work in
// sat behind a horizontal scroll.
//
// Which columns make the table is DERIVED from config, not listed per register:
// the first column is the row's identity, and the "decision" columns are the
// short controls (select, checkbox, person, date, market, claim, signature) in
// config order, as many as fit the measured width. Free-text columns are never
// in the table — they are edited in the drawer. Nothing about saving changed:
// one local draft, one Save, the same `onSave(rows)` contract as before.

const DECISION_TYPES: ReadonlySet<RegisterColumn['type']> = new Set([
  'select',
  'multiSelect',
  'checkbox',
  'user',
  'date',
  'market',
  'markets',
  'claimRef',
  'needClaimRefs',
  'changeRef',
  'signature',
  'nextActionRef',
  'claimsLibraryRef',
  'restrictedCautionRef',
  'rowRef',
]);
const IDENTITY_MIN = 240; // the first column never gets narrower than this
const DECISION_WIDTH = 184; // one control column
const CHEVRON = 36;
const TEXT_PREVIEW_WIDTH = 240; // a free-text column named in tableColumns: a two-line preview, edited in the drawer
const isTextColumn = (col: RegisterColumn) => col.type === 'text' || col.type === 'textarea';
// The remove-row column of an inline table: a 32px icon button plus 8px either side.
const REMOVE_COLUMN = 48;

function placeholderFor(column: RegisterColumn, row: RegisterRow): string | undefined {
  const by = column.placeholderBy;
  if (!by) return column.placeholder;
  const picked = row[by.column];
  return (typeof picked === 'string' ? by.values[picked] : undefined) ?? by.fallback ?? column.placeholder;
}
const TABLE_MIN = 720; // below this the rows render as a list

const text = (value: unknown): string => (value == null ? '' : String(value).trim());

// What a register-specific cell renderer may do to the draft.
export interface CellApi {
  patch: (key: string, value: string | number | boolean | undefined) => void;
  patchRow: (values: Partial<RegisterRow>) => void;
  readOnly: boolean;
  /** The whole current draft, for rules that compare rows (duplicates). */
  draft: RegisterRow[];
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    setWidth(node.getBoundingClientRect().width);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

export default function DynamicTable({
  config,
  rows,
  onSave,
  // Already-composed "Review owner · Co-sign: …" caption for this project, for
  // pages that stack several registers (FormulationSafety). The single-register
  // page shows it in its own header and passes nothing.
  reviewOwnerText,
  // Gate-level edit lock: read-only once every gate this register is tied to has
  // passed, or the register has been closed. Editing requires Backtrack.
  readOnly,
  readOnlyReason,
  // True when the page around the table already shows the register's title,
  // gate and lock banner (RegisterHubPage's single-register view).
  embedded,
  hideDescription,
  hideGateNote,
  // Register-specific extras, so a register with its own consistency rules does
  // not have to fork the whole table:
  //   extraActions — a control beside "Add row" (e.g. a preset quick-add);
  //   saveBlockers — reasons Save must stay disabled, on top of the blank-row
  //     guard every register already has;
  //   warnings     — inconsistencies worth flagging that must NOT block.
  extraActions,
  saveBlockers,
  warnings,
  // Hooks for the registers whose cells carry their own rules (Supplier & RM
  // Evidence, Published Information Approval) — so they keep this one layout
  // instead of forking it:
  //   renderCell     — draw one cell; return undefined to use the default editor;
  //   tableColumns   — the decision columns to show in the table, by key,
  //                    instead of the derived ones;
  //   identityText / subtitleText — what names a row, when the first column's
  //                    raw value is not readable (an internal code);
  //   removeBlockedReason — why a row may not be removed, or undefined;
  //   rowHasError    — highlight a row the save guard is rejecting;
  //   notices        — alerts shown above the rows, computed from the draft.
  renderCell,
  inline,
  referenceTable,
  tableColumns,
  identityText,
  subtitleText,
  removeBlockedReason,
  addBlockedReason,
  rowHasError,
  notices,
  warningsTitle,
}: {
  config: RegisterConfig;
  rows: RegisterRow[];
  onSave: (rows: RegisterRow[]) => void | boolean | Promise<unknown>;
  reviewOwnerText?: string;
  readOnly?: boolean;
  readOnlyReason?: ReactNode;
  embedded?: boolean;
  // Leave out the register's own description under the title (a read-only copy shown on another page, where it would describe the wrong screen).
  hideDescription?: boolean;
  // Leave out the "columns lock at the gate on their tag" line (a page that says it once, for all its tables).
  hideGateNote?: boolean;
  extraActions?: (draft: RegisterRow[], update: (fn: (prev: RegisterRow[]) => RegisterRow[]) => void) => React.ReactNode;
  saveBlockers?: (draft: RegisterRow[]) => string[];
  warnings?: (draft: RegisterRow[]) => string[];
  // Heading of the warnings box; the default is neutral because two different
  // sources feed it (a caller's `warnings` and the Claims Library link check).
  warningsTitle?: string;
  renderCell?: (column: RegisterColumn, row: RegisterRow, index: number, api: CellApi) => React.ReactNode | undefined;
  // For a register of only a few short columns (a label and its value): every column is edited in the table itself, with no
  // row drawer — opening a panel to type one value is more work than the value. Left unset, a register of fewer than four columns
  // is inline (project owner, 2026-10-19); pass false to keep the drawer.
  inline?: boolean;
  // A read-only reference table (standing rules, nothing to enter): EVERY column is shown with its full text, wrapped, and there is
  // no row drawer to open — the table is the whole content.
  referenceTable?: boolean;
  tableColumns?: string[];
  identityText?: (row: RegisterRow) => string;
  subtitleText?: (row: RegisterRow) => string;
  removeBlockedReason?: (row: RegisterRow) => string | undefined;
  // Why rows cannot be added by hand (they follow another record, e.g. the Formula BOM): disables Add row and says so.
  addBlockedReason?: string;
  rowHasError?: (row: RegisterRow, draft: RegisterRow[]) => boolean;
  notices?: (draft: RegisterRow[]) => React.ReactNode;
}) {
  const isRegister = config.mode === 'register' && !readOnly;
  const claimRows = useClaimRows();
  const listEntries = useRestrictedCautionEntries();
  const libraryEntries = useClaimsLibraryEntries();
  const marketProfiles = useMarketProfiles();
  // Only needed by `signature` columns, which address a row by its index in this
  // project — the same index the bulk save writes as `rowOrder`.
  const { projectId } = useParams();
  const { draft, dirty, update, markSaved, discard } = useDraft(rows);
  // SW-5: a gate that has passed freezes the cells it counted as evidence and the rows
  // they sit on, even while the register as a whole is still open to a later gate. The
  // server refuses the same writes with the same shared functions; this just stops the
  // table offering an edit it would reject. Only registers spanning several gates need
  // it — a single-gate register is wholly read-only via `readOnly`.
  const project = useAppStore((s) => s.projects.find((p) => p.identity.id === projectId));
  // SW-36: the locks are the consequence of closing signatures standing on this register — never of a gate passing by itself.
  const locks = useMemo(
    () => (project ? registerLocks(project, config) : { columns: new Map<string, string>(), rows: undefined, rowsKept: undefined }),
    [project, config],
  );
  const frozenBy = (columnKey: string) => locks.columns.get(columnKey);
  // Once a closure stands on a free-form register rows can be neither added nor removed.
  const rowsFrozen = locks.rows;
  const rowsFrozenReason = registerLockReason;
  // SW-34: important cells and rows are the register's assigned people's alone.
  const access = useRegisterAccess(project, config);
  // Round 5 question 11: a register that is a view of the Change Control log gets its rows from there.
  const viewReason = config.changeView
    ? 'This register is a view of the Change Control log — raise or remove the change on the Change Control page'
    : undefined;
  const idColumn = config.columns.find((c) => c.autoId);
  const removeBlock = (row: RegisterRow) =>
    (config.neverRemoveRows && idColumn && rows.some((r) => text(r[idColumn.key]) !== '' && text(r[idColumn.key]) === text(row[idColumn.key])) ? config.neverRemoveRows : undefined) ??
    viewReason ??
    removeBlockedReason?.(row) ??
    // SW-72: closed at an earlier gate with a later closure still to come — rows may be added, but a saved row stays (a row not saved yet has no id).
    (locks.rowsKept && (!idColumn || text(row[idColumn.key]) !== '') ? registerRowsKeptReason(locks.rowsKept) : undefined) ??
    (rowsFrozen ? rowsFrozenReason(rowsFrozen) : access.canChangeRows ? undefined : access.reason);
  const [openIndex, setOpenRaw] = useState<number | null>(null);
  // The row "Add row" just created, until the drawer moves off it. Closing the
  // drawer on it while it is still blank discards it (2026-10-03, user-reported:
  // opening a new row and pressing Close left an empty entry behind, which then
  // blocked Save as a blank row). Any way of leaving counts — the ✕, a click on
  // the mask, Esc, another drawer opening, or stepping to another row.
  const [freshIndex, setFreshIndex] = useState<number | null>(null);
  const setOpenIndex = (target: number | null) => {
    let next = target;
    if (freshIndex !== null && next !== freshIndex) {
      const row = draft[freshIndex];
      if (row && isRegisterRowBlank(config, row)) {
        update((prev) => prev.filter((_, i) => i !== freshIndex));
        if (next !== null && next > freshIndex) next -= 1;
      }
      setFreshIndex(null);
    }
    setOpenRaw(next);
  };
  useExclusiveDrawer(openIndex !== null, () => setOpenIndex(null));
  const markOwn = useCloseDrawerOnPageSave(dirty, openIndex !== null, () => setOpenIndex(null));
  // Discard (or a refused save that reloaded the data) can remove the very row the drawer shows — a row added in this draft.
  // The index is then stale: let go of it, and of the "fresh row" marker, so nothing reads or deletes a row by a dead index.
  useEffect(() => {
    if (openIndex !== null && openIndex >= draft.length) setOpenRaw(null);
    if (!dirty) setFreshIndex(null);
  }, [openIndex, draft.length, dirty]);
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const screens = Grid.useBreakpoint();

  const patch = (index: number, key: string, value: string | number | boolean | undefined) =>
    update((prev) => patchArray(prev, index, { [key]: value } as Partial<RegisterRow>));
  // Fewer than four columns: the table holds the whole row, so a drawer would only repeat it.
  const inlineAuto = inline === undefined && config.columns.length < 4;
  const inlineMode = inline ?? inlineAuto;
  // ...and when none of its columns can be edited either, it is a reference table: every column shown as text, nothing to open or fill in.
  const referenceMode = referenceTable ?? (inlineAuto && config.columns.every((c) => c.editable === false));
  const addRow = () => {
    // A generated ID (TR-001...) is shown at once, read-only; the server assigns the real one on save.
    update((prev) => previewAutoIds(config, [...prev, createEmptyRegisterRow(config.key)]));
    // Inline there is no drawer to open on the new row, and nothing to discard if it is left blank (the blank-row save guard covers it).
    if (inlineMode) return;
    setFreshIndex(draft.length);
    setOpenRaw(draft.length);
  };
  const removeRow = (index: number) => {
    // Defence in depth — the button is disabled for this case too.
    if (removeBlock(draft[index])) return;
    update((prev) => prev.filter((_, i) => i !== index));
    // Already removed — skip the blank-row discard so it is not removed twice.
    setFreshIndex(null);
    setOpenRaw(null);
  };
  const isBlank = (row: RegisterRow) => isRegister && isRegisterRowBlank(config, row);
  const hasBlankRows = isRegister && draft.some((r) => isRegisterRowBlank(config, r));
  const blockers = readOnly ? [] : (saveBlockers?.(draft) ?? []);
  // A register with a Claims Library link also reports rows whose link and
  // "Linked / New claim" declaration disagree — a warning, never a save block.
  const hasLibraryLink = config.columns.some((c) => c.type === 'claimsLibraryRef');
  const libraryWarnings = hasLibraryLink
    ? draft.flatMap((row, i) => {
        const problem = claimLibraryLinkMismatch(row);
        return problem ? [`${text(row[config.columns[0].key]) || `Row ${i + 1}`}: ${problem}`] : [];
      })
    : [];
  const softWarnings = readOnly ? [] : [...(warnings?.(draft) ?? []), ...libraryWarnings];
  // Every reason Save is refused, in one list. It used to reach the user only
  // as a tooltip on a disabled button, so the screen showed a greyed-out Save
  // and nothing else — the same failure the gate decision dropdown had on
  // 2026-07-22, where hiding the option hid the reason with it. A disabled
  // control that does not say why reads as a broken button.
  // A column required because of another cell of the row (an Approved brief needs its approval date).
  const requiredProblems = readOnly ? [] : missingRequiredProblems(config, draft);
  const saveProblems = [
    ...(hasBlankRows
      ? ['One or more rows have no data entered — fill in at least one field, or remove the row.']
      : []),
    ...requiredProblems,
    ...(readOnly ? [] : duplicateValueProblems(config, draft)),
    ...(readOnly ? [] : marketScopeProblems(config, draft, rows)),
    ...blockers,
  ];
  // Resolves false when nothing was saved — a rule blocked it, or the server refused — so a drawer that closes on Save
  // stays open with what was typed, and the draft stays dirty to be corrected and tried again.
  const save = async (): Promise<boolean> => {
    if (hasBlankRows || blockers.length > 0 || requiredProblems.length > 0) return false;
    if ((await onSave(draft)) === false) return false;
    markSaved();
    return true;
  };

  const identity = config.columns[0];
  // A read-only second text column (e.g. "Function" on a fixed reference list)
  // reads as the identity's subtitle rather than as a column of its own.
  const subtitle =
    config.columns[1] && config.columns[1].editable === false && !config.columns[1].inReference && (config.columns[1].type === 'text' || config.columns[1].type === 'textarea')
      ? config.columns[1]
      : undefined;
  const candidates = useMemo(
    () =>
      (tableColumns ?? config.listColumns)
        ? (tableColumns ?? config.listColumns)!.map((key) => config.columns.find((c) => c.key === key)).filter((c): c is RegisterColumn => !!c)
        : config.columns.slice(1).filter((c) => c !== subtitle && DECISION_TYPES.has(c.type)),
    [config.columns, config.listColumns, subtitle, tableColumns],
  );
  const tableMode = width >= TABLE_MIN;
  const fit = Math.max(0, Math.floor((width - IDENTITY_MIN - CHEVRON) / DECISION_WIDTH));
  const shown = candidates.slice(0, Math.min(fit, 4));
  // A register made only of free text still needs something beside the identity:
  // preview the next text column, read-only, so rows can be told apart.
  const preview =
    shown.length === 0
      ? config.columns.slice(1).find((c) => c !== subtitle && (c.type === 'text' || c.type === 'textarea'))
      : undefined;

  // The gate that ENTERS the column — never a gate that merely reads it. Shown on EVERY column of a multi-gate register, with the
  // default applied: a column nobody declared belongs to the register's LAST gate (registerColumnGates.ts), so leaving it unlabelled
  // made Owner and Status read as belonging to no gate, or to the first one.
  const columnGate = (col: RegisterColumn) =>
    spansSeveralGates(config.gate)
      ? columnOwnerGateIds(config.key, col.key).map((id) => id.replace(/^SG/, '')).join('/') || undefined
      : undefined;

  // A fixed Owner / Person-in-charge function gets the project's person beside it ("Project owner — Chris").
  const shownText = (column: RegisterColumn, value: unknown) =>
    isOwnerFunctionColumn(column) ? ownerFunctionWithPeople(text(value), project?.identity.reviewers) : text(value);

  // One editor per column type, used by the table cells and the drawer alike.
  const renderEditor = (column: RegisterColumn, row: RegisterRow, index: number) => {
    // Before the custom renderer on purpose: a register with its own cell editors
    // (Supplier & RM Evidence, Published Info) falls back to the generic read-only cell
    // when told `readOnly`, so a frozen cell is reported to it the same way.
    // SW-72: a row that has not been saved yet was never part of what a closing signature attested, so none of its columns is locked by one.
    const frozenGate = readOnly || index >= rows.length ? undefined : frozenBy(column.key);
    const custom = renderCell?.(column, row, index, {
      patch: (key, v) => patch(index, key, v),
      patchRow: (values) => update((prev) => patchArray(prev, index, values)),
      readOnly: !!readOnly || !!frozenGate || access.cellBlocked(column.key, row),
      draft,
    });
    if (custom !== undefined) return custom;

    // A gate reference is read-only by nature: shown as the gate it names, linking to it.
    if (column.gateLink) return <GateLink value={text(row[column.key])} />;

    // Round 5 question 26(b): the original incident of a deviation is preserved as first recorded, so once the row has been saved these cells are read-only.
    const savedRow = column.lockedOnceSaved ? rows.some((r) => idColumn && text(r[idColumn.key]) !== '' && text(r[idColumn.key]) === text(row[idColumn.key])) : false;
    const editable = column.editable !== false && !readOnly && !frozenGate && !access.cellBlocked(column.key, row) && !savedRow;
    const value = row[column.key];

    // A column marked `inheritFromEntry` is filled from the company restricted and caution list entry the row links (SW-59) and is read-only
    // while that entry holds a value for it. Only a cell the entry holds nothing for (the markets of an entry that names none) is typed by hand.
    // With no entry chosen yet the cell is locked and says what to do: an unlinked row restating the list is how the two copies drift apart.
    if (column.inheritFromEntry) {
      const link = restrictedCautionLinkOf(row);
      // A row saved before the link existed still shows what it holds; it only needs its entry chosen.
      if (link === '') {
        return text(value) !== '' ? (
          <Tooltip title="Choose the company list entry this row is about">
            <span className="rt-static">{shownText(column, value)}</span>
          </Tooltip>
        ) : (
          <span className="rt-muted">Choose a company list entry first</span>
        );
      }
      const entry = findRestrictedCautionEntry(listEntries, link);
      const fromEntry = entry ? restrictedCautionInheritedValue(column.inheritFromEntry, entry) : '';
      if (entry && fromEntry !== '') {
        return (
          <Tooltip title="From the company restricted and caution list. Change it there.">
            <span className="rt-static">{fromEntry}</span>
          </Tooltip>
        );
      }
      if (!entry) {
        return (
          <Tooltip title="The linked entry is no longer approved and current; this is what the row held when it was last saved.">
            <span className="rt-static">{shownText(column, value) || '\u2014'}</span>
          </Tooltip>
        );
      }
    }

    // A column marked `inheritFromLibrary` is filled from the Claims Library entry the claim links (SW-59) and read-only while that entry holds a
    // value for it. A claim with no link is a new claim and is typed (Round 4 question 28(2)); a link to wording since withdrawn is shown as it was
    // saved, read-only, until the claim is re-linked or unlinked.
    if (column.inheritFromLibrary) {
      const link = text(row.libraryEntryId);
      if (link !== '') {
        const entry = linkedClaimsLibraryEntry(libraryEntries, link);
        const fromEntry = entry ? claimsLibraryInheritedValue(column.inheritFromLibrary, entry) : '';
        if (entry && fromEntry !== '') {
          return (
            <Tooltip title="From the Claims Library entry. Change it there, or unlink the claim to write a new one.">
              <span className="rt-static">{fromEntry}</span>
            </Tooltip>
          );
        }
        if (!entry) {
          return (
            <Tooltip title="The linked Claims Library entry is withdrawn or gone; this is what the claim held when it was last saved. Pick current wording, or unlink the claim.">
              <span className="rt-static">{shownText(column, value) || '\u2014'}</span>
            </Tooltip>
          );
        }
      }
    }
    // A column marked `inheritFromMarketProfile` is the Regulatory market profile's value for the row's market, while that profile names one (SW-59).
    if (column.inheritFromMarketProfile) {
      const profile = marketProfileFor(marketProfiles, row.market);
      const fromProfile = profile ? marketProfileInheritedValue(column.inheritFromMarketProfile, profile) : '';
      if (fromProfile !== '') {
        return (
          <Tooltip title={`From the Regulatory market profile for ${text(row.market)}. Change it there.`}>
            <span className="rt-static">{fromProfile}</span>
          </Tooltip>
        );
      }
    }

    // A column marked `inheritFromClaim` is not entered here at all: it shows
    // what the linked claim says, so a claim carries one classification wherever
    // it is used. With no claim linked it is disabled rather than free — an
    // unlinked row classifying itself is how two copies drift apart.
    if (column.inheritFromClaim) {
      const claim = findClaim(claimRows, row.claimId);
      if (claim) {
        return (
          <Tooltip title={`From claim ${String(row.claimId)} — change it on Claim -> Evidence Traceability`}>
            <span className="rt-static">
              {text(claim[column.inheritFromClaim === true ? column.key : column.inheritFromClaim]) || '—'}
            </span>
          </Tooltip>
        );
      }
      return <span className="rt-muted">Link a Claim ID first</span>;
    }

    // Before the !editable branch on purpose: a signature column is never
    // "editable" in the ordinary sense — it is written by the sign endpoint.
    if (column.type === 'signature') {
      if (!projectId) return <span className="rt-muted">—</span>;
      return (
        <RegisterSignatureCell
          projectId={projectId}
          registerKey={config.key}
          column={column}
          row={row}
          rowIndex={index}
          readOnly={readOnly}
        />
      );
    }

    if (!editable) {
      if (column.sheetRefs) return <span className="rt-static"><SheetRefs value={text(value)} projectId={projectId} /></span>;
      if (column.type === 'checkbox') return <Checkbox checked={!!value} disabled />;
      // Read-only, a library link shows the entry's wording rather than its id.
      if (column.type === 'claimsLibraryRef') return <ClaimsLibrarySelect value={value as string | undefined} disabled onChange={() => {}} />;
      if (column.type === 'restrictedCautionRef') return <RestrictedCautionSelect value={value as string | undefined} disabled onChange={() => {}} />;
      const shown = (
        <span className="rt-static" style={column.type === 'number' ? NUMERIC_CELL : undefined}>
          {isWebAddress(text(value)) ? <LinkValue value={text(value)} /> : shownText(column, value) || '—'}
        </span>
      );
      return frozenGate ? (
        <Tooltip title={`Frozen — ${frozenGate} has passed or is signed. Withdraw the signature, or Backtrack, to change it.`}>{shown}</Tooltip>
      ) : (
        shown
      );
    }

    switch (column.type) {
      case 'checkbox':
        return <Checkbox checked={!!value} onChange={(e) => patch(index, column.key, e.target.checked)} />;
      case 'needClaimRefs':
        return <NeedClaimSelect value={value as string | undefined} onChange={(v) => patch(index, column.key, v)} />;
      case 'claimRef':
        return <ClaimSelect value={value as string | undefined} onChange={(v) => patch(index, column.key, v)} />;
      // Round 5 question 11(4): a reference to a change record is picked from the Change Control log, never typed.
      case 'changeRef':
        return (
          <ChangeRefSelect
            value={value as string | undefined}
            purpose={changeRefPurposeFor(config.key, column.key, row)}
            multiple={column.multiple}
            onChange={(v) => patch(index, column.key, v)}
          />
        );
      // D3: a flagged watch-list row must link a REAL controlled Next Action.
      case 'nextActionRef':
        return <NextActionSelect value={value as string | undefined} onChange={(v) => patch(index, column.key, v)} />;
      case 'rowRef':
        return (
          <RowRefSelect
            column={column}
            value={value as string | undefined}
            exclude={column.refRegister === config.key ? text(row[column.refColumn ?? '']) || undefined : undefined}
            onChange={(v) => patch(index, column.key, v)}
          />
        );
      // SW-59: the company list entry is picked, and choosing it fills the row's entry-derived cells (the server copies them again on save).
      case 'restrictedCautionRef':
        return (
          <RestrictedCautionSelect
            value={value as string | undefined}
            onChange={(v) => {
              const entry = findRestrictedCautionEntry(listEntries, v);
              update((prev) => patchArray(prev, index, { [column.key]: v, ...(entry ? restrictedCautionInheritedCells(config, entry) : {}) } as Partial<RegisterRow>));
            }}
          />
        );
      // SW-59: picking an entry fills the claim's wording, category, risk and "Linked" declaration from it; clearing the link drops the
      // declaration so the person says "New claim" on purpose.
      case 'claimsLibraryRef':
        return (
          <ClaimsLibrarySelect
            value={value as string | undefined}
            status={claimLibraryLinkMismatch(row) ? 'warning' : undefined}
            onChange={(v) => {
              const entry = linkedClaimsLibraryEntry(libraryEntries, v);
              const filled = entry
                ? claimsLibraryInheritedCells(config.columns, entry)
                : v === '' && text(row.libraryStatus) === CLAIM_LIBRARY_LINK_OPTIONS[0]
                  ? { libraryStatus: '' }
                  : {};
              update((prev) => patchArray(prev, index, { [column.key]: v, ...filled } as Partial<RegisterRow>));
            }}
          />
        );
      // Several values from the column's own list, stored comma-joined (same
      // storage shape as `markets`).
      case 'multiSelect':
        return (
          <Select
            mode="multiple"
            style={{ width: '100%' }}
            allowClear
            value={(value as string | undefined)?.split(',').map((v) => v.trim()).filter(Boolean) ?? []}
            options={(column.options ?? []).map((o) => ({ value: o, label: o }))}
            onChange={(v: string[]) => patch(index, column.key, v.join(', '))}
          />
        );
      case 'market':
      case 'markets':
        return (
          <MarketSelect
            value={value as string | undefined}
            multiple={column.type === 'markets'}
            only={column.marketScope === 'nonAsean' ? (m) => !ASEAN_MARKETS.includes(m) : undefined}
            exclude={
              column.unique
                ? draft.filter((_, i) => i !== index).map((r) => text(r[column.key])).filter(Boolean)
                : undefined
            }
            onChange={(v) => patch(index, column.key, v)}
          />
        );
      case 'user':
        if (column.selfAttest) {
          return <SelfAttestField value={value as string | undefined} onChange={(v) => patch(index, column.key, v)} />;
        }
        return <UserSelect value={value as string | undefined} onChange={(v) => patch(index, column.key, v)} />;
      case 'select':
        return (
          <Select
            allowClear
            style={{ width: '100%' }}
            popupMatchSelectWidth={false}
            placeholder={placeholderFor(column, row) ?? 'Select…'}
            value={(value as string | undefined) || undefined}
            optionRender={column.optionHelp ? (o) => (
              <div>
                <strong>{String(o.value)}</strong>
                {column.optionHelp?.[String(o.value)] && <div style={{ fontSize: 12, color: 'var(--c-text-3)', whiteSpace: 'normal', maxWidth: 360 }}>{column.optionHelp[String(o.value)]}</div>}
              </div>
            ) : undefined}
            options={(column.options ?? []).map((o) => ({
              value: o,
              label: o,
              // "Superseded" needs a finding to point at; with none, it is shown but cannot be chosen.
              ...(config.key === SAFETY_FINDINGS_REGISTER && column.key === 'findingStatus' && o === 'Superseded' && value !== 'Superseded' && !canChooseSuperseded(rows, index)
                ? { disabled: true, title: 'Needs another finding with a Finding ID to point at — save one first' }
                : {}),
            }))}
            onChange={(v) => patch(index, column.key, v)}
          />
        );
      case 'date':
        return (
          <DatePicker
            style={{ width: '100%' }}
            status={isColumnRequiredFor(column, row) && !value ? 'error' : undefined}
            value={value ? dayjs(String(value)) : null}
            onChange={(d) => patch(index, column.key, d ? d.format('YYYY-MM-DD') : undefined)}
          />
        );
      case 'number':
        return (
          <InputNumber
            style={{ width: '100%', ...NUMERIC_CELL }}
            value={value as number | undefined}
            onChange={(v) => patch(index, column.key, v ?? 0)}
          />
        );
      case 'textarea':
        return (
          <Input.TextArea
            autoSize={{ minRows: 2, maxRows: 8 }}
            placeholder={placeholderFor(column, row)}
            value={value as string | undefined}
            onChange={(e) => patch(index, column.key, e.target.value)}
          />
        );
      case 'text':
      default:
        return (
          <Input
            placeholder={placeholderFor(column, row)}
            value={value as string | undefined}
            onChange={(e) => patch(index, column.key, e.target.value)}
          />
        );
    }
  };

  const rowName = (row: RegisterRow) => (identityText ? identityText(row) : text(row[identity.key]));
  const rowSubtitle = (row: RegisterRow) => (subtitleText ? subtitleText(row) : subtitle ? text(row[subtitle.key]) : '');
  // A subtitle that names workbook sheets reads as the pages of the app (links), never as slugs; the row click must not follow them.
  const subtitleNode = (row: RegisterRow) =>
    !subtitleText && subtitle?.sheetRefs ? (
      <span onClick={stop}>
        <SheetRefs value={rowSubtitle(row)} projectId={projectId} />
      </span>
    ) : (
      rowSubtitle(row)
    );
  const rowClass = (row: RegisterRow) =>
    `rt-row${isBlank(row) || rowHasError?.(row, draft) ? ' rt-row-blank' : ''}`;
  const identityCell = (row: RegisterRow, index: number) => {
    const name = rowName(row);
    return (
      <>
        <div className="rt-name" title={name}>
          {name || <span className="rt-muted">{identity.autoId ? 'New — ID assigned on save' : isBlank(row) ? 'Empty row' : `Row ${index + 1}`}</span>}
          {isBlank(row) && <span className="c-tag c-tag-bad rt-empty-tag">No data</span>}
        </div>
        {rowSubtitle(row) && <div className="rt-sub">{subtitleNode(row)}</div>}
      </>
    );
  };
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  const editable = config.columns.filter((c) => c.editable !== false || c.type === 'signature');
  // The identity and its subtitle already head the drawer, so they are not
  // repeated under Reference.
  const reference = config.columns.filter(
    (c) => c.editable === false && c.type !== 'signature' && c !== identity && c !== subtitle && !c.autoId,
  );
  // The row's generated ID (TR-001...): shown first in the drawer as a read-only field, whichever column it is.
  const autoIdColumns = config.columns.filter((c) => c.autoId);
  const openRow = openIndex === null ? undefined : draft[openIndex];
  const step = (delta: number) => {
    if (openIndex === null || draft.length === 0) return;
    setOpenIndex((openIndex + delta + draft.length) % draft.length);
  };

  // Which fields of the detail drawer take a whole row. Long text always does; a short field pairs with the next short one,
  // and one left without a partner (before a long field, or last) takes the row itself — otherwise it sat alone in half a
  // row with nothing beside it, which made the form read as scattered.
  const fullWidthOf = (cols: RegisterColumn[]) => {
    // A link column takes a row to itself: an address is long, and beside another field it is cut to half a row.
    const wide = (c: RegisterColumn) => c.type === 'textarea' || c.type === 'multiSelect' || c.type === 'signature' || (c.type === 'text' && /link|url/i.test(`${c.key} ${c.label}`));
    const full = new Set<number>();
    let i = 0;
    while (i < cols.length) {
      if (wide(cols[i])) {
        full.add(i);
        i += 1;
      } else if (i + 1 < cols.length && !wide(cols[i + 1])) {
        i += 2;
      } else {
        full.add(i);
        i += 1;
      }
    }
    return full;
  };
  const fullWidthFields = fullWidthOf(editable);

  // The register's own grouping of a row's fields (config drawerSections); null draws the one plain "Edit" list.
  type DrawerSection = { title: string; hint?: string; rail?: true; cols: RegisterColumn[] };
  const drawerSections: DrawerSection[] | null = (() => {
    if (!config.drawerSections) return null;
    const shown = [...editable, ...reference];
    const named = new Set(config.drawerSections.flatMap((s) => s.columns));
    const sections: DrawerSection[] = config.drawerSections
      .map((s) => ({ title: s.title, hint: s.hint, rail: s.rail, cols: s.columns.map((k) => shown.find((c) => c.key === k)).filter((c): c is RegisterColumn => !!c) }))
      .filter((s) => s.cols.length > 0);
    const rest = shown.filter((c) => !named.has(c.key));
    if (rest.length > 0) sections.push({ title: 'Other', cols: rest });
    return sections;
  })();
  const hasRail = !!drawerSections?.some((s) => s.rail);

  // A read-only value as the drawer shows it: the register's own renderer, else sheet / gate links, else plain text.
  const referenceValue = (col: RegisterColumn, row: RegisterRow, index: number) =>
    renderCell?.(col, row, index, { patch: () => {}, patchRow: () => {}, readOnly: true, draft }) ??
    (col.gateLink ? <GateLink value={text(row[col.key])} /> : col.sheetRefs ? <SheetRefs value={text(row[col.key])} projectId={projectId} /> : col.type === 'checkbox' ? (row[col.key] ? 'Yes' : 'No') : isWebAddress(text(row[col.key])) ? <LinkValue value={text(row[col.key])} /> : shownText(col, row[col.key]) || '—');

  // Under a column that points into another register: where its values come from (project owner, 2026-11-25). The shared pickers draw their own line.
  const sourceLine = (col: RegisterColumn) => {
    const source = referenceSourceOf(col);
    return source ? <ReferenceSource text={source} /> : null;
  };

  // A field that can only apply while another column says so stays out of sight until it does — or until it already holds a value.
  const isShown = (col: RegisterColumn, row: RegisterRow) => {
    const rule = col.shownWhen;
    if (!rule) return true;
    const met = (r: { column: string; values?: readonly string[] }) => {
      const v = text(row[r.column]).trim();
      return r.values ? r.values.includes(v) : v !== '';
    };
    return met(rule) || (!!rule.or && met(rule.or)) || text(row[col.key]).trim() !== '';
  };

  // A line of guidance under an editable field; a field that is read-only here (frozen by a signature, a gate, or not the person's to change) has nothing to guide.
  const helpLine = (col: RegisterColumn, row: RegisterRow) =>
    col.help && !readOnly && !frozenBy(col.key) && !access.cellBlocked(col.key, row) ? <span className="rt-help" style={{ display: 'block', marginTop: 4 }}>{col.help}</span> : null;

  const drawerSection = (section: DrawerSection, row: RegisterRow, index: number, inTab = false) => {
    const cols = section.cols.filter((c) => isShown(c, row));
    const inputs = cols.filter((c) => editable.includes(c));
    const full = fullWidthOf(cols);
    return (
      <section key={section.title}>
        {!inTab && <div className="rt-sec-title">{section.title}</div>}
        {section.hint && <p className="rt-sec-hint">{section.hint}</p>}
        <div className={section.rail ? 'rt-grid rt-grid-one' : 'rt-grid'}>
          {cols.map((col, ci) =>
            inputs.includes(col) ? (
              <label key={col.key} className={full.has(ci) ? 'rt-span-2' : undefined}>
                <span className="rt-label">
                  {col.label}
                  {isColumnRequiredFor(col, row) && <RequiredMark met={!!row[col.key]} title="Required while the row is in this state" />}
                  {columnGate(col) && <span className="c-tag rt-gate" title={`This column is settled and locked at Gate ${columnGate(col)}`}>G{columnGate(col)}</span>}
                </span>
                {renderEditor(col, row, index)}
                {sourceLine(col)}
                {helpLine(col, row)}
              </label>
            ) : (
              <div key={col.key} className={full.has(ci) ? 'rt-span-2' : undefined}>
                <span className="rt-label">{col.label}</span>
                <div className="rt-ro">{referenceValue(col, row, index)}</div>
              </div>
            ),
          )}
        </div>
      </section>
    );
  };

  return (
    <div id={`register-${config.key}`} className={embedded ? 'rt' : 'concept-tokens rt c-card rt-standalone'}>
      {!embedded && (
        <div className="rt-head">
          <div className="rt-head-title">
            <span>{config.title}</span>
            {config.gate && (
              <span className="c-tag" title={spansSeveralGates(config.gate) ? `Used at Gates ${config.gate.split(/[/-]/).join(", ")}. Each column is settled at the gate shown on it; the table locks once all of them have passed.` : undefined}>
                Gate {config.gate}
              </span>
            )}
            {spansSeveralGates(config.gate) && !hideGateNote && <span className="rt-head-note">columns lock at the gate on their tag</span>}
            {readOnly && <span className="c-tag c-tag-ok"><LockOutlined />Read-only</span>}
          </div>
          {config.description && !hideDescription && (
            <p className="rt-head-desc">
              <SheetRefs value={config.description} projectId={projectId} />
            </p>
          )}
          {reviewOwnerText && <p className="rt-head-desc">Review owner: {reviewOwnerText}</p>}
        </div>
      )}
      {!embedded && readOnly && (
        <div className="rt-lock">
          <LockOutlined />
          <span>{readOnlyReason ?? 'This evidence belongs to a gate that has already passed. To correct it, Backtrack to reopen that gate first.'}</span>
        </div>
      )}
      <PreWorkMark kind="register" entryKey={config.key} />
      {!embedded && <RegisterApplicabilityBlock registerKey={config.key} readOnly={readOnly} />}
      <GeneratedNaAcks home={`register:${config.key}`} />
      {saveProblems.length > 0 && (
        <Alert
          type="error"
          showIcon
          className="rt-alert"
          title={saveProblems.length === 1 ? 'This cannot be saved yet' : `${saveProblems.length} things to fix before saving`}
          description={
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {saveProblems.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          }
        />
      )}
      {softWarnings.length > 0 && (
        <Alert
          type="warning"
          showIcon
          className="rt-alert"
          title={warningsTitle ?? 'Check before saving'}
          description={
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {softWarnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          }
        />
      )}

      {config.changeView && (
        <p className="rt-note">
          This register is a view of the <a href={`#/projects/${projectId}/change-control`}>Change Control log</a>. Each row is a change recorded there; its
          title, request, reasons and communication are read from that record and are changed on it. What is entered here is this register&apos;s own: the
          department actions, the re-registration question and the Final Approver&apos;s decision.
        </p>
      )}
      {notices?.(draft)}
      <div ref={wrapRef} className={embedded ? 'c-card rt-body' : 'rt-body'}>
        {!inlineMode && !referenceMode && (
          <div className="rt-count">
            {draft.length} {config.mode === 'register' ? (draft.length === 1 ? 'row' : 'rows') : 'items'}
          </div>
        )}
        {referenceMode ? (
          <table className="rt-table rt-reference">
            <thead>
              <tr>
                {config.columns.map((col) => (
                  <th key={col.key}>{col.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {draft.map((row, index) => (
                <tr key={index}>
                  {config.columns.map((col, ci) => (
                    <td key={col.key} className={ci === 0 ? 'rt-reference-label' : undefined}>
                      {col.sheetRefs && text(row[col.key]) ? <SheetRefs value={text(row[col.key])} projectId={projectId} /> : text(row[col.key]) || <span className="rt-muted">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
              {draft.length === 0 && (
                <tr>
                  <td colSpan={config.columns.length} className="rt-empty">
                    No items.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : inlineMode ? (
          <table className="rt-table rt-inline">
            {inlineAuto && (
              <thead>
                <tr>
                  {config.columns.map((col) => (
                    <th key={col.key}>{col.label}</th>
                  ))}
                  {isRegister && <th style={{ width: REMOVE_COLUMN }} aria-label="Remove" />}
                </tr>
              </thead>
            )}
            <tbody>
              {draft.map((row, index) => (
                <tr key={index} className={rowClass(row)}>
                  {config.columns.map((col, ci) =>
                    // A first column that holds a fixed label reads as the row's heading; one the person fills in (a category
                    // picked per row) is an input like the rest.
                    ci === 0 && col.editable === false ? (
                      <th key={col.key} scope="row" className="rt-inline-label">
                        {identityCell(row, index)}
                      </th>
                    ) : (
                      <td key={col.key}>{renderEditor(col, row, index)}</td>
                    ),
                  )}
                  {isRegister && (
                    <td className="rt-inline-act">
                      <Tooltip title={removeBlock(row)}>
                        <span>
                          <Button
                            type="text"
                            danger
                            icon={<DeleteOutlined />}
                            aria-label="Remove row"
                            disabled={!!removeBlock(row) || readOnly}
                            onClick={() => removeRow(index)}
                          />
                        </span>
                      </Tooltip>
                    </td>
                  )}
                </tr>
              ))}
              {draft.length === 0 && (
                <tr>
                  <td className="rt-empty" colSpan={config.columns.length + (isRegister ? 1 : 0)}>
                    No rows yet.{isRegister ? ' Add the first one below.' : ''}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : tableMode ? (
          <table className="rt-table">
            <thead>
              <tr>
                <th>
                  <span className="rt-th-box">
                    <span className="rt-th" title={identity.label}>{identity.label}</span>
                    {columnGate(identity) && <span className="c-tag rt-gate" title={`This column is settled and locked at Gate ${columnGate(identity)}`}>G{columnGate(identity)}</span>}
                  </span>
                </th>
                {shown.map((col) => (
                  <th key={col.key} style={{ width: isTextColumn(col) ? TEXT_PREVIEW_WIDTH : DECISION_WIDTH }}>
                    <span className="rt-th-box">
                      <span className="rt-th" title={col.label}>{col.label}</span>
                      {columnGate(col) && <span className="c-tag rt-gate" title={`This column is settled and locked at Gate ${columnGate(col)}`}>G{columnGate(col)}</span>}
                    </span>
                  </th>
                ))}
                {preview && <th>{preview.label}</th>}
                <th style={{ width: CHEVRON }} aria-label="Open" />
              </tr>
            </thead>
            <tbody>
              {draft.map((row, index) => (
                <tr
                  key={index}
                  className={rowClass(row)}
                  aria-selected={openIndex === index}
                  onClick={() => setOpenIndex(index)}
                >
                  <td>{identityCell(row, index)}</td>
                  {shown.map((col) => (
                    <td key={col.key} onClick={stop}>
                      {isTextColumn(col) ? (<div className="rt-preview">{col.sheetRefs && text(row[col.key]) ? <SheetRefs value={text(row[col.key])} projectId={projectId} /> : text(row[col.key]) || <span className="rt-muted">—</span>}</div>) : renderEditor(col, row, index)}
                    </td>
                  ))}
                  {preview && (
                    <td>
                      <div className="rt-preview">{preview.sheetRefs && text(row[preview.key]) ? <SheetRefs value={text(row[preview.key])} projectId={projectId} /> : text(row[preview.key]) || <span className="rt-muted">—</span>}</div>
                    </td>
                  )}
                  <td className="rt-chev"><RightOutlined /></td>
                </tr>
              ))}
              {draft.length === 0 && (
                <tr>
                  <td colSpan={shown.length + (preview ? 3 : 2)} className="rt-empty">
                    No rows yet.{isRegister ? ' Add the first one below.' : ''}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : (
          <ul className="rt-list">
            {draft.map((row, index) => (
              <li
                key={index}
                className={rowClass(row)}
                aria-selected={openIndex === index}
                onClick={() => setOpenIndex(index)}
              >
                <div className="rt-list-head">
                  <div style={{ minWidth: 0 }}>{identityCell(row, index)}</div>
                  <RightOutlined className="rt-chev" />
                </div>
                {candidates.length > 0 && (
                  <div className="rt-list-controls" onClick={stop}>
                    {candidates.slice(0, 2).map((col) => (
                      <label key={col.key}>
                        <span className="rt-label">{col.label}</span>
                        {renderEditor(col, row, index)}
                        {sourceLine(col)}
                        {helpLine(col, row)}
                      </label>
                    ))}
                  </div>
                )}
              </li>
            ))}
            {draft.length === 0 && <li className="rt-empty">No rows yet.{isRegister ? ' Add the first one below.' : ''}</li>}
          </ul>
        )}
        {isRegister && (
          <div className="rt-add">
            <Tooltip title={rowsFrozen ? rowsFrozenReason(rowsFrozen) : access.canChangeRows ? viewReason ?? addBlockedReason : access.reason}>
              <span style={{ display: 'block' }}>
                <Button type="dashed" block icon={<PlusOutlined />} onClick={addRow} disabled={!!rowsFrozen || !access.canChangeRows || !!addBlockedReason || !!viewReason}>
                  Add row
                </Button>
              </span>
            </Tooltip>
            {extraActions?.(draft, update)}
          </div>
        )}
      </div>

      {dirty && (
        // Embedded in a page there is no card around it, so the bar is a padded card of its own.
        <div className={embedded ? 'page-savebar' : 'rt-savebar'}>
          <SaveBar
            dirty={dirty}
            onSave={save}
            onDiscard={discard}
            disabled={saveProblems.length > 0}
            disabledReason={saveProblems.join(' · ')}
          />
        </div>
      )}

      <Drawer
        open={!inlineMode && openRow !== undefined}
        onClose={() => setOpenIndex(null)}
        size={screens.md ? (hasRail && screens.lg ? 800 : 560) : '100%'}
        mask={!screens.xxl}
        closable={false}
        rootClassName="concept-tokens"
        title={
          openRow &&
          openIndex !== null && (
            <div className="rt-drawer-head">
              <div style={{ minWidth: 0 }}>
                <div className="rt-drawer-count">
                  {config.title} · {openIndex + 1} of {draft.length}
                </div>
                <div className="rt-drawer-name">{rowName(openRow) || `Row ${openIndex + 1}`}</div>
                {rowSubtitle(openRow) && <div className="rt-sub">{subtitleNode(openRow)}</div>}
              </div>
              <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                <Button type="text" disabled={false} icon={<UpOutlined />} aria-label="Previous row" onClick={() => step(-1)} />
                <Button type="text" disabled={false} icon={<DownOutlined />} aria-label="Next row" onClick={() => step(1)} />
                <Button type="text" disabled={false} aria-label="Close" onClick={() => setOpenIndex(null)}>
                  ✕
                </Button>
              </div>
            </div>
          )
        }
        footer={
          !readOnly && openRow !== undefined && openIndex !== null ? (
            <div className="rt-drawer-foot">
              {/* No "Done" button: it only closed the drawer (the ✕ does that)
                  while reading as if the row were finished or saved. */}
              <DrawerSaveFooter
                dirty={dirty}
                onSave={save}
                onOwnAction={markOwn}
                // Save closes the drawer (project owner, 2026-10-12); Save & next is the way to keep walking the rows.
                onClose={() => setOpenIndex(null)}
                // The page-level rules that block Save (blank rows, validation) block it here too.
                disabled={saveProblems.length > 0}
                disabledReason={saveProblems[0]}
                leading={isRegister ? (
                  <>
              <Tooltip title={removeBlock(draft[openIndex])}>
                <span>
                  {/* No "Remove this row?" step: the removal only changes the draft, and Discard (or leaving the
                      page) brings the row back until the table is saved. */}
                  <Button
                    danger
                    type="text"
                    icon={<DeleteOutlined />}
                    disabled={!!removeBlock(draft[openIndex])}
                    onClick={() => removeRow(openIndex)}
                  >
                    Remove row
                  </Button>
                </span>
              </Tooltip>
                  </>
                ) : undefined}
                onSaveAndNext={openIndex < draft.length - 1 ? async () => { const ok = await save(); if (ok) step(1); return ok; } : undefined}
              />
            </div>
          ) : undefined
        }
      >
        {openRow && openIndex !== null && drawerSections && (
          <div className={hasRail ? 'rt-split' : undefined}>
            <div className="rt-sections">
              {autoIdColumns.length > 0 && (
                <div className="rt-grid">
                  {autoIdColumns.map((col) => (
                    <label key={col.key} className="rt-span-2">
                      <span className="rt-label">{col.label}</span>
                      <Input disabled value={text(openRow[col.key])} placeholder="Assigned on save" />
                      <span className="rt-help">Generated by the system, not typed.</span>
                    </label>
                  ))}
                </div>
              )}
              {config.drawerTabs ? (
                <DrawerTabs
                  forceRender
                  tabs={drawerSections
                    .filter((s) => !s.rail && s.cols.some((c) => isShown(c, openRow)))
                    .map((s) => ({
                      key: s.title,
                      label: s.title,
                      // A tab that still has a required field empty says so without being opened.
                      dot: s.cols.some((c) => isShown(c, openRow) && isColumnRequiredFor(c, openRow) && text(openRow[c.key]).trim() === ''),
                      children: drawerSection(s, openRow, openIndex, true),
                    }))}
                />
              ) : (
                drawerSections.filter((s) => !s.rail).map((s) => drawerSection(s, openRow, openIndex))
              )}
            </div>
            {hasRail && <aside className="rt-rail">{drawerSections.filter((s) => s.rail).map((s) => drawerSection(s, openRow, openIndex))}</aside>}
          </div>
        )}
        {openRow && openIndex !== null && !drawerSections && (
          <div className="rt-sections">
            {(editable.length > 0 || autoIdColumns.length > 0) && (
              <section>
                <div className="rt-sec-title">{readOnly ? 'Details' : 'Edit'}</div>
                <div className="rt-grid">
                  {autoIdColumns.map((col) => (
                    <label key={col.key} className="rt-span-2">
                      <span className="rt-label">{col.label}</span>
                      <Input disabled value={text(openRow[col.key])} placeholder="Assigned on save" />
                      <span className="rt-help">Generated by the system, not typed.</span>
                    </label>
                  ))}
                  {editable.map((col, ci) => !isShown(col, openRow) ? null : (
                    <label key={col.key} className={fullWidthFields.has(ci) ? 'rt-span-2' : undefined}>
                      <span className="rt-label">
                        {col.label}
                        {isColumnRequiredFor(col, openRow) && <RequiredMark met={!!openRow[col.key]} title="Required while the row is in this state" />}
                        {columnGate(col) && <span className="c-tag rt-gate" title={`This column is settled and locked at Gate ${columnGate(col)}`}>G{columnGate(col)}</span>}
                      </span>
                      {renderEditor(col, openRow, openIndex)}
                      {sourceLine(col)}
                      {helpLine(col, openRow)}
                    </label>
                  ))}
                </div>
              </section>
            )}
            {reference.length > 0 && (
              <section>
                <div className="rt-sec-title">Reference</div>
                <dl className="rt-dl">
                  {reference.map((col) => (
                    <div key={col.key} className="rt-dl-row">
                      <dt>{col.label}</dt>
                      <dd>
                        {referenceValue(col, openRow, openIndex)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
