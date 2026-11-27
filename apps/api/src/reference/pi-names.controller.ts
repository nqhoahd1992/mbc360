import { BadRequestException, Body, Controller, ForbiddenException, Get, Param, Post, Put } from '@nestjs/common';
import type { PiNameEntry } from '@mbc360/shared/types';
import { PI_TRADEMARK_FORMS } from '@mbc360/shared/types';
import { PI_NAMES_BRAND_APPROVAL, PI_NAMES_REGULATORY_APPROVAL } from '@mbc360/shared/config/referenceData';
import { piNameProblems, piNameStatusOf } from '@mbc360/shared/utils/piNames';
import { listMessage } from '@mbc360/shared/utils/messageList';
import { CurrentUser } from '../auth/current-user.decorator';
import type { SessionUser } from '../auth/session-user';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../rbac/permissions.service';
import { ReferenceDataService } from './reference-data.service';
import { ProjectsService } from '../projects/projects.service';
import { readSignal, type ChangeSignalBody } from './change-signal';
import type { PiNameEntry as Row } from '../generated/prisma/client';

// Round 5 question 40(a): the company's controlled list of proprietary-ingredient names. "R&I maintains ingredient identity and preparation mapping; Regulatory
// checks INCI/market labelling; the authorised brand/trademark owner approves trade names. Record the effective date, approved name/spelling, trademark form,
// market/context and transition rule. Do not assume a changed trade name applies instantly to every existing label."
//
// READ is open to any signed-in user (every project's label check consults it). WRITE needs `reference:pi-names|edit` (R&I). The approval is two acts by two
// capabilities, like the Claims Library's: Regulatory (the INCI name and the market labelling) and the brand owner (the trade name). The status is DERIVED on
// every write — Approved only with both approvals standing — and editing what an entry says retracts both (an approval stands for the words that were
// approved). The effect on projects is raised as an impact assessment whenever an entry becomes, stops being, or changes while Approved: a documented Change
// Control decides how existing stock and artwork transition. [ASSUMPTION: R6-Q47]
function toEntry(r: Row & { updatedBy?: { displayName: string } | null }): PiNameEntry {
  return {
    id: r.id,
    inciName: r.inciName,
    ...(r.botanical ? { botanical: r.botanical } : {}),
    tradeName: r.tradeName,
    ...(r.trademarkForm ? { trademarkForm: r.trademarkForm } : {}),
    ...(r.context ? { context: r.context } : {}),
    markets: r.markets,
    ...(r.transitionRule ? { transitionRule: r.transitionRule } : {}),
    ...(r.effectiveFrom ? { effectiveFrom: r.effectiveFrom } : {}),
    ...(r.effectiveTo ? { effectiveTo: r.effectiveTo } : {}),
    status: r.status as PiNameEntry['status'],
    ...(r.approvedByRegulatory ? { approvedByRegulatory: r.approvedByRegulatory } : {}),
    ...(r.approvedByBrand ? { approvedByBrand: r.approvedByBrand } : {}),
    revision: r.revision,
    ...(r.updatedBy ? { updatedBy: r.updatedBy.displayName } : {}),
    updatedAt: r.updatedAt.toISOString(),
  };
}

const TEXT_FIELDS = ['inciName', 'botanical', 'tradeName', 'trademarkForm', 'context', 'transitionRule', 'effectiveFrom', 'effectiveTo'] as const;

@Controller('reference/pi-names')
export class PiNamesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reference: ReferenceDataService,
    private readonly permissions: PermissionsService,
    private readonly projects: ProjectsService,
  ) {}

  private async readAll(): Promise<PiNameEntry[]> {
    const rows = await this.prisma.piNameEntry.findMany({
      orderBy: [{ inciName: 'asc' }, { createdAt: 'asc' }],
      include: { updatedBy: { select: { displayName: true } } },
    });
    return rows.map(toEntry);
  }

  @Get()
  list(): Promise<PiNameEntry[]> {
    return this.readAll();
  }

  @Get(':id/revisions')
  revisions(@Param('id') id: string) {
    return this.reference.revisions('pi-names', id);
  }

  // Create (no id yet: pass "new") or edit. Any change to what the entry says retracts both approvals.
  @Put(':id')
  async save(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { patch: Partial<PiNameEntry>; reason?: string; signal?: ChangeSignalBody },
  ): Promise<PiNameEntry[]> {
    await this.reference.assertCanEdit(user, 'pi-names');
    const patch = body.patch ?? {};
    if (patch.trademarkForm !== undefined && patch.trademarkForm !== '' && !(PI_TRADEMARK_FORMS as readonly string[]).includes(patch.trademarkForm)) {
      throw new BadRequestException(`trademarkForm must be one of ${PI_TRADEMARK_FORMS.join(', ')}`);
    }
    await this.prisma.$transaction(async (tx) => {
      const existing = id === 'new' ? null : await tx.piNameEntry.findUnique({ where: { id } });
      if (id !== 'new' && !existing) throw new BadRequestException(`Entry "${id}" not found`);
      if (existing?.status === 'Withdrawn') throw new BadRequestException('A withdrawn entry cannot be changed — propose a new one');
      const pick = (k: (typeof TEXT_FIELDS)[number]): string => ((patch as Record<string, string | undefined>)[k] ?? (existing as unknown as Record<string, string | null> | null)?.[k] ?? '').trim();
      const merged = {
        inciName: pick('inciName'),
        botanical: pick('botanical'),
        tradeName: pick('tradeName'),
        trademarkForm: pick('trademarkForm'),
        context: pick('context'),
        transitionRule: pick('transitionRule'),
        effectiveFrom: pick('effectiveFrom'),
        effectiveTo: pick('effectiveTo'),
        markets: patch.markets ?? existing?.markets ?? [],
      };
      const problems = piNameProblems(merged);
      if (problems.length > 0) throw new BadRequestException(listMessage('The entry still needs:', problems));
      const wasApproved = existing?.status === 'Approved';
      const changed =
        !existing ||
        TEXT_FIELDS.some((k) => (merged as unknown as Record<string, string>)[k] !== ((existing as unknown as Record<string, string | null>)[k] ?? '')) ||
        [...merged.markets].sort().join('|') !== [...(existing?.markets ?? [])].sort().join('|');
      const data = {
        ...merged,
        botanical: merged.botanical || null,
        trademarkForm: merged.trademarkForm || null,
        context: merged.context || null,
        transitionRule: merged.transitionRule || null,
        effectiveFrom: merged.effectiveFrom || null,
        effectiveTo: merged.effectiveTo || null,
        // An approval stands for the words that were approved: a change to them retracts both.
        ...(changed ? { approvedByRegulatory: null, approvedByRegulatoryAt: null, approvedByBrand: null, approvedByBrandAt: null, status: 'Proposed' } : {}),
      };
      const revision = (existing?.revision ?? 0) + 1;
      const row = existing
        ? await tx.piNameEntry.update({ where: { id }, data: { ...data, revision, updatedById: user.id } })
        : await tx.piNameEntry.create({ data: { ...data, status: 'Proposed', revision, updatedById: user.id } });
      await this.reference.recordRevision(
        tx,
        user,
        'pi-names',
        row.id,
        revision,
        { ...merged, status: row.status },
        body.reason,
        existing ? (changed && wasApproved ? 'Edited — approvals retracted' : 'Edited') : 'Proposed',
      );
      // Leaving Approved is a change for the projects that relied on it: how stock and artwork move to the new name is a Change Control decision.
      if (wasApproved && changed) {
        await this.projects.raiseReferenceSignal(tx, user, {
          dataset: 'pi-names',
          entryId: row.id,
          subject: merged.tradeName,
          summary: `${merged.inciName} → ${merged.tradeName} was edited on the proprietary-ingredient name list and needs approving again`,
          ...readSignal(body.signal),
        });
      }
    });
    return this.readAll();
  }

  // The side travels in the PATH: they are two different authorities and in a body it would be one typo away from the wrong approval.
  @Post(':id/approve/:side')
  async approve(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('side') side: string,
    @Body() body?: { signal?: ChangeSignalBody },
  ): Promise<PiNameEntry[]> {
    if (side !== 'regulatory' && side !== 'brand') throw new BadRequestException('side must be "regulatory" or "brand"');
    const capability = side === 'regulatory' ? PI_NAMES_REGULATORY_APPROVAL : PI_NAMES_BRAND_APPROVAL;
    const [resource, action] = capability.split('|');
    if (!(await this.permissions.hasPermission(user, resource, action))) {
      throw new ForbiddenException(`Your role may not record the ${side} approval (needs ${capability})`);
    }
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.piNameEntry.findUnique({ where: { id } });
      if (!existing) throw new BadRequestException(`Entry "${id}" not found`);
      if (existing.status === 'Withdrawn') throw new BadRequestException('A withdrawn entry cannot be approved — propose a new one');
      const problems = piNameProblems(toEntry(existing), true);
      if (problems.length > 0) throw new BadRequestException(listMessage('Before it can be approved the entry needs:', problems));
      const alreadyBy = side === 'regulatory' ? existing.approvedByRegulatory : existing.approvedByBrand;
      if (alreadyBy) throw new BadRequestException(`The ${side} approval is already recorded (${alreadyBy}) for this entry as it stands`);
      const stamps = {
        approvedByRegulatory: side === 'regulatory' ? user.displayName : (existing.approvedByRegulatory ?? undefined),
        approvedByBrand: side === 'brand' ? user.displayName : (existing.approvedByBrand ?? undefined),
      };
      const status = piNameStatusOf(stamps);
      const revision = existing.revision + 1;
      const now = new Date();
      await tx.piNameEntry.update({
        where: { id },
        data: {
          ...(side === 'regulatory' ? { approvedByRegulatory: user.displayName, approvedByRegulatoryAt: now } : { approvedByBrand: user.displayName, approvedByBrandAt: now }),
          status,
          revision,
          updatedById: user.id,
        },
      });
      await this.reference.recordRevision(tx, user, 'pi-names', id, revision, { status, side }, undefined, side === 'regulatory' ? 'Regulatory approval' : 'Brand owner approval');
      // Becoming Approved puts a new name in front of every project whose formula carries the ingredient.
      if (status === 'Approved') {
        await this.projects.raiseReferenceSignal(tx, user, {
          dataset: 'pi-names',
          entryId: id,
          subject: existing.tradeName,
          summary: `${existing.inciName} → ${existing.tradeName} was approved on the proprietary-ingredient name list`,
          ...readSignal(body?.signal),
        });
      }
    });
    return this.readAll();
  }

  @Post(':id/withdraw')
  async withdraw(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: { reason?: string; signal?: ChangeSignalBody },
  ): Promise<PiNameEntry[]> {
    await this.reference.assertCanEdit(user, 'pi-names');
    const reason = (body?.reason ?? '').trim();
    if (reason === '') throw new BadRequestException('Withdrawing an entry needs its reason');
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.piNameEntry.findUnique({ where: { id } });
      if (!existing) throw new BadRequestException(`Entry "${id}" not found`);
      if (existing.status === 'Withdrawn') throw new BadRequestException('The entry is already withdrawn');
      const revision = existing.revision + 1;
      await tx.piNameEntry.update({ where: { id }, data: { status: 'Withdrawn', revision, updatedById: user.id } });
      await this.reference.recordRevision(tx, user, 'pi-names', id, revision, { status: 'Withdrawn' }, reason, 'Withdrawn');
      if (existing.status === 'Approved') {
        await this.projects.raiseReferenceSignal(tx, user, {
          dataset: 'pi-names',
          entryId: id,
          subject: existing.tradeName,
          summary: `${existing.inciName} → ${existing.tradeName} was withdrawn from the proprietary-ingredient name list: ${reason}`,
          ...readSignal(body?.signal),
        });
      }
    });
    return this.readAll();
  }
}
