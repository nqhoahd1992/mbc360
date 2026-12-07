// Thin fetch wrappers for the M3 Phase 1 project endpoints (2026-07-26).
// Same shape as apps/web/src/integrations/cosmetri.ts: relative `/api/...` URLs
// through the Vite proxy (never an absolute origin — see CLAUDE.md).
import type {
  AngleRow,
  NextAction,
  ChangeControlAssessment,
  ScaleUpAssessment,
  ChangeRecord,
  ChecklistItem,
  CostingInputs,
  GateCheck,
  GateRecord,
  ProjectData,
  ProjectIdentity,
  RegisterClosureRole,
  RegisterRow,
  RequirementItem,
  GateEvidenceSnapshot,
  GateSignedContent,
  GateSigningPreview,
  PhaseSignPreview,
  PhaseSignedContent,
  RegisterClosePreview,
  RegisterRowSignPreview,
  GateSignOffRole,
  SignOff,
} from '@mbc360/shared/types';

export interface ProjectListItem {
  id: string;
  productCode: string;
  productSku: string;
  productGroup: string;
  projectLead: string;
  ownerDepartment: string;
  dateOpened: string;
  targetLaunchDate: string;
  markets: string[];
  version: number;
  archivedAt?: string;
  archivedBy?: string;
}

// Every read and every write returns the whole project plus the version the
// next write must echo back, so the caller can replace its cached copy
// wholesale and always holds a fresh version number.
export interface ProjectEnvelope {
  project: ProjectData;
  version: number;
  // Change Control rows for this project (kept in a separate store slice).
  changes: ChangeRecord[];
}

// Thrown for any non-2xx so callers can surface the server's own message
// instead of failing silently (the old store guards just no-op'd, which hid
// rejections from the user).
export class ApiError extends Error {
  readonly status: number;
  readonly body?: unknown;

  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }

  // A stale optimistic-lock write — the caller should reload, not retry blindly.
  get isConflict(): boolean {
    return this.status === 409;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  const text = await res.text();
  const body: unknown = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message =
      (typeof body === 'object' && body !== null && 'message' in body
        ? String((body as { message: unknown }).message)
        : null) ?? `Request failed (${res.status})`;
    throw new ApiError(res.status, message, body);
  }
  return body as T;
}

// One key per user INTENT, reused across retries of that same intent — that is
// what makes a double-clicked Save or a retried network call replay the first
// response instead of creating a second project / backtrack event.
export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}

export function listProjects(includeArchived = false): Promise<ProjectListItem[]> {
  return request<ProjectListItem[]>(`/projects${includeArchived ? '?includeArchived=1' : ''}`);
}

// Archive is reversible and needs the `project|archive` capability; deleting is
// admin-only and irreversible (it removes the audit trail too).
export function setProjectArchived(id: string, archived: boolean): Promise<ProjectEnvelope> {
  return request<ProjectEnvelope>(
    `/projects/${encodeURIComponent(id)}/${archived ? 'archive' : 'restore'}`,
    { method: 'POST' },
  );
}

// Stop is final (SW-31): Lead or admin, only while a Critical gap stands. The server writes the grounds.
export function stopProject(id: string, comment: string): Promise<ProjectEnvelope> {
  return request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/stop`, {
    method: 'POST',
    body: JSON.stringify({ comment }),
  });
}

export function getProject(id: string): Promise<ProjectEnvelope> {
  return request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}`);
}

export function createProject(
  identity: ProjectIdentity,
  idempotencyKey: string,
): Promise<ProjectEnvelope> {
  return request<ProjectEnvelope>('/projects', {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({
      // Blank = the server gives the next MBc-<year>-<sequence> (shared/utils/projectId.ts).
      id: identity.id,
      productCode: identity.productCode,
      projectLead: identity.projectLead,
      productGroup: identity.productGroup,
      brandCustomer: identity.brandCustomer,
      dateOpened: identity.dateOpened,
      targetLaunchDate: identity.targetLaunchDate,
      productSku: identity.productSku,
      ownerDepartment: identity.ownerDepartment,
      markets: identity.markets,
      reviewers: identity.reviewers,
    }),
  });
}

export function deleteProject(id: string): Promise<{ ok: true }> {
  return request<{ ok: true }>(`/projects/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function updateGate(
  id: string,
  gateId: string,
  patch: Partial<GateRecord>,
  expectedVersion: number,
): Promise<ProjectEnvelope> {
  return request<ProjectEnvelope>(
    `/projects/${encodeURIComponent(id)}/gates/${encodeURIComponent(gateId)}`,
    { method: 'PUT', body: JSON.stringify({ ...patch, expectedVersion }) },
  );
}

export function updateGates(
  id: string,
  gates: GateRecord[],
  expectedVersion: number,
): Promise<ProjectEnvelope> {
  return request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/gates`, {
    method: 'PUT',
    body: JSON.stringify({ gates, expectedVersion }),
  });
}

export function backtrackGate(
  id: string,
  body: { fromGateId: string; toGateId: string; reason: string; initiatedBy?: string },
  expectedVersion: number,
  idempotencyKey: string,
): Promise<ProjectEnvelope> {
  return request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/backtrack`, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ ...body, expectedVersion }),
  });
}

// --- M3 Phase 2-6 section writes -------------------------------------------
// One helper per store bulk action. All of them send `expectedVersion` and get
// the whole project back, so the caller replaces its cached copy and always
// holds a fresh version — identical to the Phase 1 endpoints.
const put = (id: string, path: string, body: object, expectedVersion: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/${path}`, {
    method: 'PUT',
    body: JSON.stringify({ ...body, expectedVersion }),
  });

export const setChecklistSection = (id: string, section: string, items: ChecklistItem[], v: number) =>
  put(id, `checklists/${encodeURIComponent(section)}`, { items }, v);

export const setRequirementSection = (id: string, section: string, items: RequirementItem[], v: number) =>
  put(id, `requirements/${encodeURIComponent(section)}`, { items }, v);

export const setGateChecks = (
  id: string,
  updates: { gate: string; check: string; market?: string; patch: Partial<GateCheck> }[],
  v: number,
) => put(id, 'gate-checks', { updates }, v);

export const setAngles = (id: string, phase: number, angles: AngleRow[], v: number) =>
  put(id, `phases/${phase}/angles`, { angles }, v);

// D1: three separate acts, not one field write. Assigning is the Lead's;
// signing and withdrawing belong to the assigned signer alone.
export const setSignOffAssignees = (
  id: string,
  phase: number,
  assignments: { role: SignOff['role']; userId?: string | null }[],
  v: number,
) => put(id, `phases/${phase}/sign-off-assignees`, { assignments }, v);

// Step-up (2026-08-21): optional "attach my saved signature" flow, gated by an
// authenticator code bound to this exact project/phase/role act. Absent
// `attachSignature`, signSignOff below behaves exactly as before this feature
// existed. One step, not two: a code read off the signer's authenticator app is
// exchanged for the short-lived proof token signSignOff requires. There is
// nothing to "request" — the app is already generating codes.
// What the signer reads before signing a phase: everything the phase page shows for it, and the hash
// the signature is bound to (same idea as previewGateSignOff).
export const previewPhaseSignOff = (id: string, phase: number): Promise<PhaseSignPreview> =>
  request(`/projects/${encodeURIComponent(id)}/phases/${phase}/sign-offs/preview`);

// The content a phase signature attested to, as it was when signed (also for one since withdrawn).
export const getPhaseSignedContent = (id: string, phase: number, role: string, signedAt: string): Promise<PhaseSignedContent> =>
  request(
    `/projects/${encodeURIComponent(id)}/phases/${phase}/sign-offs/content?role=${encodeURIComponent(role)}&signedAt=${encodeURIComponent(signedAt)}`,
  );

export const verifySignOffStepUp = (
  id: string,
  phase: number,
  role: SignOff['role'],
  code: string,
  expectedHash: string,
): Promise<{ stepUpToken: string }> =>
  request(`/projects/${encodeURIComponent(id)}/phases/${phase}/sign-offs/step-up`, {
    method: 'POST',
    body: JSON.stringify({ role, code, expectedHash }),
  });

export const signSignOff = (
  id: string,
  phase: number,
  role: SignOff['role'],
  // The step-up token is required: a sign-off always attaches the signer's
  // saved signature (project owner, 2026-08-22). The hash is what the signer
  // was shown in the preview (2026-10-10).
  input: { decision?: string; comments?: string; stepUpToken: string; expectedHash: string },
) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/phases/${phase}/sign-offs/sign`, {
    method: 'POST',
    body: JSON.stringify({ role, ...input }),
  });

export const withdrawSignOff = (
  id: string,
  phase: number,
  role: SignOff['role'],
  reason: string,
) =>
  request<ProjectEnvelope>(
    `/projects/${encodeURIComponent(id)}/phases/${phase}/sign-offs/withdraw`,
    { method: 'POST', body: JSON.stringify({ role, reason }) },
  );

// Round 4 questions 2 and 13 — the per-market post-market records.
export const setPostLaunchReviews = (id: string, reviews: ProjectData['postLaunchReviews'], v: number) =>
  put(id, 'post-launch-reviews', { reviews }, v);

export const setSupersessionDecision = (
  id: string,
  decision: ProjectData['supersessionDecisions'][number],
  expectedVersion: number,
) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/supersession`, {
    method: 'POST',
    body: JSON.stringify({ decision, expectedVersion }),
  });

// Round 5 question 5(a): a function confirms one fact, Quality coordinates the market, the final approver confirms the transition.
export const confirmSupersessionFact = (id: string, input: { version: string; market: string; factKey: string }, expectedVersion: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/supersession/confirm-fact`, {
    method: 'POST',
    body: JSON.stringify({ ...input, expectedVersion }),
  });
export const coordinateSupersession = (id: string, input: { version: string; market: string }, expectedVersion: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/supersession/coordinate`, {
    method: 'POST',
    body: JSON.stringify({ ...input, expectedVersion }),
  });
export const approveSupersession = (id: string, input: { version: string; market: string }, expectedVersion: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/supersession/approve`, {
    method: 'POST',
    body: JSON.stringify({ ...input, expectedVersion }),
  });

// Per-gate sign-off (Round 4 questions 18 and 29). Same four acts as the phase
// block above; the market is present only at Gates 10-12.
export const setGateSignOffAssignees = (
  id: string,
  gateId: string,
  market: string | undefined,
  assignments: { role: GateSignOffRole; userId?: string | null }[],
  v: number,
) => put(id, `gates/${gateId}/sign-off-assignees`, { market, assignments }, v);

// Critical gates: the Lead names who represents the independent function and which signature they give (userId null clears it).
export const setGateRepresentative = (
  id: string,
  gateId: string,
  market: string | undefined,
  input: { userId: string | null; slot?: GateSignOffRole; function?: string },
  v: number,
) => put(id, `gates/${gateId}/sign-off-representative`, { market, ...input }, v);

// What the signer reads before signing, and the hash their signature is bound to.
export const previewGateSignOff = (
  id: string,
  gateId: string,
  market: string | undefined,
): Promise<GateSigningPreview> =>
  request(
    `/projects/${encodeURIComponent(id)}/gates/${gateId}/sign-offs/preview${
      market ? `?market=${encodeURIComponent(market)}` : ''
    }`,
  );

// The content a gate signature attested to, as it was when signed (also for one since withdrawn).
export const getGateSignedContent = (
  id: string,
  gateId: string,
  role: string,
  signedAt: string,
  market?: string,
): Promise<GateSignedContent> =>
  request(
    `/projects/${encodeURIComponent(id)}/gates/${gateId}/sign-offs/content?role=${encodeURIComponent(role)}&signedAt=${encodeURIComponent(signedAt)}${
      market ? `&market=${encodeURIComponent(market)}` : ''
    }`,
  );

export const verifyGateSignOffStepUp = (
  id: string,
  gateId: string,
  market: string | undefined,
  role: GateSignOffRole,
  code: string,
  expectedHash: string,
): Promise<{ stepUpToken: string }> =>
  request(`/projects/${encodeURIComponent(id)}/gates/${gateId}/sign-offs/step-up`, {
    method: 'POST',
    body: JSON.stringify({ market, role, code, expectedHash }),
  });

// No expectedVersion: signing is guarded by the content hash of what was shown, so other people may
// keep working on the project while the signer reads.
export const signGateSignOff = (
  id: string,
  gateId: string,
  market: string | undefined,
  role: GateSignOffRole,
  input: {
    decision?: string;
    comment?: string;
    stepUpToken: string;
    expectedHash: string;
    seen: { snapshot: GateEvidenceSnapshot; previewedAt: string };
  },
) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/gates/${gateId}/sign-offs/sign`, {
    method: 'POST',
    body: JSON.stringify({ market, role, ...input }),
  });

export const withdrawGateSignOff = (
  id: string,
  gateId: string,
  market: string | undefined,
  role: GateSignOffRole,
  reason: string,
  expectedVersion: number,
) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/gates/${gateId}/sign-offs/withdraw`, {
    method: 'POST',
    body: JSON.stringify({ market, role, reason, expectedVersion }),
  });

// Register-row signatures (2026-08-26). A `signature` column (first use: the
// Formulation Change Register's NP approval) is never written by the bulk
// register save — signing is an act, so it has its own three calls, mirroring
// the phase sign-off exactly.
// What the signer reads before signing a signature cell: the row as it is now, and the hash the
// signature is bound to (same idea as previewGateSignOff and previewRegisterClose).
export const previewRegisterRowSignature = (
  id: string,
  registerKey: string,
  rowIndex: number,
  column: string,
): Promise<RegisterRowSignPreview> =>
  request(
    `/projects/${encodeURIComponent(id)}/registers/${encodeURIComponent(registerKey)}/rows/${rowIndex}/signature/preview?column=${encodeURIComponent(column)}`,
  );

export const verifyRegisterSignatureStepUp = (
  id: string,
  registerKey: string,
  rowIndex: number,
  column: string,
  code: string,
  expectedHash: string,
): Promise<{ stepUpToken: string }> =>
  request(
    `/projects/${encodeURIComponent(id)}/registers/${encodeURIComponent(registerKey)}/rows/${rowIndex}/signature/step-up`,
    { method: 'POST', body: JSON.stringify({ column, code, expectedHash }) },
  );

export const signRegisterRow = (
  id: string,
  registerKey: string,
  rowIndex: number,
  column: string,
  stepUpToken: string,
  expectedHash: string,
) =>
  request<ProjectEnvelope>(
    `/projects/${encodeURIComponent(id)}/registers/${encodeURIComponent(registerKey)}/rows/${rowIndex}/signature/sign`,
    { method: 'POST', body: JSON.stringify({ column, stepUpToken, expectedHash }) },
  );

export const withdrawRegisterRowSignature = (
  id: string,
  registerKey: string,
  rowIndex: number,
  column: string,
  reason: string,
  expectedVersion: number,
) =>
  request<ProjectEnvelope>(
    `/projects/${encodeURIComponent(id)}/registers/${encodeURIComponent(registerKey)}/rows/${rowIndex}/signature/withdraw`,
    { method: 'POST', body: JSON.stringify({ column, reason, expectedVersion }) },
  );

// Register closing (2026-08-27). Two signatures (Review owner + Co-sign) make
// a register read-only independently of its gate — same three-call shape as
// the phase sign-off and register-row signature above, targeting the whole
// register + a role instead of one row + column. No separate nomination call
// exists: the signer for each role is derived server-side (and mirrored
// client-side via registerClosureSignerRole in @mbc360/shared/config/reviewers)
// straight from the register's own reviewOwner spec.
// What the closer reads before signing: the register's rows as they are now, and the hash the
// signature is bound to (same idea as previewGateSignOff).
export const previewRegisterClose = (id: string, registerKey: string, gateId: string): Promise<RegisterClosePreview> =>
  request(
    `/projects/${encodeURIComponent(id)}/registers/${encodeURIComponent(registerKey)}/close/preview?gateId=${encodeURIComponent(gateId)}`,
  );

export const verifyRegisterCloseStepUp = (
  id: string,
  registerKey: string,
  gateId: string,
  role: RegisterClosureRole,
  code: string,
  expectedHash: string,
): Promise<{ stepUpToken: string }> =>
  request(`/projects/${encodeURIComponent(id)}/registers/${encodeURIComponent(registerKey)}/close/step-up`, {
    method: 'POST',
    body: JSON.stringify({ gateId, role, code, expectedHash }),
  });

export const signRegisterClose = (
  id: string,
  registerKey: string,
  gateId: string,
  role: RegisterClosureRole,
  stepUpToken: string,
  expectedHash: string,
) =>
  request<ProjectEnvelope>(
    `/projects/${encodeURIComponent(id)}/registers/${encodeURIComponent(registerKey)}/close/sign`,
    { method: 'POST', body: JSON.stringify({ gateId, role, stepUpToken, expectedHash }) },
  );

// The project's Lead nominates who signs each role of a page that carries the workbook's own sign-off block.
export const assignRegisterClosureSigner = (
  id: string,
  registerKey: string,
  gateId: string,
  assignments: { role: string; userId: string | null }[],
  v: number,
) => put(id, `registers/${encodeURIComponent(registerKey)}/close/signers`, { gateId, assignments }, v);

export const withdrawRegisterClose = (
  id: string,
  registerKey: string,
  gateId: string,
  role: RegisterClosureRole,
  reason: string,
  expectedVersion: number,
) =>
  request<ProjectEnvelope>(
    `/projects/${encodeURIComponent(id)}/registers/${encodeURIComponent(registerKey)}/close/withdraw`,
    { method: 'POST', body: JSON.stringify({ gateId, role, reason, expectedVersion }) },
  );

export const setEvidenceSummary = (id: string, phase: number, value: string, v: number) =>
  put(id, `phases/${phase}/evidence-summary`, { value }, v);

export const setPhaseKeyLinks = (id: string, phase: number, links: Record<string, string>, v: number) =>
  put(id, `phases/${phase}/key-links`, { links }, v);

// Round 5 question 27: decide marked pre-work entries, from an explicit list.
export const reviewPreWork = (id: string, phase: number, entries: { id: string; decision: string; note?: string }[], expectedVersion: number) =>
  request<ProjectEnvelope>(
    `/projects/${encodeURIComponent(id)}/phases/${phase}/pre-work/review`,
    { method: 'POST', body: JSON.stringify({ entries, expectedVersion }) },
  );

export const setFunctionAssignees = (id: string, assignments: { roleKey: string; userId: string | null }[], v: number) =>
  put(id, 'function-assignees', { assignments }, v);

export const acknowledgeReadinessItem = (id: string, gateId: string, itemId: string, functionKey: string, confirmClear: boolean, expectedVersion: number) =>
  request<ProjectEnvelope>(
    `/projects/${encodeURIComponent(id)}/readiness-acknowledgements`,
    { method: 'POST', body: JSON.stringify({ gateId, itemId, functionKey, confirmClear, expectedVersion }) },
  );

export const withdrawReadinessAcknowledgement = (id: string, gateId: string, itemId: string, functionKey: string, expectedVersion: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/readiness-acknowledgements/withdraw`, {
    method: 'POST',
    body: JSON.stringify({ gateId, itemId, functionKey, expectedVersion }),
  });

export const concludeImpactAssessment = (
  id: string,
  assessmentId: string,
  input: { functionKey: string; conclusion: string; rationale: string; linkedChangeId?: string; affects?: string[] },
  expectedVersion: number,
) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/impact-assessments/${encodeURIComponent(assessmentId)}/conclude`, {
    method: 'POST',
    body: JSON.stringify({ ...input, expectedVersion }),
  });

// Round 5 question 6(b): a qualified function confirms a proposed Critical change is critical on this project.
export const confirmImpactCriticality = (id: string, assessmentId: string, input: { functionKey: string }, expectedVersion: number) =>
  request<ProjectEnvelope>(
    `/projects/${encodeURIComponent(id)}/impact-assessments/${encodeURIComponent(assessmentId)}/confirm-criticality`,
    { method: 'POST', body: JSON.stringify({ ...input, expectedVersion }) },
  );

export const setScaleUpAssessments = (id: string, entries: ScaleUpAssessment[], v: number) =>
  put(id, 'scale-up-assessments', { entries }, v);

export const setChangeControlAssessments = (id: string, entries: ChangeControlAssessment[], v: number) =>
  put(id, 'change-control-assessments', { entries }, v);

export const setRegisterRows = (id: string, registerKey: string, rows: RegisterRow[], v: number) =>
  put(id, `registers/${encodeURIComponent(registerKey)}`, { rows }, v);

export const setEvidenceItems = (id: string, items: ProjectData['evidence'], v: number) =>
  put(id, 'evidence', { items }, v);

export const setBom = (id: string, lines: ProjectData['bom'], v: number) => put(id, 'bom', { lines }, v);
// The server reads the Cosmetri formula itself and writes the lines — a client
// cannot mark a line "from Cosmetri" (SME rule audit A1).
export const importCosmetriBom = (id: string, formulaId: number, expectedVersion: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/bom/import-cosmetri`, {
    method: 'POST',
    body: JSON.stringify({ formulaId, expectedVersion }),
  });

export const setPackagingBom = (id: string, lines: ProjectData['packagingBom'], v: number) =>
  put(id, 'packaging-bom', { lines }, v);

export const setFormulaProperties = (id: string, patch: ProjectData['formulaProperties'], v: number) =>
  put(id, 'formula-properties', { patch }, v);

export const setAssessments = (id: string, patch: ProjectData['assessments'], v: number) =>
  put(id, 'assessments', { patch }, v);

export const setCosting = (id: string, patch: Partial<CostingInputs>, v: number) =>
  put(id, 'costing', { patch }, v);

// Only the Gate 1 opportunity fields are writable — see setIdentity in the API.
export const setIdentity = (id: string, patch: Partial<ProjectData['identity']>, v: number) =>
  put(id, 'identity', { patch }, v);

// Countries / Markets (Round 4 question 24). Not part of `setIdentity`: it adds
// and removes MarketTrack rows, so it is its own endpoint.
export const setMarkets = (id: string, markets: string[], v: number) => put(id, 'markets', { markets }, v);

export const setNextActions = (
  id: string,
  gateIds: string[],
  actions: ProjectData['nextActions'],
  v: number,
) => put(id, 'next-actions', { gateIds, actions }, v);

export const setMarketTracks = (id: string, tracks: ProjectData['marketTracks'], v: number) =>
  put(id, 'market-tracks', { tracks }, v);

// Round 5 question 19(a): the closure of a withdrawn market's Gate 12 obligations — set, then confirmed.
export const setWithdrawalClosure = (id: string, market: string, criteria: string, until: string, v: number) =>
  put(id, `markets/${encodeURIComponent(market)}/withdrawal-closure`, { criteria, until }, v);
export const confirmWithdrawalClosure = (id: string, market: string, expectedVersion: number) =>
  request<ProjectEnvelope>(
    `/projects/${encodeURIComponent(id)}/markets/${encodeURIComponent(market)}/withdrawal-closure/confirm`,
    { method: 'POST', body: JSON.stringify({ expectedVersion }) },
  );

// Round 5 question 25: a draft PIF revision, its status, and the suspension of an approval.
const post = (id: string, path: string, body: Record<string, unknown>, v: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/${path}`, { method: 'POST', body: JSON.stringify({ ...body, expectedVersion: v }) });
export const openPifRevision = (id: string, market: string, body: { formulaVersion?: string; changeId: string; reason: string }, v: number) =>
  post(id, `markets/${encodeURIComponent(market)}/pif-revisions`, body, v);
export const setPifRevisionStatus = (id: string, revisionId: string, body: { status: string; evidenceLink?: string }, v: number) =>
  post(id, `pif-revisions/${encodeURIComponent(revisionId)}/status`, body, v);
export const suspendMarketApproval = (id: string, market: string, body: { formulaVersion?: string; reason: string }, v: number) =>
  post(id, `markets/${encodeURIComponent(market)}/suspend-approval`, body, v);

export const setStudyApprovals = (id: string, approvals: ProjectData['studyApprovals'], v: number) =>
  put(id, 'study-approvals', { approvals }, v);

export const setCapa = (id: string, records: ProjectData['capa'], v: number) =>
  put(id, 'capa', { records }, v);

export const setFeedback = (id: string, entries: ProjectData['feedback'], samples: ProjectData['feedbackSamples'], v: number) =>
  put(id, 'feedback', { entries, samples }, v);

export const reassignFeedback = (id: string, entryId: string, body: { sampleId: string; reason: string }, v: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/feedback/${encodeURIComponent(entryId)}/reassign`, {
    method: 'POST',
    body: JSON.stringify({ ...body, expectedVersion: v }),
  });

export const setChanges = (id: string, records: ChangeRecord[], v: number) =>
  put(id, 'changes', { records }, v);

export const reopenChange = (id: string, changeId: string, reason: string, v: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/changes/${encodeURIComponent(changeId)}/reopen`, {
    method: 'POST',
    body: JSON.stringify({ reason, expectedVersion: v }),
  });

export const assessChangeArea = (id: string, changeId: string, body: { area: string; outcome: string; note: string }, v: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/changes/${encodeURIComponent(changeId)}/area-assessments`, {
    method: 'POST',
    body: JSON.stringify({ ...body, expectedVersion: v }),
  });

export const recordEvidenceRedo = (id: string, changeId: string, items: { key: string; decision: 'Redo' | 'Reuse'; reason?: string }[], v: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/changes/${encodeURIComponent(changeId)}/evidence-redo`, {
    method: 'POST',
    body: JSON.stringify({ items, expectedVersion: v }),
  });

export const confirmEvidenceRedone = (id: string, changeId: string, key: string, v: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/changes/${encodeURIComponent(changeId)}/evidence-redo/${encodeURIComponent(key)}/redone`, {
    method: 'POST',
    body: JSON.stringify({ expectedVersion: v }),
  });

export const resolveGap = (id: string, gateId: string, v: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/gates/${encodeURIComponent(gateId)}/gap/resolve`, {
    method: 'POST',
    body: JSON.stringify({ expectedVersion: v }),
  });

// Round 5 question 36: an authorised review of a change to a condition a passed gate accepted.
export const reviewAcceptedCondition = (
  id: string,
  actionId: string,
  body: { kind: string; outcome?: string; rationale?: string; impact?: string; competenceConfirmed?: boolean; patch?: Partial<NextAction> },
  v: number,
) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/next-actions/${encodeURIComponent(actionId)}/condition-review`, {
    method: 'POST',
    body: JSON.stringify({ ...body, expectedVersion: v }),
  });

export const triageChange = (
  id: string,
  changeId: string,
  body: { outcome: string; confirmedGates: string[]; confirmedMarkets?: string[]; reason: string; retrospectiveReview?: string },
  v: number,
) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/changes/${encodeURIComponent(changeId)}/triage`, {
    method: 'POST',
    body: JSON.stringify({ ...body, expectedVersion: v }),
  });

// Round 5 question 23(c): proposing a version changes nothing; a different authorised reviewer confirms it.
export const confirmFormulaVersionProposal = (id: string, expectedVersion: number, idempotencyKey: string) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/formula-versions/proposal/confirm`, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ expectedVersion }),
  });

export const withdrawFormulaVersionProposal = (id: string, expectedVersion: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/formula-versions/proposal/withdraw`, {
    method: 'POST',
    body: JSON.stringify({ expectedVersion }),
  });

export function proposeFormulaVersion(
  id: string,
  input: {
    version: string;
    changeType: 'Major' | 'Minor';
    reason?: string;
    majorCriteria?: string[];
    documentationOnly?: boolean;
    confirmNoRelease?: boolean;
    changeId?: string;
  },
  expectedVersion: number,
  idempotencyKey: string,
): Promise<ProjectEnvelope> {
  return request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/formula-versions`, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ ...input, expectedVersion }),
  });
}

// Round 5 question 12: Regulatory's impact assessment of a market added after Gate 1.
export const assessMarketAddition = (
  id: string,
  market: string,
  body: {
    differences: string[];
    noDifference: boolean;
    extraGates: string[];
    affectedMarkets: string[];
    inputFrom: string[];
    conclusion?: string;
    equivalenceConclusion?: string;
    evidenceLink?: string;
    revisionReason?: string;
  },
  v: number,
) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/markets/${encodeURIComponent(market)}/addition-assessment`, {
    method: 'POST',
    body: JSON.stringify({ ...body, expectedVersion: v }),
  });

// Round 5 question 14: the relevant reviewer acknowledges a row's N/A rationale on a critical item.
export const acknowledgeRequirementNa = (id: string, section: string, body: { requirement: string; market?: string; functionKey: string }, v: number) =>
  request<ProjectEnvelope>(`/projects/${encodeURIComponent(id)}/requirements/${encodeURIComponent(section)}/na-acknowledgement`, {
    method: 'POST',
    body: JSON.stringify({ ...body, expectedVersion: v }),
  });
