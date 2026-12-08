import { useState } from 'react';
import { Button, message } from 'antd';
import { useParams } from 'react-router-dom';
import type { ChangeRecord } from '@mbc360/shared/types';
import { isFormulationChange } from '@mbc360/shared/utils/changeViews';
import { evidenceRedoDecisionOpen, evidenceRedoGoverning, evidenceRedone, evidenceRedoType } from '@mbc360/shared/utils/evidenceRedo';
import { useAppStore } from '../store/useAppStore';
import EvidenceRedoModal from './EvidenceRedoModal';
import Notice from './Notice';
import './DynamicTable.css';
import './EvidenceRedoModal.css';

// 2026-12-07: the decision of which evidence no longer holds for the formula version a Major change creates. Shown on a formulation change only. Until
// Quality / change-control records it, every gate that reads that evidence is held; afterwards each "Redo" item shows whether it has been redone for the
// new version. [ASSUMPTION: R6-Q58]
export default function ChangeEvidenceRedoBlock({ change }: { change: ChangeRecord }) {
  const { projectId } = useParams();
  const project = useAppStore((s) => s.projects.find((p) => p.identity.id === projectId));
  const confirmRedone = useAppStore((s) => s.confirmEvidenceRedone);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | undefined>();
  if (!project || !isFormulationChange(change)) return null;

  const record = change.evidenceRedo;
  const governing = evidenceRedoGoverning(project);
  const live = governing.applies && governing.change?.changeId === change.changeId;
  const mayDecide = evidenceRedoDecisionOpen(project, change);
  const items = record?.items ?? [];
  const redo = items.filter((i) => i.decision === 'Redo');
  const reused = items.filter((i) => i.decision === 'Reuse');
  // Before the new version exists nothing can have been redone for it: the earlier version's own rows must not read as "redone".
  const isRedone = (i: (typeof redo)[number]) => live && evidenceRedone(project, i);
  const waiting = redo.filter((i) => !isRedone(i));
  const newVersion = change.newVersion || (live ? project.formulaVersion : 'the new version');

  const confirm = async (key: string) => {
    if (!projectId) return;
    setBusy(key);
    try {
      if (await confirmRedone(projectId, change.changeId, key)) message.success(`${evidenceRedoType(key)?.title ?? key}: confirmed as redone`);
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <div style={{ marginTop: 24 }}>
      <div className="er-block-head">
        <div className="rt-sec-title">Evidence to redo for {newVersion}</div>
        {record ? (
          <span className={`c-tag c-tag-dot ${waiting.length === 0 ? 'c-tag-ok' : 'c-tag-warn'}`}>
            {waiting.length === 0 ? 'Decided · all redone' : `Decided · ${waiting.length} to redo`}
          </span>
        ) : (
          <span className="c-tag c-tag-dot c-tag-warn">Not decided</span>
        )}
      </div>
      {!record ? (
        <Notice tone="warn" title="Nobody has decided which evidence no longer holds for the new formula version">
          This change cannot be approved to go ahead until Quality / change-control records it, and the gates that read formula evidence stay held once
          it has created its version. Evidence recorded against the earlier version is not assumed to still apply.
        </Notice>
      ) : (
        <>
          <p className="rt-note">
            Decided by {record.decidedBy} · {record.decidedAt.slice(0, 10)} — {redo.length} to redo, {reused.length} reused from the earlier version.
          </p>
          <div className="er-summary">
            {redo.map((i) => {
              const type = evidenceRedoType(i.key);
              const done = isRedone(i);
              return (
                <div key={i.key} className="er-row">
                  <span className="er-row-name">{type?.title ?? i.key}</span>
                  <span className="er-row-meta">{type ? `Gate ${type.gates.map((g) => g.slice(2)).join('/')}` : ''}</span>
                  <span className={`c-tag c-tag-dot ${done ? 'c-tag-ok' : 'c-tag-warn'}`}>{done ? 'Redone' : 'To redo'}</span>
                  {!done && live && type && !type.hasVersionColumn && mayDecide && (
                    <Button size="middle" loading={busy === i.key} onClick={() => void confirm(i.key)}>
                      Confirm redone
                    </Button>
                  )}
                  {!done && !live && <span className="er-row-meta">Starts once {newVersion} has been created</span>}
                  {!done && live && type?.hasVersionColumn && <span className="er-row-meta">Counts once a row is recorded for {newVersion}</span>}
                </div>
              );
            })}
            {reused
              .filter((i) => i.reason)
              .map((i) => (
                <div key={i.key} className="er-row">
                  <span className="er-row-name">{evidenceRedoType(i.key)?.title ?? i.key}</span>
                  <span className="c-tag">Reused</span>
                  <span className="er-row-meta" style={{ flexBasis: '100%' }}>{i.reason}</span>
                </div>
              ))}
          </div>
        </>
      )}
      {mayDecide && (
        <Button type={record ? 'default' : 'primary'} onClick={() => setOpen(true)}>
          {record ? 'Revise the decision' : 'Decide which evidence to redo'}
        </Button>
      )}
      <p className="rt-note">Only the holder of the Quality / change-control function on this project can record or revise it.</p>
      <EvidenceRedoModal open={open} onClose={() => setOpen(false)} project={project} change={change} newVersionLabel={newVersion} />
    </div>
  );
}
