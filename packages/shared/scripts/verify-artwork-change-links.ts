// Verifies Round 5 question 38(c): one artwork revision may link several changes, one change may touch several labels, the primary link is the first,
// an unmatched typed reference is kept and flagged, and Gate 11 checks every linked change. Run: npm run verify:artwork-change-links
import { createEmptyProject } from '../../../apps/web/src/store/factory';
import type { ChangeRecord, ProjectData, RegisterRow } from '../src/types';
import { GATE_READINESS, PER_MARKET_ITEM_IDS } from '../src/config/gateReadiness';
import { REGISTER_CONFIGS } from '../src/config/registers';
import { legacyChangeReferences, newChangeReferences, splitChangeRefs } from '../src/utils/changeLinks';
import { releasedLabelChangeGaps } from '../src/utils/artworkChangeLinks';

let bad = 0;
const t = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !extra ? '' : `   ${extra}`}`);
  if (!ok) bad++;
};

const change = (over: Partial<ChangeRecord>): ChangeRecord => ({
  changeId: 'CHG-001',
  trigger: 'Artwork error discovered',
  productSku: 'X',
  affectedArea: 'Artwork',
  riskLevel: 'Low',
  communicationRequired: false,
  status: 'Under Review',
  owner: 'Sam',
  aliasIds: [],
  ...over,
});
const completed = (id: string, over: Partial<ChangeRecord> = {}): ChangeRecord =>
  change({
    changeId: id,
    status: 'Completed',
    closureOutcome: 'done',
    closureImplementation: 'label reprinted',
    closureEvidence: 'https://x/e',
    closureImpactedVersions: 'label v2',
    closureVerifier: 'Vera',
    closedDate: '2026-11-01',
    ...over,
  });
const base: ProjectData = createEmptyProject({
  id: 'ART-LINK', productCode: 'X', productSku: 'X', productGroup: 'X', projectLead: 'Lead Person',
  ownerDepartment: 'X', dateOpened: '2026-01-01', targetLaunchDate: '2027-01-01', markets: ['Vietnam', 'Australia'], reviewers: {},
} as never);
const project = (changes: ChangeRecord[], rows: RegisterRow[]): ProjectData => ({
  ...base,
  changes: changes.map((c) => ({ ...c, projectId: base.identity.id })),
  registers: { ...base.registers, releasedLabelRegister: rows },
});
const label = (ref: string, over: Partial<RegisterRow> = {}): RegisterRow => ({ recordId: 'RL-1', newLabelVersion: 'v2', artworkChangeRef: ref, ...over }) as RegisterRow;

// --- several references in one cell -------------------------------------------------------------------
t('a cell splits into its references, the first being the primary', splitChangeRefs('CHG-003, CHG-007').join() === 'CHG-003,CHG-007' && splitChangeRefs(' ; ').length === 0 && splitChangeRefs(undefined).length === 0);
const config = REGISTER_CONFIGS.find((c) => c.key === 'releasedLabelRegister')!;
t('the artwork link is a multi-valued change reference, and the row keeps its own Change type field', config.columns.find((c) => c.key === 'artworkChangeRef')?.multiple === true && config.columns.some((c) => c.key === 'changeType'));
const np = (committed: string, incoming: string) => newChangeReferences(config, [{ artworkChangeRef: committed } as RegisterRow], [{ artworkChangeRef: incoming } as RegisterRow]).map((r) => r.value).join();
t('only a reference that is new in the cell has to resolve', np('CHG-001', 'CHG-001, CHG-002') === 'CHG-002' && np('', 'CHG-001, CHG-002') === 'CHG-001,CHG-002' && np('CHG-001, CHG-002', 'CHG-002') === '');

// --- an unmatched typed reference is kept and flagged -------------------------------------------------
const flagged = legacyChangeReferences(project([change({})], [label('CHG-001, ART-OLD-77')]));
t('a typed reference that matches no change is listed for reconciliation, the matching one is not', flagged.length === 1 && flagged[0].value === 'ART-OLD-77', JSON.stringify(flagged));

// --- Gate 11 reads every linked change ----------------------------------------------------------------
const gaps = (changes: ChangeRecord[], rows: RegisterRow[], mode: 'stand' | 'closed', market?: string) => releasedLabelChangeGaps(project(changes, rows), market, mode);
t('a label that links no change holds nothing', gaps([], [label('')], 'stand').length === 0 && gaps([], [label('')], 'closed').length === 0);
t('every link Completed with its disposition clears both items', gaps([completed('CHG-001'), completed('CHG-002')], [label('CHG-001, CHG-002')], 'closed').length === 0);
t('one open change among several is named by the closed item and not by the "still stands" item', gaps([completed('CHG-001'), change({ changeId: 'CHG-002' })], [label('CHG-001, CHG-002')], 'closed').some((g) => /CHG-002 is still Under Review/.test(g)) && gaps([completed('CHG-001'), change({ changeId: 'CHG-002' })], [label('CHG-001, CHG-002')], 'stand').length === 0);
t('a Completed change without its final disposition is not resolved', gaps([completed('CHG-001', { closureVerifier: '' })], [label('CHG-001')], 'closed').some((g) => /closureVerifier/.test(g)));
t('a reference that matches no change holds the release and cannot be accepted', gaps([], [label('ART-OLD-77')], 'stand').some((g) => /reconcile/.test(g)) && gaps([], [label('ART-OLD-77')], 'closed').length === 0);
t('a Rejected, Cancelled or Superseded change cannot be implemented by a release', ['Rejected', 'Cancelled', 'Superseded'].every((s) => gaps([change({ status: s as never })], [label('CHG-001')], 'stand').length === 1));
t('an FC alias of the master change counts as that change', gaps([completed('CHG-001', { aliasIds: ['FC-001'] })], [label('FC-001')], 'stand').length === 0 && gaps([completed('CHG-001', { aliasIds: ['FC-001'] })], [label('FC-001')], 'closed').length === 0);
t('only the rows that cover the market are read', gaps([change({ changeId: 'CHG-002' })], [label('CHG-002', { marketsAffected: 'Vietnam' })], 'closed', 'Australia').length === 0 && gaps([change({ changeId: 'CHG-002' })], [label('CHG-002', { marketsAffected: 'Vietnam' })], 'closed', 'Vietnam').length === 1);
t('one change may be linked from several labels, each is read', gaps([change({ changeId: 'CHG-002' })], [label('CHG-002', { recordId: 'RL-1' }), label('CHG-002', { recordId: 'RL-2' })], 'closed').length === 2);

// --- the two items -----------------------------------------------------------------------------------------
const stand = GATE_READINESS['SG11'].find((i) => i.id === 'sg11-artwork-changes-stand');
const closed = GATE_READINESS['SG11'].find((i) => i.id === 'sg11-artwork-changes-closed');
t('Gate 11 carries both items, Mandatory, each judged per market lane', !!stand && !!closed && stand.tier === 'Mandatory' && closed.tier === 'Mandatory' && PER_MARKET_ITEM_IDS.has('sg11-artwork-changes-stand') && PER_MARKET_ITEM_IDS.has('sg11-artwork-changes-closed'));
t('only the open-change item is cleared by Proceed with Conditions (the approver can accept an open change, never a change that no longer stands)', closed?.clearedByConditions === true && !stand?.clearedByConditions);

if (bad > 0) {
  console.log(`\n${bad} FAILED`);
  process.exit(1);
}
console.log('\nAll artwork change link cases passed');
