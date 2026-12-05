import { useState } from 'react';
import { Button, Checkbox, DatePicker, Drawer, Empty, Form, Grid, Input, Popconfirm, Rate, Select, Tooltip, message } from 'antd';
import { FEEDBACK_RECOMMEND_OPTIONS, FEEDBACK_SAMPLE_KINDS, FEEDBACK_TOO_OILY_OPTIONS } from '@mbc360/shared/config/gates';
import { assessmentOrders, entryRouteRefusal, pairedTesters, sampleSummaries } from '@mbc360/shared/utils/feedbackSamples';
import { formulaWasApproved } from '@mbc360/shared/utils/formulaBaseline';
import HistoryTimeline from '../components/HistoryTimeline';
import { MessageOutlined, PlusOutlined, RightOutlined, WarningOutlined } from '@ant-design/icons';
import { useParams } from 'react-router-dom';
import dayjs, { Dayjs } from 'dayjs';
import type { FeedbackEntry, FeedbackSample } from '@mbc360/shared/types';
import { useAppStore } from '../store/useAppStore';
import { useExclusiveDrawer } from '../hooks/exclusiveDrawer';
import Notice from '../components/Notice';
import '../styles/concept.css';
import './AdminUsers.css';
import './ProductFeedback.css';

import FormDrawer from '../components/FormDrawer';
import UserSelect from '../components/UserSelect';
import { projectLabel } from '../utils/projectLabel';
// Panel feedback on development samples (Phase 3, Gates 07-08) — internal
// pre-launch testing, not post-market consumer feedback.
//
// 2026-10-02 redesign (wireframe option A): two stacked colour banners became a
// header and, only while the project has not reached Phase 3, a white notice;
// five uneven Statistic cards became one row of figures; the slip-risk flag —
// a SAFETY finding, which used to be a red tag in the eighth column of a
// 1100px table — is its own notice with a filter; and each entry is one row
// (scores, flags, the first comment) opening a drawer. Entries and samples can be corrected
// or deleted from it (project owner, 2026-10-27); every save is an audited write of the whole panel record.

type Filter = 'all' | 'flagged' | 'notRecommended';

// The workbook's "SAMPLE UNDER EVALUATION" block, one per sample a project puts to its panel. [ASSUMPTION: R6-Q49]
interface SampleForm {
  productFamily?: string;
  developmentStage?: string;
  linkedChangeId?: string;
  sampleBatchCode?: string;
  formulaVersion?: string;
  dateIssued?: Dayjs;
  panelCoordinator?: string;
  // Round 5 question 42. [ASSUMPTION: R6-Q49]
  sampleKind?: string;
  preparation?: string;
  studyProtocolLink?: string;
  iterationId?: string;
  changeNotApplicable?: boolean;
  changeContext?: string;
  studyRoute?: string;
  studyRouteConfirmed?: boolean;
}

interface FeedbackForm {
  testerName: string;
  gender: 'M' | 'F';
  dept: string;
  dateTested?: Dayjs;
  texture: number;
  fragrance: number;
  overall: number;
  tooOilySlippery: string;
  wouldRecommend: string;
  bestLiked?: string;
  concerns?: string;
  followUpAction?: string;
}

// FB-NNN from the highest number in use, not from the count: a count-based id
// repeats once any entry is ever removed (the same fix as the CHG / FC ids).
function nextFeedbackId(entries: FeedbackEntry[]): string {
  const max = entries.reduce((m, e) => {
    const n = Number(/^FB-(\d+)$/.exec(e.id)?.[1] ?? 0);
    return n > m ? n : m;
  }, 0);
  return `FB-${String(max + 1).padStart(3, '0')}`;
}

export default function ProductFeedback() {
  const { projectId } = useParams();
  const screens = Grid.useBreakpoint();
  const project = useAppStore((s) => s.projects.find((p) => p.identity.id === projectId));
  const addFeedback = useAppStore((s) => s.addFeedback);
  const saveFeedbackSample = useAppStore((s) => s.saveFeedbackSample);
  const setFeedbackAll = useAppStore((s) => s.setFeedbackAll);
  // The entry being corrected (null = adding a new one).
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [sampleId, setSampleId] = useState<string | null>(null);
  // null = closed; a sample id = editing it; 'new' = adding another.
  const [editingSample, setEditingSample] = useState<string | 'new' | null>(null);
  const [savingSample, setSavingSample] = useState(false);
  const [sampleForm] = Form.useForm<SampleForm>();
  const watchedChange = Form.useWatch('linkedChangeId', sampleForm);
  const watchedNa = Form.useWatch('changeNotApplicable', sampleForm);
  // A reviewed correction of which sample an entry belongs to.
  const reassignFeedback = useAppStore((s) => s.reassignFeedback);
  const [reassigning, setReassigning] = useState<string | null>(null);
  const [reassignTo, setReassignTo] = useState<string | undefined>();
  const [reassignReason, setReassignReason] = useState('');
  const [reassignBusy, setReassignBusy] = useState(false);
  // A project that has recorded no sample yet still shows the block: this one is saved the first time it is filled or scored against.
  const [fallbackId] = useState(() => crypto.randomUUID());
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [form] = Form.useForm<FeedbackForm>();
  useExclusiveDrawer(openId !== null, () => setOpenId(null));

  if (!project) return <Empty description="Project not found" />;
  const id = project.identity.id;
  const samples = project.feedbackSamples;
  // The product is the project's own (read-only), so a sample never records one.
  const fallback: FeedbackSample = { id: fallbackId };
  const current = samples.find((s) => s.id === sampleId) ?? samples[0] ?? fallback;
  const allEntries = project.feedback;
  const entries = allEntries.filter((e) => e.sampleId === current.id);
  const n = entries.length;

  // The formula versions this project has had (current first) and the product families on its Product Family Register: a sample is
  // one of those, not a name typed afresh. A value saved earlier that is no longer in either list stays selectable.
  const formulaVersions = [
    ...new Set([project.formulaVersion, ...project.formulaVersionHistory.flatMap((h) => [h.version, h.previousVersion])].filter(Boolean)),
  ];
  const families = [
    ...new Set(
      (project.registers['productFamilyRegister'] ?? [])
        .map((r) => String(r.familyName || r.familyCode || '').trim())
        .filter(Boolean),
    ),
  ];
  const withCurrent = (options: string[], value?: string) => (value && !options.includes(value) ? [...options, value] : options);
  const asOptions = (options: string[]) => options.map((o) => ({ value: o, label: o }));

  const openSampleEditor = (target: string | 'new') => {
    const base: FeedbackSample | undefined = target === 'new' ? undefined : target === current.id ? current : samples.find((s) => s.id === target);
    sampleForm.setFieldsValue({
      productFamily: base?.productFamily,
      developmentStage: base?.developmentStage,
      linkedChangeId: base?.linkedChangeId,
      sampleBatchCode: base?.sampleBatchCode,
      // A new sample starts on the project's current formula version.
      formulaVersion: base ? base.formulaVersion : project.formulaVersion,
      dateIssued: base?.dateIssued ? dayjs(base.dateIssued) : undefined,
      panelCoordinator: base?.panelCoordinator,
      sampleKind: base?.sampleKind,
      preparation: base?.preparation,
      studyProtocolLink: base?.studyProtocolLink,
      iterationId: base?.iterationId,
      changeNotApplicable: base?.changeNotApplicable ?? false,
      changeContext: base?.changeContext,
      studyRoute: base?.studyRoute,
      studyRouteConfirmed: !!base?.studyRouteConfirmedBy,
    });
    setEditingSample(target);
  };

  const onSaveSample = async () => {
    const v = await sampleForm.validateFields();
    const trimmed = (t?: string) => (t ?? '').trim() || undefined;
    const next: FeedbackSample = {
      ...(editingSample === 'new' ? {} : samples.find((x) => x.id === editingSample)),
      id: editingSample === 'new' ? crypto.randomUUID() : (editingSample as string),
      productFamily: trimmed(v.productFamily),
      developmentStage: trimmed(v.developmentStage),
      linkedChangeId: trimmed(v.linkedChangeId),
      sampleBatchCode: trimmed(v.sampleBatchCode),
      formulaVersion: trimmed(v.formulaVersion),
      dateIssued: v.dateIssued ? v.dateIssued.format('YYYY-MM-DD') : undefined,
      panelCoordinator: trimmed(v.panelCoordinator),
      sampleKind: trimmed(v.sampleKind),
      preparation: trimmed(v.preparation),
      studyProtocolLink: trimmed(v.studyProtocolLink),
      iterationId: trimmed(v.iterationId),
      // A linked change and "no change applies" are two answers to one question: the second only stands without the first.
      changeNotApplicable: trimmed(v.linkedChangeId) ? false : v.changeNotApplicable === true,
      changeContext: trimmed(v.linkedChangeId) ? undefined : trimmed(v.changeContext),
      studyRoute: trimmed(v.studyRoute),
      studyRouteConfirmed: v.studyRouteConfirmed === true,
    };
    setSavingSample(true);
    try {
      if (!(await saveFeedbackSample(id, next))) return;
    } finally {
      setSavingSample(false);
    }
    setSampleId(next.id);
    setEditingSample(null);
    message.success('Sample saved');
  };

  const avg = (field: 'texture' | 'fragrance' | 'overall') =>
    n ? (entries.reduce((s, e) => s + e[field], 0) / n).toFixed(1) : '—';
  const flagged = entries.filter((e) => e.tooOilySlippery !== 'No').length;
  const notRecommended = entries.filter((e) => e.wouldRecommend === 'No').length;
  const recommendRate = n ? Math.round(((n - notRecommended) / n) * 100) : 0;

  const visible = entries.filter((e) =>
    filter === 'all' ? true : filter === 'flagged' ? e.tooOilySlippery !== 'No' : e.wouldRecommend === 'No',
  );
  const open = entries.find((e) => e.id === openId);
  const orders = assessmentOrders(allEntries);
  const summaries = sampleSummaries(samples, allEntries);
  const paired = pairedTesters(allEntries);
  const sampleLabel = (sid: string) => {
    const smp = samples.find((x) => x.id === sid);
    return smp ? [smp.sampleCode, smp.formulaVersion].filter(Boolean).join(' · ') || 'Sample' : 'Removed sample';
  };
  // Participant feedback follows the approval route: nothing is recorded against a sample until that route is confirmed. [ASSUMPTION: R6-Q49]
  const routeRefusal = samples.some((x) => x.id === current.id) ? entryRouteRefusal(current) : 'Record the sample (Add sample) and confirm its approval route before participant feedback';
  const changeIds = project.changes.filter((c) => !c.projectId || c.projectId === id).map((c) => c.changeId);
  const iterationNos = (project.registers['productDevelopmentIterations'] ?? []).map((r) => String(r.iterationNo ?? '').trim()).filter(Boolean);
  const preLock = !formulaWasApproved(project);
  const doReassign = async () => {
    if (!reassigning || !reassignTo) return;
    setReassignBusy(true);
    try {
      if (!(await reassignFeedback(id, reassigning, { sampleId: reassignTo, reason: reassignReason }))) return;
    } finally {
      setReassignBusy(false);
    }
    message.success('Entry moved; the earlier attribution is kept');
    setReassigning(null);
    setOpenId(null);
    setReassignReason('');
    setReassignTo(undefined);
  };

  const startEditEntry = (e: FeedbackEntry) => {
    form.setFieldsValue({ ...e, dateTested: e.dateTested ? dayjs(e.dateTested) : undefined });
    setEditingEntryId(e.id);
    setOpenId(null);
    setAdding(true);
  };

  const onCreate = async () => {
    const values = await form.validateFields();
    const dateTested = values.dateTested ? values.dateTested.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD');
    // Closes only once the server has the entry; a refused write keeps the drawer open with the input.
    setCreating(true);
    try {
      const saved = editingEntryId
        ? await setFeedbackAll(
            id,
            allEntries.map((e) => (e.id === editingEntryId ? { ...e, ...values, dateTested } : e)),
            samples,
          )
        : await addFeedback(id, { ...values, id: nextFeedbackId(allEntries), sampleId: current.id, dateTested }, current);
      if (!saved) return;
    } finally {
      setCreating(false);
    }
    message.success(editingEntryId ? 'Feedback updated' : 'Feedback recorded');
    setAdding(false);
    setEditingEntryId(null);
    form.resetFields();
  };

  const deleteEntry = async (entryId: string) => {
    if (await setFeedbackAll(id, allEntries.filter((e) => e.id !== entryId), samples)) {
      setOpenId(null);
      message.success('Feedback deleted');
    }
  };

  const deleteSample = async () => {
    // Only an empty sample can go: its feedback is deleted first (the server refuses otherwise).
    if (await setFeedbackAll(id, allEntries, samples.filter((x) => x.id !== current.id))) {
      setSampleId(null);
      message.success('Sample deleted');
    }
  };

  const flags = (e: FeedbackEntry) => (
    <>
      {e.tooOilySlippery === 'Yes' && <span className="c-tag c-tag-bad">Slip risk</span>}
      {e.tooOilySlippery === 'Borderline' && <span className="c-tag c-tag-warn">Slip risk: borderline</span>}
      {e.wouldRecommend === 'No' && <span className="c-tag">Would not recommend</span>}
      {e.wouldRecommend === 'Maybe' && <span className="c-tag">Might recommend</span>}
    </>
  );
  const scores = (e: FeedbackEntry) => (
    <span className="fb-scores" aria-label={`Texture ${e.texture}, fragrance ${e.fragrance}, overall ${e.overall}`}>
      {(
        [
          ['T', e.texture],
          ['F', e.fragrance],
          ['O', e.overall],
        ] as const
      ).map(([k, v]) => (
        <span key={k} className="fb-score">
          <span>{k}</span>
          <b>{v}</b>
        </span>
      ))}
    </span>
  );

  const chips: [Filter, string, number][] = [
    ['all', 'All', n],
    ['flagged', 'Safety flagged', flagged],
    ['notRecommended', 'Would not recommend', notRecommended],
  ];

  return (
    <div className="concept au">
      <header className="au-header fb-header">
        <div style={{ minWidth: 0 }}>
          <h1 className="au-title">Product / Sample Feedback</h1>
          <p className="au-meta">
            {projectLabel(id, project.identity.productSku)} · Phase 3 · Gates 07–08
          </p>
          <p className="au-desc">
            Internal panel testing of development samples before launch — not consumer feedback after launch (that is
            Post-Market / CAPA).
          </p>
        </div>
        <Tooltip title={routeRefusal}>
          <span>
            <Button type="primary" icon={<PlusOutlined />} disabled={!!routeRefusal} onClick={() => setAdding(true)}>
              Add feedback
            </Button>
          </span>
        </Tooltip>
      </header>

      <div className="fb-split">
        <aside className="fb-rail" aria-label="Samples under evaluation">
          {(samples.length > 0 ? samples : [current]).map((smp, i) => {
            const mine = allEntries.filter((e) => e.sampleId === smp.id);
            const overallAvg = mine.length ? (mine.reduce((t, e) => t + e.overall, 0) / mine.length).toFixed(1) : '—';
            const rec = mine.length ? Math.round((mine.filter((e) => e.wouldRecommend !== 'No').length / mine.length) * 100) : null;
            const slip = mine.filter((e) => e.tooOilySlippery === 'Yes').length;
            return (
              <button
                key={smp.id}
                type="button"
                className="fb-scard"
                aria-pressed={smp.id === current.id}
                onClick={() => setSampleId(smp.id)}
              >
                <span className="fb-scard-t">{[smp.sampleCode ?? `Sample ${i + 1}`, smp.formulaVersion].filter(Boolean).join(' · ')}</span>
                {smp.sampleKind && <span className="fb-scard-m">{smp.sampleKind}</span>}
                <span className="fb-scard-m">{[smp.sampleBatchCode, smp.dateIssued && `issued ${smp.dateIssued}`].filter(Boolean).join(' · ') || 'No batch recorded'}</span>
                <span className="fb-scard-f">
                  <span>{mine.length} {mine.length === 1 ? 'tester' : 'testers'}</span>
                  <span>
                    Overall <b>{overallAvg}</b>
                  </span>
                  {rec !== null && <span>{rec}% rec.</span>}
                  {slip > 0 && <span className="c-tag c-tag-bad">{slip} slip</span>}
                </span>
              </button>
            );
          })}
          <Button icon={<PlusOutlined />} onClick={() => openSampleEditor('new')} block>
            Add sample
          </Button>
        </aside>

        <div className="fb-main">
          <div className="c-card fb-strip-card">
            <div className="fb-strip-head">
              <div className="fb-strip-title">
                {[current.sampleCode ?? 'Sample ' + (Math.max(0, samples.findIndex((x) => x.id === current.id)) + 1), current.formulaVersion].filter(Boolean).join(' · ')}
                <span className="fb-strip-sub">Sample under evaluation</span>
              </div>
              <div className="fb-strip-actions">
                <Button onClick={() => openSampleEditor(current.id)}>Edit sample</Button>
                {samples.some((x) => x.id === current.id) && (
                  <Popconfirm
                    title="Delete this sample?"
                    okText="Delete"
                    okButtonProps={{ danger: true }}
                    disabled={n > 0}
                    onConfirm={() => void deleteSample()}
                  >
                    <Tooltip title={n > 0 ? `Delete its ${n} feedback ${n === 1 ? 'entry' : 'entries'} first` : undefined}>
                      <span>
                        <Button danger disabled={n > 0}>
                          Delete sample
                        </Button>
                      </span>
                    </Tooltip>
                  </Popconfirm>
                )}
              </div>
            </div>
            <dl className="fb-strip-grid">
              {(
                [
                  ['Product / SKU', project.identity.productSku, true],
                  ['Product family', current.productFamily],
                  ['Sample kind', current.sampleKind],
                  ['Sample / batch code', current.sampleBatchCode],
                  ['Formula version', current.formulaVersion],
                  ['Preparation', current.preparation],
                  ['Study / protocol link', current.studyProtocolLink],
                  ['Development iteration', current.iterationId],
                  ['Development stage', current.developmentStage],
                  ['Date samples issued', current.dateIssued],
                  ['Linked change', current.linkedChangeId || (current.changeNotApplicable ? 'None applies' : undefined)],
                  ['Change context', current.changeContext],
                  ['Approval route', current.studyRoute ? `${current.studyRoute}${current.studyRouteConfirmedBy ? ` · confirmed by ${current.studyRouteConfirmedBy}` : ' · not confirmed'}` : undefined],
                  ['Panel coordinator', current.panelCoordinator],
                ] as const
              ).map(([label, value, wide]) => (
                <div key={label} className={wide ? 'fb-strip-cell fb-strip-wide' : 'fb-strip-cell'}>
                  <dt>{label}</dt>
                  <dd className={value ? undefined : 'fb-strip-empty'}>{value || '—'}</dd>
                </div>
              ))}
            </dl>
          </div>

      {routeRefusal && samples.some((x) => x.id === current.id) && (
        <Notice tone="warn" title="Approval route not confirmed" action={<Button onClick={() => openSampleEditor(current.id)}>Edit sample</Button>}>
          Panel work follows the applicable human-study / safety approval route before participants use the sample. Confirm it on the sample to record feedback.
        </Notice>
      )}

      {samples.length > 1 && (
        <div className="c-card fb-compare">
          <div className="fb-compare-head">
            <div className="fb-strip-title">
              Compare samples
              <span className="fb-strip-sub">Each sample keeps its own totals; they are never added together.</span>
            </div>
          </div>
          <div className="fb-compare-scroll">
            <table className="fb-compare-table">
              <thead>
                <tr>
                  <th>Sample</th>
                  <th>Testers</th>
                  <th>Texture</th>
                  <th>Fragrance</th>
                  <th>Overall</th>
                  <th>Would recommend</th>
                  <th>Slip risk</th>
                </tr>
              </thead>
              <tbody>
                {summaries.map((sm) => (
                  <tr key={sm.sampleId} aria-selected={sm.sampleId === current.id}>
                    <td>
                      <button type="button" className="fb-link" onClick={() => setSampleId(sm.sampleId)}>
                        {sampleLabel(sm.sampleId)}
                      </button>
                    </td>
                    <td>{sm.testers}</td>
                    <td>{sm.texture === null ? '—' : sm.texture.toFixed(1)}</td>
                    <td>{sm.fragrance === null ? '—' : sm.fragrance.toFixed(1)}</td>
                    <td>{sm.overall === null ? '—' : sm.overall.toFixed(1)}</td>
                    <td>{sm.recommendPct === null ? '—' : `${sm.recommendPct}%`}</td>
                    <td>{sm.slip > 0 ? <span className="c-tag c-tag-bad">{sm.slip}</span> : '0'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {paired.length > 0 && (
            <div className="fb-compare-paired">
              <b>Assessed more than one sample</b>
              {paired.map((p) => (
                <span key={p.tester}>
                  {p.tester}: {p.sampleIds.map(sampleLabel).join(' → ')}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {n === 0 ? (
        <div className="c-card au-empty">
          <MessageOutlined className="au-empty-icon" />
          <div className="au-empty-title">No panel feedback yet</div>
          <p>Each tester scores texture, fragrance and overall 1–5 and answers the slip-risk question.</p>
          <Button type="primary" icon={<PlusOutlined />} disabled={!!routeRefusal} onClick={() => setAdding(true)}>
            Add the first feedback
          </Button>
        </div>
      ) : (
        <>
          <div className="c-card fb-figs">
            <div className="fb-figs-main">
              {(
                [
                  ['Texture', avg('texture'), '/5'],
                  ['Fragrance', avg('fragrance'), '/5'],
                  ['Overall', avg('overall'), '/5'],
                  ['Would recommend', String(recommendRate), '%'],
                ] as const
              ).map(([label, value, suffix]) => (
                <div key={label} className="fb-stat">
                  <div className="fb-stat-label">{label}</div>
                  <div className="fb-stat-value">
                    {value}
                    <span>{suffix}</span>
                  </div>
                </div>
              ))}
            </div>
            {/* The rest of the workbook's "Panel result summary", counted the same way (COUNTIF on each answer). */}
            <div className="fb-figs-more">
              <span>Testers {n}</span>
              <span>Female {entries.filter((e) => e.gender === 'F').length}</span>
              <span>Male {entries.filter((e) => e.gender === 'M').length}</span>
              <span>Too oily: Yes {entries.filter((e) => e.tooOilySlippery === 'Yes').length}</span>
              <span>Borderline {entries.filter((e) => e.tooOilySlippery === 'Borderline').length}</span>
              <span>Would recommend (Yes) {entries.filter((e) => e.wouldRecommend === 'Yes').length}</span>
            </div>
          </div>

          {flagged > 0 && (
            <Notice
              tone="bad"
              title={`${flagged} of ${n} testers flagged it too oily / slippery`}
              action={
                <Button icon={<WarningOutlined />} onClick={() => setFilter('flagged')}>
                  Show flagged
                </Button>
              }
            >
              A slip risk — a safety finding, not a preference. Review these before Gate 08.
            </Notice>
          )}

          <div className="au-toolbar">
            {chips.map(([key, label, count]) => (
              <button key={key} type="button" className="au-chip" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                {label} <b>{count}</b>
              </button>
            ))}
          </div>

          <div className="c-card au-list">
            {visible.length === 0 ? (
              <div className="au-empty">
                <div className="au-empty-title">No entry here</div>
                <Button disabled={false} onClick={() => setFilter('all')}>Show all</Button>
              </div>
            ) : (
              visible.map((e) => (
                <div
                  key={e.id}
                  className="au-row fb-row"
                  role="button"
                  tabIndex={0}
                  aria-selected={openId === e.id}
                  onClick={() => setOpenId(e.id)}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter' || ev.key === ' ') {
                      ev.preventDefault();
                      setOpenId(e.id);
                    }
                  }}
                >
                  <div className="fb-who">
                    <div className="au-name-text">{e.testerName}</div>
                    <div className="au-email">
                      {e.dept} · {e.dateTested}
                      {(orders.get(e.id)?.of ?? 1) > 1 && ` · assessment ${orders.get(e.id)?.order} of ${orders.get(e.id)?.of}`}
                    </div>
                  </div>
                  {scores(e)}
                  <div className="fb-note">
                    {(e.tooOilySlippery !== 'No' || e.wouldRecommend !== 'Yes') && <span className="fb-flags">{flags(e)}</span>}
                    {/* The concern first: it is what the panel exists to surface. */}
                    <span className="fb-comment">{e.concerns || e.bestLiked || '—'}</span>
                  </div>
                  <RightOutlined className="au-chev fb-chev" />
                </div>
              ))
            )}
          </div>
        </>
      )}
        </div>
      </div>

      <Drawer

        closable={{ placement: 'end' }}
        open={!!open}
        onClose={() => setOpenId(null)}
        size={screens.md ? 480 : '100%'}
        mask={!screens.xxl}
        rootClassName="concept-tokens"
        title={
          open && (
            <span className="fb-drawer-title">
              {open.testerName} {flags(open)}
            </span>
          )
        }
        footer={
          open && (
            <div className="fb-drawer-foot">
              <Popconfirm title="Delete this feedback?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => void deleteEntry(open.id)}>
                <Button danger>Delete</Button>
              </Popconfirm>
              {samples.length > 1 && (
                <Button
                  onClick={() => {
                    setReassigning(open.id);
                    setReassignTo(undefined);
                    setReassignReason('');
                  }}
                >
                  Move to another sample
                </Button>
              )}
              <Button type="primary" onClick={() => startEditEntry(open)}>
                Edit
              </Button>
            </div>
          )
        }
      >
        {open && (
          <dl className="fb-dl">
            {(
              [
                ['Tester', `${open.testerName} · ${open.gender}`],
                ['Sample', sampleLabel(open.sampleId)],
                ['Dept / site', open.dept],
                ['Date tested', open.dateTested],
                ...((orders.get(open.id)?.of ?? 1) > 1 ? [['Assessment order', `${orders.get(open.id)?.order} of ${orders.get(open.id)?.of} for this tester`] as const] : []),
                ['Texture', `${open.texture} / 5`],
                ['Fragrance', `${open.fragrance} / 5`],
                ['Overall', `${open.overall} / 5`],
                ['Too oily / slippery?', open.tooOilySlippery === 'Yes' ? 'Yes — slip risk' : open.tooOilySlippery],
                ['Would recommend?', open.wouldRecommend],
                ['Best liked', open.bestLiked || '—'],
                ['Concerns / ideas', open.concerns || '—'],
                ['Follow-up action', open.followUpAction || '—'],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="fb-dl-row">
                <dt>{label}</dt>
                <dd className={label.startsWith('Too oily') && open.tooOilySlippery === 'Yes' ? 'fb-bad' : undefined}>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {open && (open.sampleHistory ?? []).length > 0 && (
          <>
            <div className="fb-form-sec" style={{ marginTop: 16 }}>
              Sample attribution history
              <span>first recorded against {sampleLabel(open.originalSampleId ?? open.sampleId)}</span>
            </div>
            <HistoryTimeline
              items={[...(open.sampleHistory ?? [])].reverse().map((h, i) => ({
                key: `${h.at}-${i}`,
                title: `Moved from ${sampleLabel(h.fromSampleId)} to ${sampleLabel(h.toSampleId)}`,
                meta: `${h.by} · ${h.at.slice(0, 10)}`,
                detail: h.reason,
                tone: 'warn' as const,
              }))}
            />
          </>
        )}
      </Drawer>

      <FormDrawer
        title={editingSample === 'new' ? 'Add sample under evaluation' : 'Sample under evaluation'}
        open={editingSample !== null}
        onOk={() => void onSaveSample()}
        confirmLoading={savingSample}
        onCancel={() => setEditingSample(null)}
        okText="Save"
        width={560}
      >
        <Form form={sampleForm} layout="vertical">
          <div className="fb-form-grid">
            <Form.Item label="Product / SKU" extra="From the project">
              <Input value={project.identity.productSku} disabled />
            </Form.Item>
            <Form.Item name="productFamily" label="Product Family" extra={families.length === 0 ? 'Add the family on the Product Family Register first' : undefined}>
              <Select allowClear showSearch placeholder="Select…" options={asOptions(withCurrent(families, sampleForm.getFieldValue('productFamily')))} />
            </Form.Item>
            <Form.Item name="sampleBatchCode" label="Sample / batch code">
              <Input />
            </Form.Item>
            <Form.Item name="formulaVersion" label="Formula version">
              <Select allowClear showSearch placeholder="Select…" options={asOptions(withCurrent(formulaVersions, sampleForm.getFieldValue('formulaVersion')))} />
            </Form.Item>
            <Form.Item name="developmentStage" label="Development stage">
              <Input />
            </Form.Item>
            <Form.Item name="dateIssued" label="Date samples issued">
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="panelCoordinator" label="Panel coordinator">
              <UserSelect onChange={() => {}} />
            </Form.Item>
            <Form.Item
              name="sampleKind"
              label={<>Sample kind<span className="as-req">&nbsp;*</span></>}
              extra="Later version, simultaneous variant or comparator"
            >
              <Select allowClear placeholder="Select…" options={FEEDBACK_SAMPLE_KINDS.map((o) => ({ value: o, label: o }))} />
            </Form.Item>
            <Form.Item name="studyProtocolLink" label={<>Study / protocol link<span className="as-req">&nbsp;*</span></>}>
              <Input placeholder="Protocol or study reference / link" />
            </Form.Item>
          </div>
          <Form.Item name="preparation" label={<>Preparation<span className="as-req">&nbsp;*</span></>} extra="How the sample was made up or prepared for the panel">
            <Input.TextArea autoSize={{ minRows: 2 }} />
          </Form.Item>

          <div className="fb-form-sec">Change link</div>
          <Form.Item name="linkedChangeId" label="Linked Change ID" extra="Choose the Change Control record this sample relates to">
            <Select allowClear showSearch placeholder="Select…" options={changeIds.map((c) => ({ value: c, label: c }))} />
          </Form.Item>
          {!watchedChange && (
            <>
              <Form.Item name="changeNotApplicable" valuePropName="checked">
                <Checkbox>No Change Control record applies to this sample</Checkbox>
              </Form.Item>
              {watchedNa && (
                <>
                  <Form.Item name="changeContext" label={<>Why no change applies<span className="as-req">&nbsp;*</span></>}>
                    <Input.TextArea autoSize={{ minRows: 2 }} />
                  </Form.Item>
                  {preLock && (
                    <Form.Item name="iterationId" label={<>Development iteration<span className="as-req">&nbsp;*</span></>} extra="The formula is not locked yet: the sample belongs to an iteration">
                      <Select allowClear showSearch placeholder="Select…" options={iterationNos.map((o) => ({ value: o, label: o }))} />
                    </Form.Item>
                  )}
                </>
              )}
            </>
          )}

          <div className="fb-form-sec">Approval route</div>
          <Form.Item name="studyRoute" label="Human-study / safety approval route" extra="The approval this panel work follows before participants use the sample">
            <Input placeholder="e.g. study approval reference" />
          </Form.Item>
          <Form.Item name="studyRouteConfirmed" valuePropName="checked" extra="Recorded in your name; feedback can only be added once it is confirmed">
            <Checkbox>I confirm this route applies and is in place</Checkbox>
          </Form.Item>
        </Form>
      </FormDrawer>

      <FormDrawer
        title={editingEntryId ? 'Edit panel feedback' : 'Add panel feedback'}
        open={adding}
        onOk={() => void onCreate()}
        confirmLoading={creating}
        onCancel={() => {
          setAdding(false);
          setEditingEntryId(null);
          form.resetFields();
        }}
        okText="Save"
        width={620}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ texture: 3, fragrance: 3, overall: 3, tooOilySlippery: 'No', wouldRecommend: 'Yes', gender: 'F' }}
        >
          <div className="fb-form-sec">Tester</div>
          <div className="fb-form-grid">
            <Form.Item name="testerName" label="Tester name" rules={[{ required: true, message: 'Enter the tester’s name' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="gender" label="Gender">
              <Select allowClear placeholder="Select…" options={['F', 'M'].map((o) => ({ value: o, label: o }))} />
            </Form.Item>
            <Form.Item name="dept" label="Dept / site" rules={[{ required: true, message: 'Enter the department or site' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="dateTested" label="Date tested" extra="Defaults to today">
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
          </div>

          <div className="fb-form-sec">
            Scores <span>1 = Poor / unacceptable · 3 = Acceptable · 5 = Excellent</span>
          </div>
          <div className="fb-form-grid fb-form-grid-3">
            <Form.Item name="texture" label="Texture">
              <Rate />
            </Form.Item>
            <Form.Item name="fragrance" label="Fragrance">
              <Rate />
            </Form.Item>
            <Form.Item name="overall" label="Overall">
              <Rate />
            </Form.Item>
          </div>

          <div className="fb-form-sec">Safety and recommendation</div>
          <div className="fb-form-grid">
            <Form.Item
              name="tooOilySlippery"
              label="Too oily / slippery? (SAFETY)"
              extra="A safety question — a slippery film is a slip risk, not a matter of taste."
            >
              <Select allowClear placeholder="Select…" options={FEEDBACK_TOO_OILY_OPTIONS.map((o) => ({ value: o, label: o }))} />
            </Form.Item>
            <Form.Item name="wouldRecommend" label="Would recommend?">
              <Select allowClear placeholder="Select…" options={FEEDBACK_RECOMMEND_OPTIONS.map((o) => ({ value: o, label: o }))} />
            </Form.Item>
          </div>

          <div className="fb-form-sec">Comments</div>
          <Form.Item name="bestLiked" label="Best liked">
            <Input />
          </Form.Item>
          <Form.Item name="concerns" label="Concerns / improvement ideas">
            <Input.TextArea autoSize={{ minRows: 2 }} />
          </Form.Item>
          <Form.Item name="followUpAction" label="Follow-up action">
            <Input.TextArea autoSize={{ minRows: 2 }} />
          </Form.Item>
        </Form>
      </FormDrawer>

      <FormDrawer
        title="Move feedback to another sample"
        open={reassigning !== null}
        onOk={() => void doReassign()}
        confirmLoading={reassignBusy}
        onCancel={() => setReassigning(null)}
        okText="Move"
        width={480}
      >
        <p className="au-desc">A reviewed correction: the entry moves, and its earlier attribution and this reason stay on its history.</p>
        <Form layout="vertical">
          <Form.Item label="Move to" required>
            <Select
              value={reassignTo}
              onChange={setReassignTo}
              placeholder="Select…"
              options={samples.filter((x) => x.id !== current.id).map((x) => ({ value: x.id, label: sampleLabel(x.id) }))}
            />
          </Form.Item>
          <Form.Item label="Reason" required>
            <Input.TextArea autoSize={{ minRows: 2 }} value={reassignReason} onChange={(ev) => setReassignReason(ev.target.value)} />
          </Form.Item>
        </Form>
      </FormDrawer>
    </div>
  );
}
