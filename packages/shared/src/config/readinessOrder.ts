// The order the readiness list is shown in: the order the WORK happens (project owner, 2026-12-05) — a blocker that needs the output of
// another comes after it ("B needs A's output, so A is listed before B"). This is a software choice about how the list reads, not a business
// rule: it changes nothing about what blocks a gate. Declared order in gateReadiness.ts is the SME's appendix order with later additions
// appended, so it says nothing about sequence; this file does.
//
// Per gate, the content items in work order. Everything the engine adds around them has a fixed place (see workflowRank in
// utils/gateProgress.ts): holds first (a change awaiting triage, a release hold — resolving them can change everything else), then these items,
// then the open next actions, the registers still to close, the Phase Gate Flow card (Stage → Complete, Owner, Due date, Evidence) and the
// signatures last — each of those needs the work before it, and the signatures attest to all of it.
//
// `npm run verify:readiness` (sweep S9) fails when a gate's item is missing from its list here or listed that does not exist, so a new
// requirement has to be placed. Signature items (gateSignedOff) are not listed: they are always last.
export const READINESS_WORKFLOW_ORDER: Record<string, string[]> = {
  // Open the record → who owns it → where the request came from → what it covers → for whom and where → what limits it.
  SG01: ['sg01-request', 'sg01-owner', 'sg01-source', 'sg01-scope', 'sg01-market-user', 'sg01-constraints'],

  // Type, users, use and markets first; what follows from them (vulnerable users, infant use, open product form); the requirements and what
  // was deferred; costs; the scientific needs and their grading; the approved brief gathers all of it, so it comes last.
  SG02: [
    'sg02-product-type',
    'sg02-user',
    'sg02-use',
    'sg02-markets',
    'sg02-vulnerable',
    'sg02-infant-context',
    'sg02-product-form-action',
    'sg02-requirements',
    'sg02-requirements-deferred',
    'sg02-requirements-deferral-tracked',
    'sg02-commercial',
    'sg02-npd-needs-content',
    'sg02-applic-needsAnatomyExposureNotes',
    'sg02-applic-needsLiteratureSearchMethod',
    'sg02-applic-carrierReviewSummary',
    'sg02-applic-carrierEmollientReview',
    'sg02-need-grades',
    'sg02-brief',
  ],

  // The concept; the competitor landscape it is set against; the target product; then the claims — proposed, classified, their evidence
  // basis and requirements, their preliminary grade — and the regulatory review of the risky ones; the gate decision records it all.
  SG03: [
    'sg03-concept',
    'sg03-npd-competitor-content',
    'sg03-benchmark',
    'sg03-applic-competitorLandscapeSummary',
    'sg03-applic-currentSolutionsStandardOfCare',
    'sg03-applic-competitorTestingProtocol',
    'sg03-npd-target-product-progress',
    'sg03-claims',
    'sg03-no-claims',
    'sg03-classification',
    'sg03-evidence-basis',
    'sg03-evidence-reqs',
    'sg03-applic-twinkle5ClaimsMap',
    'sg03-applic-mechanismClaimsMap',
    'sg03-claim-grade',
    'sg03-reg-claims',
    'sg03-decision',
  ],

  // The ingredient set → what each one is → its supplier's evidence and the outcome recorded for each material → the screens against the
  // watch-lists (reviewed, then dispositioned) → the maternal, fragrance, allergen and infant reviews that read the same set.
  SG04: [
    'sg04-ingredients',
    'sg04-identity',
    'sg04-supplier',
    'sg04-applic-productDevelopmentProfile',
    'sg04-applic-ingredientMonograph',
    'sg04-rm-dispositioned',
    'sg04-rm-conditional',
    'sg04-rm-usable',
    'sg04-prohibited-screen',
    'sg04-watchlist-reviewed',
    'sg04-watchlist-conditional',
    'sg04-no-remove',
    'sg04-watchlist-dispositioned',
    'sg04-general-caution',
    'sg04-pb-screen',
    'sg04-applic-fragranceSafety',
    'sg04-applic-fragranceAllergenLog',
    'sg04-allergen',
    'sg04-infant-suitability',
  ],

  // The formula version → its composition → the properties that follow (pH, process, preservative, form) → compatibility and the efficacy
  // rationale → the target product and the technology behind it → the evidence plan, the claims' grade and the search record → costing →
  // the development decision.
  SG05: [
    'sg05-redo-evidence',
    'sg05-version',
    'sg05-composition',
    'sg05-ph',
    'sg05-process',
    'sg05-preservative',
    'sg05-product-form',
    'sg05-compatibility',
    'sg05-efficacy',
    'sg05-infant-formula',
    'sg05-applic-backbonePlatformTechnology',
    'sg05-applic-needsTechnologyTraceability',
    'sg05-applic-efficacyAssurance',
    'sg05-applic-potencyProcessControl',
    'sg05-applic-productFamilyRegister',
    'sg05-npd-target-product-content',
    'sg05-npd-evidence-plan',
    'sg05-evidence-plan-confirmed',
    'sg05-claim-grade-basis',
    'sg05-search-record',
    'sg05-costing',
    'sg05-costing-must',
    'sg05-costing-must-carried',
    'sg05-decision',
  ],

  // The pack → whether the product fits it → the components' supplier → the label and artwork requirements → the market's pack rules →
  // the checks that apply to the artwork, identified from all that → the link to the controlled evidence.
  SG06: [
    'sg06-pack-spec',
    'sg06-compatibility',
    'sg06-supplier',
    'sg06-artwork',
    'sg06-market-pack',
    'sg06-infant-packaging',
    'sg06-applic-artworkLabelReviewChecklist',
    'sg06-label-checks-identified',
    'sg06-evidence-link',
  ],

  // The material evidence and the reconciled formula come first — every safety judgement is about THAT formula; then the watch-list
  // matches taken up and the screens closed; the safety matrix and its coverage; exposure and allergen review; the safety questions and the
  // maternal / infant compartments; the restrictions linked; the conclusion; the final safety release; no open finding. The safety
  // reviewer's approval is a signature and comes last.
  SG07: [
    'sg07-redo-evidence',
    'sg07-rm-evidence-complete',
    'sg07-rm-evidence-non-formula',
    'sg07-bom-reconciled',
    'sg07-bom-matches-prohibited',
    'sg07-bom-matches-pb',
    'sg07-prohibited-closed',
    'sg07-general-caution',
    'sg07-maternal-caution',
    'sg07-matrix-rows',
    'sg07-matrix-coverage',
    'sg07-exposure',
    'sg07-allergen',
    'sg07-applic-formulationSafetyProfile',
    'sg07-applic-eyeSafetyEvidence',
    'sg07-safety-questions',
    'sg07-maternal-infant',
    'skincare-for-two',
    'sg07-infant-safety',
    'sg07-screen-check',
    'sg07-restrictions-linked',
    'sg07-conclusion',
    'sg07-final-safety',
    'sg07-no-critical',
    'sg07-medium-findings',
  ],

  // The plan → what must be tested → the methods and their acceptance criteria → the detailed protocol and the study plans → the
  // human-study approval (before anybody is recruited) → the tests triggered by use → the reports → what was demonstrated → the final grade.
  SG08: [
    'sg08-redo-evidence',
    'sg08-plan',
    'sg08-required-tests',
    'sg08-methods',
    'sg08-acceptance',
    'sg08-npd-evidence-protocol',
    'sg08-applic-efficacyStudyPlan',
    'sg08-human-study',
    'sg08-infant-testing',
    'sg08-applic-studyParticipantLog',
    'sg08-applic-functionalEfficacy',
    'sg08-applic-clinicalHumanEvidence',
    'sg08-reports',
    'sg08-applic-testReportIndex',
    'sg08-evidence-demonstrated',
    'sg08-final-grade',
  ],

  // Stability and its criteria → the pack and preservative checks → scale-up and the infant testing → the conclusion → deviations and
  // risks reviewed → the release-readiness conclusion → the retest / CAPA pathway that follows from it.
  SG09: [
    'sg09-redo-evidence',
    'sg09-stability',
    'sg09-acceptance',
    'sg09-pack-compat',
    'sg09-pet',
    'sg09-applic-microPetEvidence',
    'sg09-scaleup',
    'sg09-infant-testing',
    'sg09-stability-conclusion',
    'sg09-deviations',
    'sg09-conclusion',
    'sg09-retest-pathway',
  ],

  // The material evidence and the controlled formula → the claims register and the evidence behind each claim → the safety and
  // performance evidence → the evidence standard (hierarchy, exemptions, basis, grade, search) → the approved wording → the dossier and
  // each market's checklist → the label and artwork review → published information → the market's pack rules → regulatory approval.
  SG10: [
    'sg10-redo-evidence',
    'sg10-rm-evidence-complete',
    'sg10-rm-evidence-non-formula',
    'sg10-cosmetri-formula',
    'sg10-claims-register',
    'sg10-claim-evidence',
    'sg10-performance-evidence',
    'sg10-safety-evidence',
    'sg10-infant-pif',
    'sg10-evidence-hierarchy',
    'sg10-claim-exemptions',
    'sg10-basis-supports-wording',
    'sg10-grade-authorises',
    'sg10-search-current',
    'sg10-approved-wording',
    'sg10-applic-medicalSummary',
    'sg10-regulatory-mapped',
    'sg10-dossier',
    'sg10-applic-aseanPifMap',
    'sg10-pif-mapped',
    'sg10-checklist-asean',
    'sg10-applic-pifEvidenceClosure',
    'sg10-checklist',
    'sg10-artwork',
    'sg10-artwork-claims',
    'sg10-label-review-regulatory',
    'sg10-published-info',
    'sg10-market-pack',
    'sg10-market-additions',
    'sg10-reg-approval',
  ],

  // Gate 10 done for the market → the approved formula and its materials → GMP and production readiness → the pack rules, artwork and
  // the changes linked to it → the Quality release pathway → published information → deviations and open changes → the regulatory
  // conditions → the rollout and the launch approval → the launch sign-off record.
  SG11: [
    'sg11-redo-evidence',
    'sg11-gate10',
    'sg11-market-additions',
    'sg11-formula',
    'sg11-rm-evidence-complete',
    'sg11-rm-evidence-non-formula',
    'sg11-cosmetri-formula',
    'sg11-gmp',
    'sg11-production',
    'sg11-applic-batchFormulaTrace',
    'sg11-market-pack',
    'sg11-artwork',
    'sg11-artwork-changes-stand',
    'sg11-artwork-changes-closed',
    'sg11-artwork-review-complete',
    'sg11-release-pathway',
    'sg11-published-approved',
    'sg11-deviations',
    'sg11-changes-blocking',
    'sg11-changes-admin',
    'sg11-reg-conditions',
    'sg11-applic-labelPlatformRollout',
    'sg11-launch',
    'sg11-launch-signoff',
  ],

  // Feedback captured → reviewed → complaints and the surveillance reviews → the reports triaged → what is critical and what is open →
  // deviations → the CAPA and the changes that follow.
  SG12: [
    'sg12-feedback',
    'sg12-feedback-review',
    'sg12-complaints',
    'sg12-pms-baseline',
    'sg12-pv-pms',
    'sg12-performance',
    'sg12-signals-triaged',
    'sg12-critical-open',
    'sg12-deviations-reviewed',
    'sg12-critical-deviation',
    'sg12-capa',
    'sg12-change-links',
    'sg12-market-additions',
  ],
};
