import { useMemo, useState } from 'react';
import ReviewOwnerLine from '../components/ReviewOwnerLine';
import { Button, Collapse, DatePicker, Empty, Input, InputNumber, Select, Table, Tooltip } from 'antd';
import dayjs from 'dayjs';
import { CloudDownloadOutlined, ExclamationCircleOutlined, LockOutlined } from '@ant-design/icons';
import { Link, useParams } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import type { BomLine, CostingInputs, PackagingBomLine, RegisterRow } from '@mbc360/shared/types';
import FormulaPropertiesCard from '../components/FormulaPropertiesCard';
import GeneratedNaAcks from '../components/GeneratedNaAcks';
import CosmetriImportModal from '../components/CosmetriImportModal';
import FormulaVersionModal from '../components/FormulaVersionModal';
import { bomReconciliationOnly } from '@mbc360/shared/utils/formulaBaseline';
import { formulaVersionState } from '@mbc360/shared/utils/formulaLifecycle';
import FormulaSupersessionCard from '../components/FormulaSupersessionCard';
import FormulaVersionProposalNotice from '../components/FormulaVersionProposalNotice';
import HistoryTimeline from '../components/HistoryTimeline';
import OpenChangesNotice from '../components/OpenChangesNotice';
import FormulaVersionCompareModal, { type FormulaVersionOption } from '../components/FormulaVersionCompareModal';
import { currentGateIndex, gateIndex, isGateRefLocked, isGateSignedStanding } from '@mbc360/shared/utils/gateProgress';
import { bomWatchMatches } from '@mbc360/shared/utils/ingredientWatch';
import { useCosmetriStatus } from '../integrations/useCosmetriStatus';
import { composeReviewOwner, type ReviewOwnerSpec } from '@mbc360/shared/config/reviewers';
import { COSTING_FEASIBILITY_STATUSES, COSTING_STATUS_NOT_APPLICABLE } from '@mbc360/shared/config/gates';
import { DECISION_OPTIONS } from '@mbc360/shared/config/registers';
import UserSelect from '../components/UserSelect';
import { patchArray, useDraft } from '../hooks/useDraft';
import { NUMERIC_CELL, NUMERIC_COLUMN } from '../utils/numeric';
import SaveBar from '../components/SaveBar';
import Notice from '../components/Notice';
import RecordList, { RecordField } from '../components/RecordList';
import DrawerTabs from '../components/DrawerTabs';
import { TABLE_STICKY } from '../theme/tokens';
import '../styles/concept.css';
import './BomCosting.css';
import ReferenceSource from '../components/ReferenceSource';
import NextActionSelect from '../components/NextActionSelect';
import ChangeRefSelect from '../components/ChangeRefSelect';
import SelfAttestField from '../components/SelfAttestField';
import { projectLabel } from '../utils/projectLabel';

// Formula BOM's own review-owner combo (workbook): Formulation owner, Quality
// co-review (Formula BOM & sensory testing), Project Manager co-sign (appended
// by composeReviewOwner). Composed per project from identity.reviewers.
const FORMULA_BOM_REVIEW_OWNER: ReviewOwnerSpec = {
  owner: { role: 'formulation' },
  coReview: [{ role: 'quality', hat: 'Formula BOM & sensory testing' }],
};

function money(v: number) {
  return v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 });
}

export default function BomCosting() {
  const { projectId, section } = useParams();
  const project = useAppStore((s) => s.projects.find((p) => p.identity.id === projectId));
  const setBom = useAppStore((s) => s.setBom);
  const setPackagingBomBulk = useAppStore((s) => s.setPackagingBomBulk);
  const setCosting = useAppStore((s) => s.setCosting);
  const cosmetriStatus = useCosmetriStatus().status;
  const cosmetriConnected = !!cosmetriStatus.usable;
  const [importOpen, setImportOpen] = useState(false);
  const [versionOpen, setVersionOpen] = useState(false);
  const [compare, setCompare] = useState<{ from?: string; to?: string } | undefined>();

  // Hooks must run unconditionally, so seed drafts from empty defaults when
  // there's no project yet — the early return below happens after.
  const bomDraft = useDraft<BomLine[]>(project?.bom ?? []);
  const packagingDraft = useDraft<PackagingBomLine[]>(project?.packagingBom ?? []);
  const costingDraft = useDraft<CostingInputs>(
    project?.costing ?? {
      batchSizeKg: 0,
      fillSizeG: 0,
      targetUnits: 0,
      packagingCostPerUnit: 0,
      labourOverheadPerUnit: 0,
      freightOtherPerUnit: 0,
      targetSellPrice: 0,
      feasibilityStatus: '',
    },
  );

  // Two lines pointing at the same Cosmetri raw material (whichever source —
  // a full-formula import or the manual picker) is always a mistake: combine
  // the % w/w into one line instead. Lines with no raw material picked yet
  // (empty rmCode) are excluded — several blank rows while filling in a BOM
  // is normal, not a duplicate. Blocks Save entirely rather than just warning,
  // since a duplicate would double-count cost/composition and could hide a
  // watch-list match relevant to the merged quantity.
  //
  // Must run before the `!project` early return below (Rules of Hooks — every
  // hook runs on every render regardless of that condition), so it reads
  // `bomDraft.draft` directly rather than the `draftBom` alias defined after
  // the return.
  const duplicateRawMaterials = useMemo(() => {
    const lineNumbersByRmCode = new Map<string, number[]>();
    for (const l of bomDraft.draft) {
      if (!l.rmCode) continue;
      lineNumbersByRmCode.set(l.rmCode, [...(lineNumbersByRmCode.get(l.rmCode) ?? []), l.line]);
    }
    for (const [rmCode, lines] of lineNumbersByRmCode) {
      if (lines.length < 2) lineNumbersByRmCode.delete(rmCode);
    }
    return lineNumbersByRmCode;
  }, [bomDraft.draft]);

  if (!project) return <Empty description="Project not found" />;

  const { bom, packagingBom } = project;
  const id = project.identity.id;
  const versionOptions: FormulaVersionOption[] = [
    ...project.formulaVersionHistory.map((r) => ({ version: r.previousVersion, bom: r.previousBomSnapshot })),
    { version: project.formulaVersion, bom: project.bom },
  ];
  const draftBom = bomDraft.draft;
  const draftPackaging = packagingDraft.draft;
  const costing = costingDraft.draft;

  // Each of the three BOM/Costing sheets belongs to a different department, so the page renders exactly one
  // of them (via /bom/:section); the bare /bom route forwards to the Formula BOM.
  const showFormula = section !== 'packaging' && section !== 'costing';
  // A new formula version can be created only while Gate 05 is the gate open for work (project owner's decision).
  const formulaVersionOpen = currentGateIndex(project) === gateIndex('SG05');
  const showPackaging = section === 'packaging';
  const showCosting = section === 'costing';

  const totalPercent = draftBom.reduce((sum, l) => sum + (l.percentWw || 0), 0);
  // F14: manual lines not yet reconciled to a Cosmetri formula.
  const unreconciledBom = draftBom.filter((l) => !l.fromCosmetri && !l.reconciled);

  const hasDuplicateRawMaterials = duplicateRawMaterials.size > 0;

  // A line with no raw material picked at all (only possible on a manual/
  // picker line — a Cosmetri import always sets rmCode) blocks Save the same
  // way a duplicate does: an incomplete identity can't be reconciled, priced
  // or watch-list screened.
  const emptyRawMaterialLines = draftBom.filter((l) => !l.rmCode);
  const hasEmptyRawMaterialLines = emptyRawMaterialLines.length > 0;

  // A material may only be picked into the Formula BOM once R&I/Procurement
  // has screened AND approved it in Supplier_RM_Evidence (Gate 4) — Gate 4's
  // ingredient screening must happen before Gate 5 locks the formula (see
  // registers.ts's `linkedGate: '05_Formula_BOM_Costing'` note and
  // F1_Per_Gate_Open_Questions.md). Tightened 2026-07-23 (user-requested):
  // previously this only required *some* Supplier & RM Evidence row to
  // exist (even an identity-only stub auto-created by CosmetriImportModal,
  // or one added but not yet actually screened) — now it requires that
  // row's `approvedForUse` checkbox to be checked, so a manual line can't
  // reference a raw material that's been added to the register but hasn't
  // actually cleared screening yet. Only applies to manually-picked lines
  // below; a full-formula Cosmetri import (`fromCosmetri`) is a different,
  // already-established trust boundary and is intentionally exempt.
  // 2026-07-23, further tightened (user-requested): the manual-line picker
  // used to search Cosmetri's *entire* raw-material catalogue live (a
  // network call on every page visit) and only then filter down to the
  // approved subset. Since a manual line can only ever reference an already-
  // approved row anyway, that live fetch was both wasteful and the source of
  // a load-order flicker (existing lines briefly looked "not in Cosmetri" on
  // every visit until the fetch resolved) — the approved subset is already
  // sitting locally in `project.registers`, so the picker is built from that
  // directly with no network round-trip and no loading state at all. None of
  // this (nor `rawMaterialOptions`/`rawMaterialById` below) needs
  // memoizing any more either — they now only scan the project's own
  // (small, at most a few dozen rows) Supplier & RM Evidence register,
  // unlike the old up-to-1,000-row live Cosmetri catalogue scan that
  // memoization used to guard against.
  const approvedRmRows = (project.registers['supplierRmEvidence'] ?? []).filter(
    (r) => r.approvedForUse === true && r.rmCode,
  );
  const rmCodesApprovedForUse = new Set(approvedRmRows.map((r) => String(r.rmCode)));

  // A manually-picked line whose raw material has no *approved* Supplier_RM_
  // Evidence record (never had one, it was later removed, the checkbox was
  // unchecked again, or legacy data from before this constraint existed)
  // blocks Save the same way — Gate 4 screening + approval must be done
  // before Gate 5 locks the formula around it. Exempts `fromCosmetri` lines
  // (full-formula import, a different trust boundary).
  const unapprovedManualLines = draftBom.filter(
    (l) => !l.fromCosmetri && l.rmCode && !rmCodesApprovedForUse.has(l.rmCode),
  );
  const hasUnapprovedManualLines = unapprovedManualLines.length > 0;

  // Gate-level edit lock (2026-07-23): Formula BOM & Costing belong to Gate 05,
  // Packaging BOM to Gate 06 — read-only once that gate has passed (edit via
  // Backtrack). `formulaLocked` also gates New-version / Import / Add line.
  // Also read-only while a signature stands on Gate 05: the signers attested to this composition (SW-24).
  const formulaLocked = isGateRefLocked(project, '05') || isGateSignedStanding(project, 'SG05');
  const packagingLocked = isGateRefLocked(project, '06');
  const LOCK_REASON =
    'This gate has passed or is signed — its evidence is read-only. Withdraw the signature, or Backtrack, to change it.';

  const bomSaveBlocked =
    hasDuplicateRawMaterials || hasEmptyRawMaterialLines || hasUnapprovedManualLines || formulaLocked;
  // On a locked formula the one change that can still be saved is reconciling lines (see bomReconciliationOnly).
  const bomSaveDisabled = bomSaveBlocked && !(formulaLocked && bomDraft.dirty && bomReconciliationOnly(project.bom, bomDraft.draft));

  const watchMatches = bomWatchMatches(project);
  const unitsPerBatch = costing.fillSizeG > 0 ? (costing.batchSizeKg * 1000) / costing.fillSizeG : 0;

  const derived = (l: BomLine) => {
    const kgNeeded = (l.percentWw / 100) * costing.batchSizeKg;
    const costPerBatch = kgNeeded * (l.costPerKg || 0);
    const costPerUnit = unitsPerBatch > 0 ? costPerBatch / unitsPerBatch : 0;
    return { kgNeeded, costPerBatch, costPerUnit };
  };

  // "{grade/trade name} | {rmCode}" — same format `rmDisplayName` uses for
  // `fromCosmetri` lines, so a manual line's picker shows an identical style
  // once something is selected. No quality-status suffix needed any more:
  // every row here already passed the `approvedForUse` filter above.
  const rawMaterialLabel = (r: RegisterRow) => `${String(r.grade || r.inciName || r.rmCode)} | ${String(r.rmCode)}`;

  // Built from the (already-filtered, already-local) `approvedRmRows` — see
  // the comment above it for why this no longer needs memoizing.
  const rawMaterialOptions = approvedRmRows.map((r) => ({ value: String(r.rmCode), label: rawMaterialLabel(r) }));
  const rawMaterialById = new Map(approvedRmRows.map((r) => [String(r.rmCode), r]));
  // The Supplier & RM Evidence row a manual line is pointed at, if any — used
  // to lock/pre-fill the fields that register already carries (Supplier);
  // INCI/CAS stay user-entered either way (see the Ingredient/INCI column).
  const matchedRawMaterial = (l: BomLine) => rawMaterialById.get(l.rmCode);

  const packagingDerived = (l: PackagingBomLine) =>
    l.unitCost * l.unitsPerFinishedUnit * (1 + (l.wastagePercent || 0) / 100);
  const packagingCostTotal = draftPackaging.reduce((sum, l) => sum + packagingDerived(l), 0);

  const formulaCostPerUnit = draftBom.reduce((sum, l) => sum + derived(l).costPerUnit, 0);
  const cogs =
    formulaCostPerUnit +
    costing.packagingCostPerUnit +
    costing.labourOverheadPerUnit +
    costing.freightOtherPerUnit;
  const margin = costing.targetSellPrice > 0 ? ((costing.targetSellPrice - cogs) / costing.targetSellPrice) * 100 : 0;

  const patchBomLine = (index: number, patch: Partial<BomLine>) =>
    bomDraft.update((prev) => patchArray(prev, index, patch));
  const addBomLine = () =>
    bomDraft.update((prev) => [
      ...prev,
      { line: prev.length + 1, rmCode: '', inciName: '', functionRole: '', supplier: '', percentWw: 0, costPerKg: 0 },
    ]);
  const removeBomLine = (index: number) =>
    bomDraft.update((prev) => prev.filter((_, i) => i !== index).map((l, i) => ({ ...l, line: i + 1 })));
  // On a locked formula the only change that can be saved is reconciling lines (Gate 7 asks for it after the Gate 05 lock).
  const reconcileOnly = formulaLocked && bomDraft.dirty && bomReconciliationOnly(project.bom, draftBom);
  const saveReconciliation = () => {
    if (!reconcileOnly) return;
    setBom(id, draftBom);
    bomDraft.markSaved();
  };
  const saveBom = () => {
    // Defense in depth — the Save button is already disabled in this case
    // (see the SaveBar `disabled` prop below), but never silently commit a
    // duplicate or incomplete (no raw material picked) line even if that's
    // somehow bypassed.
    if (reconcileOnly) return saveReconciliation();
    if (bomSaveBlocked) return;
    setBom(id, draftBom);
    bomDraft.markSaved();
  };

  const patchPackagingLine = (index: number, patch: Partial<PackagingBomLine>) =>
    packagingDraft.update((prev) => patchArray(prev, index, patch));
  const addPackagingLine = () =>
    packagingDraft.update((prev) => [
      ...prev,
      {
        line: prev.length + 1,
        component: '',
        componentType: '',
        supplier: '',
        unitsPerFinishedUnit: 1,
        unitCost: 0,
        wastagePercent: 0,
      },
    ]);
  const removePackagingLine = (index: number) =>
    packagingDraft.update((prev) => prev.filter((_, i) => i !== index).map((l, i) => ({ ...l, line: i + 1 })));
  const savePackaging = () => {
    setPackagingBomBulk(id, draftPackaging);
    packagingDraft.markSaved();
  };

  const saveCosting = () => {
    setCosting(id, costing);
    costingDraft.markSaved();
  };

  // The cost lines that add up to COGS per unit, in the order the ledger shows them.
  const costParts = [
    { key: 'formula', label: 'Formula', value: formulaCostPerUnit },
    { key: 'packaging', label: 'Packaging', value: costing.packagingCostPerUnit },
    { key: 'labour', label: 'Labour', value: costing.labourOverheadPerUnit },
    { key: 'freight', label: 'Freight', value: costing.freightOtherPerUnit },
  ];
  // A ledger row the person types into, and one the page calculates (plain, no box).
  const ledgerInput = (label: string, field: keyof CostingInputs, unit?: string, step = 0.01, hint?: string) => (
    <div className="cc-row">
      <span className="cc-l">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <InputNumber
        className="cc-input"
        min={0}
        step={step}
        suffix={unit}
        value={costing[field] as number}
        disabled={formulaLocked}
        onChange={(v) => costingDraft.update((prev) => ({ ...prev, [field]: v ?? 0 }))}
      />
    </div>
  );
  const ledgerCalc = (label: string, hint: string | undefined, value: string) => (
    <div className="cc-row">
      <span className="cc-l">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <span className="cc-v cc-calc">{value}</span>
    </div>
  );

  // A row is flagged when it is one of the reasons Save is blocked, so the
  // line to fix is visible in the list without opening every drawer.
  const lineBlocksSave = (l: BomLine) =>
    !l.rmCode || duplicateRawMaterials.has(l.rmCode) || (!l.fromCosmetri && !rmCodesApprovedForUse.has(l.rmCode));

  // F14: source & reconciliation state. Cosmetri lines are inherently
  // reconciled; a manual line is "Draft - Not Reconciled" until it is
  // reconciled to a controlled Cosmetri formula (blocks Gate 7 / 10 / 11).
  // Shown on the row itself so reconciling a line stays one click, as it was
  // in the table; inert once Gate 05 has passed, since the change could not be
  // saved anyway.
  const sourceTag = (l: BomLine, i: number) =>
    l.fromCosmetri ? (
      <span className="c-tag c-tag-dot c-tag-ok">Cosmetri</span>
    ) : l.reconciled ? (
      <Tooltip title="Manual line reconciled to a Cosmetri formula">
        <button
          type="button"
          className="c-tag c-tag-dot bom-tag-btn"
          onClick={() => patchBomLine(i, { reconciled: false })}
        >
          Reconciled
        </button>
      </Tooltip>
    ) : (
      <Tooltip title="Reconcile this manual line against a controlled Cosmetri formula (required before Gate 7)">
        <button
          type="button"
          className="c-tag c-tag-dot c-tag-warn bom-tag-btn"
          onClick={() => patchBomLine(i, { reconciled: true })}
        >
          Draft — reconcile
        </button>
      </Tooltip>
    );

  // F14/Gate 4: a manual line identifies its raw material by picking it from
  // the already-approved Supplier & RM Evidence list — not free text, and
  // (2026-07-23) no longer a live Cosmetri catalogue search either, since only
  // materials that already cleared Gate 4 screening (`approvedForUse`) are ever
  // selectable here anyway. A material not yet screened/approved goes through
  // Supplier & RM Evidence first (which has its own Cosmetri picker for adding
  // a new row), or the Power Apps "create new raw material" request if it's not
  // in Cosmetri at all (see the Integrations page). The label dropped its
  // "(Cosmetri)" qualifier (2026-07-23, user-reported): the row's Source tag
  // already shows provenance.
  const rawMaterialControl = (l: BomLine, i: number) => {
    const isDuplicate = !!l.rmCode && duplicateRawMaterials.has(l.rmCode);
    const isEmpty = !l.rmCode;
    return l.fromCosmetri ? (
      // Read-only, same label format as the picker below — a full-formula
      // import used to just show the raw internal join key (rmCode, e.g.
      // "RM-57136"), which isn't anything a human sees inside Cosmetri itself.
      <Tooltip title={isDuplicate ? 'Duplicate raw material — cannot save' : 'From Cosmetri — read-only'}>
        <span className={isDuplicate ? 'bom-bad' : 'rt-static'}>{l.rmDisplayName || l.rmCode}</span>
      </Tooltip>
    ) : (
      <Select
        style={{ width: '100%' }}
        showSearch
        allowClear
        disabled={formulaLocked}
        status={isDuplicate || isEmpty ? 'error' : undefined}
        placeholder="Search approved raw material…"
        value={l.rmCode || undefined}
        optionFilterProp="label"
        options={
          // Keep the line's current value selectable/visible even if it's no
          // longer pickable for any reason (legacy data, its
          // Supplier_RM_Evidence row was later deleted, or the `approvedForUse`
          // checkbox was unchecked again) — never silently blank out existing
          // data just by rendering it.
          l.rmCode && !rawMaterialOptions.some((o) => o.value === l.rmCode)
            ? [
                {
                  value: l.rmCode,
                  label: `${l.rmDisplayName || l.rmCode} — not approved for use in Supplier & RM Evidence`,
                },
                ...rawMaterialOptions,
              ]
            : rawMaterialOptions
        }
        onChange={(value: string | undefined) => {
          const match = value ? rawMaterialById.get(value) : undefined;
          patchBomLine(i, {
            rmCode: value ?? '',
            rmDisplayName: match ? rawMaterialLabel(match) : undefined,
            // Supplier is a real field already captured on the Supplier & RM
            // Evidence row — safe to set as an actual value. INCI is left to
            // the user (see the Ingredient/INCI field's placeholder instead),
            // so this never silently sets `inciName` from a value that could
            // masquerade as verified data feeding the prohibited/caution
            // ingredient screen.
            ...(match && { supplier: String(match.supplier ?? '') }),
          });
        }}
      />
    );
  };

  // Read-only whenever the supplier is a value already captured elsewhere — a
  // full formula import (fromCosmetri) or a manual line pointed at an approved
  // Supplier & RM Evidence row — since a silent local edit here would just
  // drift from what that record actually says.
  const lineSupplier = (l: BomLine) => {
    const match = matchedRawMaterial(l);
    return match ? String(match.supplier ?? '') : l.supplier;
  };

  const percentControl = (l: BomLine, i: number) =>
    l.fromCosmetri ? (
      <Tooltip title="From Cosmetri — read-only">
        <span className="rt-static bom-num">{money(l.percentWw)}</span>
      </Tooltip>
    ) : (
      <InputNumber
        min={0}
        max={100}
        step={0.1}
        style={{ ...NUMERIC_CELL, width: '100%' }}
        disabled={formulaLocked}
        value={l.percentWw}
        onChange={(v) => patchBomLine(i, { percentWw: v ?? 0 })}
      />
    );

  const sectionTitle = section === 'formula' ? 'Formula BOM' : section === 'packaging' ? 'Packaging BOM' : section === 'costing' ? 'Costing Calculator' : 'Formula BOM';
  const formulaReviewOwner = composeReviewOwner(FORMULA_BOM_REVIEW_OWNER, project.identity.reviewers);
  const gateTag = (gate: string, locked: boolean) => (
    <span className={`c-tag${locked ? ' c-tag-ok' : ''}`}>
      {locked && <LockOutlined />}
      Gate {gate}
      {locked ? ' · Read-only' : ''}
    </span>
  );

  return (
    <div className="concept bom">
      {/* Header (2026-10 concept): replaces the Project Identification card,
          which only repeated context here, and the separate Review owner card.
          The review owner stays scoped to the Formula BOM section (Packaging /
          Costing have different owners: Packaging / Supply Chain respectively),
          as it was when it had its own card (2026-07-23, user-requested). */}
      <div className="bom-head">
        <div className="bom-title-row">
          <h1 className="bom-title">{sectionTitle}</h1>
          {(showFormula || showCosting) && gateTag('05', formulaLocked)}
          {showPackaging && gateTag('06', packagingLocked)}
          {showFormula && <span className="c-tag">Formula {project.formulaVersion}</span>}
        </div>
        <p className="bom-meta">
          {projectLabel(id, project.identity.productSku)}
        </p>
        {showFormula && formulaReviewOwner && <ReviewOwnerLine text={formulaReviewOwner} />}
        {showFormula && (
          <div className="bom-head-actions">
            <Tooltip title={formulaVersionOpen ? undefined : 'Available only while Gate 05 is the open gate.'}>
              <span>
                <Button disabled={!formulaVersionOpen} onClick={() => setVersionOpen(true)}>
                  Propose formula version
                </Button>
              </span>
            </Tooltip>
            <Tooltip
              title={
                formulaLocked
                  ? LOCK_REASON
                  : cosmetriConnected
                    ? 'Import composition, INCI/CAS and supplier names read-only from Cosmetri'
                    : (cosmetriStatus.problem ?? 'Connect Cosmetri in Integrations first')
              }
            >
              {/* A disabled antd Button swallows the hover the Tooltip needs. */}
              <span>
                <Button
                  icon={<CloudDownloadOutlined />}
                  disabled={!cosmetriConnected || formulaLocked}
                  onClick={() => setImportOpen(true)}
                >
                  Import from Cosmetri
                </Button>
              </span>
            </Tooltip>
          </div>
        )}
      </div>

      {showFormula && (
        <OpenChangesNotice
          projectId={project.identity.id}
          gateNumbers={['05']}
          scope={`the formula (${project.formulaVersion})`}
          note="A change cannot edit a locked formula by itself: once Gate 05 has passed, Backtrack to Gate 05 first."
        />
      )}

      {showFormula && (
        <>
          <GeneratedNaAcks home="formulaProperties" />
          <FormulaPropertiesCard project={project} />
        </>
      )}

      {showFormula && <FormulaVersionProposalNotice project={project} />}

      {/* C3: automatic watch-list cross-check on every BOM ingredient. */}
      {showFormula && watchMatches.length > 0 && (
        <Notice
          tone="bad"
          title={`Automatic ingredient screen: ${watchMatches.length} formula line${watchMatches.length > 1 ? 's' : ''} matched a watch-list — review required`}
        >
          <div className="bom-watch">
            {watchMatches.map((m) => (
              <div key={m.line} className="bom-watch-row">
                <span>
                  Line {m.line} — <b>{m.inciName}</b>:
                </span>
                {m.hits.map((h) => (
                  <span key={`${h.kind}-${h.group}`} className={`c-tag c-tag-dot ${h.kind === 'prohibited' ? 'c-tag-bad' : 'c-tag-warn'}`}>
                    {h.kind === 'prohibited' ? 'Prohibited list' : 'PB caution'} · {h.group}
                    {h.matchedBy === 'cas' ? ` (CAS ${h.matchedValue})` : ''}
                  </span>
                ))}
              </div>
            ))}
            <div>
              Record the review conclusion in{' '}
              <Link className="c-link" to={`/projects/${id}/registers/reg/prohibitedIngredients`}>
                Prohibited Ingredient Watch-list
              </Link>{' '}
              and{' '}
              <Link className="c-link" to={`/projects/${id}/registers/reg/pbCautionLimits`}>
                Pregnancy / Breastfeeding Caution Limits
              </Link>
              .
            </div>
          </div>
        </Notice>
      )}

      {showFormula && (
        <>
          {/* The reasons Save is blocked stay above the list, where the
              SaveBar's "Resolve the issue(s) flagged above" points. */}
          {formulaLocked && (
            <Notice tone="info" title="Read-only — Gate 05 passed">
              {LOCK_REASON}
            </Notice>
          )}
          {hasEmptyRawMaterialLines && (
            <Notice tone="bad" title="Raw material not selected — cannot save">
              {`Every Formula BOM line needs a raw material picked from an approved Supplier & RM Evidence record before it can be saved. Affected: line${emptyRawMaterialLines.length > 1 ? 's' : ''} ${emptyRawMaterialLines.map((l) => l.line).join(', ')}.`}
            </Notice>
          )}
          {hasDuplicateRawMaterials && (
            <Notice tone="bad" title="Duplicate raw material — cannot save">
              Each Formula BOM line must reference a different raw material — combine the % w/w into a single line
              instead of repeating it. Affected:
              <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
                {[...duplicateRawMaterials.entries()].map(([rmCode, lines]) => {
                  const label = draftBom.find((l) => l.rmCode === rmCode)?.rmDisplayName || rmCode;
                  return <li key={rmCode}>{`${label} (lines ${lines.join(', ')})`}</li>;
                })}
              </ul>
            </Notice>
          )}
          {hasUnapprovedManualLines && (
            <Notice tone="bad" title="Raw material not approved for use — cannot save">
              {`Every manually-picked Formula BOM line must reference a material whose Supplier & RM Evidence record has "Approved for use?" checked (Gate 4 screening + approval before Gate 5 locks the formula). Affected: line${unapprovedManualLines.length > 1 ? 's' : ''} ${unapprovedManualLines.map((l) => l.line).join(', ')} — check "Approved for use?" on that material's Supplier & RM Evidence record first.`}
            </Notice>
          )}
          {unreconciledBom.length > 0 && (
            <Notice
              tone="warn"
              title={`${unreconciledBom.length} manual BOM line${unreconciledBom.length > 1 ? 's' : ''} not reconciled to Cosmetri (Draft)`}
            >
              Manual composition must be reconciled to a controlled Cosmetri formula before Gate 7 final safety
              approval; Gates 10 and 11 require the controlled Cosmetri formula. Click the “Draft — reconcile” tag on
              each line once it has been matched in Cosmetri.
            </Notice>
          )}

          <RecordList<BomLine>
            dirty={bomDraft.dirty}
            onSave={saveBom}
            saveDisabled={bomSaveDisabled}
            saveDisabledReason={formulaLocked ? LOCK_REASON : 'Resolve the issue(s) flagged above before saving.'}
            readOnly={formulaLocked}
            title={<>{project.identity.productSku ? `Formula BOM — ${project.identity.productSku}` : 'Formula BOM'}</>}
            count={`${draftBom.length} line${draftBom.length === 1 ? '' : 's'}`}
            rows={draftBom}
            rowKey={(l) => String(l.line)}
            rowBadge={(l) => <span className="c-tag bom-line-no">{l.line}</span>}
            rowTitle={(l) => l.rmDisplayName || l.rmCode || l.inciName || <span className="rt-muted">No raw material selected</span>}
            rowSubtitle={(l) => [l.inciName, lineSupplier(l), l.functionRole].filter(Boolean).join(' · ')}
            rowFlag={lineBlocksSave}
            inline={[
              { label: 'Source', width: 168, render: sourceTag },
              { label: '% w/w', width: 128, render: percentControl },
            ]}
            drawerTitle={(l) => `Line ${l.line} — ${l.rmDisplayName || l.rmCode || l.inciName || 'no raw material selected'}`}
            drawer={(l, i) => {
              const match = matchedRawMaterial(l);
              const d = derived(l);
              return (
                <DrawerTabs
                  tabs={[
                  {
                    key: 'raw-material',
                    label: 'Raw material',
                    children: (
                      <section>
                    <div className="rt-grid">
                      <RecordField label="Raw material" wide>
                        {rawMaterialControl(l, i)}
                        <ReferenceSource text="Taken from the approved rows of Supplier &amp; RM Evidence" />
                      </RecordField>
                      <RecordField label="Ingredient / INCI" wide>
                        <Input
                          value={l.inciName}
                          disabled={formulaLocked}
                          // Always editable, even on a `fromCosmetri` (full-formula
                          // import) line: unlike Supplier, INCI here isn't a direct
                          // Cosmetri field on that path — the formula-import endpoint
                          // joins it from /compliance/{formulaId} by raw-material
                          // TRADE NAME (that endpoint carries no raw-material id), a
                          // best-effort match that can come back blank or wrong.
                          // Locking it read-only would leave no way to fix a bad/
                          // missing join. On a manually-picked line, the placeholder
                          // is the actual screened INCI name from that material's
                          // Supplier & RM Evidence row (only a hint, not auto-filled —
                          // still user-entered/confirmed either way).
                          placeholder={match?.inciName ? String(match.inciName) : undefined}
                          onChange={(e) => patchBomLine(i, { inciName: e.target.value })}
                        />
                        {/* The greyed placeholder reads as a value but is not one, and Gate 4's identity check needs the INCI recorded: one click confirms it. */}
                        {!formulaLocked && !l.inciName && match?.inciName && (
                          <Button type="link" size="small" style={{ paddingLeft: 0 }} onClick={() => patchBomLine(i, { inciName: String(match.inciName) })}>
                            Use "{String(match.inciName)}" from Supplier &amp; RM Evidence
                          </Button>
                        )}
                      </RecordField>
                      <RecordField label="CAS no.">
                        <Input
                          value={l.casNo}
                          disabled={formulaLocked}
                          placeholder="from Cosmetri"
                          // Same reasoning as Ingredient/INCI above — CAS comes from
                          // the same best-effort compliance join, not a reliable
                          // direct field, so it stays editable on imported lines too.
                          onChange={(e) => patchBomLine(i, { casNo: e.target.value })}
                        />
                      </RecordField>
                      <RecordField label="Function">
                        <Input
                          value={l.functionRole}
                          disabled={formulaLocked}
                          onChange={(e) => patchBomLine(i, { functionRole: e.target.value })}
                        />
                      </RecordField>
                      <RecordField label="Supplier" wide>
                        {l.fromCosmetri || match ? (
                          <Tooltip title="From Supplier & RM Evidence — read-only">
                            <span className="rt-static">{lineSupplier(l) || '—'}</span>
                          </Tooltip>
                        ) : (
                          <Input
                            value={l.supplier}
                            disabled={formulaLocked}
                            onChange={(e) => patchBomLine(i, { supplier: e.target.value })}
                          />
                        )}
                      </RecordField>
                      <RecordField label="Source">{sourceTag(l, i)}</RecordField>
                    </div>
                  </section>
                    ),
                  },
                  {
                    key: 'quantity-cost',
                    label: 'Quantity & cost',
                    children: (
                      <section>
                    <div className="rt-grid">
                      <RecordField label="% w/w">{percentControl(l, i)}</RecordField>
                      <RecordField label="Cost / kg">
                        <InputNumber
                          min={0}
                          step={0.1}
                          style={{ ...NUMERIC_CELL, width: '100%' }}
                          disabled={formulaLocked}
                          value={l.costPerKg}
                          onChange={(v) => patchBomLine(i, { costPerKg: v ?? 0 })}
                        />
                      </RecordField>
                    </div>
                    {/* Calculated from the two inputs above and the Costing tab: drawn as fields so the form reads as one, but disabled. */}
                    <div className="rt-grid bom-calc">
                      <RecordField label="Batch kg">
                        <Input disabled value={money(costing.batchSizeKg)} className="bom-num" />
                      </RecordField>
                      <RecordField label="kg needed">
                        <Input disabled value={money(d.kgNeeded)} className="bom-num" />
                      </RecordField>
                      <RecordField label="Cost / batch">
                        <Input disabled value={money(d.costPerBatch)} className="bom-num" />
                      </RecordField>
                      <RecordField label="Cost / unit">
                        <Input disabled value={money(d.costPerUnit)} className="bom-num" />
                      </RecordField>
                    </div>
                    <p className="bom-calc-note">
                      Calculated, not entered: Batch kg and units per batch are set on the Costing tab; kg needed, Cost / batch and
                      Cost / unit follow from % w/w and Cost / kg.
                    </p>
                  </section>
                    ),
                  },
                  {
                    key: 'evidence',
                    label: 'Evidence',
                    children: (
                      <section>
                    <div className="rt-grid">
                      <RecordField label="Evidence link">
                        <Input
                          value={l.evidenceLink}
                          disabled={formulaLocked}
                          onChange={(e) => patchBomLine(i, { evidenceLink: e.target.value })}
                        />
                      </RecordField>
                      <RecordField label="Method ref">
                        <Input
                          value={l.methodRef}
                          disabled={formulaLocked}
                          onChange={(e) => patchBomLine(i, { methodRef: e.target.value })}
                        />
                      </RecordField>
                      <RecordField label="Notes" wide>
                        <Input.TextArea
                          autoSize={{ minRows: 2, maxRows: 6 }}
                          value={l.notes}
                          disabled={formulaLocked}
                          onChange={(e) => patchBomLine(i, { notes: e.target.value })}
                        />
                      </RecordField>
                    </div>
                  </section>
                    ),
                  },
                  ]}
                />
              );
            }}
            emptyText="No formula lines yet — add a line or import the formula from Cosmetri."
            addLabel="Add line"
            onAdd={
              formulaLocked
                ? undefined
                : () => {
                    addBomLine();
                    return draftBom.length;
                  }
            }
            onRemove={formulaLocked ? undefined : removeBomLine}
            isRowBlank={(l) => !l.rmCode && !l.inciName && !l.functionRole && !l.supplier && !l.percentWw && !l.costPerKg}
            removeLabel="Remove line"
            footer={
              <>
                {/* The Total row of the old table, kept at list level. */}
                <div className="bom-total">
                  <span>
                    Total <b className="bom-num">{money(totalPercent)}%</b> w/w
                  </span>
                  <span>
                    Formula cost / unit <b className="bom-num">{money(formulaCostPerUnit)}</b>
                  </span>
                </div>
                {Math.round(totalPercent * 100) / 100 !== 100 && draftBom.length > 0 && (
                  <div className="bom-total-warn">
                    <ExclamationCircleOutlined />
                    <span>Formula total is {money(totalPercent)} % w/w — a complete formula should total 100%.</span>
                  </div>
                )}
                {bomDraft.dirty && (
                  <div className="rt-savebar">
                    <SaveBar
                      dirty={bomDraft.dirty}
                      onSave={saveBom}
                      onDiscard={bomDraft.discard}
                      disabled={bomSaveDisabled}
                      disabledReason={formulaLocked ? 'The formula is locked: only reconciling lines can be saved.' : 'Resolve the issue(s) flagged above before saving.'}
                    />
                  </div>
                )}
              </>
            }
          />
        </>
      )}

      {showFormula && project.formulaVersionHistory.length > 0 && (
        <div className="c-card bom-card">
          <div className="bom-card-head">
            <div className="bom-card-title">Formula version history (audit)</div>
            <Button disabled={false} onClick={() => setCompare({})}>Compare versions</Button>
          </div>
          {/* A history, so the shared timeline (project owner's rule): newest first, the version step in bold with its type and state,
              who and when beneath, then the reason and the way into the comparison. */}
          <div className="bom-vh">
            <HistoryTimeline
              items={[...project.formulaVersionHistory].reverse().map((r) => {
                const state = formulaVersionState(project, r.version);
                return {
                  key: `${r.version}-${r.date}`,
                  title: (
                    <span className="bom-vh-title">
                      {r.previousVersion ? (
                        <span>
                          {r.previousVersion} → <b>{r.version}</b>
                        </span>
                      ) : (
                        <span>
                          <b>{r.version}</b> · first version
                        </span>
                      )}
                      <span className={`c-tag${r.changeType === 'Major' ? ' c-tag-bad' : ''}`}>{r.changeType}</span>
                      <span className={`c-tag c-tag-dot${state === 'Superseded' ? '' : ' c-tag-warn'}`}>{state}</span>
                    </span>
                  ),
                  meta: `${r.initiatedBy ?? '—'} · ${r.date}`,
                  detail: (
                    <>
                      {r.reason}
                      {r.linkedChangeId && (
                        <div className="rt-muted">
                          Change record <a href={`#/projects/${project.identity.id}/change-control`}>{r.linkedChangeId}</a>
                        </div>
                      )}
                      <div>
                        <Button type="link" size="small" disabled={false} style={{ paddingInline: 0 }} onClick={() => setCompare({ from: r.previousVersion, to: r.version })}>
                          Compare
                        </Button>
                      </div>
                    </>
                  ),
                };
              })}
            />
          </div>
        </div>
      )}
      <FormulaSupersessionCard project={project} />
      <FormulaVersionCompareModal
        open={!!compare}
        onClose={() => setCompare(undefined)}
        options={versionOptions}
        initialFrom={compare?.from}
        initialTo={compare?.to}
      />

      <CosmetriImportModal
        projectId={id}
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => bomDraft.markSaved()}
        hasExistingBom={bom.length > 0}
      />
      <FormulaVersionModal
        projectId={id}
        currentVersion={project.formulaVersion}
        open={versionOpen}
        onClose={() => setVersionOpen(false)}
      />

      {showPackaging && (
        <>
          {packagingLocked && (
            <Notice tone="info" title="Read-only — Gate 06 passed">
              {LOCK_REASON}
            </Notice>
          )}
          <RecordList<PackagingBomLine>
            dirty={packagingDraft.dirty}
            onSave={savePackaging}
            saveDisabled={packagingLocked}
            saveDisabledReason={LOCK_REASON}
            readOnly={packagingLocked}
            title="Packaging BOM"
            count={`${draftPackaging.length} component${draftPackaging.length === 1 ? '' : 's'}`}
            rows={draftPackaging}
            rowKey={(l) => String(l.line)}
            rowBadge={(l) => <span className="c-tag bom-line-no">{l.line}</span>}
            rowTitle={(l) => l.component || <span className="rt-muted">New component — name it</span>}
            rowSubtitle={(l) => [l.componentType, l.supplier].filter(Boolean).join(' · ')}
            inline={[
              {
                label: 'Units / finished unit',
                width: 152,
                render: (l, i) => (
                  <InputNumber
                    min={0}
                    step={1}
                    style={{ ...NUMERIC_CELL, width: '100%' }}
                    disabled={packagingLocked}
                    value={l.unitsPerFinishedUnit}
                    onChange={(v) => patchPackagingLine(i, { unitsPerFinishedUnit: v ?? 0 })}
                  />
                ),
              },
              {
                label: 'Unit cost',
                width: 128,
                render: (l, i) => (
                  <InputNumber
                    min={0}
                    step={0.01}
                    style={{ ...NUMERIC_CELL, width: '100%' }}
                    disabled={packagingLocked}
                    value={l.unitCost}
                    onChange={(v) => patchPackagingLine(i, { unitCost: v ?? 0 })}
                  />
                ),
              },
            ]}
            drawerTitle={(l) => `Component ${l.line}${l.component ? ` — ${l.component}` : ''}`}
            drawer={(l, i) => (
              <DrawerTabs
                tabs={[
                {
                  key: 'component',
                  label: 'Component',
                  children: (
                    <section>
                  <div className="rt-grid">
                    <RecordField label="Component" wide>
                      <Input
                        value={l.component}
                        disabled={packagingLocked}
                        onChange={(e) => patchPackagingLine(i, { component: e.target.value })}
                      />
                    </RecordField>
                    <RecordField label="Component type">
                      <Input
                        value={l.componentType}
                        disabled={packagingLocked}
                        onChange={(e) => patchPackagingLine(i, { componentType: e.target.value })}
                      />
                    </RecordField>
                    <RecordField label="Supplier">
                      <Input
                        value={l.supplier}
                        disabled={packagingLocked}
                        onChange={(e) => patchPackagingLine(i, { supplier: e.target.value })}
                      />
                    </RecordField>
                  </div>
                </section>
                  ),
                },
                {
                  key: 'quantity-cost',
                  label: 'Quantity & cost',
                  children: (
                    <section>
                  <div className="rt-grid">
                    <RecordField label="Units / finished unit">
                      <InputNumber
                        min={0}
                        step={1}
                        style={{ ...NUMERIC_CELL, width: '100%' }}
                        disabled={packagingLocked}
                        value={l.unitsPerFinishedUnit}
                        onChange={(v) => patchPackagingLine(i, { unitsPerFinishedUnit: v ?? 0 })}
                      />
                    </RecordField>
                    <RecordField label="Unit cost">
                      <InputNumber
                        min={0}
                        step={0.01}
                        style={{ ...NUMERIC_CELL, width: '100%' }}
                        disabled={packagingLocked}
                        value={l.unitCost}
                        onChange={(v) => patchPackagingLine(i, { unitCost: v ?? 0 })}
                      />
                    </RecordField>
                    <RecordField label="Wastage %">
                      <InputNumber
                        min={0}
                        step={0.5}
                        style={{ ...NUMERIC_CELL, width: '100%' }}
                        disabled={packagingLocked}
                        value={l.wastagePercent}
                        onChange={(v) => patchPackagingLine(i, { wastagePercent: v ?? 0 })}
                      />
                    </RecordField>
                    <RecordField label="Cost / unit">
                      <span className="rt-static bom-num">{money(packagingDerived(l))}</span>
                    </RecordField>
                    <RecordField label="Lead time">
                      <Input
                        value={l.leadTime}
                        disabled={packagingLocked}
                        onChange={(e) => patchPackagingLine(i, { leadTime: e.target.value })}
                      />
                    </RecordField>
                    <RecordField label="MOQ">
                      <Input
                        value={l.moq}
                        disabled={packagingLocked}
                        onChange={(e) => patchPackagingLine(i, { moq: e.target.value })}
                      />
                    </RecordField>
                  </div>
                </section>
                  ),
                },
                {
                  key: 'evidence-approval',
                  label: 'Evidence & approval',
                  children: (
                    <section>
                  <div className="rt-grid">
                    <RecordField label="Evidence link">
                      <Input
                        value={l.evidenceLink}
                        disabled={packagingLocked}
                        onChange={(e) => patchPackagingLine(i, { evidenceLink: e.target.value })}
                      />
                    </RecordField>
                    <RecordField label="Approval">
                      <Select
                        style={{ width: '100%' }}
                        allowClear
                        value={l.approval || undefined}
                        disabled={packagingLocked}
                        options={DECISION_OPTIONS.map((o) => ({ value: o, label: o }))}
                        onChange={(v?: string) => patchPackagingLine(i, { approval: v ?? '' })}
                      />
                    </RecordField>
                  </div>
                </section>
                  ),
                },
                ]}
              />
            )}
            emptyText="No packaging components yet."
            addLabel="Add component"
            onAdd={
              packagingLocked
                ? undefined
                : () => {
                    addPackagingLine();
                    return draftPackaging.length;
                  }
            }
            onRemove={packagingLocked ? undefined : removePackagingLine}
            isRowBlank={(l) => !l.component && !l.componentType && !l.supplier && !l.unitCost && !l.wastagePercent}
            removeLabel="Remove component"
            footer={
              <>
                {draftPackaging.length > 0 && (
                  <div className="bom-total">
                    <span>
                      Total packaging cost / unit <b className="bom-num">{money(packagingCostTotal)}</b>
                    </span>
                  </div>
                )}
                {packagingDraft.dirty && (
                  <div className="rt-savebar">
                    <SaveBar
                      dirty={packagingDraft.dirty}
                      onSave={savePackaging}
                      onDiscard={packagingDraft.discard}
                      disabled={packagingLocked}
                      disabledReason={LOCK_REASON}
                    />
                  </div>
                )}
              </>
            }
          />
        </>
      )}

      {showCosting && (
        <>
          {/* Costing as one ledger (project owner chose the ledger layout): the page reads as the calculation — batch, then each
              cost line added up to COGS, then price and margin — with what you type in a box and what is calculated plain. Everything
              recalculates from the unsaved draft as you type. */}
          <div className="c-card bom-card cc-ledger">
            <div className="bom-card-head">
              <div className="bom-card-title">Costing</div>
            </div>
            <div className="bom-card-body">
              {formulaLocked && (
                <div className="rt-lock">
                  <LockOutlined />
                  <span>
                    <b>Read-only — Gate 05 passed.</b> {LOCK_REASON}
                  </span>
                </div>
              )}

              <div className="cc-grid">
                <div className="cc-col">
              <div className="cc-cap">Batch</div>
              {ledgerInput('Batch size', 'batchSizeKg', 'kg', 1)}
              {ledgerInput('Fill size', 'fillSizeG', 'g / mL', 1)}
              {ledgerCalc('Units per batch', 'batch size ÷ fill size', Math.floor(unitsPerBatch).toLocaleString())}
              {ledgerInput('Target units', 'targetUnits', 'units', 100)}

                </div>
                <div className="cc-col">
              <div className="cc-cap">Cost per unit</div>
              {ledgerCalc('Formula', 'from the Formula BOM, per unit', money(formulaCostPerUnit))}
              {ledgerInput('+ Packaging', 'packagingCostPerUnit', undefined, 0.01, draftPackaging.length > 0 ? `Packaging BOM total ${money(packagingCostTotal)}` : undefined)}
              {ledgerInput('+ Labour / overhead', 'labourOverheadPerUnit')}
              {ledgerInput('+ Freight / other', 'freightOtherPerUnit')}
              <div className="cc-row cc-total">
                <span className="cc-l">= COGS / unit</span>
                <span className="cc-v">{money(cogs)}</span>
              </div>
              {cogs > 0 && (
                <>
                  <div className="cc-bar" role="img" aria-label="Share of each cost in the COGS per unit">
                    {costParts.map((part) => (
                      <span key={part.key} className={`cc-seg cc-seg-${part.key}`} style={{ width: `${(part.value / cogs) * 100}%` }} />
                    ))}
                  </div>
                  <div className="cc-legend">
                    {costParts.map((part) => (
                      <span key={part.key}>
                        <b className={`cc-seg-${part.key}`} />
                        {part.label} {money(part.value)}
                      </span>
                    ))}
                  </div>
                </>
              )}

                </div>
                <div className="cc-col">
              <div className="cc-cap">Price and margin</div>
              {ledgerInput('Target sell price / unit', 'targetSellPrice')}
              <div className="cc-row">
                <span className="cc-l">
                  <span className={`bom-dot ${margin >= 50 ? 'bom-dot-ok' : margin > 0 ? 'bom-dot-warn' : 'bom-dot-bad'}`} /> Gross margin
                </span>
                <span className={`cc-v cc-margin ${margin >= 50 ? 'bom-ok' : margin > 0 ? 'bom-warn' : 'bom-bad'}`}>{money(margin)}%</span>
              </div>

              <div className="cc-cap">Batch totals</div>
              {ledgerCalc('Batch formula cost', undefined, money(formulaCostPerUnit * unitsPerBatch))}
              {ledgerCalc('Forecast COGS (target units)', undefined, money(cogs * costing.targetUnits))}
                </div>
              </div>
            </div>
          </div>

          <div className="c-card bom-card cc-feas">
            <div className="bom-card-head">
              <div className="bom-card-title">Commercial feasibility</div>
            </div>
            <div className="bom-card-body">
              {/* Round 4 question 36(b), 2026-08-29. Kept in its own block below the
                  numbers because it is a JUDGEMENT about them, not another input to
                  them: every number above is pre-filled at project creation, which
                  is exactly why the Gate 5 readiness item reading this screen had
                  no signal to read until now. It shares the inputs' draft and
                  Save, so it stays in the same card. */}
              <div className="bom-subsection">
                <div className="bom-form">
                  <label className="bom-field cc-f6">
                    <span className="bom-label">Status</span>
                    <Select
                      style={{ width: '100%' }}
                      allowClear
                      placeholder="Not assessed"
                      value={costing.feasibilityStatus || undefined}
                      disabled={formulaLocked}
                      options={COSTING_FEASIBILITY_STATUSES.map((o) => ({ value: o, label: o }))}
                      onChange={(v?: string) => costingDraft.update((prev) => ({ ...prev, feasibilityStatus: v ?? '' }))}
                    />
                  </label>
                  <label className="bom-field cc-f3">
                    <span className="bom-label">Assessor</span>
                    <UserSelect
                      value={costing.assessor}
                      disabled={formulaLocked}
                      onChange={(v) => costingDraft.update((prev) => ({ ...prev, assessor: v }))}
                    />
                  </label>
                  <label className="bom-field cc-f3">
                    <span className="bom-label">Review date</span>
                    <DatePicker
                      style={{ width: '100%' }}
                      value={costing.reviewDate ? dayjs(costing.reviewDate) : null}
                      disabled={formulaLocked}
                      onChange={(d) =>
                        costingDraft.update((prev) => ({ ...prev, reviewDate: d ? d.format('YYYY-MM-DD') : undefined }))
                      }
                    />
                  </label>
                  <label className="bom-field cc-f8">
                    <span className="bom-label">Assumptions or conditions</span>
                    <Input.TextArea
                      autoSize={{ minRows: 2, maxRows: 4 }}
                      // The one status that names its own obligation, so it is the one
                      // the readiness check refuses without this field.
                      status={
                        costing.feasibilityStatus === COSTING_STATUS_NOT_APPLICABLE && (costing.assumptions ?? '').trim() === ''
                          ? 'error'
                          : undefined
                      }
                      placeholder={
                        costing.feasibilityStatus === COSTING_STATUS_NOT_APPLICABLE
                          ? 'Why costing does not apply to this project'
                          : 'Assumptions or conditions behind this status'
                      }
                      value={costing.assumptions}
                      disabled={formulaLocked}
                      onChange={(e) => costingDraft.update((prev) => ({ ...prev, assumptions: e.target.value }))}
                    />
                  </label>
                  <label className="bom-field cc-f4">
                    <span className="bom-label">Evidence / costing-version link</span>
                    <Input
                      placeholder="link"
                      value={costing.evidenceLink}
                      disabled={formulaLocked}
                      onChange={(e) => costingDraft.update((prev) => ({ ...prev, evidenceLink: e.target.value }))}
                    />
                  </label>
                </div>
                {/* Round 5 question 21: what a Proceed with Conditions needs to carry a costing that is not Commercially Feasible on a commercially
                    dependent project. Each status shows only what it needs. */}
                {costing.feasibilityStatus === 'Feasible with Conditions' && (
                  <div className="bom-form" style={{ marginTop: 12 }}>
                    <label className="bom-field cc-f6">
                      <span className="bom-label">Tracked action carrying the conditions<span className="as-req">&nbsp;*</span></span>
                      <NextActionSelect
                        disabled={formulaLocked}
                        value={costing.conditionActionId || undefined}
                        onChange={(v) => costingDraft.update((prev) => ({ ...prev, conditionActionId: v ?? '' }))}
                      />
                    </label>
                    <label className="bom-field cc-f6">
                      <span className="bom-label">Commercial acceptance of the conditions<span className="as-req">&nbsp;*</span></span>
                      <SelfAttestField
                        disabled={formulaLocked}
                        value={costing.commercialDecisionBy}
                        onChange={(v) => costingDraft.update((prev) => ({ ...prev, commercialDecisionBy: v }))}
                      />
                      <span className="bom-hint">Recorded by the project&apos;s Commercial Approver. Without it the gate is Hold, not Proceed with Conditions.</span>
                    </label>
                  </div>
                )}
                {costing.feasibilityStatus === 'In Progress' && (
                  <div className="bom-form" style={{ marginTop: 12 }}>
                    <label className="bom-field cc-f12">
                      <span className="bom-label">Outstanding costing risk and its bound<span className="as-req">&nbsp;*</span></span>
                      <Input.TextArea
                        autoSize={{ minRows: 2, maxRows: 4 }}
                        disabled={formulaLocked}
                        placeholder="What is still unknown and the most it could move the cost or margin"
                        value={costing.riskBound}
                        onChange={(e) => costingDraft.update((prev) => ({ ...prev, riskBound: e.target.value }))}
                      />
                      <span className="bom-hint">Costing that is still in progress can be carried only when the outstanding risk is bounded; otherwise the gate is Hold.</span>
                    </label>
                  </div>
                )}
                {costing.feasibilityStatus === 'Not Feasible' && (
                  <div className="bom-form" style={{ marginTop: 12 }}>
                    <label className="bom-field cc-f6">
                      <span className="bom-label">Change that revises the commercial requirement<span className="as-req">&nbsp;*</span></span>
                      <ChangeRefSelect
                        disabled={formulaLocked}
                        purpose="implementation"
                        value={costing.revisionChangeId || undefined}
                        onChange={(v) => costingDraft.update((prev) => ({ ...prev, revisionChangeId: v ?? '' }))}
                      />
                    </label>
                    <label className="bom-field cc-f6">
                      <span className="bom-label">Authorised by<span className="as-req">&nbsp;*</span></span>
                      <SelfAttestField
                        disabled={formulaLocked}
                        value={costing.commercialDecisionBy}
                        onChange={(v) => costingDraft.update((prev) => ({ ...prev, commercialDecisionBy: v }))}
                      />
                      <span className="bom-hint">A conditional signature cannot declare a failed Must requirement met: Hold, or revise the requirement through an approved change.</span>
                    </label>
                  </div>
                )}
                {costing.feasibilityStatus === COSTING_STATUS_NOT_APPLICABLE && (
                  <div className="bom-form" style={{ marginTop: 12 }}>
                    <label className="bom-field cc-f6">
                      <span className="bom-label">Scope decision recorded by<span className="as-req">&nbsp;*</span></span>
                      <SelfAttestField
                        disabled={formulaLocked}
                        value={costing.commercialDecisionBy}
                        onChange={(v) => costingDraft.update((prev) => ({ ...prev, commercialDecisionBy: v }))}
                      />
                      <span className="bom-hint">N/A needs a justified scope decision by the Commercial Approver, not missing costing.</span>
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* One Save for the whole costing draft (the ledger and the feasibility form share it), pinned to the bottom of the window:
              inside the feasibility card it was out of sight whenever the numbers above were being edited. */}
          {costingDraft.dirty && (
            <div className="page-savebar">
              <SaveBar
                dirty={costingDraft.dirty}
                onSave={saveCosting}
                onDiscard={costingDraft.discard}
                disabled={formulaLocked}
                disabledReason={LOCK_REASON}
              />
            </div>
          )}

          {section === 'costing' && (
            <Collapse
              className="cc-refs"
              items={[
                {
                  key: 'refs',
                  label: 'Reference — Formula BOM and Packaging BOM (read-only)',
                  children: (
                    <>
              {/* Read-only references: they stay tables, each scrolling inside
                  its own card so nothing widens the page. */}
              <div className="c-card bom-card">
                <div className="bom-card-head">
                  <div className="bom-card-title">Formula BOM</div>
                </div>
                <div className="bom-table-wrap">
                  <Table
                    size="small"
                    rowKey={(l) => l.line}
                    dataSource={bom}
                    pagination={false}
                    sticky={TABLE_STICKY}
                    scroll={{ x: 'max-content' }}
                    locale={{ emptyText: 'No formula lines entered yet' }}
                    columns={[
                      { title: '#', width: 40, fixed: 'left', dataIndex: 'line' },
                      // Trade name isn't its own `BomLine` field — every path that
                      // sets `rmDisplayName` (CosmetriImportModal's whole-formula
                      // import, and the manual picker's `rawMaterialLabel`) writes
                      // it as "{trade name} | {rmCode}", so the trade name is
                      // whatever comes before that separator.
                      { title: 'Trade name', width: 200, fixed: 'left', render: (_, l) => l.rmDisplayName?.split(' | ')[0] ?? '' },
                      { title: 'RM Code', width: 110, dataIndex: 'rmCode' },
                      { title: 'Ingredient / INCI', width: 240, dataIndex: 'inciName' },
                      { title: 'Function', width: 160, dataIndex: 'functionRole' },
                      { title: 'Supplier', width: 150, dataIndex: 'supplier' },
                      { title: '% w/w', width: 90, ...NUMERIC_COLUMN, render: (_, l) => <span style={NUMERIC_CELL}>{money(l.percentWw)}</span> },
                      { title: 'Cost / kg', width: 100, ...NUMERIC_COLUMN, render: (_, l) => <span style={NUMERIC_CELL}>{money(l.costPerKg || 0)}</span> },
                      { title: 'kg needed', width: 100, ...NUMERIC_COLUMN, render: (_, l) => <span style={NUMERIC_CELL}>{money(derived(l).kgNeeded)}</span> },
                      { title: 'Cost / batch', width: 110, ...NUMERIC_COLUMN, render: (_, l) => <span style={NUMERIC_CELL}>{money(derived(l).costPerBatch)}</span> },
                      { title: 'Cost / unit', width: 100, ...NUMERIC_COLUMN, render: (_, l) => <span style={NUMERIC_CELL}>{money(derived(l).costPerUnit)}</span> },
                    ]}
                    summary={() =>
                      bom.length > 0 ? (
                        <Table.Summary.Row>
                          <Table.Summary.Cell index={0} colSpan={6}>
                            <b>Total</b>
                          </Table.Summary.Cell>
                          <Table.Summary.Cell index={1}>
                            <b>{money(totalPercent)}%</b>
                          </Table.Summary.Cell>
                          <Table.Summary.Cell index={2} colSpan={3} />
                          <Table.Summary.Cell index={3}>
                            <b>{money(formulaCostPerUnit)}</b>
                          </Table.Summary.Cell>
                        </Table.Summary.Row>
                      ) : null
                    }
                  />
                </div>
              </div>

              <div className="c-card bom-card">
                <div className="bom-card-head">
                  <div className="bom-card-title">Packaging BOM</div>
                </div>
                <div className="bom-table-wrap">
                  <Table
                    size="small"
                    rowKey={(l) => l.line}
                    dataSource={packagingBom}
                    pagination={false}
                    sticky={TABLE_STICKY}
                    scroll={{ x: 'max-content' }}
                    locale={{ emptyText: 'No packaging components entered yet' }}
                    columns={[
                      { title: '#', width: 40, fixed: 'left', dataIndex: 'line' },
                      { title: 'Component', width: 160, fixed: 'left', dataIndex: 'component' },
                      { title: 'Component type', width: 140, dataIndex: 'componentType' },
                      { title: 'Supplier', width: 140, dataIndex: 'supplier' },
                      { title: 'Units / finished unit', width: 110, dataIndex: 'unitsPerFinishedUnit' },
                      { title: 'Unit cost', width: 100, render: (_, l) => money(l.unitCost || 0) },
                      { title: 'Wastage %', width: 90, dataIndex: 'wastagePercent' },
                      { title: 'Cost / unit', width: 100, render: (_, l) => money(packagingDerived(l)) },
                    ]}
                    summary={() =>
                      packagingBom.length > 0 ? (
                        <Table.Summary.Row>
                          <Table.Summary.Cell index={0} colSpan={7}>
                            <b>Total packaging cost / unit</b>
                          </Table.Summary.Cell>
                          <Table.Summary.Cell index={1}>
                            <b>{money(packagingCostTotal)}</b>
                          </Table.Summary.Cell>
                        </Table.Summary.Row>
                      ) : null
                    }
                  />
                </div>
              </div>
                                </>
                  ),
                },
              ]}
            />
          )}
        </>
      )}
    </div>
  );
}
