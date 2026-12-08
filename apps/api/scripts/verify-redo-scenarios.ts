// Scenarios for the evidence-redo decision (R6-Q58) on a ProjectData built THROUGH THE REAL MAPPER (apps/api/scripts/lib/mapped-project.ts).
// Written 2026-12-08 after a probe showed that a Major formula version still passed Gate 7 on the earlier version's Final Safety Sign-off: that
// register is `mode: 'fixed'`, fixed registers were left out of the catalogue, so Quality could not even mark it "Redo". Run: npm run verify:redo-scenarios
// (reads the rules from packages/shared/dist: build shared first after editing them).
import { gateReadinessChecklist } from '@mbc360/shared/utils/gateProgress';
import { evidenceRedoCatalog, evidenceRedoDefaults, evidenceRedoProblems } from '@mbc360/shared/utils/evidenceRedo';
import { formulationSafetyFinalSignOff } from '@mbc360/shared/config/registers';
import { mappedProject } from './lib/mapped-project';

let bad = 0;
const t = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !extra ? '' : `   ${extra}`}`);
  if (!ok) bad++;
};

const DATE = new Date('2026-03-01');
const finalSafetyRows = ((formulationSafetyFinalSignOff.fixedRows ?? []) as Record<string, unknown>[]).map((r) => ({ ...r, status: 'Completed', evidenceLink: 'https://example.com/f1', decisionDate: '2026-02-01' }));
// The safety sign-offs of the formula: what a Major version makes untrue about the earlier version's conclusions.
const SAFETY_SIGNOFFS = ['formulationSafetyFinalSignOff', 'formulationSafetyProfile', 'medicalSummary'];

const change = (evidenceRedo: unknown): Record<string, unknown> => ({
  changeId: 'CHG-001', projectId: 'TEST-001', trigger: 'Formula change', productSku: 'S', affectedArea: 'Formula / ingredient', riskLevel: 'High', impactAreas: [], markets: [],
  communicationRequired: false, status: 'Approved - Implementation Pending', confirmedGates: [], confirmedMarkets: [], areaAssessments: [], aliasIds: [], createdAt: DATE,
  impactTriage: 'Material impact', evidenceRedo,
});
const majorProject = (evidenceRedo?: unknown) =>
  mappedProject({
    versions: [{ version: 'F1.0' }, { version: 'F2.0', revises: 'F1.0', changeType: 'Major', linkedChangeId: 'CHG-001' }],
    registers: { formulationSafetyFinalSignOff: finalSafetyRows },
    rows: { changeRecords: [change(evidenceRedo)] },
  });
// Quality's decision: every kind of evidence Reuse (with a reason) except the ones named in `redo`.
const decision = (redo: string[], redone: string[] = []) => ({
  items: evidenceRedoCatalog().map((c) => (redo.includes(c.key) ? { key: c.key, decision: 'Redo', ...(redone.includes(c.key) ? { redoneBy: 'Quality person', redoneAt: '2026-03-02T00:00:00Z' } : {}) } : { key: c.key, decision: 'Reuse', reason: 'judged to hold' })),
  decidedBy: 'Quality person',
  decidedAt: '2026-03-01T00:00:00Z',
});
const item = (project: ReturnType<typeof majorProject>, gate: string, id: string) => gateReadinessChecklist(project, gate).find((i) => i.id === id);

// ---- the catalogue ---------------------------------------------------------------------------------------------------------------------
{
  const keys = evidenceRedoCatalog().map((c) => c.key);
  for (const k of SAFETY_SIGNOFFS) t(`the catalogue lists ${k}, so Quality can decide it`, keys.includes(k));
  t('the watch-lists stay out (they reopen through their own match basis)', !keys.includes('prohibitedIngredients') && !keys.includes('pbCautionLimits'));
  const defaults = evidenceRedoDefaults(majorProject());
  for (const k of SAFETY_SIGNOFFS) t(`${k} starts as Redo (a safety conclusion about the formula is not reused silently)`, defaults.find((d) => d.key === k)?.decision === 'Redo');
}

// ---- Records that are not registers: scale-up (Gate 9), costing and feasibility (Gate 5), study approvals (Gate 8) -------------------------------
for (const [K, gate, id, title] of [
  ['scaleUpAssessments', 'SG09', 'sg09-redo-evidence', 'Scale-up and pilot assessment'],
  ['commercialFeasibility', 'SG05', 'sg05-redo-evidence', 'Costing and commercial feasibility'],
  ['studyApprovals', 'SG08', 'sg08-redo-evidence', 'Study and human-trial approvals'],
] as const) {
  t(`the catalogue lists ${K}, so Quality can decide it`, evidenceRedoCatalog().some((c) => c.key === K));
  t(`${K} starts as Redo`, evidenceRedoDefaults(majorProject()).find((d) => d.key === K)?.decision === 'Redo');
  const noReason = evidenceRedoProblems(majorProject(), evidenceRedoCatalog().map((c) => ({ key: c.key, decision: 'Reuse' as const })));
  t(`${K}: keeping it as Reuse needs a written reason`, noReason.some((p) => p.startsWith(title)), JSON.stringify(noReason.slice(0, 4)));
  t(`${K}: marked Redo and not yet redone: ${gate} is held`, item(majorProject(decision([K])), gate, id)?.satisfied === false);
  t(`${K}: marked Redo and confirmed redone: ${gate} is released`, item(majorProject(decision([K], [K])), gate, id)?.satisfied === true);
  t(`${K}: decided Reuse with a reason: ${gate} is released`, item(majorProject(decision([])), gate, id)?.satisfied === true);
}

// ---- Gate 7: the Final Safety Sign-off of the earlier version -----------------------------------------------------------------------------
{
  const reuseNoReason = evidenceRedoProblems(majorProject(), evidenceRedoCatalog().map((c) => ({ key: c.key, decision: 'Reuse' as const })));
  t('keeping the Final Safety Sign-off as Reuse needs a written reason', reuseNoReason.some((p) => /Final Safety Sign-off/.test(p)), JSON.stringify(reuseNoReason.slice(0, 3)));
  const redoNotDone = majorProject(decision(['formulationSafetyFinalSignOff']));
  t('marked Redo and not yet redone: Gate 7 is held', item(redoNotDone, 'SG07', 'sg07-redo-evidence')?.satisfied === false);
  const redoDone = majorProject(decision(['formulationSafetyFinalSignOff'], ['formulationSafetyFinalSignOff']));
  t('marked Redo and confirmed redone by Quality: Gate 7 is released', item(redoDone, 'SG07', 'sg07-redo-evidence')?.satisfied === true);
  const reuse = majorProject(decision([]));
  t('Quality may decide the earlier conclusion still holds (Reuse with a reason): Gate 7 is released', item(reuse, 'SG07', 'sg07-redo-evidence')?.satisfied === true);
  const undecided = majorProject(undefined);
  t('no decision recorded yet: Gate 7 is held', item(undecided, 'SG07', 'sg07-redo-evidence')?.satisfied === false);
  const first = mappedProject({ registers: { formulationSafetyFinalSignOff: finalSafetyRows } });
  t('the first version has no earlier evidence: nothing to redo', item(first, 'SG07', 'sg07-redo-evidence')?.satisfied === true);
}

console.log(bad === 0 ? '\nAll cases pass.' : `\n${bad} case(s) FAILED.`);
process.exit(bad === 0 ? 0 : 1);
