import { useMemo } from 'react';
import { Select } from 'antd';
import { useParams } from 'react-router-dom';
import type { RegisterColumn } from '@mbc360/shared/config/registers';
import { getRegisterConfig } from '@mbc360/shared/config/registers';
import type { RegisterRow } from '@mbc360/shared/types';
import { useAppStore } from '../store/useAppStore';

// A `rowRef` column (2026-10-02): picks a row of another register in the same
// project by that row's identifying value — e.g. a Label Platform Rollout row
// naming the Released Label Register record (Block A) it rolls out. It used to
// be a text box, so a typo pointed at nothing and nothing said so.
//
// Reads the project from the route, like ClaimSelect: the rows belong to the
// project in the URL, and this renders from DynamicTable's generic cell switch.

// Module-level constant: a selector returning a fresh `[]` loops forever (see the
// note in NextActionSelect).
const NO_ROWS: RegisterRow[] = [];

const text = (v: unknown) => (v == null ? '' : String(v).trim());

export default function RowRefSelect({
  column,
  value,
  onChange,
  disabled,
  exclude,
}: {
  column: RegisterColumn;
  value?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  // A value that must not be offered — the row's own identifier when a register points at itself.
  exclude?: string;
}) {
  const { projectId } = useParams();
  const rows = useAppStore(
    (s) => (column.refRegister && s.projects.find((p) => p.identity.id === projectId)?.registers[column.refRegister]) || NO_ROWS,
  );
  const target = column.refRegister ? getRegisterConfig(column.refRegister) : undefined;
  const refColumn = column.refColumn ?? '';

  const options = useMemo(() => {
    if (!target) return [];
    // Describe each row by its first other text column, so "R-003" reads as
    // "R-003 — Soothing Balm 50g" rather than a bare id.
    const describe = target.columns.find((c) => c.key !== refColumn && (c.type === 'text' || c.type === 'textarea'));
    const seen = new Set<string>();
    return rows.flatMap((r) => {
      const id = text(r[refColumn]);
      if (!id || seen.has(id) || id === exclude) return [];
      seen.add(id);
      // A column can say how its rows are described (Round 5 question 39): "BT-007 | batch 24B017 | SKU | formula 2.0 | 2026-10-01".
      if (column.refLabelColumns && column.refLabelColumns.length > 0) {
        const pieces = column.refLabelColumns.map((p) => (text(r[p.key]) ? `${p.prefix ?? ''}${text(r[p.key])}` : '')).filter(Boolean);
        const dup = text(r.possibleDuplicate) ? ' (possible duplicate)' : '';
        return [{ value: id, label: [id, ...pieces].join(' | ') + dup }];
      }
      const extra = describe ? text(r[describe.key]) : '';
      return [{ value: id, label: extra ? `${id} — ${extra}` : id }];
    });
  }, [rows, target, refColumn, exclude, column.refLabelColumns]);

  // A reference already recorded stays visible even if its target is gone or
  // renamed, so it can be seen and fixed rather than silently cleared.
  const current = text(value);
  const withExisting =
    current && !options.some((o) => o.value === current)
      ? [{ value: current, label: `${current} — not in ${target?.title ?? 'the linked register'}` }, ...options]
      : options;

  return (
    <Select
      style={{ width: '100%' }}
      showSearch={{ optionFilterProp: 'label' }}
      allowClear
      disabled={disabled || !target}
      status={current && !options.some((o) => o.value === current) ? 'warning' : undefined}
      popupMatchSelectWidth={false}
      // A long description ("BT-007 | batch 24B017 | SKU | formula 2.0 | date") wraps inside the screen instead of running off it at phone width.
      classNames={{ popup: { root: 'rowref-popup' } }}
      placeholder={!target ? 'Misconfigured reference' : options.length === 0 ? `No ${target.title} record yet` : 'Not linked'}
      notFoundContent={target ? `No ${target.title} record matches` : undefined}
      value={current || undefined}
      options={withExisting}
      onChange={(v: string | undefined) => onChange(v ?? '')}
    />
  );
}
