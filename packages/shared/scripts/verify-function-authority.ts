// Verifies Round 5 question 37: the Owner cell names a function with the person who holds it on the project (Unassigned when nobody does, never the Lead),
// and the role matrix shown on the Project team card is derived from the tables the rules read. Run: npm run verify:function-authority
import { LEAD_ASSIGNABLE_ROLE_KEYS, REVIEW_ROLES, ownerFunctionWithPeople } from '../src/config/reviewers';
import { functionAuthority, unknownFunctionKeys } from '../src/utils/functionAuthority';

let bad = 0;
const t = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `   ${detail}`}`);
  if (!ok) bad++;
};

// --- the Owner cell ---------------------------------------------------------------------------------
const people: Record<string, string> = {
  'project-owner': 'Olga',
  ri: 'Rina',
  regulatory: 'Reg',
  'sales-marketing': 'Sam',
  'raw-material': 'Rob',
  formulation: 'Fay',
  'safety-scientific': 'Sofia',
  'clinical-study': 'Clara',
  quality: 'Quentin',
  manufacturing: 'Max',
  packaging: 'Pia',
  finance: 'Finn',
  'legal-ip': 'Lea',
};
const show = (text: string, reviewers = people) => ownerFunctionWithPeople(text, reviewers);
t('each function the answer lists reads its own holder', show('Safety') === 'Safety — Sofia' && show('Clinical') === 'Clinical — Clara' && show('Quality') === 'Quality — Quentin' && show('Manufacturing') === 'Manufacturing — Max' && show('Finance') === 'Finance — Finn' && show('Legal') === 'Legal — Lea');
t('Quality is the Quality role and Packaging the Packaging / Artwork role, not the labels the form used to carry', show('Quality') === 'Quality — Quentin' && show('Packaging') === 'Packaging — Pia' && show('Artwork') === 'Artwork — Pia');
t('"Project owner" is its own role, not the Project Manager or the Lead', show('Project owner', { ...people, 'project-manager': 'Pam' }) === 'Project owner — Olga');
t('R&I and Procurement read the R&I and Raw Material roles', show('R&I') === 'R&I — Rina' && show('Procurement') === 'Procurement — Rob');
t('"Formulation / NPD" is the one Formulation role, shown once', show('Formulation / NPD') === 'Formulation — Fay');
t('a joint Owner cell shows every function it names, each with its own person', show('Safety / Regulatory') === 'Safety — Sofia / Regulatory — Reg', show('Safety / Regulatory'));
const none: Record<string, string> = {};
t('a function nobody holds says Unassigned', show('Finance', none) === 'Finance — Unassigned' && show('Safety / Clinical', none) === 'Safety — Unassigned / Clinical — Unassigned');
t('...and the Lead is never put in its place', !show('Finance', { 'project-manager': 'Pam' }).includes('Pam'));
t('a word that matches no function stays exactly as the workbook wrote it', show('Claims') === 'Claims' && show('QA') === 'QA' && show('Scientific Review') === 'Scientific Review');

// --- the role matrix ---------------------------------------------------------------------------------
t('every function a decision names is a review role (a typo would hand the decision to nobody)', unknownFunctionKeys().length === 0, unknownFunctionKeys().join(', '));
const must = ['safety-scientific', 'regulatory', 'quality', 'technical-claims', 'regulatory-claims', 'quality-change-control', 'quality-microbiology', 'manufacturing', 'commercial-approver', 'ri'];
t('the roles the rules lean on most each have decisions listed', must.every((k) => functionAuthority(k).length > 0), must.filter((k) => functionAuthority(k).length === 0).join(', '));
t('Safety acknowledges generated not-applicable items and assesses a raw-material change', functionAuthority('safety-scientific').some((l) => /Acknowledges/.test(l)) && functionAuthority('safety-scientific').some((l) => /Raw Material Risk/.test(l)));
t('the Quality / change-control reviewer triages a change', functionAuthority('quality-change-control').some((l) => /triage/i.test(l)));
t('Regulatory Claims and Technical Claims approve a claim revision', functionAuthority('regulatory-claims').some((l) => /claim revision/.test(l)) && functionAuthority('technical-claims').some((l) => /claim revision/.test(l)));
t('a role no rule names yet has no decisions listed (and is not given an invented one)', functionAuthority('finance').length === 0 && functionAuthority('legal-ip').length === 0 && functionAuthority('no-such-role').length === 0);
const roles = REVIEW_ROLES.filter((r) => LEAD_ASSIGNABLE_ROLE_KEYS.includes(r.key));
console.log(`\n${roles.length} roles the Lead assigns; ${roles.filter((r) => functionAuthority(r.key).length === 0).map((r) => r.label).join(', ') || 'none'} name no decision yet`);

if (bad > 0) {
  console.log(`\n${bad} FAILED`);
  process.exit(1);
}
console.log('\nAll function authority cases passed');
