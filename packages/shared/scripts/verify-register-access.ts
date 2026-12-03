// SW-34: who may change the important cells of a register. Pure functions over a hand-built project; the API's refusal is
// exercised by hand against a one-off API and by `npm run verify:e2e`.
// Run: npm run verify:register-access
import { createEmptyProject } from '../../../apps/web/src/store/factory';
import { REGISTER_CONFIGS, type RegisterConfig } from '../src/config/registers';
import { holdsColumnFunction, isSensitiveColumn, registerAccessViolations, registerAssignedPeople } from '../src/utils/registerAccess';
import { gateEvidenceSnapshot, snapshotChanges } from '../src/utils/gateSnapshot';

let bad = 0;
const t = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !extra ? '' : `   ${extra}`}`);
  if (!ok) bad++;
};
const cfg = (key: string): RegisterConfig => REGISTER_CONFIGS.find((c) => c.key === key)!;

const project = createEmptyProject({
  id: 'T', productCode: 'T', projectLead: 'Lena Lead', markets: ['Vietnam'],
  reviewers: { regulatory: 'Rita Reg', ri: 'Rick RI', 'project-manager': 'Pam PM' },
} as never);
const watch = cfg('prohibitedIngredients');
const rows = project.registers['prohibitedIngredients'];
const edit = (patch: Record<string, unknown>) => rows.map((r, i) => (i === 0 ? { ...r, ...patch } : r));
const who = (name: string, isAdmin = false) => ({ displayName: name, isAdmin });
const v = (name: string, patch: Record<string, unknown>, isAdmin = false) => registerAccessViolations(project, watch, rows, edit(patch), who(name, isAdmin));

const people = registerAssignedPeople(project, watch);
t('assigned = Review owner, co-signers, Project Manager and the Lead', ['rita reg', 'rick ri', 'pam pm', 'lena lead'].every((n) => people.has(n)));
t('a stranger is not assigned', !people.has('sam stranger'));

t('a stranger may add plain information (evidence link)', v('Sam Stranger', { evidenceLink: 'https://x' }).length === 0);
t('a stranger may not change a status', v('Sam Stranger', { productStatus: 'Needs Safety Review' }).length === 1);
t('a stranger may not change the work status', v('Sam Stranger', { status: 'Complete' }).length === 1);
t('the Review owner may', v('Rita Reg', { productStatus: 'Needs Safety Review' }).length === 0);
t('a co-signer may', v('Rick RI', { status: 'Complete' }).length === 0);
t('the Project Manager may', v('Pam PM', { status: 'Complete' }).length === 0);
t('the Lead may', v('Lena Lead', { status: 'Complete' }).length === 0);
t('an administrator may', v('Sam Stranger', { status: 'Complete' }, true).length === 0);
t('names are compared without case or spaces', v('  rita reg ', { status: 'Complete' }).length === 0);

// The Reviewer named on a row counts for that row only.
const named = rows.map((r, i) => (i === 0 ? { ...r, reviewer: 'Sam Stranger' } : r));
const withReviewer = { ...project, registers: { ...project.registers, prohibitedIngredients: named } };
t('the Reviewer named on a row may change that row', registerAccessViolations(withReviewer, watch, named, named.map((r, i) => (i === 0 ? { ...r, status: 'Complete' } : r)), who('Sam Stranger')).length === 0);
t('...but not another row', registerAccessViolations(withReviewer, watch, named, named.map((r, i) => (i === 1 ? { ...r, status: 'Complete' } : r)), who('Sam Stranger')).length === 1);

// Rows.
const free = cfg('supplierRmEvidence');
const freeRows = [{ rmCode: 'A', status: 'Not Started' }] as never[];
t('a stranger may not add a row to a free register', registerAccessViolations(project, free, [], freeRows, who('Sam Stranger')).length === 1);
t('an assigned person may', registerAccessViolations(project, free, [], freeRows, who('Lena Lead')).length === 0);
t('a stranger may not delete a row', registerAccessViolations(project, free, freeRows, [], who('Sam Stranger')).length === 1);

// The three registers with no Review owner.
t('the feedback sheet is open to everyone', registerAccessViolations(project, cfg('systemFeedback'), [], [{ status: 'x' }] as never[], who('Sam Stranger')).length === 0);
t('the template index is the Lead\'s and administrators\' alone', registerAccessViolations(project, cfg('templateIndex'), [], [{ status: 'x' }] as never[], who('Sam Stranger')).length === 1 && registerAccessViolations(project, cfg('templateIndex'), [], [{ status: 'x' }] as never[], who('Lena Lead')).length === 0);

// What counts as important.
const col = (type: string, label = 'X', sensitive?: boolean) => ({ key: 'k', label, type, sensitive }) as never;
t('select, checkbox, signature and multiSelect are important', ['select', 'checkbox', 'signature', 'multiSelect'].every((k) => isSensitiveColumn(col(k))));
t('text, date, number, textarea are plain information', ['text', 'date', 'number', 'textarea'].every((k) => !isSensitiveColumn(col(k))));
t('a person who recorded an act is important, an Owner is not', isSensitiveColumn(col('user', 'Verified by')) && isSensitiveColumn(col('user', 'Reviewer')) && !isSensitiveColumn(col('user', 'Owner')));
t('an explicit flag overrides the kind', isSensitiveColumn(col('text', 'X', true)) && !isSensitiveColumn(col('select', 'X', false)));

// A function holder records the review that belongs to their function, in a register they do not own (2026-12-02, found walking a project through the screens).
const ledger = cfg('claimEvidenceTraceability');
const withHolders = createEmptyProject({
  id: 'T2', productCode: 'T2', projectLead: 'Lena Lead', markets: ['Vietnam'],
  reviewers: { ri: 'Rick RI', 'regulatory-claims': 'Chi Chu', 'technical-claims': 'Tess Tech' },
} as never);
const claim = [{ claimId: 'CLM-001', approvedWording: 'w', regulatoryReviewOutcome: '', technicalReviewOutcome: '' }] as never[];
const reviewed = (patch: Record<string, unknown>) => [{ ...(claim[0] as object), ...patch }] as never[];
t('the Regulatory Claims holder may record the Regulatory review outcome', registerAccessViolations(withHolders, ledger, claim, reviewed({ regulatoryReviewOutcome: 'Approved' }), who('Chi Chu')).length === 0);
t('...but not the Technical one', registerAccessViolations(withHolders, ledger, claim, reviewed({ technicalReviewOutcome: 'Approved' }), who('Chi Chu')).length === 1);
t('the Technical Claims holder may record the Technical review outcome', registerAccessViolations(withHolders, ledger, claim, reviewed({ technicalReviewOutcome: 'Approved' }), who('Tess Tech')).length === 0);
t('a stranger may record neither', registerAccessViolations(withHolders, ledger, claim, reviewed({ regulatoryReviewOutcome: 'Approved' }), who('Sam Stranger')).length === 1);
t('a function holder still cannot add a row', registerAccessViolations(withHolders, ledger, claim, [...claim, ...reviewed({ claimId: 'CLM-002' })], who('Chi Chu')).length === 1);
// The market pack requirements' Gate 10 verification is Regulatory's act (found walking Gate 10: the Regulatory person had no way to record it).
{
  const pack = REGISTER_CONFIGS.find((c) => c.key === 'marketPackChecklist')!;
  const packRow = [{ market: 'Australia', complianceStatus: 'Not assessed', verifiedBy: '' }] as never[];
  const verified = (patch: Record<string, unknown>) => [{ ...(packRow[0] as object), ...patch }] as never[];
  const reg = { ...withHolders, identity: { ...withHolders.identity, reviewers: { ...withHolders.identity.reviewers, regulatory: 'Chi Chu' } } } as typeof withHolders;
  t('the Regulatory person may record the Gate 10 verification of the market pack requirements', registerAccessViolations(reg, pack, packRow, verified({ complianceStatus: 'Compliant', verifiedBy: 'Chi Chu' }), who('Chi Chu')).length === 0);
  t('...a stranger may not', registerAccessViolations(reg, pack, packRow, verified({ complianceStatus: 'Compliant', verifiedBy: 'Sam Stranger' }), who('Sam Stranger')).length >= 1);
}
// The Artwork / Label Review Checklist's Regulatory checks are completed by the Regulatory person, who is not the sheet's assigned person (R6-Q56).
{
  const lbl = REGISTER_CONFIGS.find((c) => c.key === 'artworkLabelReviewChecklist')!;
  const lblRows = [{ reviewItem: 'Claims and benefit wording', owner: 'Marketing / Regulatory', status: 'In Progress', evidenceLink: '' }] as never[];
  const done = (patch: Record<string, unknown>) => [{ ...(lblRows[0] as object), ...patch }] as never[];
  const reg2 = { ...withHolders, identity: { ...withHolders.identity, reviewers: { ...withHolders.identity.reviewers, regulatory: 'Chi Chu', packaging: 'Lily' } } } as typeof withHolders;
  t('the Regulatory person may complete a check on the artwork checklist', registerAccessViolations(reg2, lbl, lblRows, done({ status: 'Complete', evidenceLink: 'https://x/e' }), who('Chi Chu')).length === 0);
  t('...a stranger may not', registerAccessViolations(reg2, lbl, lblRows, done({ status: 'Complete' }), who('Sam Stranger')).length >= 1);
}
// The claim-use register's two approvals are the function holders' too (found walking Gate 10: the Technical Claims holder could not record his own approval).
{
  const sku = REGISTER_CONFIGS.find((c) => c.key === 'skuClaimsPifRegister')!;
  const useRow = [{ useId: 'CU-001', claimId: 'CLM-001', useTechnicalApprover: '', useRegulatoryApprover: '' }] as never[];
  const withApproval = (patch: Record<string, unknown>) => [{ ...(useRow[0] as object), ...patch }] as never[];
  t('the Technical Claims holder may record the Technical approval of a claim use', registerAccessViolations(withHolders, sku, useRow, withApproval({ useTechnicalApprover: 'Tess Tech' }), who('Tess Tech')).length === 0);
  t('...and the Regulatory Claims holder the Regulatory one, not the Technical one', registerAccessViolations(withHolders, sku, useRow, withApproval({ useRegulatoryApprover: 'Chi Chu' }), who('Chi Chu')).length === 0 && registerAccessViolations(withHolders, sku, useRow, withApproval({ useTechnicalApprover: 'Chi Chu' }), who('Chi Chu')).length >= 1);
}
t('holdsColumnFunction reads the own assignment of the project', holdsColumnFunction(withHolders, ledger.columns.find((c) => c.key === 'regulatoryReviewOutcome')!, who('chi chu')) && !holdsColumnFunction(withHolders, ledger.columns.find((c) => c.key === 'regulatoryReviewOutcome')!, who('Tess Tech')));

// An applicability decision belongs to the register it is about: whoever may change THAT register records it, and it does not touch earlier gates' signatures.
const decisions = cfg('registerApplicability');
const cmp = cfg('competitorTestingProtocol');
const decision = [{ register: cmp.title, decision: 'Not applicable', rationale: 'No comparative claim' }] as never[];
t('a stranger may not record an applicability decision', registerAccessViolations(withHolders, decisions, [], decision, who('Sam Stranger')).length === 1);
t('an assigned person of the decided register may', registerAccessViolations(withHolders, decisions, [], decision, who('Rick RI')).length === 0 || registerAccessViolations(withHolders, decisions, [], decision, who('Lena Lead')).length === 0);
t('an administrator may', registerAccessViolations(withHolders, decisions, [], decision, who('Sam Stranger', true)).length === 0);
const sg2Before = gateEvidenceSnapshot(withHolders, 'SG02');
const decided = { ...withHolders, registers: { ...withHolders.registers, registerApplicability: decision } };
t('a Gate 3 register decision does not make the signature of Gate 2 stale', snapshotChanges(sg2Before, gateEvidenceSnapshot(decided, 'SG02'), []).length === 0);
t('...but does show at Gate 3', snapshotChanges(gateEvidenceSnapshot(withHolders, 'SG03'), gateEvidenceSnapshot(decided, 'SG03'), []).some((c) => c.includes('registerApplicability')));

// A living register (rows keep arriving at later gates) does not make an earlier gate's signature stale when a row is ADDED, only when a signed row changes or goes.
const search = { ...withHolders, registers: { ...withHolders.registers, needsLiteratureSearchMethod: [{ searchId: 'SR-001', topic: 'UV filters', database: 'PubMed', sourceStatus: 'Searched' }] } };
const signed2 = gateEvidenceSnapshot(search, 'SG02');
const grown = { ...search, registers: { ...search.registers, needsLiteratureSearchMethod: [...search.registers.needsLiteratureSearchMethod, { searchId: 'SR-002', topic: 'UV filters', database: 'Cochrane', sourceStatus: 'Searched' }] } };
t('a search entry added at a later gate does not make Gate 2 stale', snapshotChanges(signed2, gateEvidenceSnapshot(grown, 'SG02'), []).length === 0, JSON.stringify(snapshotChanges(signed2, gateEvidenceSnapshot(grown, 'SG02'), [])));
// (No column of this register settles at Gate 2, so an edit to an entry is later-gate data there; what Gate 2 signed is which entries exist.)
// A signature taken before rows were named by id holds position-named lines and is still compared the way it was taken.
const legacy = { ...signed2, registerCells: { ...signed2.registerCells, needsLiteratureSearchMethod: '#0' } };
t('an older position-named signature still reads an unchanged register as unchanged', snapshotChanges(legacy, gateEvidenceSnapshot(search, 'SG02'), []).length === 0, JSON.stringify(snapshotChanges(legacy, gateEvidenceSnapshot(search, 'SG02'), [])));
t('...and an added row as a change, as before', snapshotChanges(legacy, gateEvidenceSnapshot(grown, 'SG02'), []).some((c) => c.includes('needsLiteratureSearchMethod')));
t('a signature taken while the register was empty is not made stale by rows that arrived at a later gate', snapshotChanges(gateEvidenceSnapshot({ ...withHolders, registers: { ...withHolders.registers, needsLiteratureSearchMethod: [] } }, 'SG02'), gateEvidenceSnapshot(grown, 'SG02'), []).length === 0);
// A market lane's signature does not cover another market's rows of a register (found walking Gate 10: the Vietnam artwork could not be approved because the Australia lane had signed).
{
  const art = { ...withHolders, registers: { ...withHolders.registers, packagingSpecsArtwork: [{ artworkId: 'ART-001', market: 'Vietnam', approval: '' }, { artworkId: 'ART-009', market: 'Australia', approval: '' }, { artworkId: 'ART-010', market: '', approval: '' }] } };
  const australia = gateEvidenceSnapshot(art, 'SG10', 'Australia');
  const vietnamApproved = { ...art, registers: { ...art.registers, packagingSpecsArtwork: art.registers.packagingSpecsArtwork.map((r) => (r.artworkId === 'ART-001' ? { ...r, approval: 'Approved' } : r)) } };
  t('approving a Vietnam artwork row does not make the Australia lane stale', snapshotChanges(australia, gateEvidenceSnapshot(vietnamApproved, 'SG10', 'Australia'), []).length === 0, JSON.stringify(snapshotChanges(australia, gateEvidenceSnapshot(vietnamApproved, 'SG10', 'Australia'), [])));
  const australiaApproved = { ...art, registers: { ...art.registers, packagingSpecsArtwork: art.registers.packagingSpecsArtwork.map((r) => (r.artworkId === 'ART-009' ? { ...r, approval: 'Approved' } : r)) } };
  t('...but changing an Australia row does', snapshotChanges(australia, gateEvidenceSnapshot(australiaApproved, 'SG10', 'Australia'), []).length > 0);
  const sharedApproved = { ...art, registers: { ...art.registers, packagingSpecsArtwork: art.registers.packagingSpecsArtwork.map((r) => (r.artworkId === 'ART-010' ? { ...r, approval: 'Approved' } : r)) } };
  t('...and so does a row that belongs to every market', snapshotChanges(australia, gateEvidenceSnapshot(sharedApproved, 'SG10', 'Australia'), []).length > 0);
}
const removed = { ...search, registers: { ...search.registers, needsLiteratureSearchMethod: [] } };
t('...and so does removing it', snapshotChanges(signed2, gateEvidenceSnapshot(removed, 'SG02'), []).some((c) => c.includes('needsLiteratureSearchMethod')));

// Reconciling the BOM lines after the Gate 05 lock does not make Gate 5's signature stale; changing a percentage does. A signature taken before the flags were left
// out of the digest (it still carries them) reads the same.
const withBom = (reconciled: boolean, pct = 50) => ({ ...withHolders, bom: [{ line: 1, rmCode: 'RM-1', inciName: 'Aqua', functionRole: 'Solvent', supplier: 'X', percentWw: pct, costPerKg: 1, reconciled }] as never });
const sg5 = gateEvidenceSnapshot(withBom(false), 'SG05');
t('reconciling a BOM line does not make Gate 5 stale', snapshotChanges(sg5, gateEvidenceSnapshot(withBom(true), 'SG05'), []).length === 0, JSON.stringify(snapshotChanges(sg5, gateEvidenceSnapshot(withBom(true), 'SG05'), [])));
t('...a changed percentage does', snapshotChanges(sg5, gateEvidenceSnapshot(withBom(true, 51), 'SG05'), []).some((c) => /BOM/i.test(c)));
const legacyBom = { ...sg5, projectData: { ...sg5.projectData, bom: '[{"costPerKg":1,"functionRole":"Solvent","inciName":"Aqua","line":1,"percentWw":50,"reconciled":false,"rmCode":"RM-1","supplier":"X"}]' } };
t('a signature that still carries the reconciled flags reads the same', snapshotChanges(legacyBom, gateEvidenceSnapshot(withBom(true), 'SG05'), []).length === 0, JSON.stringify(snapshotChanges(legacyBom, gateEvidenceSnapshot(withBom(true), 'SG05'), [])));

if (bad) {
  console.error(`\n${bad} FAILED`);
  process.exit(1);
}
console.log('\nall passed');
