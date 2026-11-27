// Verifies Round 5 question 40: the company's controlled list of proprietary-ingredient (PI) names, and the Artwork / Label Review Checklist that reads it.
// Run: npm run verify:pi-names
import { createEmptyProject } from '../../../apps/web/src/store/factory';
import { REGISTER_CONFIGS } from '../src/config/registers';
import { GATE_READINESS } from '../src/config/gateReadiness';
import { deriveRegisterRows } from '../src/utils/registerDerived';
import { artworkChecklistGaps, artworkChecklistRowGaps } from '../src/utils/artworkChecklist';
import { currentPiNames, piListRevision, piNameMatches, piNameProblems, piNameStatusOf, piNamesNotUsed, piNamesSummary } from '../src/utils/piNames';
import type { PiNameEntry, ProjectData, RegisterRow } from '../src/types';

let bad = 0;
const t = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !extra ? '' : `   ${extra}`}`);
  if (!ok) bad++;
};

const TODAY = new Date().toISOString().slice(0, 10);
const entry = (over: Partial<PiNameEntry>): PiNameEntry => ({
  id: 'pi-1',
  inciName: 'Salvia microphylla water extract',
  tradeName: 'Salvotect™ (MBc Research Parks PI)',
  trademarkForm: '™',
  markets: [],
  effectiveFrom: '2026-01-01',
  status: 'Approved',
  approvedByRegulatory: 'Reg',
  approvedByBrand: 'Brand',
  revision: 3,
  ...over,
});
const base: ProjectData = createEmptyProject({
  id: 'PI-T', productCode: 'X', productSku: 'X', productGroup: 'X', projectLead: 'Lead', ownerDepartment: 'X', dateOpened: '2026-01-01', targetLaunchDate: '2027-01-01', markets: ['Vietnam'], reviewers: {},
} as never);
const project = (entries: PiNameEntry[], inci: string[], rows?: RegisterRow[]): ProjectData => ({
  ...base,
  bom: inci.map((n) => ({ inciName: n, rawMaterial: n, percent: 1 }) as never),
  reference: { ...(base.reference ?? { marketProfiles: [], rmRisk: [], claimsLibrary: [] }), piNames: entries },
  registers: { ...base.registers, ...(rows ? { artworkLabelReviewChecklist: rows } : {}) },
});

// --- the list: statuses, problems, what counts ------------------------------------------------------------
t('an entry is Approved only with BOTH approvals standing', piNameStatusOf({ approvedByRegulatory: 'R', approvedByBrand: 'B' }) === 'Approved' && piNameStatusOf({ approvedByRegulatory: 'R' }) === 'Proposed' && piNameStatusOf({ approvedByBrand: 'B' }) === 'Proposed');
t('a withdrawn entry stays withdrawn whatever its approvals', piNameStatusOf({ status: 'Withdrawn', approvedByRegulatory: 'R', approvedByBrand: 'B' }) === 'Withdrawn');
t('an entry needs the ingredient and the trade name to be saved', piNameProblems({}).length === 2 && piNameProblems({ inciName: 'x', tradeName: 'y' }).length === 0);
t('...and a date and a trademark form before either approval can be given', piNameProblems({ inciName: 'x', tradeName: 'y' }, true).length === 2 && piNameProblems({ inciName: 'x', tradeName: 'y', effectiveFrom: '2026-01-01', trademarkForm: '™' }, true).length === 0);
t('only an approved entry in effect counts: proposed, withdrawn, not yet effective and expired do not', currentPiNames([entry({}), entry({ id: 'b', status: 'Proposed' }), entry({ id: 'c', status: 'Withdrawn' }), entry({ id: 'd', effectiveFrom: '2999-01-01' }), entry({ id: 'e', effectiveTo: '2000-01-01' })], TODAY).map((e) => e.id).join() === 'pi-1');

// --- what the formula matches -----------------------------------------------------------------------------
t('an ingredient of the formula matches the entry for its INCI name, whatever the case', piNameMatches(project([entry({})], ['SALVIA microphylla  water extract']), TODAY).length === 1);
t('an ingredient not on the list matches nothing, and neither does an entry that is not approved', piNameMatches(project([entry({})], ['Glycerin']), TODAY).length === 0 && piNameMatches(project([entry({ status: 'Proposed' })], ['Salvia microphylla water extract']), TODAY).length === 0);
t('an entry for another market does not apply here; one with no market applies to every market', piNameMatches(project([entry({ markets: ['Australia'] })], ['Salvia microphylla water extract']), TODAY).length === 0 && piNameMatches(project([entry({ markets: ['Vietnam'] })], ['Salvia microphylla water extract']), TODAY).length === 1);
t('the list revision is the matched entries at their revisions, and empty when nothing matches', piListRevision(project([entry({})], ['Salvia microphylla water extract']), TODAY) === 'pi-1@3' && piListRevision(project([entry({})], ['Glycerin']), TODAY) === '');
t('the summary names what the artwork must print, and says when nothing is listed', /Salvia microphylla water extract → Salvotect/.test(piNamesSummary(project([entry({})], ['Salvia microphylla water extract']), undefined, TODAY)) && /No ingredient of this formula is on the company list/.test(piNamesSummary(project([entry({})], ['Glycerin']), undefined, TODAY)));
t('the summary says the list has changed since the check was completed', /changed since this check was completed/.test(piNamesSummary(project([entry({ revision: 4 })], ['Salvia microphylla water extract']), 'pi-1@3', TODAY)));

// --- the checklist ----------------------------------------------------------------------------------------
const checklist = REGISTER_CONFIGS.find((c) => c.key === 'artworkLabelReviewChecklist')!;
const fixed = (checklist.fixedRows ?? []) as RegisterRow[];
t('the checklist keeps the eight workbook checks and no row for each reference name', fixed.length === 8 && !fixed.some((r) => r.reviewItem === 'Correct names for PI'), String(fixed.length));
t('the proprietary-extract tag row is the one PI names check, with an Owner and a Status', fixed.filter((r) => r.reviewItem === 'Tags for Proprietary Extracts on Labels').length === 1 && checklist.columns.some((c) => c.key === 'status') && checklist.columns.some((c) => c.key === 'owner'));
t('a Not Applicable check has its own rationale and reviewer fields, the reviewer being the signed-in person', checklist.columns.find((c) => c.key === 'naReviewer')?.selfAttest === true && checklist.columns.some((c) => c.key === 'naRationale'));

const rows = (over: (r: RegisterRow, i: number) => RegisterRow): RegisterRow[] => fixed.map((r, i) => over({ ...r, status: 'Not Started' } as RegisterRow, i));
const p0 = project([entry({})], ['Glycerin']);
t('Gate 6: nothing is identified while every check is left at Not Started', artworkChecklistGaps({ ...p0, registers: { ...p0.registers, artworkLabelReviewChecklist: rows((r) => r) } }, 'identified').length === 8);
t('Gate 6: a check marked as applicable is identified; Not Applicable needs its rationale and reviewer', (() => {
  const marked = rows((r) => ({ ...r, status: 'In Progress' }));
  const na = rows((r, i) => (i === 0 ? { ...r, status: 'Not Applicable' } : { ...r, status: 'In Progress' }));
  const naFull = rows((r, i) => (i === 0 ? { ...r, status: 'Not Applicable', naRationale: 'Unchanged product', naReviewer: 'Rae' } : { ...r, status: 'In Progress' }));
  const at = (rs: RegisterRow[]) => artworkChecklistGaps({ ...p0, registers: { ...p0.registers, artworkLabelReviewChecklist: rs } }, 'identified').length;
  return at(marked) === 0 && at(na) === 2 && at(naFull) === 0;
})());
const done = (over: Partial<RegisterRow> = {}) => rows((r) => ({ ...r, status: 'Complete', evidenceLink: 'https://x/proof', ...over }));
t('Gate 11: every check Complete with its evidence link clears the checklist', artworkChecklistGaps({ ...p0, registers: { ...p0.registers, artworkLabelReviewChecklist: done() } }, 'complete').length === 0);
t('Gate 11: a Complete check without its evidence link does not', artworkChecklistGaps({ ...p0, registers: { ...p0.registers, artworkLabelReviewChecklist: rows((r, i) => ({ ...r, status: 'Complete', evidenceLink: i === 3 ? '' : 'https://x/p' })) } }, 'complete').length === 1);
const regulatoryGaps = (rs: RegisterRow[]) => artworkChecklistGaps({ ...p0, registers: { ...p0.registers, artworkLabelReviewChecklist: rs } }, 'regulatory');
t('Gate 10: only the Regulatory-owned checks and the PI names check are read', regulatoryGaps(rows((r) => r)).length === fixed.filter((r) => /regulatory/i.test(String(r.owner)) || r.reviewItem === 'Tags for Proprietary Extracts on Labels').length && regulatoryGaps(rows((r) => (/regulatory/i.test(String(r.owner)) || r.reviewItem === 'Tags for Proprietary Extracts on Labels' ? { ...r, status: 'Complete', evidenceLink: 'x' } : r))).length === 0);

// the PI names check against the list
const piProject = (entries: PiNameEntry[], rs: RegisterRow[]) => project(entries, ['Salvia microphylla water extract'], rs);
const tagRow = (over: Partial<RegisterRow>) => rows((r) => (r.reviewItem === 'Tags for Proprietary Extracts on Labels' ? { ...r, status: 'Complete', evidenceLink: 'x', ...over } : { ...r, status: 'Complete', evidenceLink: 'x' }));
const rev = piListRevision(piProject([entry({})], []), TODAY);
t('the PI names check cannot be Not Applicable while the formula carries a listed ingredient', artworkChecklistGaps(piProject([entry({})], tagRow({ status: 'Not Applicable', naRationale: 'none', naReviewer: 'Rae' })), 'complete').some((g) => /applies/.test(g)));
t('...but can be when nothing in the formula is on the list', artworkChecklistGaps(project([entry({})], ['Glycerin'], tagRow({ status: 'Not Applicable', naRationale: 'none listed', naReviewer: 'Rae' })), 'complete').length === 0);
t('Complete stands on the list revision the server stamped', artworkChecklistGaps(piProject([entry({})], tagRow({ piListRevision: rev })), 'complete').length === 0, JSON.stringify(artworkChecklistGaps(piProject([entry({})], tagRow({ piListRevision: rev })), 'complete')));
t('...a Complete check with no stamp is not trusted', artworkChecklistGaps(piProject([entry({})], tagRow({ piListRevision: '' })), 'complete').some((g) => /without a record/.test(g)));
t('...and an entry that changed after it was completed makes it stale', artworkChecklistGaps(piProject([entry({ revision: 9 })], tagRow({ piListRevision: rev })), 'complete').some((g) => /changed after this was completed/.test(g)));
t('a row-level gap names the check', artworkChecklistRowGaps(p0, { reviewItem: 'Barcode / pack codes', status: 'Not Started' } as RegisterRow, 'complete')[0]?.startsWith('Barcode / pack codes') === true);

// --- derived cells ---------------------------------------------------------------------------------------
const derived = deriveRegisterRows('artworkLabelReviewChecklist', rows((r) => r), piProject([entry({})], []));
t('the PI names row shows the names the label must print, the others show nothing', /Salvotect/.test(String(derived.find((r) => r.reviewItem === 'Tags for Proprietary Extracts on Labels')?.piNames)) && derived.filter((r) => r.piNames !== undefined).length === 1);
const claim = (wording: string): RegisterRow => ({ claimId: 'CLM-1', approvedWording: wording }) as RegisterRow;
const claimNotes = (wording: string) => String(deriveRegisterRows('claimEvidenceTraceability', [claim(wording)], piProject([entry({})], []))[0].piNameNote);
t('a claim that spells a listed ingredient out by its technical description is flagged with the approved name', /Salvotect/.test(claimNotes('Soothes with Salvia microphylla water extract')));
t('...a claim that uses the trade name, or names nothing on the list, is not', claimNotes('Soothes with Salvotect™ (MBc Research Parks PI)') === '' && claimNotes('Moisturises for 24 hours') === '');
t('piNamesNotUsed ignores entries that are not approved', piNamesNotUsed('Salvia microphylla water extract', [entry({ status: 'Proposed' })], TODAY).length === 0);

// --- the gate items --------------------------------------------------------------------------------------
const item = (gate: string, id: string) => GATE_READINESS[gate].find((i) => i.id === id);
t('Gate 6 identifies the checks, Gate 10 holds the regulatory review, Gate 11 needs them all', JSON.stringify(item('SG06', 'sg06-label-checks-identified')?.check) === '{"kind":"artworkChecklist","stage":"identified"}' && JSON.stringify(item('SG10', 'sg10-label-review-regulatory')?.check) === '{"kind":"artworkChecklist","stage":"regulatory"}' && JSON.stringify(item('SG11', 'sg11-artwork-review-complete')?.check) === '{"kind":"artworkChecklist","stage":"complete"}');
t('all three are Mandatory', ['sg06-label-checks-identified', 'sg10-label-review-regulatory', 'sg11-artwork-review-complete'].every((id) => ['SG06', 'SG10', 'SG11'].some((g) => item(g, id)?.tier === 'Mandatory')));

if (bad > 0) {
  console.log(`\n${bad} FAILED`);
  process.exit(1);
}
console.log('\nAll proprietary-ingredient name cases passed');
