import { useEffect, useMemo, useState } from 'react';
import { Input, Select, Tooltip } from 'antd';
import type { RegisterColumn, RegisterConfig } from '@mbc360/shared/config/registers';
import { RM_EVIDENCE_APPROVED, RM_EVIDENCE_CONDITIONAL, RM_EVIDENCE_STATUS_OPTIONS } from '@mbc360/shared/config/registers';
import { rmDisposition, rmEssentialEvidenceGaps } from '@mbc360/shared/utils/rmEvidence';
import type { BomLine, RegisterRow } from '@mbc360/shared/types';
import { useCosmetriStatus } from '../integrations/useCosmetriStatus';
import { cosmetriListRawMaterials, type CosmetriRawMaterialSummary } from '../integrations/cosmetri';
import DynamicTable, { type CellApi } from './DynamicTable';
import ReferenceSource from './ReferenceSource';

// Supplier_RM_Evidence: the generic register table (DynamicTable, 2026-10-02
// concept) plus this register's own cell rules. `rmCode` is picked from
// Cosmetri's raw-material catalogue instead of typed, mirroring the manual-BOM
// picker in BomCosting.tsx (F14). Cosmetri only supplies identity/supplier for a
// raw material (no INCI/CAS/SDS/CoA/etc.), so only `rmCode`/`grade` (trade name)
// /`supplier` get picker treatment — every other column (the actual evidence)
// stays as the generic table renders it.
//
// Until 2026-10-02 this was a fork of the whole table (its own Table, Add/Delete
// and SaveBar). It now supplies only what differs, through DynamicTable's
// `renderCell` / `saveBlockers` / `removeBlockedReason` hooks.
export default function SupplierRmEvidenceTable({
  config,
  rows,
  bom,
  onSave,
  readOnly,
  readOnlyReason,
  embedded,
}: {
  config: RegisterConfig;
  rows: RegisterRow[];
  // Formula BOM lines that may reference a row here by `rmCode` — a row in use
  // can't be removed (or have its approval revoked) until it's removed from the
  // BOM first. Checked against the committed `project.bom`, since this table's
  // Save cycle is independent from BomCosting's.
  bom: BomLine[];
  onSave: (rows: RegisterRow[]) => void | boolean | Promise<unknown>;
  readOnly?: boolean;
  readOnlyReason?: string;
  embedded?: boolean;
}) {
  const cosmetriStatus = useCosmetriStatus().status;
  const cosmetriConnected = !!cosmetriStatus.usable;
  const [rawMaterials, setRawMaterials] = useState<CosmetriRawMaterialSummary[]>([]);
  const [loadingRawMaterials, setLoadingRawMaterials] = useState(false);
  useEffect(() => {
    if (!cosmetriConnected) {
      setRawMaterials([]);
      return;
    }
    setLoadingRawMaterials(true);
    cosmetriListRawMaterials()
      .then(setRawMaterials)
      .catch(() => setRawMaterials([]))
      .finally(() => setLoadingRawMaterials(false));
  }, [cosmetriConnected]);

  const rmCodesInBom = useMemo(() => new Set(bom.map((l) => l.rmCode).filter(Boolean)), [bom]);
  const inUse = (row: RegisterRow) => !!row.rmCode && rmCodesInBom.has(String(row.rmCode));

  // Same format Cosmetri's own UI uses for a raw material, and identical to
  // BomCosting's `rawMaterialLabel` so a picked value reads the same in both.
  const rawMaterialLabel = (r: CosmetriRawMaterialSummary) =>
    `${r.tradeName} | ${r.code}${r.qualityStatus !== 'Approved' ? ` (${r.qualityStatus})` : ''}`;
  const rawMaterialOptions = useMemo(
    () => rawMaterials.map((r) => ({ value: `RM-${r.id}`, label: rawMaterialLabel(r) })),
    [rawMaterials],
  );
  const rawMaterialById = useMemo(() => new Map(rawMaterials.map((r) => [`RM-${r.id}`, r])), [rawMaterials]);
  const matchedRawMaterial = (row: RegisterRow) => rawMaterialById.get(String(row.rmCode ?? ''));

  // Two rows pointing at the same Cosmetri raw material is always a mistake.
  // Rows with no rmCode picked yet are NOT blocked (unlike the BOM): a
  // partially-filled evidence row is normal while gathering documents.
  const duplicateCodes = (draft: RegisterRow[]) => {
    const counts = new Map<string, number>();
    for (const r of draft) {
      const code = String(r.rmCode ?? '');
      if (code) counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    return new Set([...counts].filter(([, n]) => n > 1).map(([code]) => code));
  };
  const renderCell = (column: RegisterColumn, row: RegisterRow, _index: number, api: CellApi): React.ReactNode | undefined => {
    if (api.readOnly) return undefined;
    switch (column.key) {
      case 'rmCode': {
        const code = String(row.rmCode ?? '');
        const duplicates = duplicateCodes(api.draft);
        const picker = (
          <Select
            style={{ width: '100%' }}
            showSearch
            allowClear
            status={code && duplicates.has(code) ? 'error' : undefined}
            loading={loadingRawMaterials}
            disabled={!cosmetriConnected}
            placeholder={cosmetriConnected ? 'Search raw material…' : 'Cosmetri is unavailable — see the notice above'}
            value={code || undefined}
            optionFilterProp="label"
            options={
              // Keep the row's current value visible even if it isn't in the
              // fetched catalogue — never silently blank existing data.
              code && !rawMaterialById.has(code)
                ? [{ value: code, label: `${row.grade || code} — not in the current Cosmetri catalogue` }, ...rawMaterialOptions]
                : rawMaterialOptions
            }
            onChange={(value: string | undefined) => {
              const match = value ? rawMaterialById.get(value) : undefined;
              // Supplier is a real field Cosmetri's raw-material API supplies —
              // safe to set. INCI is NOT (the endpoint has no INCI field), so it
              // only ever gets a placeholder hint, never a stored value.
              api.patchRow({
                rmCode: value ?? '',
                grade: match ? `${match.tradeName} | ${match.code}` : undefined,
                ...(match ? { supplier: match.supplierName } : {}),
              });
            }}
          />
        );
        return (
          <>
            {picker}
            <ReferenceSource text="Taken from the live Cosmetri raw-material catalogue (connected in Integrations)" />
          </>
        );
      }
      case 'grade':
      case 'supplier': {
        const match = matchedRawMaterial(row);
        if (!match) return undefined;
        return (
          <Tooltip title="From Cosmetri — read-only">
            <span className="rt-static">{column.key === 'supplier' ? match.supplierName : String(row.grade ?? '')}</span>
          </Tooltip>
        );
      }
      case 'inciName':
        return (
          <Input
            value={row.inciName as string | undefined}
            // The trade name is only ever a grey hint, never auto-filled, so the
            // user always types the real INCI (same treatment as BomCosting).
            placeholder={matchedRawMaterial(row)?.tradeName}
            onChange={(e) => api.patch('inciName', e.target.value)}
          />
        );
      // Round 5 question 41(b): the flag follows the disposition (the server writes it), so it is shown, never ticked.
      case 'approvedForUse':
        return (
          <Tooltip title="Follows from the evidence disposition: it is Yes only when the disposition is Approved for Use">
            <span className="rt-static">{rmDisposition(row) === RM_EVIDENCE_APPROVED ? 'Yes' : 'No'}</span>
          </Tooltip>
        );
      case 'evidenceStatus': {
        const current = rmDisposition(row);
        // Same "remove it from the BOM first" rule as row deletion, applied to withdrawing the approval: only leaving Approved for Use on an in-use material is blocked.
        const blocked = current === RM_EVIDENCE_APPROVED && inUse(row);
        const essentialGaps = rmEssentialEvidenceGaps(row);
        return (
          <>
            <Select
              style={{ width: '100%' }}
              value={current}
              options={RM_EVIDENCE_STATUS_OPTIONS.map((o) => ({
                value: o,
                label: o,
                disabled: (blocked && o !== RM_EVIDENCE_APPROVED) || (o === RM_EVIDENCE_CONDITIONAL && essentialGaps.length > 0),
                title:
                  blocked && o !== RM_EVIDENCE_APPROVED
                    ? 'In use on the Formula BOM — remove it there first before withdrawing approval'
                    : o === RM_EVIDENCE_CONDITIONAL && essentialGaps.length > 0
                      ? `A conditional acceptance cannot stand in for missing essential evidence: ${essentialGaps.join('; ')}`
                      : undefined,
              }))}
              onChange={(v: string) => {
                if (blocked && v !== RM_EVIDENCE_APPROVED) return; // defence in depth
                api.patchRow({ evidenceStatus: v });
              }}
            />
            {current === RM_EVIDENCE_CONDITIONAL && (
              <p className="rt-note">A conditional acceptance needs a bounded, non-critical residual risk, a linked controlled action, its scope and when it expires.</p>
            )}
            {row.evidenceDecidedBy ? <ReferenceSource text={`Decided by ${String(row.evidenceDecidedBy)} on ${String(row.evidenceDecidedAt ?? '')}`} /> : null}
          </>
        );
      }
      default:
        return undefined;
    }
  };

  return (
    <DynamicTable
      config={config}
      rows={rows}
      onSave={onSave}
      readOnly={readOnly}
      readOnlyReason={readOnlyReason}
      embedded={embedded}
      renderCell={renderCell}
      identityText={(row) => String(row.grade || row.rmCode || '').trim()}
      subtitleText={(row) => [row.inciName, row.supplier].map((v) => String(v ?? '').trim()).filter(Boolean).join(' · ')}
      removeBlockedReason={(row) => (inUse(row) ? 'In use on the Formula BOM — remove it there first' : undefined)}
      rowHasError={(row, draft) => !!row.rmCode && duplicateCodes(draft).has(String(row.rmCode))}
      saveBlockers={(draft) =>
        duplicateCodes(draft).size > 0
          ? ['Two or more rows point at the same Cosmetri raw material — merge them into one row before saving.']
          : []
      }
      notices={() =>
        !readOnly && !cosmetriConnected ? (
          <p className="rt-notice">{cosmetriStatus.problem ?? 'Cosmetri is not connected.'} Raw material picking is disabled until then.</p>
        ) : null
      }
    />
  );
}
