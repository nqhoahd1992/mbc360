// The gate-scoped evidence snapshot a signature attests to (Round 4 question
// 29(1), built 2026-08-29).
//
// The answer rules out the obvious cheap option in its own words — "a project-wide
// save counter is not sufficient" — which is exactly what the phase sign-off's
// `recordVersion` (`projects.version`) is. A counter can say something changed; it
// cannot say WHAT, and the answer requires "the system identifies what changed".
// So a snapshot is stored in full and diffed, not hashed.
//
// The eight components the answer lists map onto ProjectData like this:
//   gate status + proposed decision      -> the GateRecord's status, plus each
//                                           signature's own recorded decision —
//                                           see the note on GateEvidenceSnapshot
//                                           for why the gate record's `decision`
//                                           is deliberately NOT in here
//   gate checks                          -> gateChecks rows for this gate
//   applicable checklist results         -> checklist sections and requirement
//                                           rows tagged with this gate
//   mandatory / triggered register state -> a digest of every register the gate's
//                                           readiness rules read
//   evidence links + document revisions  -> the gate's own link
//   open actions and conditions          -> openNextActions for this gate
//   formula version where relevant       -> project.formulaVersion
//   market + artwork version where rel.  -> the lane's market + artwork register
//
// Deliberately NOT the readiness engine's verdict list, although that would have
// been the shortest route to "applicable checklist results": the snapshot would
// then contain the sign-off item itself, and deciding whether a gate is signed off
// would require evaluating a snapshot that answers that very question. Reading the
// underlying records directly has no such loop, and it is closer to what the
// answer names — evidence, not our conclusion about it.
//
// The BOUNDARY is a judgement: everything the readiness engine reads for this
// gate, plus the six extras above — not the whole project, and not every register
// in the app. A narrower snapshot would let evidence change under a signature; a
// wider one would invalidate signatures for edits to gates that have nothing to
// do with this one [ASSUMPTION: R5-Q7].
import { MARKET_CHECKLIST_SECTION } from './marketChecklist';
import type { GateEvidenceSnapshot, GateFullRecord, ProjectData, RegisterRow } from '../types';
import { PHASE_CONFIGS } from '../config/phases';
import { REGISTER_CONFIGS } from '../config/registers';
import { REGISTER_APPLICABILITY } from '../config/registerApplicability';
import { NEXT_ACTION_PRIORITIES, NEXT_ACTION_TERMINAL_STATUSES } from '../types';
import { gateOrder, gateRefGateIds } from './gateRefs';
import { reviewedValue } from './acceptedConditions';
import { columnsByAccountability, registersReadByGate } from './registerColumnGates';
import { projectSliceDigests } from './projectSlices';

// Deliberately NOT imported from gateProgress, which is a one-line filter there:
// gateProgress reads THIS module (the `gateSignedOff` check needs the snapshot to
// decide staleness), and a module cycle that happens to work because both sides
// only touch each other inside function bodies is a trap for whoever edits it
// next.

const ARTWORK_REGISTER = 'packagingSpecsArtwork';

// Every register the gate's readiness reads — generic checks AND the bespoke ones and the
// triggers, which the old walk over `'register' in check` could not see. Measured, see
// registerColumnGates.ts.
export function registersReadAtGate(gateId: string): string[] {
  return registersReadByGate(gateId);
}

// The rows of a register that a gate's signature is accountable for. Only the applicability decisions need it: each is about ANOTHER register, so a decision
// belongs to the first gate that register is asked for at, and recording one for a Gate 3 register must not make the signatures of Gate 2 stale (found 2026-12-02,
// walking a project through the screens: it reopened a passed Gate 2). Rows are ordered by the register they decide, not by when they were saved.
function rowsAccountableAt(key: string, allRows: RegisterRow[], gateId: string, market?: string): RegisterRow[] {
  // A market's lane attests to the product's rows and its own market's, not another market's (found 2026-12-02: approving the Vietnam artwork was refused because
  // the Australia lane's signature covered it). A row with no market belongs to every market.
  const rows = market ? allRows.filter((r) => { const m = String(r.market ?? '').trim(); return m === '' || m === market; }) : allRows;
  if (key !== 'registerApplicability') return rows;
  const number = Number(gateId.replace('SG', ''));
  const first = (title: string): number => {
    const config = REGISTER_CONFIGS.find((c) => c.title === title);
    const ref = (config && REGISTER_APPLICABILITY[config.key]?.gate) || config?.gate;
    const ids = gateRefGateIds(ref?.replace(/SG/g, '')).map((g) => Number(g.replace('SG', '')));
    return ids.length > 0 ? Math.min(...ids) : 99;
  };
  return rows.filter((r) => first(String(r.register ?? '')) <= number).sort((a, b) => String(a.register ?? '').localeCompare(String(b.register ?? '')));
}

// A register reduced to one stable string. Column order comes from CONFIG, not
// from the row's own key order, so re-saving a row cannot look like a change just
// because the JSON came back with its keys shuffled.
function digestRegister(config: { columns: { key: string }[] } | undefined, rows: RegisterRow[]): string {
  const columns = config?.columns.map((c) => c.key) ?? [];
  return rows
    .map((row) =>
      (columns.length > 0 ? columns : Object.keys(row).sort())
        .map((key) => `${key}=${String(row[key] ?? '')}`)
        .join('|'),
    )
    .join('\n');
}

// Checklist sections whose own gate is this one, each reduced to which options are
// ticked and at what status. A section is included by its CONFIG gate, so a
// section that moves gate cannot silently drop out of a signature's scope.
function digestChecklists(project: ProjectData, gateNumber: string, market?: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const config of Object.values(PHASE_CONFIGS)) {
    for (const section of config.checklistSections) {
      // A section can span gates ('08-09'); the later gate owns it, as for a register column
      // (registerColumnGates.ts), so it is signed at the LAST gate of its list. Comparing the
      // raw string, as this did, meant a section tagged '08-09' belonged to no gate at all and
      // was never in any signature.
      const owners = gateRefGateIds(section.gate);
      if (owners.length === 0 ? section.gate !== gateNumber : owners[owners.length - 1] !== `SG${gateNumber}`) continue;
      out[section.key] = (project.checklists[section.key] ?? [])
        .filter((i) => !market || !i.market || i.market === market)
        .map((i) => `${i.label}${i.market ? `@${i.market}` : ''}=${i.selected ? 'Y' : 'N'}/${i.status}/${i.isPrimary ? 'P' : ''}/${i.evidenceLink ?? ''}`)
        .join('|');
    }
  }
  return out;
}

// Requirement ROWS tagged with this gate — not whole sections, because a single
// section can span several gates (Phase 3's compartments are all gate 07, but
// `infantTesting` is 08 and 09).
function digestRequirements(project: ProjectData, gateNumber: string, market?: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [section, rows] of Object.entries(project.requirements)) {
    // A lane's signature attests to the product's rows and its own market's, not another market's.
    const mine = rows.filter((r) => r.gate === gateNumber && (!market || !r.market || r.market === market));
    if (mine.length === 0) continue;
    out[section] = mine
      .map((r) => `${r.requirement}${r.market ? `@${r.market}` : ''}=${r.status}/${r.priority ?? ''}/${r.naRationale ?? ''}/${r.ynna ?? ''}/${r.evidenceLink ?? ''}`)
      .join('|');
  }
  return out;
}

// A register reduced to the columns given, row by row. Rows are named by position: once any
// column of a register is frozen rows can no longer be added, removed or reordered, so a position
// stays the same row for as long as a signature that covers it can be current.
function digestRegisterCells(rows: RegisterRow[], columns: string[], idKey?: string): string {
  if (idKey) return digestLivingRows(rows, columns, idKey);
  return rows
    .map((row, index) => [`#${index}`, ...columns.map((key) => `${key}=${String(row[key] ?? '')}`)].join('|'))
    .join('\n');
}

// A register that keeps taking rows at later gates (the Evidence Search Register is used at Gates 2, 5 and 10 and "updated until Gate 10") is a living record:
// a row added at Gate 5 is a later gate's data and must not make the signature of Gate 2 stale (found 2026-12-02: adding searches at Gate 5 reopened Gate 2 and,
// with it, every gate after it). Its rows are therefore named by their own id and compared by id: a signed row that has changed or gone is a change, a new row
// is not. A new row that breaks what an earlier gate needs still reopens that gate, because readiness is read live.
const LIVING_MARK = '@';
function digestLivingRows(rows: RegisterRow[], columns: string[], idKey: string): string {
  const lines = rows
    .map((row, index) => {
      const id = String(row[idKey] ?? '').trim() || `row${index}`;
      // `#index` stays in the line so a signature taken before this format existed (position-named rows) can still be compared on its own terms.
      return [`${LIVING_MARK}${id}`, `#${index}`, ...columns.map((key) => `${key}=${String(row[key] ?? '')}`)].join('|');
    })
    .sort();
  return [LIVING_MARK, ...lines].join('\n');
}
function livingLines(digest: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const line of digest.split('\n')) {
    if (line.length < 2 || !line.startsWith(LIVING_MARK)) continue;
    const bar = line.indexOf('|');
    map.set(line.slice(1, bar > 0 ? bar : undefined), line);
  }
  return map;
}
// Did a register's signed content change? A living register ignores rows added since; anything else is compared whole.
function registerDigestDiffers(before: string, after: string): boolean {
  if (before.startsWith(LIVING_MARK) && after.startsWith(LIVING_MARK)) {
    const now = livingLines(after);
    for (const [id, line] of livingLines(before)) if (now.get(id) !== line) return true;
    return false;
  }
  // A signature taken before rows were named by id holds position-named lines: compare it the way it was taken.
  // A signature taken while the register had NO rows holds nothing to compare: rows that arrived since are later gates' data, never a change.
  if (before === '' && after.startsWith(LIVING_MARK)) return false;
  if (!before.startsWith(LIVING_MARK) && after.startsWith(LIVING_MARK)) return before !== livingAsPositional(after);
  return before !== after;
}
function livingAsPositional(digest: string): string {
  return digest
    .split('\n')
    .filter((l) => l.length > 1 && l.startsWith(LIVING_MARK))
    .map((l) => ({ at: Number(/^[^|]*\|#(\d+)/.exec(l)?.[1] ?? 0), line: l.slice(l.indexOf('|') + 1) }))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.line)
    .join('\n');
}
// A BOM digest taken before `reconciled` was left out of it still carries the flags: compare it without them.
function sliceDigestDiffers(name: string, before: string, after: string): boolean {
  if (name !== 'bom') return before !== after;
  const strip = (d: string) => d.replace(/"reconciled":(?:true|false|null),?/g, '').replace(/,}/g, '}');
  return strip(before) !== strip(after);
}
// The register's own id column, where it has one, so its rows can be named by it.
function livingIdKey(key: string): string | undefined {
  const config = REGISTER_CONFIGS.find((c) => c.key === key);
  if (!config || config.mode !== 'register' || config.closedWith || gateRefGateIds(config.gate).length < 2) return undefined;
  return config.columns.find((c) => c.autoId)?.key;
}

const GATE_RECORD_FIELDS = [
  'owner',
  'dueDate',
  'notes',
  'gapCriticality',
  'gapImpactCategory',
  'gapAssessor',
  'gapAssessmentDate',
  'gapRationale',
  'gapEvidenceLink',
  'gapRequiredAction',
  'gapActionOwner',
  'gapLinkedNextActionId',
  'gapResolution',
  'gapResolvedBy',
  'gapResolvedAt',
] as const;
const GATE_CHECK_DETAIL_FIELDS = ['date', 'evidenceRef', 'methodRef', 'internalLink', 'initials'] as const;

// What the gate's own page shows beyond the lists above. Sections are chosen by the same ownership
// rule as `digestChecklists`, so a section that moves gate cannot silently drop out of a signature.
function gateFullRecord(project: ProjectData, gateId: string, gateNumber: string, market?: string): GateFullRecord {
  const record = project.gates.find((g) => g.gateId === gateId);
  const gate: Record<string, string> = {};
  for (const f of GATE_RECORD_FIELDS) gate[f] = String((record as Record<string, unknown> | undefined)?.[f] ?? '');

  const gateChecks: GateFullRecord['gateChecks'] = {};
  for (const c of project.gateChecks.filter((x) => x.gate === gateNumber && (!market || !x.market || x.market === market))) {
    gateChecks[c.market ? `${c.check} (${c.market})` : c.check] = Object.fromEntries(GATE_CHECK_DETAIL_FIELDS.map((f) => [f, String(c[f] ?? '')]));
  }

  const checklists: GateFullRecord['checklists'] = {};
  const requirements: GateFullRecord['requirements'] = {};
  for (const config of Object.values(PHASE_CONFIGS)) {
    for (const section of config.checklistSections) {
      const owners = gateRefGateIds(section.gate);
      if (owners.length === 0 ? section.gate !== gateNumber : owners[owners.length - 1] !== gateId) continue;
      checklists[section.key] = (project.checklists[section.key] ?? [])
        .filter((i) => !market || !i.market || i.market === market)
        .map((i) => ({
        label: i.market ? `${i.label} (${i.market})` : i.label,
        owner: i.ownerFunction ?? '',
        notes: i.notes ?? '',
      }));
    }
  }
  for (const [section, rows] of Object.entries(project.requirements)) {
    const mine = rows.filter((r) => r.gate === gateNumber && (!market || !r.market || r.market === market));
    if (mine.length === 0) continue;
    requirements[section] = mine.map((r) => ({
      requirement: r.market ? `${r.requirement} (${r.market})` : r.requirement,
      requirementText: r.requirementText ?? '',
      minimumRequirement: r.minimumRequirement ?? '',
      rationale: r.rationale ?? '',
      owner: r.owner ?? '',
      notes: r.notes ?? '',
    }));
  }
  return {
    gate,
    ...(gateId === 'SG01'
      ? {
          request: {
            requesterName: project.identity.requesterName ?? '',
            requesterDepartment: project.identity.requesterDepartment ?? '',
          },
        }
      : {}),
    gateChecks,
    checklists,
    requirements,
  };
}

export function gateEvidenceSnapshot(
  project: ProjectData,
  gateId: string,
  market?: string,
): GateEvidenceSnapshot {
  const record = project.gates.find((g) => g.gateId === gateId);
  const gateNumber = gateId.replace('SG', '');
  const registers: Record<string, string> = {};
  for (const key of registersReadAtGate(gateId)) {
    registers[key] = digestRegister(
      REGISTER_CONFIGS.find((c) => c.key === key),
      rowsAccountableAt(key, project.registers[key] ?? [], gateId, market),
    );
  }
  const registerCells: Record<string, string> = {};
  const registerLater: Record<string, string> = {};
  for (const key of registersReadAtGate(gateId)) {
    const { settled, later } = columnsByAccountability(gateId, key);
    registerCells[key] = digestRegisterCells(rowsAccountableAt(key, project.registers[key] ?? [], gateId, market), settled, livingIdKey(key));
    registerLater[key] = digestRegisterCells(rowsAccountableAt(key, project.registers[key] ?? [], gateId, market), later);
  }
  const artworkRows = project.registers[ARTWORK_REGISTER] ?? [];
  const slices = projectSliceDigests(project, gateId);
  return {
    gateId,
    ...(market ? { market } : {}),
    status: record?.status ?? 'Not Started',
    checklists: digestChecklists(project, gateNumber, market),
    requirements: digestRequirements(project, gateNumber, market),
    gateChecks: project.gateChecks
      .filter((c) => c.gate === gateNumber && (!market || !c.market || c.market === market))
      .map((c) => ({ check: c.market ? `${c.check} (${c.market})` : c.check, done: c.done, ynna: c.ynna, ...(c.notes ? { notes: c.notes } : {}) })),
    evidenceLinks: [record?.evidenceLink ?? ''].filter((l) => l !== ''),
    registers,
    registerCells,
    registerLater,
    projectData: slices.settled,
    projectDataLater: slices.later,
    fullRecord: gateFullRecord(project, gateId, gateNumber, market),
    openActions: project.nextActions
      .filter((a) => a.gateId === gateId && (!market || !a.market || a.market === market) && !NEXT_ACTION_TERMINAL_STATUSES.includes(a.status))
      .map((a) => ({
        id: a.id,
        title: a.description,
        status: a.status,
        priority: a.priority,
        ...(a.owner ? { owner: a.owner } : {}),
        ...(a.dueDate ? { dueDate: a.dueDate } : {}),
        ...(a.completionCriteria ? { completionCriteria: a.completionCriteria } : {}),
      })),
    // Only from Gate 05 on: before the formula is locked a version means nothing to the gate, and recording it
    // earlier made a Gate 1-4 signature go stale when somebody created a version on the Formula BOM page.
    ...(gateOrder(gateId) >= gateOrder('SG05') ? { formulaVersion: project.formulaVersion } : {}),
    // "Artwork version where relevant" — only for the per-market gates that carry
    // artwork at all; recording it everywhere would make a Gate 2 signature go
    // stale because somebody edited a label.
    ...(market && artworkRows.length > 0
      ? { artworkVersion: digestRegister(REGISTER_CONFIGS.find((c) => c.key === ARTWORK_REGISTER), rowsAccountableAt(ARTWORK_REGISTER, artworkRows, gateId, market)) }
      : {}),
  };
}

// What changed between the snapshot a signature attests to and the project as it
// stands — question 29(1)'s "the system identifies what changed", in words a
// person can act on rather than a diff of JSON.
// Every Next Action of one gate as it stands now, open or not. The signature snapshot only
// records the OPEN ones (the conditions accepted), so telling "closed since" apart from
// "deleted since" needs the current state of all of them.
export interface GateActionState {
  id: string;
  title: string;
  status: string;
  priority: string;
  // Round 5 question 36: what a non-weakening authorised review moved the wording / priority to — a reviewed change is not an unreviewed rewrite of what
  // the signature accepted.
  reviewedTitle?: string;
  reviewedPriority?: string;
}

export function gateActionStates(project: ProjectData, gateId: string): GateActionState[] {
  return project.nextActions
    .filter((a) => a.gateId === gateId)
    .map((a) => ({
      id: a.id,
      title: a.description,
      status: a.status,
      priority: a.priority,
      reviewedTitle: reviewedValue(project.conditionChanges ?? [], a.id, 'Scope or criteria changed', 'description'),
      reviewedPriority: reviewedValue(project.conditionChanges ?? [], a.id, 'Priority lowered', 'priority'),
    }));
}

// What changed since signing in columns a LATER gate owns. Information only — it never makes a
// signature stale, because that gate is still to finish those columns (SW-5). Empty for a
// signature taken before this was recorded.
export const PROJECT_DATA_LABELS: Record<string, string> = {
  identity: 'Project identity (scope, target users)',
  'identity.markets': 'Project markets',
  bom: 'Formula BOM',
  costing: 'Costing',
  formulaProperties: 'Formula properties',
  studyApprovals: 'Study approval trail',
  marketTracks: 'Market tracking',
  changes: 'Change records',
  postLaunchReviews: 'Post-launch reviews',
  formulaVersionHistory: 'Formula version history',
  'assessments:familyUse': 'Assessment: family use',
  'assessments:administrativeOnly': 'Assessment: administrative-only change',
  'assessments:humanStudy': 'Assessment: human study',
  'assessments:scaleUp': 'Assessment: scale-up risk',
  'assessments:changeControl': 'Assessment: change control',
};

export function snapshotLaterChanges(before: GateEvidenceSnapshot, after: GateEvidenceSnapshot): string[] {
  const out: string[] = [];
  if (before.projectDataLater && after.projectDataLater) {
    for (const [name, digest] of Object.entries(after.projectDataLater)) {
      if (name in before.projectDataLater && before.projectDataLater[name] !== digest) {
        out.push(`${PROJECT_DATA_LABELS[name] ?? name} changed since signing (owned by a later gate or not gate-locked)`);
      }
    }
  }
  if (!before.registerLater || !after.registerLater) return out;
  for (const [key, digest] of Object.entries(after.registerLater)) {
    if (key in before.registerLater && before.registerLater[key] !== digest) {
      out.push(`Register ${key}: columns owned by a later gate changed since signing`);
    }
  }
  return out;
}

// The Gate 2 market list is read from Countries / Markets (SW-74), and a market may be added after Gate 1 without reopening anything
// (Round 5 question 12, `identity.markets` has no owning gate). So for that section only the options' own evidence links are compared:
// which options are ticked, their status and Primary follow the project's markets and must not make a signature stale. Applied to both
// sides, so a signature recorded before this existed (ticks in the digest) is compared on the same terms.
function comparableChecklist(sectionKey: string, digest: string): string {
  if (sectionKey !== MARKET_CHECKLIST_SECTION) return digest;
  return digest
    .split('|')
    .map((entry) => {
      const m = /^([^=]*)=[YN]\/[^/]*\/P?\/(.*)$/.exec(entry);
      return m ? `${m[1]}=${m[2]}` : entry;
    })
    .join('|');
}

export function snapshotChanges(
  before: GateEvidenceSnapshot,
  after: GateEvidenceSnapshot,
  currentActions: GateActionState[],
): string[] {
  const changes: string[] = [];
  if (before.status !== after.status) changes.push(`Gate status: "${before.status}" -> "${after.status}"`);
  // Compared only when both sides recorded it (a gate before 05 never does).
  if (before.formulaVersion !== undefined && after.formulaVersion !== undefined && before.formulaVersion !== after.formulaVersion) {
    changes.push(`Formula version: ${before.formulaVersion} -> ${after.formulaVersion}`);
  }
  if ((before.artworkVersion ?? '') !== (after.artworkVersion ?? '')) {
    changes.push('Packaging / artwork records changed');
  }

  for (const [key, digest] of Object.entries(after.checklists)) {
    // A section the signature never recorded predates it being in scope: not a change.
    if (key in before.checklists && comparableChecklist(key, before.checklists[key]) !== comparableChecklist(key, digest)) {
      changes.push(`Checklist changed: ${key}`);
    }
  }
  for (const [key, digest] of Object.entries(after.requirements)) {
    if ((before.requirements[key] ?? '') !== digest) changes.push(`Requirements changed: ${key}`);
  }

  const beforeChecks = new Map(before.gateChecks.map((c) => [c.check, c]));
  for (const check of after.gateChecks) {
    const was = beforeChecks.get(check.check);
    if (!was) changes.push(`New Key Gate Check: "${check.check}"`);
    else if (was.done !== check.done || was.ynna !== check.ynna || (was.notes ?? '') !== (check.notes ?? '')) {
      changes.push(`Key Gate Check changed: "${check.check}"`);
    }
  }

  // Compared with canonicalJson, never JSON.stringify: the stored snapshot comes back from a Postgres jsonb
  // column, which reorders object keys, and a key-order-sensitive compare called every fresh signature stale.
  // The gate page's own fields, the requester and the free-text columns of its rows. Compared only
  // when the signature recorded them (2026-10-11); an older one is never stale because of them.
  if (before.fullRecord && after.fullRecord) {
    const was = before.fullRecord;
    const now = after.fullRecord;
    const GATE_LABELS: Record<string, string> = { owner: 'Gate owner', dueDate: 'Gate due date', notes: 'Gate notes / blockers' };
    let gap = false;
    for (const f of GATE_RECORD_FIELDS) {
      if ((was.gate[f] ?? '') === (now.gate[f] ?? '')) continue;
      if (GATE_LABELS[f]) changes.push(`${GATE_LABELS[f]} changed`);
      else gap = true;
    }
    if (gap) changes.push('Gap assessment changed');
    if (was.request && now.request) {
      if ((was.request.requesterName ?? '') !== (now.request.requesterName ?? '')) changes.push('Requester name changed');
      if ((was.request.requesterDepartment ?? '') !== (now.request.requesterDepartment ?? '')) changes.push('Requester department changed');
    }
    for (const [check, detail] of Object.entries(now.gateChecks)) {
      if (check in was.gateChecks && canonicalJson(was.gateChecks[check]) !== canonicalJson(detail)) {
        changes.push(`Key Gate Check details changed: "${check}"`);
      }
    }
    for (const [key, rows] of Object.entries(now.checklists)) {
      if (key in was.checklists && canonicalJson(was.checklists[key]) !== canonicalJson(rows)) {
        changes.push(`Checklist owners or notes changed: ${key}`);
      }
    }
    for (const [key, rows] of Object.entries(now.requirements)) {
      if (key in was.requirements && canonicalJson(was.requirements[key]) !== canonicalJson(rows)) {
        changes.push(`Requirement details changed: ${key}`);
      }
    }
  }

  // A signature taken with `registerCells` is compared on what that gate is accountable for
  // (the columns it and earlier gates own, over its own rows). One taken before that existed is compared on the whole-register
  // digest, as it always was — treating it as current would silently weaken it, and treating
  // it as stale would invalidate signatures on evidence nobody has touched.
  if (before.registerCells && after.registerCells) {
    for (const [key, digest] of Object.entries(after.registerCells)) {
      if (registerDigestDiffers(before.registerCells[key] ?? '', digest)) changes.push(`Register changed: ${key}`);
    }
    for (const key of Object.keys(before.registerCells)) {
      if (!(key in after.registerCells)) changes.push(`Register no longer read at this gate: ${key}`);
    }
  } else {
    for (const [key, digest] of Object.entries(after.registers)) {
      if ((before.registers[key] ?? '') !== digest) changes.push(`Register changed: ${key}`);
    }
    for (const key of Object.keys(before.registers)) {
      if (!(key in after.registers)) changes.push(`Register no longer read at this gate: ${key}`);
    }
  }

  // The BOM, costing, assessments and the rest of what readiness reads that is not a register.
  // Compared only when the signature recorded it (older ones did not).
  if (before.projectData && after.projectData) {
    for (const [name, digest] of Object.entries(after.projectData)) {
      if (name in before.projectData && sliceDigestDiffers(name, before.projectData[name], digest)) changes.push(`${PROJECT_DATA_LABELS[name] ?? name} changed`);
    }
  }

  // The open actions of a gate are the CONDITIONS its Approved signature accepted, so what
  // makes a signature stale is changing a condition or adding one — not carrying one out.
  // Closing or cancelling an action, moving its status or reassigning it is fulfilment,
  // and treating it as a change left a gate that passed with conditions unable to close
  // them without Backtrack. Raising a priority is not a change to what was accepted
  // either; whether a Critical action still blocks the gate is the readiness engine's
  // call. [ASSUMPTION: R5-Q59]
  const acceptedIds = new Set(before.openActions.map((a) => a.id));
  const now = new Map(currentActions.map((a) => [a.id, a]));
  const rank = (priority: string) => NEXT_ACTION_PRIORITIES.indexOf(priority as (typeof NEXT_ACTION_PRIORITIES)[number]);
  for (const accepted of before.openActions) {
    const current = now.get(accepted.id);
    const name = accepted.title || accepted.id;
    if (!current) changes.push(`Condition removed: ${name}`);
    else {
      if (current.title !== accepted.title && current.reviewedTitle !== current.title) changes.push(`Condition reworded: ${name}`);
      if (rank(current.priority) < rank(accepted.priority) && current.reviewedPriority !== current.priority) {
        changes.push(`Condition priority lowered: ${name}`);
      }
    }
  }
  for (const action of currentActions) {
    if (NEXT_ACTION_TERMINAL_STATUSES.includes(action.status as never) || acceptedIds.has(action.id)) continue;
    changes.push(`New open action: ${action.title || action.id}`);
  }

  const evidenceBefore = before.evidenceLinks.join('|');
  const evidenceAfter = after.evidenceLinks.join('|');
  if (evidenceBefore !== evidenceAfter) changes.push('Gate evidence link changed');

  return changes;
}

// ---------------------------------------------------------------------------------------------
// The signing preview (2026-10-09, project owner's request).
//
// Before signing, the signer sees the whole snapshot on one screen and the signature is bound to a
// content hash of it. What the hash covers is exactly what the signer is ACCOUNTABLE for: the
// whole-register digest (`registers`) and the parts owned by a LATER gate (`registerLater`,
// `projectDataLater`) are left out. The first duplicates `registerCells` plus `registerLater`; the
// other two are information only (SW-5), and including them would let a later gate's ordinary work
// stop an earlier gate being signed. Other people may therefore keep contributing while a signer is
// reading; only a change to what is being signed stops the submit.
//
// The hash itself is computed by the API (it needs a hash function, and this module is also
// bundled into the browser). Everything that decides WHAT is hashed lives here so both sides agree.
export function gateSnapshotSignedPart(snapshot: GateEvidenceSnapshot): Omit<
  GateEvidenceSnapshot,
  'registers' | 'registerLater' | 'projectDataLater'
> {
  const { registers: _registers, registerLater: _registerLater, projectDataLater: _later, ...signed } = snapshot;
  void _registers;
  void _registerLater;
  void _later;
  return signed;
}

// JSON with object keys sorted at every level, so two equal snapshots always serialise equally
// whatever order their keys were built in.
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

// "#3|rmCode=RM-1|inciName=Aqua" per line -> rows of column -> value. Values that themselves hold
// a '|' or a newline split wrongly; this is only used to word a difference, never to decide one.
function parseCellDigest(digest: string): Record<string, string>[] {
  if (digest === '') return [];
  return digest.split('\n').map((line) => {
    const row: Record<string, string> = {};
    for (const part of line.split('|')) {
      const at = part.indexOf('=');
      if (at > 0) row[part.slice(0, at)] = part.slice(at + 1);
    }
    return row;
  });
}

function describeRegisterDifference(key: string, before: string, after: string): string[] {
  if (before.startsWith(LIVING_MARK) && after.startsWith(LIVING_MARK)) {
    const was = livingLines(before);
    const now = livingLines(after);
    const out: string[] = [];
    for (const [id, line] of was) {
      if (!now.has(id)) out.push(`Register ${key}: ${id} removed`);
      else if (now.get(id) !== line) out.push(`Register ${key}: ${id} changed`);
    }
    return out.length > 0 ? out : [`Register changed: ${key}`];
  }
  const was = parseCellDigest(before);
  const now = parseCellDigest(after);
  const out: string[] = [];
  const rows = Math.max(was.length, now.length);
  for (let i = 0; i < rows; i += 1) {
    if (!was[i]) out.push(`Register ${key}: row ${i + 1} added`);
    else if (!now[i]) out.push(`Register ${key}: row ${i + 1} removed`);
    else {
      for (const column of new Set([...Object.keys(was[i]), ...Object.keys(now[i])])) {
        if ((was[i][column] ?? '') !== (now[i][column] ?? '')) {
          out.push(`Register ${key}: row ${i + 1} "${column}" changed`);
        }
      }
    }
  }
  return out.length > 0 ? out : [`Register changed: ${key}`];
}

// Why a signer's hash no longer matches: what the signer saw against what is there now, in words.
// Stricter than `snapshotChanges` (which deliberately ignores carrying out a condition), because a
// signer who read "Action X — In progress" is entitled to be told it now says "Closed".
export function describeGateContentChanges(seen: GateEvidenceSnapshot, now: GateEvidenceSnapshot): string[] {
  const out = new Set<string>();
  const states: GateActionState[] = now.openActions.map((a) => ({ ...a }));
  for (const change of snapshotChanges(seen, now, states)) {
    // Replaced by the row-level wording below where the register is read cell by cell.
    if (!/^Register changed: /.test(change)) out.add(change);
  }
  if (seen.registerCells && now.registerCells) {
    for (const [key, digest] of Object.entries(now.registerCells)) {
      const before = seen.registerCells[key] ?? '';
      if (registerDigestDiffers(before, digest)) for (const line of describeRegisterDifference(key, before, digest)) out.add(line);
    }
  }
  const seenActions = new Map(seen.openActions.map((a) => [a.id, a]));
  const nowActions = new Map(now.openActions.map((a) => [a.id, a]));
  for (const [id, a] of nowActions) {
    const was = seenActions.get(id);
    if (!was) continue;
    if (was.status !== a.status) out.add(`Action "${a.title || id}": status ${was.status} -> ${a.status}`);
    if (was.priority !== a.priority) out.add(`Action "${a.title || id}": priority ${was.priority} -> ${a.priority}`);
  }
  for (const [id, a] of seenActions) {
    if (!nowActions.has(id)) out.add(`Action "${a.title || id}" is no longer open`);
  }
  return [...out];
}
