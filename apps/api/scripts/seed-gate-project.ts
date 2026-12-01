// seed-gate-project.ts — DEV TOOL: create a project in which every gate up to and including a chosen one has
// all of its readiness met and has PASSED, so the next gate is open and you can work from there.
//
//   npm run db:seed-gate-project -- --gate 3            # Gates 1, 2 and 3 passed, Gate 4 open
//   npm run db:seed-gate-project -- --gate SG02 --name "Cream trial"
//   npm run db:seed-gate-project -- --gate 4 --project SEED-FULL-XYZ   # adopt an existing project (made by db:seed-full-project)
//   npm run db:seed-gate-project -- --gate 3 --ready    # Gates 1-2 passed; Gate 3 fully ready, Prepared + Reviewed signed,
//                                                       #   only the Approved by signature (and so the decision) left
//
// What it does
//   - creates the project through the real API (so every server guard runs), prefixed "SEED-" / "[SEED]";
//   - every reviewer, the Lead and every sign-off lane is the FIRST pinned administrator (PINNED_ADMINS);
//   - fills the evidence each readiness item reads with obviously fake values ("SEED ..."), also through the
//     API, re-reading the readiness list after each pass until nothing it knows how to fill is left;
//   - records the three gate signatures and the gate decision DIRECTLY in the database, because the real
//     route needs an authenticator code and a different person for each lane. This is the one place the script
//     bypasses a rule, and it is why this tool is for development databases only.
//
// Needs the API running (`npm run dev`) and apps/api/.env. Refuses to run against a non-localhost database
// unless --allow-remote is given. It never deletes anything.
import 'dotenv/config';
import { sign as signJwt } from 'jsonwebtoken';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { GATES, EIGHT_ANGLES } from '../../../packages/shared/src/config/gates';
import { GATE_READINESS, type ReadinessCheck } from '../../../packages/shared/src/config/gateReadiness';
import { PHASE_CONFIGS } from '../../../packages/shared/src/config/phases';
import { REGISTER_CONFIGS, createEmptyRegisterRow } from '../../../packages/shared/src/config/registers';
import { REVIEW_ROLES } from '../../../packages/shared/src/config/reviewers';
import { REGISTER_APPLICABILITY } from '../../../packages/shared/src/config/registerApplicability';
import { noClaimsVerified, registerApplicable } from '../../../packages/shared/src/utils/registerApplicability';
import { isFlaggedWatchlistRow, watchlistNeedsTriage, watchlistRequiredAuthority } from '../../../packages/shared/src/utils/watchlistReview';
import { GC_WITHIN_LIMIT } from '../../../packages/shared/src/utils/generalCaution';
import { restrictedCautionMatchesNotTakenUp } from '../../../packages/shared/src/utils/restrictedCaution';
import { registerClosureRoles } from '../../../packages/shared/src/utils/registerClosures';
import { evaluateTrigger, gateReadinessChecklist, isGatePassed, isPhaseComplete, phaseCompletionChecklist, unsignedGateLanes } from '../../../packages/shared/src/utils/gateProgress';
import { reviewCycleOptions } from '../../../packages/shared/src/utils/postLaunch';
import { registerContentHashOf } from '../src/projects/content-hash';
import { gateEvidenceSnapshot } from '../../../packages/shared/src/utils/gateSnapshot';
import { gateSignOffMarkets } from '../../../packages/shared/src/config/gateSignOff';
import { GATE_SIGNOFF_ROLES, type ChecklistItem, type ProjectData, type RegisterRow, type RequirementItem } from '../../../packages/shared/src/types';

// ---------------------------------------------------------------- arguments ----
const argv = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const has = (name: string) => argv.includes(`--${name}`);
function die(message: string): never {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

const gateArg = flag('gate');
if (!gateArg) die('Usage: npm run db:seed-gate-project -- --gate <1-12 | SG01-SG12> [--ready] [--name "<title>"] [--allow-remote]');
const targetNumber = Number(gateArg.replace(/^SG/i, ''));
if (!Number.isInteger(targetNumber) || targetNumber < 1 || targetNumber > 12) die(`"${gateArg}" is not a gate (1-12)`);
// Only the gates whose evidence the script knows how to fill. Later gates are added as they are worked through.
const SUPPORTED_UP_TO = 12;
if (targetNumber > SUPPORTED_UP_TO) die(`Only Gates 1-${SUPPORTED_UP_TO} are supported so far (asked for ${targetNumber})`);
const gateId = (n: number) => `SG${String(n).padStart(2, '0')}`;

const connectionString = process.env.DATABASE_URL;
if (!connectionString) die('DATABASE_URL is not set (run from apps/api, or set it in apps/api/.env).');
if (!has('allow-remote') && !/@(localhost|127\.0\.0\.1)[:/]/.test(connectionString)) {
  die('DATABASE_URL does not point at localhost. Pass --allow-remote if you really mean it.');
}
const API = (process.env.API_URL ?? 'http://localhost:3000/api').replace(/\/$/, '');
// Same fallback the API uses outside production when SESSION_SECRET is not set (auth-config.ts).
const secret = process.env.SESSION_SECRET ?? 'dev-only-insecure-session-secret';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const today = new Date().toISOString().slice(0, 10);
const SEED = 'SEED';

// ------------------------------------------------------------------ API ----
let cookie = '';
async function api<T = any>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'content-type': 'application/json', cookie, ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : undefined) as T;
}

let project: ProjectData;
let version = 0;
const take = (env: any) => {
  project = env.project ?? env;
  version = env.version ?? version;
};
const reload = async (id: string) => take(await api('GET', `/projects/${encodeURIComponent(id)}`));

// ------------------------------------------------------------ fixers ----
// Each fixer fills ONE kind of leaf check and returns true when it wrote something. They are idempotent, and
// the main loop asks the readiness engine what is still unsatisfied after every pass instead of trusting them.
type Ctx = { id: string; adminName: string };

const HARMLESS_USER = /pregnan|breast|postpartum|infant|child|baby|teen|elder|sensitiv|eczema|compromis|dry|family|vulnerab|swim/i;

async function fixGateCheck(ctx: Ctx, gate: string, check: string, na?: boolean): Promise<boolean> {
  // A check made per market is several rows: every one of them is filled.
  const rows = project.gateChecks.filter((c) => c.gate === gate && c.check === check);
  if (rows.length === 0) return false;
  const patch = na
    ? { done: false, ynna: 'NA', date: today, initials: 'SD', notes: `${SEED}: not applicable to this seeded project` }
    : { done: true, ynna: 'Y', date: today, initials: 'SD', evidenceRef: `${SEED} evidence`, notes: `${SEED}: recorded by the seed script` };
  take(await api('PUT', `/projects/${ctx.id}/gate-checks`, { updates: rows.map((r) => ({ gate, check, ...(r.market ? { market: r.market } : {}), patch })), expectedVersion: version }));
  return true;
}

// Round 5 question 31: a register the SME's table lets a reviewed decision stand in for is given one (the cheapest honest answer: "not applicable" where that is
// allowed, otherwise the reuse of a seeded record); a register that takes no decision gets one typed cell.
async function fixApplicability(ctx: Ctx, key: string): Promise<boolean> {
  if (registerApplicable(project, key)) return false;
  const spec = REGISTER_APPLICABILITY[key];
  const config = REGISTER_CONFIGS.find((c) => c.key === key);
  if (!spec || !config) return false;
  const useDecision = spec.decisions.length > 0 && !spec.ownRecord && !(spec.naNeedsAdministrativeOnly && !spec.decisions.includes('reuse'));
  if (useDecision) {
    const na = spec.decisions.includes('na') && !spec.naNeedsAdministrativeOnly;
    const rows: RegisterRow[] = (project.registers['registerApplicability'] ?? []).filter((r) => r.register !== config.title).map((r) => ({ ...r }));
    rows.push({ register: config.title, decision: na ? 'Not applicable' : 'Reuse approved record', rationale: `${SEED}: recorded by the seed script`, evidenceLink: na ? '' : 'https://seed.example/approved', decidedBy: ctx.adminName });
    take(await api('PUT', `/projects/${ctx.id}/registers/registerApplicability`, { rows, expectedVersion: version }));
    return true;
  }
  const rows: RegisterRow[] = (project.registers[key] ?? []).map((r) => ({ ...r }));
  if (rows.length === 0) {
    if (config.mode === 'fixed') return false;
    rows.push(createEmptyRegisterRow(key));
  }
  const col = config.columns.find((c) => c.editable !== false && !c.computed && (c.type === 'text' || c.type === 'textarea') && !c.autoId);
  if (!col) return false;
  rows[0][col.key] = `${SEED} entry`;
  take(await api('PUT', `/projects/${ctx.id}/registers/${key}`, { rows, expectedVersion: version }));
  return true;
}

async function fixChecklist(ctx: Ctx, section: string): Promise<boolean> {
  const items: ChecklistItem[] = project.checklists[section] ?? [];
  if (items.length === 0) return false;
  const config = Object.values(PHASE_CONFIGS)
    .flatMap((p) => p.checklistSections)
    .find((s) => s.key === section);
  // One option is ticked — for a checklist made per market, one for EACH market.
  const chosenSet = new Set<number>();
  for (const market of new Set(items.map((i) => i.market ?? ''))) {
    const idx = items.map((it, i) => i).filter((i) => (items[i].market ?? '') === market);
    const pick = idx.find((i) => !HARMLESS_USER.test(items[i].label) && !/^other/i.test(items[i].label));
    chosenSet.add(pick ?? idx[0]);
  }
  let changed = false;
  const next = items.map((item, i) => {
    if (!chosenSet.has(i)) return item;
    const want = { ...item, selected: true, status: 'Y' as const, ...(config?.requiresPrimary ? { isPrimary: true } : {}) };
    if (JSON.stringify(want) !== JSON.stringify(item)) changed = true;
    return want;
  });
  if (!changed) return false;
  take(await api('PUT', `/projects/${ctx.id}/checklists/${encodeURIComponent(section)}`, { items: next, expectedVersion: version }));
  return true;
}

async function fixRequirements(ctx: Ctx, section: string): Promise<boolean> {
  const items: RequirementItem[] = project.requirements[section] ?? [];
  if (items.length === 0) return false;
  let changed = false;
  // A table the workbook gives its own Status list says "Complete"; the generic list says "Completed".
  const sectionConfig = Object.values(PHASE_CONFIGS)
    .flatMap((p) => p.requirementSections)
    .find((s) => s.key === section);
  const doneWord = sectionConfig?.statusOptions?.includes('Complete') ? 'Complete' : 'Completed';
  const next = items.map((r) => {
    const want: RequirementItem = {
      ...r,
      status: doneWord,
      owner: r.owner || ctx.adminName,
      ...(r.priority === undefined || r.priority === '' ? { priority: 'Must' } : {}),
      minimumRequirement: r.minimumRequirement || `${SEED} requirement`,
      rationale: r.rationale || `${SEED} rationale`,
    };
    if (JSON.stringify(want) !== JSON.stringify(r)) changed = true;
    return want;
  });
  if (!changed) return false;
  try {
    take(await api('PUT', `/projects/${ctx.id}/requirements/${encodeURIComponent(section)}`, { items: next, expectedVersion: version }));
  } catch (e) {
    // A table that does not apply to this project (the infant tables on a product with no infant use) is read-only; nothing to fill there.
    if (/does not apply to this project/.test(String(e))) return false;
    throw e;
  }
  return true;
}

// A register cell the script is allowed to write, by the column's own type.
function cellValue(ctx: Ctx, col: { key: string; label: string; type: string; options?: readonly string[] }, prefer?: string[], avoid?: string[]): unknown {
  switch (col.type) {
    case 'select': {
      const options = col.options ?? [];
      const good = prefer?.find((p) => options.includes(p));
      if (good) return good;
      return options.find((o) => !avoid?.includes(o)) ?? options[0] ?? '';
    }
    case 'date':
      return today;
    case 'checkbox':
      return true;
    case 'number':
      return 1;
    case 'user':
      return ctx.adminName;
    case 'market':
    case 'markets':
      return project.identity.markets[0] ?? '';
    case 'text':
    case 'textarea':
      return /link|url/i.test(col.key + col.label) ? `https://example.com/seed/${col.key}` : `${SEED} ${col.label}`;
    default:
      return undefined; // claimRef, rowRef, signature, multiSelect ... — never invented
  }
}

async function fixRegister(
  ctx: Ctx,
  key: string,
  opts: { columns?: string[]; some?: { column: string; values: string[] }; noBad?: { column: string; bad: string[] }; ensureRow?: boolean; routeTriage?: boolean; prefer?: Record<string, string[]>; avoidValues?: string[] },
): Promise<boolean> {
  const config = REGISTER_CONFIGS.find((c) => c.key === key);
  if (!config) return false;
  const rows: RegisterRow[] = (project.registers[key] ?? []).map((r) => ({ ...r }));
  if (rows.length === 0) {
    if (config.mode === 'fixed') return false; // fixed registers are seeded; nothing to add
    rows.push(createEmptyRegisterRow(key));
  }
  let changed = JSON.stringify(rows) !== JSON.stringify(project.registers[key] ?? []);
  const cols = new Set<string>(opts.columns ?? []);
  if (opts.some) cols.add(opts.some.column);
  if (opts.noBad) cols.add(opts.noBad.column);
  for (const k of Object.keys(opts.prefer ?? {})) cols.add(k);
  rows.forEach((row, index) => {
    for (const colKey of cols) {
      const col = config.columns.find((c) => c.key === colKey);
      if (!col || col.editable === false) continue;
      let value: unknown;
      // A column the caller names is SET to its preferred option even when it already holds the default (a checklist's "Not Started").
      let forced = opts.prefer?.[colKey]?.find((p) => col.options?.includes(p));
      // A select whose check refuses some values as "not done" (a seeded "Not Started" default): move it to the first value the check accepts.
      if (!forced && opts.avoidValues && col.type === 'select' && (row[colKey] === undefined || row[colKey] === '' || opts.avoidValues.includes(String(row[colKey])))) {
        forced = col.options?.find((o) => !opts.avoidValues!.includes(o));
      }
      if (forced) {
        if (row[colKey] !== forced) {
          row[colKey] = forced as never;
          changed = true;
        }
        continue;
      }
      if (opts.some?.column === colKey && index === 0) value = cellValue(ctx, col, opts.some.values);
      else if (opts.noBad?.column === colKey) value = cellValue(ctx, col, undefined, opts.noBad.bad);
      else if (colKey === 'vulnerableGroup') value = cellValue(ctx, col, ['No vulnerable-user group identified']);
      else value = cellValue(ctx, col);
      if (value === undefined || value === '') continue;
      const current = row[colKey];
      const empty = current === undefined || current === null || current === '';
      // Only touch a cell that is empty, or that the check needs to read differently.
      if (!empty && !(opts.some?.column === colKey && index === 0) && !(opts.noBad?.column === colKey)) continue;
      if (current !== value) {
        row[colKey] = value as never;
        changed = true;
      }
    }
  });
  // A watch-list row whose Owner names neither Safety nor Regulatory has no function to accept it: it is routed to Safety first (Round 5 question 8).
  if (opts.routeTriage) {
    for (const row of rows) {
      if (watchlistNeedsTriage(row) && row.productStatus !== 'Needs Safety Review') {
        row.productStatus = 'Needs Safety Review';
        changed = true;
      }
    }
  }
  // A flagged watch-list row carries the reviewer's trail (Round 5 question 8): the tool's administrator assesses it as "Not a true match" with a seed rationale
  // and evidence link, and is also the second reviewer where both Safety and Regulatory are needed. Seed data, never real findings.
  if (opts.routeTriage) {
    for (const row of rows) {
      if (!isFlaggedWatchlistRow(row)) continue;
      const fill: Record<string, unknown> = {
        reviewerAssessment: 'Not a true match',
        reviewer: ctx.adminName,
        reviewDate: today,
        reviewRationale: `${SEED} reviewed: not a true match`,
        evidenceLink: 'https://example.com/seed/watchlist-evidence',
        ...(watchlistRequiredAuthority(row).length > 1 ? { secondReviewer: ctx.adminName } : {}),
      };
      for (const [k, v] of Object.entries(fill)) {
        if (row[k] === undefined || row[k] === null || row[k] === '') {
          row[k] = v as never;
          changed = true;
        }
      }
    }
  }
  // A cell the register itself requires because of what another cell of the row says (`requiredWhen`).
  for (const row of rows) {
    for (const col of config.columns) {
      const rule = col.requiredWhen;
      if (!rule || col.editable === false) continue;
      const hit = (r: { column: string; values: readonly string[] }) => r.values.includes(String(row[r.column] ?? ''));
      if (!hit(rule) || (rule.and && !hit(rule.and))) continue;
      const current = row[col.key];
      if (current !== undefined && current !== null && current !== '') continue;
      const value = cellValue(ctx, col);
      if (value !== undefined && value !== '') {
        row[col.key] = value as never;
        changed = true;
      }
    }
  }
  // A published statement can be released only through a channel its claim is approved for on the SKU claim register.
  if (key === 'publishedInfoApproval') {
    const skuClaims = project.registers['skuClaimsPifRegister'] ?? [];
    for (const row of rows) {
      const own = skuClaims.find((s) => s.claimId && s.claimId === row.claimId && s.market === row.market && String(s.intendedChannel ?? '').trim());
      const channel = String(own?.intendedChannel ?? '');
      if (channel && row.channel !== channel) {
        row.channel = channel;
        changed = true;
      }
    }
  }
  if (!changed) return false;
  try {
    take(await api('PUT', `/projects/${ctx.id}/registers/${encodeURIComponent(key)}`, { rows, expectedVersion: version }));
  } catch (e) {
    // A register that does not apply to this project is read-only until someone acknowledges that; there is nothing to fill in it.
    if (/does not apply to this project/.test(String(e))) return false;
    throw e;
  }
  return true;
}

// Round 5 question 20: every market still pursued has at least one dossier component, each done, with an approval and the external status
// said. The market's regulatory status on the tracking card is derived from these rows.
async function fixDossier(ctx: Ctx): Promise<boolean> {
  const key = 'regulatoryChecklistStatus';
  const withdrawn = new Set(project.marketTracks.filter((t) => t.withdrawnDate).map((t) => t.market));
  const markets = project.identity.markets.filter((m) => m.trim() !== '' && !withdrawn.has(m));
  const rows: RegisterRow[] = (project.registers[key] ?? []).map((r) => ({ ...r }));
  for (const m of markets) if (!rows.some((r) => String(r.market ?? '') === m)) rows.push({ ...createEmptyRegisterRow(key), market: m });
  const done = {
    component: `${SEED} dossier component`, componentVersion: 'v1', owner: ctx.adminName, checklistLink: 'https://seed.example/dossier',
    status: 'Complete', regulatoryApproval: 'Approved', externalAuthorisation: 'Not required',
  };
  let changed = JSON.stringify(rows) !== JSON.stringify(project.registers[key] ?? []);
  for (const row of rows) {
    for (const [col, value] of Object.entries(done)) {
      // The decision columns start at a default ("Pending"): they are set to the done value; the descriptive ones only when empty.
      const decision = col === 'status' || col === 'regulatoryApproval' || col === 'externalAuthorisation';
      if (!decision && String(row[col] ?? '').trim() !== '') continue;
      if (row[col] === value) continue;
      row[col] = value as never;
      changed = true;
    }
  }
  if (!changed) return false;
  take(await api('PUT', `/projects/${ctx.id}/registers/${key}`, { rows, expectedVersion: version }));
  return true;
}

const RM_EVIDENCE = 'supplierRmEvidence';

// Open next actions block a plain Proceed. The seeder is the one bypass, so it closes them straight in the database
// (through the API the owner may not verify their own closure, F8).
async function fixNextActions(ctx: Ctx): Promise<boolean> {
  const done = await prisma.nextAction.updateMany({
    where: { projectId: ctx.id, status: { notIn: ['Closed', 'Cancelled'] } },
    data: { status: 'Closed', dateCompleted: new Date(today), closedBy: ctx.adminName, verifiedBy: ctx.adminName },
  });
  if (done.count === 0) return false;
  await reload(ctx.id);
  return true;
}

// A Formula BOM built from the approved raw materials (equal shares, summing to 100 %).
async function fixBom(ctx: Ctx): Promise<boolean> {
  if (project.bom.length > 0 && project.bom.every((l) => l.rmCode && l.inciName && l.supplier)) return false;
  const rms = (project.registers[RM_EVIDENCE] ?? []).filter((r) => r.rmCode);
  if (rms.length === 0) return false;
  const share = Math.round((100 / rms.length) * 100) / 100;
  const lines = rms.map((r, i) => ({
    line: i + 1,
    rmCode: String(r.rmCode),
    inciName: String(r.inciName || r.rmCode),
    functionRole: 'Functional',
    supplier: String(r.supplier || `${SEED} supplier`),
    percentWw: i === rms.length - 1 ? Math.round((100 - share * (rms.length - 1)) * 100) / 100 : share,
    costPerKg: 5,
    reconciled: true,
    rmDisplayName: `${r.grade || r.inciName} | ${r.rmCode}`,
    evidenceLink: `https://example.com/seed/bom/${r.rmCode}`,
  }));
  take(await api('PUT', `/projects/${ctx.id}/bom`, { lines, expectedVersion: version }));
  return true;
}

// F14: manual BOM lines are reconciled to the controlled Cosmetri formula before Gate 7. Seeded lines are manual, so they are marked reconciled.
async function fixBomReconciled(ctx: Ctx): Promise<boolean> {
  if (project.bom.every((l) => l.fromCosmetri || l.reconciled)) return false;
  // The BOM is read-only once Gate 05 has passed, so this goes straight to the database (the seeder's one bypass).
  await prisma.bomLine.updateMany({ where: { formulaVersion: { projectId: ctx.id }, fromCosmetri: false }, data: { reconciled: true } });
  await reload(ctx.id);
  return true;
}

// A fixed checklist whose rows all start at Not Started (Final Safety Sign-off, ASEAN PIF checklist): each row is concluded as Complete.
async function fixAllComplete(ctx: Ctx, key: string): Promise<boolean> {
  const rows = (project.registers[key] ?? []).map((r) => ({ ...r }));
  const open = rows.filter((r) => r.status !== 'Complete');
  if (open.length === 0) return false;
  for (const r of open) r.status = 'Complete';
  take(await api('PUT', `/projects/${ctx.id}/registers/${key}`, { rows, expectedVersion: version }));
  return true;
}

// The study approval trail: three roles, the Independent Reviewer in a different department from the Study Author (C2). The
// route needs real accounts with departments, so the rows are written straight to the database (the seeder's one bypass).
async function fixStudyApprovals(ctx: Ctx): Promise<boolean> {
  const departments: Record<string, string> = { 'Study Author': 'NPD', 'Department Reviewer': 'NPD', 'Independent Reviewer': 'Quality' };
  const rows = await prisma.studyApproval.findMany({ where: { projectId: ctx.id } });
  let wrote = false;
  for (const row of rows) {
    const department = departments[row.role];
    if (!department || (row.name && row.decision === 'Approve')) continue;
    await prisma.studyApproval.update({ where: { id: row.id }, data: { name: ctx.adminName, department, date: new Date(today), decision: 'Approve', comments: `${SEED}: approved by the seed script` } });
    wrote = true;
  }
  if (wrote) await reload(ctx.id);
  return wrote;
}

// Every active market is approved for the field the gate reads. Launch approval needs the PIF approved first (C5), so the
// earlier approvals are given together with it.
async function fixMarketTracks(ctx: Ctx, field: 'regulatoryStatus' | 'launchApproval'): Promise<boolean> {
  const tracks = project.marketTracks.map((t) => ({ ...t }));
  const pending = tracks.filter((t) => !['Approved', 'N/A'].includes(t[field] ?? ''));
  if (pending.length === 0) return false;
  for (const t of pending) {
    t.pifStatus = 'Approved';
    t.regulatoryStatus = 'Approved';
    if (field === 'launchApproval') {
      t.claimsApproval = 'Approved';
      t.launchApproval = 'Approved';
      t.pifApprovedDate = t.pifApprovedDate ?? today;
      t.launchApprovedDate = t.launchApprovedDate ?? today;
    }
  }
  take(await api('PUT', `/projects/${ctx.id}/market-tracks`, { tracks, expectedVersion: version }));
  return true;
}

// Gate 12: a review that found nothing records ONE assessment answered No, with its reviewer and reason.
// The explicit Yes/No answers each gate asks (Overview → Assessments). They are answered at their own gate and are read-only once
// it has passed, so they are recorded just before it. Family use is left unasked on purpose: the seeded product is not a family-use one.
async function answerAssessments(ctx: Ctx, gateNumber: number): Promise<void> {
  const a = project.assessments ?? {};
  let patch: Record<string, string> | undefined;
  // Round 5 question 1(d): maternal and infant exclusions are a person's answer, and so are the enhanced-surveillance conditions the
  // application cannot read. The seeded product is an ordinary adult one, so the honest answers are "no foreseeable contact" and "none".
  if (gateNumber === 2 && !a.foreseeableContactRationale) {
    patch = {
      foreseeableContactRationale: `${SEED}: an ordinary adult product, not used by pregnant, breastfeeding or postpartum users or on or around infants`,
      foreseeableContactConfirmedBy: ctx.adminName,
    };
  } else if (gateNumber === 12 && !a.pmsNewActive) {
    patch = {
      pmsNewActive: 'No',
      pmsNewActiveRationale: `${SEED}: no new or unusual active ingredient`,
      pmsNewActiveConfirmedBy: ctx.adminName,
      pmsComplaintTrend: 'No',
      pmsComplaintTrendRationale: `${SEED}: no complaint trend recorded`,
      pmsComplaintTrendConfirmedBy: ctx.adminName,
      pmsRecurringIssue: 'No',
      pmsRecurringIssueRationale: `${SEED}: no recurring quality or performance issue`,
      pmsRecurringIssueConfirmedBy: ctx.adminName,
      pmsSurveillancePlan: 'No',
      pmsSurveillancePlanRationale: `${SEED}: no approved surveillance plan applies`,
      pmsSurveillancePlanConfirmedBy: ctx.adminName,
    };
  }
  else if (gateNumber === 3 && !a.administrativeOnly) patch = { administrativeOnly: 'No' };
  else if (gateNumber === 8 && !a.humanStudyPlanned) patch = { humanStudyPlanned: 'Yes' };
  else if (gateNumber === 9 && (project.scaleUpAssessments ?? []).length === 0) {
    // Round 5 question 7: the scale-up assessment is a list, one entry per affected area. One entry answered Yes names the pilot it needs
    // (a No on a new formula would also need the three-function waiver, which a seed has no business inventing).
    take(
      await api('PUT', `/projects/${ctx.id}/scale-up-assessments`, {
        entries: [
          {
            id: '',
            area: 'Heating or cooling profile',
            description: `${SEED}: the new emollient system changes the heating and cooling profile at batch scale`,
            before: 'laboratory batch',
            after: 'full production batch',
            answer: 'Yes',
            rationale: `${SEED}: a Major formula change; viscosity and phase stability are sensitive to mixing speed and cooling rate`,
            verification: `${SEED}: one pilot batch at full scale before release`,
            evidenceLink: 'https://example.com/seed/scale-up',
            assessor: ctx.adminName,
            assessedDate: today,
            timing: 'Before formula lock',
          },
        ],
        expectedVersion: version,
      }),
    );
    return;
  }
  if (!patch) return;
  take(await api('PUT', `/projects/${ctx.id}/assessments`, { patch, expectedVersion: version }));
}

async function fixChangeAssessments(ctx: Ctx): Promise<boolean> {
  const entries = project.changeControlAssessments ?? [];
  if (entries.length > 0 && entries.every((e) => e.answer === 'Yes' || e.answer === 'No')) return false;
  // Round 5 question 2: a finding names its category, the market(s) it affects and the review cycle it belongs to, and a review that
  // found nothing records that as an answered No. The cycle comes from the project's own schedule, which is generated from its
  // launch dates.
  const cycle = reviewCycleOptions(project, {
    enhanced: evaluateTrigger(project, 'pvPmsRequired') === 'applies',
    asOf: today,
    profiles: project.reference.marketProfiles,
  })[0];
  const next = [
    {
      id: 'CCA-001',
      finding: `${SEED}: post-launch review found nothing needing a change control`,
      category: 'Performance or packaging concern',
      markets: cycle ? cycle.key.split('|')[0] : project.identity.markets.join(', '),
      ...(cycle ? { reviewCycle: cycle.key } : {}),
      answer: 'No',
      reviewer: ctx.adminName,
      reviewDate: today,
      rationale: `${SEED}: nothing found that needs a change control`,
    },
  ];
  take(await api('PUT', `/projects/${ctx.id}/change-control-assessments`, { entries: next, expectedVersion: version }));
  return true;
}

// Launch approval is permission to sell; the actual commercial launch date is the day selling started, and the post-launch
// review schedule is measured from it.
async function fixLaunchDates(ctx: Ctx): Promise<boolean> {
  const tracks = project.marketTracks.map((t) => ({ ...t }));
  const missing = tracks.filter((t) => t.launchApproval === 'Approved' && !t.actualLaunchDate && !t.withdrawnDate);
  if (missing.length === 0) return false;
  for (const t of missing) t.actualLaunchDate = today;
  take(await api('PUT', `/projects/${ctx.id}/market-tracks`, { tracks, expectedVersion: version }));
  return true;
}

// Approved artwork names real, Supported claims: the claim the SKU claim register approves for the row's market.
async function fixArtworkClaims(ctx: Ctx): Promise<boolean> {
  const key = 'packagingSpecsArtwork';
  const rows = (project.registers[key] ?? []).map((r) => ({ ...r }));
  const claims = (project.registers['claimEvidenceTraceability'] ?? []).filter((c) => c.status === 'Supported');
  const skuClaims = project.registers['skuClaimsPifRegister'] ?? [];
  let changed = false;
  for (const row of rows) {
    if (!String(row.approval ?? '').trim()) continue;
    const forMarket = skuClaims.find((s) => s.market === row.market && claims.some((c) => c.claimId === s.claimId));
    const id = String(forMarket?.claimId ?? claims[0]?.claimId ?? '');
    if (id && row.claimIds !== id) {
      row.claimIds = id;
      changed = true;
    }
  }
  if (!changed) return false;
  take(await api('PUT', `/projects/${ctx.id}/registers/${key}`, { rows, expectedVersion: version }));
  return true;
}

async function fixFormulaProperties(ctx: Ctx): Promise<boolean> {
  take(await api('PUT', `/projects/${ctx.id}/formula-properties`, { patch: { microSusceptibility: 'Susceptible', microRationale: `${SEED} water-based emulsion`, confirmedProductForm: 'Balm' }, expectedVersion: version }));
  return true;
}

async function fixCosting(ctx: Ctx): Promise<boolean> {
  take(
    await api('PUT', `/projects/${ctx.id}/costing`, {
      patch: { batchSizeKg: 100, fillSizeG: 50, targetUnits: 10000, packagingCostPerUnit: 0.58, labourOverheadPerUnit: 0.35, freightOtherPerUnit: 0.12, targetSellPrice: 7.9, feasibilityStatus: 'Commercially Feasible', assessor: ctx.adminName, reviewDate: today, assumptions: `${SEED}: volumes and prices assumed`, evidenceLink: 'https://example.com/seed/costing' },
      expectedVersion: version,
    }),
  );
  return true;
}

// Gate 4 screens every raw material: each one is reviewed and approved for use (an honest "usable" outcome for seeded data).
async function fixRmEvidence(ctx: Ctx): Promise<boolean> {
  const config = REGISTER_CONFIGS.find((c) => c.key === RM_EVIDENCE)!;
  const rows: RegisterRow[] = (project.registers[RM_EVIDENCE] ?? []).map((r) => ({ ...r }));
  if (rows.length === 0) rows.push({ ...createEmptyRegisterRow(RM_EVIDENCE), rmCode: 'RM-001', inciName: 'Aqua', grade: 'Purified water', supplier: `${SEED} supplier` });
  let changed = rows.length !== (project.registers[RM_EVIDENCE] ?? []).length;
  for (const [i, row] of rows.entries()) {
    // A row someone added empty still needs to name a material, or the overlay has nothing to classify.
    if (!String(row.rmCode ?? '').trim()) {
      row.rmCode = `RM-${String(i + 1).padStart(3, '0')}` as never;
      row.inciName = (row.inciName || 'Aqua') as never;
      row.grade = (row.grade || `${SEED} grade`) as never;
      row.supplier = (row.supplier || `${SEED} supplier`) as never;
      changed = true;
    }
    if (row.approvedForUse !== true) {
      row.approvedForUse = true;
      changed = true;
    }
    if (row.evidenceStatus) {
      row.evidenceStatus = '';
      changed = true;
    }
    for (const col of config.columns) {
      if (col.editable === false || col.type !== 'text' || !/allergen|impurit/i.test(col.key)) continue;
      if (!row[col.key]) {
        row[col.key] = `${SEED} ${col.label}` as never;
        changed = true;
      }
    }
  }
  if (!changed) return false;
  take(await api('PUT', `/projects/${ctx.id}/registers/${RM_EVIDENCE}`, { rows, expectedVersion: version }));
  return true;
}

// The company-level Raw Material Risk Overlay: a material with an overlay row and no flags is the honest "assessed, carries none".
async function fixRmOverlay(ctx: Ctx): Promise<boolean> {
  const known = new Set<string>(((await api('GET', '/reference/rm-risk')) as { rmCode: string }[]).map((r) => r.rmCode));
  let wrote = false;
  for (const row of project.registers[RM_EVIDENCE] ?? []) {
    const code = String(row.rmCode ?? '').trim();
    if (!code || known.has(code)) continue;
    await api('PUT', `/reference/rm-risk/${encodeURIComponent(code)}`, {
      patch: { displayName: String(row.grade || row.inciName || code), flags: [], reviewDate: today, evidenceLink: `https://example.com/seed/rm-risk/${code}`, notes: `${SEED}: assessed, carries none of the listed classifications` },
      reason: `${SEED}: seeded showcase project`,
    });
    known.add(code);
    wrote = true;
  }
  // The readiness engine reads the company overlay from the project envelope, so take a fresh one.
  if (wrote) await reload(ctx.id);
  return wrote;
}

// Every watch-list row gets a Gate 4 disposition ("No issue identified") — the project holds no flagged material.
// Round 5 question 30: a market the project sells into with no pack answer on the COMPANY market profile is unassessed and blocks Gate 6. The tool records, for each
// such market, a reviewed "not applicable" with a seed rationale. This writes company reference data to the dev database (labelled SEED) and is refused on any other DB
// by the tool's own localhost guard.
async function ensureMarketProfiles(ctx: Ctx): Promise<boolean> {
  const existing: any[] = await api('GET', '/reference/market-profiles');
  let wrote = false;
  for (const market of project.identity.markets) {
    const have = existing.find((p) => p.market === market);
    const packAnswered = !!have && (have.packRequirementsNa === true || String(have.packRequirements ?? '').trim() !== '');
    // The Regulatory checklist (Round 5 question 20) takes its dossier type from the profile, so the profile needs one too.
    if (packAnswered && String(have.dossierType ?? '').trim() !== '') continue;
    await api('PUT', `/reference/market-profiles/${encodeURIComponent(market)}`, {
      patch: {
        adverseEventReporting: have?.adverseEventReporting ?? false,
        pmsRecordsRequired: have?.pmsRecordsRequired ?? false,
        enhancedSurveillance: have?.enhancedSurveillance ?? false,
        ...(have?.packRequirementsNa === true || String(have?.packRequirements ?? '').trim() !== '' ? {} : { packRequirementsNa: true, packRequirementsRationale: `${SEED}: no market-specific pack requirements for the seed project` }),
        dossierType: have?.dossierType || `${SEED} dossier`,
        effectiveFrom: today,
      },
      reason: `${SEED}: market profile for the seeded project`,
      // Other projects rely on this profile, so a change raises an impact review (Round 5 question 1(d)): low, due in a month.
      signal: { criticality: 'Low', reason: `${SEED}: pack answer recorded`, dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10) },
    });
    wrote = true;
  }
  if (wrote) take(await api('GET', `/projects/${ctx.id}`));
  return wrote;
}

async function fixWatchlists(ctx: Ctx): Promise<boolean> {
  let wrote = false;
  // The company's restricted and caution list (Round 5 question 16): every formula ingredient it matches needs a row that names the entry, assessed here as
  // "within limit" with its seed exposure, markets and evidence link. Seed data, never a real assessment.
  const untaken = restrictedCautionMatchesNotTakenUp(project);
  if (untaken.length > 0) {
    const rows: RegisterRow[] = (project.registers['generalRestrictedCaution'] ?? []).map((r) => ({ ...r }));
    for (const m of untaken) {
      rows.push({
        ...createEmptyRegisterRow('generalRestrictedCaution'),
        restrictedCautionId: m.entry.id,
        assessmentOutcome: GC_WITHIN_LIMIT,
        formulaExposure: `${SEED} within the limit`,
        markets: project.identity.markets.join(', '),
        evidenceLink: 'https://example.com/seed/general-caution-evidence',
      } as RegisterRow);
    }
    take(await api('PUT', `/projects/${ctx.id}/registers/generalRestrictedCaution`, { rows, expectedVersion: version }));
    wrote = true;
  }
  // The general-caution register is left alone when nothing the formula contains is on the company list: it is legitimately empty then (an invented row would
  // only have to be assessed), and the Gate 7 Key Gate Check is what records that somebody looked.
  for (const key of ['prohibitedIngredients', 'pbCautionLimits']) {
    // Clearing a finding is recorded by its named reviewer (Round 5 question 8): the tool's administrator is named on every row, and, as the seeded
    // administrator holds both Safety and Regulatory authority, as the second reviewer too.
    wrote = (await fixRegister(ctx, key, { columns: ['gate4Disposition', 'reviewer', 'secondReviewer'], routeTriage: true })) || wrote;
  }
  return wrote;
}

async function fixIdentity(ctx: Ctx, field: 'initialScope' | 'initialTargetUsers'): Promise<boolean> {
  if ((project.identity[field] ?? '').trim()) return false;
  take(await api('PUT', `/projects/${ctx.id}/identity`, { patch: { [field]: `${SEED} ${field}` }, expectedVersion: version }));
  return true;
}

// anyOf: take the branch that is the cheapest HONEST one — "no claims proposed" for a seeded project, then a Key
// Gate Check, then whatever comes first. A seeded project proposes no claims, so it must not invent a claim.
const branchRank = (c: ReadinessCheck) => (c.kind === 'noClaimsDeclared' ? 0 : c.kind === 'gateCheckDone' ? 1 : 2);

async function fix(ctx: Ctx, check: ReadinessCheck): Promise<boolean> {
  switch (check.kind) {
    case 'allOf': {
      let any = false;
      for (const sub of check.checks) any = (await fix(ctx, sub)) || any;
      return any;
    }
    case 'anyOf': {
      const branch = [...check.checks].sort((a, b) => branchRank(a) - branchRank(b))[0];
      return branch ? fix(ctx, branch) : false;
    }
    case 'gateCheckDone': {
      const rows = project.gateChecks.filter((c) => c.gate === check.gate && c.check === check.check);
      if (rows.length > 0 && rows.every((row) => (row.done && row.ynna === 'Y') || (row.ynna === 'NA' && row.notes?.trim()))) return false;
      return fixGateCheck(ctx, check.gate, check.check);
    }
    case 'noClaimsDeclared': {
      const gateCheck = await fixGateCheck(ctx, '03', 'Claim/benefit areas selected and evidence route identified', true);
      // Round 5 question 31: "no claims" also needs the record that the label, website and other material were checked.
      if (noClaimsVerified(project)) return gateCheck;
      const rows: RegisterRow[] = (project.registers['registerApplicability'] ?? []).filter((r) => r.register !== 'Claim -> Evidence Traceability').map((r) => ({ ...r }));
      rows.push({ register: 'Claim -> Evidence Traceability', decision: 'Not applicable', rationale: `${SEED}: no claims proposed`, decidedBy: ctx.adminName, checkedLabel: true, checkedWebsite: true, checkedOtherMaterial: true });
      take(await api('PUT', `/projects/${ctx.id}/registers/registerApplicability`, { rows, expectedVersion: version }));
      return true;
    }
    case 'registerApplicable':
      return fixApplicability(ctx, check.register);
    case 'checklistHasSelection':
    case 'checklistPrimarySelected':
      return fixChecklist(ctx, check.section);
    case 'artworkChecklist':
      // Round 5 question 40: every check of the Artwork / Label Review Checklist is worked through; the seed marks each Complete with an evidence link.
      return fixRegister(ctx, 'artworkLabelReviewChecklist', { columns: ['evidenceLink'], prefer: { status: ['Complete'] } });
    case 'marketPackIdentified':
    case 'marketPackVerified':
      return ensureMarketProfiles(ctx);
    case 'requirementDone':
      // A requirement row of a Phase 2-4 table is done when its status says so; the whole table is completed, as every other requirement section is.
      return fixRequirements(ctx, check.section);
    case 'requirementsDispositioned':
    case 'generalCautionScreened':
    case 'restrictedCautionTakenUp':
      // An empty register is a valid answer here (the Key Gate Check is the record that somebody looked), so there is nothing to fix.
      return false;
    case 'requirementsNoOpenDeferrals':
    case 'requirementDeferralsTracked':
    case 'requirementSectionDispositioned':
      return fixRequirements(ctx, check.section);
    case 'identityFieldFilled':
      return fixIdentity(ctx, check.field);
    case 'registerHasRows':
      return fixRegister(ctx, check.register, { ensureRow: true });
    case 'registerColumnFilled':
      return fixRegister(ctx, check.register, { columns: [check.column] });
    case 'registerRowsComplete':
      if (check.register === RM_EVIDENCE) return (await fixRmOverlay(ctx)) || fixRegister(ctx, check.register, { columns: check.columns });
      return fixRegister(ctx, check.register, { columns: check.columns, ...(check.blankValues ? { avoidValues: [...check.blankValues] } : {}) });
    case 'rmEvidenceDispositioned':
    case 'rmEvidenceNoneConditional':
    case 'rmEvidenceHasUsable':
      return fixRmEvidence(ctx);
    case 'watchlistDispositioned':
    case 'watchlistReviewed':
    case 'watchlistNoneConditional':
      return fixWatchlists(ctx);
    case 'registerNoBadRows':
      return fixRegister(ctx, check.register, { noBad: { column: check.column, bad: check.badValues } });
    case 'registerSomeRow':
      return fixRegister(ctx, check.register, { some: { column: check.column, values: check.values } });
    case 'nextActionsClosed':
      return fixNextActions(ctx);
    case 'bomHasLines':
    case 'bomIdentityComplete':
      return fixBom(ctx);
    case 'formulaPropertyFilled':
      return fixFormulaProperties(ctx);
    case 'costingStatusRecorded':
      return fixCosting(ctx);
    case 'bomReconciled':
      return fixBomReconciled(ctx);
    case 'studyApprovalsComplete':
      return fixStudyApprovals(ctx);
    case 'artworkClaimsSupported':
      return fixArtworkClaims(ctx);
    case 'marketChecklistRecorded':
      return fixDossier(ctx);
    case 'everyMarket':
      return fixMarketTracks(ctx, check.field);
    case 'aseanChecklistComplete':
      return fixAllComplete(ctx, 'pifChecklistAsean');
    case 'safetyMatrixCoversFormula':
      return fixRegister(ctx, 'formulationSafetyMatrix', { columns: ['coverageRoute', 'safetyDecision'] });
    case 'finalSafetySignOffComplete':
      return fixAllComplete(ctx, 'formulationSafetyFinalSignOff');
    default:
      return false; // identityMarketsRecorded is met at creation; gateSignedOff is handled last; the rest is reported
  }
}

// A critical item whose N/A the engine wrote itself needs the person holding each function the review team names for
// it to acknowledge it. Assigning a function is the Lead's act (the administrator is the Lead), then the same person
// acknowledges as that function, through the real route.
const assignedFunctions = new Set<string>();
async function acknowledgeGeneratedNa(ctx: Ctx, adminId: string, gate: string): Promise<void> {
  const pending = gateReadinessChecklist(project, gate).filter(
    (i) => i.acknowledgement && i.acknowledgement.state !== 'acknowledged' && !i.advisory,
  );
  for (const item of pending) {
    for (const slot of item.acknowledgement!.slots.filter((x) => x.state !== 'acknowledged')) {
      const functionKey = slot.functionKeys[0];
      if (!assignedFunctions.has(functionKey) && slot.holders.length === 0) {
        take(
          await api('PUT', `/projects/${ctx.id}/function-assignees`, {
            assignments: [{ roleKey: functionKey, userId: adminId }],
            expectedVersion: version,
          }),
        );
        assignedFunctions.add(functionKey);
      }
      // A slot another function already holds is acknowledged by that person, which the dev tool cannot be; the
      // functions it assigned itself are all the administrator.
      const holder = slot.holders[0];
      const key = holder?.functionKey ?? functionKey;
      take(
        await api('POST', `/projects/${ctx.id}/readiness-acknowledgements`, {
          gateId: gate,
          itemId: item.id,
          functionKey: key,
          // Acknowledging a generated N/A clears what was entered in a table that does not apply; the seed tool fills tables before it knows.
          confirmClear: true,
          expectedVersion: version,
        }),
      );
    }
  }
}

// ------------------------------------------------------ phase completion ----
// A phase's last gate does not open the next one until the PHASE is complete: every key gate check of its gates done, all eight
// angles covered, and the three phase sign-offs signed. Checks are filled gate by gate (a passed gate's checks are read-only),
// angles once, and the signatures — which need an authenticator and three different people — are written straight to the
// database like the gate signatures.
const lastGateOfPhase = (n: number) => GATES[n - 1] !== undefined && GATES[n]?.phase !== GATES[n - 1].phase;

async function fillGateChecks(ctx: Ctx, n: number): Promise<void> {
  const number = String(n).padStart(2, '0');
  const rows = project.gateChecks.filter((c) => c.gate === number && !((c.done && c.ynna === 'Y') || (c.ynna === 'NA' && c.notes?.trim())));
  if (rows.length === 0) return;
  const updates = rows.map((c) => ({ gate: c.gate, check: c.check, ...(c.market ? { market: c.market } : {}), patch: { done: true, ynna: 'Y', date: today, initials: 'SD', evidenceRef: c.evidenceRef || `${SEED} evidence`, notes: c.notes || `${SEED}: recorded by the seed script` } }));
  for (let i = 0; i < updates.length; i += 25) take(await api('PUT', `/projects/${ctx.id}/gate-checks`, { updates: updates.slice(i, i + 25), expectedVersion: version }));
}

async function fillAngles(ctx: Ctx, phase: number): Promise<void> {
  const closure = project.phaseClosures[phase];
  const done = (closure?.angles ?? []).length > 0 && closure!.angles.every((a) => a.covered && a.ynna === 'Y');
  if (done) return;
  take(
    await api('PUT', `/projects/${ctx.id}/phases/${phase}/angles`, {
      angles: EIGHT_ANGLES.map((angle) => ({ angle, ynna: 'Y', covered: true, date: today, evidenceRef: `${SEED} evidence`, initials: 'SD', comments: `${SEED} covered` })),
      expectedVersion: version,
    }),
  );
}

async function signPhaseDirectly(ctx: Ctx, adminId: string, phase: number): Promise<void> {
  const admin = await prisma.user.findUniqueOrThrow({ where: { id: adminId }, include: { roles: { include: { role: true } } } });
  const roleNames = admin.roles.map((r) => r.role.name).join(', ') || null;
  const initials = ctx.adminName.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() ?? '').join('').slice(0, 4);
  const now = new Date();
  // From Phase 2 on, whatever was done before the phase opened must be accepted by its owner before the phase can close (F13).
  const accepted = phase > 1 ? { preWorkAcceptedBy: ctx.adminName, preWorkAcceptedDate: now } : {};
  const closure = await prisma.phaseClosure.upsert({ where: { projectId_phase: { projectId: ctx.id, phase } }, create: { projectId: ctx.id, phase, ...accepted }, update: accepted });
  for (const role of ['Prepared by', 'Reviewed by', 'Approved by']) {
    const data = {
      assignedToUserId: adminId,
      name: ctx.adminName,
      initials,
      date: now,
      decision: 'Proceed',
      comments: `${SEED}: signed by the seed script`,
      signedByUserId: adminId,
      signedAt: now,
      roleAtSigning: roleNames,
      recordVersion: version,
      signatureVerifiedAt: now,
    };
    const existing = await prisma.signOff.findFirst({ where: { phaseClosureId: closure.id, role } });
    if (existing) await prisma.signOff.update({ where: { id: existing.id }, data });
    else await prisma.signOff.create({ data: { phaseClosureId: closure.id, role, ...data } });
  }
  await prisma.project.update({ where: { id: ctx.id }, data: { version: { increment: 1 } } });
}

// ----------------------------------------------------- gate completion ----
async function completeGateFlow(ctx: Ctx, gate: string): Promise<void> {
  const record = project.gates.find((g) => g.gateId === gate)!;
  const patch = {
    status: 'Complete',
    owner: ctx.adminName,
    dueDate: today,
    evidenceLink: `https://example.com/seed/${gate}`,
    notes: record.notes || `${SEED}: gate completed by the seed script`,
  };
  take(await api('PUT', `/projects/${ctx.id}/gates/${gate}`, { ...patch, expectedVersion: version }));
}

// The second bypass: the closing act on every register the gate must see closed (Review owner + Co-sign) needs an
// authenticator code from two different people, so it is written straight to the database as well. The hash is the
// one the server compares on every read, so a closure written here does not read as stale.
async function closeRegisters(ctx: Ctx, adminId: string, gate: string): Promise<void> {
  const item = gateReadinessChecklist(project, gate).find((i) => i.id === 'unclosed-registers');
  const keys = (item?.list?.rows ?? []).filter((r) => !r.done).map((r) => r.key);
  const now = new Date();
  for (const key of keys) {
    // The hash is the SERVER's (its own preview of what the closer would sign): the envelope the tool holds carries derived cells that the server hashes before
    // deriving them, so a hash computed here can differ for a register with machine-written columns (the caution list).
    const hash = ((await api('GET', `/projects/${ctx.id}/registers/${encodeURIComponent(key)}/close/preview?gateId=${gate}`)) as { hash?: string }).hash ?? registerContentHashOf(project, key, gate);
    const closure = await prisma.registerClosure.upsert({
      where: { projectId_registerKey_gateId: { projectId: ctx.id, registerKey: key, gateId: gate } },
      create: { projectId: ctx.id, registerKey: key, gateId: gate },
      update: {},
    });
    for (const role of registerClosureRoles(REGISTER_CONFIGS.find((c) => c.key === key)!, gate)) {
      const data = {
        name: ctx.adminName,
        signedByUserId: adminId,
        signedAt: now,
        recordVersion: version,
        signatureVerifiedAt: now,
        contentHash: hash ?? null,
      };
      await prisma.registerClosureSignOff.upsert({
        where: { closureId_role: { closureId: closure.id, role } },
        create: { closureId: closure.id, role, ...data },
        update: data,
      });
    }
  }
  if (keys.length > 0) await reload(ctx.id);
}

// The one bypass: three signatures and the gate decision, written straight to the database (see the header).
// `leaveApproval` stops short of the third signature: Prepared by and Reviewed by are signed, Approved by is only
// nominated, and the gate decision is not recorded — the state in which the approver has one click left.
async function signGateDirectly(ctx: Ctx, adminId: string, gate: string, leaveApproval = false): Promise<void> {
  const admin = await prisma.user.findUniqueOrThrow({ where: { id: adminId }, include: { roles: { include: { role: true } } } });
  const roleNames = admin.roles.map((r) => r.role.name).join(', ') || null;
  const initials = ctx.adminName.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() ?? '').join('').slice(0, 4);
  // The signed snapshot is taken from the project exactly as the server will read it, so the signatures are not stale.
  const now = new Date();
  // Gates 10-12 are signed once per active market (a lane); every other gate has the one market-less lane.
  for (const lane of gateSignOffMarkets(project, gate)) {
  const market = lane ?? null;
  // A per-market lane belongs to the CURRENT formula version (F4): the older versions' signatures attest to a different formula.
  const current = market ? await prisma.formulaVersion.findFirst({ where: { projectId: ctx.id, version: project.formulaVersion } }) : null;
  const laneVersion = current ? { formulaVersionId: current.id } : {};
  const snapshot = gateEvidenceSnapshot(project, gate, lane);
  for (const role of GATE_SIGNOFF_ROLES) {
    const existing = await prisma.gateSignOff.findFirst({ where: { projectId: ctx.id, gateId: gate, market, role } });
    if (leaveApproval && role === 'Approved by') {
      if (!existing) await prisma.gateSignOff.create({ data: { projectId: ctx.id, gateId: gate, market, role, assignedToUserId: adminId, ...laneVersion } });
      else await prisma.gateSignOff.update({ where: { id: existing.id }, data: { assignedToUserId: adminId } });
      continue;
    }
    const data = {
      assignedToUserId: adminId,
      signedByUserId: adminId,
      name: ctx.adminName,
      initials,
      signedAt: now,
      roleAtSigning: roleNames,
      decision: 'Proceed',
      comment: `${SEED}: signed by the seed script`,
      signatureVerifiedAt: now,
      snapshot: snapshot as never,
      ...laneVersion,
    };
    if (existing) await prisma.gateSignOff.update({ where: { id: existing.id }, data });
    else await prisma.gateSignOff.create({ data: { projectId: ctx.id, gateId: gate, market, role, ...data } });
  }
  }
  if (!leaveApproval) {
    await prisma.gateRecord.update({ where: { projectId_gateId: { projectId: ctx.id, gateId: gate }, }, data: { decision: 'Proceed' } });
  }
  await prisma.project.update({ where: { id: ctx.id }, data: { version: { increment: 1 } } });
}

// Evidence filled for a later gate can change what an earlier, already signed gate attests to: its signature goes stale and the
// next gate stops being the open one. Those signatures are given again before moving on.
async function resignStaleGates(ctx: Ctx, adminId: string, before: number): Promise<void> {
  for (let m = 1; m < before; m++) {
    const earlier = gateId(m);
    const rec = project.gates.find((g) => g.gateId === earlier);
    if (isGatePassed(project, earlier) || rec?.status !== 'Complete' || rec.decision !== 'Proceed') continue;
    await closeRegisters(ctx, adminId, earlier);
    await reload(ctx.id);
    await signGateDirectly(ctx, adminId, earlier, false);
    await reload(ctx.id);
    console.log(`Gate ${m}: signatures given again — ${isGatePassed(project, earlier) ? 'PASSED' : 'still NOT passed'}`);
  }
}

// ---------------------------------------------------------------- main ----
async function main() {
  const pinned = (process.env.PINNED_ADMINS ?? '').split(',').map((s) => s.trim()).filter(Boolean)[0];
  if (!pinned) die('PINNED_ADMINS is empty in apps/api/.env — there is no administrator to act as.');
  const admin = await prisma.user.findFirst({ where: { email: { equals: pinned, mode: 'insensitive' } } });
  if (!admin) die(`The pinned administrator ${pinned} has no user row yet — start the API once so it is created.`);
  const adminName = admin.displayName;
  cookie = `mbc360_session=${signJwt({ sub: admin.id }, secret, { expiresIn: 3600 })}`;
  try {
    await api('GET', '/projects');
  } catch (err) {
    die(`Cannot reach the API at ${API} as ${pinned}: ${(err as Error).message}`);
  }

  const existingProject = flag('project');
  const stamp = Date.now().toString(36).toUpperCase();
  const id = existingProject ?? `${SEED}-G${targetNumber}-${stamp}`;
  const title = flag('name') ?? `Gate ${targetNumber} passed`;
  const reviewers = Object.fromEntries(
    REVIEW_ROLES.map((r) => [r.key, adminName]),
  );
  const ctx: Ctx = { id, adminName };

  if (existingProject) {
    await reload(id);
    console.log(`Using the existing project ${id}`);
  } else {
    take(
      await api(
        'POST',
        '/projects',
        {
          id,
          productCode: id,
          projectLead: adminName,
          productGroup: `${SEED} group`,
          brandCustomer: `${SEED} brand`,
          dateOpened: today,
          targetLaunchDate: new Date(Date.now() + 200 * 86400000).toISOString().slice(0, 10),
          productSku: `[${SEED}] ${title}`,
          ownerDepartment: 'NPD',
          markets: ['Vietnam'],
          reviewers,
        },
        { 'Idempotency-Key': `seed-${id}` },
      ),
    );
  console.log(`Created ${id} (Lead and all 13 reviewers: ${adminName})`);
  }

  for (let n = 1; n <= targetNumber; n++) {
    const gate = gateId(n);
    await resignStaleGates(ctx, admin.id, n);
    // A gate that already passed (the project was adopted with --project, or a Major version reopened only some) is left alone.
    if (existingProject && isGatePassed(project, gate)) {
      // A phase's last gate does not open the next one until the phase itself is complete (key gate checks, angles, three signatures).
      const phase = GATES[n - 1].phase;
      if (lastGateOfPhase(n) && !isPhaseComplete(project, phase)) {
        await fillGateChecks(ctx, n);
        await fillAngles(ctx, phase);
        await signPhaseDirectly(ctx, admin.id, phase);
        await reload(id);
        console.log(`Gate ${n}: already passed — Phase ${phase} ${isPhaseComplete(project, phase) ? 'completed' : `still NOT complete: ${JSON.stringify(phaseCompletionChecklist(project, phase))}`}`);
      } else console.log(`Gate ${n}: already passed`);
      continue;
    }
    // Complete and decided, but no longer passed: something it attests to changed after it was signed (a Major version does that).
    // The data is fine; only the signatures and register closures are out of date, so they are given again.
    const record = project.gates.find((g) => g.gateId === gate);
    if (existingProject && record?.status === 'Complete' && record.decision === 'Proceed') {
      await closeRegisters(ctx, admin.id, gate);
      await reload(id);
      await signGateDirectly(ctx, admin.id, gate, false);
      await reload(id);
      const passedAgain = isGatePassed(project, gate);
      console.log(`Gate ${n}: signatures given again — ${passedAgain ? 'PASSED' : 'still NOT passed (see the readiness panel)'}`);
      if (!passedAgain) {
        for (const item of gateReadinessChecklist(project, gate).filter((i) => !i.satisfied && !i.advisory)) console.error(`   - ${item.id}: ${item.label}`);
        console.error('   lanes: ' + JSON.stringify(unsignedGateLanes(project, gate)));
        console.error('   loaded: ' + JSON.stringify(project.gateSignOffs.filter((g) => g.gateId === gate).map((g) => [g.market, g.role, !!g.signedAt])));
        process.exit(2);
      }
      continue;
    }
    await answerAssessments(ctx, n);
    const items = GATE_READINESS[gate] ?? [];
    // The gate's own three-signature item is satisfied last, by signGateDirectly.
    const signOffIds = new Set(items.filter((c) => c.check.kind === 'gateSignedOff').map((c) => c.id));
    for (let pass = 1; pass <= 8; pass++) {
      const open = gateReadinessChecklist(project, gate).filter((i) => !i.satisfied && !i.advisory);
      const fixable = open.filter((i) => !signOffIds.has(i.id) && i.id !== 'unclosed-registers');
      if (fixable.length === 0) break;
      let wrote = false;
      for (const item of fixable) {
        const config = items.find((c) => c.id === item.id);
        // These two read a trigger that is "not yet assessed" until the data below exists, so they are fixed by item.
        if (item.id === 'sg12-change-links') wrote = (await fixChangeAssessments(ctx)) || wrote;
        else if (item.id === 'sg12-pms-baseline') wrote = (await fixLaunchDates(ctx)) || wrote;
        else if (config) wrote = (await fix(ctx, config.check)) || wrote;
        else if (/next-actions?$/.test(item.id)) wrote = (await fixNextActions(ctx)) || wrote;
      }
      if (!wrote) break;
    }
    await acknowledgeGeneratedNa(ctx, admin.id, gate);
    const left = gateReadinessChecklist(project, gate).filter((i) => !i.satisfied && !i.advisory && !signOffIds.has(i.id) && i.id !== 'unclosed-registers');
    if (left.length > 0) {
      console.error(`\n⚠ Gate ${n}: ${left.length} readiness item(s) the script could not fill:`);
      for (const item of left) console.error(`   - ${item.id}: ${item.label}`);
      console.error(`The project ${id} was created and filled as far as possible; it stops here.`);
      process.exit(2);
    }
    // Every key gate check of this gate (not only the ones its readiness reads) and, at a phase's last gate, the eight angles.
    await fillGateChecks(ctx, n);
    if (lastGateOfPhase(n)) await fillAngles(ctx, GATES[n - 1].phase);
    await resignStaleGates(ctx, admin.id, n);
    await closeRegisters(ctx, admin.id, gate);
    await completeGateFlow(ctx, gate);
    // --ready applies to the TARGET gate only; every earlier gate is passed in full.
    const readyOnly = has('ready') && n === targetNumber;
    await signGateDirectly(ctx, admin.id, gate, readyOnly);
    await reload(id);
    if (lastGateOfPhase(n) && !readyOnly) {
      await signPhaseDirectly(ctx, admin.id, GATES[n - 1].phase);
      await reload(id);
      if (!isPhaseComplete(project, GATES[n - 1].phase)) console.error(`   Phase ${GATES[n - 1].phase} is NOT complete: ${JSON.stringify(phaseCompletionChecklist(project, GATES[n - 1].phase))}`);
    }
    if (readyOnly) {
      const still = gateReadinessChecklist(project, gate).filter((i) => !i.satisfied && !i.advisory);
      const onlyApproval = still.length === 1 && signOffIds.has(still[0].id);
      console.log(`Gate ${n}: readiness met, Prepared by and Reviewed by signed — ${onlyApproval ? 'only the Approved by signature is left' : 'NOT as expected, still open:'}`);
      if (!onlyApproval) {
        for (const item of still) console.error(`   - ${item.id}: ${item.label}`);
        process.exit(2);
      }
      console.log(`
✔ Done. Open it at  /#/projects/${id}   (Gate ${n} waits for the Approved by signature)`);
      return;
    }
    const ok = isGatePassed(project, gate);
    console.log(`Gate ${n}: readiness met, signed, ${ok ? 'PASSED' : 'NOT passed (see the readiness panel)'}`);
    if (!ok) {
      const still = gateReadinessChecklist(project, gate).filter((i) => !i.satisfied);
      for (const item of still) console.error(`   - ${item.id}: ${item.label}`);
      process.exit(2);
    }
  }
  console.log(`\n✔ Done. Open it at  /#/projects/${id}   (${GATES.find((g) => g.id === gateId(targetNumber))?.name ?? ''} passed)`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
