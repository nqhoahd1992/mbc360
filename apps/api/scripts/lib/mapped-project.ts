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
}

export interface MappedProjectOptions {
  // Oldest first, exactly as the server loads them (the newest is the current version).
  versions?: FixtureVersion[];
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
    majorCriteria: [],
    bomLines: [],
  }));
  const given: Record<string, unknown> = { ...COLUMNS, formulaVersions: versions, ...(options.rows ?? {}) };
  const row = new Proxy(given, {
    get(target, key) {
      if (typeof key !== 'string') return undefined;
      if (key in target) return target[key];
      if (key in PROJECT_INCLUDE && !ONE_TO_ONE.has(key)) return [];
      return null;
    },
  });
  const reference = { marketProfiles: [], rawMaterialRisk: [], claimsLibrary: [], restrictedCaution: [], piNames: [] };
  return toProjectData(row as never, [], reference as never);
}
