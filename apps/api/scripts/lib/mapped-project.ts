// A ProjectData built THROUGH THE REAL MAPPER, the way the server builds it for every request.
//
// Why this exists (2026-12-07): the rule checks used to hand-build a ProjectData object, and a hand-built object can have a shape the server
// never produces. The Gate 9 trigger read `formulaVersionHistory` for the current Major version; the real mapper leaves the CURRENT version
// out of that list, so the trigger never fired for it — and the check stayed green because its fixture put the Major version where the
// server never does. A test that goes through `toProjectData` has the mapper's conventions (what is in the history, what is the "current
// record", which defaults apply) for free.
//
// How it works: `toProjectData` takes a Prisma row with its relations. This builds the smallest row that maps: every relation of
// PROJECT_INCLUDE is an empty list (a one-to-one relation is null) unless a test provides it, and any other column the mapper asks for is
// null. When a new test needs more of the row (a market, a checklist tick, a register row), pass it in `rows`; when the mapper starts to
// need a non-null column, add its default to `COLUMNS` — the failure is a clear exception, never a silent wrong shape.
import { PROJECT_INCLUDE, toProjectData } from '../../src/projects/project-mapper';
import type { ProjectData } from '@mbc360/shared/types';

const DATE = new Date('2026-01-01T00:00:00Z');
const ONE_TO_ONE = new Set(['costing', 'formulaVersionProposal', 'archivedBy', 'stoppedBy']);
const COLUMNS: Record<string, unknown> = {
  id: 'TEST-001',
  createdAt: DATE,
  updatedAt: DATE,
  productCode: 'TEST',
  productSku: 'TEST-SKU',
  projectLead: 'Test Lead',
  dateOpened: DATE,
  targetLaunchDate: DATE,
  version: 1,
};

export interface FixtureVersion {
  version: string;
  // The id of the version this one revises; omit for the first version (F1.0), which the server stores with no change type.
  revises?: string;
  changeType?: 'Major' | 'Minor';
  documentationOnly?: boolean;
  // The master change this version was created from (a Major version of an approved formula).
  linkedChangeId?: string;
}

export interface MappedProjectOptions {
  // Oldest first, exactly as the server loads them (the newest is the current version).
  versions?: FixtureVersion[];
  // Ticked options of checklist sections, by section key: { targetUsers: ['Pregnancy'] }.
  ticks?: Record<string, string[]>;
  // The project's markets, as chosen on the New Project form.
  markets?: string[];
  // Rows of a register, by register key (the row is the data object the register stores).
  registers?: Record<string, Record<string, unknown>[]>;
  // Requirement rows: { section: 'projectRequirements', requirement: 'Target cost or commercial boundary', priority: 'Must' }.
  requirements?: { section: string; requirement: string; priority?: string; status?: string }[];
  // Columns of the project row itself (assessment answers, formula properties, ...): { humanStudyPlanned: 'Yes' }.
  columns?: Record<string, unknown>;
  // Market tracks: { market, actualLaunchDate, launchApproval, ... } (other columns default to "not started").
  marketTracks?: Record<string, unknown>[];
  // Post-market change-control assessments (one per finding).
  changeControlAssessments?: Record<string, unknown>[];
  // The company reference data the rule engine reads (market profiles, raw material risk overlay, ...).
  reference?: Record<string, unknown>;
  // Any further relation rows or columns, keyed as on the Prisma row.
  rows?: Record<string, unknown>;
}

export function mappedProject(options: MappedProjectOptions = {}): ProjectData {
  const versions = (options.versions ?? [{ version: 'F1.0' }]).map((v) => ({
    id: v.version,
    version: v.version,
    createdAt: DATE,
    previousVersionId: v.revises ?? null,
    changeType: v.changeType ?? null,
    documentationOnly: v.documentationOnly ?? false,
    linkedChangeId: v.linkedChangeId ?? null,
    majorCriteria: [],
    bomLines: [],
  }));
  const checklistItems = Object.entries(options.ticks ?? {}).flatMap(([sectionKey, labels]) =>
    labels.map((label, i) => ({ sectionKey, itemOrder: i, label, gate: '02', selected: true, ownerFunction: '', status: 'Y', market: null, isPrimary: false, evidenceLink: null, notes: null })),
  );
  const registerRows = Object.entries(options.registers ?? {}).flatMap(([registerKey, rows]) => rows.map((data, rowOrder) => ({ registerKey, rowOrder, data })));
  const requirementItems = (options.requirements ?? []).map((r, i) => ({
    sectionKey: r.section, itemOrder: i, gate: '02', requirement: r.requirement, market: null, priority: r.priority ?? null, requirementText: null,
    minimumRequirement: '', rationale: '', owner: '', status: r.status ?? 'Not Started', naRationale: null, naAcknowledgements: null, deferralActionId: null,
    scopeChangeId: null, ynna: null, evidenceLink: null, notes: null,
  }));
  const marketTracks = (options.marketTracks ?? []).map((t) => ({
    pifStatus: 'Not Started', regulatoryStatus: 'Not Started', claimsApproval: 'Not Started', launchApproval: 'Not Started', formulaVersionId: null, ...t,
  }));
  const given: Record<string, unknown> = {
    ...COLUMNS,
    formulaVersions: versions,
    checklistItems,
    registerRows,
    requirementItems,
    marketTracks,
    markets: (options.markets ?? []).map((market) => ({ market })),
    changeControlAssessments: options.changeControlAssessments ?? [],
    ...(options.columns ?? {}),
    ...(options.rows ?? {}),
  };
  const row = new Proxy(given, {
    get(target, key) {
      if (typeof key !== 'string') return undefined;
      if (key in target) return target[key];
      if (key in PROJECT_INCLUDE && !ONE_TO_ONE.has(key)) return [];
      return null;
    },
  });
  const reference = { marketProfiles: [], rmRisk: [], claimsLibrary: [], restrictedCaution: [], piNames: [], ...(options.reference ?? {}) };
  return toProjectData(row as never, [], reference as never);
}
