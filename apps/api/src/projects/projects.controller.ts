import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { GATE_DECISIONS, STAGE_STATUSES } from '@mbc360/shared/config/gates';
import { REVIEW_ROLE_KEYS, REVIEW_ROLES } from '@mbc360/shared/config/reviewers';
import type {
  AngleRow,
  ChangeControlAssessment,
  ScaleUpAssessment,
  ChangeRecord,
  ChecklistItem,
  GateCheck,
  GateRecord,
  GateEvidenceSnapshot,
  GateSignOffRole,
  ProjectData,
  RegisterClosureSignOff,
  RegisterRow,
  RequirementItem,
  SignOff,
} from '@mbc360/shared/types';
import { CurrentUser } from '../auth/current-user.decorator';
import type { SessionUser } from '../auth/session-user';
import { IdempotencyService } from './idempotency.service';
import { ProjectsService, type ProjectEnvelope, type ProjectListItem } from './projects.service';
import type { NewProjectReviewer } from './project-scaffold';

// M3 Phase 1 endpoints. SessionAuthGuard is global, so every route here already
// requires a signed-in user and `@CurrentUser()` is the audited actor — the
// client can no longer pass its own "changed by" name (it used to).
interface CreateProjectBody {
  id: string;
  productCode?: string;
  projectLead: string;
  productGroup: string;
  brandCustomer: string;
  dateOpened?: string;
  targetLaunchDate: string;
  productSku?: string;
  ownerDepartment: string;
  markets?: string[];
  reviewers?: Record<string, string> | NewProjectReviewer[];
}

interface GatePatchBody extends Partial<GateRecord> {
  expectedVersion: number;
}

interface GatesBulkBody {
  gates: (Partial<GateRecord> & { gateId: string })[];
  expectedVersion: number;
}

interface BacktrackBody {
  fromGateId: string;
  toGateId: string;
  reason: string;
  initiatedBy?: string;
  expectedVersion: number;
}

// Dropdown-valued fields are validated against the shared lists rather than DB
// enums (the project's stated convention), so a client cannot write a status or
// decision the UI could never produce.
function validateGatePatch(patch: Partial<GateRecord>): void {
  if (patch.status !== undefined && !STAGE_STATUSES.includes(patch.status)) {
    throw new BadRequestException(`Unknown stage status "${patch.status}"`);
  }
  if (
    patch.decision !== undefined &&
    patch.decision !== null &&
    !GATE_DECISIONS.includes(patch.decision)
  ) {
    throw new BadRequestException(`Unknown gate decision "${patch.decision}"`);
  }
}

// The frontend stores reviewers as roleKey -> displayName; accept that shape as
// well as the richer array so POST /projects works straight from the existing
// Create New Project form without changing it.
function normaliseReviewers(
  input: CreateProjectBody['reviewers'],
): NewProjectReviewer[] | undefined {
  if (!input) return undefined;
  if (Array.isArray(input)) return input;
  return Object.entries(input)
    .filter(([roleKey, name]) => REVIEW_ROLE_KEYS.includes(roleKey) && !!name?.trim())
    .map(([roleKey, name]) => ({ roleKey, name: name.trim() }));
}

@Controller('projects')
export class ProjectsController {
  constructor(
    private readonly projects: ProjectsService,
    private readonly idempotency: IdempotencyService,
  ) {}

  @Get()
  list(@Query('includeArchived') includeArchived?: string): Promise<ProjectListItem[]> {
    return this.projects.list(includeArchived === '1' || includeArchived === 'true');
  }

  @Get(':id')
  get(@Param('id') id: string): Promise<ProjectEnvelope> {
    return this.projects.get(id);
  }

  @Post()
  create(
    @CurrentUser() user: SessionUser,
    @Body() body: CreateProjectBody,
    @Headers('idempotency-key') key: string | undefined,
  ): Promise<ProjectEnvelope> {
    const idempotencyKey = this.idempotency.requireKey(key);
    for (const field of [
      'id',
      'projectLead',
      'ownerDepartment',
      'productGroup',
      'brandCustomer',
    ] as const) {
      if (!body[field]?.trim()) throw new BadRequestException(`${field} is required`);
    }
    if (!body.targetLaunchDate) throw new BadRequestException('targetLaunchDate is required');
    // Every review role — the areas and the functions — is named at creation (project owner, 2026-11-25), so every record has a person
    // responsible.
    const named = new Set((normaliseReviewers(body.reviewers) ?? []).map((r) => r.roleKey));
    const missingRoles = REVIEW_ROLES.filter((r) => !named.has(r.key)).map((r) => r.label);
    if (missingRoles.length > 0) throw new BadRequestException(`These roles need a person: ${missingRoles.join(', ')}`);
    // Countries / Markets is deliberately NOT required here since 2026-08-29.
    // Round 4 question 24: "The Countries / Markets parameter is not mandatory to
    // create the initial project shell, but becomes mandatory before Gate 1
    // passes." Requiring it here is exactly what made the old `sg01-market-user`
    // check decoration — a field the create form guarantees can never block a
    // gate. `identityMarketsRecorded` is where it is enforced now.
    
    return this.projects.create(
      user.id,
      {
        id: body.id.trim(),
        productCode: body.productCode?.trim() || undefined,
        projectLead: body.projectLead.trim(),
        productGroup: body.productGroup?.trim() ?? '',
        brandCustomer: body.brandCustomer?.trim() ?? '',
        dateOpened: body.dateOpened ? new Date(body.dateOpened) : new Date(),
        targetLaunchDate: new Date(body.targetLaunchDate),
        productSku: body.productSku?.trim() ?? '',
        ownerDepartment: body.ownerDepartment.trim(),
        markets: body.markets ?? [],
        reviewers: normaliseReviewers(body.reviewers),
      },
      idempotencyKey,
    );
  }

  // Admin-only (checked in the service). Also removes the project's audit trail.
  @Delete(':id')
  async remove(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<{ ok: true }> {
    await this.projects.remove(user, id);
    return { ok: true };
  }

  // Archive / restore — the reversible alternative to delete, gated by the
  // `project|archive` capability (seeded to Project Owner).
  @Post(':id/archive')
  archive(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<ProjectEnvelope> {
    return this.projects.setArchived(user, id, true);
  }

  @Post(':id/restore')
  restore(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<ProjectEnvelope> {
    return this.projects.setArchived(user, id, false);
  }

  // Stop — the final end of a project (SW-31). Lead or admin; the server decides whether it is allowed.
  @Post(':id/stop')
  stop(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { comment?: string },
  ): Promise<ProjectEnvelope> {
    return this.projects.stopProject(user, id, body?.comment);
  }

  @Post(':id/gates/:gateId/gap/resolve')
  resolveGap(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('gateId') gateId: string,
    @Body() body: { expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.resolveGap(user, id, gateId, body.expectedVersion);
  }

  @Put(':id/gates/:gateId')
  updateGate(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('gateId') gateId: string,
    @Body() body: GatePatchBody,
  ): Promise<ProjectEnvelope> {
    const { expectedVersion, ...patch } = body;
    validateGatePatch(patch);
    return this.projects.updateGate(user, id, gateId, patch, expectedVersion);
  }

  @Put(':id/gates')
  updateGates(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: GatesBulkBody,
  ): Promise<ProjectEnvelope> {
    if (!Array.isArray(body.gates)) throw new BadRequestException('gates must be an array');
    body.gates.forEach(validateGatePatch);
    return this.projects.updateGates(user, id, body.gates, body.expectedVersion);
  }

  // --- M3 Phase 2-6: one route per section, mirroring the store's bulk actions.
  // Every one goes through ProjectsService.mutate, so they all share the
  // transaction, expectedVersion 409, archived-read-only check and audit row.
  @Put(':id/checklists/:section')
  setChecklist(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('section') section: string,
    @Body() body: { items: ChecklistItem[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setChecklistSection(user, id, section, body.items ?? [], body.expectedVersion);
  }

  @Put(':id/requirements/:section')
  setRequirements(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('section') section: string,
    @Body() body: { items: RequirementItem[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setRequirementSection(user, id, section, body.items ?? [], body.expectedVersion);
  }

  // Round 5 question 14: the relevant reviewer acknowledges a row's N/A rationale on a critical item.
  @Post(':id/requirements/:section/na-acknowledgement')
  acknowledgeRequirementNa(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('section') section: string,
    @Body() body: { requirement: string; market?: string; functionKey: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.acknowledgeRequirementNa(user, id, section, body, body.expectedVersion);
  }

  @Put(':id/gate-checks')
  setGateChecks(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { updates: { gate: string; check: string; patch: Partial<GateCheck> }[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setGateChecks(user, id, body.updates ?? [], body.expectedVersion);
  }

  @Put(':id/phases/:phase/angles')
  setAngles(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('phase') phase: string,
    @Body() body: { angles: AngleRow[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setAngles(user, id, Number(phase), body.angles ?? [], body.expectedVersion);
  }

  // D1: sign-off is three routes, not one bulk field write — the project's Lead
  // nominates a signer, only that signer signs, and only the signer withdraws.
  // The role travels in the BODY, not the path: "Prepared by" contains a space.
  @Put(':id/phases/:phase/sign-off-assignees')
  setSignOffAssignees(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('phase') phase: string,
    @Body()
    body: {
      assignments: { role: SignOff['role']; userId?: string | null }[];
      expectedVersion: number;
    },
  ): Promise<ProjectEnvelope> {
    return this.projects.setSignOffAssignees(
      user,
      id,
      Number(phase),
      body.assignments ?? [],
      body.expectedVersion,
    );
  }

  // Step-up (2026-08-21): the optional "attach my saved signature" flow.
  // A code from the signer's authenticator app is exchanged for a short-lived
  // proof token, which `sign` below then requires. One route, not two —
  // unlike the emailed code this replaced, there is nothing to request.
  @Post(':id/phases/:phase/sign-offs/step-up')
  verifySignOffStepUp(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('phase') phase: string,
    @Body() body: { role: SignOff['role']; code: string; expectedHash?: string },
  ) {
    return this.projects.verifySignOffStepUp(user, id, Number(phase), body.role, body.code, body.expectedHash);
  }

  // What the signer reads before signing a phase — read-only, any signed-in user.
  @Get(':id/phases/:phase/sign-offs/preview')
  previewPhaseSignOff(@Param('id') id: string, @Param('phase') phase: string) {
    return this.projects.previewPhaseSignOff(id, Number(phase));
  }

  // The content a phase signature attested to, as it was when signed (also for one since withdrawn).
  @Get(':id/phases/:phase/sign-offs/content')
  signedPhaseContent(
    @Param('id') id: string,
    @Param('phase') phase: string,
    @Query('role') role: string,
    @Query('signedAt') signedAt: string,
  ) {
    return this.projects.signedPhaseContent(id, Number(phase), role, signedAt);
  }

  @Post(':id/phases/:phase/sign-offs/sign')
  signSignOff(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('phase') phase: string,
    @Body()
    body: {
      role: SignOff['role'];
      decision?: string;
      comments?: string;
      stepUpToken?: string;
      expectedHash?: string;
    },
  ): Promise<ProjectEnvelope> {
    return this.projects.signSignOff(
      user,
      id,
      Number(phase),
      body.role,
      {
        decision: body.decision,
        comments: body.comments,
        stepUpToken: body.stepUpToken,
        expectedHash: body.expectedHash,
      },
    );
  }

  @Post(':id/phases/:phase/sign-offs/withdraw')
  withdrawSignOff(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('phase') phase: string,
    @Body() body: { role: SignOff['role']; reason: string },
  ): Promise<ProjectEnvelope> {
    return this.projects.withdrawSignOff(user, id, Number(phase), body.role, body.reason);
  }

  @Put(':id/phases/:phase/evidence-summary')
  setEvidenceSummary(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('phase') phase: string,
    @Body() body: { value: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setEvidenceSummary(user, id, Number(phase), body.value ?? '', body.expectedVersion);
  }

  @Put(':id/phases/:phase/key-links')
  setPhaseKeyLinks(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('phase') phase: string,
    @Body() body: { links: Record<string, string>; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setPhaseKeyLinks(user, id, Number(phase), body.links ?? {}, body.expectedVersion);
  }

  // Who holds each function on the project (Round 5 questions 1(b) and 37(b)); Lead or administrator.
  @Put(':id/function-assignees')
  setFunctionAssignees(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { assignments: { roleKey: string; userId: string | null }[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setFunctionAssignees(user, id, body.assignments, body.expectedVersion);
  }

  // Round 4 question 16 / Round 5 question 1 — the person holding a function acknowledges an auto-generated N/A
  // reason on a critical item, as that function. The wording and the actor are server-side; the client sends only
  // which item and which function.
  @Post(':id/readiness-acknowledgements')
  acknowledgeReadinessItem(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { gateId: string; itemId: string; functionKey: string; confirmClear?: boolean; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    if (!body?.gateId || !body?.itemId || !body?.functionKey) throw new BadRequestException('gateId, itemId and functionKey are required');
    return this.projects.acknowledgeReadinessItem(user, id, body.gateId, body.itemId, body.functionKey, body.confirmClear === true, body.expectedVersion);
  }

  // Take an acknowledgement back; the audit trail keeps who gave it.
  @Post(':id/readiness-acknowledgements/withdraw')
  withdrawReadinessAcknowledgement(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { gateId: string; itemId: string; functionKey: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    if (!body?.gateId || !body?.itemId || !body?.functionKey) throw new BadRequestException('gateId, itemId and functionKey are required');
    return this.projects.withdrawReadinessAcknowledgement(user, id, body.gateId, body.itemId, body.functionKey, body.expectedVersion);
  }

  // Round 5 question 6(b): a qualified function confirms that a proposed Critical change is critical on this project.
  @Post(':id/impact-assessments/:assessmentId/confirm-criticality')
  confirmImpactCriticality(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('assessmentId') assessmentId: string,
    @Body() body: { functionKey: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    if (!body?.functionKey) throw new BadRequestException('functionKey is required');
    return this.projects.confirmImpactCriticality(user, id, assessmentId, { functionKey: body.functionKey }, body.expectedVersion);
  }

  // Round 5 question 1(d): a function holder records what a change to the company lists means for this project.
  @Post(':id/impact-assessments/:assessmentId/conclude')
  concludeImpactAssessment(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('assessmentId') assessmentId: string,
    @Body() body: { functionKey: string; conclusion: string; rationale: string; linkedChangeId?: string; affects?: string[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    if (!body?.functionKey || !body?.conclusion) throw new BadRequestException('functionKey and conclusion are required');
    return this.projects.concludeImpactAssessment(
      user,
      id,
      assessmentId,
      { functionKey: body.functionKey, conclusion: body.conclusion, rationale: body.rationale ?? '', linkedChangeId: body.linkedChangeId },
      body.expectedVersion,
    );
  }

  // Round 5 question 27: decide marked pre-work entries, from an explicit list.
  @Post(':id/phases/:phase/pre-work/review')
  reviewPreWork(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('phase') phase: string,
    @Body() body: { entries?: { id: string; decision: string; note?: string }[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.reviewPreWork(user, id, Number(phase), body, body.expectedVersion);
  }

  @Put(':id/registers/:registerKey')
  setRegisterRows(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('registerKey') registerKey: string,
    @Body() body: { rows: RegisterRow[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setRegisterRows(user, id, registerKey, body.rows ?? [], body.expectedVersion);
  }

  // Register-row signatures (2026-08-26). A `signature` column is never part of
  // the bulk register save above — signing is an act, not a field write, so it
  // gets its own routes exactly like the phase sign-off does.
  @Post(':id/registers/:registerKey/rows/:rowIndex/signature/step-up')
  verifyRegisterSignatureStepUp(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('registerKey') registerKey: string,
    @Param('rowIndex') rowIndex: string,
    @Body() body: { column: string; code: string; expectedHash?: string },
  ) {
    return this.projects.verifyRegisterSignatureStepUp(
      user,
      id,
      registerKey,
      Number(rowIndex),
      body.column,
      body.code,
      body.expectedHash,
    );
  }

  // What the signer reads before signing a signature cell — read-only, any signed-in user.
  @Get(':id/registers/:registerKey/rows/:rowIndex/signature/preview')
  previewRegisterRowSignature(
    @Param('id') id: string,
    @Param('registerKey') registerKey: string,
    @Param('rowIndex') rowIndex: string,
    @Query('column') column: string,
  ) {
    return this.projects.previewRegisterRowSignature(id, registerKey, Number(rowIndex), column ?? '');
  }

  @Post(':id/registers/:registerKey/rows/:rowIndex/signature/sign')
  signRegisterRow(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('registerKey') registerKey: string,
    @Param('rowIndex') rowIndex: string,
    @Body() body: { column: string; stepUpToken: string; expectedHash?: string },
  ): Promise<ProjectEnvelope> {
    return this.projects.signRegisterRow(
      user,
      id,
      registerKey,
      Number(rowIndex),
      body.column,
      body.stepUpToken,
      body.expectedHash,
    );
  }

  @Post(':id/registers/:registerKey/rows/:rowIndex/signature/withdraw')
  withdrawRegisterRowSignature(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('registerKey') registerKey: string,
    @Param('rowIndex') rowIndex: string,
    @Body() body: { column: string; reason: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.withdrawRegisterRowSignature(
      user,
      id,
      registerKey,
      Number(rowIndex),
      body.column,
      body.reason,
      body.expectedVersion,
    );
  }

  // Register closing (2026-08-27). Two signatures (Review owner + Co-sign)
  // make a register read-only independently of its gate — see the guard in
  // setRegisterRows and unclosedRegistersBlocking in gateProgress.ts. Same
  // step-up/sign/withdraw shape as the register-row signature routes above,
  // targeting the whole register + a role instead of one row + column.
  @Post(':id/registers/:registerKey/close/step-up')
  verifyRegisterCloseStepUp(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('registerKey') registerKey: string,
    @Body() body: { gateId?: string; role: RegisterClosureSignOff['role']; code: string; expectedHash?: string },
  ) {
    return this.projects.verifyRegisterCloseStepUp(user, id, registerKey, body.gateId, body.role, body.code, body.expectedHash);
  }

  // What the closer reads before signing — read-only, any signed-in user.
  @Get(':id/registers/:registerKey/close/preview')
  previewRegisterClose(@Param('id') id: string, @Param('registerKey') registerKey: string, @Query('gateId') gateId?: string) {
    return this.projects.previewRegisterClose(id, registerKey, gateId);
  }

  @Post(':id/registers/:registerKey/close/sign')
  signRegisterClose(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('registerKey') registerKey: string,
    @Body() body: { gateId?: string; role: RegisterClosureSignOff['role']; stepUpToken: string; expectedHash?: string },
  ): Promise<ProjectEnvelope> {
    return this.projects.signRegisterClose(user, id, registerKey, body.gateId, body.role, body.stepUpToken, body.expectedHash);
  }

  // The project's Lead nominates who signs each role of a page that carries the workbook's own sign-off block.
  @Put(':id/registers/:registerKey/close/signers')
  assignRegisterClosureSigner(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('registerKey') registerKey: string,
    @Body() body: { gateId?: string; assignments: { role: string; userId?: string | null }[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.assignRegisterClosureSigner(user, id, registerKey, body.gateId, body.assignments ?? [], body.expectedVersion);
  }

  @Post(':id/registers/:registerKey/close/withdraw')
  withdrawRegisterClose(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('registerKey') registerKey: string,
    @Body() body: { gateId?: string; role: RegisterClosureSignOff['role']; reason: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.withdrawRegisterClose(user, id, registerKey, body.gateId, body.role, body.reason, body.expectedVersion);
  }

  @Put(':id/evidence')
  setEvidence(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { items: ProjectData['evidence']; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setEvidenceItems(user, id, body.items ?? [], body.expectedVersion);
  }

  @Put(':id/bom')
  setBom(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { lines: ProjectData['bom']; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setBom(user, id, body.lines ?? [], body.expectedVersion);
  }

  // The only way to create "from Cosmetri" BOM lines — the server reads the
  // formula itself (SME rule audit A1).
  @Post(':id/bom/import-cosmetri')
  importCosmetriBom(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { formulaId: number; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.importCosmetriBom(user, id, Number(body.formulaId), body.expectedVersion);
  }

  @Put(':id/packaging-bom')
  setPackagingBom(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { lines: ProjectData['packagingBom']; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setPackagingBom(user, id, body.lines ?? [], body.expectedVersion);
  }

  @Put(':id/formula-properties')
  setFormulaProperties(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { patch: ProjectData['formulaProperties']; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setFormulaProperties(user, id, body.patch ?? {}, body.expectedVersion);
  }

  // Round 4 questions 8, 9, 11 and 12 (2026-08-24).
  @Put(':id/assessments')
  setAssessments(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { patch: ProjectData['assessments']; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setAssessments(user, id, body.patch ?? {}, body.expectedVersion);
  }

  @Put(':id/costing')
  setCosting(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { patch: Partial<ProjectData['costing']>; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setCosting(user, id, body.patch ?? {}, body.expectedVersion);
  }

  @Put(':id/identity')
  setIdentity(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { patch: Partial<ProjectData['identity']>; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setIdentity(user, id, body.patch ?? {}, body.expectedVersion);
  }

  // Round 4 question 24: Countries / Markets is no longer captured at creation,
  // so it needs a write path of its own. Separate from :id/identity because it is
  // not a scalar patch — it adds and removes MarketTrack rows.
  // Round 4 question 13 — what was done about a post-launch review milestone.
  @Put(':id/post-launch-reviews')
  setPostLaunchReviews(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { reviews: ProjectData['postLaunchReviews']; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setPostLaunchReviews(user, id, body.reviews ?? [], body.expectedVersion);
  }

  // Round 4 question 2 — the per-market supersession decision. A POST because
  // `confirm` makes it an ACT (it stamps who decided and when), not a field write.
  @Post(':id/supersession')
  setSupersessionDecision(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body()
    body: { decision: ProjectData['supersessionDecisions'][number]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    if (!body.decision) throw new BadRequestException('decision is required');
    return this.projects.setSupersessionDecision(user, id, body.decision, body.expectedVersion);
  }

  // Round 5 question 5(a): the three acts that follow the facts — a function confirms a fact, Quality coordinates the market, the
  // authorised final approver confirms the completed transition. Each is an ACT by the signed-in person, never a field write.
  @Post(':id/supersession/confirm-fact')
  confirmSupersessionFact(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { version: string; market: string; factKey: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.confirmSupersessionFact(user, id, body, body.expectedVersion);
  }

  @Post(':id/supersession/coordinate')
  coordinateSupersession(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { version: string; market: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.coordinateSupersession(user, id, body, body.expectedVersion);
  }

  @Post(':id/supersession/approve')
  approveSupersession(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { version: string; market: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.approveSupersession(user, id, body, body.expectedVersion);
  }

  // Per-gate sign-off (Round 4 questions 18 and 29). Same four-route shape as the
  // phase block above, for the same reason: signing is an ACT, not a field write.
  // Both the role and the MARKET travel in the body — "Prepared by" contains a
  // space, and a market name can contain anything.
  // Critical gates: the Lead names who represents the independent function and which signature they give.
  @Put(':id/gates/:gateId/sign-off-representative')
  setGateRepresentative(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('gateId') gateId: string,
    @Body() body: { market?: string; userId?: string | null; slot?: GateSignOffRole; function?: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setGateRepresentative(
      user,
      id,
      gateId,
      body.market?.trim() || undefined,
      { userId: body.userId ?? null, slot: body.slot, function: body.function },
      body.expectedVersion,
    );
  }

  @Put(':id/gates/:gateId/sign-off-assignees')
  setGateSignOffAssignees(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('gateId') gateId: string,
    @Body()
    body: {
      market?: string;
      assignments: { role: GateSignOffRole; userId?: string | null }[];
      expectedVersion: number;
    },
  ): Promise<ProjectEnvelope> {
    const assignees: Partial<Record<GateSignOffRole, string | null>> = {};
    for (const a of body.assignments ?? []) assignees[a.role] = a.userId ?? null;
    return this.projects.setGateSignOffAssignees(
      user,
      id,
      gateId,
      body.market?.trim() || undefined,
      assignees,
      body.expectedVersion,
    );
  }

  @Post(':id/gates/:gateId/sign-offs/step-up')
  verifyGateSignOffStepUp(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('gateId') gateId: string,
    @Body() body: { market?: string; role: GateSignOffRole; code: string; expectedHash: string },
  ) {
    return this.projects.verifyGateSignOffStepUp(
      user,
      id,
      gateId,
      body.market?.trim() || undefined,
      body.role,
      body.code,
      body.expectedHash,
    );
  }

  // What the signer reads before signing, and the hash the signature is bound to.
  @Get(':id/gates/:gateId/sign-offs/preview')
  previewGateSignOff(
    @Param('id') id: string,
    @Param('gateId') gateId: string,
    @Query('market') market?: string,
  ) {
    return this.projects.previewGateSignOff(id, gateId, market?.trim() || undefined);
  }

  // The content a gate signature attested to, kept at signing — readable after the signature is withdrawn.
  @Get(':id/gates/:gateId/sign-offs/content')
  signedGateContent(
    @Param('id') id: string,
    @Param('gateId') gateId: string,
    @Query('role') role: string,
    @Query('signedAt') signedAt: string,
    @Query('market') market?: string,
  ) {
    return this.projects.signedGateContent(id, gateId, market?.trim() || undefined, role, signedAt);
  }

  @Post(':id/gates/:gateId/sign-offs/sign')
  signGateSignOff(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('gateId') gateId: string,
    @Body()
    body: {
      market?: string;
      role: GateSignOffRole;
      decision?: string;
      comment?: string;
      stepUpToken?: string;
      expectedHash?: string;
      seen?: { snapshot?: GateEvidenceSnapshot; previewedAt?: string };
    },
  ): Promise<ProjectEnvelope> {
    return this.projects.signGateSignOff(user, id, gateId, body.market?.trim() || undefined, body.role, {
      decision: body.decision,
      comment: body.comment,
      stepUpToken: body.stepUpToken,
      expectedHash: body.expectedHash,
      seen: body.seen,
    });
  }

  @Post(':id/gates/:gateId/sign-offs/withdraw')
  withdrawGateSignOff(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('gateId') gateId: string,
    @Body() body: { market?: string; role: GateSignOffRole; reason: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.withdrawGateSignOff(
      user,
      id,
      gateId,
      body.market?.trim() || undefined,
      body.role,
      body.reason,
      body.expectedVersion,
    );
  }

  @Put(':id/markets')
  setMarkets(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { markets: string[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    if (!Array.isArray(body.markets)) throw new BadRequestException('markets must be an array');
    return this.projects.setMarkets(user, id, body.markets, body.expectedVersion);
  }

  // Round 5 question 12: Regulatory's impact assessment of a market added after Gate 1.
  @Post(':id/markets/:market/addition-assessment')
  assessMarketAddition(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('market') market: string,
    @Body()
    body: {
      differences?: string[];
      noDifference?: boolean;
      extraGates?: string[];
      affectedMarkets?: string[];
      inputFrom?: string[];
      conclusion?: string;
      equivalenceConclusion?: string;
      evidenceLink?: string;
      revisionReason?: string;
      expectedVersion: number;
    },
  ): Promise<ProjectEnvelope> {
    return this.projects.assessMarketAddition(user, id, market, body, body.expectedVersion);
  }

  // Round 5 question 19(a): set, then confirm, the closure of a withdrawn market's Gate 12 obligations.
  @Put(':id/markets/:market/withdrawal-closure')
  setWithdrawalClosure(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('market') market: string,
    @Body() body: { criteria?: string; until?: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setWithdrawalClosure(user, id, market, body, body.expectedVersion);
  }

  @Post(':id/markets/:market/withdrawal-closure/confirm')
  confirmWithdrawalClosure(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('market') market: string,
    @Body() body: { expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.confirmWithdrawalClosure(user, id, market, body.expectedVersion);
  }

  // Round 5 question 25: a draft PIF revision under a Change Control record, its status, and the suspension of an approval.
  @Post(':id/markets/:market/pif-revisions')
  openPifRevision(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('market') market: string,
    @Body() body: { formulaVersion?: string; changeId?: string; reason?: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.openPifRevision(user, id, market, body, body.expectedVersion);
  }

  @Post(':id/pif-revisions/:revisionId/status')
  setPifRevisionStatus(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('revisionId') revisionId: string,
    @Body() body: { status?: string; evidenceLink?: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setPifRevisionStatus(user, id, revisionId, body, body.expectedVersion);
  }

  @Post(':id/markets/:market/suspend-approval')
  suspendMarketApproval(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('market') market: string,
    @Body() body: { formulaVersion?: string; reason?: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.suspendMarketApproval(user, id, market, body, body.expectedVersion);
  }

  @Put(':id/next-actions')
  setNextActions(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { gateIds: string[]; actions: ProjectData['nextActions']; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setNextActions(user, id, body.gateIds ?? [], body.actions ?? [], body.expectedVersion);
  }

  // Round 5 question 36: an authorised review of a change to a condition a passed gate accepted.
  @Post(':id/next-actions/:actionId/condition-review')
  reviewAcceptedCondition(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('actionId') actionId: string,
    @Body()
    body: {
      kind: string;
      outcome?: string;
      rationale?: string;
      impact?: string;
      competenceConfirmed?: boolean;
      patch?: Partial<ProjectData['nextActions'][number]>;
      expectedVersion: number;
    },
  ): Promise<ProjectEnvelope> {
    return this.projects.reviewAcceptedCondition(user, id, actionId, body, body.expectedVersion);
  }

  @Put(':id/market-tracks')
  setMarketTracks(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { tracks: ProjectData['marketTracks']; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setMarketTracks(user, id, body.tracks ?? [], body.expectedVersion);
  }

  @Put(':id/study-approvals')
  setStudyApprovals(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { approvals: ProjectData['studyApprovals']; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setStudyApprovals(user, id, body.approvals ?? [], body.expectedVersion);
  }

  @Put(':id/capa')
  setCapa(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { records: ProjectData['capa']; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setCapa(user, id, body.records ?? [], body.expectedVersion);
  }

  @Put(':id/feedback')
  setFeedback(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { entries: ProjectData['feedback']; samples: ProjectData['feedbackSamples']; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setFeedback(user, id, body.entries ?? [], body.samples ?? [], body.expectedVersion);
  }

  // Round 5 question 42(b): a reviewed correction of which sample an entry belongs to.
  @Post(':id/feedback/:entryId/reassign')
  reassignFeedback(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('entryId') entryId: string,
    @Body() body: { sampleId: string; reason: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.reassignFeedback(user, id, entryId, body, body.expectedVersion);
  }

  // Round 5 question 7 — the scale-up / pilot assessment, one entry per affected area; the list is replaced.
  @Put(':id/scale-up-assessments')
  setScaleUpAssessments(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { entries: ScaleUpAssessment[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    if (!Array.isArray(body?.entries)) throw new BadRequestException('entries must be a list');
    return this.projects.setScaleUpAssessments(user, id, body.entries, body.expectedVersion);
  }

  // Round 4 question 8 — the Change Control assessment, one entry per post-market finding; the list is replaced.
  @Put(':id/change-control-assessments')
  setChangeControlAssessments(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { entries: ChangeControlAssessment[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    if (!Array.isArray(body?.entries)) throw new BadRequestException('entries must be a list');
    return this.projects.setChangeControlAssessments(user, id, body.entries, body.expectedVersion);
  }

  @Put(':id/changes')
  setChanges(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { records: ChangeRecord[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.setChanges(user, id, body.records ?? [], body.expectedVersion);
  }

  @Post(':id/changes/:changeId/reopen')
  reopenChange(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('changeId') changeId: string,
    @Body() body: { reason?: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.reopenChange(user, id, changeId, body.reason, body.expectedVersion);
  }

  @Post(':id/changes/:changeId/area-assessments')
  assessChangeArea(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('changeId') changeId: string,
    @Body() body: { area: string; outcome: string; note?: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.assessChangeArea(user, id, changeId, body, body.expectedVersion);
  }

  @Post(':id/changes/:changeId/evidence-redo')
  recordEvidenceRedo(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('changeId') changeId: string,
    @Body() body: { items: { key: string; decision: 'Redo' | 'Reuse'; reason?: string }[]; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.recordEvidenceRedo(user, id, changeId, body, body.expectedVersion);
  }

  @Post(':id/changes/:changeId/evidence-redo/:key/redone')
  confirmEvidenceRedone(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('changeId') changeId: string,
    @Param('key') key: string,
    @Body() body: { expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.confirmEvidenceRedone(user, id, changeId, key, body.expectedVersion);
  }

  @Post(':id/changes/:changeId/triage')
  triageChange(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('changeId') changeId: string,
    @Body() body: { outcome: string; confirmedGates?: string[]; confirmedMarkets?: string[]; reason?: string; retrospectiveReview?: string; expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.triageChange(user, id, changeId, body, body.expectedVersion);
  }

  // Round 5 question 23(c): proposing a version changes nothing; a different Technical / Quality reviewer confirms it.
  @Post(':id/formula-versions')
  proposeFormulaVersion(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body()
    body: {
      version: string;
      changeType: 'Major' | 'Minor';
      reason?: string;
      majorCriteria?: string[];
      documentationOnly?: boolean;
      confirmNoRelease?: boolean;
      changeId?: string;
      expectedVersion: number;
    },
    @Headers('idempotency-key') key: string | undefined,
  ): Promise<ProjectEnvelope> {
    const idempotencyKey = this.idempotency.requireKey(key);
    const { expectedVersion, ...input } = body;
    return this.projects.proposeFormulaVersion(user, id, input, expectedVersion, idempotencyKey);
  }

  @Post(':id/formula-versions/proposal/confirm')
  confirmFormulaVersionProposal(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { expectedVersion: number },
    @Headers('idempotency-key') key: string | undefined,
  ): Promise<ProjectEnvelope> {
    return this.projects.confirmFormulaVersionProposal(user, id, body.expectedVersion, this.idempotency.requireKey(key));
  }

  @Post(':id/formula-versions/proposal/withdraw')
  withdrawFormulaVersionProposal(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { expectedVersion: number },
  ): Promise<ProjectEnvelope> {
    return this.projects.withdrawFormulaVersionProposal(user, id, body.expectedVersion);
  }

  @Post(':id/backtrack')
  backtrack(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: BacktrackBody,
    @Headers('idempotency-key') key: string | undefined,
  ): Promise<ProjectEnvelope> {
    const idempotencyKey = this.idempotency.requireKey(key);
    return this.projects.backtrack(
      user,
      id,
      {
        fromGateId: body.fromGateId,
        toGateId: body.toGateId,
        reason: body.reason,
        // The audit actor comes from the session; `initiatedBy` is kept only as
        // the human label shown on the immutable event.
        initiatedBy: body.initiatedBy ?? user.displayName,
      },
      body.expectedVersion,
      idempotencyKey,
    );
  }
}
