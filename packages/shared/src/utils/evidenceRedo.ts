// Which evidence has to be redone when a Major formula version replaces the one it was recorded for (2026-12-07, project owner's design).
//
// A Major version reopens Gates 04-12 and clears the signatures, but the evidence under those gates stays, so a check that only asked "is it filled in"
// let the new version pass on the old version's stability, preservative-efficacy and safety data. The decision of what no longer holds is a judgement, so it
// is recorded by a person — Quality / change-control — against the master change that creates the version, not guessed by the software:
//   - the list of evidence types is the registers Gates 05-11 read (`evidenceRedoCatalog`);
//   - a type that carries a formula-version column and has rows recorded against a version is SUGGESTED as "Redo" (a clear sign); every other type
//     starts as "Reuse";
//   - keeping a suggested type as "Reuse" needs a written reason;
//   - the gates then read the decision: a "Redo" type is satisfied by rows recorded against the new version's Major lineage (or, for a register with
//     no version column, by the function holder saying it was redone).
// Which types are listed, what counts as a clear sign and who confirms are our readings. [ASSUMPTION: R6-Q58]
import type { ChangeRecord, EvidenceRedoItem, ProjectData } from '../types';
import { isChangeOpen } from '../config/changeTriggers';
import { isFormulationChange } from './changeViews';
import { REGISTER_CONFIGS } from '../config/registers';
import { REGISTER_READS_BY_GATE } from '../config/registerColumnReads';
import { CHANGE_TRIAGE_FUNCTION_KEYS } from './changeTriage';

export const EVIDENCE_REDO_DECISIONS = ['Redo', 'Reuse'] as const;
// The gates a Major version reopens whose evidence describes the formula itself. Gate 04 screens materials and Gate 12 is post-market.
export const EVIDENCE_REDO_GATE_IDS = ['SG05', 'SG06', 'SG07', 'SG08', 'SG09', 'SG10', 'SG11'] as const;
// Who records the decision and confirms a register without a version column was redone: the same function that triages the change.
export const EVIDENCE_REDO_FUNCTION_KEYS = CHANGE_TRIAGE_FUNCTION_KEYS;

// Registers whose own readiness check already compares each row's version to the project's current one (the Release Authorisation, the Released Label
// Control and the approved artwork record), so a Major version cannot be satisfied by an earlier version's rows there. They are not listed for a decision.
// sweep S10 of `verify:readiness` reads this list.
export const VERSION_MATCHED_REGISTERS: readonly string[] = ['releaseAuthorisation', 'releasedLabelRegister', 'packagingSpecsArtwork'];

// The safety sign-offs of the formula are seeded (`mode: 'fixed'`) registers, which the catalogue used to leave out — so a Major version could pass Gate 07
// and Gate 10 on the Final Safety Sign-off, the Product Safety Profile and the Safety / Medical Summary of the version it replaced, and Quality had no way to
// mark them "Redo" (found 2026-12-08 with a mapper-built project, apps/api/scripts/verify-redo-scenarios.ts). They are listed, and START as "Redo": they carry
// no formula-version column to show on their own that they were redone, so keeping one as "Reuse" always needs a written reason and a "Redo" is confirmed by
// the function holder. The other seeded registers stay out: the watch-lists reopen through their own match basis (R5 question 4) and the rest do not describe the
// formula itself. Which seeded registers belong here is our reading. [ASSUMPTION: R6-Q58]
export const EVIDENCE_REDO_SEEDED_REGISTERS: readonly string[] = ['formulationSafetyFinalSignOff', 'formulationSafetyProfile', 'medicalSummary'];

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

// The Gate 9 scale-up / pilot assessment list is not a register, so it is listed beside them. Its entries carry no formula version, so an entry written
// for the version a Major change replaces cannot show on its own that it no longer holds (found 2026-12-08: the Key Gate Check plus that old list
// still satisfied Gate 9). It starts as "Redo" and is confirmed by the function holder like a seeded register. [ASSUMPTION: R6-Q58]
export const SCALE_UP_REDO_KEY = 'scaleUpAssessments';
// Two more records that are not registers and carry no formula version: the costing / commercial feasibility result (Gate 05) and the study approval
// trail (Gate 08). Both were satisfied by what had been recorded for the earlier version. Same handling as the scale-up list. [ASSUMPTION: R6-Q58]
export const COMMERCIAL_REDO_KEY = 'commercialFeasibility';
export const STUDY_REDO_KEY = 'studyApprovals';
export const EVIDENCE_REDO_RECORDS: readonly { key: string; title: string; gate: string; what: string }[] = [
  { key: SCALE_UP_REDO_KEY, title: 'Scale-up and pilot assessment', gate: 'SG09', what: 'scale-up assessment' },
  { key: COMMERCIAL_REDO_KEY, title: 'Costing and commercial feasibility', gate: 'SG05', what: 'costing and feasibility result' },
  { key: STUDY_REDO_KEY, title: 'Study and human-trial approvals', gate: 'SG08', what: 'study approval' },
];
export const isRecordRedoKey = (key: string): boolean => EVIDENCE_REDO_RECORDS.some((r) => r.key === key);

export interface EvidenceRedoType {
  key: string;
  title: string;
  // The gates (among EVIDENCE_REDO_GATE_IDS) whose readiness reads this register.
  gates: string[];
  hasVersionColumn: boolean;
}

let catalogCache: EvidenceRedoType[] | undefined;
export function evidenceRedoCatalog(): EvidenceRedoType[] {
  if (catalogCache) return catalogCache;
  const gatesOf = new Map<string, string[]>();
  for (const gate of EVIDENCE_REDO_GATE_IDS) {
    for (const key of Object.keys(REGISTER_READS_BY_GATE[gate] ?? {})) (gatesOf.get(key) ?? gatesOf.set(key, []).get(key)!).push(gate);
  }
  catalogCache = REGISTER_CONFIGS.filter((c) => gatesOf.has(c.key) && (c.mode !== 'fixed' || EVIDENCE_REDO_SEEDED_REGISTERS.includes(c.key)) && c.key !== 'registerApplicability' && !VERSION_MATCHED_REGISTERS.includes(c.key))
    .map((c) => ({
      key: c.key,
      title: c.title,
      gates: gatesOf.get(c.key)!,
      hasVersionColumn: c.columns.some((col) => col.key === 'formulaVersion'),
    }));
  for (const r of EVIDENCE_REDO_RECORDS) catalogCache.push({ key: r.key, title: r.title, gates: [r.gate], hasVersionColumn: false });
  catalogCache.sort((a, b) => a.gates[0].localeCompare(b.gates[0]) || a.title.localeCompare(b.title));
  return catalogCache;
}

export function evidenceRedoType(key: string): EvidenceRedoType | undefined {
  return evidenceRedoCatalog().find((t) => t.key === key);
}

// The versions of the current Major lineage: the current version, and — while it is a Minor — the versions it was made from, back to the Major that
// started the lineage. A Minor version reopens nothing, so evidence recorded against F2.0 still counts at F2.1.
export interface FormulaLineage {
  versions: Set<string>;
  major?: { version: string; previousVersion: string; linkedChangeId?: string; documentationOnly?: boolean };
}
export function formulaLineage(project: ProjectData): FormulaLineage {
  const records = new Map(project.formulaVersionHistory.map((v) => [v.version, v]));
  const current = {
    version: project.formulaVersion,
    previousVersion: project.currentFormulaVersionRecord?.previousVersion ?? '',
    changeType: project.currentFormulaVersionRecord?.changeType ?? ('Major' as const),
    linkedChangeId: project.currentFormulaVersionRecord?.linkedChangeId,
    documentationOnly: project.currentFormulaVersionRecord?.documentationOnly,
  };
  const versions = new Set<string>([current.version]);
  let cursor: { version: string; previousVersion: string; changeType: 'Major' | 'Minor'; linkedChangeId?: string; documentationOnly?: boolean } = current;
  while (cursor.changeType === 'Minor') {
    const previous = records.get(cursor.previousVersion);
    if (!previous) break;
    versions.add(previous.version);
    cursor = previous;
  }
  return { versions, major: cursor.changeType === 'Major' ? cursor : undefined };
}

// A clear sign that the evidence belongs to one version: the register has a formula-version column and a row says which version it was recorded for.
export function evidenceRedoSuggested(project: ProjectData, key: string): boolean {
  if ((EVIDENCE_REDO_SEEDED_REGISTERS.includes(key) || isRecordRedoKey(key)) && evidenceRedoType(key)) return true;
  const type = evidenceRedoType(key);
  if (!type?.hasVersionColumn) return false;
  return (project.registers[key] ?? []).some((r) => text(r.formulaVersion) !== '');
}

// The decision the screen starts from: every type, "Redo" where there is a clear sign and "Reuse" otherwise.
export function evidenceRedoDefaults(project: ProjectData): EvidenceRedoItem[] {
  return evidenceRedoCatalog().map((t) => ({ key: t.key, decision: evidenceRedoSuggested(project, t.key) ? 'Redo' : 'Reuse' }));
}

// What the submitted list still needs before it can be recorded.
export function evidenceRedoProblems(project: ProjectData, items: readonly EvidenceRedoItem[]): string[] {
  const problems: string[] = [];
  const catalog = evidenceRedoCatalog();
  const seen = new Set<string>();
  for (const item of items) {
    if (!evidenceRedoType(item.key)) problems.push(`"${item.key}" is not a kind of evidence that can be decided`);
    else if (seen.has(item.key)) problems.push(`${evidenceRedoType(item.key)!.title} is listed twice`);
    seen.add(item.key);
    if (!(EVIDENCE_REDO_DECISIONS as readonly string[]).includes(item.decision)) problems.push(`${evidenceRedoType(item.key)?.title ?? item.key}: Redo or Reuse`);
  }
  for (const t of catalog) if (!seen.has(t.key)) problems.push(`a decision for ${t.title}`);
  for (const item of items) {
    const type = evidenceRedoType(item.key);
    if (type && item.decision === 'Reuse' && evidenceRedoSuggested(project, item.key) && text(item.reason) === '') {
      problems.push(
        isRecordRedoKey(item.key)
          ? `${type.title}: why the earlier version's ${EVIDENCE_REDO_RECORDS.find((r) => r.key === item.key)!.what} still holds for the new formula`
          : EVIDENCE_REDO_SEEDED_REGISTERS.includes(item.key)
          ? `${type.title}: why the earlier version's safety conclusion still holds for the new formula`
          : `${type.title}: why the earlier version's evidence still holds (it has rows recorded for a formula version)`,
      );
    }
  }
  return problems;
}

export interface EvidenceRedoGoverning {
  // A Major version created from a master change: its evidence has to be decided. False for the first version, a Minor lineage already past its
  // Major's evidence, a documentation-only correction, or a version no change record is linked to.
  applies: boolean;
  change?: ChangeRecord;
  record?: ChangeRecord['evidenceRedo'];
}
export function evidenceRedoGoverning(project: ProjectData): EvidenceRedoGoverning {
  const { major } = formulaLineage(project);
  if (!major || !major.previousVersion || !major.linkedChangeId || major.documentationOnly) return { applies: false };
  const change = project.changes.find((c) => c.changeId === major.linkedChangeId);
  if (!change) return { applies: false };
  return { applies: true, change, record: change.evidenceRedo };
}

// Has this "Redo" item been redone for the current lineage?
export function evidenceRedone(project: ProjectData, item: EvidenceRedoItem): boolean {
  const type = evidenceRedoType(item.key);
  if (!type) return true;
  if (!type.hasVersionColumn) return text(item.redoneBy) !== '';
  const { versions } = formulaLineage(project);
  return (project.registers[item.key] ?? []).some((r) => versions.has(text(r.formulaVersion)));
}

export interface EvidenceRedoGateState {
  applies: boolean;
  decided: boolean;
  // Titles of the "Redo" evidence this gate reads that has not been redone yet.
  open: string[];
}
export function evidenceRedoGateState(project: ProjectData, gateId: string): EvidenceRedoGateState {
  const g = evidenceRedoGoverning(project);
  if (!g.applies) return { applies: false, decided: true, open: [] };
  if (!g.record) return { applies: true, decided: false, open: [] };
  const open = g.record.items
    .filter((i) => i.decision === 'Redo' && evidenceRedoType(i.key)?.gates.includes(gateId) && !evidenceRedone(project, i))
    .map((i) => evidenceRedoType(i.key)!.title);
  return { applies: true, decided: true, open };
}

// May the decision on this change still be recorded, revised or confirmed? While the change is open (the version may not exist yet), and — so the work
// that follows the version can still be confirmed after the change itself is closed — for as long as it is the change behind the CURRENT Major version.
// Without the second half, a change closed before anyone decided would leave the gates held with no way to release them.
export function evidenceRedoDecisionOpen(project: ProjectData, change: ChangeRecord): boolean {
  if (isChangeOpen(change.status)) return true;
  const g = evidenceRedoGoverning(project);
  return g.applies && g.change?.changeId === change.changeId;
}

// A formulation change cannot be approved to go ahead until Quality / change-control has recorded which evidence no longer holds for the version it will
// create. Asked at that step because it is the last one before the version can exist and by then the impact is triaged and every technical area assessed; it
// also means the decision is on record before the change is ever closed. A change implemented before it was recorded is reviewed instead (it has no
// approval step to wait at), and one with no stored decision is the only thing refused. Returns what to tell the person, or undefined. [ASSUMPTION: R6-Q58]
export function evidenceRedoMissingForApproval(stored: ChangeRecord | undefined): string | undefined {
  if (!stored || stored.retrospective || !isFormulationChange(stored) || stored.evidenceRedo) return undefined;
  return `${stored.changeId}: Quality / change-control has not yet recorded which evidence no longer holds for the new formula version — open the Assessment tab and decide it first`;
}
