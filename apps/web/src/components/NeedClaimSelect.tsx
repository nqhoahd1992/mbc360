import { Select } from 'antd';
import { useParams } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import type { RegisterRow } from '@mbc360/shared/types';

// "Supports: Need ID(s) and Claim ID(s)" of an Evidence Search Register entry is picked from what this project has declared — the needs of the Needs ->
// Technology matrix and the claims of the claim ledger — instead of typed: a typed id that matches nothing was refused at save with a message the person
// had to decode. Stored as the comma-joined ids the column always held. An id recorded before, and no longer declared, stays visible.
const NO_ROWS: RegisterRow[] = [];
const text = (v: unknown) => String(v ?? '').trim();

export default function NeedClaimSelect({ value, onChange, disabled }: { value?: string; onChange: (value: string) => void; disabled?: boolean }) {
  const { projectId } = useParams();
  const needs = useAppStore((s) => s.projects.find((p) => p.identity.id === projectId)?.registers['needsTechnologyTraceability'] ?? NO_ROWS);
  const claims = useAppStore((s) => s.projects.find((p) => p.identity.id === projectId)?.registers['claimEvidenceTraceability'] ?? NO_ROWS);
  const chosen = text(value).split(/[,;\s]+/).filter(Boolean);
  const declared = [
    ...needs.filter((r) => text(r.needId) !== '').map((r) => ({ value: text(r.needId), label: `${text(r.needId)} — ${text(r.need) || 'need'}`, group: 'Need' })),
    ...claims.filter((r) => text(r.claimId) !== '').map((r) => ({ value: text(r.claimId), label: `${text(r.claimId)} — ${text(r.approvedWording) || 'claim'}`, group: 'Claim' })),
  ];
  const known = new Set(declared.map((d) => d.value.toLowerCase()));
  const options = [...declared, ...chosen.filter((c) => !known.has(c.toLowerCase())).map((c) => ({ value: c, label: `${c} (not declared on this project)`, group: 'Other' }))];
  return (
    <Select
      mode="multiple"
      allowClear
      showSearch={{ optionFilterProp: 'label' }}
      disabled={disabled}
      style={{ width: '100%' }}
      placeholder={declared.length > 0 ? 'Link needs and claims' : 'No need or claim declared yet'}
      notFoundContent="Declare the need (Needs -> Technology matrix) or the claim (claim ledger) first"
      value={chosen}
      options={options}
      onChange={(v: string[]) => onChange(v.join(', '))}
    />
  );
}
