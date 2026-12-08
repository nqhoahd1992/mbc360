import { useMemo, useState } from 'react';
import { Button, Input, Modal, message } from 'antd';
import { ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons';
import type { ChangeRecord, EvidenceRedoItem, ProjectData } from '@mbc360/shared/types';
import {
  evidenceRedoCatalog,
  COMMERCIAL_REDO_KEY,
  SCALE_UP_REDO_KEY,
  STUDY_REDO_KEY,
  evidenceRedoDefaults,
  evidenceRedoProblems,
  evidenceRedoSuggested,
  type EvidenceRedoType,
} from '@mbc360/shared/utils/evidenceRedo';
import { useAppStore } from '../store/useAppStore';
import '../styles/concept.css';
import './AssessmentsCard.css';
import './DynamicTable.css';
import './EvidenceRedoModal.css';

// 2026-12-07: Quality / change-control decides, per kind of evidence, what no longer holds for the formula version this change creates. Two buckets:
// what is reused from the earlier version and what is redone. A kind with a clear sign (its register has a formula-version column and rows recorded
// for a version) starts on the "Redo" side; keeping it as "Reuse" needs a written reason. The server refuses anyone who does not hold the function.
// [ASSUMPTION: R6-Q58]
const gateLabel = (gates: string[]) => `Gate ${gates.map((g) => g.slice(2)).join('/')}`;

function metaOf(project: ProjectData, type: EvidenceRedoType): string {
  const rows = type.key === SCALE_UP_REDO_KEY
      ? project.scaleUpAssessments
      : type.key === STUDY_REDO_KEY
        ? project.studyApprovals
        : type.key === COMMERCIAL_REDO_KEY
          ? [project.costing]
          : (project.registers[type.key] ?? []);
  // A list entry carries no formula version, only a register row can.
  const versionOf = (r: unknown) => (typeof (r as { formulaVersion?: unknown }).formulaVersion === 'string' ? (r as { formulaVersion: string }).formulaVersion.trim() : '');
  if (!type.hasVersionColumn) return `${gateLabel(type.gates)} · No version recorded · ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}`;
  const versions = [...new Set(rows.map(versionOf).filter(Boolean))];
  if (versions.length === 0) return `${gateLabel(type.gates)} · No rows yet`;
  return `${gateLabel(type.gates)} · ${rows.length} ${rows.length === 1 ? 'row' : 'rows'} for ${versions.join(', ')}`;
}

export default function EvidenceRedoModal({
  open,
  onClose,
  project,
  change,
  newVersionLabel,
}: {
  open: boolean;
  onClose: () => void;
  project: ProjectData;
  change: ChangeRecord;
  newVersionLabel: string;
}) {
  const record = useAppStore((s) => s.recordEvidenceRedo);
  const catalog = useMemo(() => evidenceRedoCatalog(), []);
  const initial = useMemo<EvidenceRedoItem[]>(() => change.evidenceRedo?.items ?? evidenceRedoDefaults(project), [change.evidenceRedo, project]);
  const [items, setItems] = useState<EvidenceRedoItem[]>(initial);
  const [saving, setSaving] = useState(false);
  // The draft restarts from what is stored every time the modal opens, so a cancelled edit leaves nothing behind.
  const [openedFor, setOpenedFor] = useState(false);
  if (open && !openedFor) {
    setItems(initial);
    setOpenedFor(true);
  } else if (!open && openedFor) {
    setOpenedFor(false);
  }

  const byKey = new Map(items.map((i) => [i.key, i]));
  const decisionOf = (key: string) => byKey.get(key)?.decision ?? 'Reuse';
  const flip = (key: string) =>
    setItems((cur) => cur.map((i) => (i.key === key ? { ...i, decision: i.decision === 'Redo' ? 'Reuse' : 'Redo' } : i)));
  const setReason = (key: string, reason: string) => setItems((cur) => cur.map((i) => (i.key === key ? { ...i, reason } : i)));

  const problems = evidenceRedoProblems(project, items);
  const redoCount = items.filter((i) => i.decision === 'Redo').length;
  const earlier = project.currentFormulaVersionRecord?.previousVersion || project.formulaVersion;

  const side = (redo: boolean) => {
    const types = catalog.filter((t) => (decisionOf(t.key) === 'Redo') === redo);
    if (types.length === 0) {
      return (
        <div className="er-empty">
          {redo ? `Nothing is marked to redo. No evidence shows a clear sign of belonging to ${earlier}; click an item on the left to move it here.` : 'Nothing is reused.'}
        </div>
      );
    }
    return types.map((t) => {
      const needsReason = !redo && evidenceRedoSuggested(project, t.key);
      return (
        <div key={t.key} style={{ display: 'contents' }}>
          <button type="button" className="er-item" onClick={() => flip(t.key)} aria-label={`${t.title}: move to ${redo ? 'Reuse' : 'Redo'}`}>
            <span className="er-item-body">
              <span className="er-item-name">{t.title}</span>
              <span className="er-item-meta" style={{ display: 'block' }}>{metaOf(project, t)}</span>
            </span>
            {redo ? <ArrowRightOutlined className="er-item-arrow" /> : <ArrowLeftOutlined className="er-item-arrow" />}
          </button>
          {needsReason && (
            <div className="er-reason">
              <label htmlFor={`er-reason-${t.key}`}>
                Why does the {earlier} evidence still hold for {newVersionLabel}? <span className="as-req">&nbsp;*</span>
              </label>
              <Input.TextArea
                id={`er-reason-${t.key}`}
                autoSize={{ minRows: 2, maxRows: 5 }}
                value={byKey.get(t.key)?.reason ?? ''}
                onChange={(e) => setReason(t.key, e.target.value)}
                placeholder="e.g. Pack compatibility was tested on the pack, not the preservative; the pack and the fill are unchanged."
              />
              <span className="er-hint">This item has rows recorded for a formula version, so keeping it needs a reason.</span>
            </div>
          )}
        </div>
      );
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      const ok = await record(
        project.identity.id,
        change.changeId,
        items.map((i) => ({ key: i.key, decision: i.decision, ...(i.decision === 'Reuse' && i.reason?.trim() ? { reason: i.reason.trim() } : {}) })),
      );
      if (!ok) return;
      message.success(`${change.changeId}: evidence decision recorded`);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={880}
      rootClassName="concept-tokens"
      title="Evidence to redo for the new formula version"
      destroyOnHidden
      footer={
        <div className="er-foot">
          <span className="er-foot-text">
            {problems.length > 0
              ? `${problems.length} thing${problems.length === 1 ? '' : 's'} still needed — ${problems[0]}`
              : `${redoCount} to redo · ${items.length - redoCount} reused from ${earlier}`}
          </span>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" disabled={problems.length > 0} loading={saving} onClick={() => void save()}>
            Save decision
          </Button>
        </div>
      }
    >
      <p className="rt-note" style={{ marginTop: 0 }}>
        Decide which recorded evidence no longer holds after this change. The decision is kept with the change record.
      </p>
      <div className="er-head">
        <span className="c-tag c-tag-dot c-tag-warn">{change.changeId}</span>
        <span>
          <b>{change.trigger}</b>
        </span>
        <span>
          {project.identity.productSku} · <b>{earlier} → {newVersionLabel}</b>
        </span>
      </div>
      <div className="er-cols">
        <section className="er-col" aria-label="Reuse">
          <h3 className="er-col-title">
            Reuse {earlier} evidence <span className="c-tag">{catalog.length - redoCount}</span>
          </h3>
          <span className="er-hint">Click an item to move it to the other side.</span>
          <div className="er-list">{side(false)}</div>
        </section>
        <section className="er-col er-col-redo" aria-label="Redo">
          <h3 className="er-col-title">
            Redo for {newVersionLabel} <span className="c-tag c-tag-dot c-tag-warn">{redoCount}</span>
          </h3>
          <span className="er-hint">Pre-filled: evidence recorded against a formula version.</span>
          <div className="er-list">{side(true)}</div>
        </section>
      </div>
    </Modal>
  );
}
