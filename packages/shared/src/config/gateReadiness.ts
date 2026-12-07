// Per-gate mandatory evidence & sign-offs (confirmed rule F1 / C7, 2026-07-21 —
// see docs/rules/Business_Rules_Confirmation_EN.md appendix and docs/rounds/2026-07-21-sme-reply-F1-F14.txt).
//
// The team confirmed a RISK-BASED, 3-tier model instead of "all 37 registers
// must be complete for every project":
//   - Mandatory  — hard-blocks gate passage.
//   - Conditional — becomes mandatory (and hard-blocks) only when its trigger
//                   applies (product type, user, market, claim, change).
//   - Supporting  — may be incomplete without blocking; surfaces as a warning.
//
// Each requirement declares HOW the app evaluates it (`check`):
//   - Auto-evaluable checks (registerNoBadRows / skincareForTwo / nextActionsClosed)
//     read live project data. A Mandatory auto-check that fails is a HARD BLOCK
//     (fed into gateBlockers()); a Conditional one blocks only when its trigger
//     is active; a Supporting one only warns.
//   - `manual` checks have no linked data source yet — the exact register/field
//     mapping is the input we're confirming with the team (Round 2, docs/
//     Business_Rules_Followup_Round2.md §B). They are SHOWN on the Gate
//     Readiness panel for owner confirmation but do NOT hard-block until a data
//     source is wired, so we never invent enforcement we can't actually verify.
//
// The item text is transcribed verbatim from the team's per-gate answer; the
// tiering follows their "hard blocks for mandatory safety/regulatory/PIF/claim/
// release evidence; supporting information warns" instruction.

export type ReadinessTier = 'Mandatory' | 'Conditional' | 'Supporting';

// Named triggers that turn a Conditional requirement on for a given project.
// Conditional items only hard-block once their trigger applies (rule A1/A3).
// Adding one means: a value here, a branch in isReadinessTriggerActive(), a
// message in TRIGGER_INACTIVE_EXPLANATIONS (TypeScript enforces that one), and
// `trigger:` on the item. See docs/rules/F1_Conditional_Triggers.md for the
// full catalogue of 13, including the 9 still waiting on data the app does not
// capture yet.
import { UNEVALUATED_C1_CONDITIONS } from './claimReview';
import { NO_VULNERABLE_GROUP } from './vulnerableGroups';
import { GATE4_DISPOSITION_PROHIBITED, REGISTER_CONFIGS } from './registers';
import { applicabilityItemRegisters } from './registerApplicability';
import { evidenceRedoCatalog } from '../utils/evidenceRedo';

export type ReadinessTrigger =
  | 'skincareForTwo'
  | 'humanStudyPlanned'
  | 'newOrRepositionedProject'
  | 'claimNeedsRegulatoryReview'
  | 'microbiologicallySusceptible'
  // E1: "Infant-only products should trigger the Infant/Baby Safety pathway
  // instead." Added 2026-08-12 after the project owner asked whether Gate 7 was
  // finished: the pathway CONTENT turned out to be in the app already — Phase 3's
  // 8-row "Compartment 3 - Infant / Baby-Contact Safety & Characteristics"
  // (INF-01…INF-08, every row gate 07, from the V18 workbook) — but it was only
  // ever evaluated for MATERNAL projects, through skincareForTwoIncompleteSections.
  // So an infant-only product was required to complete nothing.
  | 'infantContact'
  // Rule E2: the ASEAN checklist is enforced only where an ASEAN market is sold into.
  | 'aseanMarket'
  // A3, Gate 12: "Mandatory where a Change Control record has been opened or
  // should be opened because of the post-market finding."
  //
  // ✅ Round 4 question 8 (2026-08-24) made the second limb machine-readable by
  // recording the judgement instead of inferring it, and it is built: the trigger
  // reads an OPEN record OR the list of assessments (one per post-market finding,
  // 2026-10-13), where any "Pending assessment" — or unanswered — entry, and an empty
  // list, resolve to `notAssessed` and block.
  | 'openChangeControl'
  // A3, Gate 12: "Mandatory where required by product category, market, company
  // policy, safety signal, vulnerable-user population, complaint trend or
  // scheduled surveillance plan." Three of those seven are readable today.
  | 'pvPmsRequired'
  // A3, Gate 10: a declared claim is categorised as depending on product-level
  // performance or sensory evidence.
  | 'claimNeedsPerformanceEvidence'
  // Round 4 question 12, Gate 9. `sg09-scaleup` had no trigger at all until
  // 2026-08-24, so it could never block whatever the project was. Fires on a Major
  // formula change ("A formula change classified Major also counts as a major
  // reformulation for the Gate 9 scale-up trigger") or on the reviewer's own
  // Yes / No / Pending answer.
  | 'scaleUpRiskIdentified'
  // A3, Gate 4: "The ingredient or raw material contains fragrance, essential
  // oils, botanical extracts, proteins, known allergens, residual solvents,
  // heavy-metal risk, microbiological risk, restricted impurities, processing
  // residues, or variable natural-source composition."
  //
  // Round 4 question 17 (2026-08-24) supplied the missing half — WHERE that is
  // recorded. It is company data, not project data ("Do not re-enter this per
  // project"), so the trigger reads the shared Raw Material Risk Overlay through
  // `ProjectData.reference.rmRisk` against the materials this project uses. Before
  // this, `sg04-allergen` was Conditional with no trigger at all: it could never
  // hard-block whatever the formula contained.
  | 'rmRiskFlagged'
  // Round 4 question 36(b), Gate 5. The costing item "remains a Supporting Gate 5
  // item unless the project is specifically designated as commercially dependent
  // on a defined cost or margin. Where that commercial requirement is a Must,
  // failure should result in Hold or Proceed with Conditions rather than being
  // ignored." Question 21 supplies the designation without inventing a field: the
  // Phase 1 requirement row "Target cost or commercial boundary" carries a
  // Must / Should / Could priority, and Must is what the answer names.
  | 'commercialRequirementIsMust'
  // Round 4 question 4: the baseline post-market review applies to every MARKETED
  // product, so the condition is "has this product actually launched anywhere" —
  // question 14's actual commercial launch date, not a launch approval.
  | 'productMarketed'
  // Round 4 questions 13, 14 and 15: a scheduled post-launch review milestone has
  // been reached in some market, or a signal has occurred that brings one forward.
  | 'postLaunchReviewDue'
  // Round 4 question 15's five conditions for product-performance feedback.
  | 'productPerformanceFeedback'
  // Round 4 question 23(a): the Gate 2 brief left the product form open
  // ("Product form under evaluation — to be confirmed by Gate 5").
  | 'productFormUnderEvaluation'
  // SME Round 3 A2, Gate 6: a market this project sells into has specific pack
  // requirements recorded on its Regulatory market profile.
  | 'marketPackRequirements';

// Round 4 question 7 (2026-08-24), option (b): "A missing assessment must never be
// treated as meaning the condition does not apply." A trigger therefore has THREE
// answers, not two, and the third one BLOCKS:
//
//   applies       — assessed, and the condition holds. The Conditional item
//                   becomes mandatory and hard-blocks until satisfied.
//   doesNotApply  — assessed, and the condition does not hold. The item is
//                   auto-satisfied with the reason stated (question 16 permits the
//                   system to generate that reason).
//   notAssessed   — nobody has recorded the information the condition reads.
//                   Blocks a Mandatory or Conditional item; on a Supporting item it
//                   warns instead, which is question 7's own carve-out.
//
// The distinction that matters is between the last two. Before this, an unset field
// returned `false` and the item passed — "we have not checked" being read as "it
// does not apply", which is exactly what the answer rejects.
export type TriggerState = 'applies' | 'doesNotApply' | 'notAssessed';

// Which Supplier & RM Evidence rows a D4 check looks at — see the `scope` note on
// `rmEvidenceDispositioned` below (Round 4 question 31(f)).
export type RmEvidenceScope = 'all' | 'formula';

// Triggers that CANNOT yet return `notAssessed`, because the data they read has
// nowhere for a person to say "I checked, it does not apply" — an empty checklist
// or register is indistinguishable from a considered no [ASSUMPTION: R5-Q5].
//
// They keep two-state behaviour until that question is answered, which is a known
// and deliberate shortfall against question 7, not an oversight: guessing that
// "empty table = not assessed" would block several gates on every existing project
// on our own reading of a rule whose whole point is not to guess.
//
// `microbiologicallySusceptible` is deliberately NOT here — its field is empty
// until a person picks one of five values, so it already expresses all three
// states, and it is the case question 7 names outright. It is the shape the seven
// below should copy; `openChangeControl` and `humanStudyPlanned` left this list
// when questions 8 and 9 gave them an explicit Yes/No/Pending field.
//
// The count is printed by `npm run verify:readiness` every run. No typo sweep is
// needed: the array is typed, so the compiler already catches a bad name. An empty
// list means R5-Q5 is fully discharged.
// `skincareForTwo` and `pvPmsRequired` left this list on 2026-11-06 (Round 5 question 1(d)): each now needs a person's recorded
// answer (foreseeable maternal contact; the enhanced-surveillance conditions the application cannot read) before it can read
// "does not apply", so a project with neither ticks nor answer reads as not yet assessed.
// `newOrRepositionedProject` left this list on 2026-11-06 (Round 5 question 1(d)): with no development / change type recorded it now
// returns `notAssessed` instead of passing on its own.
// `infantContact` left this list on 2026-08-29 (question 25(c)): a Family use
// product whose age groups nobody has confirmed now returns `notAssessed`. The
// shortfall it still shares with `skincareForTwo` — a project with NO target user
// recorded at all reads as "no infant use" rather than "nobody has said" — is the
// general R5-Q5 question about checklist-derived triggers, not something specific
// to this one, which is why it is no longer listed here.
export const TRIGGERS_WITHOUT_UNASSESSED_STATE: readonly ReadinessTrigger[] = [
  'aseanMarket',
  'claimNeedsRegulatoryReview',
  'claimNeedsPerformanceEvidence',
  // A checklist tick: present or absent, and Gate 2 already requires a selection.
  'productFormUnderEvaluation',
];

export type ReadinessCheck =
  // No linked data source yet — displayed for confirmation, never hard-blocks.
  | { kind: 'manual' }
  // No row of `register` may hold a `column` value in `badValues`
  // (e.g. Prohibited_Ingredients with no "REVIEW"/"Prohibited - remove" rows).
  | { kind: 'registerNoBadRows'; register: string; column: string; badValues: string[] }
  // Reuses the maternal + infant-contact safety completion logic (rule C1).
  | { kind: 'skincareForTwo' }
  // Reuses the open-next-actions logic (rule B2).
  | { kind: 'nextActionsClosed' }
  // F14: every Formula BOM line is either from Cosmetri or a manual line that
  // has been reconciled to a controlled Cosmetri formula (no "Draft - Not
  // Reconciled" lines remain).
  | { kind: 'bomReconciled' }
  // Reads a specific `ProjectData.gateChecks` row (Key Gate Checks table) by
  // its exact (gate, check) pair — satisfied when that row is done+Y, or
  // NA+justified (same rule already used for phase-level keyChecksDone).
  // Mapping confirmed 2026-07-22: see docs/archive/F1_Gate_Readiness_Mapping_Proposal.md.
  // `naInvalidWhenTrigger` (2026-08-12, project owner: "the project already knows
  // whether pregnancy/breastfeeding applies"): for a row whose own wording is
  // conditional — Gate 7's "…screen completed **where triggered**" — closing it as
  // NA is the right answer on a project the condition does not touch, and E1
  // asks for exactly that ("General products should record N/A with rationale").
  // But the app can evaluate the condition, and was letting NA satisfy the row on
  // projects where it demonstrably applies. With this set, an active trigger
  // narrows the row to done+Y only; NA no longer counts.
  // `strict` (Round 5 question 14): a universally required assessment — the row never accepts N/A, whatever the project.
  // `needsEvidence` (Round 5 question 16(b)): "Complete with evidence" — a done row also carries its evidence reference and initials.
  | { kind: 'gateCheckDone'; gate: string; check: string; naInvalidWhenTrigger?: ReadinessTrigger[]; strict?: boolean; needsEvidence?: boolean }
  // Round 5 question 16: every row of the General Restricted & Caution Assessment is dispositioned (Gate 4: an outcome and the reviewer trail on a
  // flagged one) or closed (Gate 7: unresolved ones accepted by a qualified reviewer as a non-critical residual action). Vacuously true on an empty
  // register, which is legitimate here — the Gate 7 Key Gate Check is the record that somebody looked (utils/generalCaution.ts).
  | { kind: 'generalCautionScreened'; gate: 'SG04' | 'SG07' }
  // Round 5 question 16(a): every ingredient of the formula that matches the company's approved, current restricted and caution list is taken up as a
  // row of the General Restricted & Caution Assessment. Vacuously true while the company list holds nothing that matches (utils/restrictedCaution.ts).
  | { kind: 'restrictedCautionTakenUp' }
  // Minimum-bar guard on a Phase checklist section (`ProjectData.checklists[section]`,
  // e.g. targetUsers/targetMarkets/targetArea): satisfied once at least one row
  // has `status === 'Y'` — i.e. the section has actually been engaged with, not
  // left at its seeded/empty state. Deliberately NOT a "section is fully
  // complete" check (that would require inventing cardinality rules nobody has
  // confirmed) — this only catches the case where a coarse Key Gate Check row
  // was marked done without ever touching the underlying detail section.
  | { kind: 'checklistHasSelection'; section: string }
  // Same minimum-bar idea as checklistHasSelection, but for a `mode:'register'`
  // register (user-added rows, e.g. Supplier_RM_Evidence) instead of a
  // checklist section: satisfied once at least one row has been added.
  | { kind: 'registerHasRows'; register: string }
  // Formula BOM has at least one line — the minimum bar for "an ingredient
  // set exists", regardless of Cosmetri reconciliation (that's a separate,
  // later F14 requirement at Gate 7/10/11 via `bomReconciled`).
  | { kind: 'bomHasLines' }
  // Every existing BOM line has an ingredient identity (`inciName`) recorded.
  // Deliberately does NOT require a Cosmetri reference — F14 confirmed manual
  // BOM lines are allowed during development, reconciliation is only
  // mandatory before Gate 7.
  | { kind: 'bomIdentityComplete' }
  // Every row of a `mode:'register'` register has a non-empty value in the
  // given column — generalized version of bomIdentityComplete for any
  // register/column, e.g. Supplier_RM_Evidence's `inciName` at Gate 4 (the
  // register that actually owns per-ingredient identity there — Formula_BOM
  // belongs to Gate 5, see the Prohibited_Ingredients/ASEAN_PIF_Map
  // linkedGate tags in registers.ts).
  | { kind: 'registerColumnFilled'; register: string; column: string }
  // A specific `ProjectData.requirements[section]` row (fixed rows from
  // phases.ts's requirementSections, e.g. Phase 2's "Target pH / pH range")
  // has status === 'Completed'. Unlike ChecklistItem/GateCheck, RequirementItem
  // has no Y/N/NA — WorkStatus has no "not applicable, justified" escape — so
  // only use this for rows that are universally applicable at that gate.
  // `strict`: N/A with a rationale does NOT count, even on a section that offers it (Round 4 question 21: the Must-have row is
  // "always mandatory"). Without it a row counts as done when Complete, or N/A with a rationale on a section declaring
  // `allowNotApplicable`. [ASSUMPTION: R5-Q22]
  | { kind: 'requirementDone'; section: string; requirement: string; strict?: boolean }
  // NPD Front-End Roadmap (v2 workbook, 2026-07-24): every row of a
  // `mode:'fixed'` register has a non-empty value in EVERY listed column —
  // a direct generalization of registerColumnFilled (single column) to
  // multiple columns, used to express "every row of this fixed register has
  // BOTH of these columns filled" as ONE clean Mandatory item instead of
  // two awkwardly-split single-column items. (It first backed the typed
  // Name + Date sign-off tables of the Needs and Target Product pages; those
  // are the page's closing signature now, 2026-10-19.)
  //
  // `when` narrows it to the rows the requirement actually applies to (added
  // 2026-08-11 for B5's vulnerable-user rule, which is conditional PER ROW: a row
  // naming a vulnerable group needs the safety pathway, reviewer and notes, while
  // the "No vulnerable-user group identified" row needs none of them). Rows whose
  // `when.column` holds one of `notIn` are skipped.
  //
  // ⚠️ With `when`, this check IS vacuously satisfiable — a register where every
  // row is skipped has nothing left to fail on — so it needs a Mandatory
  // `registerHasRows` alongside it, exactly like registerColumnFilled. Sweep S2
  // enforces that; without `when` the check stays non-vacuous and needs no pair.
  // `blankValues`: dropdown answers that mean "nothing decided yet" (the workbook's decision lists start with 'Not Started'),
  // so choosing one is not an answer.
  | { kind: 'registerRowsComplete'; register: string; columns: string[]; when?: { column: string; notIn: string[] }; blankValues?: string[] }
  // The Vulnerable-User Assessment agrees with the Gate 02 target users: every
  // selected target user that implies a vulnerable group (see
  // TARGET_USER_TO_VULNERABLE_GROUP) has a row naming that group. Bespoke rather
  // than generic, following the skincareForTwo precedent — it reads a mapping
  // between two specific surfaces, which no generic kind expresses.
  | { kind: 'vulnerableGroupsCovered' }
  // Every claim that C1 makes reviewable carries a recorded Regulatory review
  // (outcome + reviewer + date). Bespoke for the same reason as the one above: it
  // filters rows by a condition spanning two columns, which no generic kind says.
  | { kind: 'claimsRegulatoryReviewed' }
  // A `ProjectIdentity` field is non-empty (2026-08-09, SME Round 3 B1/B2/B3).
  //
  // An earlier `identityFieldFilled` kind was DELETED on 2026-08-07 because its
  // only field, `projectLead`, is required on the Create New Project form — so
  // the check was vacuously satisfied by construction and could never block.
  // This kind is the same shape, and is only safe because the fields it reads
  // are deliberately OPTIONAL at creation (see the comment on those fields in
  // types/index.ts): someone has to go and fill them in for Gate 1 to pass.
  //
  // Before adding a field here, ask the question that killed the last one: can
  // this field ever actually be empty on a real project? If not, the check is
  // decoration, not enforcement.
  | { kind: 'identityFieldFilled'; field: 'initialScope' | 'initialTargetUsers' }
  // A `FormulaProperties` field is non-empty. Same non-vacuity test as
  // `identityFieldFilled`: these fields start empty and only a person fills them.
  | { kind: 'formulaPropertyFilled'; field: 'microSusceptibility' | 'microRationale' | 'confirmedProductForm' }
  // A Next Action on `gate` that has not been cancelled — question 23(a)'s
  // "controlled action" for a product form left open at Gate 2.
  | { kind: 'nextActionAtGate'; gate: string }
  // Rule C2 / Round 4 question 9: the dedicated study approval workflow — all
  // three roles named, each with an approving decision.
  | { kind: 'studyApprovalsComplete' }
  // At least one row of `register` has `column` set to one of `values` — for a
  // register where several rows may coexist but one must be the approved one.
  | { kind: 'registerSomeRow'; register: string; column: string; values: string[] }
  // A specific field on the Phase Gate Flow row itself (`ProjectData.gates`
  // entry for `gate`) is non-empty. This is NOT vacuous:
  // `owner`/`dueDate`/`evidenceLink`/`notes` on a gate record start
  // blank and are only filled in when someone actually does so — added
  // 2026-07-28 for Gate 7's "Prepared, reviewed and approved sign-off" (the
  // SME's own item), which the user confirmed means completing these fields
  // on the Gate 07 row itself, not a separate sign-off mechanism.
  | { kind: 'gateFieldFilled'; gate: string; field: 'owner' | 'dueDate' | 'evidenceLink' | 'notes' }
  // AND-composite: satisfied only when EVERY sub-check is satisfied. Merges
  // several signals into ONE readiness item so the panel shows exactly one
  // line per F1 appendix item, instead of a separate visible row per signal
  // (2026-07-26, user-requested — e.g. Gate 2's "Target user and life stage"
  // needs both the Key Gate Check ticked AND the underlying checklist
  // actually touched, but the appendix lists it as one item, not two).
  // Rule D4: every Supplier & RM Evidence row has reached a conclusion — approved
  // for use, conditionally accepted, or screened and not used. A row still at
  // "Incomplete — evidence review required" (or with no status at all) is what D4
  // calls an unresolved identity-only stub.
  //
  // `scope` (Round 4 question 31(f), 2026-08-29) decides WHICH rows count.
  // 'all' — every candidate in the register. Correct at Gate 4, where 31(a) says
  //   "every row in the candidate raw-material register must be dispositioned",
  //   and where there is no locked formula to narrow to yet.
  // 'formula' — only materials actually present in the current BOM. Correct at
  //   Gates 7, 10 and 11: "materials formally dispositioned as not used should not
  //   block those gates. An incomplete non-formula candidate may produce a warning
  //   but should not block release where the product does not rely on it."
  // Omitted means 'all', so an existing check keeps its behaviour.
  | { kind: 'rmEvidenceDispositioned'; scope?: RmEvidenceScope }
  // Rule D4: no material is resting on the conditional route. Separate from the
  // check above because the two differ in severity — see `clearedByConditions`.
  | { kind: 'rmEvidenceNoneConditional'; scope?: RmEvidenceScope }
  // The other side of question 31(f): the candidates NOT in the formula. Same two
  // conditions, reported as a warning instead of a block — "may produce a warning
  // but should not block release".
  | { kind: 'rmEvidenceNonFormulaResolved' }
  // Rule D4, the hole the two above leave: a register where every row is
  // "Considered — not used" satisfies both of them, so Gate 4 would pass with
  // nothing the formula can be built from.
  | { kind: 'rmEvidenceHasUsable' }
  // Rule D3: no flagged watch-list row is Critical, unassessed, or assessed
  // without the record that verdict requires. Blocks Proceed with Conditions too.
  | { kind: 'watchlistReviewed' }
  // Rule D3: no flagged row is resting on Non-critical / Further information
  // required — both of which D3 allows only under Proceed with Conditions.
  | { kind: 'watchlistNoneConditional' }
  // Rule E1: no critical safety finding is open (nor left unjudged, nor closed
  // without the reviewer's conclusion and evidence). Deliberately vacuous on an
  // EMPTY register — a project with no findings has nothing open — which is why
  // it is NOT paired with a registerHasRows the way verify:readiness S2 requires
  // of the .every() checks: demanding at least one finding row would force every
  // project to invent one. The "did anyone look?" half is sg07-final-safety,
  // which E1 keeps ("not SOLELY the Final Safety Sign-off").
  | { kind: 'noOpenCriticalSafetyFinding' }
  // Round 4 question 33's middle band: "A Medium finding may permit Proceed with
  // Conditions where formally accepted and controlled." Split from the check above
  // because the two clear differently — see `clearedByConditions` on
  // `sg07-medium-findings`.
  | { kind: 'noOpenMediumSafetyFinding' }
  // Every row of a requirement section is Completed. Used for E1's infant
  // pathway; the section's rows are scaffolded at project creation (and
  // verify:scaffold guards that), so this is not vacuous in practice.
  | { kind: 'requirementSectionComplete'; section: string }
  // Round 4 question 1 (2026-08-29): every row of a requirement section has been
  // DISPOSITIONED — Completed, or 'N/A' with a rationale. Distinct from
  // `requirementSectionComplete` above, which accepts nothing but Completed and
  // still backs the Gate 7 compartment: the six new infant sections carry rows the
  // answer itself qualifies ("where relevant", "where appropriate"), and a row
  // that cannot be closed for a product it does not apply to is the
  // `sg07-caution-closed` mistake repeated. Only used on sections that declare
  // `allowNotApplicable`, which is what makes 'N/A' selectable at all.
  // `gate`, when set, narrows the check to the rows tagged for that gate: a
  // section that spans two gates (infantTesting: 08 and 09) must not make the
  // earlier gate demand the later gate's rows.
  // `strictRows` (Round 5 question 14): rows of the section that must be Completed — a universally required assessment is never waived, and
  // neither is the core infant safety conclusion once infant use is in scope.
  | { kind: 'requirementSectionDispositioned'; section: string; gate?: string; strictRows?: string[] }
  // Rule E3(b): no open Change Control at Gate 11 is launch-impacting, High risk,
  // impacting formula/artwork/claims/safety/regulatory/packaging/release, or
  // unclassified. Blocks Proceed with Conditions too.
  | { kind: 'changeControlNoHardImpact' }
  // Rule E3(b)'s third line: no open low-risk ADMINISTRATIVE change remains —
  // which Proceed with Conditions may clear "following authorised
  // acknowledgement" (the existing F9 acknowledgement on the gate row).
  | { kind: 'changeControlNoAdminImpact' }
  // Round 5 question 7: the Gate 9 scale-up assessment LIST is recorded — not empty, no entry Pending, every entry properly recorded.
  | { kind: 'scaleUpAssessed' }
  // Round 5 question 12: every market added after Gate 1 has its Regulatory impact assessment complete — until then that market cannot release.
  | { kind: 'marketAdditionsAssessed' }
  // Rule E2: every market with no built-in dossier profile has a complete
  // Regulatory Checklist Status row. Vacuous only when the project sells into
  // nothing but ASEAN, which is correct — those markets are covered by the
  // checklist below instead.
  | { kind: 'marketChecklistRecorded' }
  // Round 5 question 20: after Gate 10 a market is released only once a condition of its regulatory approval that is required before launch is met
  // and an external notification it requires has been made.
  | { kind: 'marketLaunchHoldsClear' }
  // Round 5 question 22: post-market records are triaged and trends complete; a performance finding is assessed and its corrective work closed or
  // accepted; no Critical issue is left open.
  | { kind: 'postMarketRecordsTriaged' }
  | { kind: 'postMarketFindingsDealtWith' }
  | { kind: 'noOpenCriticalCapa' }
  // Round 5 question 28(b): every active market (or the one lane asked about) has a standing authorisation to release the current formula version.
  | { kind: 'marketReleaseAuthorised' }
  // Round 5 question 29: every released-label row of the market names an approved artwork record and matches it (version, file, market, formula).
  | { kind: 'releasedLabelMatchesApproval' }
  // Round 4 question 18 (E3(a)): every active market (or the one lane asked about) has an Approved artwork record that covers it. [ASSUMPTION: R6-Q53]
  | { kind: 'artworkApprovedForMarket' }
  // Round 5 question 38(c): every change linked from a released-label row — `stand`: it is a change that still counts; `closed`: it is Completed with its
  // final disposition. [ASSUMPTION: R6-Q45]
  | { kind: 'releasedLabelChangeLinks'; mode: 'stand' | 'closed' }
  // Round 5 question 40(b): the Artwork / Label Review Checklist — applicable checks identified (Gate 6), the regulatory / claims review complete (Gate 10), every
  // applicable check complete before the final proof is released (Gate 11). [ASSUMPTION: R6-Q47]
  | { kind: 'artworkChecklist'; stage: 'identified' | 'regulatory' | 'complete' }
  // Round 5 question 30: every market with pack requirements on its Regulatory profile has them identified and assigned in the project's checklist (Gate 6).
  // Round 5 question 31: the register has entries, or a reviewed applicability decision (reuse of an approved record / not applicable) stands in for them.
  | { kind: 'registerApplicable'; register: string }
  // 2026-12-07: a Major formula version created from a master change — Quality / change-control has decided which evidence no longer holds, and every
  // "Redo" kind of evidence this gate reads has been redone for the new version. Satisfied when no such version applies. [ASSUMPTION: R6-Q58]
  | { kind: 'evidenceRedone' }
  // Round 5 question 34: every scientific need is graded (A to E) or marked as not an efficacy / scientific assertion.
  | { kind: 'needsGraded' }
  // ...every claim in scope has its preliminary grade (Gate 3).
  | { kind: 'claimsPreliminaryGraded' }
  // ...claims carry a grade and say how their evidence applies to this product ('formula', Gate 5), the final grade from testing ('testing', Gate 8), and the final grade
  // that authorises the claim ('label', Gate 10).
  | { kind: 'claimsEvidenceStandard'; stage: 'formula' | 'testing' | 'label' }
  // ...every need and claim is linked from a complete, dated search record ('coverage', Gate 5), recorded against the claim's current revision ('currency', Gate 10).
  | { kind: 'evidenceSearchComplete'; stage: 'coverage' | 'currency' }
  | { kind: 'marketPackIdentified' }
  // ...and verified compliant on the final artwork / dossier ('final', Gate 10) and for release ('release', Gate 11); stale once the profile changes.
  | { kind: 'marketPackVerified'; stage: 'final' | 'release' }
  // Round 5 question 26: no deviation of the market leaves a safety, compliance, claims or version mismatch unresolved; every deviation is reviewed and
  // dispositioned; no Critical deviation is left unresolved.
  | { kind: 'noUnresolvedDeviation' }
  | { kind: 'deviationsReviewed' }
  | { kind: 'noCriticalDeviation' }
  // Rule E2: the built-in ASEAN PIF checklist is complete. Conditional on an
  // ASEAN market being selected.
  | { kind: 'aseanChecklistComplete' }
  // Gate 7 Final Safety Sign-off: every question Completed, except that the
  // pregnancy / breastfeeding row may be N/A with a rationale (in Notes) on a
  // product whose maternal trigger has been assessed as not applying (Round 3
  // E1). Never vacuous: the register is `mode: 'fixed'` with ten seeded rows.
  | { kind: 'finalSafetySignOffComplete' }
  // Rule C3: every automatic match between a Formula BOM line and a watch-list
  // group has been taken up on that group's row — the row is no longer at the
  // untouched status that says the ingredient is absent. Vacuous on an empty
  // formula, which is why it sits at Gate 7, after `bomHasLines` (Gate 5).
  | { kind: 'bomMatchesTakenUp'; list: 'prohibited' | 'pbCaution' }
  // Round 4 question 19(d): "if no claims are proposed, this must be explicitly
  // recorded". Satisfied only when the claim ledger is EMPTY and the Gate 3 Key
  // Gate Check on claims is N/A with a justification — the explicit record. Lets
  // the claim items that presuppose a claim (classification, claim areas,
  // evidence route) pass on a genuinely claim-free product instead of forcing
  // one to be invented. Never vacuous: an unticked row or a ledger with rows
  // leaves it unsatisfied.
  | { kind: 'noClaimsDeclared' }
  // E3(a) / Round 4 question 18: Gates 10-11 per market. Every ACTIVE market
  // (withdrawn ones excluded) has the named market-track status Approved or N/A —
  // or, for `gateSignedOff`, its own lane of that gate signed off.
  | { kind: 'everyMarket'; field: 'regulatoryStatus' | 'launchApproval' }
  | { kind: 'everyMarketGateSignedOff'; gate: string }
  // Round 4 question 22(b): on a checklist section declaring `requiresPrimary`,
  // exactly one SELECTED option is marked Primary. Never vacuous — with nothing
  // selected there is no primary either, so it blocks.
  | { kind: 'checklistPrimarySelected'; section: string }
  // Round 4 question 21, the hard half of the Gate 2 requirements rule: every row
  // reviewed (no 'Not Started'), every applicable row carrying a Must/Should/Could
  // priority, every 'N/A' row carrying a rationale, and every **Must** row
  // Completed. Deliberately separate from `requirementsNoOpenDeferrals` below,
  // which is the half Proceed with Conditions may clear.
  | { kind: 'requirementsDispositioned'; section: string }
  // Round 4 question 21, the deferrable half: no Should or Could row is still
  // open. Paired with `clearedByConditions`, because that is exactly the answer's
  // escape — "may be deferred only through Proceed with Conditions".
  | { kind: 'requirementsNoOpenDeferrals'; section: string }
  // Round 5 question 15: every Should or Could requirement carried past the gate has a tracked Next Action (owner, due date, completion criteria,
  // escalation trigger) linked to it. Vacuously true when nothing is deferred.
  | { kind: 'requirementDeferralsTracked'; section: string }
  // Round 4 question 24: the Countries / Markets parameter, which stopped being
  // mandatory at project creation, is recorded before Gate 1 passes.
  | { kind: 'identityMarketsRecorded' }
  // Round 4 question 36(b): the Costing / Commercial Feasibility Status is set to
  // something other than 'Not Started', with a rationale where it is N/A.
  // `feasibleOnly`: the status must also SAY feasible — "Commercially Feasible",
  // or N/A with a rationale. Used where a Must commercial requirement makes a
  // failed or unresolved costing something to Hold or Proceed with Conditions on.
  // `feasibleOnly`: what a plain Proceed needs (Commercially Feasible, or N/A with its scope decision). `carried`: what a Proceed with Conditions may
  // carry (Round 5 question 21): the status's own supports — see costingCarriedGaps.
  | { kind: 'costingStatusRecorded'; feasibleOnly?: boolean; carried?: boolean }
  // Round 4 question 6: every row of a watch-list register carries one of the six
  // Gate 4 dispositions. "Gate 4 must not pass with unassessed rows", so a blank
  // is a block and Proceed with Conditions does not clear it.
  | { kind: 'watchlistDispositioned'; register: string }
  // Round 4 question 23(b): every line of the current formula is covered by a
  // safety-matrix row that names one of the four coverage routes, and — for the
  // three routes that point elsewhere — what it points at.
  | { kind: 'safetyMatrixCoversFormula' }
  // Round 4 questions 18 and 29: the gate's three sign-offs are recorded and none
  // is stale. On a per-market gate that means all three, for every market.
  | { kind: 'gateSignedOff' }
  // Round 4 questions 13 and 14: every post-launch review milestone that has come
  // due for a launched market has a review recorded against it.
  | { kind: 'postLaunchReviewsRecorded' }
  // Round 4 question 30(c): every claim on approved artwork is linked and
  // Supported. Blocks Proceed with Conditions too — the answer says hard-block.
  | { kind: 'artworkClaimsSupported' }
  // Round 4 question 30(e): a "no product claim" exemption has been confirmed by a
  // Technical or Regulatory reviewer, not only proposed by the content owner.
  | { kind: 'claimExemptionsConfirmed' }
  | { kind: 'allOf'; checks: ReadinessCheck[] }
  // Satisfied when ANY sub-check is (2026-08-29). Added for question 19(d)'s "if
  // no claims are proposed, this must be explicitly recorded", where two different
  // records can each answer the same obligation. Deliberately rarer than `allOf`:
  // an `anyOf` is only honest where the alternatives really are equivalent
  // answers, not where one is a weaker substitute for the other.
  | { kind: 'anyOf'; checks: ReadinessCheck[] };

// Where a requirement came from, when it ISN'T one of the SME's own named
// items in the confirmed F1 appendix (docs/rounds/2026-07-21-sme-reply-F1-F14.txt). Left undefined for
// the ~90 items that ARE named there — only the exceptions get tagged, so
// this stays true to the file's existing "flag it when it's not F1" comment
// convention rather than requiring every single item to restate the default.
// Used to group the readiness panel (2026-07-26, user-requested): the SME's
// own items render first, unmarked; anything else renders below a divider,
// labelled with exactly which of these it is.
export type ReadinessSource =
  // Not F1-named, but an existing Key Gate Check row already mandatory via
  // the SME-confirmed rule B3(b) ("every Key Gate Check must be Done/Y or
  // justified N/A before the phase can close") — wiring it at gate level
  // only enforces that same confirmed rule earlier, it invents nothing new.
  | 'b3'
  // From the "NPD Front-End Roadmap" sheet in the v2 workbook
  // (`MBc360 Master Product Development System File v2.xlsx`, 2026-07-24) —
  // expert-authored and treated as carrying the same confirmed authority as
  // the original V18 workbook (no separate SME round needed), per the note
  // in CLAUDE.md.
  | 'npd-roadmap'
  // Not in the F1 appendix, but confirmed by the team in ANOTHER round — the
  // F1–F14 answers of 2026-07-21 (e.g. F14, "manual composition must be
  // reconciled to the controlled Cosmetri formula before Gate 7"). Added
  // 2026-08-11: the F1 appendix is one document, not the whole rule set, and
  // labelling an F14 rule "not SME-confirmed" understated its authority.
  //
  // Widened 2026-08-24 from "an EARLIER round" to any round, when Round 4
  // confirmed the last two `dev-decision` items (`sg02-product-type`,
  // `sg07-matrix-rows` — question 23). The distinction this value carries is
  // confirmed-elsewhere versus not-confirmed-at-all, and which round supplied the
  // confirmation was never what it meant.
  | 'f-series'
  // A judgment call by the project owner, not backed by any confirmed SME
  // rule or the newer workbook — e.g. Gate 2's Product Type requirement
  // (2026-07-23, user-requested). Every item carrying this MUST also declare
  // `assumption` — see the field below; `npm run verify:readiness` fails
  // otherwise, so an unconfirmed decision cannot sit in the panel unasked.
  | 'dev-decision';

// Which readiness items are a market's OWN requirements (Round 5 question 2(c): "unrelated markets may continue where their own
// requirements are met"). Gates 10-12 are signed per market (Round 4 question 18), and until now every item read the whole project, so
// a Pending finding or an incomplete label row in Vietnam held Singapore too. An item listed here is evaluated for one market's slice
// of the data when a lane is being judged; every OTHER item stays project-wide and still blocks every lane — a formula, a safety
// finding or a claim does not belong to one market. Evaluated for the whole project (no market), nothing changes, and a project passes
// exactly when all its lanes pass.
//
// The split is our reading of "their own requirements", read off which data carries a market (a market column on the register, a
// market on the track, the review, the finding, the change). [ASSUMPTION: R6-Q8]
export const PER_MARKET_ITEM_IDS: ReadonlySet<string> = new Set([
  // Gate 10
  'sg10-checklist',
  'sg10-checklist-asean',
  'sg10-pif-mapped',
  'sg10-infant-pif',
  'sg10-regulatory-mapped',
  'sg10-claim-evidence',
  'sg10-artwork',
  'sg10-artwork-claims',
  'sg10-market-pack',
  'sg10-reg-approval',
  'sg10-market-additions',
  'sg10-signoff',
  // Gate 11
  'sg11-gate10',
  'sg11-market-additions',
  'sg11-gmp',
  'sg11-artwork',
  'sg11-artwork-changes-stand',
  'sg11-artwork-changes-closed',
  'sg11-market-pack',
  'sg11-published-approved',
  'sg11-changes-blocking',
  'sg11-changes-admin',
  'sg11-launch',
  'sg11-reg-conditions',
  'sg11-release-pathway',
  'sg11-deviations',
  'sg11-signoff',
  // Gate 12
  'sg12-feedback',
  'sg12-feedback-review',
  'sg12-signals-triaged',
  'sg12-critical-open',
  'sg12-deviations-reviewed',
  'sg12-critical-deviation',
  'sg12-pms-baseline',
  'sg12-change-links',
  'sg12-market-additions',
  'sg12-signoff',
]);

export interface ReadinessRequirement {
  id: string;
  label: string;
  tier: ReadinessTier;
  check: ReadinessCheck;
  // Conditional requirements are only active (and only able to block) when this
  // trigger applies to the project.
  trigger?: ReadinessTrigger;
  // See `ReadinessSource` — omit for an item named in the F1 appendix itself.
  source?: ReadinessSource;
  // One plain sentence saying what has to be true for the item to be met, shown under the item while it is not. For an item made of
  // several conditions it is the whole requirement in one reading, where the steps list the conditions one by one (2026-12-06).
  explain?: string;
  // Shown after the label when the app enforces only PART of what the rule says,
  // so a satisfied item never reads as "the whole rule is covered". Added
  // 2026-08-11 for C1, whose seven conditions include four the app cannot
  // evaluate — the failure mode CLAUDE.md names as having already cost us once.
  coverageNote?: string;
  // A DECLARED exemption from `verify:readiness` sweep S2, naming what makes this
  // item non-vacuous when the sweep cannot see it (2026-08-29). S2's normal proof
  // is a Mandatory `registerHasRows` on the same register at the same or an
  // earlier gate; two situations have a different proof and would otherwise have
  // to be papered over by inventing a rows-must-exist rule nobody asked for:
  //
  //   - the register is legitimately empty (no findings), and the "somebody
  //     looked" record is a sibling check inside the same allOf;
  //   - the check narrows to the formula, so the engine's own empty-BOM branch is
  //     what stops it passing on nothing.
  //
  // Required, not optional, in those cases: the sweep FAILS without it, so an
  // exemption is always a sentence someone wrote, never a silence. Printed in the
  // sweep summary for the same reason.
  nonVacuousBecause?: string;
  // Blocks a plain Proceed but is explicitly allowed to stay open under Proceed
  // with Conditions — the treatment the open-non-critical-next-action blocker has
  // always had, now available to a config item. Added 2026-08-12 for D4's second
  // route through Gate 4 ("formally accepted through a controlled conditional
  // decision"): a conditionally accepted material must not let the gate pass
  // outright, but must not make it impassable either, which is the whole point of
  // the conditional route. Without this a config item is all-or-nothing.
  clearedByConditions?: boolean;
  // The open question this item's existence depends on (`'R4-Q20'`), defined in
  // docs/rules/F1_Per_Gate_Open_Questions.md. REQUIRED whenever
  // `source: 'dev-decision'`: such an item hard-blocks a gate on nothing but our
  // own reading, so it has to be on the list the SME can answer. Enforced by
  // `npm run verify:readiness` (sweep S4) rather than left to memory — the four
  // dev-decision items shipped for weeks with the panel truthfully labelling
  // them "not SME-confirmed" while none of them had ever been put to the team.
  assumption?: string;
}

// Keyed by gate id (SG01..SG12). Every gate's own F1 appendix list (docs/
// Response.txt) ends with the same line, "Prepared, reviewed and approved
// sign-off" — for years (until 2026-07-28) this was read as referring to the
// existing PHASE-closure sign-off (phaseCompletionChecklist's Prepared/
// Reviewed/Approved roles) and deliberately NOT duplicated as a per-gate row.
// User-corrected 2026-07-28: that phase-level block is per-PHASE (shared
// across several gates), which is a different thing from a per-GATE
// confirmation, and the appendix repeats the line at every single gate, not
// just once per phase — so each gate got its own `sgXX-signoff` item, which
// at that point checked that the GATE's own Phase Gate Flow row (Owner +
// Evidence link) had actually been filled in. (What those items read today is
// settled two paragraphs down; the past tense here is deliberate.) The
// phase-level sign-off block is unchanged and remains a separate B3 condition.
//
// Round 3 D1 (2026-08-07) rejected that reading in its own words: "Owner +
// Evidence link is not equivalent to Prepared, Reviewed and Approved sign-off."
// It waited on one decision the team had to make first — whether a gate sign-off
// keys on (project, gate) or (project, gate, market), which is where D1 meets
// E3(a)'s per-market Gates 10-11. Project owner's call, 2026-08-12: wait for the
// answer rather than build on a guess and migrate real signatures afterwards.
//
// Both answers arrived 2026-08-24 (Round 4 questions 18 and 29) and it is BUILT
// (2026-08-29). The key is `(project, gate, market?, role)` with `market` used at
// Gates 10-12 — option C of docs/plans/Post_Round3_Design_Decisions.md §1 — and
// all five of D1's open points are settled there. So these 12 items now read the
// real thing (`gateSignedOff`) and the coverage note that used to warn readers
// that a green tick was not a sign-off is gone with them.
//
// One thing question 29(1) asks for is still ours to scope: the gate-specific
// evidence snapshot names three open-ended components ("applicable checklist
// results", "mandatory and triggered evidence-register states", "evidence links
// and document revisions"), so how much of a register the snapshot covers is
// [ASSUMPTION: R5-Q7] — see utils/gateSnapshot.ts for the boundary drawn.

export const GATE_READINESS: Record<string, ReadinessRequirement[]> = {
  SG01: [
    {
      id: 'sg01-request',
      label: 'Product request record',
      tier: 'Mandatory',
      check: { kind: 'gateCheckDone', gate: '01', check: 'Product request, opportunity and requester captured' },
    },
    {
      // Reversed 2026-07-26 (user-requested) back to its pre-2025-07-25
      // mapping: F1's "Project owner" IS the "Initial project record opened
      // and owner assigned" Key Gate Check row — not a separate concept.
      // The 2026-07-25 change (see git history) swapped this to a
      // `ProjectIdentity.projectLead` field check, reasoning that Project
      // Lead is a REQUIRED field on the Create New Project form so the row
      // could never really be unmet — but that conflated "the underlying
      // fact is guaranteed" with "the confirmation step is redundant". Every
      // other Key Gate Check row requires an explicit tick regardless of how
      // obvious the fact behind it is (e.g. "Product request... captured"
      // above); singling this one out to auto-pass was inconsistent. Reverted
      // to requiring the row itself to be Done+Y or NA+justified, exactly
      // like its two sibling rows. The `identityFieldFilled` check kind that
      // change introduced was deleted outright on 2026-08-07 once nothing
      // used it: reading a field the create form makes mandatory is
      // vacuously satisfied by construction, which is precisely the failure
      // mode the F1 verification passes exist to catch — leaving the kind
      // available invited a future item to reintroduce it. Use
      // `gateFieldFilled` for a genuinely field-only check.
      id: 'sg01-owner',
      label: 'Project owner',
      tier: 'Mandatory',
      check: { kind: 'gateCheckDone', gate: '01', check: 'Initial project record opened and owner assigned' },
    },
    // sg01-source: back to `manual` (2026-07-26, user-challenged). Previously
    // reused sg01-request's Key Gate Check on the theory that "...requester
    // captured" already covers the request's source — but that was our own
    // guess, not backed by the workbook or the F1 appendix (which lists
    // "Product request record" and "Request source" as two separate lines
    // with no elaboration). Correctly challenged: if the team meant one
    // piece of evidence, they would have written one line. Reopened as a
    // question — see docs/rules/F1_Per_Gate_Open_Questions.md.
    {
      // Wired 2026-08-09 (SME Round 3 B1). The team confirmed this IS distinct
      // from the requester, and supplied the exact 16-option list now in
      // REQUEST_ORIGIN_OPTIONS — closing the guess that had been reverted here.
      //
      // Reads the `requestOrigin` CHECKLIST section (2026-08-10), not an identity
      // field: B1 gave an option list, and the workbook records an option list as
      // a table with per-option owner / status / evidence / rationale. Satisfied
      // by one row at status Y, the same bar as every other checklist-backed item
      // CONFIRMED by Round 4 question 22(a), 2026-08-24: "Table layout accepted;
      // provides owner, status, evidence and rationale fields" — accepted on
      // exactly the grounds argued above.
      id: 'sg01-source',
      label: 'Request source',
      tier: 'Mandatory',
      check: { kind: 'checklistHasSelection', section: 'requestOrigin' },
    },
    {
      // Not one of the 5 named items in the F1 Appendix, but this row was
      // ALREADY mandatory before F1 existed — rule B3 requires every Key Gate
      // Check done/justified before its phase can close. Wiring it here only
      // moves that same already-confirmed requirement earlier (gate-level
      // instead of phase-level); it does not invent a new rule, so this did
      // not need a separate SME question the way sg01-scope/sg01-market-user
      // did.
      id: 'sg01-constraints',
      label: 'Initial constraints, known deadlines and risk flags recorded',
      tier: 'Mandatory',
      source: 'b3',
      check: { kind: 'gateCheckDone', gate: '01', check: 'Initial constraints, known deadlines and risk flags recorded' },
    },
    {
      // Wired 2026-08-09 (SME Round 3 B2), replacing `manual`. Three signals in
      // one line: the new Key Gate Check row must be ticked, AND the two pieces
      // of scope detail behind it must actually be recorded. The Key Gate Check
      // alone would be a bare tick; the fields alone would skip the explicit
      // confirmation every sibling row requires. `projectNature` is listed last
      // by the allOf link convention (most specific check last).
      //
      // `projectNature` became a checklist section on 2026-08-10 for the reason
      // given on sg01-source; the link therefore now lands on that section rather
      // than the identification card. Same confirmation as sg01-source above
      // (Round 4 question 22(a)).
      id: 'sg01-scope',
      label: 'Initial product scope',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '01', check: 'Initial product scope defined' },
          { kind: 'identityFieldFilled', field: 'initialScope' },
          { kind: 'checklistHasSelection', section: 'projectNature' },
          // Round 4 question 22(b), 2026-08-29: several development/change types
          // may apply, but one must lead. Kept inside this item rather than made
          // a row of its own — it is the same statement of scope, and a second
          // red line saying "now say which one" reads as a separate obligation.
          { kind: 'checklistPrimarySelected', section: 'projectNature' },
        ],
      },
    },
    {
      // Wired 2026-08-09 (SME Round 3 B3, option (a)): a lightweight Gate 1
      // capture that is deliberately NOT the Gate 02 checklists. Pointing this
      // at those would have forced Gate 2's full target-user and market work to
      // finish before Gate 1 could close — collapsing two gates into one.
      //
      // The `initialTargetMarkets` half duplicates `identity.markets`, the
      // workbook's own Countries / Markets parameter, which the create-project
      // form already requires — and B3 was answered on our statement that no
      // such field existed, which was wrong. Reading `identity.markets` instead
      // would make this half vacuous (the form guarantees a value), so it stays
      // as it was until the SME answered.
      //
      // Round 4 question 24 (2026-08-24, built 2026-08-29) resolved both halves at
      // once, and the vacuity objection with them: "Use the existing Countries /
      // Markets parameter as the single source of truth. Remove the separate
      // free-text Initial target market field. The Countries / Markets parameter
      // is not mandatory to create the initial project shell, but becomes
      // mandatory before Gate 1 passes." So the market half reads
      // `identity.markets` and is NOT vacuous — creation stopped guaranteeing it
      // on the same day. `initialTargetUsers` stays as it was: it duplicates
      // nothing, so B3's preliminary-capture reasoning still holds for it.
      id: 'sg01-market-user',
      label: 'Initial target market and user',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'identityFieldFilled', field: 'initialTargetUsers' },
          { kind: 'identityMarketsRecorded' },
        ],
      },
    },
    {
      // Added 2026-07-28 — every gate's F1 list ends with this same line (see
      // the note above GATE_READINESS). Reads the gate's own three recorded
      // signatures (`gateSignedOff` -> `unsignedGateLanes`), not the Phase Gate
      // Flow row's Owner + Evidence link, which is what it checked until the
      // per-gate sign-off was built (Round 4 questions 18 and 29, 2026-08-29);
      // Round 3 D1 rejected that earlier reading in its own words. The
      // phase-level sign-off block stays a separate B3 condition.
      id: 'sg01-signoff',
      label: 'Prepared, reviewed and approved sign-off',
      tier: 'Mandatory',
      check: { kind: 'gateSignedOff' },
    },
  ],
  SG02: [
    {
      // Wired 2026-08-09 (SME Round 3 B4, option a): the brief is "a discrete
      // controlled record or linked document, not merely an inference from
      // completed checklists", so this reads the new Development Brief register
      // and NOT the four Phase 1 checklist sections — the team ruled that
      // substitution out explicitly. registerRowsComplete is non-vacuous by
      // design, so an untouched register does not pass.
      id: 'sg02-brief',
      label: 'Approved development brief',
      explain:
        'Needs at least one brief marked Approved, with its owner, link and approval date filled in, and no brief left as Draft or In Review.',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'registerHasRows', register: 'developmentBrief' },
          { kind: 'registerRowsComplete', register: 'developmentBrief', columns: ['briefStatus', 'briefLink', 'briefOwner'] },
          { kind: 'registerNoBadRows', register: 'developmentBrief', column: 'briefStatus', badValues: ['Draft', 'In Review'] },
          // A brief whose every row is "Superseded" passed the two checks above
          // with no approved brief at all (SME rule audit D, 2026-10-04).
          { kind: 'registerSomeRow', register: 'developmentBrief', column: 'briefStatus', values: ['Approved'] },
        ],
      },
    },
    {
      // Merged 2026-07-26 (user-requested) from two separate rows
      // (sg02-user + sg02-user-detail) into one, so the panel shows exactly
      // one line per F1 item, matching the appendix's own count and order.
      // Requires BOTH signals — same rigor as before, just one visible row:
      // the coarse Key Gate Check row AND the underlying Target Users
      // checklist actually having a real selection (guards against the
      // checkbox being ticked without the detail table ever being touched).
      id: 'sg02-user',
      label: 'Target user and life stage',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '02', check: 'Target user / life stage / use context selected' },
          { kind: 'checklistHasSelection', section: 'targetUsers' },
        ],
      },
    },
    {
      // Merged 2026-07-26 (user-requested), same reasoning as sg02-user
      // above. Shares the same Key Gate Check as sg02-user — "...use context
      // selected" already covers this; no separate Key Gate Check row exists
      // for "intended use" alone.
      id: 'sg02-use',
      label: 'Intended use and body area',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '02', check: 'Target user / life stage / use context selected' },
          { kind: 'checklistHasSelection', section: 'targetArea' },
        ],
      },
    },
    {
      // Merged 2026-07-26 (user-requested), same reasoning as sg02-user above.
      id: 'sg02-markets',
      label: 'Selected markets',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '02', check: 'Target markets and success criteria linked' },
          { kind: 'checklistHasSelection', section: 'targetMarkets' },
        ],
      },
    },
    {
      id: 'sg02-vulnerable',
      label: 'Vulnerable-user flags',
      tier: 'Mandatory',
      // Rewired 2026-08-09 (SME Round 3 B5, option b). It used to read the
      // targetUsers checklist — the same evidence as sg02-user — so it was
      // satisfied the moment ANY target user was picked, including a plain
      // General adult. The team rejected that outright: "the system should
      // distinguish between selecting a target user and explicitly recognising
      // a vulnerable-use context ... a general-adult project should still
      // record 'No vulnerable-user group identified' rather than satisfying the
      // requirement by default."
      //
      // B5 lists four things to require "where any vulnerable group is
      // selected": the flag itself, the applicable safety pathway, the
      // responsible reviewer, and notes on additional assessments. That is a
      // PER-ROW conditional — the "No vulnerable-user group identified" row
      // needs only the flag, since a pathway and a reviewer for a group nobody
      // identified would be nonsense.
      //
      // Until 2026-08-11 only the flag was enforced, on the grounds that the
      // conditional could not be expressed; the project owner read B5 again and
      // was right that the other three are required, not optional. The gap was
      // real: a row naming Pregnancy with no reviewer and no pathway passed
      // Gate 2. `registerRowsComplete` gained a `when` clause rather than the
      // rule being left unenforced.
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'registerHasRows', register: 'vulnerableUserAssessment' },
          // Every row names a group — including the explicit "none".
          { kind: 'registerRowsComplete', register: 'vulnerableUserAssessment', columns: ['vulnerableGroup'] },
          // Rows that name a real vulnerable group carry all three follow-ups.
          {
            kind: 'registerRowsComplete',
            register: 'vulnerableUserAssessment',
            columns: ['safetyPathway', 'responsibleReviewer', 'additionalAssessments'],
            when: { column: 'vulnerableGroup', notIn: [NO_VULNERABLE_GROUP] },
          },
          // ...and the two records agree: a target user implying a vulnerable
          // group cannot sit next to an assessment naming a different group, or
          // next to "none" (2026-08-11, user-proposed). CONFIRMED by Round 4
          // questions 25(a) and 25(d), 2026-08-24 — the nine mapped pairs and the
          // deliberate asymmetry (an exact contradiction refused, a renamed or
          // broader group warned with a rationale) are both accepted.
          { kind: 'vulnerableGroupsCovered' },
        ],
      },
    },
    {
      // Wired 2026-08-09 (SME Round 3 B6), replacing `manual`. Phase 1 had NO
      // requirement section at all, which is why this could never be checked.
      //
      // Deliberately NOT requiring all 16 rows Completed: the team gave the row
      // list but no cardinality rule, and several rows genuinely will not apply
      // to a given project ("Benchmark or reference product" on a project with
      // no benchmark). Requiring every row would be inventing a rule.
      //
      // ONE row is checked: "Must-have product requirements", which every
      // project has by definition — a project with no must-have requirement is
      // not a project.
      //
      // "Explicit exclusions" was checked too until 2026-08-11, on the reading
      // that the appendix's own title says "requirements AND exclusions". The
      // user pointed out that not every project HAS an exclusion, and the
      // justification written here for it — that a row can be closed as
      // not-applicable — was simply false: `WorkStatus` is Not Started / In
      // Progress / Completed / On Hold / Backtracked, with no N/A the way
      // GateCheck's `ynna` and ChecklistItem's `status` have. So a project with
      // nothing to exclude had two bad options: mark Completed for work that
      // does not exist, or stay blocked at Gate 02 forever. That is the rule
      // docs/archive/F1_Gate_Readiness_Mapping_Proposal.md already stated —
      // only put `requirementDone` on rows universally applicable at that gate —
      // and this row broke it.
      //
      // The underlying gap (requirement rows cannot be closed as N/A with a
      // justification) is a known limitation, not something to work around by
      // requiring less than the SME asked.
      //
      // Round 4 question 21(b) (2026-08-24) closed the gap rather than the
      // question, and it is built (2026-08-29): **'N/A with rationale' is now a
      // valid disposition** on a requirement row — "The system must not require
      // users to mark an empty requirement as Completed", the exact objection
      // raised above. With that escape in place the Gate 2 rule is no longer one
      // row, so this item now carries the answer's own four conditions, and the
      // fifth ("a Should or Could requirement may be deferred only through
      // Proceed with Conditions") is the separate item immediately below.
      //
      // The 'Must-have product requirements' leg stays, unchanged and strict:
      // "The Must-have product requirements row is always mandatory", so N/A does
      // not satisfy that one whatever its priority says.
      id: 'sg02-requirements',
      label: 'Project requirements and exclusions',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          {
            kind: 'requirementDone',
            section: 'projectRequirements',
            requirement: 'Must-have product requirements',
            strict: true,
          },
          { kind: 'requirementsDispositioned', section: 'projectRequirements' },
        ],
      },
    },
    {
      // Question 21's fifth condition, kept as its own row precisely because it
      // behaves differently from the four above: a Should or Could requirement
      // that is not finished does not stop the gate outright — it may be
      // "deferred only through Proceed with Conditions". `clearedByConditions`
      // is the existing mechanism for exactly that (D4's conditional-acceptance
      // route), so this needs no new machinery in gateProgress.
      //
      // The deferral's own owner and due date live on the tracked Next Action the row links to: Round 5 question 15 (answered, [ASSUMPTION: R5-Q23])
      // asked for exactly that, and the item right after this one is what makes Proceed with Conditions need it.
      id: 'sg02-requirements-deferred',
      label: 'Should / Could requirements completed, or deferred under Proceed with Conditions',
      tier: 'Mandatory',
      clearedByConditions: true,
      check: { kind: 'requirementsNoOpenDeferrals', section: 'projectRequirements' },
    },
    {
      // Round 5 question 15(a): "Create a controlled Next Action linked to the deferred requirement ... Gate 2 cannot pass conditionally without it."
      // Deliberately NOT `clearedByConditions`: it is what Proceed with Conditions needs before it may carry the item above.
      id: 'sg02-requirements-deferral-tracked',
      label: 'Every deferred Should / Could requirement has a tracked Next Action',
      tier: 'Mandatory',
      source: 'f-series',
      nonVacuousBecause:
        'A project that defers nothing has no deferral to track, so the item is correctly satisfied; what it guards is a deferral carried without an action, which it reads directly.',
      check: { kind: 'requirementDeferralsTracked', section: 'projectRequirements' },
      assumption: 'R6-Q21',
    },
    // --- End of the 6 F1-named Gate 2 items (order matches the appendix
    // exactly, 2026-07-26, user-requested) — everything below is NOT one of
    // the SME's named items, so its order among itself doesn't carry meaning.
    {
      // Gate 02 brief must name the product type — at least one Product Type
      // option selected (2026-07-23, user-requested). Mandatory, so it hard-
      // blocks the gate decision (Proceed / Proceed with Conditions alike),
      // like the other core brief selections above.
      id: 'sg02-product-type',
      label: 'Product type — at least one selected',
      tier: 'Mandatory',
      source: 'f-series',
      // Was `dev-decision` until 2026-08-24: never put to the team in any round,
      // since "Product type" appears exactly once in the Round 3 questions, inside
      // option (b) of B4 — and B4 was answered (a). CONFIRMED by Round 4 question
      // 23(a): "Gate 2 requires at least one product type or form status", so this
      // requirement was right.
      //
      // With one addition, built 2026-08-29: "the exact final form may legitimately
      // remain open", so `productType` gained the option **"Product form under
      // evaluation — to be confirmed by Gate 5"**. Without it a legitimate early
      // brief ("infant barrier product — cream or balm to be determined") could
      // not pass Gate 2 at all, which is the one failing case we could construct
      // ourselves when we asked. This check is unchanged — the option list it
      // reads is what gained the escape.
      check: { kind: 'checklistHasSelection', section: 'productType' },
    },
    {
      // Round 4 question 23(a) (SME rule audit D, 2026-10-04): an open product
      // form "allows an early brief … to pass Gate 2 with a controlled action".
      // The action is read as a Next Action on Gate 5, where the form is to be
      // confirmed (SW-49).
      id: 'sg02-product-form-action',
      label: 'Product form left open — a controlled action tracks its confirmation at Gate 5',
      tier: 'Conditional',
      trigger: 'productFormUnderEvaluation',
      source: 'f-series',
      check: { kind: 'nextActionAtGate', gate: 'SG05' },
    },
    {
      // Infant & Baby Safety pathway (Round 4 question 1, 2026-08-29). Compartment
      // 3 at Gate 7 is "the FINAL COMPONENT of a broader pathway spanning multiple
      // gates — not the entire pathway by itself"; this is that pathway's Gate 2
      // component. Conditional on the same `infantContact` trigger as the Gate 7
      // compartment, so it appears only for a product with infant use — and blocks
      // when it does, which is the point of capturing it this early.
      id: 'sg02-infant-context',
      label: 'Infant & Baby Safety — intended infant-use context recorded',
      tier: 'Conditional',
      trigger: 'infantContact',
      source: 'f-series',
      check: { kind: 'requirementSectionDispositioned', section: 'infantUseContext' },
    },
    {
      // Not an F1-named item — same generalizable rule as sg01-constraints:
      // this Key Gate Check row was already mandatory-in-effect via B3
      // (phase close), just not yet enforced at its own gate.
      id: 'sg02-commercial',
      label: 'Commercial planning inputs entered or marked N/A',
      tier: 'Mandatory',
      source: 'b3',
      check: { kind: 'gateCheckDone', gate: '02', check: 'Commercial planning inputs entered or marked N/A' },
    },
    // NPD Front-End Roadmap (v2 workbook, 2026-07-24, expert-authored, treated
    // as confirmed — no further SME round needed): Step 1 ("Define the NEEDS
    // and the scientific basis") is mandatory before formula work and its
    // sign-off gate is SG02. Reused again at SG05 (see below) since the
    // Roadmap also holds Formula BOM until Steps 1-3 are signed off.
    {
      id: 'sg02-npd-needs-content',
      label: 'Needs & Scientific Basis — research questions recorded',
      tier: 'Mandatory',
      source: 'npd-roadmap',
      check: { kind: 'registerHasRows', register: 'needsResearchQuestions' },
    },
    {
      // Added 2026-07-28 (see the note above GATE_READINESS).
      id: 'sg02-signoff',
      label: 'Prepared, reviewed and approved sign-off',
      tier: 'Mandatory',
      check: { kind: 'gateSignedOff' },
    },
  ],
  SG03: [
    {
      id: 'sg03-concept',
      label: 'Product concept',
      tier: 'Mandatory',
      // The row carries the competitor/benchmark review too, so a project confirmed administrative-only (Round 4 question 11) does not
      // need it: the row is read-only and counted as satisfied (gateCheckExemption). The concept-direction half is exempt with it on
      // our reading, not the SME's [ASSUMPTION: R6-Q5].
      coverageNote:
        'for a project confirmed administrative-only the whole row, concept direction included, is not required; the SME exempted only the competitor/benchmark review.',
      check: { kind: 'gateCheckDone', gate: '03', check: 'Concept direction and benchmark/competitor review recorded' },
    },
    {
      // Merged 2026-07-27 (user-requested, same treatment as Gate 2's
      // "detailed selection recorded" pairs) from sg03-claims +
      // sg03-claims-detail — requires BOTH the Key Gate Check row done+Y/NA
      // AND the underlying Claim Areas checklist actually having a real
      // selection, shown as one line instead of two.
      id: 'sg03-claims',
      label: 'Proposed claims list',
      tier: 'Mandatory',
      // A claim-free product passes on the explicit "no claims" record instead
      // (question 19(d)); see `noClaimsDeclared`.
      check: {
        kind: 'anyOf',
        checks: [
          { kind: 'noClaimsDeclared' },
          {
            kind: 'allOf',
            checks: [
              { kind: 'gateCheckDone', gate: '03', check: 'Claim/benefit areas selected and evidence route identified' },
              { kind: 'checklistHasSelection', section: 'claimAreas' },
            ],
          },
        ],
      },
    },
    {
      // Wired 2026-08-11, replacing `manual`: B7's classification now has a home,
      // and the claim ledger opens at Gate 3 so it can be filled in here.
      //
      // Checks ONLY the columns marked gate '03' on that register — id, wording,
      // category, risk. Requiring the whole row would block Gate 3 on an evidence
      // grade and a "Supported" status that cannot exist until Gates 8 and 10.
      // `registerRowsComplete` is non-vacuous, so it also means at least one claim
      // must be declared; how many is R4-Q16(d), still open.
      id: 'sg03-classification',
      label: 'Preliminary claim classification',
      tier: 'Mandatory',
      // Round 4 question 19(d), 2026-08-29 supplies the full list: before Gate 3
      // passes every claim in scope must have a Claim ID · proposed master wording
      // · category · risk · PRELIMINARY EVIDENCE REQUIREMENT · and the Regulatory
      // review status where triggered. The first four were already here; the fifth
      // is the new column, and the sixth is `sg03-reg-claims` below, which reads
      // the same trigger C1 does.
      //
      // "There is no arbitrary number of claims. If no claims are proposed, this
      // must be explicitly recorded" — `registerRowsComplete` is non-vacuous, so an
      // empty ledger fails, and the explicit record is the sibling item
      // `sg03-no-claims` below.
      // 2026-10-04 (SME rule audit A7): an empty ledger used to fail this item
      // even when `sg03-no-claims` was satisfied, so a claim-free product could
      // never pass Gate 3. The explicit record now satisfies it too.
      check: {
        kind: 'anyOf',
        checks: [
          { kind: 'noClaimsDeclared' },
          {
            kind: 'registerRowsComplete',
            register: 'claimEvidenceTraceability',
            columns: ['claimId', 'approvedWording', 'claimCategory', 'claimRisk', 'preliminaryEvidenceRequirement'],
            // Round 5 question 18(a): a claim excluded as a rejected concept is outside the active Gate 3 scope.
            when: { column: 'claimScope', notIn: ['Excluded — rejected concept'] },
          },
        ],
      },
    },
    {
      // Round 4 question 36(a) adds "Evidence basis required" to every claim, and
      // the Cosmetic-claim exemption depends on it — yet nothing required it, so a
      // blank one silently counted as "not exempt". The column is declared Gate 3
      // in config, beside the preliminary evidence requirement it qualifies; that
      // Gate 3 is where it must be filled is ours (SME rule audit D, 2026-10-04)
      // [ASSUMPTION: R5-Q47].
      id: 'sg03-evidence-basis',
      label: 'Evidence basis recorded for every proposed claim',
      tier: 'Mandatory',
      source: 'f-series',
      check: {
        kind: 'anyOf',
        checks: [
          { kind: 'noClaimsDeclared' },
          { kind: 'registerRowsComplete', register: 'claimEvidenceTraceability', columns: ['evidenceBasisRequired', 'claimsProductEffect'], when: { column: 'claimScope', notIn: ['Excluded — rejected concept'] } },
        ],
      },
    },
    {
      // Question 19(d)'s last sentence, which is a requirement in its own right:
      // "if no claims are proposed, this must be explicitly recorded". Without it
      // the only way past `sg03-classification` on a genuinely claim-free product
      // would be to invent a claim — and the empty ledger that ought to mean "none
      // proposed" is indistinguishable from "nobody has started".
      //
      // The record is the Gate 3 Key Gate Check, which carries the
      // NA-with-justification escape; so a claim-free product ticks it N/A with a
      // reason, and this item is satisfied either way once the ledger has rows OR
      // that record exists.
      id: 'sg03-no-claims',
      label: 'Claims proposed, or "no claims" explicitly recorded',
      tier: 'Mandatory',
      source: 'f-series',
      check: {
        kind: 'anyOf',
        checks: [
          { kind: 'registerHasRows', register: 'claimEvidenceTraceability' },
          { kind: 'gateCheckDone', gate: '03', check: 'Claim/benefit areas selected and evidence route identified' },
        ],
      },
    },
    {
      // Merged 2026-07-27 (user-requested), same reasoning as sg03-claims
      // above. Shares the same Key Gate Check as sg03-claims — "...evidence
      // route identified" already covers this; the Evidence Route checklist
      // is the distinct detail signal.
      id: 'sg03-evidence-reqs',
      label: 'Evidence requirements identified for each proposed claim',
      tier: 'Mandatory',
      // "for each proposed claim" — with no claims proposed there is nothing to
      // identify, so the explicit "no claims" record satisfies it.
      check: {
        kind: 'anyOf',
        checks: [
          { kind: 'noClaimsDeclared' },
          {
            kind: 'allOf',
            checks: [
              { kind: 'gateCheckDone', gate: '03', check: 'Claim/benefit areas selected and evidence route identified' },
              { kind: 'checklistHasSelection', section: 'evidenceRoute' },
            ],
          },
        ],
      },
    },
    {
      // Tier methodology reaffirmed 2026-07-27 (briefly reverted to Mandatory
      // when challenged, then the project owner reviewed and kept Conditional
      // on purpose): the F1 appendix (docs/rounds/2026-07-21-sme-reply-F1-F14.txt) lists every gate's
      // items under one flat "Required:" heading with no per-item
      // Mandatory/Conditional/Supporting tag — the team's own tiering had to
      // be inferred by applying the SME's general 3-tier definitions to each
      // item's wording. This item's own text ("...where applicable") matches
      // the SME's own definition of Conditional verbatim ("becomes mandatory
      // when triggered by product type, user, market, claim or change") —
      // formalized as a cross-cutting rule, not a one-off guess. See the
      // "Cross-cutting: tier assignment from 'where applicable' wording"
      // section in docs/rules/F1_Per_Gate_Open_Questions.md for the full rule, the
      // complete list of items it applies to, and the confirmation being
      // requested from the SME team.
      id: 'sg03-benchmark',
      label: 'Competitor or benchmark review where applicable',
      tier: 'Conditional',
      // Trigger wired 2026-08-09, now that B1/B2/B6 supply all three of A3's
      // limbs: project nature, request origin, and whether a benchmark product
      // is named. Which project natures count as the "purely administrative
      // change" A3 exempts was our reading.
      //
      // ✅ Round 4 question 11 (2026-08-24) removed that reading entirely — "None
      // of the six project types is automatically administrative" — and it is
      // built: `NEW_OR_REPOSITIONED_NATURES` is gone, and the only exemption is a
      // recorded Administrative-only = Yes CONFIRMED by a named reviewer.
      //
      // One half of the answer is deliberately not enforced, and cannot be: the
      // exemption also requires that "no claim, formula, market positioning,
      // product performance, packaging function or customer-facing meaning
      // changes". That is the reviewer's judgement, and it is what confirming the
      // classification attests to — the app records who attested, not the six
      // sub-conditions. Stated on the item rather than implied away.
      coverageNote:
        'the app requires a recorded Administrative-only = Yes, confirmed by a named reviewer, before it exempts a project. ' +
        'It cannot itself verify the reviewer’s further test — that no claim, formula, market positioning, product performance, packaging function or customer-facing meaning changes.',
      trigger: 'newOrRepositionedProject',
      check: { kind: 'gateCheckDone', gate: '03', check: 'Concept direction and benchmark/competitor review recorded' },
    },
    // NPD Front-End Roadmap (v2 workbook, 2026-07-24): Step 2 ("Map
    // COMPETITORS & current existing solutions"), sign-off gate SG03. This is
    // a STRICTER companion signal to sg03-benchmark above (a real purchased-
    // sample register, not just a checkbox) — not a duplicate.
    {
      id: 'sg03-npd-competitor-content',
      label: 'Competitor & current-solution landscape recorded',
      tier: 'Mandatory',
      source: 'npd-roadmap',
      check: { kind: 'registerHasRows', register: 'competitorLandscape' },
    },
    // Step 3 (Target Product Profile + Backbone Technology) is only a
    // non-blocking visibility nudge at SG03 — the sheet's own text states the
    // hard requirement is "before formula lock (Gate 5)", so the actual
    // Mandatory block lives at SG05, not here.
    {
      id: 'sg03-npd-target-product-progress',
      label: 'Target Product Profile in progress',
      tier: 'Supporting',
      source: 'npd-roadmap',
      // targetProductProfile is a `mode:'fixed'` register — its 7 attribute
      // rows are seeded at project creation regardless of user input, so
      // `registerHasRows` would be vacuously always true. `registerColumnFilled`
      // on 'target' (the "aim" column, blank until actually answered) is the
      // real signal.
      check: { kind: 'registerColumnFilled', register: 'targetProductProfile', column: 'target' },
    },
    {
      // Wired 2026-08-11, replacing `manual`. C1 was confirmed long ago but had
      // nothing to read: the per-claim classification did not exist, and neither
      // did anywhere to record that a review happened. Both now do.
      //
      // Enforces FIVE of C1's seven conditions: the three reading B7's
      // classification, the wording-drift check, and — since 2026-08-24 — "the
      // market imposes a specific restriction", which question 4's Market profiles
      // dataset made readable. The remaining two are named on the item itself via
      // `coverageNote` rather than left implied, because quietly enforcing half a
      // rule and reporting it as met is the mistake this repo has already made.
      id: 'sg03-reg-claims',
      label: 'Regulatory review of high-risk or borderline claims',
      tier: 'Conditional',
      trigger: 'claimNeedsRegulatoryReview',
      // Since 2026-08-30 (question 28) every one of C1's seven conditions is
      // evaluable, so there is nothing left to disclose — the note appears only
      // while UNEVALUATED_C1_CONDITIONS is non-empty, rather than being deleted,
      // so a condition that becomes unreadable again says so on its own.
      ...(UNEVALUATED_C1_CONDITIONS.length > 0
        ? {
            coverageNote: `the app checks the claim's category, risk, subject flags, Claims Library link, wording drift since review and the market's own restrictions; it cannot yet check: ${UNEVALUATED_C1_CONDITIONS.join('; ')}`,
          }
        : {}),
      check: { kind: 'claimsRegulatoryReviewed' },
    },
    {
      // Not an F1-named item — same generalizable rule as sg01-constraints /
      // sg02-commercial.
      id: 'sg03-decision',
      label: 'Gate 1-3 decision and open actions recorded',
      tier: 'Mandatory',
      source: 'b3',
      check: { kind: 'gateCheckDone', gate: '03', check: 'Gate 1-3 decision and open actions recorded' },
    },
    {
      // Added 2026-07-28 (see the note above GATE_READINESS).
      id: 'sg03-signoff',
      label: 'Prepared, reviewed and approved sign-off',
      tier: 'Mandatory',
      check: { kind: 'gateSignedOff' },
    },
  ],
  SG04: [
    {
      // Formula_BOM is NOT the right source at Gate 4 — registers.ts tags it
      // `linkedGate: '05_Formula_BOM_Costing'` ("Formula_BOM must be
      // current"), and every Prohibited_Ingredients row is tagged
      // '04_Ingredient_Screening'. At Gate 4 the ingredient set lives in
      // Supplier_RM_Evidence (candidate materials being screened), not the
      // locked formula recipe — that only exists from Gate 5 onward.
      id: 'sg04-ingredients',
      label: 'Formula ingredients or intended ingredient set',
      tier: 'Mandatory',
      check: { kind: 'gateCheckDone', gate: '04', check: 'Ingredient functions identified and RM document pack requested' },
    },
    // No separate detail check for sg04-ingredients — it would be identical
    // to sg04-supplier-detail below (both read Supplier_RM_Evidence), since
    // this app has no separate "candidate ingredient list" data structure.
    {
      // Merged 2026-07-27 (user-requested, same treatment as Gates 2-3) from
      // sg04-identity + sg04-identity-detail — requires BOTH the Key Gate
      // Check row done+Y/NA AND every Supplier/RM Evidence row actually
      // having an identity (inciName) recorded. Cosmetri reference
      // deliberately NOT required here — F14 allows manual reconciliation
      // pre-Gate 7.
      id: 'sg04-identity',
      label: 'Ingredient identity and Cosmetri reference where available',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '04', check: 'Ingredient functions identified and RM document pack requested' },
          // registerRowsComplete, not registerColumnFilled: sg04-supplier's
          // registerHasRows on this same register only guards the GATE
          // overall — this item's own satisfied flag was still vacuously
          // true on an empty register (found 2026-07-28, same class of bug
          // as the Gate 06 packagingSpecsArtwork items).
          { kind: 'registerRowsComplete', register: 'supplierRmEvidence', columns: ['inciName'] },
        ],
      },
    },
    {
      // Merged 2026-07-27 (user-requested) from sg04-supplier +
      // sg04-supplier-detail + sg04-supplier-detail-docs — three signals for
      // one F1 item: the Key Gate Check row, at least one Supplier/RM
      // Evidence record, AND the Raw Material Document Pack checklist
      // (phases.ts, gate '04' — which document TYPES exist, e.g.
      // Specification/CoA/SDS/TDS) actually touched. All three must hold.
      id: 'sg04-supplier',
      label: 'Supplier and raw-material evidence status',
      tier: 'Mandatory',
      // Order matters for resolveCheckLink's "last check = link target"
      // convention — registerHasRows (the main data-entry register) is the
      // most useful destination, so it goes last.
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '04', check: 'Ingredient evidence / registry links added or gap actions opened' },
          { kind: 'checklistHasSelection', section: 'rmDocPack' },
          { kind: 'registerHasRows', register: 'supplierRmEvidence' },
        ],
      },
    },
    {
      // Narrowed 2026-08-09 (SME Round 3 C2). The Key Gate Check row alone was
      // too broad — it bundles restrictions, exclusions AND supplier risks into
      // one tick, and supplier risk is not an ingredient-prohibition matter at
      // all. The team asked for "a narrow, dedicated confirmation for the
      // ingredient-level screen", keeping the existing row "as a broader Gate 4
      // check". So both are now required, and the new dedicated row draws on the
      // automated watch-list results (sg04-no-remove / sg04-pb-screen enforce
      // the results themselves; this is the qualified review of them).
      id: 'sg04-prohibited-screen',
      label: 'Prohibited and restricted ingredient screen',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '04', check: 'Restrictions, exclusions and supplier risks screened' },
          { kind: 'gateCheckDone', gate: '04', check: 'Prohibited, restricted and caution ingredient screen completed' },
        ],
      },
    },
    {
      // D4: "Missing evidence must appear in Gate Readiness. Gate 4 must not pass
      // until all applicable raw materials are adequately reviewed or formally
      // accepted through a controlled conditional decision." Before 2026-08-12
      // nothing in the engine read `approvedForUse` at all, so a formula imported
      // from Cosmetri could produce twenty identity-only stubs and Gate 4 still
      // showed green — `sg04-identity` even PASSED on them, since it only asks for
      // `inciName` and the import fills exactly that.
      //
      // "Applicable" is read as every row in the register: at Gate 4 there is no
      // BOM yet (that is Gate 5), so the register IS the candidate ingredient set
      // — which is also what the sg04-ingredients note above says. A material
      // screened and then dropped is excluded by dispositioning it "Considered —
      // not used", not by deleting the row. CONFIRMED by Round 4 questions 31(a)
      // and 31(b), 2026-08-24 — "every row in the candidate raw-material register
      // must be dispositioned before Gate 4 passes", and the not-used status is
      // retained rather than the record deleted. Note the confirmation is
      // specifically about GATE 4; question 31(f) narrows the same check at Gates
      // 7, 10 and 11 — see those items.
      id: 'sg04-rm-dispositioned',
      label: 'Every raw material has an evidence review outcome recorded',
      tier: 'Mandatory',
      source: 'f-series',
      check: { kind: 'rmEvidenceDispositioned' },
    },
    {
      // The softer half of the same D4 sentence: a conditionally accepted material
      // is "formally accepted", so it must not make Gate 4 impassable — but it is
      // not "adequately reviewed" either, so it must not let a plain Proceed
      // through. That is precisely the F9 treatment of an open Change Control the
      // team already specified, reused here rather than invented
      // CONFIRMED by Round 4 question 31(c), 2026-08-24: the conditional route is
      // Proceed with Conditions plus a linked controlled action, and "no separate
      // duplicate approval field is required" provided the row carries the
      // qualified reviewer's conclusion, the gate approver is authorised, and the
      // condition and action are explicitly referenced in the gate decision.
      id: 'sg04-rm-conditional',
      label: 'No raw material is resting on a conditional acceptance',
      tier: 'Mandatory',
      source: 'f-series',
      clearedByConditions: true,
      check: { kind: 'rmEvidenceNoneConditional' },
    },
    {
      // Project owner, 2026-08-12: the two checks above are both "every row
      // satisfies P", and a register whose rows are ALL "Considered — not used"
      // satisfies each of them while leaving nothing to formulate with — Gate 4
      // would pass having screened everything and cleared nothing.
      //
      // Deliberately NOT "at least one row Approved for use", which would
      // contradict D4's own conditional route: a project whose materials are all
      // conditionally accepted has zero approved rows and is exactly what D4
      // describes. See `hasUsableRmRow`. CONFIRMED by Round 4 question 31(e),
      // 2026-08-24, including the "at least one suitable OR CONDITIONALLY suitable
      // route must remain" wording this counting rule was built on.
      id: 'sg04-rm-usable',
      label: 'At least one raw material is usable in the formula',
      tier: 'Mandatory',
      source: 'f-series',
      check: { kind: 'rmEvidenceHasUsable' },
    },
    {
      // Rule D3, built 2026-08-12. Until then a row at "REVIEW - possible formula
      // match" blocked NOTHING at Gate 4 — plain Proceed included — and only bit at
      // Gate 7, after the formula had been locked at Gate 5. We reported that
      // ourselves in Round 3 D3; this is the answer being implemented.
      //
      // Covers three of D3's four rules at once, because all three end the gate
      // outright: a Critical verdict, a flagged row with no verdict, and a verdict
      // missing the record it requires (a linked controlled action for Non-critical
      // and Further information required; the evidence link for Not a true match).
      id: 'sg04-watchlist-reviewed',
      label: 'Every possible watch-list match has a qualified reviewer assessment on record',
      tier: 'Mandatory',
      source: 'f-series',
      check: { kind: 'watchlistReviewed' },
    },
    {
      // D3's fourth rule: Non-critical "may permit Proceed with Conditions", and
      // Further information required "may allow Proceed with Conditions only with
      // authorised acceptance and a linked controlled action". Same severity as an
      // open Change Control under F9, so the same treatment.
      id: 'sg04-watchlist-conditional',
      label: 'No watch-list match is resting on a reviewer assessment that needs conditions',
      tier: 'Mandatory',
      source: 'f-series',
      clearedByConditions: true,
      // D3 asks for "authorised acceptance" on Further information required
      // specifically. Recording the Proceed with Conditions decision is an audited
      // act by a role permitted to decide the gate, but it is not a separate
      // acceptance step, so the difference is disclosed rather than implied.
      coverageNote:
        'the app requires the reviewer assessment, rationale and a linked controlled action, then lets Proceed with Conditions clear it. ' +
        // ✅ Round 4 question 32(c), fully built 2026-08-24. Proceed with Conditions
        // IS the acceptance — "a separate duplicate acknowledgement is not
        // required" — and its authority condition is now enforced server-side by
        // `assertCanCarryConditions`, via the two new `watchlist-finding`
        // capabilities. Which of the two is "required" for a row is decided by SW-32
        // (`watchlistRequiredAuthority`): its status, else its Owner column.
        'The review team said Proceed with Conditions is enough, provided the gate approver holds Safety or Regulatory authority; the project owner moved that authority to the reviewer who records the assessment (SW-32), which the app checks when the assessment is saved [ASSUMPTION: R5-Q67]. The review team confirmed it (Round 5 question 8): the authority needed is the one the row\'s status names or, for a machine-flagged row, the one its Owner column names; where both functions are relevant both are obtained (a second reviewer), where neither is the row is routed for triage, and an administrator cannot supply the acceptance without holding the authority. "Further information required" alone is not an acceptance: it also needs the reviewer\'s conclusion that the uncertainty is non-critical, bounded and safe to carry [ASSUMPTION: R6-Q14].',
      check: { kind: 'watchlistNoneConditional' },
    },
    {
      id: 'sg04-no-remove',
      label: 'No unresolved "Prohibited - remove" findings',
      tier: 'Mandatory',
      // Auto-evaluated hard block: the confirmed C7 example (Gate 04 side).
      // The Gate 4 disposition column (question 6) carries its own "Prohibited —
      // remove", and question 32(a) keeps it "a separate direct hard block". It was
      // read by no rule until 2026-10-04 (SME rule audit B16), so a row a reviewer
      // had dispositioned as prohibited blocked nothing.
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'registerNoBadRows', register: 'prohibitedIngredients', column: 'productStatus', badValues: ['Prohibited - remove'] },
          { kind: 'registerNoBadRows', register: 'prohibitedIngredients', column: 'gate4Disposition', badValues: [GATE4_DISPOSITION_PROHIBITED] },
        ],
      },
    },
    {
      // Round 5 question 16(c): "Use Gate 4 for initial screening/disposition and Gate 7 for final-formula closure, with reviewer trails for flagged
      // issues." Every row of the general screen has an outcome here, and a flagged one its reviewer trail; closing them is Gate 7's. The register can
      // legitimately be empty, so this reads as satisfied then — the record that somebody LOOKED is the Gate 7 Key Gate Check. [ASSUMPTION: R6-Q22]
      id: 'sg04-general-caution',
      label: 'General restricted and caution ingredient screening dispositioned',
      tier: 'Mandatory',
      source: 'f-series',
      nonVacuousBecause:
        'The register is legitimately empty when the formula contains nothing restricted, and the Gate 7 Key Gate Check (done with evidence, never N/A) is what stops an unscreened project passing; what this item guards is a finding left undispositioned, which it reads directly.',
      check: {
        kind: 'allOf',
        checks: [{ kind: 'generalCautionScreened', gate: 'SG04' }, { kind: 'restrictedCautionTakenUp' }],
      },
      assumption: 'R6-Q22',
    },
    {
      id: 'sg04-pb-screen',
      label: 'Pregnancy/breastfeeding caution screen',
      tier: 'Conditional',
      trigger: 'skincareForTwo',
      // The Gate 4 vs Gate 7 threshold split was our reading, not something the
      // appendix states, and Round 4 question 6 (2026-08-24) corrected it: "Gate 4
      // screens and DISPOSITIONS every relevant candidate" and "must not pass with
      // unassessed rows". The old badValues — which let a maternal project sail
      // through Gate 4 with every row still at its seeded 'Not assessed' — were
      // too loose. Built 2026-08-29.
      //
      // Gate 4 keeps its LIGHTER close-out; what it gains is that every row must
      // now carry one of the six dispositions. The escalation values stay in the
      // badValues leg because an escalated row is still an open finding, and the
      // full close-out of every restricted or caution issue remains Gate 7's job
      // (`sg07-maternal-caution`, whose badValues include 'Not assessed').
      //
      // 2026-08-07: this HARD-BLOCKS Gate 4 once the trigger is active
      // (Conditional items with a live trigger stopped being advisory — see
      // `advisory` in gateProgress.ts).
      check: {
        kind: 'allOf',
        checks: [
          // Reworked 2026-10-04 (SME rule audit B17). This used to hard-block
          // "Needs Safety / Regulatory Review" outright, so a row a qualified
          // reviewer had assessed as non-critical, with a controlled action
          // linked, still could not pass under Proceed with Conditions — which
          // question 6 allows and question 32(e) applies to this list. Those
          // flagged rows are judged by the reviewer-trail items
          // (`sg04-watchlist-reviewed` / `-conditional`), which read both
          // watch-lists. What stays a direct block here is a breached limit —
          // "Exceeds limit - reformulate", which it used to let through although
          // question 6 forbids conditions where "a mandatory restriction is
          // breached" — and a "Prohibited — remove" disposition (B16).
          {
            kind: 'registerNoBadRows',
            register: 'pbCautionLimits',
            column: 'productStatus',
            badValues: ['Exceeds limit - reformulate'],
          },
          { kind: 'registerNoBadRows', register: 'pbCautionLimits', column: 'gate4Disposition', badValues: [GATE4_DISPOSITION_PROHIBITED] },
          { kind: 'watchlistDispositioned', register: 'pbCautionLimits' },
        ],
      },
    },
    {
      // The other half of question 6, for the general watch-list. Unconditional,
      // because the Prohibited Ingredient Watch-list applies to every product —
      // unlike the maternal register above, which is the conditional layer.
      //
      // Separate from `sg04-no-remove` on purpose: that item blocks an explicit
      // rejection, this one blocks silence. A register where nobody has recorded
      // any disposition contains no "Prohibited - remove" either, so on its own
      // sg04-no-remove passes an entirely unscreened project.
      id: 'sg04-watchlist-dispositioned',
      label: 'Every watch-list row dispositioned (Gate 4 screening complete)',
      tier: 'Mandatory',
      source: 'f-series',
      check: { kind: 'watchlistDispositioned', register: 'prohibitedIngredients' },
    },
    {
      id: 'sg04-allergen',
      label: 'Allergen, impurity and contaminant review where relevant',
      tier: 'Conditional',
      // Wired 2026-07-26. The columns are free text, so this only asserts they
      // are NOT EMPTY for every screened material — a minimum-bar "has this been
      // filled in" guard, not a judgement on the content (that would be
      // inventing a rule). registerRowsComplete is non-vacuous, so an untouched
      // register does not pass.
      //
      // ✅ Round 4 question 17 (2026-08-24) gave the "where relevant" in the label a
      // data source, so this stopped being a Conditional item that could never
      // block: the trigger reads the company Raw Material Risk Overlay against the
      // materials this project uses. It now hard-blocks Gate 4 when any of them
      // carries a risk classification — and also when any of them is unclassified,
      // which is question 7's third state rather than a silent pass.
      trigger: 'rmRiskFlagged',
      check: { kind: 'registerRowsComplete', register: 'supplierRmEvidence', columns: ['allergenStatement', 'impurities'] },
    },
    {
      // Infant & Baby Safety pathway (Round 4 question 1, 2026-08-29). Compartment
      // 3 at Gate 7 is "the FINAL COMPONENT of a broader pathway spanning multiple
      // gates — not the entire pathway by itself"; this is that pathway's Gate 4
      // component. Conditional on the same `infantContact` trigger as the Gate 7
      // compartment, so it appears only for a product with infant use — and blocks
      // when it does, which is the point of capturing it this early.
      id: 'sg04-infant-suitability',
      label: 'Infant & Baby Safety — ingredient and raw-material suitability',
      tier: 'Conditional',
      trigger: 'infantContact',
      source: 'f-series',
      check: { kind: 'requirementSectionDispositioned', section: 'infantIngredientSuitability' },
    },
    {
      // Added 2026-07-28 (see the note above GATE_READINESS).
      id: 'sg04-signoff',
      label: 'Prepared, reviewed and approved sign-off',
      tier: 'Mandatory',
      check: { kind: 'gateSignedOff' },
    },
  ],
  SG05: [
    {
      id: 'sg05-version',
      label: 'Current formula version',
      tier: 'Mandatory',
      // project.formulaVersion is always non-empty from project creation
      // (factory seeds "F1.0"), so a field-present check would be vacuously
      // true — the real "work has started" signal is this Key Gate Check.
      check: { kind: 'gateCheckDone', gate: '05', check: 'Formula route, BOM and costing started' },
    },
    {
      // Round 4 question 23(a): "to be confirmed by Gate 5". Recorded on the
      // formula properties, since the Gate 2 checklist is locked by then.
      id: 'sg05-product-form',
      label: 'Product form confirmed (left open at Gate 2)',
      tier: 'Conditional',
      trigger: 'productFormUnderEvaluation',
      source: 'f-series',
      check: { kind: 'formulaPropertyFilled', field: 'confirmedProductForm' },
    },
    {
      // Relocated here from Gate 4 (2026-07-22) — Formula_BOM is tagged
      // `linkedGate: '05_Formula_BOM_Costing'` in registers.ts ("Formula_BOM
      // must be current"), i.e. the locked recipe belongs to Gate 5, not
      // Gate 4's candidate-ingredient screening.
      // Merged 2026-07-27 (user-requested) from sg05-composition +
      // sg05-composition-detail. Cosmetri reference not required here —
      // F14 allows manual lines pre-Gate 7.
      id: 'sg05-composition',
      label: 'Formula composition or controlled Cosmetri formula reference',
      tier: 'Mandatory',
      check: { kind: 'allOf', checks: [{ kind: 'bomHasLines' }, { kind: 'bomIdentityComplete' }] },
    },
    {
      // Merged 2026-07-27 (user-requested) from sg05-ph + sg05-ph-detail.
      id: 'sg05-ph',
      label: 'Target pH and acceptable pH range',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '05', check: 'Sensory target, pH/process limits and compatibility risks logged' },
          { kind: 'requirementDone', section: 'formulationDesign', requirement: 'Target pH / pH range' },
        ],
      },
    },
    {
      // Merged 2026-07-27 (user-requested) from sg05-process +
      // sg05-process-detail. Shares the same Key Gate Check as sg05-ph — its
      // own wording already bundles "pH/process limits".
      id: 'sg05-process',
      label: 'Manufacturing/process requirements affecting product function',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '05', check: 'Sensory target, pH/process limits and compatibility risks logged' },
          { kind: 'requirementDone', section: 'formulationDesign', requirement: 'Scale-up or manufacturing notes' },
        ],
      },
    },
    // sg05-preservative: still `manual` — none of Phase 2's requirement rows
    // are preservative-specific, and the trigger ("where applicable") has no
    // defined condition (same open gap as Gates 5/9's preservative items in
    // the mapping doc). Conditional — never hard-blocks. Open question — see
    // docs/rules/F1_Per_Gate_Open_Questions.md.
    {
      // Wired 2026-08-09. A3's condition is a property of the formula, not of a
      // register — see FormulaProperties. The check is that a rationale exists
      // alongside the classification: for a susceptible product that rationale
      // IS the preservative strategy, which is what the item asks for.
      id: 'sg05-preservative',
      label: 'Preservative strategy where applicable',
      tier: 'Conditional',
      trigger: 'microbiologicallySusceptible',
      check: { kind: 'formulaPropertyFilled', field: 'microRationale' },
    },
    {
      // Merged 2026-07-27 (user-requested) from sg05-compatibility +
      // sg05-compatibility-detail. Shares the same Key Gate Check as
      // sg05-ph/sg05-process.
      id: 'sg05-compatibility',
      label: 'Formula compatibility assessment',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '05', check: 'Sensory target, pH/process limits and compatibility risks logged' },
          { kind: 'requirementDone', section: 'formulationDesign', requirement: 'Compatibility / use-with constraints' },
        ],
      },
    },
    {
      id: 'sg05-efficacy',
      label: 'Initial efficacy rationale and mechanism-of-action mapping',
      tier: 'Mandatory',
      check: { kind: 'requirementDone', section: 'efficacyProcess', requirement: 'Mechanism-to-formula route' },
    },
    {
      // Infant & Baby Safety pathway (Round 4 question 1, 2026-08-29). Compartment
      // 3 at Gate 7 is "the FINAL COMPONENT of a broader pathway spanning multiple
      // gates — not the entire pathway by itself"; this is that pathway's Gate 5
      // component. Conditional on the same `infantContact` trigger as the Gate 7
      // compartment, so it appears only for a product with infant use — and blocks
      // when it does, which is the point of capturing it this early.
      id: 'sg05-infant-formula',
      label: 'Infant & Baby Safety — formula-level assessment',
      tier: 'Conditional',
      trigger: 'infantContact',
      source: 'f-series',
      check: { kind: 'requirementSectionDispositioned', section: 'infantFormulaAssessment' },
    },
    // Was `manual` until 2026-08-29 — CostingInputs had no status field and its
    // numbers are pre-filled with non-blank defaults at project creation, so
    // there was no non-invented "has this been considered" signal to read.
    // Round 4 question 36(b) supplied one: a Costing / Commercial Feasibility
    // Status with six values, plus assessor, review date, assumptions and an
    // evidence link. Supporting tier, exactly as the answer says — it warns.
    {
      id: 'sg05-costing',
      label: 'Costing or commercial feasibility status',
      tier: 'Supporting',
      check: { kind: 'costingStatusRecorded' },
    },
    {
      // The other half of 36(b): the item "remains a Supporting Gate 5 item
      // unless the project is specifically designated as commercially dependent
      // on a defined cost or margin. Where that commercial requirement is a Must,
      // failure should result in Hold or Proceed with Conditions rather than
      // being ignored."
      //
      // The designation needed no new field: question 21 gives the Phase 1
      // requirement row "Target cost or commercial boundary" a Must / Should /
      // Could priority, and Must is the word the answer itself uses. So this is
      // the same check as above, escalated by that trigger and cleared by
      // Proceed with Conditions — which is what "Hold or Proceed with
      // Conditions rather than being ignored" describes.
      id: 'sg05-costing-must',
      label: 'Costing shows the project commercially feasible — this project is commercially dependent',
      tier: 'Conditional',
      trigger: 'commercialRequirementIsMust',
      clearedByConditions: true,
      // "Recorded" alone let "Not Feasible" through a plain Proceed — the very
      // failure the answer says must not be ignored (SME rule audit B11,
      // 2026-10-04). Only "Commercially Feasible" (or a justified N/A) passes a
      // plain Proceed now; anything else — including "Feasible with Conditions"
      // and a status still "In Progress" — needs Hold or Proceed with Conditions.
      // Those two placements are ours [ASSUMPTION: R5-Q32].
      check: { kind: 'costingStatusRecorded', feasibleOnly: true },
    },
    {
      // Round 5 question 21 (answered 2026-11-05): Proceed with Conditions may carry a costing that is not Commercially Feasible only with what the
      // status needs — "Feasible with Conditions ... with commercial acceptance and tracked actions. In Progress needs enough assessed costing to bound
      // the outstanding risk, otherwise Hold. Not Feasible normally means Hold or an explicit authorised revision of the commercial requirement/business
      // decision; a conditional signature alone cannot declare a failed Must requirement met. N/A requires a justified scope decision." So this item is
      // NOT cleared by Proceed with Conditions: the item above is what a conditional proceed clears, this is what it has to bring with it. [ASSUMPTION: R6-Q29]
      id: 'sg05-costing-must-carried',
      label: 'The costing result is supported well enough to be carried — acceptance and a tracked action, a bounded risk, or an authorised revision',
      tier: 'Conditional',
      trigger: 'commercialRequirementIsMust',
      check: { kind: 'costingStatusRecorded', carried: true },
      assumption: 'R6-Q29',
    },
    {
      // Not an F1-named item — same generalizable rule as prior gates' extra
      // rows (sg01-constraints, sg02-commercial, sg03-decision).
      id: 'sg05-decision',
      label: 'Development decision recorded with evidence or conditions',
      tier: 'Mandatory',
      source: 'b3',
      check: { kind: 'gateCheckDone', gate: '05', check: 'Development decision recorded with evidence or conditions' },
    },
    // NPD Front-End Roadmap (v2 workbook, 2026-07-24, expert-authored, treated
    // as confirmed): "Formula work HELD until Steps 1-3 are signed off"
    // (cell A4). The Roadmap's own "Sign-off gate" column (F6:F9) gives Step 1
    // SG02, Step 2 SG03, Step 3 SG03->SG05 and Step 4 SG05 / SG08 — so only
    // Steps 3 and 4 are signed off AT Gate 5. Steps 1 and 2 are already
    // enforced at their own earlier gates (the Needs page's closing signature
    // at SG02, sg03-npd-competitor-content), and gates open strictly in order, so
    // repeating them here would be redundant (2026-10-19, project owner).
    {
      id: 'sg05-npd-target-product-content',
      label: 'Target Product Profile recorded',
      tier: 'Mandatory',
      source: 'npd-roadmap',
      // Same registerColumnFilled reasoning as sg03-npd-target-product-progress
      // above — targetProductProfile's fixed rows always exist, so `target`
      // (blank until answered) is the real signal, not registerHasRows.
      check: { kind: 'registerColumnFilled', register: 'targetProductProfile', column: 'target' },
    },
    {
      id: 'sg05-npd-evidence-plan',
      label: 'Prospective evidence plan recorded (agree before formula lock)',
      tier: 'Mandatory',
      source: 'npd-roadmap',
      check: { kind: 'registerHasRows', register: 'evidencePlanProspective' },
    },
    {
      // Round 5 question 28(a): "Record the proposed evidence basis required at Gate 3 and confirm the plan before Gate 5." A planning decision, so a person
      // confirms it per claim; a claim-free product has nothing to confirm. [ASSUMPTION: R6-Q36]
      id: 'sg05-evidence-plan-confirmed',
      label: 'Evidence plan confirmed for every proposed claim',
      tier: 'Mandatory',
      check: {
        kind: 'anyOf',
        checks: [
          { kind: 'noClaimsDeclared' },
          { kind: 'registerRowsComplete', register: 'claimEvidenceTraceability', columns: ['evidencePlanConfirmedBy'], when: { column: 'claimScope', notIn: ['Excluded — rejected concept'] } },
        ],
      },
      nonVacuousBecause: 'A product that declares it proposes no claims has no plan to confirm; otherwise every in-scope claim row needs its confirmation.',
      assumption: 'R6-Q36',
    },
    {
      // Added 2026-07-28 (see the note above GATE_READINESS).
      id: 'sg05-signoff',
      label: 'Prepared, reviewed and approved sign-off',
      tier: 'Mandatory',
      check: { kind: 'gateSignedOff' },
    },
  ],
  // Gate 6 wired 2026-07-26 (previously 0 of 5 Mandatory items enforced — the
  // gate could be passed with no packaging evidence at all). Same method as
  // Gates 1-5: the Key Gate Check row is the primary signal (it already has a
  // confirmed done/Y-N-NA + justified-NA rule), paired with a minimum-bar
  // "has this actually been touched" guard on the underlying register/checklist.
  // No new cardinality rules invented.
  SG06: [
    {
      // Merged 2026-07-27 (user-requested) from sg06-pack-spec +
      // sg06-pack-spec-detail.
      id: 'sg06-pack-spec',
      label: 'Proposed pack specification',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '06', check: 'Packaging format and component requirements selected' },
          { kind: 'registerHasRows', register: 'packagingSpecsArtwork' },
        ],
      },
    },
    {
      // Infant & Baby Safety pathway (Round 4 question 1, 2026-08-29). Compartment
      // 3 at Gate 7 is "the FINAL COMPONENT of a broader pathway spanning multiple
      // gates — not the entire pathway by itself"; this is that pathway's Gate 6
      // component. Conditional on the same `infantContact` trigger as the Gate 7
      // compartment, so it appears only for a product with infant use — and blocks
      // when it does, which is the point of capturing it this early.
      id: 'sg06-infant-packaging',
      label: 'Infant & Baby Safety — packaging and instructions',
      tier: 'Conditional',
      trigger: 'infantContact',
      source: 'f-series',
      check: { kind: 'requirementSectionDispositioned', section: 'infantPackaging' },
    },
    {
      // Merged 2026-07-27 (user-requested) from sg06-compatibility +
      // sg06-compatibility-detail. The Key Gate Check's own wording bundles
      // "pack compatibility triggers".
      id: 'sg06-compatibility',
      label: 'Packaging compatibility requirements',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '06', check: 'Artwork/label needs and pack compatibility triggers identified' },
          // registerRowsComplete, not registerColumnFilled: an empty register
          // must not vacuously satisfy this (found 2026-07-28 — the register
          // had 0 rows and this still showed satisfied).
          { kind: 'registerRowsComplete', register: 'packagingSpecsArtwork', columns: ['compatibilityEvidence'] },
        ],
      },
    },
    {
      // Merged 2026-07-27 (user-requested) from sg06-artwork +
      // sg06-artwork-version. Shares the Key Gate Check used by
      // sg06-compatibility above ("Artwork/label needs …") — not repeated
      // here as a 3rd sub-check to avoid over-counting the same row twice
      // across two merged items; the artwork trigger checklist + the
      // per-component artwork version are this item's own distinct signals.
      id: 'sg06-artwork',
      label: 'Label and artwork requirements',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'checklistHasSelection', section: 'artworkTriggers' },
          // registerRowsComplete (see sg06-compatibility note above).
          { kind: 'registerRowsComplete', register: 'packagingSpecsArtwork', columns: ['artworkVersion'] },
        ],
      },
    },
    {
      // Merged 2026-07-27 (user-requested) from sg06-supplier +
      // sg06-supplier-detail.
      id: 'sg06-supplier',
      label: 'Component supplier status',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '06', check: 'Packaging cost, lead time and supplier approval requirements entered' },
          // registerRowsComplete (see sg06-compatibility note above).
          { kind: 'registerRowsComplete', register: 'packagingSpecsArtwork', columns: ['supplier'] },
        ],
      },
    },
    {
      id: 'sg06-market-pack',
      label: 'Market-specific pack requirements',
      tier: 'Conditional',
      // A2 gave the trigger in 2026-08; it had none, so the item never blocked
      // (SME rule audit D, 2026-10-04). The requirements live on the Regulatory
      // market profile, and the evidence is the Gate 6 artwork/label row rather
      // than the packaging-format checklist this read before — both choices ours
      // [ASSUMPTION: R5-Q51].
      trigger: 'marketPackRequirements',
      // Round 5 question 30: Gate 6 closes the IDENTIFICATION and assignment of each market's pack requirements on the project checklist (not compliance).
      check: {
        kind: 'allOf',
        // The Key Gate Check row goes LAST: it is where Regulatory acknowledges a generated "not applicable" (acknowledgementHome follows the last part).
        checks: [
          { kind: 'marketPackIdentified' },
          { kind: 'gateCheckDone', gate: '06', check: 'Artwork/label needs and pack compatibility triggers identified' },
        ],
      },
      assumption: 'R6-Q38',
    },
    {
      id: 'sg06-evidence-link',
      label: 'Link to controlled packaging evidence',
      tier: 'Mandatory',
      // registerRowsComplete, not registerColumnFilled: an empty register must
      // not vacuously satisfy this (found 2026-07-28 — user reported this item
      // showing satisfied with 0 rows in packagingSpecsArtwork).
      check: { kind: 'registerRowsComplete', register: 'packagingSpecsArtwork', columns: ['specLink'] },
    },
    {
      // Added 2026-07-28 (see the note above GATE_READINESS).
      id: 'sg06-signoff',
      label: 'Prepared, reviewed and approved sign-off',
      tier: 'Mandatory',
      check: { kind: 'gateSignedOff' },
    },
  ],
  // Gate 7 is a safety-critical hard block.
  // Gate 7 wired 2026-07-26. Earlier judged "needs an SME threshold first"; that
  // was too cautious — the workbook already ships the exact surface for it in
  // `formulationSafetyFinalSignOff` (mode:'fixed', 10 seeded safety questions:
  // Formula identity locked, Toxicology / safety assessment, Pregnancy /
  // breastfeeding, Baby-contact / nipple-use, Preservation / microbiology,
  // Impurities / heavy metals, Fragrance / allergen, Stability / compatibility,
  // Label warnings / directions, Final safety release) plus a per-ingredient
  // `formulationSafetyMatrix`. Because that register is `fixed` with 10 seeded
  // rows it can never be vacuously satisfied.
  // Order below (2026-07-28) matches the exact sequence the SME provided for
  // Gate 7's "What's blocking" panel — the 10 named items first (untagged, no
  // `source`, so `gateReadinessChecklist` groups them together and in this
  // order), then the dev-added extras below a divider (each now carries a
  // `source` so it never interleaves with the SME's own list).
  SG07: [
    {
      // Rule D4. "Gate 7 final safety approval must use the completed evidence status." Both legs: nothing left undispositioned, AND nothing still resting on a conditional acceptance — a conditional acceptance has an open controlled action by definition, so it is not a COMPLETED evidence status. Unlike Gate 4 this does not clear with Proceed with Conditions. The second half is CONFIRMED by Round 4 question 31(d), 2026-08-24: "A conditionally accepted material included in the final formula must be fully closed before Gate 7 final safety approval."
      //
      // Question 31(f) narrowed the SCOPE, which is the half we had got wrong: we
      // applied the Gate 4 reading ("applicable" = every row in the register) at
      // all four gates, for consistency. The answer, built 2026-08-29: at Gates 7,
      // 10 and 11 the formula exists, so "the hard block applies to materials
      // ACTUALLY PRESENT in the current formula. Materials formally dispositioned
      // as not used should not block those gates." The counter-argument we put
      // ourselves — quoting D4's own "must not RELY on" — is the one that was
      // accepted. The out-of-formula remainder is the Supporting item below.
      id: 'sg07-rm-evidence-complete',
      label: 'Raw-material evidence review complete for every material in the formula',
      tier: 'Mandatory',
      source: 'f-series',
      nonVacuousBecause:
        'scoped to the current formula (question 31(f)), so the Supplier & RM Evidence row count proves nothing here; ' +
        'the engine returns unsatisfied outright when the BOM is empty.',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'rmEvidenceDispositioned', scope: 'formula' },
          { kind: 'rmEvidenceNoneConditional', scope: 'formula' },
        ],
      },
    },
    {
      // Question 31(f)'s other half: "An incomplete non-formula candidate may
      // produce a warning but should not block release where the product does not
      // rely on it." Supporting, so it never blocks — the whole point is that it
      // is visible without being an obstacle.
      id: 'sg07-rm-evidence-non-formula',
      label: 'Candidate materials not used in the formula are also resolved',
      tier: 'Supporting',
      source: 'f-series',
      check: { kind: 'rmEvidenceNonFormulaResolved' },
    },
    {
      id: 'sg07-final-safety',
      label: 'Final formulation safety review completed',
      tier: 'Mandatory',
      // Every one of the 10 Final Safety Sign-off questions must be Completed —
      // except the pregnancy / breastfeeding question, which a product with no
      // maternal target user records as N/A with a rationale (Round 3 E1,
      // 2026-10-04 fix: it used to be required of every product).
      check: { kind: 'finalSafetySignOffComplete' },
    },
    {
      // Rule C3 (SME rule audit B15, 2026-10-04): "Whenever a Formula BOM is
      // entered, MBc360 automatically compares ingredients against [the lists] …
      // and immediately flags potential issues for review." The comparison ran
      // (`bomWatchMatches`) but only coloured the BOM screen — nothing tied the
      // flag to the screen a reviewer closes, so a register still reading "No
      // formula match recorded" passed beside a formula that matched it. F3 says
      // automatic matches are screening flags that "do not replace qualified
      // review", so the app does not write the verdict; it requires that a person
      // has moved the matched row off its untouched status. What counts as taking
      // a flag up is settled as SW-47.
      id: 'sg07-bom-matches-prohibited',
      label: 'Every automatic Formula BOM match is taken up on the Prohibited Ingredient Watch-list',
      tier: 'Mandatory',
      source: 'f-series',
      nonVacuousBecause: 'the check walks Formula BOM lines, and `bomHasLines` at Gate 5 has already required a formula',
      check: { kind: 'bomMatchesTakenUp', list: 'prohibited' },
    },
    {
      // The maternal half of the same rule — only meaningful where the maternal
      // caution list applies at all.
      id: 'sg07-bom-matches-pb',
      label: 'Every automatic Formula BOM match is taken up on the Pregnancy/Breastfeeding Caution list',
      tier: 'Conditional',
      trigger: 'skincareForTwo',
      source: 'f-series',
      nonVacuousBecause: 'the check walks Formula BOM lines, and `bomHasLines` at Gate 5 has already required a formula',
      check: { kind: 'bomMatchesTakenUp', list: 'pbCaution' },
    },
    {
      id: 'sg07-prohibited-closed',
      label: 'Prohibited ingredient screen closed (no "REVIEW", "Needs … Review" or "Prohibited - remove" rows)',
      tier: 'Mandatory',
      // Auto-evaluated hard block: the headline C7 example (Gate 07 side).
      // "Needs Safety Review" added 2026-10-04 (SME rule audit B18): question
      // 32(a) names it as one of the three flagged statuses, and Gate 7 "must
      // formally close" every one (question 6) — it was the only flagged value
      // that could reach Gate 7 open. The disposition leg carries B16's hard
      // block to the gate that closes the screen.
      check: {
        kind: 'allOf',
        checks: [
          {
            kind: 'registerNoBadRows',
            register: 'prohibitedIngredients',
            column: 'productStatus',
            badValues: ['REVIEW - possible formula match', 'Prohibited - remove', 'Needs Safety Review', 'Needs Regulatory Review'],
          },
          { kind: 'registerNoBadRows', register: 'prohibitedIngredients', column: 'gate4Disposition', badValues: [GATE4_DISPOSITION_PROHIBITED] },
          // Round 5 question 4: Gate 7 closes the issues for the FINAL formula, so a conclusion reached on a different match is not closed.
          { kind: 'registerNoBadRows', register: 'prohibitedIngredients', column: 'reassessmentNeeded', badValues: ['Yes'] },
        ],
      },
    },
    {
      // Round 4 question 5 (2026-08-24), option (b), built 2026-08-29: Gate 7 needs
      // a GENERAL restricted-and-caution ingredient assessment for **every**
      // product, with the maternal and infant screens as additional conditional
      // layers on top. All three layers now exist here, in the answer's own order:
      //
      //   general prohibited/restricted/caution → Mandatory, all products
      //     — `sg07-prohibited-closed` (the prohibited/restricted half, already
      //       Mandatory and unconditional) plus THIS item (the caution half, which
      //       had no home at all: every caution row in the app belonged to the
      //       maternal register)
      //   maternal caution   → `sg07-maternal-caution`, Conditional skincareForTwo
      //   infant/baby safety → `sg07-infant-safety`, Conditional infantContact
      //
      // "Both maternal and infant pathways apply where both intended-use contexts
      // are selected" needs no special handling: they are two independent items
      // with two independent triggers.
      //
      // Two legs. The Key Gate Check is the record that somebody LOOKED — without
      // it an empty register would read as a pass, and a product with no restricted
      // ingredient is exactly the common case. The register leg then requires every
      // finding recorded there to be closed.
      id: 'sg07-general-caution',
      label: 'General restricted and caution ingredient assessment closed',
      tier: 'Mandatory',
      source: 'f-series',
      nonVacuousBecause:
        'the register is legitimately empty when the formula contains nothing restricted, so it carries no registerHasRows guard; ' +
        'the Key Gate Check leg of the same allOf is what stops an unscreened project passing.',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '07', check: 'General restricted and caution ingredient assessment completed', strict: true, needsEvidence: true },
          // Round 5 question 16: one leg for what the rows must say at the final formula — a blank outcome blocks, "Restricted - reformulate" blocks until
          // corrected, "Within limit" carries its exposure, markets and evidence, and an unresolved review stays blocking unless a qualified reviewer
          // accepted it as a non-critical residual action. [ASSUMPTION: R6-Q22]
          { kind: 'generalCautionScreened', gate: 'SG07' },
          // ...and every formula ingredient the company's approved current list names has a row, so a restricted one cannot slip past unlisted.
          { kind: 'restrictedCautionTakenUp' },
        ],
      },
    },
    {
      // Layer 2 of question 5: the maternal caution assessment, "an additional
      // conditional layer when Pregnancy, Breastfeeding or Postpartum is selected".
      // Renamed from `sg07-caution-closed` on 2026-08-29 — the old id and label
      // claimed the general assessment this register never was, which is what made
      // the general layer look present when it was absent.
      id: 'sg07-maternal-caution',
      label: 'Maternal (pregnancy / breastfeeding) caution assessment closed',
      tier: 'Conditional',
      trigger: 'skincareForTwo',
      // Corrected 2026-08-07 (SME Round 3, Response2 E1). This was Mandatory
      // and UNCONDITIONAL, on the reading that the Gate 7 appendix item
      // carries no qualifier (unlike sg04-pb-screen) — the open question in
      // F1_Per_Gate_Open_Questions.md was answered the other way: "the
      // pregnancy/breastfeeding assessment at Gate 7 should not be
      // unconditional for every project. It is mandatory when Pregnancy,
      // Breastfeeding or Postpartum is selected." Because `pbCautionLimits` is
      // `mode: 'fixed'` and seeds all 12 rows at 'Not assessed' (a badValue),
      // the old tiering hard-blocked Gate 7 on EVERY project — a plain
      // general-adult product had to walk the whole maternal caution register
      // to pass. Now Conditional on the same trigger as Gate 4's screen, and
      // it still hard-blocks once that trigger is active. Every row must be
      // resolved to "Not present" or "Within limit - evidence linked".
      // STILL TO DO from the same answer (needs Round-2 A2 content first):
      // infant-only products should route to the Infant/Baby Safety pathway
      // instead, and a general product should record N/A with a rationale —
      // today the `sg07-screen-check` Key Gate Check row is the only N/A route.
      check: {
        kind: 'allOf',
        checks: [
          {
            kind: 'registerNoBadRows',
            register: 'pbCautionLimits',
            column: 'productStatus',
            badValues: [
              'Not assessed',
              // The system now sets this when the Formula BOM matches a caution row (Round 5 question 4(a)).
              'REVIEW - possible formula match',
              'Exceeds limit - reformulate',
              'Needs Safety Review',
              'Needs Regulatory Review',
            ],
          },
          // B16's "Prohibited — remove" disposition, closed at Gate 7 too.
          { kind: 'registerNoBadRows', register: 'pbCautionLimits', column: 'gate4Disposition', badValues: [GATE4_DISPOSITION_PROHIBITED] },
          { kind: 'registerNoBadRows', register: 'pbCautionLimits', column: 'reassessmentNeeded', badValues: ['Yes'] },
        ],
      },
    },
    {
      id: 'sg07-exposure',
      label: 'Exposure and intended-use assessment',
      tier: 'Mandatory',
      // registerRowsComplete, not registerColumnFilled: sg07-matrix-rows'
      // registerHasRows only guards the GATE overall, not this item's own
      // satisfied flag (found 2026-07-28 — same class as the Gate 06 fix).
      check: { kind: 'registerRowsComplete', register: 'formulationSafetyMatrix', columns: ['exposureRationale'] },
    },
    {
      id: 'sg07-allergen',
      label: 'Allergen and impurity review',
      tier: 'Mandatory',
      // registerRowsComplete (not two registerColumnFilled items) because it is
      // one review covering both columns, and this kind is non-vacuous by design.
      check: { kind: 'registerRowsComplete', register: 'formulationSafetyMatrix', columns: ['allergenIfra', 'impurityProof'] },
    },
    {
      id: 'sg07-maternal-infant',
      label: 'Maternal and infant-contact assessment (when Skincare for Two is triggered)',
      tier: 'Conditional',
      // Auto-evaluated: reuses the existing C1 maternal/infant completion logic.
      check: { kind: 'skincareForTwo' },
      trigger: 'skincareForTwo',
    },
    {
      id: 'sg07-conclusion',
      label: 'Safety conclusion and identified limitations',
      tier: 'Mandatory',
      // registerRowsComplete (see sg07-exposure note above).
      check: { kind: 'registerRowsComplete', register: 'formulationSafetyMatrix', columns: ['safetyDecision'], blankValues: ['Not Started', 'Needs Review'] },
    },
    {
      id: 'sg07-reviewer',
      label: 'Required safety reviewer approval',
      tier: 'Mandatory',
      // Answers the other open question ("a separate GATE-level sign-off, or is
      // the phase-level Prepared/Reviewed/Approved block enough?"): the workbook
      // already provides a gate-level one — Final Safety Sign-off carries `owner`
      // and `decisionDate` per question — so that is used rather than reusing the
      // phase block, and the phase-level sign-off stays a separate B3 condition.
      //
      // Superseded 2026-10-04 (SME rule audit B12): that register's `owner` cells
      // are seeded, read-only function names, so the item was satisfied by typing
      // ten dates — nobody was named and nobody approved anything. Round 4
      // question 29(4) has since said who approves a safety decision at Gate 7:
      // "Safety decision reviewed/approved by Safety/Scientific Review", enforced
      // on the Gate 7 sign-off at the approver's step (`INDEPENDENT_FUNCTION_BY_GATE`).
      // So this reads that sign-off. It deliberately shares `sg07-signoff`'s
      // check, the same way `sg07-no-critical` shares `sg07-final-safety`'s.
      check: { kind: 'gateSignedOff' },
    },
    {
      // E1 answered this one against us: "Please add a distinct safety-finding
      // control rather than relying solely on the Final Safety Sign-off." It used
      // to share sg07-final-safety's check, on the reasoning that no separate
      // critical-finding field existed anywhere — true at the time, and the comment
      // said a distinct field would be "a config addition, not a rule change". The
      // team asked for the addition, so here it is, reading its own register.
      // ✅ Round 4 question 33 (2026-08-24) graded what was one binary check.
      // Split into two items because they differ in severity, exactly like the two
      // Next Actions items and the two raw-material ones: this one cannot be
      // cleared by any decision, the next one can.
      id: 'sg07-no-critical',
      label: 'No unresolved critical or high safety finding',
      tier: 'Mandatory',
      check: { kind: 'noOpenCriticalSafetyFinding' },
    },
    {
      // Question 33's middle band: "A Medium finding may permit Proceed with
      // Conditions where formally accepted and controlled." `clearedByConditions`
      // is that mechanism — the same one D4 uses for a conditionally accepted
      // material and F9 for an open change control — so recording the decision IS
      // the formal acceptance, with no separate step invented.
      //
      // A Low finding blocks nothing, but `warningSafetyFindings()` surfaces it, so
      // it is not silently dropped: "A finding assessed as non-critical must still
      // be appropriately dispositioned."
      id: 'sg07-medium-findings',
      label: 'No open medium safety finding',
      tier: 'Mandatory',
      source: 'f-series',
      clearedByConditions: true,
      check: { kind: 'noOpenMediumSafetyFinding' },
    },
    {
      // Added 2026-07-28 — the SME's own Gate 7 list names this as a DISTINCT
      // 10th item, separate from "Required safety reviewer approval" above.
      // Still distinct from its two neighbours, which is why it is its own item:
      // sg07-reviewer reads the separate Final Safety Sign-off register, and the
      // Phase 3 SignOffBlock is per-PHASE rather than per-gate.
      //
      // What it reads changed on 2026-08-29. Until then it checked the Gate 07
      // Phase Gate Flow row's Owner + Evidence link — the reading Round 3 D1
      // rejected ("Owner + Evidence link is not equivalent to Prepared, Reviewed
      // and Approved sign-off"). It now reads the three real signatures
      // (`gateSignedOff` -> `unsignedGateLanes`), each carrying an authenticated
      // user, role, timestamp, decision, evidence snapshot and comment. Not
      // vacuous: a gate starts with no sign-off rows at all, and an absent row
      // counts as unsigned.
      id: 'sg07-signoff',
      label: 'Prepared, reviewed and approved sign-off',
      tier: 'Mandatory',
      check: { kind: 'gateSignedOff' },
    },
    {
      id: 'sg07-matrix-rows',
      label: 'Formulation safety matrix — every formula ingredient assessed',
      tier: 'Mandatory',
      source: 'f-series',
      // Not an F1-named item. Guards the three per-column matrix checks above:
      // `.every()` over an empty register is vacuously true, so the row-count
      // check has to be Mandatory too.
      //
      // The GUARD was ours and needed no confirmation — an empty register must not
      // satisfy a check. What did need it was the cardinality this implies: that
      // the matrix must carry a row for EVERY formula ingredient. CONFIRMED by
      // Round 4 question 23(b), 2026-08-24: "At Gate 7, every ingredient in the
      // final formula must have a safety disposition… Every formula line must show
      // it has been covered and linked to the relevant assessment."
      //
      // With a proportionality rule a row-count check cannot express: "low-risk
      // excipients do not each need a lengthy monograph", and coverage may be shown
      // four ways. Built 2026-08-29 as `safetyMatrixCoversFormula` below, which is
      // the real cardinality check — this item keeps the row-count guard because
      // the three per-column matrix checks above still need a non-vacuous partner.
      check: { kind: 'registerHasRows', register: 'formulationSafetyMatrix' },
    },
    {
      // Round 4 question 23(b), built 2026-08-29. The row-count guard above says
      // the matrix is not empty; this says it covers the FORMULA — "every formula
      // line must show it has been covered and linked to the relevant assessment".
      //
      // Proportionality lives in the four coverage routes, not in an exemption: a
      // low-risk excipient is covered by naming a group or class assessment, or an
      // accepted regulatory conclusion, and the line still shows it was covered.
      // That is what lets this be a flat "every line" rule without demanding a
      // monograph per excipient.
      //
      // NOT covered, and disclosed rather than implied: "relevant mixture
      // components, impurities and residuals must also be assessed where required".
      // The matrix is one row per BOM line, and a mixture's components are not BOM
      // lines — there is nowhere to record them, and inventing that structure is a
      // larger change than this answer describes.
      id: 'sg07-matrix-coverage',
      label: 'Every formula line covered by a safety assessment',
      tier: 'Mandatory',
      source: 'f-series',
      nonVacuousBecause:
        'reads the BOM, not a register, so registerHasRows says nothing about it; ' +
        'the engine returns unsatisfied outright when the formula has no lines.',
      coverageNote:
        'the app checks that every line of the current formula has a matrix row naming one of the four coverage routes, with a reference where the route points elsewhere. ' +
        'It does NOT yet check the answer\'s last sentence — that relevant mixture components, impurities and residuals are assessed too — because a mixture\'s components are not formula lines and have nowhere to be recorded.',
      check: { kind: 'safetyMatrixCoversFormula' },
    },
    {
      id: 'sg07-safety-questions',
      label: 'Safety/tolerance questions defined and vulnerable-user risks reviewed',
      tier: 'Mandatory',
      source: 'b3',
      // Not an F1-named item — already mandatory-in-effect via B3, same pattern
      // as sg01-constraints.
      check: { kind: 'gateCheckDone', gate: '07', check: 'Safety/tolerance questions defined and vulnerable-user risks reviewed' },
    },
    {
      id: 'sg07-restrictions-linked',
      label: 'Restrictions, conditions and safety evidence linked',
      tier: 'Mandatory',
      source: 'b3',
      // Not an F1-named item (not in the SME's 10-item Gate 7 list either) —
      // tagged 2026-07-28 so it groups with the other extras instead of
      // interleaving with the SME list above.
      //
      // Relabelled from 'dev-decision' to 'b3' on 2026-08-11: this reads one of
      // the workbook's own Gate 7 Key Gate Check rows, exactly like
      // `sg07-safety-questions` two entries above, so B3(b) already makes it
      // mandatory before the phase can close. Same shape, same rule — the two
      // had different provenance labels for no reason.
      check: { kind: 'gateCheckDone', gate: '07', check: 'Restrictions, conditions and safety evidence linked' },
    },
    {
      // E1: "Infant-only products should trigger the Infant/Baby Safety pathway
      // instead." Built 2026-08-12 — NOT from new content, but by requiring the
      // workbook's own Compartment 3 for the projects it is plainly about. It was
      // reachable before only via skincareForTwoIncompleteSections, i.e. only when a
      // MATERNAL user was selected, so an infant-only product completed nothing at
      // Gate 7 at all.
      //
      // This did NOT close Round-2 A2: the team's own pathway might cover more than
      // these eight rows, and until they sent it we were enforcing the workbook's
      // version rather than theirs.
      //
      // Round 4 question 1 (2026-08-24) answers it: "Retain Compartment 3 as the
      // core Gate 7 Infant & Baby Safety assessment… Existing controls INF-01 to
      // INF-08 remain appropriate." So this item is right, and the hard block is
      // confirmed in their own words: "Gate 7 must hard-block if the Infant 0+
      // pathway is triggered and this assessment is incomplete."
      //
      // Compartment 3 is "the FINAL COMPONENT of a broader pathway spanning multiple
      // gates — not the entire pathway by itself", and the other six components
      // were built on 2026-08-29: `sg02-infant-context` · `sg04-infant-suitability`
      // · `sg05-infant-formula` · `sg06-infant-packaging` · `sg08-infant-testing` ·
      // `sg10-infant-pif`, each on the same `infantContact` trigger as this item.
      // Until then an infant project was screened at Gate 7 and nowhere earlier.
      //
      // This item is deliberately the ONE that kept `requirementSectionComplete`:
      // every INF-01..08 row is an obligation the answer states without a
      // qualifier, so unlike the six new sections it has no N/A route.
      id: 'sg07-infant-safety',
      label: 'Infant / baby-contact safety compartment completed (INF-01 to INF-08)',
      tier: 'Conditional',
      trigger: 'infantContact',
      check: { kind: 'requirementSectionComplete', section: 'infantSafety' },
    },
    {
      // Not an F1-named item — same generalizable rule as sg01-constraints:
      // B3(b) already confirms EVERY Key Gate Check row is mandatory before
      // its phase can close; this is the third of Gate 7's three rows and
      // was missed when Gate 7 was first wired (2026-07-26 completeness
      // pass). `sg07-maternal-infant` above is a DIFFERENT, Conditional item
      // (the C1 Skincare-for-Two auto-check) — it does not substitute for
      // this Key Gate Check row being confirmed done/justified.
      id: 'sg07-screen-check',
      label: 'Pregnancy/breastfeeding and baby-contact screen completed where triggered',
      tier: 'Mandatory',
      source: 'b3',
      // This row is E1's fourth line in practice — "General products should record
      // N/A with rationale where neither pathway applies" — which is why it stays
      // Mandatory and unconditional: the N/A itself is the required record, so
      // auto-passing it would remove the very statement E1 asks for.
      //
      // What was missing (2026-08-12, project owner): the row's own wording is
      // "where triggered", the app can evaluate that trigger, and NA was accepted
      // regardless. So on a project with Pregnancy selected, this row could be
      // dismissed as not applicable while `sg07-maternal-infant` blocked the same
      // gate for the opposite reason. Now an active trigger requires done+Y.
      check: {
        kind: 'gateCheckDone',
        gate: '07',
        check: 'Pregnancy/breastfeeding and baby-contact screen completed where triggered',
      // Both triggers, because the row's own label covers BOTH subjects —
      // "Pregnancy/breastfeeding AND baby-contact". An infant-only project could
      // previously dismiss it as not applicable, which is exactly the product for
      // which baby contact is the whole point.
        naInvalidWhenTrigger: ['skincareForTwo', 'infantContact'],
      },
    },
    {
      id: 'sg07-bom-reconciled',
      label: 'Formula BOM reconciled to a controlled Cosmetri formula (no "Draft - Not Reconciled" lines)',
      tier: 'Mandatory',
      source: 'f-series',
      // F14: manual composition must be reconciled before Gate 7 final safety.
      // Not in the SME's 10-item Gate 7 list — tagged 2026-07-28 (see note on
      // sg07-restrictions-linked above).
      //
      // Relabelled from 'dev-decision' to 'f-series' on 2026-08-11: F14 IS a
      // confirmed SME answer (2026-07-21), so the panel was calling a confirmed
      // rule "not SME-confirmed". The old enum simply had no value for
      // "confirmed elsewhere, just not in the F1 appendix".
      check: { kind: 'bomReconciled' },
    },
  ],
  // Gate 8 wired 2026-07-26. `evidenceTestProtocol` (gate '08') carries
  // testMethod / acceptanceLimit / reportLink per test, and the existing
  // sg08-npd-evidence-protocol (registerHasRows on the same register) is the
  // non-vacuous guard for the three per-column checks below.
  SG08: [
    {
      id: 'sg08-plan',
      label: 'Testing plan',
      tier: 'Mandatory',
      check: { kind: 'gateCheckDone', gate: '08', check: 'Testing families selected and methods/protocols referenced' },
    },
    {
      // Infant & Baby Safety pathway (Round 4 question 1, 2026-08-29). Compartment
      // 3 at Gate 7 is "the FINAL COMPONENT of a broader pathway spanning multiple
      // gates — not the entire pathway by itself"; this is that pathway's Gates 8-9
      // component. Conditional on the same `infantContact` trigger as the Gate 7
      // compartment, so it appears only for a product with infant use — and blocks
      // when it does, which is the point of capturing it this early.
      id: 'sg08-infant-testing',
      label: 'Infant & Baby Safety — testing triggered by use context and risk',
      tier: 'Conditional',
      trigger: 'infantContact',
      source: 'f-series',
      check: { kind: 'requirementSectionDispositioned', section: 'infantTesting', gate: '08' },
    },
    {
      id: 'sg08-methods',
      label: 'Test methods or method references',
      tier: 'Mandatory',
      // registerRowsComplete, not registerColumnFilled: sg08-npd-evidence-
      // protocol's registerHasRows only guards the GATE overall, not this
      // item's own satisfied flag (found 2026-07-28 — same class as the
      // Gate 06 fix).
      check: { kind: 'registerRowsComplete', register: 'evidenceTestProtocol', columns: ['testMethod'] },
    },
    {
      // Merged 2026-07-27 (user-requested) from sg08-acceptance +
      // sg08-acceptance-detail.
      id: 'sg08-acceptance',
      label: 'Acceptance criteria',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '08', check: 'Acceptance criteria, results and CAPA pathway defined' },
          // registerRowsComplete (see sg08-methods note above).
          { kind: 'registerRowsComplete', register: 'evidenceTestProtocol', columns: ['acceptanceLimit'] },
        ],
      },
    },
    {
      id: 'sg08-required-tests',
      label: 'Required safety, efficacy, preservative, QC and performance testing identified',
      tier: 'Mandatory',
      check: { kind: 'checklistHasSelection', section: 'testingFamilies' },
    },
    {
      id: 'sg08-human-study',
      label: 'Human-study approval workflow completed before participant recruitment, where applicable',
      tier: 'Conditional',
      // Trigger wired 2026-08-09. A3 requires the approval workflow "before any
      // study involving human participants", so the signal has to catch the
      // INTENT to run one — studyApprovals appear only once approvals are being
      // recorded, which is already too late.
      //
      // ✅ Round 4 question 9 (2026-08-24) kept that reasoning and added the field
      // we offered as the alternative, now built: "Human-participant study planned?
      // → Yes / No / Undecided". A started Study Protocol still counts and is
      // checked first, so it remains one input rather than the whole trigger, and
      // **Undecided prevents Gate 8 from closing** — it resolves to `notAssessed`,
      // and a Conditional item with an unassessed trigger blocks.
      trigger: 'humanStudyPlanned',
      // Phase 3's humanStudy requirement section is tagged gate '08' and has an
      // "Approval trail" row — the C2 study-approval workflow's own checkpoint.
      //
      // Widened 2026-10-04 (SME rule audit D): question 9 says that where a study
      // is planned "the dedicated study approval workflow becomes mandatory" and
      // "participant information, consent, privacy and data-management
      // requirements must be complete". The item read only the requirement row
      // that NAMES the workflow; it now also reads the workflow itself and the
      // consent and recruitment log row.
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'studyApprovalsComplete' },
          { kind: 'requirementDone', section: 'humanStudy', requirement: 'Consent and recruitment log' },
          { kind: 'requirementDone', section: 'humanStudy', requirement: 'Approval trail' },
        ],
      },
    },
    {
      // Merged 2026-07-27 (user-requested) from sg08-reports +
      // sg08-reports-detail.
      id: 'sg08-reports',
      label: 'Test reports or controlled actions for tests still in progress',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '08', check: 'Validation report linked or placeholder/action used' },
          // registerRowsComplete (see sg08-methods note above).
          { kind: 'registerRowsComplete', register: 'evidenceTestProtocol', columns: ['reportLink'] },
        ],
      },
    },
    // NPD Front-End Roadmap (v2 workbook, 2026-07-24): Step 4's detailed test
    // protocol ("complete once prototype exists — Gate 8"), distinct from
    // sg08-human-study above (a different, existing workflow).
    {
      id: 'sg08-npd-evidence-protocol',
      label: 'Detailed test protocol recorded',
      tier: 'Mandatory',
      source: 'npd-roadmap',
      check: { kind: 'registerHasRows', register: 'evidenceTestProtocol' },
    },
    {
      // Round 5 question 28(a): "Gate 8 records what was actually demonstrated." Per claim; may differ from the plan. [ASSUMPTION: R6-Q36]
      id: 'sg08-evidence-demonstrated',
      label: 'What was actually demonstrated is recorded for every proposed claim',
      tier: 'Mandatory',
      check: {
        kind: 'anyOf',
        checks: [
          { kind: 'noClaimsDeclared' },
          { kind: 'registerRowsComplete', register: 'claimEvidenceTraceability', columns: ['evidenceDemonstrated'], when: { column: 'claimScope', notIn: ['Excluded — rejected concept'] } },
        ],
      },
      nonVacuousBecause: 'A product that declares it proposes no claims has nothing demonstrated to record; otherwise every in-scope claim row needs it.',
      assumption: 'R6-Q36',
    },
    {
      // Added 2026-07-28 (see the note above GATE_READINESS).
      id: 'sg08-signoff',
      label: 'Prepared, reviewed and approved sign-off',
      tier: 'Mandatory',
      check: { kind: 'gateSignedOff' },
    },
  ],
  // Gate 9 wired 2026-07-26 (previously 0 of 5 Mandatory items enforced). Phase 3
  // has a real requirement section for exactly this gate
  // (PHASE_3.requirementSections 'stabilityRelease', all rows gate '09'), so most
  // items map to a specific requirement row rather than a coarse gate check.
  SG09: [
    {
      // Merged 2026-07-27 (user-requested) from sg09-stability +
      // sg09-stability-detail + sg09-stability-evidence — three signals for
      // one F1 item.
      id: 'sg09-stability',
      label: 'Stability status',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '09', check: 'Stability, preservation/micro and pack compatibility program selected' },
          { kind: 'requirementDone', section: 'stabilityRelease', requirement: 'Stability program selected', strict: true },
          { kind: 'registerHasRows', register: 'stabilityRelease' },
        ],
      },
    },
    {
      // Round 5 question 28(b): the technical stability and compatibility CONCLUSION is Gate 9's, apart from the release authorisation of Gate 11.
      // [ASSUMPTION: R6-Q36]
      id: 'sg09-stability-conclusion',
      label: 'Stability and compatibility conclusion recorded',
      tier: 'Mandatory',
      check: { kind: 'registerRowsComplete', register: 'stabilityRelease', columns: ['stabilityConclusion'], blankValues: ['Not Started', 'Does not meet criteria'] },
    },
    {
      id: 'sg09-pack-compat',
      label: 'Packaging compatibility status',
      tier: 'Mandatory',
      check: { kind: 'requirementDone', section: 'stabilityRelease', requirement: 'Pack compatibility assessed' },
    },
    {
      id: 'sg09-pet',
      label: 'Preservative efficacy status where applicable',
      tier: 'Conditional',
      // Same formula property as sg05-preservative — modelled once, read twice.
      trigger: 'microbiologicallySusceptible',
      check: { kind: 'requirementDone', section: 'stabilityRelease', requirement: 'Preservation / microbiology checks selected', strict: true },
    },
    {
      // Merged 2026-07-27 (user-requested) from sg09-acceptance +
      // sg09-acceptance-detail.
      id: 'sg09-acceptance',
      label: 'Physical, chemical and microbiological acceptance criteria',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '09', check: 'Pilot/scale-up and release criteria assessed' },
          // registerRowsComplete, not registerColumnFilled: sg09-stability's
          // registerHasRows only guards the GATE overall, not this item's own
          // satisfied flag (found 2026-07-28 — same class as the Gate 06 fix).
          { kind: 'registerRowsComplete', register: 'stabilityRelease', columns: ['acceptanceCriteria'] },
        ],
      },
    },
    {
      id: 'sg09-scaleup',
      label: 'Scale-up or pilot status where applicable',
      tier: 'Conditional',
      // Trigger wired 2026-08-24 (Round 4 question 12). Until then this was one of
      // the three Conditional items with no trigger at all, so it could never block
      // however risky the change — the exact "Conditional in name only" gap A3 was
      // meant to close. Fires on a Major formula change, or on the reviewer's own
      // answer; Pending assessment blocks, which is the answer's own instruction.
      trigger: 'scaleUpRiskIdentified',
      coverageNote:
        'triggered by a Major formula change or by the reviewer’s own Yes / Pending answer. ' +
        'The eighteen areas whose change should prompt a scale-up review (manufacturing site, equipment scale, batch size and the rest) are shown beside the reviewer’s question as guidance; they do not trigger it by themselves.',
      // The Key Gate Check above ("Pilot/scale-up") AND the assessment list: Round 5 question 7 made the assessment a list with an entry
      // for each affected area, an empty list incomplete, and a Pending entry a block on Gate 9.
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '09', check: 'Pilot/scale-up and release criteria assessed' },
          { kind: 'scaleUpAssessed' },
        ],
      },
    },
    {
      // Split out of `sg08-infant-testing` 2026-10-09: the five infantTesting rows tagged
      // gate 09 (preservative efficacy, microbiology, stability, packaging compatibility,
      // in-use testing) used to be demanded at Gate 8, before they could be run.
      id: 'sg09-infant-testing',
      label: 'Infant & Baby Safety — stability, microbiology and in-use testing triggered by use context and risk',
      tier: 'Conditional',
      trigger: 'infantContact',
      source: 'f-series',
      check: { kind: 'requirementSectionDispositioned', section: 'infantTesting', gate: '09' },
    },
    {
      id: 'sg09-deviations',
      label: 'Deviations and open risks reviewed',
      tier: 'Mandatory',
      check: { kind: 'gateCheckDone', gate: '09', check: 'Release readiness risks closed or conditionally accepted' },
    },
    {
      id: 'sg09-conclusion',
      label: 'Release-readiness conclusion',
      tier: 'Mandatory',
      check: { kind: 'requirementDone', section: 'stabilityRelease', requirement: 'Release readiness risks closed', strict: true },
    },
    {
      id: 'sg09-retest-pathway',
      label: 'Retest or CAPA pathway defined',
      tier: 'Mandatory',
      source: 'b3',
      // Not an F1-named item — same generalizable rule as sg01-constraints: this
      // requirement row was already mandatory-in-effect via B3 (phase close).
      check: { kind: 'requirementDone', section: 'stabilityRelease', requirement: 'Retest or CAPA pathway defined' },
    },
    {
      // Added 2026-07-28 (see the note above GATE_READINESS).
      id: 'sg09-signoff',
      label: 'Prepared, reviewed and approved sign-off',
      tier: 'Mandatory',
      check: { kind: 'gateSignedOff' },
    },
  ],
  // Gate 10 is a market-specific hard block (requirements repeat per market).
  SG10: [
    {
      // E2 answered the reasoning that kept this `manual`. It was left unenforced
      // because requiring the ASEAN checklist of every project would wrongly block a
      // product not sold in ASEAN — right premise, wrong conclusion. The team's
      // answer is to enforce it PER MARKET: "The absence of a built-in country
      // template should not mean the item is unenforced."
      id: 'sg10-checklist',
      label: 'Regulatory dossier components recorded and done for every market (each component assessed)',
      tier: 'Mandatory',
      source: 'f-series',
      check: { kind: 'marketChecklistRecorded' },
    },
    {
      id: 'sg10-market-pack',
      label: 'Market pack requirements verified on the final artwork / dossier',
      tier: 'Mandatory',
      // See sg11-market-pack: question 30 says "Gate 10 verifies compliant final artwork/dossier"; the SME's Gate 10 list does not name it.
      source: 'dev-decision',
      check: { kind: 'marketPackVerified', stage: 'final' },
      assumption: 'R6-Q38',
    },
    {
      // The other half of E2, split out because it is Conditional and the half above
      // is not — a project selling only outside ASEAN must not be asked for this,
      // and a project selling only inside it needs no per-market rows.
      id: 'sg10-checklist-asean',
      label: 'ASEAN PIF checklist complete',
      tier: 'Conditional',
      trigger: 'aseanMarket',
      source: 'f-series',
      check: { kind: 'aseanChecklistComplete' },
    },
    // sg10-evidence-hierarchy / sg10-regulatory-mapped / sg10-approved-wording:
    // not F1-named items — same generalizable rule as sg01-constraints: B3(b)
    // already confirms every Key Gate Check row is mandatory before its phase
    // can close. Gate 10 had all three of its own rows unwired until this
    // completeness pass (2026-07-26) — the widest such gap found; every other
    // gate had at most one row missing.
    {
      id: 'sg10-evidence-hierarchy',
      label: 'Evidence hierarchy applied and claims wording checked',
      tier: 'Mandatory',
      source: 'b3',
      check: { kind: 'gateCheckDone', gate: '10', check: 'Evidence hierarchy applied and claims wording checked' },
    },
    {
      id: 'sg10-regulatory-mapped',
      label: 'Countries/regulatory pathway matched and PIF/evidence file mapped',
      tier: 'Mandatory',
      source: 'b3',
      check: { kind: 'gateCheckDone', gate: '10', check: 'Countries/regulatory pathway matched and PIF/evidence file mapped' },
    },
    {
      id: 'sg10-approved-wording',
      label: 'Approved wording / limitations recorded',
      tier: 'Mandatory',
      source: 'b3',
      check: { kind: 'gateCheckDone', gate: '10', check: 'Approved wording / limitations recorded' },
    },
    {
      // Rule D4. "Gates 10 and 11 must not rely on unresolved identity-only stubs." Same pairing as Gate 7 — an unresolved stub blocks, and so does a still-open conditional acceptance, since releasing a dossier that rests on one would be relying on unfinished evidence.
      //
      // Scope narrows here exactly as at Gate 7 — Round 4 question 31(f), built
      // 2026-08-29: only materials actually present in the current formula
      // hard-block; an incomplete candidate the product does not contain warns
      // instead. The counter-argument we put ourselves ("a gate arguably does not
      // rely on a material the product does not contain", quoting D4's own "must
      // not RELY on") is the one that was accepted.
      id: 'sg10-rm-evidence-complete',
      label: 'No unresolved raw-material evidence stub in the formula',
      tier: 'Mandatory',
      source: 'f-series',
      nonVacuousBecause:
        'scoped to the current formula (question 31(f)), so the Supplier & RM Evidence row count proves nothing here; ' +
        'the engine returns unsatisfied outright when the BOM is empty.',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'rmEvidenceDispositioned', scope: 'formula' },
          { kind: 'rmEvidenceNoneConditional', scope: 'formula' },
        ],
      },
    },
    {
      id: 'sg10-rm-evidence-non-formula',
      label: 'Candidate materials not used in the formula are also resolved',
      tier: 'Supporting',
      source: 'f-series',
      check: { kind: 'rmEvidenceNonFormulaResolved' },
    },
    {
      id: 'sg10-cosmetri-formula',
      label: 'Uses the controlled Cosmetri formula (no unreconciled manual BOM lines)',
      tier: 'Mandatory',
      // F14: Gates 10/11 must use the controlled Cosmetri formula and version.
      check: { kind: 'bomReconciled' },
    },
    // Partially wired 2026-07-26: the PIF/claims/published-info items map onto
    // registers and Phase 4 requirement rows that already exist. The two items
    // that are genuinely PER MARKET (regulatory approval, and Gate 10 completion
    // at Gate 11) stay `manual` — they live in `marketTracks`, whose per-market
    // gating is follow-up F4, and a project-level check would either pass with
    // one market approved or block with one market pending. Not guessed.
    {
      id: 'sg10-dossier',
      label: 'PIF, CPSR, Product Master File or equivalent market dossier status',
      tier: 'Mandatory',
      check: { kind: 'requirementDone', section: 'dossierEvidence', requirement: 'PIF/CPSR export-ready', strict: true },
    },
    {
      id: 'sg10-pif-mapped',
      label: 'ASEAN PIF mapped',
      // Conditional on an ASEAN market (2026-10-04 fix). It was Mandatory for
      // every project, so an EU-only product could not pass Gate 10 without
      // marking an ASEAN mapping "Completed". Round 3 E2: "Enforce the ASEAN
      // checklist only where an ASEAN market is selected."
      tier: 'Conditional',
      trigger: 'aseanMarket',
      source: 'b3',
      check: { kind: 'requirementDone', section: 'dossierEvidence', requirement: 'ASEAN PIF mapped' },
    },
    {
      id: 'sg10-claims-register',
      label: 'SKU-level claims register',
      tier: 'Mandatory',
      // A claim-free product legitimately has an EMPTY claims register. Gate 3 already lets it
      // pass on the explicit "no claims" record (question 19(d)); without the same escape here it
      // passed Gate 3 and then could never pass Gate 10. `noClaimsDeclared` is never vacuous: it
      // needs an empty ledger AND the Gate 3 claims check closed as N/A with a reason.
      // [ASSUMPTION: R5-Q65]
      check: {
        kind: 'anyOf',
        checks: [{ kind: 'noClaimsDeclared' }, { kind: 'registerHasRows', register: 'skuClaimsPifRegister' }],
      },
    },
    {
      id: 'sg10-claim-evidence',
      label: 'Evidence attached or linked for every approved product claim',
      tier: 'Mandatory',
      // registerRowsComplete, not registerColumnFilled: sg10-claims-register's
      // registerHasRows only guards the GATE overall, not this item's own
      // satisfied flag (found 2026-07-28 — same class as the Gate 06 fix).
      // PIF link added 2026-10-04 (SME rule audit D): Round 4 question 19(h) puts
      // "PIF/Product Master File attachment" among the Gate 10 claim fields.
      // [ASSUMPTION: R5-Q65] — a claim-free product has no claim rows to complete (see sg10-claims-register).
      check: {
        kind: 'anyOf',
        checks: [
          { kind: 'noClaimsDeclared' },
          { kind: 'registerRowsComplete', register: 'skuClaimsPifRegister', columns: ['evidenceLink', 'pifLink'] },
        ],
      },
    },
    {
      id: 'sg10-safety-evidence',
      label: 'Ingredient and product safety evidence attached',
      tier: 'Mandatory',
      check: { kind: 'requirementDone', section: 'dossierEvidence', requirement: 'Product Safety Summary', strict: true },
    },
    {
      // Infant & Baby Safety pathway (Round 4 question 1, 2026-08-29). Compartment
      // 3 at Gate 7 is "the FINAL COMPONENT of a broader pathway spanning multiple
      // gates — not the entire pathway by itself"; this is that pathway's Gate 10
      // component. Conditional on the same `infantContact` trigger as the Gate 7
      // compartment, so it appears only for a product with infant use — and blocks
      // when it does, which is the point of capturing it this early.
      id: 'sg10-infant-pif',
      label: 'Infant & Baby Safety — PIF content and infant claim evidence',
      tier: 'Conditional',
      trigger: 'infantContact',
      source: 'f-series',
      check: { kind: 'requirementSectionDispositioned', section: 'infantPif', strictRows: ['Infant-use safety conclusion'] },
    },
    {
      // Wired 2026-08-12. The catalogue had this "waiting on B7"; B7 landed on
      // 11/08 as the per-claim category, so the trigger became readable. Which
      // categories count is the one judgement — see
      // CLAIM_CATEGORIES_NEEDING_PERFORMANCE_EVIDENCE.
      id: 'sg10-performance-evidence',
      label: 'Product-performance evidence attached where relevant',
      tier: 'Conditional',
      trigger: 'claimNeedsPerformanceEvidence',
      // Round 4 question 36(a) settled what this note used to call unsettled, and
      // the other way round: a Cosmetic claim DOES trigger product-level evidence.
      // Built 2026-08-29, with the answer's own exemption — a claim whose recorded
      // evidence basis is 'Ingredient-level evidence' or 'No performance claim' is
      // the "purely ingredient-level statement" the sentence protects, and is
      // skipped. No coverageNote any more: the rule is fully checked.

      check: { kind: 'requirementDone', section: 'dossierEvidence', requirement: 'Efficacy evidence summary' },
    },
    {
      // Round 5 question 28(a): "Gate 10 confirms the basis supports the final wording." Only a Yes passes; a claim whose wording must change is revised and
      // reviewed again, never edited silently. [ASSUMPTION: R6-Q36]
      id: 'sg10-basis-supports-wording',
      label: 'The demonstrated evidence basis supports the final wording of every approved claim',
      tier: 'Mandatory',
      check: {
        kind: 'anyOf',
        checks: [
          { kind: 'noClaimsDeclared' },
          { kind: 'registerRowsComplete', register: 'claimEvidenceTraceability', columns: ['basisSupportsWording'], when: { column: 'claimScope', notIn: ['Excluded — rejected concept'] }, blankValues: ['Partly — the wording must change', 'No'] },
        ],
      },
      nonVacuousBecause: 'A product that declares it proposes no claims has no wording to confirm; otherwise every in-scope claim row needs a Yes.',
      assumption: 'R6-Q36',
    },
    {
      id: 'sg10-artwork',
      label: 'Label and artwork review',
      tier: 'Mandatory',
      // registerRowsComplete, not registerColumnFilled: the only registerHasRows
      // on this register is sg06-pack-spec at an EARLIER gate, so this item's
      // own satisfied flag was vacuously true if viewed before Gate 06 is
      // actually passed (found 2026-07-28 — same class as the Gate 06 fix).
      //
      // Per market since 2026-12-03 (found walking a two-market project to Gate 11): the item passed for a market that had no artwork record at all, and
      // Gate 11's released-label check then could never be met for it, because the artwork register is closed once Gate 10 has passed. E3(a) says each
      // market carries its own artwork version, so a lane needs an Approved record that covers it. [ASSUMPTION: R6-Q53]
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'registerRowsComplete', register: 'packagingSpecsArtwork', columns: ['approval'] },
          { kind: 'artworkApprovedForMarket' },
        ],
      },
      assumption: 'R6-Q53',
    },
    {
      // Round 4 question 30(c), 2026-08-29. The artwork approval record must link
      // every Claim ID on the artwork and hard-block where any linked claim is
      // Pending · Unsupported · Not approved for the market · Superseded · Not
      // approved for the intended wording or channel. Separate from the item above
      // — that one asks whether the artwork has been approved, this asks whether
      // the claims printed on it may be.
      id: 'sg10-artwork-claims',
      label: 'Every claim on approved artwork is linked and Supported',
      tier: 'Mandatory',
      source: 'f-series',
      // The note used to say the market/channel half was "checked on the
      // Published Information record instead" — it was checked nowhere (SME rule
      // audit B22, 2026-10-04). It is now checked here, against the artwork row's
      // own market.
      coverageNote:
        'the app checks the claim\'s own state (Pending, Unsupported, Superseded, unclassified or missing), a Regulatory ' +
        'review outcome of Not Approved or Further Information Required, and — for an artwork row that names a market — ' +
        'that the SKU claim register approves the claim for that market. Artwork rows carry no channel, so "approved for ' +
        'the intended channel" is checked on the Published Information record, and the wording comparison there too.',
      check: { kind: 'artworkClaimsSupported' },
    },
    {
      // Round 4 question 30(e), 2026-08-29: the "No product claim or technical
      // statement" exemption "must be confirmed by a Technical or Regulatory
      // reviewer before release". Until now anyone who could edit the register
      // could tick it — the claim that there is no claim was the one nobody
      // checked.
      id: 'sg10-claim-exemptions',
      label: 'Non-product exemptions confirmed by a Technical or Regulatory reviewer',
      tier: 'Mandatory',
      source: 'f-series',
      check: { kind: 'claimExemptionsConfirmed' },
    },
    {
      id: 'sg10-published-info',
      label: 'Published information status',
      tier: 'Mandatory',
      check: { kind: 'registerHasRows', register: 'publishedInfoApproval' },
    },
    // E3(a) (SME rule audit D, 2026-10-04): was `manual` "pending F4". It reads
    // each market's own Regulatory status. The project still has ONE Gate 10
    // record, so until gates progress per market every active market must be
    // approved — no unready market passes, at the cost of a ready one waiting
    // [ASSUMPTION: R5-Q44].
    {
      id: 'sg10-reg-approval',
      label: 'Regulatory approval in every active market',
      tier: 'Mandatory',
      check: { kind: 'everyMarket', field: 'regulatoryStatus' },
    },
    // Round 5 question 12: a market added after Gate 1 needs Regulatory's impact assessment before it can release. [ASSUMPTION: R6-Q18]
    {
      id: 'sg10-market-additions',
      label: 'Regulatory impact assessment complete for every market added after Gate 1',
      tier: 'Mandatory',
      check: { kind: 'marketAdditionsAssessed' },
      nonVacuousBecause:
        'A project with no market added after Gate 1 has nothing to assess, so the item is correctly satisfied; what it guards is an assessment left open, which it reads directly.',
      assumption: 'R6-Q18',
    },
    {
      // Added 2026-07-28 (see the note above GATE_READINESS).
      id: 'sg10-signoff',
      label: 'Prepared, reviewed and approved sign-off',
      tier: 'Mandatory',
      check: { kind: 'gateSignedOff' },
    },
  ],
  // Gate 11 is a market-specific hard block.
  SG11: [
    {
      id: 'sg11-market-additions',
      label: 'Regulatory impact assessment complete for every market added after Gate 1',
      tier: 'Mandatory',
      check: { kind: 'marketAdditionsAssessed' },
      nonVacuousBecause:
        'A project with no market added after Gate 1 has nothing to assess, so the item is correctly satisfied; what it guards is an assessment left open, which it reads directly.',
      assumption: 'R6-Q18',
    },
    // E3(a): Gate 10 complete for each market = that market's Gate 10 lane is
    // signed off (question 18). All active markets [ASSUMPTION: R5-Q44].
    {
      id: 'sg11-gate10',
      label: 'Gate 10 complete (signed off) for every active market',
      tier: 'Mandatory',
      check: { kind: 'everyMarketGateSignedOff', gate: 'SG10' },
    },
    {
      // Merged 2026-07-27 (user-requested) from sg11-gmp + sg11-gmp-link.
      id: 'sg11-gmp',
      label: 'GMP document links',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'registerHasRows', register: 'gmpLinks' },
          { kind: 'registerColumnFilled', register: 'gmpLinks', column: 'link' },
        ],
      },
    },
    {
      id: 'sg11-formula',
      label: 'Approved current formula version',
      tier: 'Mandatory',
      check: { kind: 'gateCheckDone', gate: '11', check: 'Final formula/version, packaging and artwork approved' },
    },
    {
      // Rule D4. "Gates 10 and 11 must not rely on unresolved identity-only stubs." Repeated at Gate 11 rather than assumed from Gate 10: a gate is evaluated on its own list, and Gate 10 could have passed under Proceed with Conditions.
      //
      // Same narrowing as Gates 7 and 10 — Round 4 question 31(f), built
      // 2026-08-29: scoped to materials in the current formula, with the rest
      // warning rather than blocking.
      id: 'sg11-rm-evidence-complete',
      label: 'No unresolved raw-material evidence stub in the formula',
      tier: 'Mandatory',
      source: 'f-series',
      nonVacuousBecause:
        'scoped to the current formula (question 31(f)), so the Supplier & RM Evidence row count proves nothing here; ' +
        'the engine returns unsatisfied outright when the BOM is empty.',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'rmEvidenceDispositioned', scope: 'formula' },
          { kind: 'rmEvidenceNoneConditional', scope: 'formula' },
        ],
      },
    },
    {
      id: 'sg11-rm-evidence-non-formula',
      label: 'Candidate materials not used in the formula are also resolved',
      tier: 'Supporting',
      source: 'f-series',
      check: { kind: 'rmEvidenceNonFormulaResolved' },
    },
    {
      id: 'sg11-cosmetri-formula',
      label: 'Uses the controlled Cosmetri formula (no unreconciled manual BOM lines)',
      tier: 'Mandatory',
      // F14: Gates 10/11 must use the controlled Cosmetri formula and version.
      check: { kind: 'bomReconciled' },
    },
    {
      id: 'sg11-market-pack',
      label: 'Market pack requirements verified for the approved release version',
      tier: 'Mandatory',
      // Not in the SME's Gate 11 list, which Round 5 question 30 extends ("Gate 11 verifies the approved version for release"). Satisfied only by a verified
      // checklist row for every market that has requirements; a market with none has nothing to verify (Gate 6 holds one nobody has assessed).
      source: 'dev-decision',
      check: { kind: 'marketPackVerified', stage: 'release' },
      assumption: 'R6-Q38',
    },
    {
      id: 'sg11-artwork',
      label: 'Approved artwork version',
      tier: 'Mandatory',
      // A row of any content used to satisfy this (SME rule audit D, 2026-10-04).
      // Each released-label row must now name the new label version and artwork
      // file; which columns stand for "approved artwork version" is ours
      // [ASSUMPTION: R5-Q50].
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'registerHasRows', register: 'releasedLabelRegister' },
          { kind: 'registerRowsComplete', register: 'releasedLabelRegister', columns: ['newLabelVersion', 'newArtworkFile', 'approvedArtworkId', 'formulaVersion'] },
          // Round 5 question 29: "Gate 11 confirms that the proposed release matches the approved record; a filename alone is not approval." Whether the
          // label was already released to the market (and when) is NOT read here — it is recorded after deployment. [ASSUMPTION: R6-Q37]
          { kind: 'releasedLabelMatchesApproval' },
        ],
      },
      assumption: 'R6-Q37',
    },
    {
      // Merged 2026-07-27 (user-requested) from sg11-production +
      // sg11-production-detail.
      id: 'sg11-production',
      label: 'Production readiness',
      tier: 'Mandatory',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '11', check: 'Production records ready and GMP links added' },
          { kind: 'checklistHasSelection', section: 'productionRecords' },
        ],
      },
    },
    {
      id: 'sg11-release-pathway',
      label: 'Quality release pathway',
      tier: 'Mandatory',
      // registerRowsComplete, not registerColumnFilled: the only registerHasRows
      // Round 5 question 28(b): the authorisation to release is its own record per market and formula version, linked to the approved Gate 9 evidence and
      // the Quality release pathway — not a column of the stability results. Judged on the market's lane. [ASSUMPTION: R6-Q36]
      check: { kind: 'marketReleaseAuthorised' },
      nonVacuousBecause: 'A project with no active market has nothing to release; otherwise every active market needs its own standing authorisation, which this reads directly.',
      assumption: 'R6-Q36',
    },
    {
      // Not an F1-named item — same generalizable rule as sg01-constraints:
      // B3(b) already confirms every Key Gate Check row is mandatory before
      // its phase can close. Gate 11's third row, missed when Gate 11 was
      // first wired (2026-07-26 completeness pass).
      id: 'sg11-launch-signoff',
      label: 'Launch sign-off completed and blockers recorded',
      tier: 'Mandatory',
      source: 'b3',
      check: { kind: 'gateCheckDone', gate: '11', check: 'Launch sign-off completed and blockers recorded' },
    },
    // E3(b) answered the question the old comment was waiting for, and answered it
    // against the old design: "Therefore, Gate 11 requires more than a duplicate
    // warning. It must evaluate the impact classification and closure status of
    // each open Change Control." The F9/C4 soft lock treats every open change
    // alike; these two items grade them, which is what makes them not a duplicate.
    {
      id: 'sg11-changes-blocking',
      label: 'No open change control that is launch-impacting, high risk, or affects formula, artwork, claims, safety, regulatory, packaging or release',
      tier: 'Mandatory',
      source: 'f-series',
      check: { kind: 'changeControlNoHardImpact' },
    },
    {
      id: 'sg11-changes-admin',
      label: 'No open low-risk administrative change control',
      tier: 'Mandatory',
      source: 'f-series',
      clearedByConditions: true,
      // E3(b) allows this one through "following authorised acknowledgement". The
      // acknowledgement is F9's existing confirm step on the Phase Gate Flow row,
      // not a second one built here — recorded so the difference is not implied away.
      coverageNote:
        'the app requires the change to be classified as administrative only and lets Proceed with Conditions clear it, using the existing open-change acknowledgement. ' +
        // ✅ Round 4 question 34(d), built 2026-08-24: the existing acknowledgement
        // is reused, and it is now role-restricted — only a role holding
        // `change-impact|acknowledge` can record the Proceed-with-Conditions that
        // carries an open change, enforced in `assertCanCarryConditions`.
        //
        // Five of the six fields the answer lists were already captured by the
        // decision itself: the authenticated user, their role, the timestamp and
        // the conditions accepted all live on the gate change log and (once Round 4
        // question 29 lands) the gate sign-off. The Change Control reference is on
        // the change record. What is NOT captured is a rationale specific to the
        // acknowledgement, as opposed to the gate decision's own comment — stated
        // here rather than implied away.
        'The review team confirmed that acknowledgement may serve, and it is now restricted to a role authorised to approve the change’s Gate 11 impact. ' +
        'The acknowledgement does not yet carry its own rationale separate from the gate decision’s comment.',
      check: { kind: 'changeControlNoAdminImpact' },
    },
    {
      id: 'sg11-published-approved',
      label: 'Published product information approved',
      tier: 'Mandatory',
      // C6/F11: no row may still be short of a released/approved workflow state.
      // "Regulatory Review Complete" and an empty state were both missing from
      // the list until 2026-10-04 (SME rule audit B23) — a row could sit at either
      // and pass. Both are still mid-workflow: Final Approval has not happened.
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'registerRowsComplete', register: 'publishedInfoApproval', columns: ['workflowState'] },
          {
            kind: 'registerNoBadRows',
            register: 'publishedInfoApproval',
            column: 'workflowState',
            badValues: [
              'Draft',
              'Evidence Gathering',
              'Technical Review',
              'Regulatory Review Required',
              'Regulatory Review Complete',
              'Revision Required',
              'Final Approval Pending',
            ],
          },
        ],
      },
    },
    // E3(a): each market's launch approval (C5 already holds it behind that
    // market's PIF). All active markets [ASSUMPTION: R5-Q44].
    {
      id: 'sg11-launch',
      label: 'Launch approval in every active market',
      tier: 'Mandatory',
      check: { kind: 'everyMarket', field: 'launchApproval' },
    },
    {
      // Round 5 question 20: "Approved with Conditions can pass Gate 10 only where the conditions are documented, permitted at that stage, and
      // linked to controlled actions. A condition required before launch blocks Gate 11 until met." Also the external notification or
      // authorisation, kept apart from the internal approval ("they are not interchangeable"): one that is required and not yet made holds
      // the launch. [ASSUMPTION: R6-Q28]
      id: 'sg11-reg-conditions',
      label: 'Regulatory conditions required before launch are met, and any external notification required is made',
      tier: 'Mandatory',
      check: { kind: 'marketLaunchHoldsClear' },
      nonVacuousBecause:
        'A market with no conditional approval and no pending external notification has nothing to hold it, so the item is correctly satisfied; what it guards is a condition or notification left open, which it reads directly from the dossier rows.',
      assumption: 'R6-Q28',
    },
    {
      // Round 5 question 26(c): "Block affected Gate 11 release where the deviation leaves an unresolved safety, compliance, claims or version mismatch
      // ... Do not globally block unrelated products or markets." Judged on this market's lane (a deviation naming no market holds every market of the
      // project). A non-critical one may be carried by an explicitly accepted controlled action. [ASSUMPTION: R6-Q34]
      id: 'sg11-deviations',
      label: 'No unresolved deviation leaves a safety, compliance, claims or version mismatch in this market',
      tier: 'Mandatory',
      check: { kind: 'noUnresolvedDeviation' },
      nonVacuousBecause:
        'A market with no deviation has nothing to resolve, so the item is correctly satisfied; what it guards is a deviation left open, which it reads directly from the register.',
      assumption: 'R6-Q34',
    },
    {
      // Added 2026-07-28 (see the note above GATE_READINESS).
      id: 'sg11-signoff',
      label: 'Prepared, reviewed and approved sign-off',
      tier: 'Mandatory',
      check: { kind: 'gateSignedOff' },
    },
  ],
  // Gate 12 wired 2026-07-26 (previously 0 of 2 Mandatory items enforced).
  // Deliberately NOT requiring a CAPA record to exist: a product with no
  // complaints legitimately has no CAPA, so requiring a row would block a clean
  // project. The Key Gate Check is the right mechanism precisely because it has
  // the NA-with-justification escape.
  SG12: [
    {
      // Round 4 question 15, 2026-08-29: "for market feedback, use two distinct
      // concepts rather than changing the tier of one record over time". This is
      // the first — "Continuous Market Feedback Capture — Supporting — available
      // throughout the lifecycle". Its pair is `sg12-feedback-review` below.
      id: 'sg12-feedback',
      label: 'Continuous market feedback capture',
      tier: 'Supporting',
      check: { kind: 'checklistHasSelection', section: 'postMarketSources' },
    },
    {
      // The second concept: "Scheduled Market Feedback Review — Conditional —
      // mandatory once the applicable post-launch review milestone is reached or a
      // relevant signal occurs." Both halves of that sentence are the trigger.
      id: 'sg12-feedback-review',
      label: 'Scheduled market feedback review',
      tier: 'Conditional',
      trigger: 'postLaunchReviewDue',
      source: 'f-series',
      check: { kind: 'gateCheckDone', gate: '12', check: 'Feedback sources monitored and PV/PMS signals classified' },
    },
    {
      // Round 4 question 4's first sentence, which is not a condition at all:
      // "MBc360 requires a BASELINE post-market surveillance review for every
      // marketed product." Unconditional and Mandatory, so the Conditional item
      // below is only ever about the ENHANCED review — before this, a product with
      // none of the enhanced conditions needed no post-market review of any kind.
      //
      // Triggered on being marketed rather than on the gate being reached: a
      // project that never launched anywhere has nothing to survey.
      id: 'sg12-pms-baseline',
      label: 'Baseline post-market surveillance review',
      tier: 'Conditional',
      trigger: 'productMarketed',
      source: 'f-series',
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'gateCheckDone', gate: '12', check: 'Feedback sources monitored and PV/PMS signals classified' },
          { kind: 'postLaunchReviewsRecorded' },
        ],
      },
    },
    {
      id: 'sg12-complaints',
      label: 'Complaint and adverse-event status',
      tier: 'Mandatory',
      check: { kind: 'gateCheckDone', gate: '12', check: 'Complaints/issues triaged and CAPA/improvement actions assigned' },
    },
    {
      // Wired 2026-08-12. Three of A3's seven limbs are readable: a safety signal
      // or complaint trend ticked on Post-Market Sources, and a vulnerable-user
      // population (B5's assessment register, which exists since 11/08). The other
      // four need reference data nobody has supplied — product category list,
      // market and company policy, surveillance plan — so the item says so.
      // Round 4 question 4 reshaped this item rather than just filling its gaps,
      // and it is built (2026-08-29): the BASELINE review is now its own
      // unconditional item above, so this Conditional one is about the ENHANCED
      // review alone; the trigger has fourteen limbs rather than seven; and the
      // market limb reads the configurable Regulatory market profile, which is
      // what the answer asks for INSTEAD of a hard-coded country list.
      id: 'sg12-pv-pms',
      trigger: 'pvPmsRequired',
      coverageNote:
        'the app checks ten of the fourteen conditions — infant/young child, maternal, intimate use, eye area, ' +
        'sensitive or eczema-prone skin, a medically vulnerable population, a high-risk or therapeutic-adjacent claim, ' +
        'a safety or adverse-event issue recorded on the post-market feedback list, and a market whose Regulatory ' +
        'profile flags enhanced surveillance. Four have no controlled data source yet: a new or unusual active ' +
        'ingredient, a significant complaint trend (only a safety or adverse-event issue is read), a recurring quality or performance issue, ' +
        'and a requirement in an approved surveillance plan. A person answers each of the four at Gate 12 [ASSUMPTION: R6-Q5].',
      label: 'Enhanced PV/PMS review where applicable',
      tier: 'Conditional',
      check: { kind: 'gateCheckDone', gate: '12', check: 'Feedback sources monitored and PV/PMS signals classified' },
    },
    {
      // Round 4 question 15, 2026-08-29: "product-performance feedback should be
      // CONDITIONAL, not Supporting", with five triggers. All five read the two
      // new post-market lists (question 10) plus the scheduled-review milestone,
      // which is why this could not be re-tiered before that split existed.
      id: 'sg12-performance',
      label: 'Product-performance feedback',
      tier: 'Conditional',
      trigger: 'productPerformanceFeedback',
      // The evidence used to be `checklistHasSelection` on the issue-type list —
      // the very tick that fires the trigger — so the item satisfied itself the
      // moment it applied (SME rule audit B9, 2026-10-04). It now needs the Gate 12
      // triage row: the feedback has been triaged and actions assigned. Which
      // Key Gate Check row stands for "product-performance feedback reviewed" is
      // our choice [ASSUMPTION: R5-Q30].
      // Round 5 question 22(a): "Triage and assignment alone close the intake step" — that is this Key Gate Check, and it is no longer enough. The finding
      // also needs its assessment, conclusion, evidence, impact on claims and quality and Change Control decision, and corrective work verified or an open
      // action explicitly accepted, in the same post-market record. [ASSUMPTION: R6-Q30]
      check: {
        kind: 'allOf',
        checks: [
          { kind: 'postMarketFindingsDealtWith' },
          { kind: 'gateCheckDone', gate: '12', check: 'Complaints/issues triaged and CAPA/improvement actions assigned' },
        ],
      },
    },
    {
      // Round 5 question 22(b)(i): "Log other reports for triage ... Record severity, significance, reviewer and escalation decision", and the trends of
      // 22(b)(ii) are recorded in full. Empty is a real answer: nothing was reported.
      id: 'sg12-signals-triaged',
      label: 'Post-market reports triaged (kind, significance, reviewer, escalation decision) and trends interpreted',
      tier: 'Mandatory',
      check: { kind: 'postMarketRecordsTriaged' },
      nonVacuousBecause:
        'A product with nothing reported has nothing to triage, so the item is correctly satisfied; what it guards is a record logged but not triaged, which it reads directly.',
      assumption: 'R6-Q30',
    },
    {
      // Round 5 question 26(c): "Gate 12 records and reviews it" — every deviation of the market has its reviewer and a disposition. [ASSUMPTION: R6-Q34]
      id: 'sg12-deviations-reviewed',
      label: 'Every deviation is reviewed and has a recorded disposition',
      tier: 'Mandatory',
      check: { kind: 'deviationsReviewed' },
      nonVacuousBecause:
        'A market with no deviation has nothing to review, so the item is correctly satisfied; what it guards is a deviation left without a reviewer or disposition, which it reads directly.',
      assumption: 'R6-Q34',
    },
    {
      // "Critical unresolved cases block the affected review's closure." Not cleared by Proceed with Conditions, and only a closed Critical deviation is done.
      id: 'sg12-critical-deviation',
      label: 'No Critical deviation left unresolved',
      tier: 'Mandatory',
      check: { kind: 'noCriticalDeviation' },
      nonVacuousBecause:
        'A market with no Critical deviation has nothing to resolve, so the item is correctly satisfied; what it guards is a Critical deviation still open, which it reads directly.',
      assumption: 'R6-Q34',
    },
    {
      // "A Critical unresolved issue blocks closure." Not cleared by Proceed with Conditions: it is a closure condition, not a deferral.
      id: 'sg12-critical-open',
      label: 'No Critical post-market issue left unresolved',
      tier: 'Mandatory',
      check: { kind: 'noOpenCriticalCapa' },
      nonVacuousBecause:
        'A product with no Critical issue open has nothing to resolve, so the item is correctly satisfied; what it guards is a Critical record still open, which it reads directly.',
      assumption: 'R6-Q30',
    },
    {
      id: 'sg12-capa',
      label: 'CAPA or improvement actions',
      tier: 'Mandatory',
      // Shares the same Key Gate Check as sg12-complaints — its own wording
      // already covers "CAPA/improvement actions assigned", and no separate
      // signal exists that would not wrongly demand a CAPA record.
      check: { kind: 'gateCheckDone', gate: '12', check: 'Complaints/issues triaged and CAPA/improvement actions assigned' },
    },
    {
      // Wired 2026-08-12, unblocked by E3(b) putting `changes` on ProjectData —
      // until then the engine could not see whether a change control existed.
      id: 'sg12-change-links',
      // ✅ Round 4 question 8 (2026-08-24) turned the unreadable half into a
      // recorded one, and it is built: the trigger reads an open record OR the
      // reviewer's explicit answer, with Pending and unanswered both blocking.
      //
      // 2026-10-13: the answer is now held PER FINDING (one entry each), so the granularity
      // is no longer the gap; what remains is that nothing proves every finding was listed
      // [ASSUMPTION: R5-Q11].
      trigger: 'openChangeControl',
      coverageNote:
        'the app checks whether a change control record is open, and that every post-market finding the reviewer listed has been answered (Yes with a linked record, or No with a reviewer and reason). ' +
        'It cannot know whether a finding was left off the list — what counts as a finding is the reviewer\'s call.',
      label: 'Change-control links',
      // Supporting -> Conditional 2026-08-09: A1 says so in as many words
      // ("change from Supporting to Conditional"). Behaviour is unchanged for
      // now — a Conditional item with no trigger stays advisory — but the tier
      // is at least no longer wrong.
      //
      // The trigger is NOT wired, and deliberately not faked: A3's condition is
      // "a Change Control record has been opened", and Change Control records
      // are NOT part of `ProjectData`. They live in a store-level slice (and in
      // the API envelope) beside it, because the Change Control page shows them
      // across projects. The readiness engine only ever receives `ProjectData`,
      // so it cannot see them.
      //
      // Copying changes into `ProjectData` to make this one trigger work would
      // create a second copy of a list that already has an owner — exactly the
      // duplication that drifts. Wiring it properly means either moving changes
      // into `ProjectData` outright or giving the engine a second argument, and
      // both are bigger than this item. Until then it stays advisory, which is
      // what it already was as Supporting.
      tier: 'Conditional',
      check: { kind: 'gateCheckDone', gate: '12', check: 'Loopback to NPD or change control recorded where needed' },
    },
    {
      // Round 5 question 12: signing a market's Gate 12 lane is refused while its assessment is open, so the gate says why. [ASSUMPTION: R6-Q18]
      id: 'sg12-market-additions',
      label: 'Regulatory impact assessment complete for every market added after Gate 1',
      tier: 'Mandatory',
      check: { kind: 'marketAdditionsAssessed' },
      nonVacuousBecause:
        'A project with no market added after Gate 1 has nothing to assess, so the item is correctly satisfied; what it guards is an assessment left open, which it reads directly.',
      assumption: 'R6-Q18',
    },
    {
      // Added 2026-07-28 (see the note above GATE_READINESS). Gate 12's own
      // closing line is worded slightly differently from every other gate's
      // ("review closure" vs "sign-off") — transcribed verbatim from
      // docs/rounds/2026-07-21-sme-reply-F1-F14.txt rather than reusing the other gates' exact wording.
      id: 'sg12-signoff',
      label: 'Prepared, reviewed and approved sign-off',
      tier: 'Mandatory',
      check: { kind: 'gateSignedOff' },
    },
  ],
};

// Round 5 question 31: for each register the SME made Required or Conditional that no item above already reads, one Mandatory item at the gate the answer
// names: the register has entries, or a reviewed applicability decision stands in for them ("Conditional requires a documented applicability decision").
// Generated from config/registerApplicability.ts, so the table and the gates cannot drift. Not Conditional items with a trigger: the acknowledgement table of
// question 1 lists exactly 31 of those, and the decision itself is what makes the requirement conditional. [ASSUMPTION: R6-Q39]
for (const { register, gate } of applicabilityItemRegisters()) {
  const config = REGISTER_CONFIGS.find((c) => c.key === register);
  GATE_READINESS[gate].push({
    id: `${gate.toLowerCase()}-applic-${register}`,
    label: `${config?.title ?? register}: entries, or a reviewed decision on whether it applies`,
    tier: 'Mandatory',
    source: 'dev-decision',
    assumption: 'R6-Q39',
    check: { kind: 'registerApplicable', register },
  });
}
// 2026-12-07: one Mandatory item at every gate that reads evidence a Major formula version can invalidate, so a new Major version cannot pass on the earlier
// version's stability, preservative-efficacy or safety data. Generated from the registers those gates read (utils/evidenceRedo.ts). It is satisfied for a
// project with no Major version made from a master change. [ASSUMPTION: R6-Q58]
for (const gate of new Set(evidenceRedoCatalog().flatMap((t) => t.gates))) {
  GATE_READINESS[gate].push({
    id: `${gate.toLowerCase()}-redo-evidence`,
    label: 'Evidence that no longer holds for this formula version is redone',
    tier: 'Mandatory',
    source: 'dev-decision',
    assumption: 'R6-Q58',
    nonVacuousBecause:
      'A project with no Major formula version made from a master change has no earlier version whose evidence could be stale, so the item is correctly satisfied; for one that has, it blocks until Quality / change-control records the decision and every "Redo" item this gate reads is redone.',
    check: { kind: 'evidenceRedone' },
  });
}
// Round 5 question 34: the evidence standard of Sheet 6 — a need or claim does not progress to formula or label without (a) an evidence grade, (b) a passed
// transferability check or an explicit inference flag, and (c) a complete, dated, linked search record. Gate 2 needs the graded scientific basis of the need; Gate 3 the
// preliminary claim grade; Gate 5 is "progress to formula"; Gate 8 updates the grade from completed testing; Gate 10 is before approval of external claims. An empty
// claim ledger passes these (the no-claims record at Gate 3 is what says somebody looked). [ASSUMPTION: R6-Q42]
GATE_READINESS['SG02'].push({
  id: 'sg02-need-grades',
  label: 'Scientific needs graded (A to E), or marked as not an efficacy / scientific assertion',
  tier: 'Mandatory',
  source: 'f-series',
  assumption: 'R6-Q42',
  check: { kind: 'needsGraded' },
});
GATE_READINESS['SG03'].push({
  id: 'sg03-claim-grade',
  label: 'Preliminary evidence grade of every claim',
  tier: 'Mandatory',
  source: 'f-series',
  assumption: 'R6-Q42',
  check: { kind: 'claimsPreliminaryGraded' },
});
GATE_READINESS['SG05'].push(
  {
    id: 'sg05-claim-grade-basis',
    label: 'Every claim graded and its evidence shown to apply to this product (transferability checked, or an explicit inference)',
    tier: 'Mandatory',
    source: 'f-series',
    assumption: 'R6-Q42',
    check: { kind: 'claimsEvidenceStandard', stage: 'formula' },
  },
  {
    id: 'sg05-search-record',
    label: 'Every scientific need and claim linked to a complete, dated search record',
    tier: 'Mandatory',
    source: 'f-series',
    assumption: 'R6-Q42',
    check: { kind: 'evidenceSearchComplete', stage: 'coverage' },
  },
);
GATE_READINESS['SG08'].push({
  id: 'sg08-final-grade',
  label: 'Final evidence grade updated from the completed testing',
  tier: 'Mandatory',
  source: 'f-series',
  assumption: 'R6-Q42',
  check: { kind: 'claimsEvidenceStandard', stage: 'testing' },
});
GATE_READINESS['SG10'].push(
  {
    id: 'sg10-grade-authorises',
    label: 'Final evidence grade of every claim, and no claim authorised on hypothesis-grade evidence',
    tier: 'Mandatory',
    source: 'f-series',
    assumption: 'R6-Q42',
    check: { kind: 'claimsEvidenceStandard', stage: 'label' },
  },
  {
    id: 'sg10-search-current',
    label: 'Search record up to date for the revision of every claim',
    tier: 'Mandatory',
    source: 'f-series',
    assumption: 'R6-Q42',
    check: { kind: 'evidenceSearchComplete', stage: 'currency' },
  },
);
// Round 5 question 38(c): "verify that every relevant linked change is resolved or validly accepted before release; never silently erase an unmatched imported
// typed reference". Two items because the two failures clear differently: a reference that matches no change, or a change that was Rejected, Cancelled or
// Superseded, can never be accepted; a change still open can be accepted by the approver's Proceed with Conditions. A row with no link holds nothing.
GATE_READINESS['SG11'].push(
  {
    id: 'sg11-artwork-changes-stand',
    label: 'Every change linked from the released label still stands (no unmatched reference, none Rejected, Cancelled or Superseded)',
    tier: 'Mandatory',
    source: 'f-series',
    assumption: 'R6-Q45',
    check: { kind: 'releasedLabelChangeLinks', mode: 'stand' },
    nonVacuousBecause: 'a label with no linked change is not held (a release need not involve a change), and the released-label rows themselves are required by sg11-artwork',
  },
  {
    id: 'sg11-artwork-changes-closed',
    label: 'Every change linked from the released label is Completed with its final disposition, or accepted by the approver as a condition',
    tier: 'Mandatory',
    source: 'f-series',
    assumption: 'R6-Q45',
    clearedByConditions: true,
    check: { kind: 'releasedLabelChangeLinks', mode: 'closed' },
    nonVacuousBecause: 'a label with no linked change is not held (a release need not involve a change), and the released-label rows themselves are required by sg11-artwork',
  },
);
// The Artwork / Label Review Checklist is "complete before Gate 11 Final proof release": every row that applies has its evidence link.
GATE_READINESS['SG11'].push({
  id: 'sg11-artwork-review-complete',
  label: 'Artwork / Label Review Checklist complete before the final proof is released',
  tier: 'Mandatory',
  source: 'dev-decision',
  assumption: 'R6-Q39',
  check: { kind: 'artworkChecklist', stage: 'complete' },
});
// Round 5 question 40(b): "Identify applicable checks at Gate 6, complete regulatory/claims review at Gate 10".
GATE_READINESS['SG06'].push({
  id: 'sg06-label-checks-identified',
  label: 'Artwork / Label Review Checklist: applicable checks identified',
  tier: 'Mandatory',
  source: 'f-series',
  assumption: 'R6-Q47',
  check: { kind: 'artworkChecklist', stage: 'identified' },
});
GATE_READINESS['SG10'].push({
  id: 'sg10-label-review-regulatory',
  label: 'Artwork / Label Review Checklist: regulatory and claims review complete',
  tier: 'Mandatory',
  source: 'f-series',
  assumption: 'R6-Q47',
  check: { kind: 'artworkChecklist', stage: 'regulatory' },
});

