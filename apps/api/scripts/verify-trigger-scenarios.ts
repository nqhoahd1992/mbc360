// Scenario table for the readiness triggers, run on a ProjectData built THROUGH THE REAL MAPPER (apps/api/scripts/lib/mapped-project.ts),
// so the fixtures have the shape the server really produces. Each row is a set of facts and the state the SME's rule says the trigger must
// be in. It is the executable form of the answer, not a copy of the implementation: expected values come from the answers recorded in
// docs/rules/Business_Rules_Confirmation_*.md and the Round 4 / Round 5 notes in CLAUDE.md, quoted in each group's comment.
// Run: npm run verify:trigger-scenarios (the rules are read from packages/shared/dist: run `npm run build -w @mbc360/shared` first after
// editing them). Add a row for every trigger rule and for every trigger bug, and see it fail before the fix.
import { evaluateTrigger } from '@mbc360/shared/utils/gateProgress';
import type { ReadinessTrigger } from '@mbc360/shared/config/gateReadiness';
import { mappedProject, type MappedProjectOptions } from './lib/mapped-project';

type State = 'applies' | 'doesNotApply' | 'notAssessed';
interface Scenario {
  name: string;
  facts: MappedProjectOptions;
  expect: State;
}
const GROUPS: { trigger: ReadinessTrigger; rule: string; scenarios: Scenario[] }[] = [];
const group = (trigger: ReadinessTrigger, rule: string, scenarios: Scenario[]) => GROUPS.push({ trigger, rule, scenarios });

const users = (...labels: string[]): MappedProjectOptions => ({ ticks: { targetUsers: labels } });
const confirmedReason = { foreseeableContactRationale: 'No contact is foreseeable: adults only', foreseeableContactConfirmedBy: 'Reviewer' };
const launched = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  market: 'Vietnam',
  launchApproval: 'Approved',
  actualLaunchDate: new Date('2026-06-01'),
  ...over,
});

// ---- skincareForTwo ---------------------------------------------------------------------------------------------------------------------
// Pregnancy, breastfeeding or postpartum as a target user switches the maternal pathway on. With none ticked, Round 5 question 1(d): an
// exclusion "must consider intended and reasonably foreseeable contact, not only marketing ticks" — a written, confirmed reason settles it,
// an absent tick never does.
group('skincareForTwo', 'maternal users, or a confirmed reason why contact is not foreseeable', [
  { name: 'Pregnancy is a target user', facts: users('Pregnancy'), expect: 'applies' },
  { name: 'Breastfeeding is a target user', facts: users('General adult', 'Breastfeeding'), expect: 'applies' },
  { name: 'Postpartum is a target user', facts: users('Postpartum'), expect: 'applies' },
  { name: 'only an infant is a target user: the maternal question is not asked', facts: users('Infant 0+'), expect: 'doesNotApply' },
  { name: 'no maternal or infant user and no reason: nobody has assessed it', facts: users('General adult'), expect: 'notAssessed' },
  { name: 'nothing recorded at all', facts: {}, expect: 'notAssessed' },
  { name: 'adults only and a confirmed written reason', facts: { ...users('General adult'), columns: confirmedReason }, expect: 'doesNotApply' },
  { name: 'a reason nobody has confirmed does not switch it off', facts: { ...users('General adult'), columns: { foreseeableContactRationale: 'No contact' } }, expect: 'notAssessed' },
]);

// ---- humanStudyPlanned ------------------------------------------------------------------------------------------------------------------
// Round 4 question 9: an explicit Yes / No / Undecided; "Undecided" and no answer both block ("prevent Gate 8 from closing"); a started
// Study Protocol counts as Yes and "a stale No can never mask a protocol somebody has begun filling in".
group('humanStudyPlanned', 'Yes / No / Undecided, or a protocol already started', [
  { name: 'answered Yes', facts: { columns: { humanStudyPlanned: 'Yes' } }, expect: 'applies' },
  { name: 'answered No', facts: { columns: { humanStudyPlanned: 'No' } }, expect: 'doesNotApply' },
  { name: 'answered Undecided', facts: { columns: { humanStudyPlanned: 'Undecided' } }, expect: 'notAssessed' },
  { name: 'never answered', facts: {}, expect: 'notAssessed' },
  { name: 'a protocol has a planned value, though the answer says No', facts: { columns: { humanStudyPlanned: 'No' }, registers: { studyProtocolSetup: [{ plannedValue: '30 participants' }] } }, expect: 'applies' },
  { name: 'protocol rows exist but nothing is planned yet, answer No', facts: { columns: { humanStudyPlanned: 'No' }, registers: { studyProtocolSetup: [{ plannedValue: '' }] } }, expect: 'doesNotApply' },
]);

// ---- microbiologicallySusceptible -------------------------------------------------------------------------------------------------------
// Round 4 question 7: "A formula with no microbiological-susceptibility assessment must not automatically bypass preservative-strategy or
// preservative-efficacy requirements." Round 5 question 1(d): an anhydrous formula needs a documented microbiological-risk conclusion.
group('microbiologicallySusceptible', 'susceptible, or an assessed reason it is not', [
  { name: 'never classified', facts: {}, expect: 'notAssessed' },
  { name: 'Susceptible', facts: { columns: { microSusceptibility: 'Susceptible' } }, expect: 'applies' },
  { name: 'Self-preserving, assessed', facts: { columns: { microSusceptibility: 'Self-preserving' } }, expect: 'doesNotApply' },
  { name: 'Sterile, assessed', facts: { columns: { microSusceptibility: 'Sterile' } }, expect: 'doesNotApply' },
  { name: 'Anhydrous with no written conclusion', facts: { columns: { microSusceptibility: 'Anhydrous' } }, expect: 'notAssessed' },
  { name: 'Anhydrous with its microbiological-risk conclusion', facts: { columns: { microSusceptibility: 'Anhydrous', microRationale: 'water activity below 0.6' } }, expect: 'doesNotApply' },
]);

// ---- infantContact ----------------------------------------------------------------------------------------------------------------------
// Round 4 question 25(c): "Family use does not automatically mean a vulnerable population, but must prompt confirmation of the actual age
// groups included"; an unconfirmed family-use product is not assessed. Round 5 question 1(d): foreseeable contact needs a written reason.
group('infantContact', 'Infant 0+, or family use that includes infants', [
  { name: 'Infant 0+ is a target user', facts: users('Infant 0+'), expect: 'applies' },
  { name: 'family use, age groups not confirmed', facts: users('Family use'), expect: 'notAssessed' },
  { name: 'family use confirmed to include infants', facts: { ...users('Family use'), columns: { familyUseAgeGroups: 'Infant 0+, Child 3+' } }, expect: 'applies' },
  { name: 'family use confirmed to exclude infants, with a confirmed reason', facts: { ...users('Family use'), columns: { familyUseAgeGroups: 'Child 3+', ...confirmedReason } }, expect: 'doesNotApply' },
  { name: 'adults only and no reason', facts: users('General adult'), expect: 'notAssessed' },
  { name: 'adults only and a confirmed reason', facts: { ...users('General adult'), columns: confirmedReason }, expect: 'doesNotApply' },
  { name: 'a maternal user is ticked and no infant: the foreseeable-contact question is not asked', facts: users('Pregnancy'), expect: 'doesNotApply' },
]);

// ---- aseanMarket (rule E2) --------------------------------------------------------------------------------------------------------------
group('aseanMarket', 'the ASEAN checklist applies only where an ASEAN market is sold into', [
  { name: 'Vietnam', facts: { markets: ['Vietnam'] }, expect: 'applies' },
  { name: 'Vietnam among others', facts: { markets: ['Australia', 'Vietnam'] }, expect: 'applies' },
  { name: 'Australia only', facts: { markets: ['Australia'] }, expect: 'doesNotApply' },
  { name: 'no market recorded', facts: {}, expect: 'doesNotApply' },
]);

// ---- scaleUpRiskIdentified --------------------------------------------------------------------------------------------------------------
// Round 5 question 7(b): "A formula change classified Major also counts as a major reformulation for the Gate 9 scale-up trigger." The first
// version (F1.0) is not a change, a Minor change is not Major, and a Major change keeps counting after a later Minor one. A new development
// or any reformulation switches the assessment on; with nothing recorded it is not yet assessed.
const natures = (...labels: string[]): MappedProjectOptions => ({ ticks: { projectNature: labels } });
group('scaleUpRiskIdentified', 'a Major change, a new development or reformulation, or an affected area picked', [
  { name: 'only the first version F1.0 exists: nothing has been changed', facts: { versions: [{ version: 'F1.0' }] }, expect: 'notAssessed' },
  { name: 'the CURRENT version is a Major change (F1.0 -> F2.0 Major)', facts: { versions: [{ version: 'F1.0' }, { version: 'F2.0', revises: 'F1.0', changeType: 'Major' }] }, expect: 'applies' },
  { name: 'the current version is only a Minor change (F1.0 -> F1.1 Minor)', facts: { versions: [{ version: 'F1.0' }, { version: 'F1.1', revises: 'F1.0', changeType: 'Minor' }] }, expect: 'notAssessed' },
  { name: 'an EARLIER Major change still counts after a later Minor one', facts: { versions: [{ version: 'F1.0' }, { version: 'F2.0', revises: 'F1.0', changeType: 'Major' }, { version: 'F2.1', revises: 'F2.0', changeType: 'Minor' }] }, expect: 'applies' },
  { name: 'New development', facts: natures('New development'), expect: 'applies' },
  { name: 'a plain Reformulation still needs the documented risk screen', facts: natures('Reformulation'), expect: 'applies' },
  { name: 'another project type with nothing recorded', facts: natures('Packaging change'), expect: 'notAssessed' },
]);

// ---- newOrRepositionedProject -----------------------------------------------------------------------------------------------------------
// A3: new product, claim extension, repositioning, customer / distributor-led request, or a named benchmark; not for a purely administrative
// change. Round 4 question 11: the exemption needs the classification AND its confirmation by a named reviewer. Round 5 question 1(d):
// "Missing development/change data cannot justify N/A for competitor review."
const adminOnly = (confirmedBy?: string): Record<string, unknown> => ({
  administrativeOnly: 'Yes',
  administrativeOnlyRationale: 'label address correction only',
  ...(confirmedBy ? { administrativeOnlyConfirmedBy: confirmedBy } : {}),
});
group('newOrRepositionedProject', 'a development / change type, a customer-led request or a benchmark; not for a confirmed administrative-only change', [
  { name: 'a new development', facts: natures('New development'), expect: 'applies' },
  { name: 'a market extension', facts: natures('Market extension'), expect: 'applies' },
  { name: 'a customer request', facts: { ticks: { requestOrigin: ['Customer request'] } }, expect: 'applies' },
  { name: 'a distributor request', facts: { ticks: { requestOrigin: ['Distributor request'] } }, expect: 'applies' },
  { name: 'nothing recorded: missing data cannot justify N/A', facts: {}, expect: 'notAssessed' },
  { name: 'an internal proposal alone is not one of the limbs', facts: { ticks: { requestOrigin: ['Internal product-development proposal'] } }, expect: 'notAssessed' },
  { name: 'confirmed administrative-only, whatever the type', facts: { ...natures('Packaging change'), columns: adminOnly('Quality reviewer') }, expect: 'doesNotApply' },
  { name: 'administrative-only declared but nobody confirmed it: not exempt', facts: { ...natures('Packaging change'), columns: adminOnly() }, expect: 'applies' },
]);

// ---- commercialRequirementIsMust --------------------------------------------------------------------------------------------------------
// Round 4 question 36(b) with question 21: the costing item is conditional only where the Phase 1 row "Target cost or commercial boundary"
// is a Must; question 7's three states come from real data — priority set, row dispositioned N/A, nobody has prioritised it (blocks).
const commercial = (priority?: string, status?: string): MappedProjectOptions => ({
  requirements: [{ section: 'projectRequirements', requirement: 'Target cost or commercial boundary', ...(priority ? { priority } : {}), ...(status ? { status } : {}) }],
});
group('commercialRequirementIsMust', 'the commercial boundary requirement is a Must', [
  { name: 'priority Must', facts: commercial('Must'), expect: 'applies' },
  { name: 'priority Should', facts: commercial('Should'), expect: 'doesNotApply' },
  { name: 'priority Could', facts: commercial('Could'), expect: 'doesNotApply' },
  { name: 'nobody has prioritised it', facts: commercial(), expect: 'notAssessed' },
  { name: 'the row is N/A', facts: commercial(undefined, 'N/A'), expect: 'doesNotApply' },
  { name: 'the row does not exist on the project', facts: {}, expect: 'notAssessed' },
]);

// ---- openChangeControl ------------------------------------------------------------------------------------------------------------------
// Round 5 question 2(a): one assessment per post-market finding; a Pending or unanswered one blocks; an empty list is not "nothing to
// assess" (a review that found nothing records one entry answered No); a Yes makes it apply.
const finding = (answer: string): Record<string, unknown> => ({ id: `f-${answer}`, finding: 'Complaint trend', answer, sortOrder: 0, createdAt: new Date('2026-01-01') });
group('openChangeControl', 'a post-market finding assessed Yes (or a record open); Pending or none blocks', [
  { name: 'no finding recorded: an empty list still blocks', facts: {}, expect: 'notAssessed' },
  { name: 'one finding answered No', facts: { changeControlAssessments: [finding('No')] }, expect: 'doesNotApply' },
  { name: 'one finding answered Yes', facts: { changeControlAssessments: [finding('Yes')] }, expect: 'applies' },
  { name: 'one finding still Pending assessment', facts: { changeControlAssessments: [finding('Pending assessment')] }, expect: 'notAssessed' },
  { name: 'Pending beats another finding answered Yes', facts: { changeControlAssessments: [finding('Yes'), finding('Pending assessment')] }, expect: 'notAssessed' },
]);

// ---- rmRiskFlagged ----------------------------------------------------------------------------------------------------------------------
// Round 4 question 17: the company Raw Material Risk Overlay against the materials the project uses. An overlay row with an empty flag list is
// a real answer ("assessed, none of the eleven"); only a MISSING row means unclassified; a flagged material wins over an unclassified one; a
// project with no materials recorded at all is not assessed (never a vacuous pass).
const rm = (rmCode: string): Record<string, unknown> => ({ rmCode });
const overlay = (rmCode: string, flags: string[]): Record<string, unknown> => ({ id: `o-${rmCode}`, rmCode, flags });
group('rmRiskFlagged', 'a used material carries a risk flag in the company overlay', [
  { name: 'no material recorded at all', facts: {}, expect: 'notAssessed' },
  { name: 'a used material carries a flag', facts: { registers: { supplierRmEvidence: [rm('RM-1')] }, reference: { rmRisk: [overlay('RM-1', ['Allergen'])] } }, expect: 'applies' },
  { name: 'every used material is classified and none carries a flag', facts: { registers: { supplierRmEvidence: [rm('RM-1')] }, reference: { rmRisk: [overlay('RM-1', [])] } }, expect: 'doesNotApply' },
  { name: 'a used material has no overlay row: unclassified', facts: { registers: { supplierRmEvidence: [rm('RM-1'), rm('RM-2')] }, reference: { rmRisk: [overlay('RM-1', [])] } }, expect: 'notAssessed' },
  { name: 'a flagged material wins over an unclassified one', facts: { registers: { supplierRmEvidence: [rm('RM-1'), rm('RM-2')] }, reference: { rmRisk: [overlay('RM-1', ['Allergen'])] } }, expect: 'applies' },
]);

// ---- marketPackRequirements -------------------------------------------------------------------------------------------------------------
// Round 5 question 30: a blank market profile is unassessed and blocks; "not applicable" needs its rationale; requirements apply.
const profile = (market: string, over: Record<string, unknown>): Record<string, unknown> => ({ id: `p-${market}`, market, adverseEventReporting: false, pmsRecordsRequired: false, ...over });
group('marketPackRequirements', 'a market this project sells into states pack requirements on its profile', [
  { name: 'no market recorded', facts: {}, expect: 'doesNotApply' },
  { name: 'a market with no profile at all: unassessed', facts: { markets: ['Vietnam'] }, expect: 'notAssessed' },
  { name: 'a market whose profile states requirements', facts: { markets: ['Vietnam'], reference: { marketProfiles: [profile('Vietnam', { packRequirements: 'Vietnamese label' })] } }, expect: 'applies' },
  { name: 'a profile reviewed as not applicable, with its rationale', facts: { markets: ['Vietnam'], reference: { marketProfiles: [profile('Vietnam', { packRequirementsNa: true, packRequirementsRationale: 'no pack rules' })] } }, expect: 'doesNotApply' },
  { name: 'not applicable without a rationale stays unassessed', facts: { markets: ['Vietnam'], reference: { marketProfiles: [profile('Vietnam', { packRequirementsNa: true })] } }, expect: 'notAssessed' },
  { name: 'one market assessed with requirements, another unassessed: the gap holds', facts: { markets: ['Vietnam', 'Australia'], reference: { marketProfiles: [profile('Vietnam', { packRequirements: 'Vietnamese label' })] } }, expect: 'notAssessed' },
]);

// ---- productFormUnderEvaluation ---------------------------------------------------------------------------------------------------------
// Round 4 question 23(a): the Gate 2 brief left the product form open ("Product form under evaluation — to be confirmed by Gate 5").
group('productFormUnderEvaluation', 'the product type left open at Gate 2', [
  { name: 'the open option is ticked', facts: { ticks: { productType: ['Product form under evaluation — to be confirmed by Gate 5'] } }, expect: 'applies' },
  { name: 'a definite form is ticked', facts: { ticks: { productType: ['Cream'] } }, expect: 'doesNotApply' },
]);

// ---- productMarketed --------------------------------------------------------------------------------------------------------------------
// Round 4 question 4 and 14: "a product has launched in a market when the actual commercial launch date for that market is recorded" — a
// launch approval is not a launch; approved-but-not-launched is not yet assessed, never a pass.
group('productMarketed', 'an actual commercial launch date is recorded in a market not withdrawn', [
  { name: 'no market track at all', facts: {}, expect: 'doesNotApply' },
  { name: 'launch approved but no actual launch date yet', facts: { marketTracks: [{ market: 'Vietnam', launchApproval: 'Approved' }] }, expect: 'notAssessed' },
  { name: 'an actual launch date is recorded', facts: { marketTracks: [launched()] }, expect: 'applies' },
  { name: 'launched and then withdrawn from the only market', facts: { marketTracks: [launched({ withdrawnDate: new Date('2026-09-01') })] }, expect: 'doesNotApply' },
]);

// ---- pvPmsRequired ----------------------------------------------------------------------------------------------------------------------
// Round 4 question 4: enhanced surveillance for infants / young children, pregnancy, breastfeeding, postpartum, intimate use, eye area, a
// safety or adverse-event issue. Round 5 question 1(d): "Enhanced-surveillance N/A must assess all applicable triggers, including those not
// yet structured in the app" — four answered questions, each No with its reason and a confirming person.
const pmsNo = (key: string): Record<string, unknown> => ({ [key]: 'No', [`${key}Rationale`]: 'none applies', [`${key}ConfirmedBy`]: 'Quality reviewer' });
const allFourNo = { ...pmsNo('pmsNewActive'), ...pmsNo('pmsComplaintTrend'), ...pmsNo('pmsRecurringIssue'), ...pmsNo('pmsSurveillancePlan') };
group('pvPmsRequired', 'a vulnerable user, the eye area, a safety issue, or any of the four unreadable conditions answered Yes', [
  { name: 'an infant is a target user', facts: users('Infant 0+'), expect: 'applies' },
  { name: 'a breastfeeding user', facts: users('Breastfeeding'), expect: 'applies' },
  { name: 'the intimate area is a target user', facts: users('Intimate area'), expect: 'applies' },
  { name: 'the eye area is a target area', facts: { ticks: { targetArea: ['Eyes'] } }, expect: 'applies' },
  { name: 'a safety or adverse-event issue type is ticked', facts: { ticks: { postMarketIssueType: ['Safety or adverse event'] } }, expect: 'applies' },
  { name: 'nothing readable applies and the four questions are unanswered', facts: users('General adult'), expect: 'notAssessed' },
  { name: 'nothing readable applies and all four are answered No with reasons', facts: { ...users('General adult'), columns: allFourNo }, expect: 'doesNotApply' },
  { name: 'one of the four answered Yes', facts: { ...users('General adult'), columns: { ...allFourNo, pmsComplaintTrend: 'Yes' } }, expect: 'applies' },
  { name: 'a No with no reason is not an answer', facts: { ...users('General adult'), columns: { ...allFourNo, pmsNewActiveRationale: null } }, expect: 'notAssessed' },
]);

// ---- claimNeedsPerformanceEvidence ------------------------------------------------------------------------------------------------------
// A3 and Round 4 question 36(a): a claim in a performance-evidence category triggers it, except a Cosmetic claim declared as ingredient-level
// evidence that also says it claims no effect of the finished product (Round 5 question 28(a)).
const claim = (over: Record<string, unknown>): Record<string, unknown> => ({ claimId: 'CLM-001', ...over });
group('claimNeedsPerformanceEvidence', 'a claim whose category rests on product-level evidence', [
  { name: 'no claim declared', facts: {}, expect: 'doesNotApply' },
  { name: 'a Product performance claim', facts: { registers: { claimEvidenceTraceability: [claim({ claimCategory: 'Product performance' })] } }, expect: 'applies' },
  { name: 'a Sensory claim', facts: { registers: { claimEvidenceTraceability: [claim({ claimCategory: 'Sensory' })] } }, expect: 'applies' },
  { name: 'a claim of another category (Ingredient-level)', facts: { registers: { claimEvidenceTraceability: [claim({ claimCategory: 'Ingredient-level' })] } }, expect: 'doesNotApply' },
  { name: 'a Cosmetic claim on ingredient-level evidence that says it claims a product effect', facts: { registers: { claimEvidenceTraceability: [claim({ claimCategory: 'Cosmetic', evidenceBasisRequired: 'Ingredient-level evidence', claimsProductEffect: 'Yes' })] } }, expect: 'applies' },
  { name: 'a Cosmetic claim on ingredient-level evidence that says it claims no product effect', facts: { registers: { claimEvidenceTraceability: [claim({ claimCategory: 'Cosmetic', evidenceBasisRequired: 'Ingredient-level evidence', claimsProductEffect: 'No' })] } }, expect: 'doesNotApply' },
  { name: 'a Cosmetic claim on ingredient-level evidence that never answers the question', facts: { registers: { claimEvidenceTraceability: [claim({ claimCategory: 'Cosmetic', evidenceBasisRequired: 'Ingredient-level evidence' })] } }, expect: 'applies' },
]);

// ---- claimNeedsRegulatoryReview ---------------------------------------------------------------------------------------------------------
group('claimNeedsRegulatoryReview', 'a claim meets one of the review conditions of rule C1', [
  { name: 'no claim declared: there is nothing to review', facts: {}, expect: 'doesNotApply' },
]);

// ---- postLaunchReviewDue / productPerformanceFeedback ----------------------------------------------------------------------------------
// Round 4 questions 13-15: both need a product that has actually launched; before launch there is nothing to review.
group('postLaunchReviewDue', 'a launched product with a review due or a signal that brings one forward', [
  { name: 'not launched anywhere', facts: {}, expect: 'doesNotApply' },
  { name: 'launched, a safety or adverse event issue is ticked', facts: { marketTracks: [launched()], ticks: { postMarketIssueType: ['Safety or adverse event'] } }, expect: 'applies' },
  { name: 'launched, a regulator is the source of feedback', facts: { marketTracks: [launched()], ticks: { postMarketSources: ['Regulator'] } }, expect: 'applies' },
]);
group('productPerformanceFeedback', 'a performance issue, a performance finding, or product optimisation as an action', [
  { name: 'not launched and nothing ticked', facts: {}, expect: 'doesNotApply' },
  { name: 'a product performance issue is ticked', facts: { ticks: { postMarketIssueType: ['Product performance'] } }, expect: 'applies' },
  { name: 'product optimisation is the resulting action', facts: { ticks: { postMarketAction: ['Product optimisation'] } }, expect: 'applies' },
  // Round 4 question 15: "a formula, packaging or quality issue affects performance".
  { name: 'a packaging issue is ticked', facts: { ticks: { postMarketIssueType: ['Packaging issue'] } }, expect: 'applies' },
  { name: 'a formula issue is ticked', facts: { ticks: { postMarketIssueType: ['Formula issue'] } }, expect: 'applies' },
  { name: 'only an FAQ or education requirement is ticked', facts: { ticks: { postMarketIssueType: ['FAQ or education requirement'] } }, expect: 'doesNotApply' },
]);

let bad = 0;
let total = 0;
for (const g of GROUPS) {
  for (const s of g.scenarios) {
    total++;
    let got: string;
    try {
      got = evaluateTrigger(mappedProject(s.facts), g.trigger);
    } catch (e) {
      got = `ERROR ${(e as Error).message.split('\n')[0]}`;
    }
    const ok = got === s.expect;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${g.trigger}: ${s.name}${ok ? '' : `   expected ${s.expect}, got ${got}`}`);
    if (!ok) bad++;
  }
}
const covered = new Set(GROUPS.map((g) => g.trigger));
console.log(`\n${covered.size} triggers, ${total} scenarios.`);
console.log(bad === 0 ? 'All scenarios pass.' : `${bad} scenario(s) FAILED.`);
process.exit(bad === 0 ? 0 : 1);
