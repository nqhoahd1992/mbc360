import { useState } from 'react';
import { Checkbox, DatePicker, Input, Select } from 'antd';
import type { InputRef } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import type { GateCheck, YNNA } from '@mbc360/shared/types';
import { gateCheckAnchor, gateCheckNeverNotApplicable, isMandatoryGateCheck } from '@mbc360/shared/utils/gateProgress';
import { useAppStore } from '../store/useAppStore';
import { patchArray, useDraft } from '../hooks/useDraft';
import RequiredMark from './RequiredMark';
import SaveBar from './SaveBar';
import RecordList, { RecordField } from './RecordList';

// Stored as 'NA'; shown as the workbook's own "N/A".
const YNNA_OPTIONS = ['Y', 'N', 'NA'].map((v) => ({ value: v, label: v === 'NA' ? 'N/A' : v }));
// A universally required assessment is never waived (Round 5 question 14): the list does not offer N/A for it.
const ynnaOptionsFor = (r: GateCheck) => (gateCheckNeverNotApplicable(r.gate, r.check) ? YNNA_OPTIONS.filter((o) => o.value !== 'NA') : YNNA_OPTIONS);

// Key Gate Checks. Since 2026-10-02 laid out as a RecordList (compact rows +
// detail drawer) instead of a 9-column table: Done and Y/N/NA stay on the row,
// date, evidence, method, initials and notes open in the drawer. Same draft,
// same Save (addressed by each row's global index), same per-row gate lock.
export default function GateChecksTable({
  projectId,
  title,
  checks,
  isRowLocked,
  exemptionOf,
  showGate = true,
  market,
}: {
  projectId: string;
  title: string;
  checks: { check: GateCheck; index: number }[];
  // Gate `number` (e.g. '01') currently open for work — still-required rows of
  // that gate are flagged.
  currentGateNumber?: string;
  // Gate-level edit lock: a row whose gate has passed is read-only.
  isRowLocked?: (check: GateCheck) => boolean;
  // Why a row is not required for THIS project (see gateCheckExemption): shown on the row, which is then read-only.
  exemptionOf?: (check: GateCheck) => string | undefined;
  // Show each row's gate number. Off on a single gate's tab, where it is redundant.
  showGate?: boolean;
  // The market chosen on the gate tab (Gates 10-12). The table shows the gate's own checks and THIS market's; the draft still holds every
  // market's, so switching market never loses an unsaved edit.
  market?: string;
}) {
  const setChecksBulk = useAppStore((s) => s.setGateChecksBulk);
  // Draft holds the mutable GateCheck values in the order of `checks` — each
  // row's global store index (checks[i].index) never changes locally.
  const { draft, dirty, update, markSaved, discard } = useDraft(checks.map((c) => c.check));
  const shown = market ? draft.filter((c) => !c.market || c.market === market) : draft;
  const doneCount = shown.filter((c) => c.done).length;
  const lockedRow = (r: GateCheck) => !!isRowLocked?.(r) || !!exemptionOf?.(r);

  const patch = (index: number, p: Partial<GateCheck>) => update((prev) => patchArray(prev, index, p));
  // The list callbacks give a place among the rows SHOWN; an edit is addressed to that row's place in the whole draft.
  const patchShown = (i: number, p: Partial<GateCheck>) => patch(draft.indexOf(shown[i]), p);
  const save = async () => {
    const ok = await setChecksBulk(
      projectId,
      checks.map((c, i) => ({ index: c.index, patch: draft[i] })),
    );
    if (ok) markSaved();
    return ok;
  };
  // Ticking Done is half the record: the workbook asks every checked item for
  // its evidence/reference, method and initials. So ticking a row that has no
  // evidence yet opens its drawer with the cursor in Evidence (2026-10-02).
  // Un-ticking never opens it, and neither does a row that already has evidence.
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [focusEvidence, setFocusEvidence] = useState(false);
  const toggleDone = (i: number, done: boolean) => {
    // Un-ticking used to set N/A; a check that never accepts N/A (the general restriction and caution screening) goes to N instead.
    patchShown(i, { done, ynna: done ? 'Y' : gateCheckNeverNotApplicable(shown[i].gate, shown[i].check) ? 'N' : 'NA', date: done ? dayjs().format('YYYY-MM-DD') : undefined });
    if (done && !(shown[i].evidenceRef ?? '').trim() && openIndex !== i) {
      setOpenIndex(i);
      setFocusEvidence(true);
    }
  };
  // Focus after the drawer's open animation; once only.
  const evidenceRef = (el: InputRef | null) => {
    if (!el || !focusEvidence) return;
    setFocusEvidence(false);
    setTimeout(() => el.focus(), 320);
  };

  return (
    <RecordList
      dirty={dirty}
      onSave={save}
      // Every row's gate has passed: nothing here can change, so the drawer
      // drops its "changes stay in the draft" hint.
      readOnly={shown.length > 0 && shown.every((r) => !!lockedRow(r))}
      title={title}
      count={`${doneCount}/${shown.length} done`}
      rows={shown}
      rowKey={(r) => `${r.gate}-${r.check}-${r.market ?? ''}`}
      rowId={(r) => gateCheckAnchor(r.gate, r.check)}
      rowBadge={(r) =>
        // On a single gate's tab the gate number is redundant (the card sits under
        // that gate); keep the badge only for the lock, or when rows span gates.
        showGate || lockedRow(r) || r.market ? (
          <>
            {(showGate || lockedRow(r)) && (
              <span className="c-tag" style={{ flexShrink: 0 }}>
                {lockedRow(r) && <LockOutlined />}
                {showGate && r.gate}
              </span>
            )}
            {r.market && (
              <span className="c-tag" style={{ flexShrink: 0 }} title={`This check is about ${r.market} alone`}>
                {r.market}
              </span>
            )}
          </>
        ) : undefined
      }
      rowTitle={(r) => (
        <>
          <span className="rt-name-regular">{r.check}</span>
          {isMandatoryGateCheck(r.gate, r.check) && !exemptionOf?.(r) && <RequiredMark met={r.done} />}
        </>
      )}
      rowSubtitle={(r) => {
        const recorded = r.done ? [r.date, r.evidenceRef].filter(Boolean).join(' · ') : '';
        const exempt = exemptionOf?.(r);
        // An exempt row keeps what was recorded on it before the exemption, so the earlier review is not hidden behind the reason.
        if (exempt) return r.done ? `${exempt} · Previously recorded: ${recorded || 'marked done'}` : exempt;
        return recorded || undefined;
      }}
      openIndex={openIndex}
      onOpenIndexChange={setOpenIndex}
      inline={[
        {
          label: 'Done',
          width: 72,
          render: (r, i) => <Checkbox checked={r.done} disabled={lockedRow(r)} onChange={(e) => toggleDone(i, e.target.checked)} />,
        },
        {
          label: 'Y/N/NA',
          width: 112,
          render: (r, i) => (
            <Select
              style={{ width: 90 }}
              value={r.ynna}
              disabled={lockedRow(r)}
              options={ynnaOptionsFor(r)}
              onChange={(v: YNNA) => patchShown(i, { ynna: v })}
            />
          ),
        },
      ]}
      drawer={(r, i) => {
        const locked = lockedRow(r);
        return (
          <section>
            <div className="rt-grid">
              <RecordField label="Done">
                <Checkbox checked={r.done} disabled={locked} onChange={(e) => toggleDone(i, e.target.checked)}>
                  {r.done ? 'Done' : 'Not done'}
                </Checkbox>
              </RecordField>
              <RecordField label="Y/N/NA">
                <Select style={{ width: '100%' }} value={r.ynna} disabled={locked} options={ynnaOptionsFor(r)} onChange={(v: YNNA) => patchShown(i, { ynna: v })} />
              </RecordField>
              <RecordField label="Date">
                <DatePicker
                  style={{ width: '100%' }}
                  value={r.date ? dayjs(r.date) : null}
                  disabled={locked}
                  onChange={(d) => patchShown(i, { date: d ? d.format('YYYY-MM-DD') : undefined })}
                />
              </RecordField>
              <RecordField label="Initials">
                <Input value={r.initials} disabled={locked || !r.done} onChange={(e) => patchShown(i, { initials: e.target.value })} />
              </RecordField>
              <RecordField label="Evidence / reference" wide>
                <Input
                  ref={evidenceRef}
                  value={r.evidenceRef}
                  disabled={locked || !r.done}
                  placeholder={r.done ? 'Link or reference' : 'Tick Done to record evidence'}
                  onChange={(e) => patchShown(i, { evidenceRef: e.target.value })}
                />
              </RecordField>
              <RecordField label="Method ref" wide>
                <Input value={r.methodRef} disabled={locked || !r.done} onChange={(e) => patchShown(i, { methodRef: e.target.value })} />
              </RecordField>
              <RecordField label="Notes / action" wide>
                <Input.TextArea autoSize={{ minRows: 2 }} value={r.notes} disabled={locked} onChange={(e) => patchShown(i, { notes: e.target.value })} />
              </RecordField>
            </div>
          </section>
        );
      }}
      footer={
        dirty ? (
          <div className="rt-savebar">
            <SaveBar dirty={dirty} onSave={save} onDiscard={discard} />
          </div>
        ) : null
      }
    />
  );
}
