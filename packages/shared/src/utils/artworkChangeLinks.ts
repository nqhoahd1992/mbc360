// Round 5 question 38 (SME answer, 2026-11-05): change references and artwork links.
//
//   (a) "Artwork Change Control ref" points to the actual master CHG record, not the name of a trigger; the trigger / type stays its own field.
//   (b) The Change Control & Communication ID, Change register ID and Linked Change ID fields resolve to the master CHG, legacy FC IDs kept as aliases;
//       validated selections scoped to the project; an authorised shared change across projects would list its affected projects.
//   (c) One artwork revision may implement several linked CHGs, and one CHG may affect several artwork revisions. Support multiple links, show one primary
//       record where useful, and verify that every relevant linked change is resolved or validly accepted before release. Never silently erase an unmatched
//       imported typed reference; retain it and flag reconciliation.
//
// (a) and (b) were built with Round 5 question 11 (`changeRef` columns, `utils/changeLinks.ts`, aliases, the legacy-reference notice); the row's own "Change
// type" column is the trigger / type field the answer says to keep. This file is (c).
// Our readings (`[ASSUMPTION: R6-Q45]`): the primary link is the FIRST one listed; a row of the Released Label Control register is "relevant" to a market when it
// covers it (blank = every market); "resolved" is a Completed change with its final disposition; "validly accepted" is the approver's Proceed with Conditions at
// Gate 11 over a change that is still open (the existing acceptance, so the item that reads open changes is cleared by that decision and a change that no longer
// stands is not); a reference that matches no change, or a change that was Rejected, Cancelled or Superseded, can never be accepted; a row with no link is not
// held (a label release need not involve a change).
import type { ProjectData, RegisterRow } from '../types';
import { isChangeOpen } from '../config/changeTriggers';
import { missingDispositionFields } from './changeImpact';
import { resolveChangeRef, splitChangeRefs } from './changeLinks';

const REGISTER = 'releasedLabelRegister';
const COLUMN = 'artworkChangeRef';
const NOT_STANDING = ['Rejected', 'Cancelled', 'Superseded'];

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : v === undefined || v === null ? '' : String(v).trim());
const markets = (v: unknown) => text(v).split(',').map((x) => x.trim()).filter(Boolean);

function rowsFor(project: ProjectData, market?: string): RegisterRow[] {
  return (project.registers[REGISTER] ?? []).filter((r) => {
    if (!market) return true;
    const named = markets(r.marketsAffected);
    return named.length === 0 || named.includes(market);
  });
}

export type ReleasedLabelChangeMode = 'stand' | 'closed';

// What stands between the changes linked from the released-label rows and a release. `stand`: every link is a change that still counts (never cleared by a
// conditional decision). `closed`: every one of them is Completed with its final disposition (an open one can be accepted by the approver's Proceed with
// Conditions). Empty = nothing in the way.
export function releasedLabelChangeGaps(project: ProjectData, market: string | undefined, mode: ReleasedLabelChangeMode): string[] {
  const out: string[] = [];
  for (const row of rowsFor(project, market)) {
    const label = text(row.recordId) || text(row.newLabelVersion) || '(unnamed row)';
    for (const ref of splitChangeRefs(row[COLUMN])) {
      const change = resolveChangeRef(project.changes, ref);
      if (!change) {
        if (mode === 'stand') out.push(`${label}: "${ref}" matches no change record of this project — reconcile it with the Change Control log`);
        continue;
      }
      if (NOT_STANDING.includes(change.status)) {
        if (mode === 'stand') out.push(`${label}: ${change.changeId} is ${change.status}, so the label cannot be released as implementing it`);
        continue;
      }
      if (mode === 'closed') {
        if (isChangeOpen(change.status)) out.push(`${label}: ${change.changeId} is still ${change.status}`);
        else {
          const missing = missingDispositionFields(change);
          if (missing.length > 0) out.push(`${label}: ${change.changeId} is Completed but its final disposition is missing ${missing.join(', ')}`);
        }
      }
    }
  }
  return out;
}
