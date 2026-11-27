import { useMemo, useState } from 'react';
import { Button, Checkbox, DatePicker, Input, Modal, Select } from 'antd';
import dayjs from 'dayjs';
import type { NextAction, ProjectData } from '@mbc360/shared/types';
import { NEXT_ACTION_PRIORITIES } from '@mbc360/shared/types';
import { isGatePassed } from '@mbc360/shared/utils/gateProgress';
import { mayEditNextActionRecord } from '@mbc360/shared/utils/nextActionAccess';
import { canDecideGate } from '@mbc360/shared/utils/projectAuthority';
import {
  CONDITION_CHANGE_KINDS,
  CONDITION_OUTCOMES,
  CONDITION_OUTCOME_WEAKENS,
  acceptedRecordOf,
  conditionChangeProblems,
  conditionChangesOf,
  conditionReviewRefusal,
  isAcceptedCondition,
  type ConditionChangeKind,
} from '@mbc360/shared/utils/acceptedConditions';
import { useAppStore } from '../store/useAppStore';
import { useSession } from '../auth/useSession';
import { usePermissionView } from '../auth/previewMode';
import HistoryTimeline, { type HistoryItem } from './HistoryTimeline';
import Notice from './Notice';
import UserSelect from './UserSelect';
import { RecordField } from './RecordList';
import './DynamicTable.css';

// Round 5 question 36: the conditions a passed gate was approved with are worked off without new signatures, but a change to what was accepted —
// a different owner, a later date, a lower priority, a new scope or criteria, a cancellation — is an authorised review that stays on the record.
// This block sits in the action's drawer: what the signature accepted beside what stands now, the review history, and the act itself. [ASSUMPTION: R6-Q43]
const KIND_HELP: Record<ConditionChangeKind, string> = {
  'Owner reassigned': 'Recorded without reapproval, as long as the new owner is qualified for the same scope.',
  'Due date extended': 'A later due date is an impact review: does it weaken the accepted control or a release prerequisite?',
  'Priority lowered': 'A lower priority is an impact review: does it weaken the accepted control or a release prerequisite?',
  'Scope or criteria changed': 'Changing what the condition says, or how completion is judged, is an impact review.',
  Cancelled: 'Cancelling an accepted condition is an impact review; say what it leaves unaddressed.',
};

const text = (v: unknown) => String(v ?? '').trim();

export default function ConditionReviewBlock({ project, projectId, action }: { project: ProjectData; projectId: string; action: NextAction }) {
  const review = useAppStore((s) => s.reviewAcceptedCondition);
  const session = useSession();
  const permissionView = usePermissionView();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [kind, setKind] = useState<ConditionChangeKind>('Due date extended');
  const [owner, setOwner] = useState<string | undefined>();
  const [due, setDue] = useState<string | undefined>();
  const [priority, setPriority] = useState<NextAction['priority']>('Low');
  const [description, setDescription] = useState('');
  const [criteria, setCriteria] = useState('');
  const [escalation, setEscalation] = useState('');
  const [outcome, setOutcome] = useState<string | undefined>();
  const [rationale, setRationale] = useState('');
  const [impact, setImpact] = useState('');
  const [competence, setCompetence] = useState(false);

  const accepted = isAcceptedCondition(action, isGatePassed(project, action.gateId));
  const history = conditionChangesOf(project, action.id);
  const seen = acceptedRecordOf(project, action);
  const me = session.user?.displayName ?? '';

  const patch: Partial<NextAction> = useMemo(() => {
    if (kind === 'Owner reassigned') return { owner };
    if (kind === 'Due date extended') return { dueDate: due };
    if (kind === 'Priority lowered') return { priority };
    if (kind === 'Scope or criteria changed') return { description, completionCriteria: criteria, escalationTrigger: escalation };
    return { status: 'Cancelled' };
  }, [kind, owner, due, priority, description, criteria, escalation]);

  const problems = conditionChangeProblems(action, { kind, outcome, rationale, impact, competenceConfirmed: competence, patch });
  const refusal = conditionReviewRefusal(action, kind, {
    me,
    mayEditRecord: mayEditNextActionRecord(action, {
      displayName: me,
      isProjectLead: !!me && project.identity.projectLead.trim() === me.trim(),
      isAdmin: session.isAdmin,
    }),
    mayDecideGate: canDecideGate(project, action.gateId, { displayName: me, isAdmin: permissionView.isAdmin }),
  });

  const start = () => {
    setKind('Due date extended');
    setOwner(undefined);
    setDue(action.dueDate);
    setPriority(NEXT_ACTION_PRIORITIES[Math.max(0, NEXT_ACTION_PRIORITIES.indexOf(action.priority) - 1)] as NextAction['priority']);
    setDescription(action.description);
    setCriteria(action.completionCriteria ?? '');
    setEscalation(action.escalationTrigger ?? '');
    setOutcome(undefined);
    setRationale('');
    setImpact('');
    setCompetence(false);
    setOpen(true);
  };

  const submit = async () => {
    setSaving(true);
    const ok = await review(projectId, action.id, { kind, outcome, rationale, impact, competenceConfirmed: competence, patch });
    setSaving(false);
    if (ok) setOpen(false);
  };

  const items: HistoryItem[] = [...history].reverse().map((c) => ({
    key: c.id,
    title: c.kind,
    meta: `${c.reviewer} · ${c.reviewedAt.slice(0, 10)}`,
    tone: c.reopenedGateIds.length > 0 ? 'bad' : 'ok',
    detail: (
      <>
        <div>{c.rationale}</div>
        {c.impact && <div>Leaves unaddressed: {c.impact}</div>}
        <div>{c.outcome}{c.reopenedGateIds.length > 0 ? ` — reopened ${c.reopenedGateIds.join(', ')}` : ''}</div>
      </>
    ),
  }));

  if (!accepted && history.length === 0) return null;
  const pending = seen
    ? [
        text(seen.owner) !== text(action.owner) && `owner ${text(seen.owner) || '—'} → ${text(action.owner) || '—'}`,
        text(seen.dueDate) !== text(action.dueDate) && `due ${text(seen.dueDate) || '—'} → ${text(action.dueDate) || '—'}`,
        text(seen.priority) !== text(action.priority) && `priority ${seen.priority} → ${action.priority}`,
      ].filter(Boolean)
    : [];

  return (
    <section className="rt-span-2" style={{ marginTop: 8 }}>
      <span className="rt-label">Accepted condition</span>
      {seen ? (
        <p className="rt-note">
          Accepted when the gate was approved: {[seen.owner && `owner ${seen.owner}`, seen.dueDate && `due ${seen.dueDate}`, `priority ${seen.priority}`].filter(Boolean).join(' · ')}. Its
          status now ({action.status}) is shown separately and does not change what was signed.
          {pending.length > 0 && ` Changed since: ${pending.join('; ')}.`}
        </p>
      ) : (
        accepted && <p className="rt-note">This condition was accepted before the signature kept its owner and due date; changes are reviewed from now on.</p>
      )}
      {accepted && (
        <Button size="middle" onClick={start}>
          Review a change
        </Button>
      )}
      {items.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <HistoryTimeline items={items} />
        </div>
      )}
      <Modal
        open={open}
        title="Review a change to an accepted condition"
        okText="Record review"
        onCancel={() => setOpen(false)}
        onOk={() => void submit()}
        confirmLoading={saving}
        okButtonProps={{ disabled: problems.length > 0 || !!refusal }}
        width={560}
        destroyOnHidden
      >
        <div className="rt-grid" style={{ marginTop: 12 }}>
          <RecordField label="What is changing" wide>
            <Select
              style={{ width: '100%' }}
              value={kind}
              options={CONDITION_CHANGE_KINDS.map((k) => ({ value: k, label: k }))}
              onChange={(v: ConditionChangeKind) => setKind(v)}
            />
            <p className="rt-note">{KIND_HELP[kind]}</p>
          </RecordField>
          {kind === 'Owner reassigned' && (
            <RecordField label={<>New owner<span className="as-req">&nbsp;*</span></>}>
              <UserSelect value={owner} onChange={(v) => setOwner(v ?? undefined)} />
            </RecordField>
          )}
          {kind === 'Due date extended' && (
            <RecordField label={<>New due date<span className="as-req">&nbsp;*</span></>}>
              <DatePicker style={{ width: '100%' }} value={due ? dayjs(due) : null} onChange={(d) => setDue(d ? d.format('YYYY-MM-DD') : undefined)} />
            </RecordField>
          )}
          {kind === 'Priority lowered' && (
            <RecordField label={<>New priority<span className="as-req">&nbsp;*</span></>}>
              <Select
                style={{ width: '100%' }}
                value={priority}
                options={NEXT_ACTION_PRIORITIES.map((p) => ({ value: p, label: p }))}
                onChange={(v: NextAction['priority']) => setPriority(v)}
              />
            </RecordField>
          )}
          {kind === 'Scope or criteria changed' && (
            <>
              <RecordField label="Description" wide>
                <Input.TextArea autoSize={{ minRows: 2 }} value={description} onChange={(e) => setDescription(e.target.value)} />
              </RecordField>
              <RecordField label="Completion criteria" wide>
                <Input.TextArea autoSize={{ minRows: 2 }} value={criteria} onChange={(e) => setCriteria(e.target.value)} />
              </RecordField>
              <RecordField label="Escalation trigger" wide>
                <Input value={escalation} onChange={(e) => setEscalation(e.target.value)} />
              </RecordField>
            </>
          )}
          {kind === 'Owner reassigned' ? (
            <RecordField label={<>Competence<span className="as-req">&nbsp;*</span></>} wide>
              <Checkbox checked={competence} onChange={(e) => setCompetence(e.target.checked)}>
                The new owner is qualified for the same scope; nothing about the condition changes
              </Checkbox>
            </RecordField>
          ) : (
            <RecordField label={<>Outcome of the impact review<span className="as-req">&nbsp;*</span></>} wide>
              <Select
                style={{ width: '100%' }}
                placeholder="Choose"
                value={outcome}
                options={CONDITION_OUTCOMES.map((o) => ({ value: o, label: o }))}
                onChange={(v: string) => setOutcome(v)}
              />
              {outcome === CONDITION_OUTCOME_WEAKENS && (
                <p className="rt-note">Recording this reopens {action.gateId}: its decision has to be taken again, and the earlier record stays in its history.</p>
              )}
            </RecordField>
          )}
          <RecordField label={<>{kind === 'Owner reassigned' ? 'Reason' : 'Rationale'}<span className="as-req">&nbsp;*</span></>} wide>
            <Input.TextArea autoSize={{ minRows: 2 }} value={rationale} onChange={(e) => setRationale(e.target.value)} />
          </RecordField>
          {kind === 'Cancelled' && (
            <RecordField label={<>What cancelling leaves unaddressed<span className="as-req">&nbsp;*</span></>} wide>
              <Input.TextArea autoSize={{ minRows: 2 }} value={impact} onChange={(e) => setImpact(e.target.value)} />
            </RecordField>
          )}
        </div>
        {refusal && (
          <div style={{ marginTop: 12 }}>
            <Notice tone="warn" title="You cannot record this review">
              {refusal}
            </Notice>
          </div>
        )}
        {!refusal && problems.length > 0 && <p className="rt-note">Still needed: {problems.join('; ')}.</p>}
      </Modal>
    </section>
  );
}
