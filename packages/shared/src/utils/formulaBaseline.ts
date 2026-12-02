// Round 5 question 11(2) (SME answer, 2026-11-05): "Gate 5 formula lock is the normal boundary. Routine unlocked trials use the iteration log. Any
// change to an already approved formula, market authorisation, released pack/claim or other controlled baseline requires CHG, even if the project
// has been sent back to Gate 5. Backtracking does not erase that controlled history."
//
// So a formula that has been APPROVED once stays a controlled baseline for the rest of the project, whichever gate the project is on. "Approved" is read
// from the history the application keeps and never erases: a backtrack event whose reopened Gate 05 had stood passed, or Gate 05 passed now. Which
// other baselines (market authorisation, released pack or claim) the same rule covers is not built: only the formula is. [ASSUMPTION: R6-Q17]
import type { BomLine, ProjectData } from '../types';
import { isChangeOpen } from '../config/changeTriggers';
import { isFormulationChange } from './changeViews';
import { VERSION_READY_STATUSES_FOR_BOM } from './changeOrderStatuses';
import { isGateRecordedPassed, isTriageRecorded } from './changeTriage';

export function formulaWasApproved(project: ProjectData): boolean {
  if (isGateRecordedPassed(project.gates.find((g) => g.gateId === 'SG05'))) return true;
  return project.backtrackEvents.some((e) => isGateRecordedPassed(e.previousGates.find((g) => g.gateId === 'SG05')));
}

// A change record of this project that concerns the formula and is still open (not Completed, Rejected, Cancelled or Superseded).
export function hasOpenFormulationChange(project: ProjectData): boolean {
  return project.changes.some(
    (c) => (!c.projectId || c.projectId === project.identity.id) && isFormulationChange(c) && isChangeOpen(c.status),
  );
}

// Round 5 question 32: an open change that is only SUBMITTED does not yet permit editing the controlled formula — evaluation samples are made under it as
// unapproved trials (Development Iteration Log) and cannot overwrite the controlled version. The change must be approved to implement first.
export function hasApprovedFormulationChange(project: ProjectData): boolean {
  return project.changes.some(
    (c) =>
      (!c.projectId || c.projectId === project.identity.id) && isFormulationChange(c) && VERSION_READY_STATUSES_FOR_BOM.includes(c.status) && isTriageRecorded(c),
  );
}

// Reconciling a manual line to a controlled Cosmetri formula is a check on the formula, not a change to it, and Gate 7 asks for it AFTER Gate 5 has locked the
// formula (found 2026-12-02, walking Gate 7: the lock refused the only thing Gate 7 needed done). A save that changes nothing but the `reconciled` flags of the
// stored lines is therefore allowed on a locked BOM, and nothing else is.
export function bomReconciliationOnly(before: BomLine[], after: BomLine[]): boolean {
  if (before.length !== after.length) return false;
  return before.every((line, i) => {
    const next = after[i];
    const keys = new Set([...Object.keys(line), ...Object.keys(next)]);
    for (const key of keys) {
      if (key === 'reconciled') continue;
      if (JSON.stringify((line as unknown as Record<string, unknown>)[key] ?? null) !== JSON.stringify((next as unknown as Record<string, unknown>)[key] ?? null)) return false;
    }
    return true;
  });
}

// Why the Formula BOM may not be edited right now under this rule, or undefined when it may.
export function formulaChangeRequirement(project: ProjectData): string | undefined {
  if (!formulaWasApproved(project)) return undefined;
  if (hasApprovedFormulationChange(project)) return undefined;
  if (hasOpenFormulationChange(project)) {
    return 'This formula has been approved before, so it is a controlled baseline, and its formulation change is not approved to implement yet. Until it is, evaluation samples are made as unapproved trials in the Development Iteration Log; the controlled formula cannot be edited';
  }
  return 'This formula has been approved before, so it is a controlled baseline: raise a formulation change on the Change Control page, and have it assessed and approved to implement, before editing it, even though the project is back at Gate 05';
}
