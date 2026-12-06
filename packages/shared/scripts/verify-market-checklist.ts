// SW-74: the Gate 2 "Target Countries / Markets" list is the project's Countries / Markets. Pure functions on the real config.
// Run: npm run verify:market-checklist
import { PHASE_1 } from '../src/config/phases';
import { marketChecklistFor, marketsDiffer, marketsTicked, MARKET_CHECKLIST_SECTION } from '../src/utils/marketChecklist';
import { gateReadinessChecklist } from '../src/utils/gateProgress';
import { gateEvidenceSnapshot, snapshotChanges } from '../src/utils/gateSnapshot';
import { createEmptyProject } from '../../../apps/web/src/store/factory';
import type { ChecklistItem } from '../src/types';

let bad = 0;
const t = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !extra ? '' : `   ${extra}`}`);
  if (!ok) bad++;
};

const section = PHASE_1.checklistSections.find((s) => s.key === MARKET_CHECKLIST_SECTION)!;
t('the section is linked to Countries / Markets', section.linkedToMarkets === true);
t('"Other - specify" is gone (Countries / Markets has no "Other")', !section.options.some((o) => o.startsWith('Other')));
t('20 markets', section.options.length === 20, String(section.options.length));

const rows = (over: Partial<ChecklistItem> = {}): ChecklistItem[] =>
  section.options.map((label) => ({ label, gate: '02', selected: false, ownerFunction: 'Marketing / Regulatory', status: 'NA', evidenceLink: '', notes: '', ...over }));

// derivation
const d = marketChecklistFor(rows(), ['Vietnam', 'Australia']);
t('ticked exactly the project markets', JSON.stringify(marketsTicked(d).sort()) === JSON.stringify(['Australia', 'Vietnam']));
t('a ticked row with no status reads Y', d.filter((i) => i.selected).every((i) => i.status === 'Y'));
t('an un-ticked row reads N/A', d.filter((i) => !i.selected).every((i) => i.status === 'NA'));
t('a ticked row keeps the status a person gave it', marketChecklistFor(rows({ status: 'N' }), ['Vietnam']).find((i) => i.label === 'Vietnam')!.status === 'N');
t('a tick the client sends for a market the project lacks is read as un-ticked', !marketChecklistFor(rows({ selected: true }), ['Vietnam']).find((i) => i.label === 'Japan')!.selected);
t('a row that is ticked on the client but not in the project cannot stay Primary', marketChecklistFor(rows({ selected: true, isPrimary: true }), []).every((i) => !i.isPrimary));
t('notes and evidence survive', marketChecklistFor(rows({ notes: 'n', evidenceLink: 'http://x' }), ['Vietnam']).every((i) => i.notes === 'n' && i.evidenceLink === 'http://x'));
t('a market outside the list is ignored, not invented', marketsTicked(marketChecklistFor(rows(), ['Narnia'])).length === 0);

// differ
t('marketsDiffer: same set', !marketsDiffer(marketChecklistFor(rows(), ['Vietnam']), ['Vietnam']));
t('marketsDiffer: a tick the project lacks', marketsDiffer(rows().map((i) => (i.label === 'Japan' ? { ...i, selected: true } : i)), ['Vietnam']));
t('marketsDiffer: an un-tick', marketsDiffer(rows(), ['Vietnam']));
t('marketsDiffer: order does not matter', !marketsDiffer(marketChecklistFor(rows(), ['Vietnam', 'Australia']), ['Australia', 'Vietnam']));

// readiness: the "Select at least one option in Target Countries / Markets" leg of Gate 2's "Selected markets" reads the project's markets
const project = createEmptyProject({ id: 'T-1', productCode: 'T', projectLead: 'x', markets: ['Vietnam'], reviewers: {} } as never);
const legFor = (markets: string[]) => {
  const p = { ...project, checklists: { ...project.checklists, [MARKET_CHECKLIST_SECTION]: marketChecklistFor(project.checklists[MARKET_CHECKLIST_SECTION] ?? [], markets) } };
  const item = gateReadinessChecklist(p, 'SG02').find((i) => i.id === 'sg02-markets');
  return item?.parts?.find((x) => x.label.includes('Target Countries / Markets'));
};
t('Gate 2 "Selected markets": no market in the project → the option leg is open', legFor([])?.satisfied === false);
t('Gate 2 "Selected markets": one market in the project → the option leg is met without a second tick', legFor(['Vietnam'])?.satisfied === true);

// signatures: a market added later (Round 5 question 12 — nothing reopens) does not make Gate 2's signature stale; a changed evidence link does
const withMarkets = (markets: string[], mutate?: (items: ChecklistItem[]) => ChecklistItem[]) => {
  const items = marketChecklistFor(project.checklists[MARKET_CHECKLIST_SECTION] ?? [], markets);
  return { ...project, identity: { ...project.identity, markets }, checklists: { ...project.checklists, [MARKET_CHECKLIST_SECTION]: mutate ? mutate(items) : items } };
};
const signed = gateEvidenceSnapshot(withMarkets(['Vietnam']), 'SG02');
t('signature stays current when a market is added after it', snapshotChanges(signed, gateEvidenceSnapshot(withMarkets(['Vietnam', 'China']), 'SG02'), []).length === 0);
t('signature stays current when a ticked row\'s status moves with the project', snapshotChanges(signed, gateEvidenceSnapshot(withMarkets(['Vietnam', 'China']), 'SG02'), []).every((c) => !c.includes('targetMarkets')));
t('a changed evidence link on a market row does make it stale', snapshotChanges(signed, gateEvidenceSnapshot(withMarkets(['Vietnam'], (items) => items.map((i) => (i.label === 'Vietnam' ? { ...i, evidenceLink: 'http://x' } : i))), 'SG02'), []).some((c) => c.includes('targetMarkets')));
// a signature recorded before this existed (ticks in its digest) is compared on the same terms
const old = JSON.parse(JSON.stringify(signed));
old.checklists.targetMarkets = old.checklists.targetMarkets.replace('Vietnam=Y/', 'Vietnam=N/').replace('Japan=N/NA/', 'Japan=Y/Y/');
t('an older signature whose digest carried different ticks is not stale because of them', snapshotChanges(old, gateEvidenceSnapshot(withMarkets(['Vietnam']), 'SG02'), []).every((c) => !c.includes('targetMarkets')));

console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
