// 2026-12-07: a Major formula version made from a master change must not pass Gates 05-11 on the earlier version's evidence. Quality / change-control records,
// per kind of evidence, "Redo" or "Reuse"; the gates read it. Pure functions on the real rule code. Run: npm run verify:evidence-redo
import { createEmptyProject } from '../../../apps/web/src/store/factory';
import { gateReadinessChecklist } from '../src/utils/gateProgress';
import {
  evidenceRedoCatalog,
  evidenceRedoDecisionOpen,
  evidenceRedoDefaults,
  evidenceRedoGateState,
  evidenceRedoGoverning,
  evidenceRedoMissingForApproval,
  evidenceRedoProblems,
  evidenceRedoSuggested,
  formulaLineage,
} from '../src/utils/evidenceRedo';
import type { ChangeRecord, EvidenceRedoItem, FormulaVersionRecord, ProjectData, RegisterRow } from '../src/types';

let bad = 0;
const t = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !extra ? '' : `   ${extra}`}`);
  if (!ok) bad++;
};

const base = (): ProjectData => createEmptyProject({ id: 'T', productCode: 'T', productSku: 'T', ownerDepartment: 'x', productGroup: 'x', brandCustomer: 'x', projectLead: 'x', dateOpened: '2026-01-01', targetLaunchDate: '2026-12-01', markets: ['Vietnam'], reviewers: {} } as never);
const chg = (over: Partial<ChangeRecord> = {}): ChangeRecord => ({
  changeId: 'CHG-001', projectId: 'T', trigger: 'Ingredient added or removed', triggerId: 'formula-ingredient', productSku: 'T', affectedArea: 'Formula / ingredient',
  riskLevel: 'High', communicationRequired: false, status: 'Approved - Implementation Pending', owner: 'Sam', ...over,
});
const rec = (over: Partial<FormulaVersionRecord>): FormulaVersionRecord => ({ version: 'F1.0', previousVersion: '', date: '2026-01-02', changeType: 'Major', ...over });
const row = (over: Record<string, unknown>): RegisterRow => ({ ...over } as RegisterRow);

// F1.0 -> F2.0 (Major, made from CHG-001); the earlier version's stability and eye-safety rows are recorded against F1.0.
const f2 = (decision?: EvidenceRedoItem[], over: Partial<ProjectData> = {}): ProjectData => {
  const p = base();
  return {
    ...p,
    formulaVersion: 'F2.0',
    currentFormulaVersionRecord: { previousVersion: 'F1.0', changeType: 'Major', linkedChangeId: 'CHG-001' },
    formulaVersionHistory: [rec({ version: 'F1.0' })],
    changes: [chg(decision ? { evidenceRedo: { items: decision, decidedBy: 'Quality', decidedAt: '2026-02-01' } } : {})],
    registers: { ...p.registers, stabilityRelease: [row({ formulaVersion: 'F1.0', result: 'ok' })], eyeSafetyEvidence: [row({ formulaVersion: 'F1.0' })] },
    ...over,
  };
};
const item = (p: ProjectData, id: string) => gateReadinessChecklist(p, id.slice(0, 4).toUpperCase()).find((i) => i.id === id);
const ok = (p: ProjectData, id: string) => item(p, id)?.satisfied === true;
const redo = (...keys: string[]): EvidenceRedoItem[] => evidenceRedoCatalog().map((c) => ({ key: c.key, decision: keys.includes(c.key) ? 'Redo' : 'Reuse', ...(keys.includes(c.key) ? {} : {}) }));

// ---- the catalogue
{
  const keys = evidenceRedoCatalog().map((c) => c.key);
  t('the catalogue lists what Gates 05-11 read', keys.includes('stabilityRelease') && keys.includes('formulationSafetyMatrix') && keys.includes('microPetEvidence'));
  t('registers that already compare their version are not listed', !['releaseAuthorisation', 'releasedLabelRegister', 'packagingSpecsArtwork'].some((k) => keys.includes(k)));
  t('the watch-lists and the applicability register are not listed', !keys.includes('prohibitedIngredients') && !keys.includes('pbCautionLimits') && !keys.includes('registerApplicability'));
  t('the seeded safety sign-offs of the formula are listed (a Major version cannot pass Gate 07 / 10 on the earlier version evidence)', ['formulationSafetyFinalSignOff', 'formulationSafetyProfile', 'medicalSummary'].every((k) => keys.includes(k)));
  t('every type names a gate it is read at', evidenceRedoCatalog().every((c) => c.gates.length > 0));
}

// ---- where it applies
{
  t('a project that never made a Major version from a change is not governed (its first formula)', !evidenceRedoGoverning(base()).applies);
  t('the gate item is satisfied for it', ok(base(), 'sg09-redo-evidence'));
  t('a Major version made from a master change is governed', evidenceRedoGoverning(f2()).applies);
  t('a Major version with no change linked is not governed', !evidenceRedoGoverning(f2(undefined, { currentFormulaVersionRecord: { previousVersion: 'F1.0', changeType: 'Major' } })).applies);
  t('a documentation-only correction is not governed', !evidenceRedoGoverning(f2(undefined, { currentFormulaVersionRecord: { previousVersion: 'F1.0', changeType: 'Major', linkedChangeId: 'CHG-001', documentationOnly: true } })).applies);
}

// ---- the decision comes first
{
  const p = f2();
  t('with no decision recorded every gate that reads evidence is blocked', ['sg05', 'sg07', 'sg08', 'sg09', 'sg10', 'sg11'].every((g) => !ok(p, `${g}-redo-evidence`)));
  t('...and the item says so rather than being silently satisfied', item(p, 'sg09-redo-evidence')?.hardBlock === true);
  t('a decision recorded with nothing marked Redo satisfies every gate', ['sg05', 'sg07', 'sg08', 'sg09', 'sg10', 'sg11'].every((g) => ok(f2(redo()), `${g}-redo-evidence`)));
}

// ---- Redo on a register with a version column
{
  const decided = f2(redo('stabilityRelease'));
  t('Redo on stability blocks Gate 09 while only F1.0 rows exist', !ok(decided, 'sg09-redo-evidence'));
  t('...and names it', evidenceRedoGateState(decided, 'SG09').open.join().includes('Stability'));
  t('...but not Gate 07, which does not read it', ok(decided, 'sg07-redo-evidence'));
  const redone = f2(redo('stabilityRelease'), { registers: { ...decided.registers, stabilityRelease: [row({ formulaVersion: 'F1.0' }), row({ formulaVersion: 'F2.0' })] } });
  t('a row recorded for F2.0 satisfies it', ok(redone, 'sg09-redo-evidence'));
  t('a row with no version recorded does not', !ok(f2(redo('stabilityRelease'), { registers: { ...decided.registers, stabilityRelease: [row({ result: 'x' })] } }), 'sg09-redo-evidence'));
  // F2.0 Major, then F2.1 Minor: rows recorded for F2.0 still count, rows for F1.0 still do not.
  const minor = f2(redo('stabilityRelease'), {
    formulaVersion: 'F2.1',
    currentFormulaVersionRecord: { previousVersion: 'F2.0', changeType: 'Minor' },
    formulaVersionHistory: [rec({ version: 'F1.0' }), rec({ version: 'F2.0', previousVersion: 'F1.0', linkedChangeId: 'CHG-001' })],
    registers: { ...decided.registers, stabilityRelease: [row({ formulaVersion: 'F2.0' })] },
  });
  t('after a Minor version the lineage still reaches back to the Major', [...formulaLineage(minor).versions].sort().join() === 'F2.0,F2.1');
  t('...so evidence recorded for the Major still counts', ok(minor, 'sg09-redo-evidence'));
  t('...and the decision still governs through the Minor', evidenceRedoGoverning(minor).applies);
  const minorOld = { ...minor, registers: { ...minor.registers, stabilityRelease: [row({ formulaVersion: 'F1.0' })] } } as ProjectData;
  t('...while evidence recorded for F1.0 still does not', !ok(minorOld, 'sg09-redo-evidence'));
}

// ---- Redo on a register with no version column
{
  const needs = f2(redo('formulationSafetyMatrix'));
  t('Redo on a register with no version column blocks until it is confirmed', !ok(needs, 'sg07-redo-evidence'));
  const confirmed = f2(redo('formulationSafetyMatrix').map((i) => (i.key === 'formulationSafetyMatrix' ? { ...i, redoneBy: 'Quality', redoneAt: '2026-03-01' } : i)));
  t('...and is satisfied once the function holder says it was redone', ok(confirmed, 'sg07-redo-evidence'));
}

// ---- suggestions and the reason
{
  const p = f2();
  t('a register with a version column and a recorded version is suggested as Redo', evidenceRedoSuggested(p, 'stabilityRelease'));
  t('a register with no version column is never suggested', !evidenceRedoSuggested(p, 'formulationSafetyMatrix'));
  t('a versioned register with no rows is not suggested', !evidenceRedoSuggested(p, 'microPetEvidence'));
  const defaults = evidenceRedoDefaults(p);
  t('the defaults decide every listed type', defaults.length === evidenceRedoCatalog().length);
  t('...with Redo only where there is a clear sign, plus the seeded safety sign-offs and the records that are not registers (scale-up, costing, study approvals), which always start as Redo', defaults.filter((d) => d.decision === 'Redo').map((d) => d.key).sort().join() === 'commercialFeasibility,eyeSafetyEvidence,formulationSafetyFinalSignOff,formulationSafetyProfile,medicalSummary,scaleUpAssessments,stabilityRelease,studyApprovals');
  t('the defaults are a valid decision as they stand', evidenceRedoProblems(p, defaults).length === 0);
  const kept = defaults.map((d) => (d.key === 'stabilityRelease' ? { ...d, decision: 'Reuse' as const } : d));
  t('keeping a suggested type as Reuse needs a reason', evidenceRedoProblems(p, kept).some((m) => /Stability/.test(m) && /why/.test(m)));
  t('...and is accepted with one', evidenceRedoProblems(p, kept.map((d) => (d.key === 'stabilityRelease' ? { ...d, reason: 'Pack and fill unchanged' } : d))).length === 0);
  t('Reuse on a type with no clear sign needs no reason', evidenceRedoProblems(p, defaults).length === 0);
  t('a list that leaves a type undecided is refused', evidenceRedoProblems(p, defaults.slice(1)).length === 1);
  t('an unknown type and a bad decision are refused', evidenceRedoProblems(p, [...defaults, { key: 'nope', decision: 'Redo' }, { key: 'stabilityRelease', decision: 'Maybe' as never }]).length >= 2);
}

// ---- who may still record or confirm
{
  const p = f2();
  const closed = (q: ProjectData): ProjectData => ({ ...q, changes: q.changes.map((c) => ({ ...c, status: 'Completed' })) });
  t('an open change may be decided', evidenceRedoDecisionOpen(p, p.changes[0]));
  t('a change closed before anyone decided is still decidable while it is behind the current Major version (no stuck gate)', evidenceRedoDecisionOpen(closed(p), closed(p).changes[0]));
  const old = closed({ ...p, formulaVersion: 'F3.0', currentFormulaVersionRecord: { previousVersion: 'F2.0', changeType: 'Major', linkedChangeId: 'CHG-002' }, formulaVersionHistory: [rec({ version: 'F1.0' }), rec({ version: 'F2.0', previousVersion: 'F1.0', linkedChangeId: 'CHG-001' })] });
  t('...but not once a later Major version has replaced it', !evidenceRedoDecisionOpen(old, old.changes[0]));
}

// ---- approving the change needs the decision
{
  const formula = chg();
  t('a formulation change with no decision cannot be approved to go ahead, and says what to do', /Assessment tab/.test(evidenceRedoMissingForApproval(formula) ?? ''));
  t('...once the decision is recorded it can', evidenceRedoMissingForApproval({ ...formula, evidenceRedo: { items: [], decidedBy: 'Quality', decidedAt: '2026-02-01' } }) === undefined);
  t('a change that is not about the formula is not asked', evidenceRedoMissingForApproval(chg({ affectedArea: 'Artwork / label', triggerId: undefined })) === undefined);
  t('a change implemented before it was recorded is not asked (it is reviewed instead)', evidenceRedoMissingForApproval(chg({ retrospective: true })) === undefined);
  t('a change that does not exist is not asked', evidenceRedoMissingForApproval(undefined) === undefined);
}

console.log(bad === 0 ? '\nOK — evidence redo' : `\n${bad} FAILED`);
process.exit(bad === 0 ? 0 : 1);
