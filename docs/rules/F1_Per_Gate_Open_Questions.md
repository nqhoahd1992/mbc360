# F1/C7 — Per-Gate Open Questions for the Subject-Matter Team

**Date:** 2026-07-22 (last updated 2026-08-24)

> # ✅ ROUND 4 CLOSED — 4 questions open (R5-Q1 … R5-Q4)
>
> **All 33 Round-4 questions were answered on 2026-08-24** (`docs/rounds/2026-08-24-sme-reply-round4.md`, replying to the 36-question `docs/rounds/2026-08-12-our-questions-round4.md`). **The answers are recorded in full in `Business_Rules_Confirmation_{EN,VN}.md` → "Appendix 3 (2026-08-24)"** — that appendix, not this file, is the authoritative record; each question below now carries a one-block ✅ resolution note so the question and its answer stay together.
>
> Every `R4-Qn` heading is prefixed ✅, which is what takes it out of `verify:readiness`'s TAG sweep, and every `[ASSUMPTION: R4-Qn]` tag has been removed from the code. **Where an answer contradicts shipped behaviour, the decision site now carries `R4-REWORK: câu …` (in square brackets, with the sent question number) instead** — a marker that says "the rule is settled and this code is known to be wrong", which is a different and more useful thing than an open assumption. `npm run verify:readiness` prints the count every run. The build order for clearing them is `docs/plans/Round4_Implementation_Roadmap.md`.
>
> **The only open questions in this file are Round 5's four** (`R5-Q1` … `R5-Q4`, raised while implementing D1 at phase level) plus whatever the Round-4 answers themselves left ambiguous — added to that same section.
>
> <details><summary>Round 3 banner (settled history)</summary>
>
> The subject-matter team answered every question here in their Round 3 reply (`docs/rounds/2026-08-07-sme-reply-round3.txt`), sent as Parts A–E — the questions that reply answers are `docs/rounds/2026-07-31-our-questions-round3.md` (recovered into the folder on 2026-08-11; note its `A1`/`A2`/`A3` are a different three topics from Round 2's). **The answers are recorded in full in `Business_Rules_Confirmation_{EN,VN}.md` → "Appendix 2 (2026-08-07)"** — that appendix, not this file, is the authoritative record. Each section below now carries a short ✅ resolution note pointing at the part of the reply that answers it, so the question and its answer stay together for anyone re-reading the history.
>
> **The Round-3 questions are closed; the file is not.** Twenty-four new questions — raised *while implementing* those answers and *while designing* the Conditional triggers — are in the final section, **"Round 4"**, each with a stable ID (`R4-Q1` … `R4-Q24`). Everything above that section is settled history.
>
> **This file is the only question list.** Other documents (notably `F1_Conditional_Triggers.md`) reference these IDs instead of keeping a parallel list, and every decision site — code and docs alike — carries a grep-able `[ASSUMPTION: R4-Qn]` tag, so "show me every unconfirmed assumption" is a search rather than a manual audit.
>
> Four Round-3 answers **overturn behaviour already built** — the per-gate sign-off (D1), two of the four Published-Information claim rules (D2), the unconditional pregnancy screen at Gate 7 (E1) and the project-level treatment of Gates 10–11 (E3a); see "What this round changes in the application" in Appendix 2 for the consolidated work list.
>
> </details>

**Companion to:** `F1_Gate_Readiness_Mapping_Proposal.md` (the full per-gate mapping proposal — now superseded/stale, kept only as historical reference; do not send it to the team) and `Business_Rules_Followup_Round2.md` §B ("we will map your per-gate lists to the specific registers in the app and tag each as Mandatory/Conditional/Supporting — we will send that mapping back to you to confirm").

**How this file works:** as each gate's F1 items get implemented, most turn out to be a mechanical mapping to a register/field that already exists — those are coded directly (no team input needed) and are **not** listed here. This file collects only the items that turned out to be **genuinely ambiguous or missing data** once we tried to wire them — one section per gate, added as we go. **All 12 gates have now been analyzed** — every remaining open item across Gates 1–12 is listed below, plus three cross-cutting sections (tier-assignment methodology; the Supplier & RM Evidence / Formula BOM gating design; and "Prepared, reviewed and approved sign-off" applying to all 12 gates). This is the file to send to the subject-matter team for confirmation.

---

## Cross-cutting (2026-07-27): tier assignment from "where applicable" / "where relevant" wording — ✅ CONFIRMED 2026-08-07 (Round 3 A1: *"Your rule is broadly correct … The tier assignments in your table are accepted, with two adjustments … All other assignments are accepted"*)

**What we found:** re-reading the F1 appendix (`docs/rounds/2026-07-21-sme-reply-F1-F14.txt`) closely, every gate's item list sits under one flat **"Required:"** heading — the appendix does not tag any individual item as Mandatory, Conditional or Supporting. Those three tiers are only defined once, up front, as a general framework:

> Mandatory: hard-blocks gate passage. Conditional: becomes mandatory when triggered by product type, user, market, claim or change. Supporting: may be incomplete without blocking the gate, provided any resulting risk is documented. ... These rules should be hard blocks for mandatory safety, regulatory, PIF, claim and release evidence. Supporting information may generate warnings rather than blocks.

So every per-item tier in `gateReadiness.ts` that is not Mandatory is something the team inferred, not something the appendix states outright. **This was raised because two Gate 3 items were briefly changed to Mandatory** (on the reading "the appendix just says Required, so tier them all the same"), then reconsidered: the project owner's decision is to **keep the inference rule below** rather than tier everything Mandatory, and have it formally confirmed here instead of left as a silent assumption.

**The rule being confirmed:**
1. An item whose own wording carries a qualifier — **"where applicable"**, **"where relevant"**, **"where triggered"**, or a self-limiting phrase like **"high-risk or borderline"** (i.e. only some claims are) — is tiered **Conditional**. This matches the appendix's own definition of Conditional word-for-word: it "becomes mandatory when triggered by product type, user, market, claim or change."
2. An item that is inherently soft business/lifecycle context rather than safety, regulatory, PIF or release evidence (e.g. a costing status, a market-feedback log) is tiered **Supporting**, matching the appendix's own closing line about "Supporting information."
3. Everything else is **Mandatory** — hard-blocks the gate.

**Every item tiered this way** (Conditional unless marked Supporting):

| Gate | Item | Appendix wording | Tier |
|---|---|---|---|
| 3 | Competitor or benchmark review where applicable | "...where applicable" | Conditional |
| 3 | Regulatory review of high-risk or borderline claims | "...high-risk or borderline" | Conditional |
| 4 | Pregnancy/breastfeeding caution screen when triggered | "...when triggered" | Conditional (also backed by the confirmed rule C1 — this one has a real trigger, not just a wording inference) |
| 4 | Allergen, impurity and contaminant review where relevant | "...where relevant" | Conditional |
| 5 | Preservative strategy where applicable | "...where applicable" | Conditional |
| 5 | Costing or commercial feasibility status | *(no qualifier — tiered on the "soft business context" reading instead)* | Supporting |
| 7 | Maternal and infant-contact assessment when Skincare for Two is triggered | "...when triggered" | Conditional (rule C1, real trigger) |
| 8 | Human-study approval workflow completed before participant recruitment, where applicable | "...where applicable" | Conditional |
| 9 | Preservative efficacy status where applicable | "...where applicable" | Conditional |
| 9 | Scale-up or pilot status where applicable | "...where applicable" | Conditional |
| 10 | Product-performance evidence attached where relevant | "...where relevant" | Conditional |
| 12 | Market feedback | *(no qualifier — soft business context)* | Supporting |
| 12 | PV/PMS review where applicable | "...where applicable" | Conditional |
| 12 | Product-performance feedback | *(no qualifier — soft business context)* | Supporting |
| 12 | Change-control links | *(no qualifier — soft business context)* | Supporting |

**One inconsistency found while compiling this list, flagged rather than silently fixed:**

| Gate | Item | Appendix wording | Current tier | Problem |
|---|---|---|---|---|
| 6 | Market-specific pack requirements | No qualifier at all — reads exactly like the other 5 Mandatory items on Gate 6's list | Conditional | Doesn't fit either rule above (no "where applicable" wording, and it's not "soft business context" either — packaging requirements are release-relevant). Left as Conditional for now since changing it is exactly the kind of judgment call this section exists to avoid making silently. |

**Question for the team:** does this tiering rule (qualifier wording → Conditional; soft business/lifecycle info → Supporting; everything else → Mandatory) match what you intended when you wrote "Required" for every item? And separately: should Gate 6's "Market-specific pack requirements" be Mandatory (it has no qualifying wording) or Conditional (packaging can genuinely vary by market)?

**A second, more important caveat the project owner raised (2026-07-27): the appendix's own Conditional definition — "becomes mandatory when triggered by product type, user, market, claim or change" — is too generic to actually act on.** It names five possible KINDS of trigger but not, for any specific item, which product types / which markets / which claim types / which change actually flips it to mandatory. Concretely, that means: of the 11 items above tiered Conditional, **only 2 have a real, working trigger today** — "Pregnancy/breastfeeding caution screen" and "Maternal and infant-contact assessment" both key off the confirmed rule C1 (Pregnancy/Breastfeeding/Postpartum selected as a target user). The other 9 Conditional items (and the 4 Supporting ones) have **no trigger definition of any kind wired** — there is nothing in the app that can evaluate "has this been triggered," so today they behave as permanently advisory: they will show green when satisfied and amber when not, but can **never** actually hard-block a gate, no matter what the project's real product type, market, user or claim is. That is a real gap against the appendix's own words ("becomes mandatory"), not a deliberate design choice — we don't have enough information to close it ourselves.

**Question:** for each of the 9 untriggered Conditional items and the Gate 4/7 pattern they're modelled on, can the team specify the exact condition that should flip it to mandatory (e.g. "Preservative strategy where applicable" — mandatory whenever the formula is NOT a single-use/anhydrous product that can't support microbial growth; not mandatory otherwise)? Until that's supplied, these items stay permanently advisory in practice, whatever tier they're labelled with.

**Practical effect until then:** Conditional/Supporting items never hard-block the gate today — they show on the "What's blocking Gate X" panel in amber, satisfied or not, purely for visibility. If the team supplies a real trigger condition for one of them, it can be wired the same way rule C1 already is, and it will then genuinely hard-block once triggered — matching the appendix's definition in practice, not just in label.

> ### ✅ Answered (2026-08-07) — Response2 Parts A1, A2, A3
>
> - **The tiering rule is confirmed** ("broadly correct"), with the three tier definitions restated: Mandatory always hard-blocks · Conditional hard-blocks **only when its defined trigger applies** · Supporting does not automatically block, but unresolved risk may require a warning, an action or a Proceed-with-Conditions decision. The tier table above is accepted, with **two reassignments**: Gate 12 "Change-control links" Supporting → **Conditional** (triggered by a complaint / post-market finding / CAPA / formula or artwork change / safety signal / improvement action having generated a Change Control record), and Gate 12 "Market feedback" stays Supporting for routine lifecycle review but becomes **Conditional once the project has launched and a scheduled post-market review is due**.
> - **Gate 6 "Market-specific pack requirements" = Conditional** (our inconsistency table was resolved in favour of Conditional), triggered by a market requirement affecting language / mandatory warnings / ingredient declaration / responsible-party details / notification or registration numbers / pack size / tamper evidence / barcode or traceability / recycling markings / primary or secondary packaging information. Where none applies, **N/A with a rationale must be recorded** — blank is not the same as not-applicable.
> - **All 9 missing triggers were supplied**, plus definitions for the Supporting items that can escalate. The full trigger table is in Appendix 2 → A3. Costing/commercial feasibility stays Supporting, but the project owner may place the project on **Hold** where commercial feasibility is essential.
>
> **Consequence:** the "permanently advisory in practice" gap described above is closed as a *rule* question. It is not yet closed as an *implementation* one — several triggers read data the app does not capture (project/change type, microbiological susceptibility, raw-material composition risk, per-claim classification), so wiring them depends on the new capture confirmed in Part B.

---

## Gate 1 — Opportunity & Request

2 of the 5 F1 items for Gate 1 are now implemented in `packages/shared/src/config/gateReadiness.ts` (`SG01`), reading real "Key Gate Check" rows (`ProjectData.gateChecks`, the same data behind the "Key Gate Checks" table on the Phase 1 page):

- "Product request record" → reads the check row **"Product request, opportunity and requester captured"**
- "Project owner" → reads the check row **"Initial project record opened and owner assigned"**. *(Corrected 2026-08-07: this line used to say the item was auto-satisfied from the moment the project exists, since Project Lead is a required field on the Create New Project form. That mapping was withdrawn in the code on 2026-07-26 — it conflated "the underlying fact is guaranteed" with "the confirmation step is redundant", and every sibling Key Gate Check requires an explicit tick regardless. Never asked of the team; see `Business_Rules_Confirmation_EN.md` → Project lifecycle authority → D5.)*

The other 3 items are **not** implemented — because the underlying data doesn't cleanly exist yet, not because of a mapping preference:

### Q1. "Request source" — was reusing "Product request record"'s evidence; reopened

We had initially read this the same way as "Product request record", on the theory that the Key Gate Check row's wording ("...requester captured") already covers where the request came from. **That was our own assumption, not confirmed by you** — correctly challenged: the appendix lists "Product request record" and "Request source" as two separate lines with no further detail, and if a single piece of evidence covered both, we'd expect them written as one line. We've reverted this item to unimplemented rather than keep a guessed mapping.

**Question:** is "Request source" a distinct piece of information from the requester who filed the request (e.g. *where* the request originated — internal proposal, customer feedback, distributor request, market research, regulatory change, etc.)? If yes, please confirm the exact wording of the field/options you'd want recorded, the same way the existing rows were transcribed verbatim from the workbook.

> ✅ **Answered (2026-08-07) — Response2 B1.** Yes, distinct from the person who submitted the request. Add a field **"Request Origin / Source"** with 15 supplied options (Internal product-development proposal · Management request · Sales request · Marketing request · Customer request · Distributor request · Healthcare-professional request · Consumer feedback · Complaint or post-market signal · Market research or identified opportunity · Competitor or benchmark response · Regulatory change · Supplier or ingredient opportunity · Manufacturing or quality improvement · Reformulation or lifecycle improvement · Other — specify). **The requester's name and department remain separate fields.** Reverting the guessed mapping was the right call.

### Q2. "Initial product scope" — no matching field exists

The only other Key Gate Check at Gate 1 is **"Initial constraints, known deadlines and risk flags recorded"**. That is not the same thing as "scope" — a team member could tick it (constraints/deadlines/risks captured) without ever having recorded what the product actually *is*. Using it as a stand-in would create a false "ready" signal: the gate could show as passed while nobody has actually written down the initial product scope.

**Question:** should we add a **new** Key Gate Check row for Gate 1, e.g. *"Initial product scope defined"*, alongside the existing 3? If yes, please confirm the exact wording you'd want recorded (we'd transcribe it verbatim, the same way the existing 3 rows were transcribed from the workbook).

> ✅ **Answered (2026-08-07) — Response2 B2.** Yes. Add the Key Gate Check **"Initial product scope defined"** (our proposed wording, confirmed verbatim). Its supporting field briefly captures: proposed product type · intended purpose · whether this is new development, reformulation, claim change, packaging change, market extension or lifecycle improvement · known boundaries of the request.

### Q3. "Initial target market and user" — the only matching data belongs to Gate 2, not Gate 1

The app's only target-market/target-user data (`checklists['targetMarkets']`, `checklists['targetUsers']`) is explicitly tagged **Gate 02** in the phase config (`packages/shared/src/config/phases.ts`), not Gate 01 — it's the fuller "Target User & Brief" selection (life stage, body area, full market list). The F1 Appendix calls Gate 1's version "**initial**" target market and user, which reads as a distinct, rougher capture at the opportunity stage — not the same data as Gate 2's refined selection.

**Why this matters (not just wording):** if we hard-block Gate 1 on the Gate-02-tagged checklist, we'd effectively force the team to finish Gate 2's full target-user/market work before Gate 1 can even close — collapsing two gates into one and contradicting the phase's own gate order (SG01 → SG02 → SG03 unlock sequentially, per `PHASE_1.gateIds`).

**Question:** which do you want?
- **(a)** A separate, lightweight "initial market/user" capture at Gate 1 (e.g. a new Key Gate Check row, or a short free-text/tag field) that's distinct from Gate 2's full selection, or
- **(b)** Treat this as effectively already covered by "Product request, opportunity and requester captured" (i.e. no separate signal needed — Gate 1 doesn't need its own market/user field at all, and the F1 Appendix wording is just descriptive, not a distinct required item)?

> ✅ **Answered (2026-08-07) — Response2 B3: option (a).** Add a lightweight Gate 1 capture — **"Initial target user / life-stage"** and **"Initial target market(s)"**. These are explicitly preliminary and **do not replace** the full Gate 2 assessment; Gate 2 confirms, refines and formally approves them. The "collapsing two gates into one" concern raised above is therefore avoided by design.

---

## Gate 2 — Target User & Brief

4 of 6 F1 items implemented (`SG02` in `gateReadiness.ts`): "Target user and life stage", "Intended use and body area" and "Selected markets" each read BOTH the matching Key Gate Check row done+Y/NA AND the underlying detail checklist actually having a real selection (merged into one visible line per item, 2026-07-26, user-requested — see the "detailed selection recorded" discussion). "Vulnerable-user flags" reuses the same evidence as "Target user and life stage" — see **Q2 below, reopened for confirmation**.

2 items are still not implemented (`manual`):

### Q1. "Approved development brief" — no matching field exists anywhere

Checked every candidate: not a Key Gate Check row (the 3 Gate-02 rows are about target user/markets/commercial planning, not a "brief" document), not a Phase 1 checklist section, not a field on `ProjectIdentity`. There is currently no representation of "the brief" as a discrete, approvable artifact anywhere in the data model.

**Question:** does "approved development brief" mean a **separate document/link** we should add a field for (e.g. on the Project Identification card, or a new Key Gate Check row), or does it mean **the combination of the 4 Phase 1 checklist sections** (Target Area, Product Type, Target Users, Target Markets) — i.e., once those are filled in, that collectively *is* the brief, and no new field is needed, just an aggregate check that all 4 sections have at least one selection?

> ✅ **Answered (2026-08-07) — Response2 B4: option (a).** The brief is a **discrete controlled record or linked document**, not an inference from completed checklists. Add: **Development Brief status · Development Brief link · Brief version · Brief owner · Approval date.** The four Phase 1 checklist sections *contribute to* the brief but explicitly **do not substitute** for formal brief approval.

### Q2. "Vulnerable-user flags" — reopened for confirmation (interim decision in place, not yet SME-confirmed)

**Currently implemented as an interim decision, 2026-07-26 — reopened by the project owner to get this exactly right rather than leave it as our own call.** The only vulnerable-user data in the app is the `targetUsers` checklist itself (`Pregnancy`, `Breastfeeding`, `Postpartum`, `Infant 0+`, `Child 2+/3+`, `Sensitive skin`, `Cancer patient support`, `Kidney disease support`, etc. — the same list `skincareForTwoTriggers()` already reads for the C1 safety screen), mixed in the same table alongside plain life-stage options (`General adult`, `Family use`, `Swimmers`, …) — there is no separate "vulnerable flags" table in the workbook. So today "Vulnerable-user flags" is wired to `checklistHasSelection: targetUsers` — the same evidence as "Target user and life stage" (they share one Key Gate Check and this one checklist). Reusing one piece of evidence for two appendix items has precedent here (Gate 1's "Product request record" and "Request source" also share one Key Gate Check), but that precedent is itself a judgment call, not something the team confirmed either — so treat this whole pattern as still open, not settled.

**What this means concretely:** the item is satisfied as soon as the `targetUsers` checklist has ANY selection at all — even a plain "General adult" product with no vulnerable flag ticked counts as satisfied. There is no distinct signal for "we specifically considered whether this product touches a vulnerable-use group."

**Question:** is that acceptable, or do you want something stricter tied to whether a vulnerable label is actually selected? Two candidates if stricter:
- (a) Keep it as-is — satisfied once the `targetUsers` checklist has any selection, regardless of which option (current behavior); or
- (b) Require a distinct step once a vulnerable label IS selected — e.g. an additional acknowledgement/note — before Gate 2 can proceed, so the two ideas ("a life stage was picked" vs. "a vulnerable-use group was flagged") are no longer collapsed into one signal.

> ✅ **Answered (2026-08-07) — Response2 B5: option (b).** The system must distinguish selecting a target user from explicitly recognising a vulnerable-use context. Where any vulnerable group is selected, require: **explicit vulnerable-user flag · applicable safety pathway · responsible reviewer · notes on additional assessments required.** Vulnerable triggers: Pregnancy · Breastfeeding · Postpartum · Infant 0+ · Young child · Sensitive or compromised skin · Oncology or medically vulnerable support context · Renal or other health-related support context · any population Safety or Regulatory identifies as needing enhanced review. **A general-adult project must still record "No vulnerable-user group identified"** rather than being satisfied by default — i.e. the current behaviour described above is explicitly rejected.
>
> *Note on the shared-evidence pattern:* this answer also settles, by example, the wider precedent flagged in this question — two appendix items sharing one piece of evidence is not acceptable where the two ideas are genuinely distinct. The same reasoning is what closed Gate 1 Q1 (Request source) and Gate 4 Q3 (prohibited-ingredient screen).

### Q3. "Project requirements and exclusions" — Phase 1 has no requirement-table data at all

`PHASE_1.requirementSections` is an **empty array** in `packages/shared/src/config/phases.ts` — Phases 2, 3 and 4 all have real requirement rows, but Phase 1 was transcribed with none. So `project.requirements` has no Phase-1 keys to check against; this isn't a wrong-mapping problem, there is simply nothing to point at yet.

**Question:** should we add a Phase 1 requirement section (and if so, what rows — e.g. minimum viable requirements, exclusions/claims not to pursue, budget/timeline constraints)? Or does "requirements and exclusions" already live somewhere else we haven't found (e.g. free text in an existing checklist item's notes field)?

> ✅ **Answered (2026-08-07) — Response2 B6.** Yes, add a Phase 1 requirements section, as a structured table (**category · requirement · priority · owner · notes**) with 16 rows: Must-have product requirements · Must-not-have ingredients or features · Intended claims · Claims not to pursue · Target pH or physical requirements where known · Sensory requirements · Packaging requirements · Target cost or commercial boundary · Target timeline · Target markets · Regulatory constraints · User/life-stage constraints · Benchmark or reference product · Known technical risks · Explicit exclusions · Other project assumptions. Note this is a **richer shape than Phases 2–4's requirement tables** (which have no category/priority/owner columns), so it is not simply a matter of filling in `PHASE_1.requirementSections` with the existing row model.

---

## Gate 3 — Product Concept & Claims

4 of 6 F1 items implemented (`SG03` in `gateReadiness.ts`), same pattern as Gates 1-2: Key Gate Check rows as the primary signal, plus a `checklistHasSelection` detail guard where a matching checklist section exists (`claimAreas`, `evidenceRoute`). Also wired the pre-existing Gate 03 Key Gate Check that wasn't one of the 6 F1-named items ("Gate 1-3 decision and open actions recorded") for the same reason as Gate 1's "constraints" row and Gate 2's "commercial planning" row.

2 items are not implemented. **Corrected 2026-07-31 (this paragraph previously said both were Conditional tier and therefore low priority — that was wrong for Q1):** `sg03-classification` ("Preliminary claim classification") is **Mandatory** in `gateReadiness.ts`, correctly so under the tier rule in the cross-cutting section above (its appendix wording carries no qualifier). It does not block today only because its check is `manual` — i.e. `pending`, so no data source exists to evaluate — not because of its tier. Wire it and it hard-blocks Gate 3 for real, which puts it in the SAME priority band as the still-open Mandatory items on Gates 1-2, not below them. Only Q2 is genuinely Conditional (never hard-blocks while its "high-risk/borderline" trigger is undefined).

### Q1. "Preliminary claim classification" — no field represents a claim's classification/risk tier (Mandatory)

`claimAreas` only lists benefit *wording* (Moisturising, Brightening, Anti-redness appearance, etc.) — there's no attribute anywhere marking a claim as, say, cosmetic vs. functional vs. medical-adjacent, or low-risk vs. high-risk.

**The workbook itself shows the team already does this classification informally, with nowhere to record the result:** the `claimAreas` option list is written defensively — `Stretch mark appearance` / `Scar appearance` / `Blemish appearance` / `Anti-redness appearance` all say *appearance* rather than a treatment verb, `Itch relief support` / `Barrier support` add *support*, and `Pregnancy suitable` / `Breastfeeding suitable` say *suitable* rather than *safe*. Each of those word choices IS a claim-classification decision (keeping the claim on the cosmetic side of the cosmetic/therapeutic line), made while transcribing the sheet and then lost, because no field captures it.

**Question:** should we add a classification field per selected claim area (e.g. a dropdown next to each `claimAreas` row), or is "preliminary claim classification" meant as a single project-level judgement (e.g. one field: "this concept's claims are/aren't borderline")?

> ✅ **Answered (2026-08-07) — Response2 B7: per-claim classification**, explicitly *not* project-level ("a single project-level classification would be too broad because different claims within one project can carry different risk"). Two controlled dropdowns per claim — **Claim category** (Cosmetic · Product performance · Sensory · Ingredient-level · Safety/tolerance · Environmental or sustainability · Professional or technical information · Borderline / therapeutic-adjacent · Therapeutic — not permitted within the cosmetic claim pathway · Other — Regulatory review required) and **Claim risk** (Low · Medium · High · Prohibited / not acceptable · Pending classification) — plus 9 further attributes: exact proposed wording · applicable SKU · applicable market · intended channel · evidence required · evidence status · Regulatory review required Y/N · approved wording · limitations or mandatory qualifiers. Both axes we offered as alternatives are wanted, as two separate fields.

### Q2. "Regulatory review of high-risk or borderline claims" — depends on the same undefined "high-risk/borderline" flag as Q1

This is the Gate 3 instance of the same gap `Business_Rules_Followup_Round2.md` §A1 already flags for "critical" — we don't yet have a confirmed definition of what makes a claim high-risk/borderline, so there's nothing to trigger this Conditional item on. Once Q1 (or Round 2's A1) is answered, this item likely follows directly.

> ✅ **Answered (2026-08-07) — Response2 C1, and it did follow directly from Q1 as predicted.** The trigger uses the per-claim classification from B7. Regulatory review is mandatory where: category = Borderline / therapeutic-adjacent · category = Therapeutic — not permitted · risk = High · the wording is not in the approved Claims Library · the claim varies from previously approved wording · the market imposes a specific restriction · the claim relates to pregnancy, breastfeeding, infant use, disease, treatment, prevention, healing or medical endorsement. **Dependency to note:** the "not in the approved Claims Library" condition cannot be evaluated until that library's content exists (F11's outstanding content input).

### Q3. Claim-support hard block on Published Information — the whole design is a dev/project-owner decision, not yet put to the SME team

Gate 3's list is followed by one more sentence, outside the numbered items: *"A claim may remain under development, but unsupported wording must not be marked as approved."* Previously this was only tracked (a "Supporting" register note, not enforced — see `Business_Rules_Confirmation_EN.md`'s NPD Front-End Roadmap section). **2026-07-27, the project owner asked to make this a real hard block**, explicitly flagging (per standing instruction) that every dev-made call along the way — even ones the project owner personally signed off on in the moment — should be written up here for the SME team to confirm, not left implicit in code comments.

**What was actually built**, so the team can review the whole shape of it, not just the headline rule:

1. **Published Information Approval** rows gained an optional **Claim ID** field, referencing a row in **Claim → Evidence Traceability**. Left blank, the row is treated as not making a specific claim (e.g. plain company information) and none of the below applies to it.
2. The Claim ID field is a **picker showing only claims already marked `Supported`** in Claim → Evidence Traceability — a still-`Pending` claim cannot be selected at all, even to note "this is the claim we intend to use once it's ready."
3. Selecting a Claim ID **auto-fills "Exact wording / technical statement" from that claim's own approved wording, and locks the field** — it can no longer be hand-typed while linked (to change it: unlink the claim, or edit the source wording on Claim → Evidence Traceability itself).
4. A row cannot be **saved** with its workflow state at "Approved for Release" or "Released" while its linked claim is not `Supported` — enforced both in the UI (Save disabled with a reason) and, authoritatively, in the API (a direct API call is rejected too).

**Questions for the team, on each design point above:**
- **(1)** Should linking a Claim ID be optional (today's behaviour), or should every row that states any product benefit be required to link one?
- **(2)** Should the picker really be restricted to `Supported` claims only, or should a still-developing (`Pending`) claim be linkable too — so the intended claim is documented early — with the hard block applying only at the point of actually reaching a released state (which is where rule (4) already bites)? Restricting the picker itself is stricter than the sentence strictly requires ("may remain under development" arguably means it should be *linkable* while developing, just not *releasable*).
- **(3)** Is auto-fill-and-lock the right level of strictness, or should content owners be allowed to adapt the wording per channel (e.g. shorten for a social media caption) as long as the underlying meaning is unchanged, with a save-time check that it still matches closely enough rather than a byte-for-byte lock?

> ⚠️ **Answered (2026-08-07) — Response2 D2. Three of the four design choices are changed; rework required.**
>
> - **(1) Claim ID becomes required**, not optional, for every external product-benefit, safety, efficacy, performance or suitability statement. It stays optional **only** for genuinely non-product corporate information containing no product claim or technical statement.
> - **(2) The picker must offer Developing/Pending claims** — "the purpose is to document the intended claim early", exactly the reading floated in the question. What a Pending claim must not allow is Approved for Release · Released · final artwork approval · external publication.
> - **(3) No absolute character-for-character lock.** Hold **master approved wording** and **proposed channel wording** side by side, plus a comparison/review status and reviewer approval. Minor adaptation is allowed where meaning, scope, qualifiers and evidence burden are unchanged; any material change must create a new or revised claim record. Automated similarity checking may be used **as a warning only** — final equivalence is confirmed by an authorised reviewer.
> - **(4) The release block is confirmed and widened:** the linked claim must be Supported **and approved for the relevant SKU, formula version, market and channel** before content can reach Approved for Release or Released.

---

## Gate 4 — Ingredient & RM Screening

6 of 7 F1 items implemented (`SG04` in `gateReadiness.ts`) — same Key-Gate-Check + detail-guard pattern as Gates 1-3, plus two new detail-guard kinds (`registerHasRows`, `bomHasLines`/`bomIdentityComplete`) that generalize cleanly to later gates too. 2 items open: Q2 (low priority — Conditional-adjacent escape valve, not yet enforced either way) and Q3 (a Mandatory item's mapping, added 2026-07-28 after review found it was never actually sent for confirmation):

### Q1. ~~"Allergen, impurity and contaminant review where relevant" — no checkable data exists~~ — **NO LONGER NEEDED (2026-07-26)**

> **Resolved without an SME round.** Wired to `registerRowsComplete: supplierRmEvidence ['allergenStatement','impurities']` — i.e. every screened raw material must have *something* recorded in both columns. This asserts only that they are **not empty**, never a judgement on the content (that would be the invented rule the original question was worried about). It is non-vacuous by design (an untouched register does not pass), and the item is Conditional tier, so it warns rather than hard-blocks. A stricter content rule would still need the team.

<details><summary>Original question (kept for the record)</summary>



`Supplier_RM_Evidence`'s `allergenStatement` and `impurities` columns are free text, not a status/enum — there's nothing to compare against a "bad values" list without inventing what counts as "reviewed" (a blank string? a specific keyword? a Y/N column that doesn't exist yet?).

**Question:** should we add a status column (e.g. Y/N/NA) next to `allergenStatement`/`impurities` in `Supplier_RM_Evidence` specifically for this check, or is this meant to stay a manual reviewer judgement call with no automated signal?

---

</details>

### Q2. "An unresolved possible match may permit Proceed with Conditions only where a qualified reviewer has assessed it as non-critical and created a controlled action" — not implemented at all, only just noticed (2026-07-27)

This sentence follows Gate 4's Required list in the appendix but was never analysed or wired — it isn't in `F1_Gate_Readiness_Mapping_Proposal.md` either. It describes a specific escape-valve rule for the Prohibited Ingredient Watch-list's `"REVIEW - possible formula match"` status (distinct from `"Prohibited - remove"`, which `sg04-no-remove` already hard-blocks unconditionally): an unresolved possible match should **block a plain Proceed**, and be passable only via **Proceed with Conditions**, and only when a qualified reviewer has assessed it as non-critical **and** a controlled action has been created for it.

**Current behaviour:** `sg04-no-remove`'s bad-values list only checks for `"Prohibited - remove"` — a row sitting at `"REVIEW - possible formula match"` does not block Gate 4 at all today, plain Proceed included. That is looser than the appendix describes.

**Why this isn't simply wired like the other items:** the two conditions in the sentence have no matching field yet —
- "a qualified reviewer has assessed it as non-critical" — the register has an `owner` (free text) and `evidenceLink`, but no explicit critical/non-critical assessment column.
- "created a controlled action" — is this a real linked `NextAction` record (the app's existing F8 workflow), or just a note in the register's own `notes` column?

**Question:** how should each of these be represented in the data model — e.g., a new `reviewerAssessment` (Critical/Non-critical) column on `Prohibited_Ingredients`, and should "controlled action" require an actual open `NextAction` linked to that row, or is a free-text note sufficient? Once that's answered, the enforcement itself follows the same soft-lock pattern already used for open Change Control records (F9/C4: blocks plain Proceed, requires acknowledgement, allowed only via Proceed with Conditions).

> ✅ **Answered (2026-08-07) — Response2 D3, with a fuller field list and a 4-way rule than we proposed.** Each flagged watch-list result gains: **Reviewer assessment** (Critical · Non-critical · Not a true match · Further information required — four values, not the two we suggested) · Reviewer · Review date · Rationale · Evidence link · **Linked Next Action ID** · Resolution status. **A genuine controlled Next Action is required; a note alone is not sufficient.** Enforcement per assessment: *Critical* hard-blocks both Proceed and Proceed with Conditions · *Further information required* blocks Proceed, allows Proceed with Conditions only with authorised acceptance and a linked controlled action · *Non-critical* blocks plain Proceed until assessment, rationale and action are recorded, then permits Proceed with Conditions · *Not a true match* may be closed once reviewer rationale and evidence are recorded.

---

### Q3. "Prohibited and restricted ingredient screen" → Key Gate Check "Restrictions, exclusions and supplier risks screened" — mapping assumed, never sent for confirmation (2026-07-28)

`sg04-prohibited-screen` (`gateReadiness.ts`) reads the `gateChecks` row **"Restrictions, exclusions and supplier risks screened"** (gate '04') as the sole signal for the F1 appendix item **"Prohibited and restricted ingredient screen"**. `F1_Gate_Readiness_Mapping_Proposal.md` marks this row "✅ Implemented" with no "Needs confirmation" note, unlike most other Gate 4 rows — the mapping was judged obvious from wording alone and wired directly, the same shortcut already reverted once for `sg01-owner` (see the "Gate readiness panel rebuilt" note, 2026-07-27: a dev-made interpretive call is not exempt from SME confirmation just because it looks obvious in the moment).

**Why it might not actually be a clean match:** the Key Gate Check's own wording bundles three distinct things — "restrictions," "exclusions," and "supplier risks" — screened together as one row. "Prohibited and restricted ingredient screen" in the F1 appendix could mean specifically the ingredient-level watch-list screen (`Prohibited_Ingredients`/`PB_Caution_Limits`, already separately enforced by `sg04-no-remove` and `sg04-pb-screen`), in which case this Key Gate Check row would be evidence of a *broader* screening step (including supplier risk, which is not an ingredient-prohibition matter at all), not a dedicated confirmation of the prohibited-ingredient screen specifically.

**Question:** does "Restrictions, exclusions and supplier risks screened" fully cover what the appendix means by "Prohibited and restricted ingredient screen," or is a narrower/separate signal needed (e.g. a Key Gate Check row split into an ingredient-screen-specific line, or relying only on `sg04-no-remove`/`sg04-pb-screen` for this item and dropping the `gateCheckDone` mapping)?

> ✅ **Answered (2026-08-07) — Response2 C2: a narrower signal is needed.** The suspicion above was correct. Keep *"Restrictions, exclusions and supplier risks screened"* as the **broader** Gate 4 check, and add a **separate Mandatory item: "Prohibited, restricted and caution ingredient screen completed"**, drawing directly from the automated watch-list results and the associated qualified review.

---

## Gate 5 — Formula Design & Development

6 of 8 F1 items implemented (`SG05` in `gateReadiness.ts`) — same Key-Gate-Check + detail-guard pattern as Gates 1-4, but the detail guard is new: a `requirementDone` check reading `ProjectData.requirements` (PHASE_2's `formulationDesign`/`efficacyProcess` requirement-table rows already matched most F1 wording almost verbatim). Plus the BOM checks relocated from Gate 4 (see that gate's note above). 2 items open, both low priority (never hard-block regardless of the answer):

### Q1. "Preservative strategy where applicable" — no data source and no defined trigger (Conditional)

None of Phase 2's requirement rows are preservative-specific. Even if they were, "where applicable" needs a trigger condition — same open gap noted for Gate 9's preservative item in the mapping doc.

**Question:** is "applicable" meant to key off a product-type flag (e.g. "contains water" / "aqueous formula") that doesn't exist in the data model yet? If so, where should that flag live — a new Phase 1 checklist option, or a BOM/costing field?

> ✅ **Answered (2026-08-07) — Response2 A3.** The trigger is: **water-containing, water-available, multi-use or otherwise microbiologically susceptible products.** N/A is permitted for genuinely anhydrous, self-preserving, sterile or single-use products **with a documented rationale**. So yes — it keys off a formula property the data model does not hold today; **where that property lives is our design call** (the team specified the rule, not the field). The same property also drives Gate 9's preservative-efficacy trigger, so it should be modelled once.

### Q2. "Costing or commercial feasibility status" — `CostingInputs` has no status field (Supporting)

`CostingInputs` (batchSizeKg, fillSizeG, targetUnits, packagingCostPerUnit, ...) is always pre-filled with non-blank defaults from project creation — there's no status/completion field to check, and inventing one (e.g. "values differ from the hardcoded defaults") would mean guessing what counts as "considered."

**Question:** should a status field be added to `CostingInputs` (e.g. Not Started/In Progress/Completed), or is this meant to stay a manual, un-tracked judgement call? Low priority either way — Supporting tier never blocks.

> ✅ **Answered (2026-08-07) — Response2 A3, closing line.** "Costing or commercial feasibility may remain **Supporting**, although the accountable project owner may still place the project on **Hold** where commercial feasibility is essential to continuation." The tier is settled and the escalation route is an existing mechanism (Hold), so no new blocking logic is needed. Whether to add a status field to `CostingInputs` was not answered and is now **ours to decide** — low impact either way.

---

## Cross-cutting (2026-07-22): Formula BOM gated on Supplier & RM Evidence

**Not an F1 item — a dev decision made while implementing Gate 4/5, confirmed with the user, not yet run past the SME team.** Following the same Gate 4 (ingredient screening) → Gate 5 (formula lock) sequencing already established (`registers.ts`'s `linkedGate` tags), the Formula BOM's Cosmetri raw-material picker (`BomCosting.tsx`) now only offers materials that already have a `Supplier_RM_Evidence` row — a manually-picked BOM line pointing at a material with no evidence record blocks Save (mirrors the existing duplicate/empty-raw-material guards).

**Full-formula Cosmetri import (`CosmetriImportModal.tsx`, `fromCosmetri` lines) is not blocked by this**, since a whole formula's composition doesn't go through the per-line picker — but it no longer silently bypasses the traceability goal either: importing now **auto-creates an identity-only `Supplier_RM_Evidence` stub row** (`rmCode`/`inciName`/`supplier`/`grade` filled from the import data) for any material that doesn't already have one, leaving the actual evidence columns (SDS/CoA/TDS/allergen/etc.) blank for R&I/Procurement to fill in afterward. This was the user's explicit choice over two alternatives (hard-blocking the import entirely, or leaving it fully exempt).

**Question for the team:** does auto-creating a stub evidence record on import match intended practice, or should a formula import instead require every material to already have a *complete* evidence record (hard block, no stub-creation) before it can be imported at all?

> ✅ **Answered (2026-08-07) — Response2 D4: the stub is "acceptable and preferred".** A formula import must not fail merely because the MBc360 evidence record has not been populated yet. **Five conditions apply, and three are not met by the current implementation:** the stub must be clearly labelled **"Incomplete — evidence review required"** (not implemented) · it must **not** default to Approved for Use (already the case) · missing evidence must appear in **Gate Readiness** (not implemented) · **Gate 4 must not pass until all applicable raw materials are adequately reviewed or formally accepted through a controlled conditional decision** (not implemented — today Gate 4 does not read stub completeness at all) · Gate 7 final safety approval must use the completed evidence status · **Gates 10 and 11 must not rely on unresolved identity-only stubs.**

---

## Cross-cutting (2026-07-28): "Prepared, reviewed and approved sign-off" — applies to all 12 gates, not one

**Not specific to any single gate — pulled out of the Gate 7 section because it turned out to affect every gate equally.** The F1 appendix (`docs/rounds/2026-07-21-sme-reply-F1-F14.txt`) closes **every one of the 12 gates'** Required lists with the same line: "Prepared, reviewed and approved sign-off." (worded "...review closure" for Gate 12 only). This had previously been read as referring to the app's existing PHASE-closure sign-off (`phaseCompletionChecklist`'s Prepared/Reviewed/Approved roles, `SignOffBlock`) and was deliberately left un-duplicated per gate — see the note above `GATE_READINESS` in `gateReadiness.ts` for that history.

**Decision (made by the project owner, not yet seen by the SME team):** this is a **per-GATE** requirement, distinct from the existing per-PHASE sign-off block. Concretely:

- It is satisfied when that gate's own **Phase Gate Flow row** has both **Owner** and **Evidence link** filled in — i.e. a named person has taken responsibility for the gate and left a link to their review evidence.
- Wired as a Mandatory hard-block item on **all 12 gates** (`sg01-signoff` … `sg12-signoff` in `gateReadiness.ts`).
- **Enforcement consequence:** a gate's decision can only be recorded as **Proceed** (or **Proceed with Conditions**) once Owner + Evidence link are filled in, same as any other Mandatory item.
- This is separate from, and does not replace, the existing PHASE-level sign-off (`SignOffBlock` — Prepared by / Reviewed by / Approved by, 3 named roles) that already gates a whole Phase's completion (B3). That phase-level block is unchanged.

**Two other readings were considered and rejected before landing on this one:**
- Checking a field that's guaranteed non-empty elsewhere (the way `sg01-owner` once, briefly, used `identityFieldFilled`) — rejected as vacuous; `Owner`/`Evidence link` on a gate record start blank, so this isn't that case.
- Adding a new Key Gate Check row per gate instead (the Gates-1-6 pattern for "an explicit confirmation action") — rejected in favor of the gate row's own fields, which already exist and don't require a new tick-box.

**Question for the team: is this reading correct — yes or no?** Specifically: (1) is "Owner + Evidence link filled in on the gate's own row" the right evidence for this item, across all 12 gates equally, and (2) should it truly hard-block the gate decision (no Proceed until both are filled), or did you intend something looser (e.g. a warning, not a hard block)? If the reading is wrong, please describe what evidence you actually meant.

> ⚠️ **Answered (2026-08-07) — Response2 D1: "the current implementation is not sufficient."** The half we got right: it **is** a per-gate requirement, distinct from the phase-level block, and it **does** hard-block the gate decision. The half we got wrong: **Owner + Evidence link is not equivalent to Prepared, Reviewed and Approved.** Each gate must carry **three distinct recorded sign-offs** — Prepared by, Reviewed by, Approved by — each capturing **authenticated user · role · date/time · decision · record version · comment where required**. The phase-level sign-off block remains as an additional phase-closure approval and is **not** replaced. Where risk is low the same person may prepare multiple gate records, but **the reviewer or approver must be independent for safety-, regulatory-, claims- or release-critical decisions** (consistent with F6's "contributors cannot approve their own approval-critical work").
>
> **Rework:** `sg01-signoff` … `sg12-signoff` currently read the gate row's `owner`/`evidenceLink`. They need a real gate-level sign-off record instead — closest existing model is the phase `SignOffBlock` plus the F6 electronic-approval field list. This is the largest single item in the round.

---

## Gates 6–12 (added 2026-07-26)

**Status:** Gates 6, 7, 8, 9 and 12 are now **fully wired** (every Mandatory item hard-blocks), and Gates 10–11 are wired except the items below. Nothing in this section was previously asked, because when this document was written Gates 6–12 had not been analysed yet. Two questions that *were* raised in `F1_Gate_Readiness_Mapping_Proposal.md`'s "Needs confirmation" column for Gate 7 have since been answered from the workbook itself and need no SME round:

- *"At Gate 7, does the Pregnancy/Breastfeeding caution screen apply to **every** project, or only Skincare-for-Two ones?"* → ~~The F1 appendix lists the Gate 7 item as **Mandatory and unconditional**, unlike the Gate 4 version which is Conditional on the trigger. It is now enforced unconditionally at Gate 7.~~ ⚠️ **That reading was wrong — corrected by the team 2026-08-07 (Response2 E1).** It is **not** unconditional: it is mandatory **when Pregnancy, Breastfeeding or Postpartum is selected** (same trigger as Gate 4); **infant-only products trigger the Infant/Baby Safety pathway instead** (consistent with F2); general products **record N/A with a rationale** where neither pathway applies. This is a concrete instance of the standing lesson that inferring a rule from the *absence* of a qualifier is a guess, not a reading — the same mistake as the two Gate 3 tier promotions reverted on 2026-07-27.
- ~~*"Is a separate **gate-level** safety sign-off needed, or is the phase-level Prepared/Reviewed/Approved block sufficient at Gate 7?"*~~ — **Answered by the SME's own Gate 7 item order (2026-07-28): both are wanted.** The list the team provided names "Prepared, reviewed and approved sign-off" as its own, 10th, distinct line — separate from "Required safety reviewer approval" (the gate-level Final Safety Sign-off `owner`/`decisionDate`, already wired as `sg07-reviewer`). So the original guess (gate-level Final Safety Sign-off substitutes for the phase-level block) was wrong — this turned out to affect all 12 gates, not just Gate 7, so it's now its own cross-cutting section below ("Prepared, reviewed and approved sign-off" applies to every gate) rather than a Gate-7-only note.

**Also resolved without an SME round (2026-07-26): every gate's own Key Gate Check rows are now enforced at the gate level, not just at phase close.** Rule **B3(b)** — already confirmed by the team ("All Key Gate Checks for the phase = Done/Y (or N/A)" is mandatory) — applies to *every* Key Gate Check row, not a curated subset. A completeness sweep found 3 of the 36 Key Gate Check rows (12 gates × 3 rows each) had never been given their own gate-level check, even though B3(b) already made them mandatory in effect: Gate 7's "Pregnancy/breastfeeding and baby-contact screen completed where triggered", and all three of Gate 10's rows ("Evidence hierarchy applied and claims wording checked", "Countries/regulatory pathway matched and PIF/evidence file mapped", "Approved wording / limitations recorded") — Gate 10 was the widest gap, having none of its three rows wired — plus Gate 11's "Launch sign-off completed and blockers recorded". These are now wired the same way as the earlier `sg01-constraints`/`sg02-commercial`/`sg03-decision`/`sg05-decision` rows: moving an already-confirmed requirement earlier (gate-level instead of phase-level), not inventing a new one, so no SME question was needed.

### Q1. "No unresolved critical safety finding" (Gate 7) — no separate field exists for it

Gate 7 is now enforced by requiring **all 10 Final Safety Sign-off questions** to be Completed (including the last one, "Final safety release"), plus a safety decision recorded against every ingredient in the safety matrix. We treat that as being the same thing as "no unresolved critical safety finding" — there is no separate "critical finding" flag anywhere in the workbook.

**Question:** is that acceptable, or do you want a **distinct field** (e.g. a "Critical safety finding: Yes/No + description" row) that must be explicitly cleared before Gate 7 can pass? This links to Round-2 question **A1** (the definition of "critical").

> ✅ **Answered (2026-08-07) — Response2 E1: a distinct control is required.** The Final Safety Sign-off alone is not sufficient. Add: **Critical safety finding identified (Yes/No) · Finding description · Affected ingredient/formula/use context · Severity · Required action · Owner · Status · Safety reviewer conclusion · Evidence link.** **Gate 7 cannot pass while any critical safety finding is open.** (`sg07-no-critical` therefore stops sharing `sg07-final-safety`'s check and gets its own data source, as the config comment anticipated.)

### Q2. "Applicable regulatory checklist (per market)" (Gate 10) — only the ASEAN checklist exists

The app has a complete ASEAN PIF checklist, but the non-ASEAN equivalents (EU CPSR, Australia, US) are the **F10 / C5 "Market Dossier Profile"** work that is confirmed in principle but not yet supplied as content. We have deliberately **not** enforced the ASEAN checklist for all projects, because that would wrongly block a product that is not being sold in ASEAN.

**Question:** until the per-market profiles exist, should Gate 10 (a) stay unenforced on this item, (b) enforce the ASEAN checklist only for projects whose markets include an ASEAN country, or (c) something else?

> ✅ **Answered (2026-08-07) — Response2 E2: option (b), plus an interim record.** Enforce the ASEAN checklist **only where an ASEAN market is selected**. For non-ASEAN markets, require a temporary **Regulatory Checklist Status** capturing: applicable market · required dossier type · owner · checklist or evidence link · status · Regulatory approval. Explicitly: **"the absence of a built-in country template should not mean the item is unenforced"** — Regulatory may link an approved external checklist until the app profile is configured. So option (a) is rejected even as a stopgap.

### Q3. Three items are per-market and need the F4 decision first

These cannot be enforced at project level at all, because a project can legitimately be approved in one market and pending in another (rule A1/C5):

| Gate | Item |
|---|---|
| 10 | Regulatory approval |
| 11 | Gate 10 complete for the relevant market |
| 11 | Launch approval |

A project-level check would either pass as soon as **one** market is approved (too lax) or block while **any** market is pending (too strict). Launch approval already has a real per-market hard block (PIF must be Approved — C5) in the Market Tracking screen; what is missing is how a per-market state should feed the **gate**'s own readiness.

**Question:** when a project sells into several markets, should Gate 10/11 be considered "ready" (a) only when **every** market is approved, (b) as soon as **any** market is approved, with the rest tracked separately, or (c) should the gate itself become per-market (which is the larger F4 change)?

> ⚠️ **Answered (2026-08-07) — Response2 E3(a): option (c), the larger change.** "Gate 10 and Gate 11 should operate **per market**, as previously confirmed." Each active market carries its own: Gate 10 readiness · dossier/PIF status · claims approval · Regulatory approval · Gate 11 readiness · launch approval · approval dates · **applicable formula version** · **applicable artwork version**. Overall project status shows one of: *No market approved · Some markets approved · All active markets approved · Market transition in progress*. Explicitly: **"one approved market must not cause all markets to appear ready."** This is the F4 work — previously deferred as heavy data-model change — and it is now unblocked and required.

### Q4. "Change controls closed or formally accepted" (Gate 11) — already enforced by a different mechanism

An open Change Control record **already** soft-locks the gate today through rule C4/F9 (it blocks a plain Proceed and requires an explicit acknowledgement to record Proceed with Conditions). Adding a second, readiness-level check for the same thing would either duplicate it or contradict it.

**Question:** is the existing C4/F9 soft-lock what you meant by this appendix item, or did you intend a **separate, harder** requirement at Gate 11 (i.e. no open change may exist at all, with no acknowledgement escape)?

> ✅ **Answered (2026-08-07) — Response2 E3(b): neither — it is impact-dependent.** The existing soft lock is suitable for low- and medium-risk open changes, but **"Gate 11 requires more than a duplicate warning. It must evaluate the impact classification and closure status of each open Change Control."** Rules: *Critical or launch-impacting* → **hard-blocks launch** · *formula, artwork, claims, safety, regulatory, packaging or release-impacting* → **hard-blocks unless implementation and verification are complete** · *low-risk administrative* → may permit Proceed with Conditions after authorised acknowledgement (today's behaviour) · *completed, rejected, cancelled or superseded* → does not block, provided the final disposition is recorded. So the answer is not "duplicate" and not "blanket harder": Gate 11's readiness must read each open change's impact classification, which means the Change Control record needs one.


---

## ✅ Round 4 — CLOSED 2026-08-24 (raised 2026-08-07 → 2026-08-09)

> **Cả 33 câu đã có đáp án.** Bản trả lời: `docs/rounds/2026-08-24-sme-reply-round4.md`; bản ghi có thẩm quyền: `Business_Rules_Confirmation_{EN,VN}.md` → **Phụ lục 3 (24/08/2026)**. Mỗi câu dưới đây kết bằng một khối `> ✅ **Đã trả lời (24/08/2026)**` tóm tắt đáp án và nói nó là ✅ xác nhận, ⚠️ đảo ngược, hay 🆕 xây mới.
>
> **Mọi tag `[ASSUMPTION: R4-Qn]` đã được gỡ khỏi code.** Nơi nào đáp án mâu thuẫn với hành vi đã ship thì chỗ đó mang `R4-REWORK: câu …` (in square brackets, with the sent question number) — không phải một giả định đang chờ, mà một quy tắc đã chốt và một đoạn code biết là sai. Thứ tự xử lý: `docs/plans/Round4_Implementation_Roadmap.md`.
>
> **Con số đáng nhớ:** 20 chỗ phải làm lại · 6 mảng xây mới (chữ ký per-gate · luồng infant 6 gate · 3 tập dữ liệu cấp công ty · mô hình revision claim · vòng đời per-market · 5 trường đánh giá tường minh) · 7 mục độc lập làm song song được · 1 câu (20) không phải sửa gì.

**Everything above this line is closed.** The entries below follow the standing rule, sharpened by the project owner on 2026-08-09: *do not speculate; speculate only where the signal is overwhelming; and put every speculation on this list for the SME to confirm — kept if confirmed, fixed if not.*

**Conventions for this round:**

- Every entry has a **stable ID** (`R4-Q1` …). This file is the **only** question list; other documents reference these IDs instead of keeping a parallel list of their own.
- The decision site — in code and in docs — carried a grep-able tag `[ASSUMPTION: R4-Qn]`, so "list every unconfirmed assumption" was a search, not a manual audit. On closure each tag was either removed (answer confirms the code) or replaced by `R4-REWORK: câu …` (in square brackets, with the sent question number) (answer contradicts it).
- Each entry ends with **"Nếu trả lời khác thì sửa ở đâu"** naming the file/function, because Round 3 showed that locating a shipped wrong assumption is the slow part. That line is what made the 2026-08-24 closure pass mechanical rather than archaeological — it earned its keep and should stay a convention.

**Status:** 🔴 = already shipped on this assumption (wrong answer means rework) · 🟡 = designed, not yet built (wrong answer means redesign, no rework). *Retained as written on 2026-08-12 — the ✅ block on each entry carries what actually happened.*

**Bản gửi đi:** [`../rounds/2026-08-12-our-questions-round4.md`](../rounds/2026-08-12-our-questions-round4.md) — viết bằng ngôn ngữ nghiệp vụ, đánh số 1–36, gộp thêm 3 câu còn tồn từ vòng 21/07 (A1 "critical" · A2 Infant pathway · A3 kết thúc version cũ). Cột **Gửi số** dưới đây là cầu nối: khi SME trả lời "5 — option (b)" thì biết ngay nó đóng câu nội bộ nào. Câu **1** trong bản gửi gộp `R4-Q2` với A2 vì hai câu là hai mặt của cùng một lỗ hổng.

| ID | Chủ đề | Trạng thái | Gửi số |
|---|---|---|---|
| R4-Q1 | Gate 7 — "restricted/caution assessment closed" nghĩa hẹp hay rộng | 🔴 | 5 |
| R4-Q2 | Gate 7 — Compartment 3 có đúng là Infant pathway SME muốn không (lỗ hổng đã đóng 12/08) | 🔴 | **1** |
| R4-Q3 | Ngưỡng chặn Gate 4 vs Gate 7 của cùng một sổ caution | 🔴 | 6 |
| R4-Q4 | `openChangeControl` — bỏ vế *"or should be opened"* | 🟡 | 8 |
| R4-Q5 | `humanStudyPlanned` — cái gì đánh dấu "đã dự định làm study" | 🟡 | 9 |
| R4-Q6 | 3 trigger Gate 12 ↔ option nào của checklist Post-Market Sources | 🟡 | 10 |
| R4-Q7 | Gate 3 — "purely administrative change" gồm những loại nào | 🟡 | 11 |
| R4-Q8 | Gate 9 — "major reformulation" và "process/site change" đọc từ đâu | 🟡 | 12 |
| R4-Q9 | **Cross-cutting** — dữ liệu của trigger *chưa được ghi* thì tính là đã trigger hay chưa | 🔴 | 7 |
| R4-Q10 | Gate 12 — mốc "scheduled post-launch review", và "đã launch" khi nhiều thị trường | 🟡 | 13 + 14 |
| R4-Q11 | Gate 12 — "product category / market / company policy" nào bắt buộc PV/PMS | 🟡 | 4 |
| R4-Q12 | Gate 12 — tier của "Product-performance feedback" và "Market feedback" | 🟡 | 15 |
| R4-Q13 | Ghi N/A kèm lý do có bắt buộc cả khi trigger không kích hoạt? | 🟡 | 16 |
| R4-Q14 | Cờ rủi ro thành phần là thuộc tính của nguyên liệu hay của dự án | 🟡 | 17 |
| R4-Q15 | Gate 10/11 — chữ ký 3 vai trò là mỗi thị trường một bộ hay một bộ chung; Phase 4 đóng thế nào | 🟡 | 18 |
| R4-Q16 | Cột `Claim category` sẵn có trên SKU Claims / PIF Register vốn ghi gì | 🟡 | 19 |
| R4-Q17 | Trường Gate 1 để tuỳ chọn lúc tạo dự án, bắt buộc ở Gate 1 | 🔴 | 20 |
| R4-Q18 | Bảng requirements Phase 1 — giá trị của cột Priority, và bao nhiêu dòng phải xong | 🔴 | 21 |
| R4-Q19 | Hai option list của B1/B2 trình bày dạng bảng checklist như 6 bảng sẵn có của workbook, và được chọn nhiều giá trị | 🔴 | 22 |
| R4-Q20 | Hai item do dev tự thêm (`sg02-product-type`, `sg07-matrix-rows`) đang hard-block gate mà chưa từng được hỏi | 🔴 | 23 |
| R4-Q21 | `initialTargetMarkets` trùng `Countries / Markets` bắt buộc lúc tạo dự án; B3 trả lời trên tiền đề ta nêu sai | 🔴 | 24 |
| R4-Q22 | Map option Target Users sang Vulnerable group — 5 cặp đổi tên + 8 option không map | 🔴 | 25 |
| R4-Q23 | Sổ Claim → Evidence Traceability thuộc gate nào — lệch với dòng SG05/SG08 của roadmap | 🔴 | 26 |
| R4-Q24 | C1 — bằng chứng nào là "đã Regulatory review"; 4/7 điều kiện chưa kiểm được | 🔴 | 27 |
| R4-Q25 | Claims Library ở cấp công ty hay cấp dự án, và claim có bắt buộc trỏ tới entry không | 🔴 | 28 |
| R4-Q26 | D1 — 5 điểm chưa nói: record version của cái gì · comment bắt buộc khi nào · gate nào là "critical" · độc lập nghĩa là gì · chặn ở thời điểm nào | 🔴 | 29 |
| R4-Q33 | A3 — claim `Cosmetic` có cần bằng chứng product-level không · trạng thái costing đọc từ đâu | 🔴 | 36 |
| R4-Q32 | E2 — giá trị Status/Regulatory approval của sổ per-market · "Other - specify" là ASEAN hay không · có buộc đủ 6 trường | 🔴 | 35 |
| R4-Q31 | E3(b) — "Critical" là High? · change chưa phân loại có chặn? · "final disposition" gồm gì · "authorised acknowledgement" là bước nào | 🔴 | 34 |
| R4-Q30 | E1 — sổ Critical Safety Findings: giá trị Severity/Status · "Required action" có phải controlled action · dòng chưa phán định có chặn | 🔴 | 33 |
| R4-Q29 | D3 — "flagged" gồm status nào · giá trị Resolution status · "authorised acceptance" là gì · dòng chưa đánh giá có được PwC gỡ · có áp cho PB Caution Limits | 🔴 | 32 |
| R4-Q28 | D4 — "applicable" gồm nguyên liệu nào · trạng thái "đã cân nhắc, không dùng" · "controlled conditional decision" là PwC hay trường riêng | 🔴 | 31 |
| R4-Q27 | D2 — 4 quyết định trong phần vừa xây (ngưỡng chặn ở release · 3 giá trị so sánh wording · khác biệt nào tính · "material change" chỉ chặn chứ không tự tạo claim mới) + 2 vế chưa có chỗ gắn (artwork approval · external publication) | 🔴 | 30 |

---

### Nhóm 1 — Phát sinh từ bản sửa Gate 7 (đã ship 2026-08-07)

#### ✅ R4-Q1 · Gate 7 — "restricted/caution assessment closed" nghĩa hẹp hay rộng 🔴

**Đã đổi gì:** `sg07-caution-closed` từ **Mandatory + không điều kiện** thành **Conditional + trigger `skincareForTwo`**, nên nay chỉ chặn Gate 7 với dự án có chọn Pregnancy / Breastfeeding / Postpartum.

**Vì sao phải đổi:** register `pbCautionLimits` là `mode: 'fixed'`, seed sẵn 12 dòng ở `productStatus: 'Not assessed'` — mà giá trị này nằm trong `badValues` của check. Hệ quả: **mọi dự án**, kể cả sản phẩm cho người lớn thông thường, không thể qua Gate 7 cho tới khi có người đi hết 12 dòng của sổ caution dành cho thai kỳ. Đúng hành vi không-điều-kiện mà E1 nói là sai.

**Chỗ suy đoán:** E1 viết *"the pregnancy/breastfeeding assessment at Gate 7"*. Trong app có **hai** item có thể ứng với câu đó:

| Item | Đọc gì | Đã làm gì |
|---|---|---|
| `sg07-caution-closed` — "Restricted/caution ingredient assessment closed" | mọi dòng **PB Caution Limits** đã resolved | đổi thành Conditional |
| `sg07-screen-check` — "Pregnancy/breastfeeding and baby-contact screen completed where triggered" | dòng **Key Gate Check** của Gate 07 | giữ Mandatory — nó đã có đường NA-kèm-lý-do, đúng điều E1 yêu cầu cho sản phẩm thông thường |

Chúng tôi đọc cái thứ nhất là cái E1 nói tới, vì nó chính là cái đang bắt mọi dự án phải làm sổ PB.

**Điều cần kiểm:** chữ trong phụ lục F1 là *"restricted/caution assessment closed"* — đọc **rộng hơn** "pregnancy/breastfeeding". Nó chỉ mang tính thai kỳ trong app vì check được trỏ vào sổ PB. Nếu ý các anh là **một đánh giá restricted/caution tổng quát vẫn phải áp cho mọi dự án**, thì việc hạ xuống Conditional đã gỡ mất phần cover đáng lẽ phải giữ.

**Câu hỏi:** "restricted/caution assessment closed" ở Gate 7 nghĩa là **(a)** riêng đánh giá thai kỳ/cho con bú — thì thay đổi trên là đúng; hay **(b)** một đánh giá restricted/caution tổng quát cho mọi dự án, còn phần thai kỳ là một item Conditional riêng chồng lên?

**Nếu trả lời (b):** `gateReadiness.ts` → `sg07-caution-closed` quay lại Mandatory, và thêm một item Conditional riêng cho phần PB; cần một register hoặc cột mới cho phần restricted/caution tổng quát, vì hiện chỉ có sổ PB.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 5.** ⚠️ **Option (b) — hành vi đã ship là sai shape.** Gate 7 đòi một đánh giá restricted-and-caution **tổng quát cho mọi sản phẩm**; màn hình Pregnancy/Breastfeeding là *lớp điều kiện bổ sung*, và Infant/Baby Safety là lớp thứ ba. Một item Conditional trên `skincareForTwo` phải tách thành ba, và lớp general chưa có register nào — `prohibitedIngredients` và `pbCautionLimits` là tất cả những gì đang có. Xem Phụ lục 3 Phần 6.

#### ✅ R4-Q2 · Gate 7 — sản phẩm chỉ cho trẻ sơ sinh hiện không có đánh giá nào 🔴

E1 có ba vế, mới làm được vế đầu:

1. ✅ đánh giá thai kỳ/cho con bú thành Conditional theo trigger maternal;
2. ❌ **sản phẩm chỉ cho trẻ sơ sinh phải đi Infant/Baby Safety pathway** — nội dung pathway là câu **A2 của Vòng 2**, chưa có trả lời, nên không có gì để định tuyến tới;
3. ❌ **sản phẩm thông thường ghi N/A kèm lý do** — hiện chỉ có dòng Key Gate Check `sg07-screen-check`, là một cái tick chung cho cả màn hình chứ không phải lý do theo từng mục.

**Điều phải báo rõ:** kiểm tra code cho thấy Phase 3 **đã có sẵn** requirement section `infantSafety`, tiêu đề *"Compartment 3 - Infant / Baby-Contact Safety"*. Nhưng nó chỉ được kiểm bên trong `skincareForTwoIncompleteSections()`, mà hàm này thoát ngay khi trigger maternal không active:

```ts
const triggers = skincareForTwoTriggers(project);
if (triggers.length === 0) return [];   // ← sản phẩm chỉ-cho-trẻ-sơ-sinh thoát ở đây
```

Nên dự án chọn `Infant 0+` mà không chọn maternal thì **section an toàn cho trẻ sơ sinh không bao giờ bị đòi** — dù nó tồn tại đầy đủ trong config. Trước 2026-08-07 nó còn được che **tình cờ** bởi `sg07-caution-closed` chặn không điều kiện; bản sửa ở R4-Q1 gỡ cái chặn oan đó và làm lỗ hổng này lộ ra thật.

**Câu hỏi:** trạng thái tạm này có chấp nhận được trong lúc chờ A2 không, hay sản phẩm chỉ-cho-trẻ-sơ-sinh phải tiếp tục bị chặn Gate 7 bằng bằng chứng nào đó đang có? Nếu có, xin nêu rõ là cái nào.

> Phương án còn lại — giữ nguyên chặn không-điều-kiện tới khi A2 về — sẽ tiếp tục chặn oan mọi dự án general-adult, đúng điều E1 bác bỏ. Nên đây là chọn giữa hai cái sai, và chúng tôi chọn cái không chặn oan, rồi báo cáo lỗ hổng thay vì che nó.

**Nếu trả lời "phải chặn":** `gateProgress.ts` → `skincareForTwoIncompleteSections()`, bỏ điều kiện thoát sớm cho nhánh `infantSafety` và cho nó trigger riêng theo `Infant 0+`.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 1.** ✅ **Compartment 3 đúng** — "Retain Compartment 3 as the core Gate 7 Infant & Baby Safety assessment… Existing controls INF-01 to INF-08 remain appropriate", và chặn cứng ở Gate 7 được xác nhận nguyên văn. ⚠️ **Nhưng nó là cấu phần CUỐI** của một luồng trải Gate 2, 4, 5, 6, 7, 8–9 và 10; sáu gate kia mang yêu cầu app chưa có gì cả. Xem Phụ lục 3 Phần 7.

#### ✅ R4-Q3 · Ngưỡng chặn Gate 4 vs Gate 7 của cùng một sổ caution 🔴

`sg04-pb-screen` trước đây là Conditional nên không bao giờ chặn được; nay chặn thật khi trigger maternal active. Ngưỡng của nó **cố ý hẹp hơn** Gate 7:

| Gate | Item | Chặn khi |
|---|---|---|
| 4 | `sg04-pb-screen` | có dòng ở `"Needs Safety Review"` hoặc `"Needs Regulatory Review"` — **không** tính `"Not assessed"` |
| 7 | `sg07-caution-closed` | còn bất kỳ dòng nào ở `"Not assessed"`, `"Exceeds limit - reformulate"`, `"Needs Safety Review"`, `"Needs Regulatory Review"` |

Nghĩa là dự án maternal **không** bị chặn ở Gate 4 ngay ngày đầu; chỉ khi có người thực sự đẩy một dòng lên "cần review". Việc đóng đủ mọi dòng là nhiệm vụ của Gate 7. Cách chia này theo mô hình *Gate 4 sàng lọc — Gate 7 đóng hồ sơ*, nhưng đó là suy luận của chúng tôi, không phải điều phụ lục nói.

**Câu hỏi:** cách chia này có đúng ý không, hay Gate 4 cũng phải đòi mọi dòng được đánh giá trước khi qua?

**Nếu Gate 4 cũng phải đòi đủ:** `gateReadiness.ts` → thêm `'Not assessed'` vào `badValues` của `sg04-pb-screen`.

---


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 6.** ⚠️ **Ngưỡng Gate 4 của ta quá lỏng.** Gate 4 vừa sàng lọc **vừa disposition** mọi ứng viên, mỗi dòng vào 1 trong 6 giá trị, và **không được pass khi còn dòng chưa đánh giá**. Phần close-out đầy đủ vẫn dành cho Gate 7. PwC ở Gate 4 được phép dưới 4 điều kiện. Xem Phụ lục 3 Phần 6.

### Nhóm 2 — Ánh xạ trigger sang dữ liệu (mới thiết kế, chưa build)

> Toàn bộ nhóm này đến từ `docs/rules/F1_Conditional_Triggers.md`. A3 cấp **điều kiện** trigger; những câu dưới đây là chỗ chúng tôi phải tự chọn **dữ liệu nào trong app** đại diện cho điều kiện đó. Ánh xạ kiểu này trông như việc cơ học nhưng là diễn giải — đúng loại đã sai hai lần trước đây (`sg01-source`, `sg01-owner`).

#### ✅ R4-Q4 · `openChangeControl` — bỏ vế *"or should be opened"* 🟡

**Luật (A3):** *"Mandatory where a Change Control record has been opened **or should be opened** because of the post-market finding."*

Vế thứ hai là phán định của con người — không dữ liệu nào đánh giá được "lẽ ra phải mở". Chúng tôi định **chỉ cài vế thứ nhất** (có record đang mở, theo `isChangeOpen()` của luật F9), còn vế thứ hai để item hiện ra như một lời nhắc khi Gate 12 có ghi nhận post-market finding.

**Câu hỏi:** cắt bớt như vậy có chấp nhận được không? Hay cần một bước xác nhận tường minh kiểu *"đã xem xét và kết luận không cần mở Change Control"* để vế thứ hai cũng được ghi nhận?

**Nếu cần bước xác nhận:** thêm một dòng Key Gate Check ở Gate 12, hoặc một cột trên bảng post-market.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 8.** ⚠️ **Không cắt bớt — ghi lại phán định.** Thêm bước tường minh **"Change Control required? → Yes / No / Pending assessment"** kèm reviewer · review date · rationale · Change Control ID liên kết (khi Yes) · evidence link. **Pending assessment chặn việc đóng post-market finding.** Được nêu rõ là tốt hơn "chỉ dựa vào một lời nhắc". Xem Phụ lục 3 Phần 10.

#### ✅ R4-Q5 · `humanStudyPlanned` — cái gì đánh dấu "đã dự định làm study" 🟡

**Luật (A3):** *"Mandatory **before** any internal or external study involving human participants…"*

Chữ *"before"* nghĩa là phải bắt được **ý định** làm study, không đợi tới lúc đã duyệt. Ba nguồn có sẵn, chúng tôi chọn nguồn 1:

| Nguồn | Nhận xét |
|---|---|
| ✅ Register **Study Protocol Setup** có `plannedValue` được điền | gần nghĩa "đã có kế hoạch" nhất. Lưu ý register này `mode: 'fixed'`, rows seed sẵn — nên phải kiểm cột có giá trị chứ không phải "có row" |
| ❌ `studyApprovals` có bản ghi | chỉ xuất hiện **sau** khi study tới bước duyệt — muộn hơn chữ "before" |
| ❌ Phase 3 requirement `humanStudy` | chính là cái item này đang kiểm — dùng làm trigger sẽ thành vòng lặp |

**Câu hỏi:** "một nghiên cứu đã được dự định" nên được đánh dấu ở đâu? Nguồn 1 có đúng không, hay các anh muốn một trường tường minh kiểu *"Dự án này có nghiên cứu trên người: Có / Không"*?

**Nếu muốn trường tường minh:** thêm trường vào Phase 3 hoặc `ProjectIdentity`, và `isReadinessTriggerActive()` đọc trường đó.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 9.** ⚠️ **Cần trường tường minh**, đúng phương án ta nêu như lựa chọn thay thế: **"Human-participant study planned? → Yes / No / Undecided"**, rà soát ở Gate 8. Tạo một Study Protocol **tự động đặt thành Yes** — nên nguồn 1 vẫn dùng, chỉ là một đầu vào chứ không phải toàn bộ trigger. **Undecided phải ngăn Gate 8 đóng.** Xem Phụ lục 3 Phần 10.

#### ✅ R4-Q6 · Ba trigger Gate 12 ↔ option nào của checklist Post-Market Sources 🟡

Checklist **Post-Market / PV-PMS Feedback Sources** (Gate 12) có 16 option. A3 cấp trigger cho 3 item bằng văn xuôi; chúng tôi tự ánh xạ sang option cụ thể:

| Item | Luật (A3) | Option chúng tôi chọn |
|---|---|---|
| `sg12-performance` | *"product efficacy, consumer experience, product failure or claim performance is part of the post-market review scope"* | `Formula issue` · `Quality issue` · `Product optimisation` · `Claim question` |
| `sg12-feedback` | *"complaint, customer issue, distributor request, claim challenge or recurring performance concern is recorded"* | `Complaint` · `Consumer feedback` · `Distributor feedback` · `Claim question` |
| `sg12-pv-pms` | *"safety signal … complaint trend …"* | `Adverse event / PV signal` · `PMS trend` · `Complaint` |

16 option đầy đủ: `Consumer feedback` · `HCP feedback` · `Distributor feedback` · `Retailer feedback` · `Sales feedback` · `Social media feedback` · `Complaint` · `Adverse event / PV signal` · `PMS trend` · `Claim question` · `Packaging issue` · `Formula issue` · `Quality issue` · `FAQ update` · `CAPA` · `Product optimisation`.

**Câu hỏi:** ba tập option trên có đúng không? Cụ thể: `HCP feedback` / `Retailer feedback` / `Sales feedback` / `Social media feedback` có tính là *"customer issue"* cho `sg12-feedback` không? `CAPA` và `Packaging issue` hiện không thuộc tập nào — có đúng vậy không?

**Nếu ánh xạ sai:** `gateProgress.ts` → `isReadinessTriggerActive()`, sửa danh sách option của trigger tương ứng.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 10.** ⚠️ **Ánh xạ được chấp nhận nhưng bản thân danh sách là sai.** 16 option đang trộn ba khái niệm và nên tách thành **Feedback source** (9) · **Issue type** (8) · **Resulting action** (6). HCP, retailer, sales và social media đều tính là market feedback; **CAPA là hành động kết quả, không phải nguồn**. Xem Phụ lục 3 Phần 8.

#### ✅ R4-Q7 · Gate 3 — "purely administrative change" gồm những loại nào 🟡

**Luật (A3):** *"Mandatory where the project is a new product, claim extension, repositioning project, customer/distributor-led request, or where a benchmark/reference product is named. **Not mandatory for a purely administrative change.**"*

B2 cấp 6 giá trị cho loại dự án: `new development` · `reformulation` · `claim change` · `packaging change` · `market extension` · `lifecycle improvement`. A3 **không nói** giá trị nào là "purely administrative". Chúng tôi tạm xếp:

| Giá trị B2 | Tạm xếp | Ghi chú |
|---|---|---|
| `new development` | bắt buộc | khớp *"new product"* |
| `claim change` | bắt buộc | khớp *"claim extension"* |
| `market extension` | bắt buộc | mở thị trường mới thường kèm định vị lại |
| `reformulation` | **chưa rõ** | có phải "repositioning" không? |
| `packaging change` | **không** bắt buộc | tạm coi là administrative |
| `lifecycle improvement` | **không** bắt buộc | tạm coi là administrative |

**Câu hỏi:** trong 6 giá trị đó, cái nào là *"purely administrative change"* được miễn?

**Nếu xếp sai:** `gateProgress.ts` → `isReadinessTriggerActive()`, nhánh `newOrRepositionedProject`.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 11.** ⚠️ **Tiền đề của câu hỏi bị bác.** "None of the six project types is automatically administrative" — thay đổi bao bì, cải tiến vòng đời hay tái công thức đều có thể quan trọng. Thêm phân loại riêng **"Administrative-only change: Yes / No"** do reviewer có thẩm quyền xác nhận, **và** miễn trừ chỉ áp khi không có thay đổi nào về claim, công thức, định vị, hiệu năng, chức năng bao bì hay ý nghĩa hướng khách hàng. Xem Phụ lục 3 Phần 10.

#### ✅ R4-Q8 · Gate 9 — "major reformulation" và "process/site change" đọc từ đâu 🟡

**Luật (A3):** *"Mandatory for new formulas, major reformulations, new manufacturing processes, manufacturing-site transfers, meaningful equipment/process changes, or products with identified scale-up risk."*

Chúng tôi định đọc từ ba nguồn:

| Vế | Nguồn định dùng | Chỗ suy đoán |
|---|---|---|
| new formula / major reformulation | `formulaVersions` + `MAJOR_CHANGE_CRITERIA` (luật F5) | Coi phân loại **Major** của F5 chính là *"major reformulation"* của A3. Hai khái niệm này do hai vòng khác nhau đặt ra — có chắc là một không? |
| site transfer / equipment / process change | `ChangeRecord.affectedArea` | Chưa biết giá trị `affectedArea` nào tính |
| *"identified scale-up risk"* | không có chỗ ghi | Định bỏ qua vế này |

**Câu hỏi:** (a) phân loại Major của F5 có đúng là *"major reformulation"* ở đây không? (b) giá trị `affectedArea` nào tính là chuyển nhà máy / đổi thiết bị / đổi quy trình? (c) *"identified scale-up risk"* cần chỗ ghi riêng, hay bỏ qua được?

**Nếu (a) là không:** cần tiêu chí riêng cho "major reformulation" ở Gate 9, tách khỏi `MAJOR_CHANGE_CRITERIA`.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 12.** ✅ **Major = major reformulation**, đúng như ta đề xuất. 🆕 Kèm 18 vùng ảnh hưởng kích hoạt review scale-up/pilot, và một trường mới **"Scale-up risk identified? → Yes / No / Pending assessment"** cùng 6 trường đi kèm. **Pending assessment chặn readiness Gate 9.** Xem Phụ lục 3 Phần 10.

#### ✅ R4-Q9 · Cross-cutting — dữ liệu của trigger *chưa được ghi* thì tính là đã trigger hay chưa 🔴

**Mở rộng 2026-08-09 từ một câu riêng của Gate 3 thành câu cross-cutting**, sau khi cài trigger `microbiologicallySusceptible` làm lộ ra **cùng một câu hỏi ở chỗ thứ hai**. Đây là một quyết định chính sách, không phải hai ca lẻ.

**Vấn đề chung:** một item Conditional chỉ chặn khi trigger active. Nhưng khi **chưa ai ghi dữ liệu mà trigger đọc**, trigger trả về "không active" → item **tự thoả**. Tức là *chưa đánh giá* đang được đối xử giống *đã đánh giá và kết luận không áp dụng*.

Hai chỗ đang như vậy:

| Item | Trigger đọc | Khi chưa ghi gì |
|---|---|---|
| Gate 5 `sg05-preservative` · Gate 9 `sg09-pet` | phân loại nhạy cảm vi sinh của công thức | **đã ship** — cả hai gate tự pass |
| Gate 3 `sg03-reg-claims` | Claim risk của B7 | chưa build; `Pending classification` là ca tương tự |

**Câu hỏi:** khi dữ liệu mà trigger đọc **chưa được ghi**, item Conditional nên **(a)** tự thoả như hiện nay — chưa phân loại thì coi như chưa trigger; hay **(b)** coi như **đã trigger** — chưa biết thì phải giả định là có, cho tới khi ai đó phân loại và nói không?

Chúng tôi nghiêng về **(b)** cho những item liên quan an toàn (bảo quản, claim rủi ro): chưa biết không phải là an toàn. Nhưng (b) nghĩa là mọi dự án mới đều chặn ở Gate 5 cho tới khi có người phân loại công thức — một bước bắt buộc thêm, nên đó là quyết định của các anh chứ không phải của chúng tôi.

**Nếu chọn (b):** `isReadinessTriggerActive()` trong `gateProgress.ts` — nhánh `microbiologicallySusceptible` trả `true` khi giá trị rỗng, và nhánh claim risk làm tương tự.

<details><summary>Câu hỏi gốc (chỉ Gate 3), giữ để tra lịch sử</summary>


B7 cấp 5 giá trị cho **Claim risk**: `Low` · `Medium` · `High` · `Prohibited / not acceptable` · `Pending classification`. C1 nói regulatory review bắt buộc khi `risk = High` (cùng các điều kiện khác), nhưng **không nói** `Pending classification` xử lý thế nào.

Chúng tôi nghiêng về **tính là đã trigger** — chưa phân loại thì chưa biết có rủi ro hay không, nên phải review. Nhưng đó là suy đoán.

**Câu hỏi:** một claim còn ở `Pending classification` có bắt buộc Regulatory review không?

**Nếu là "không":** `gateProgress.ts` → `isReadinessTriggerActive()`, nhánh `claimNeedsRegulatoryReview`.

</details>


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 7.** ⚠️ **Option (b), và đây là đáp án xuyên suốt toàn hệ.** Phân biệt ba trạng thái — đã xét-có áp dụng / đã xét-không áp dụng / **chưa xét** — và "chưa xét" **phải chặn** với item Mandatory hoặc Conditional. Cách đọc `Pending classification` của ta được xác nhận thành một quy tắc riêng. Trường hợp `microbiologicallySusceptible` được nêu đích danh. Xem Phụ lục 3 Phần 1.

#### ✅ R4-Q10 · Gate 12 — mốc "scheduled post-launch review", và "đã launch" khi nhiều thị trường 🟡

**Luật (A1/A3):** `sg12-feedback` *"becomes Conditional where the project has launched and a scheduled post-market review is due"* / *"when the scheduled post-launch review milestone is reached"*.

Hai chỗ không có dữ liệu:

1. **Mốc review là bao lâu sau launch?** App không có lịch/mốc nào. Rẻ nhất là suy từ `MarketTrack.launchApprovedDate` + N tháng, nhưng **N là con số chưa ai đưa** nên chúng tôi không tự đặt.
2. **"Dự án đã launch" khi có nhiều thị trường** nghĩa là **một** thị trường được duyệt launch, hay **mọi** thị trường đang hoạt động? Liên quan trực tiếp tới E3(a).

**Câu hỏi:** (a) mốc post-launch review là bao lâu sau ngày duyệt launch — và có khác nhau theo nhóm sản phẩm hay thị trường không? (b) với dự án nhiều thị trường, "đã launch" tính theo thị trường đầu tiên hay tất cả?

**Nếu là "mọi thị trường":** `isReadinessTriggerActive()` phải đọc toàn bộ `marketTracks`, không chỉ tìm một cái Approved.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 13 và 14.** 🆕 **Cả hai vế.** Lịch: **1 tháng** (sản phẩm giám sát tăng cường) · **3 tháng** (chuẩn) · **12 tháng** · hằng năm — tính từ **ngày launch thương mại thực tế**, không phải ngày phê duyệt. Launch xét **theo từng thị trường**, kèm 5 trạng thái roll-up cấp dự án; thị trường đầu launch không làm các thị trường khác trông như đã launch. Xem Phụ lục 3 Phần 8.

#### ✅ R4-Q11 · Gate 12 — "product category / market / company policy" nào bắt buộc PV/PMS 🟡

**Luật (A3):** *"Mandatory where required by **product category, market, company policy**, safety signal, vulnerable-user population, complaint trend or scheduled surveillance plan."*

Bốn vế sau đọc được (xem R4-Q6 và cờ vulnerable-user của B5). Ba vế đầu là **danh sách chúng tôi không có**: nhóm sản phẩm nào, thị trường nào, chính sách nào thì bắt buộc PV/PMS.

**Câu hỏi:** xin cho danh sách cụ thể, cùng dạng như A3 đã làm với các trigger khác. Nếu chưa có, chúng tôi sẽ cài trước 4 vế đọc được và ghi 3 vế còn lại là nợ có chủ đích — nói rõ để không bị hiểu là đã phủ hết.

---


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 4.** 🆕 **Có danh sách, và có một nguyên tắc kèm theo.** PMS **baseline cho mọi sản phẩm đang bán**, cộng **enhanced** khi trúng 1 trong 14 điều kiện. Yêu cầu theo thị trường đến từ một **market profile cấu hình được** do Regulatory duy trì — *"Do not use a permanently hard-coded country list."* Xem Phụ lục 3 Phần 4.

### Nhóm 3 — Tier và cách ghi N/A

#### ✅ R4-Q12 · Gate 12 — tier của "Product-performance feedback" và "Market feedback" 🟡

A1 nói rõ về hai item: `Change-control links` (Supporting → **Conditional**) và `Market feedback` (Supporting cho review định kỳ, **Conditional** khi đã launch và tới kỳ review). Nhưng A3 lại cấp trigger cho **cả** `Product-performance feedback` — mà item này A1 không nhắc tới, nên trong app nó vẫn là Supporting.

**Vấn đề:** một item Supporting thì trigger **vô nghĩa**, vì Supporting không bao giờ chặn dù trigger có bật hay không. Nên hoặc item đó thực ra là Conditional, hoặc trigger đó chỉ mang tính tham khảo.

**Câu hỏi:** `Product-performance feedback` (Gate 12) là **Supporting** hay **Conditional**? Và `Market feedback` — đúng là một item đổi tier theo trạng thái dự án (Supporting trước launch, Conditional sau), hay nên tách thành hai item riêng?

**Nếu là Conditional:** `gateReadiness.ts` → đổi `tier` của `sg12-performance` (và làm rõ cách biểu diễn cho `sg12-feedback`).


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 15.** ⚠️ **Đúng như ta ngờ.** Product-performance feedback → **Conditional** với 5 trigger. Market feedback **tách thành hai item** thay vì đổi tier theo thời gian: *Continuous Market Feedback Capture* (Supporting) và *Scheduled Market Feedback Review* (Conditional). Xem Phụ lục 3 Phần 8.

#### ✅ R4-Q13 · Ghi N/A kèm lý do có bắt buộc cả khi trigger không kích hoạt? 🟡

Ba chỗ trong Vòng 3 yêu cầu ghi N/A **kèm lý do**:

| Nguồn | Nguyên văn |
|---|---|
| A3, Gate 5 preservative | *"N/A may be used for genuinely anhydrous, self-preserving, sterile or single-use products **with documented rationale**"* |
| A2, Gate 6 pack | *"Where no market-specific requirement applies, the user should **record N/A with rationale**"* |
| E1, Gate 7 | *"General products should **record N/A with rationale**"* |

Điều này mâu thuẫn với cách engine đang xử lý trigger không active: item **tự thoả** kèm câu giải thích tự sinh, người dùng không phải làm gì. Nếu các anh muốn có lý do do người viết, thì trigger tắt **không** đồng nghĩa với "không phải làm gì" — vẫn còn một việc phải làm.

**Câu hỏi:** khi trigger không kích hoạt, câu giải thích tự động của hệ thống (*"không áp dụng vì dự án không chọn Pregnancy/Breastfeeding/Postpartum"*) đã đủ chưa, hay vẫn cần một người ghi N/A kèm lý do của riêng họ?

**Nếu cần người ghi:** phải thêm ô lý do cho từng item Conditional có trigger tắt — đây là thay đổi đáng kể về cách panel hoạt động, không phải chỉnh nhỏ.

---


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 16.** 🆕 **Hệ thống được tự sinh lý do N/A** khi suy được từ dữ liệu có kiểm soát (ba ví dụ được nêu). Nhưng với item **safety-, regulatory-, claims- hoặc release-critical**, lý do tự sinh **vẫn phải được reviewer chịu trách nhiệm xác nhận** trước khi đóng gate; với Supporting thì lời giải thích của hệ thống là đủ. Xem Phụ lục 3 Phần 10.

### Nhóm 4 — Thiết kế lưu trữ có ảnh hưởng nghiệp vụ

#### ✅ R4-Q14 · Cờ rủi ro thành phần là thuộc tính của nguyên liệu hay của dự án 🟡

Trigger `rmCompositionRisk` (Gate 4) cần biết nguyên liệu có chứa *fragrance, essential oils, botanical extracts, proteins, known allergens, residual solvents, heavy-metal risk, microbiological risk, restricted impurities, processing residues, variable natural-source composition* hay không — 11 loại, lấy nguyên văn từ A3.

Các cột hiện có (`allergenStatement`, `impurities`, `microInfo`) đều là **free text**, không đánh giá tự động được. Cần một cột multi-select mới.

**Chỗ cần quyết:** cột đó thuộc về **nguyên liệu** (một lần, dùng lại cho mọi dự án) hay thuộc về **dòng evidence trong một dự án** (nhập lại mỗi dự án)?

- Thuộc nguyên liệu thì hợp lý hơn — bản chất một nguyên liệu chứa tinh dầu hay không thì không đổi theo dự án. Nhưng master data nguyên liệu nằm ở **Cosmetri**, và luật A3 gốc nói MBc360 **chỉ đọc**, không ghi.
- Thuộc dự án thì lưu được ngay trong MBc360, nhưng phải nhập lại cho **từng nguyên liệu, từng dự án** — đắt nhất trong toàn bộ danh sách trigger.

**Câu hỏi:** phân loại này nên nằm ở đâu — trong Cosmetri (nếu Cosmetri hỗ trợ và các anh chấp nhận nhập ở đó), hay chấp nhận nhập lại theo từng dự án trong MBc360? Có cách thứ ba là MBc360 giữ một bảng tra riêng theo nguyên liệu, không đồng bộ với Cosmetri — nhưng như vậy sinh ra master data thứ hai, điều luật A3 cố tránh.

**Nếu chọn "trong Cosmetri":** phụ thuộc bên ngoài, cần xác nhận Cosmetri có trường tương ứng — cùng loại phụ thuộc với F12.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 17.** 🆕 **Phương án thứ ba, có điều kiện.** Không nhập lại theo dự án. Nơi lưu tốt nhất về lâu dài là Cosmetri; cho tới lúc đó MBc360 giữ một **Raw Material Risk Overlay** dùng chung, khoá theo raw-material ID của Cosmetri, chỉ chứa 11 phân loại rủi ro mà API không cung cấp — *không phải* một master nguyên liệu thứ hai. Xem Phụ lục 3 Phần 4.

#### ✅ R4-Q15 · Gate 10/11 — chữ ký 3 vai trò là mỗi thị trường một bộ hay một bộ chung 🟡

**Phát sinh khi:** chốt shape dữ liệu cho D1, xem [`../plans/Post_Round3_Design_Decisions.md`](../plans/Post_Round3_Design_Decisions.md) → Quyết định 1.

D1 nói mỗi gate cần **Prepared / Reviewed / Approved**. E3(a) nói mỗi thị trường có Gate 10 readiness, regulatory approval và launch approval **riêng**. Ghép hai điều đó lại thì Gate 10 và 11 cần **3 chữ ký cho mỗi thị trường** — dự án 4 thị trường là 24 chữ ký chỉ cho hai gate. Có thể đúng (mỗi thị trường là một quyết định pháp lý độc lập), nhưng không câu trả lời nào nói ra.

**Hệ quả thứ hai chưa ai xét:** Gate 10 và 11 nằm trong **Phase 4**, mà sign-off cấp phase (`phase_closures`) không có chiều thị trường. Nếu Gate 10–11 thành per-market thì Phase 4 đóng khi nào?

**Câu hỏi:** (a) ở Gate 10 và 11, bộ Prepared/Reviewed/Approved là mỗi thị trường một bộ hay một bộ chung cho cả gate? (b) Phase 4 đóng khi **mọi** thị trường hoàn tất, hay đóng riêng theo từng thị trường?

**Nếu là per-market:** bảng chữ ký gate cần cột `market` nullable ngay từ đầu (`@@unique([projectId, gateId, market, role])`) — thêm sau khi đã có chữ ký thật là migration trên dữ liệu không được phép sai. Nếu là (b) per-market thì `phase_closures` cũng phải đổi khoá.

**Quyết định của project owner 2026-08-12: D1 CHỜ câu trả lời này rồi mới triển khai** — không đoán khoá rồi migrate chữ ký sau. Nhưng phần "12 item đang xanh trên bằng chứng sai" **không phụ thuộc** câu trả lời (khoá kiểu nào thì `owner + evidenceLink` vẫn không phải chữ ký), nên đã xử lý ngay bằng `coverageNote` trên cả 12 item `sgNN-signoff` — cùng cơ chế đã dùng cho C1. Item **vẫn chặn y như cũ**, không nới không siết; chỉ thôi trình bày Owner + Evidence link như thể đó là bộ ba chữ ký. Khi câu này có đáp án: bỏ `GATE_SIGNOFF_COVERAGE_NOTE` cùng lúc với việc thay `check` của 12 item đó.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 18.** 🆕 **Per market — đúng phương án C của tài liệu thiết kế.** Prepared/Reviewed/Approved ghi theo từng thị trường ở Gate 10 và 11. Gate 12 cũng vận hành per market, và **Phase 4 có trạng thái theo từng thị trường**; bản tóm tắt cấp dự án được giữ nhưng **chỉ như roll-up**. Xem Phụ lục 3 Phần 3.

#### ✅ R4-Q16 · Cột `Claim category` sẵn có trên SKU Claims / PIF Register vốn ghi gì 🟡

**Phát sinh khi:** tìm chỗ đặt phân loại claim của B7 — xem [`../plans/Post_Round3_Design_Decisions.md`](../plans/Post_Round3_Design_Decisions.md) → Quyết định 3.

Register **SKU Claims / PIF** (gate 03/10) **đã có sẵn** một cột tên `Claim category`, có từ trước Vòng 3. B7 lại yêu cầu thêm một dropdown cũng tên "Claim category" với 10 giá trị cụ thể.

Nếu hai cái là một, tạo cột thứ hai sẽ sinh ra hai chỗ ghi cùng một thứ — đúng loại trùng lặp mà rồi sẽ lệch nhau. Nếu là hai khái niệm khác nhau, cần đổi tên một trong hai để người dùng không nhầm.

**Câu hỏi:** cột `Claim category` sẵn có trên sổ đó vốn dùng để ghi gì, và nó có phải chính là "Claim category" trong đáp án B7 (Cosmetic · Product performance · Sensory · Ingredient-level · Safety/tolerance · Environmental · Professional/technical · Borderline · Therapeutic — not permitted · Other) không?

**Nếu là một:** mở rộng cột sẵn có thành dropdown 10 giá trị, không tạo cột mới.

---

**✅ ĐÃ QUYẾT (2026-08-11, project owner) — build luôn, chờ SME xác nhận sau.** Đọc theo hướng "hai cái là một": cột `Claim category` sẵn có **chính là** thứ B7 nói, nên nó **được mở rộng thành dropdown 10 giá trị** thay vì sinh cột thứ hai. Cụ thể đã build:

| Thay đổi | Ở đâu |
|---|---|
| `claimCategory`: free text → **select 10 giá trị** của B7 (nguyên văn) | `skuClaimsPifRegister` |
| `claimRisk`: **select 5 giá trị** — Low · Medium · High · Prohibited / not acceptable · Pending classification | `skuClaimsPifRegister` |
| `claimCategory` + `claimRisk` cùng bộ giá trị | `claimEvidenceTraceability` |
| `intendedChannel` (text) và `regulatoryReviewRequired` (Y/N/NA) — 2 trong 9 thuộc tính B7 chưa có chỗ ghi | `skuClaimsPifRegister` |

**Ba phán định của dev nằm trong đó, cần SME xác nhận:**

**(a) Phân loại đặt ở CẢ HAI register.** Lý lẽ: phân loại là thuộc tính của **bản thân claim** ("Borderline / therapeutic-adjacent" thì borderline ở mọi SKU), nên nó phải có ở `claimEvidenceTraceability`; nhưng `skuClaimsPifRegister` đã mang sẵn một cột đúng tên đó từ trước, và nó là register **gate 03** — nơi Gate 3 thực sự làm việc phân loại — nên không thể bỏ trống.

⚠️ **Hệ quả phải nói rõ:** hai register giờ cùng ghi category/risk, mà `skuClaimsPifRegister` **không có cột `claimId`** để tham chiếu về claim gốc. Nên hai bên **có thể lệch nhau và hệ thống không biết**. Đây đúng loại trùng lặp mà chính R4-Q16 cảnh báo, và ta đang chấp nhận nó có ý thức, không phải vô tình. Cách sửa tận gốc là thêm `claimId` vào `skuClaimsPifRegister` rồi cho category/risk **kế thừa** từ claim (giống cách `publishedInfoApproval` đã làm với Claim ID + wording), nhưng đó là thay đổi mô hình dữ liệu, không phải thêm cột.

**(b) Chỗ đặt 2 thuộc tính còn thiếu.** `intendedChannel` và `regulatoryReviewRequired` đặt ở `skuClaimsPifRegister` vì cả hai thuộc **cách dùng** claim, không thuộc claim: cùng một câu chữ bị soi khác nhau giữa nhãn on-pack và một caption social, và yêu cầu review có thể có ở thị trường/kênh này mà không ở kênh khác.

**(c) `sg03-classification` vẫn để `manual`, chưa wire thành check thật.** Đã có chỗ ghi rồi, nhưng còn thiếu **quy tắc số lượng**: Gate 3 đòi *bao nhiêu* dòng phải được phân loại? Nếu đòi "mọi dòng của `skuClaimsPifRegister` phải có category + risk" thì phải trả lời trước: dự án ở Gate 3 đã buộc phải có dòng nào trong sổ đó chưa (sổ này là gate 03/10, phần lớn nội dung PIF thuộc Gate 10). Bịa ra cardinality là đúng sai lầm đã mắc ở `sg02-requirements`. Câu hỏi này gộp vào (d) dưới đây.

**Câu hỏi bổ sung:** (b) 2 thuộc tính `intended channel` / `Regulatory review required` đặt ở register nào là đúng? (c) khi category/risk ở hai sổ lệch nhau thì sổ nào là gốc — hay các anh muốn `skuClaimsPifRegister` tham chiếu Claim ID để khỏi lệch? (d) ở Gate 3, **bao nhiêu** claim phải được phân loại xong thì gate qua được?
---

**✅ QUYẾT ĐỊNH TIẾP (2026-08-11, cùng ngày, project owner) — vế (c) tự trả lời bằng cách sửa mô hình, không chờ.** Project owner đặt đúng câu hỏi: *"hai select đó có ổn không nếu hai bảng không nằm trong nhau — nếu nằm trong nhau thì thậm chí không cần chọn lại"*, và *"chỗ nào khai báo claim đầu tiên thì chỗ đó cần 2 select"*.

**Rà lại thì app không có chỗ khai báo claim nào cả** — cùng một claim bị gõ tay ở **6 bảng** trước khi được cấp ID:

| Gate | Nơi | Ghi gì |
|---|---|---|
| 03 | checklist `claimAreas` | vùng lợi ích, chưa phải câu claim |
| 03/10 | `skuClaimsPifRegister` | **câu chữ claim đầu tiên**, theo SKU × thị trường |
| 03/10 | `mechanismClaimsMap` | claim/benefit gõ lại |
| 05 | `evidencePlanProspective` | "Claim / benefit to prove" gõ lại |
| 08 | `efficacyStudyPlan` | "Claim / endpoint" gõ lại |
| 08/10 | `functionalEfficacy`, `clinicalHumanEvidence` | gõ lại |
| **10/11** | `claimEvidenceTraceability` | **Claim ID** — định danh duy nhất, lại nằm CUỐI |

Và "chỗ đầu tiên" cũng không phải một khai báo đúng nghĩa: một claim dùng cho 3 SKU × 2 thị trường là **6 dòng**, phân loại từng dòng thì lệch ngay trong nội bộ một bảng.

**Đã sửa gốc:**

1. `claimEvidenceTraceability` thành **nơi khai báo claim duy nhất**, gate `10/11` → **`03/10/11`** — Claim ID được cấp ngay ở Gate 3 khi claim mới được đề xuất. (Khoá vẫn cần **mọi** gate trong danh sách đã qua, nên nó vẫn viết được suốt PIF/Published Information như trước.)
2. `skuClaimsPifRegister` thêm cột **`Claim ID`** (kiểu `claimRef`, picker đọc sổ claim của chính dự án).
3. `Claim category` + `Claim risk` ở `skuClaimsPifRegister` chuyển thành **kế thừa** (`inheritFromClaim`): có link thì hiện giá trị của claim, read-only, kèm tooltip "sửa ở Claim → Evidence Traceability"; chưa link thì **khoá** kèm chữ *"Link a Claim ID first"* — vì để một dòng chưa link tự phân loại chính là cách hai bản sao lệch nhau.

**Thêm 2026-08-11 (cùng ngày, project owner):** *"một dòng claim hình thành qua gate 3/10/11, vậy để qua Gate 3 chỉ cần Claim ID + Approved wording + Claim category là đủ đúng không — và cột cũng nên chia theo gate"*. Đúng, và mô hình cũ không diễn đạt được: `gate` chỉ có ở **cấp register**, không có ở **cấp cột**.

Đã thêm `RegisterColumn.gate` và gán cho 9 cột của sổ claim: **Gate 03** = `claimId` · `approvedWording` · `claimCategory` · `claimRisk` — đây là "khai báo claim"; **Gate 05** = `mechanism` (đến từ Target Product & Tech); **Gate 08** = `evidenceGrade` · `supportingEvidence` (chỉ tồn tại khi đã test); **Gate 10** = `status` (Supported — thứ `unsupportedClaimRows()` đọc trước khi cho phát hành) · `approvedByDate`.

`sg03-classification` do đó **hết `manual`**: nay kiểm `registerRowsComplete` trên **đúng 4 cột gate 03**. Bắt cả dòng sẽ chặn Gate 3 bằng evidence grade và trạng thái Supported — những thứ không thể tồn tại trước Gate 8/10.

`claimRisk` nằm trong nhóm Gate 3 vì chính bộ giá trị của nó đã có câu trả lời "chưa biết" (`Pending classification`), nên đòi cột này không phải đòi một phán định non.

**Việc gán cột→gate là cách đọc của ta** — sheet không ghi gate cho từng cột. Với **33 sổ đa gate còn lại**, tag gate **tự suy từ `GATE_READINESS`** (check ở gate N đọc cột nào thì cột đó hiện G-N) chứ không gán tay: hiện 25 cột có tag, phần còn lại **cố ý để trống** vì gán tay ~380 cột là bịa ra một lịch trình không ai xác nhận.

**Phán định của dev nằm trong đó, cần SME xác nhận:** (h) 4 cột nào thuộc Gate 3 của sổ claim (danh sách trên) có đúng không, và (i) `mechanism` thuộc Gate 5 hay Gate 3? (e) claim có nên được **cấp ID ngay từ Gate 3** không, hay ID chỉ nên tồn tại sau khi có bằng chứng (nếu vậy thì Gate 3 phân loại **cái gì**)? (f) picker Claim ID **không** giới hạn ở claim `Supported` — theo đúng D2 vòng 3 (*"claim đang phát triển vẫn phải chọn được"*), chặn nằm ở khâu phát hành; đúng ý các anh chứ? (g) 4 bảng còn lại (mechanism map, evidence plan, efficacy study plan, clinical evidence) hiện **vẫn gõ tay câu claim** — có nên cùng chuyển sang tham chiếu Claim ID không?



> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 19.** ✅ **Cột `claimCategory` sẵn có CHÍNH LÀ phân loại B7** — đừng tạo cột thứ hai. Mô hình khai báo claim, thời điểm sinh Claim ID ở Gate 3 và picker mở cho mọi claim đều được xác nhận. ⚠️ **Bảy** register tham chiếu Claim ID chứ không phải bốn, và **mechanism là giả thuyết sơ bộ ở Gate 3**, xác nhận kỹ thuật ở Gate 5. Xem Phụ lục 3 Phần 5.

#### ✅ R4-Q17 · Trường Gate 1 để tuỳ chọn lúc tạo dự án, bắt buộc ở Gate 1 🔴

**Đã build 2026-08-09** cùng lúc với B1/B2/B3.

Mọi chỗ ghi mới của Gate 1 — 5 trường trên thẻ Project Identification (người yêu cầu + phòng ban · phạm vi ban đầu · người dùng và thị trường mục tiêu ban đầu) và 2 bảng checklist gate 01 (nguồn yêu cầu · loại dự án, xem `R4-Q19`) — **không** bắt buộc trên form Tạo dự án mới, dù chúng là Mandatory ở Gate 1.

**Lý do:** phụ lục liệt kê chúng là yêu cầu **của Gate 1**, không phải yêu cầu để tạo dự án; và ở giai đoạn cơ hội, vài trường thật sự chưa biết (thị trường ban đầu chẳng hạn). Quan trọng hơn: nếu bắt buộc lúc tạo thì check đọc chúng trở thành **vacuous** — luôn luôn thoả, không bao giờ chặn được. Đó đúng là lỗi `sg01-owner` đã mắc và phải hoàn nguyên: một check đọc trường mà form đã bảo đảm thì chỉ là trang trí.

Đánh đổi: dự án vừa tạo xong sẽ hiện 3 mục chưa đạt ở Gate 1 cho tới khi có người vào điền. Chúng tôi coi đó là đúng — Gate 1 là bước phải làm, không phải bước tự xong.

**Câu hỏi:** có đúng là các trường này thuộc về **Gate 1** chứ không phải điều kiện để mở dự án không? Nếu các anh muốn bắt buộc ngay lúc tạo, chúng tôi sẽ chuyển — nhưng khi đó ba mục Gate 1 tương ứng sẽ luôn xanh và không còn ý nghĩa kiểm soát; lúc đó nên bỏ chúng khỏi danh sách readiness thay vì giữ một mục không bao giờ chặn.

**Nếu trả lời khác:** `ProjectList.tsx` (form tạo dự án) đặt các trường thành bắt buộc, và bỏ 3 item `sg01-source` / `sg01-scope` / `sg01-market-user` khỏi `gateReadiness.ts` hoặc chuyển chúng về chỉ đọc dòng Key Gate Check.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 20.** ✅ **Đúng y như đã xây, không đổi gì.** *"Current approach is correct — fields optional when the project shell is first created, mandatory before Gate 1 passes."* Lập luận "field bắt buộc lúc tạo ⇒ check thành trang trí" được chấp nhận cùng với nó.

#### ✅ R4-Q18 · Bảng requirements Phase 1 — giá trị cột Priority, và bao nhiêu dòng phải xong 🔴

**Đã build 2026-08-09** cùng B6. Hai chỗ B6 không nói, chúng tôi phải tự chọn:

**(a) Giá trị của cột Priority.** B6 yêu cầu bảng có cột `priority` nhưng **không đưa giá trị nào**. Chúng tôi dùng lại đúng danh sách đã được xác nhận ở F8 cho Next Action: **Low / Medium / High / Critical**. Dùng lại một danh sách đã chốt là suy đoán nhẹ hơn nhiều so với bịa ra danh sách mới, nhưng vẫn là suy đoán.

**(b) Bao nhiêu trong 16 dòng phải hoàn tất thì Gate 2 mới qua.** B6 cho danh sách 16 dòng nhưng không nói cần bao nhiêu. Bắt cả 16 là **bịa ra một quy tắc** — vài dòng thật sự không áp dụng cho một số dự án ("Benchmark or reference product" trên dự án không có benchmark nào). Các dòng còn lại vẫn hiện trên bảng và vẫn đóng được bằng trạng thái, chỉ là không chặn gate.

Bản 09/08 kiểm **2 dòng**, theo hai vế trong chính tiêu đề của phụ lục (*"requirements **and** exclusions"*): `Must-have product requirements` và `Explicit exclusions`.

⚠️ **Sửa 2026-08-11 (project owner phản biện: "đâu phải dự án nào cũng có Explicit exclusions").** Đúng, và lý lẽ biện minh viết trong config lúc đó — *"WorkStatus đã cho phép đóng dòng không áp dụng"* — **là sai sự thật**: `WorkStatus` chỉ có `Not Started / In Progress / Completed / On Hold / Backtracked`, **không có N/A**, khác hẳn `GateCheck.ynna` và `ChecklistItem.status` vốn có Y/N/NA kèm lý do. Mà `requirementDone` chỉ chấp nhận đúng `Completed`. Nên dự án không có exclusion nào chỉ còn hai đường, đều sai: đánh `Completed` cho việc không tồn tại, hoặc bị chặn Gate 02 vĩnh viễn.

`docs/archive/F1_Gate_Readiness_Mapping_Proposal.md` đã ghi sẵn quy tắc này từ trước — *"`requirementDone` chỉ hard-block trên dòng **universally applicable** ở gate đó"* — và dòng exclusions vi phạm nó. Nay chỉ còn kiểm **1 dòng**: `Must-have product requirements`, thứ mọi dự án đều có theo định nghĩa.

**Khoảng trống nền vẫn còn, ghi nhận chứ không lách:** dòng requirement **không có** cách đóng "không áp dụng, kèm lý do". Nếu SME muốn `Explicit exclusions` (hay dòng nào khác không phổ quát) là bắt buộc, việc cần làm là **thêm đường N/A + lý do cho requirement row** rồi mới bật check — chứ không phải bắt người dùng đánh `Completed` cho một ô trống.

**Câu hỏi:** (a) Low / Medium / High / Critical có đúng ý cho Priority không, hay các anh muốn thang khác (ví dụ Must / Should / Could)? (b) ngoài `Must-have product requirements`, còn dòng nào **bắt buộc** phải hoàn tất trước khi Gate 2 qua không — và nếu có dòng không áp dụng cho một dự án cụ thể, các anh muốn đóng nó bằng cách nào (hiện chưa có trạng thái "N/A kèm lý do" cho bảng này)?

**Nếu trả lời khác:** (a) `NEXT_ACTION_PRIORITIES` trong `types/index.ts`, hoặc tách một danh sách riêng cho requirement; (b) thêm/bớt `requirementDone` trong `sg02-requirements` ở `gateReadiness.ts`.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 21.** ⚠️ **Priority = Must / Should / Could**, không phải thang Next Action — "criticality remains a risk concept, not a requirements-priority value". 🆕 Và **khoảng trống nền được lấp thay vì né**: thêm **N/A kèm lý do** làm disposition hợp lệ, vì *"hệ thống không được bắt người dùng đánh Completed cho một requirement trống"*. Mọi Must phải xong; Should/Could chỉ hoãn qua PwC. Xem Phụ lục 3 Phần 9.

#### ✅ R4-Q19 · Hai option list của B1/B2 trình bày dạng bảng checklist, và được chọn nhiều giá trị 🔴

**Đã build 2026-08-10**, thay cho bản 09/08. Đây là câu hỏi về **cách trình bày**, nhưng vế (b) là câu hỏi về **luật**.

B1 đưa 16 option cho Request Origin / Source, B2 đưa 6 option cho loại dự án. Cả hai lần SME chỉ đưa *danh sách*, không nói nó hiện lên như thế nào. Bản 09/08 làm 2 **dropdown một giá trị** trên thẻ Project Identification. Bản 10/08 chuyển thành **2 bảng checklist gate 01** (`checklists['requestOrigin']` · `checklists['projectNature']` trong `config/phases.ts`).

**Vì sao đổi.** Đối chiếu trực tiếp với file `.xlsx` (sheet `PHASE1 G1-3 MKTG`, các ô `A20` · `A35` · `A65` · `A85` · `A109` · `A144`): cả **6** bảng chọn-từ-danh-sách của workbook dùng đúng một shape 7 cột — `Gate │ option │ Select │ Owner/function │ Status Y-N-NA │ Evidence/internal link │ Free-type notes/rationale`, **mỗi option một dòng**. Workbook không dùng dropdown cho danh sách option ở bất kỳ đâu. Dropdown làm mất 4 cột cuối, tức mất chỗ ghi *ai xác nhận option này* và *bằng chứng nào* (ví dụ số ticket của một `Sales request`).

Cần nói rõ một dữ kiện: Gate 01 trong workbook **không có bảng nhập liệu nào** — chỉ 3 dòng Key Gate Check, mọi checklist trong PHASE1 đều tag gate 02/03. Nên hai bảng này là **hai bảng đầu tiên của Gate 01**; chúng không sao chép một tab nào có sẵn, chỉ đi theo shape của 6 bảng anh em.

**Ba thứ chúng tôi tự quyết, không có trong B1/B2:**

**(a) Layout** — bảng option như 6 bảng kia, thay vì dropdown.

**(b) Chọn nhiều giá trị.** Đây là **hệ quả về luật**, không phải thẩm mỹ: shape bảng cho tick nhiều dòng, nên một dự án giờ có thể vừa `Reformulation` vừa `Market extension`. Dropdown cũ ép đúng một giá trị — mà chính việc ép đó cũng là suy đoán, chỉ là suy đoán ngầm, chưa bao giờ được ghi ra. Câu B2 (*"whether it is new development, reformulation, claim change, …"*) đọc theo cả hai cách đều được.

**(c) Cột `Owner / function`.** Workbook có cột này cho cả 6 bảng, và nó phải có giá trị. Gate 01 không có bảng nào trong workbook nên **không có ô nào để tra** → phải tự chọn.

Bản 10/08 lấy `GATES['SG01'].primaryOwner` = `Project owner / Sales / NPD` (nguyên văn ô `Stage_Map!F8`) cho cả hai. **Sửa 11/08 sau khi project owner phát hiện nó lệch:** đó là copy từ **sai cột**. `Stage_Map!F8` là cột *"Primary owner"* — ai sở hữu cả gate, và ở sheet đó mọi gate đều 3 tên (F9 `Project owner / Marketing / Regulatory`, F10 `Marketing / Regulatory / R&I`, F11 `R&I / Regulatory / Procurement`…). Còn cột `Owner / function` trong các bảng option ghi *ai tick và chứng minh dòng này*, và cả 6 bảng của workbook đều **2 tên** (`Marketing / Project owner` · `Marketing / NPD` · `Marketing / Regulatory` · `Regulatory / Scientific Review`), y như 14 section có sẵn trong config. Hệ quả: `requestOrigin` từng là section duy nhất trong 16 cái đọc khác mọi anh em của nó.

Nay theo quy tắc: **2 tên, cả hai đều nằm trong 3 chức năng mà chính workbook cấp cho Gate 01**, chọn theo nội dung bảng — `Project owner / Sales` cho Request Origin (phần lớn option của B1 đến qua Sales: Sales/Customer/Distributor request) và `Project owner / NPD` cho Project Nature (mới/tái công thức/đổi claim là phán định phạm vi phát triển, không phải thương mại). Không thêm chức năng mới nào, nhưng **cách chia là phán định của ta**. Giá trị lưu theo từng dòng nên đã kèm migration `20260811033000_gate1_owner_function_two_names` để cập nhật các dòng đã tạo.

Một hệ quả kỹ thuật đáng ghi: trigger `newOrRepositionedProject` (điều kiện competitor review ở Gate 3) đọc 2 bảng này, nên vế 1 thành `natures.some(...)` — một dự án tick `Packaging change` + `Market extension` sẽ **fire**, vì `Market extension` nằm trong nhóm không-phải-administrative (nay đã có đáp án — bản gửi câu 11: **không** loại nào tự động là hành chính).

**(d) Tên của bảng thứ hai — chữ của ta, không phải của SME (thêm 2026-08-11, project owner phát hiện).** B1 cho hẳn tên field (*"Please add the field: **Request Origin / Source**"*) nên bảng thứ nhất mang đúng tên SME viết. B2 **không cho tên nào** — nó là một mệnh đề (*"whether it is new development, reformulation, claim change, packaging change, market extension or lifecycle improvement"*) — nên tiêu đề buộc phải do ta đặt. Bản 10/08 đặt là **`Project Nature`**; kiểm lại thì chữ *"nature"* **không có trong bất kỳ phản hồi nào của SME** và trong toàn workbook chỉ xuất hiện ở *"de**nature**d alcohol"*. Tức hai bảng mới đứng cạnh nhau, một cái tên nguyên văn của SME, một cái ta bịa.

Đổi thành **`Development / Change Type`** (11/08): mọi chữ đều lấy từ chính mệnh đề B2 (*new **development** … packaging **change**, claim **change***), cộng "Type" lặp mẫu tiêu đề `PRODUCT TYPE` của bảng anh em; và đối chiếu quy ước đặt tên của 6 bảng workbook (`TARGET AREA OF BODY` · `PRODUCT TYPE` · `TARGET USERS / LIFE STAGE` · `TARGET COUNTRIES / MARKETS` · `CLAIM / BENEFIT AREAS` · `INITIAL EVIDENCE / PROOF ROUTE` — cụm danh từ, lựa chọn nối bằng `/`). Cân nhắc và loại `Project Type` vì dễ nhầm với bảng `Product Type` gate 02 nằm ngay dưới. **Vẫn là chữ của ta**, nên phải hỏi. `key`/`sectionKey` giữ nguyên `projectNature` (định danh nội bộ, đổi thì phải migrate dữ liệu mà người dùng không thấy gì).

**(e) Chỗ đặt 5 field free-text của B1/B2/B3 (thêm 2026-08-11).** Requester name · Requester department · Initial product scope · Initial target user / life-stage · Initial target market(s) hiện nằm trong một khối phụ **"Opportunity & Request (Gate 01)"** ta tự thêm ngay dưới bảng PROJECT IDENTIFICATION. Đây là **lựa chọn bố cục của ta**, không có tiền lệ trong workbook.

⚠️ **Đính chính một bằng chứng đã dùng sai:** trước 11/08 chỗ này được biện minh bằng nhận định *"khối PROJECT IDENTIFICATION của workbook để trống 5 slot parameter bên phải, ta chỉ điền vào"*. **Nhận định đó sai.** Khối đó có đủ 10 nhãn (`A8:A12` Project ID → Brand / Customer; `D8:D12` Date opened · Target launch date · Product / SKU · Owner / Department · Countries / Markets), khớp 1:1 với 10 dòng app đang hiển thị, **không còn slot trống nào**. Sai vì lỗi script đọc `.xlsx`: ô rỗng ghi dạng tự đóng `<c r="B8" s="24"/>`, regex chỉ khớp `<c …>…</c>` nên nuốt ô rỗng vào ô kế tiếp và gán giá trị của `D8` cho `B8`. Đã sửa script; các kết luận khác từ script đó (shape 7 cột của 6 bảng, `Owner / function` đều 2 tên, `Stage_Map!F8`, Gate 01 không có bảng nhập liệu) đã kiểm lại và vẫn đúng.

**Câu hỏi:** (a) hai danh sách này nên là bảng option như 6 bảng sẵn có của workbook, hay các anh thực sự muốn một ô chọn nhanh một giá trị? (b) một dự án có được mang **nhiều** loại cùng lúc không (ví dụ vừa cải tiến công thức vừa mở rộng thị trường), hay bắt buộc chọn đúng một? (c) hai giá trị `Owner / function` trên có đúng người chịu trách nhiệm ở Gate 1 không? (d) tên bảng thứ hai nên là gì — `Development / Change Type` như ta đang tạm dùng, hay tên các anh muốn (như B1 đã cho tên "Request Origin / Source")? (e) 5 field free-text nên nằm ở đâu — một khối riêng dưới Project Identification như hiện nay, hay các anh muốn chúng thành parameter của chính bảng PROJECT IDENTIFICATION?

**Nếu trả lời khác:** (a)+(b) bỏ 2 section trong `PHASE_1.checklistSections` (`config/phases.ts`), trả `requestOrigin`/`projectNature` về `ProjectIdentity` + cột `projects` (migration `20260810041500_gate1_origin_nature_checklists` là bản mẫu để đảo chiều, gồm cả bước chuyển dữ liệu), đổi `sg01-source`/`sg01-scope` về `identityFieldFilled` trong `gateReadiness.ts`, và sửa `newOrRepositionedProject` trong `gateProgress.ts` về so sánh bằng; (c) sửa `ownerFunction` của 2 section trong `config/phases.ts`.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 22.** ✅ **(a)(d)(e)** — bố cục bảng được chấp nhận đúng trên lập luận ta nêu ("provides owner, status, evidence and rationale fields"), tên bảng được chấp nhận, và năm trường free-text giữ nguyên ở khối riêng. ⚠️ **(b)** nhiều loại thì được, nhưng phải chỉ định một loại là **Primary**. ⚠️ **(c)** cả hai giá trị owner/function đều đổi: **Requesting Function / Project Owner** và **NPD / Project Owner**. Xem Phụ lục 3 Phần 9.

#### ✅ R4-Q20 · Hai item do dev tự thêm đang hard-block gate mà chưa từng được hỏi 🔴

**Phát hiện 2026-08-11 khi rà nhãn `source` trên panel.** Bốn item trong `GATE_READINESS` mang `source: 'dev-decision'` — panel in đúng chữ *"not SME-confirmed"* bên cạnh từng cái — nhưng **không cái nào từng xuất hiện trong bất kỳ vòng nào** gửi SME. Rà lại thì 2 trong 4 là dán nhãn sai và đã sửa (`sg07-restrictions-linked` → `b3`, vì nó đọc một dòng Key Gate Check của workbook y như `sg07-safety-questions`; `sg07-bom-reconciled` → `f-series` mới, vì F14 đã confirm luật này từ 21/07). Còn lại đúng 2 item là quyết định của dev, và cả hai đều **Mandatory**:

**(a) Gate 2 — `sg02-product-type`: "Product type — at least one selected".** Thêm 2026-07-23 theo yêu cầu của project owner. Hôm nay nó chặn cứng quyết định Gate 02 trên mọi dự án. Phụ lục F1 của SME **không** có item này; trong 19 câu vòng 31/07, chữ "Product type" xuất hiện đúng **một lần**, nằm trong phương án **(b)** của B4 (*"the combination of the four Phase 1 checklist sections"*) — mà B4 được trả lời là **(a)**, tức brief là một record riêng, không phải tổ hợp 4 checklist. Nên không thể coi câu trả lời B4 là đã xác nhận item này; nếu có, nó nghiêng về phía ngược lại.

**Dữ kiện làm suy đoán này yếu đi hẳn (thêm 2026-08-11 khi project owner phản biện rằng đây là suy đoán quá dễ):** Phase 1 có **4** checklist tag gate 02, và danh sách Gate 2 của SME gọi tên đúng **3** — `targetUsers` ("Target user and life stage"), `targetArea` ("Intended use and body area"), `targetMarkets` ("Selected markets") — **bỏ ra đúng `productType`**. Bỏ sót một cái giữa ba cái anh em được gọi tên đích danh khó đọc là ngẫu nhiên. Đây không phải "dấu hiệu quá rõ ràng" theo hướng ta đoán; nó là dấu hiệu rõ ràng theo hướng **ngược lại**.

**Cân nhắc thẳng thắn về khả năng (thêm 2026-08-11, sau khi project owner phản biện phép so sánh dưới đây):** khả năng cao là **quy tắc này đúng** — trong thực tế NPD, brief hầu như luôn nêu dạng sản phẩm, và một brief không nói làm cream hay serum thì khó gọi là hoàn chỉnh. Lý do hỏi **không phải** vì ta nghĩ mình sai, mà vì **ta không giải thích được vì sao SME gọi tên 3 bảng và bỏ đúng bảng thứ 4**. Nếu chỗ bỏ trống đó có chủ ý thì hẳn có lý do ta chưa biết (dạng sản phẩm chốt ở Gate 3/5 và ghi chỗ khác; hoặc bảng Product Type dùng cho mục đích khác như đăng ký product family). Câu hỏi cần đặt là *"chỗ trống đó có chủ ý không"*, không phải *"quy tắc này có hợp lý không"* — hỏi kiểu sau thì chắc chắn nhận được "có", và không học được gì.

**Kịch bản hỏng nếu ta sai:** dự án cố ý chưa chốt dạng bào chế ở Gate 2 (*"sản phẩm bảo vệ da cho trẻ sơ sinh, cream hay balm để formulation quyết ở Gate 5"*) không thể qua Gate 2 dù brief đầy đủ.

**So sánh với bug `pbCautionLimits` ở Gate 7 — chỉ đúng một nửa, đừng dùng quá tay.** Giống nhau ở **cách phát hiện**: cả hai đều là lỗi không hiện trong code (build sạch, lint sạch), chỉ lộ khi có dự án thật đụng vào. Khác nhau ở **mức độ khả năng sai**, và đây là chỗ phép so sánh đổ: ca Gate 7 sai theo kiểu không cần hỏi ai cũng biết — sản phẩm không có người dùng maternal thì bảng giới hạn thai kỳ *không thể* áp dụng, đó là thực tế chứ không phải chính sách. Còn "brief có bắt buộc chốt dạng bào chế chưa" là một quyết định nghiệp vụ, không có đúng/sai hiển nhiên. Đặt hai ca cạnh nhau mà không nói rõ vế nào giống vế nào thì thành ra ngụ ý "cái này cũng sai rành rành như cái kia", điều không ai chứng minh được.

**(b) Gate 7 — `sg07-matrix-rows`: "Formulation safety matrix — every formula ingredient assessed".** Cần tách hai vế: bản thân việc **phải có ít nhất một dòng** là guard kỹ thuật của ta và không cần ai xác nhận (`.every()` trên register rỗng là vacuously true — chính là hạng lỗi S2 tồn tại để bắt). Vế cần xác nhận là **cardinality** mà nhãn item đang khẳng định: matrix phải có một dòng cho **mọi** ingredient trong công thức. Con số đó chưa ai nói.

**Câu hỏi:** (a) Gate 2 có được phép qua khi chưa chọn loại sản phẩm nào không? (b) Ở Gate 7, safety matrix có bắt buộc phủ **mọi** ingredient của công thức, hay chỉ những ingredient thuộc diện cần đánh giá (hoạt chất, chất bảo quản, hương…) — và nếu chỉ một phần thì tiêu chí là gì?

**Nếu trả lời khác:** (a) bỏ `sg02-product-type` khỏi `GATE_READINESS.SG02` trong `gateReadiness.ts`, hoặc hạ `tier` xuống `Supporting`; (b) đổi `sg07-matrix-rows` từ `registerHasRows` sang một check hẹp hơn, hoặc giữ nguyên và sửa `label` cho khỏi khẳng định quá.

**Luật mới để chuyện này không lặp lại:** `npm run verify:readiness` sweep **S4** — item nào mang `source: 'dev-decision'` mà không khai `assumption` trỏ tới một câu hỏi thật thì fail. Nghĩa là từ nay không thể ship một quyết định của dev đang chặn gate mà chưa đưa vào danh sách hỏi.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 23.** ✅ **Cả hai yêu cầu dev tự thêm đều đúng.** Gate 2 đòi ít nhất một product type; Gate 7 đòi mọi thành phần trong công thức có safety disposition. 🆕 Kèm hai điều chỉnh: thêm option **"Product form under evaluation — to be confirmed by Gate 5"**, và matrix được phủ bằng 1 trong **4 đường** chứ không bắt mỗi thứ một monograph. Xem Phụ lục 3 Phần 6 và 9.

#### ✅ R4-Q21 · `initialTargetMarkets` trùng với `Countries / Markets` đã bắt buộc lúc tạo dự án — và B3 được trả lời trên tiền đề ta nêu sai 🔴

**Phát hiện 2026-08-11 (project owner: "Initial target market(s) có cảm giác thừa, dưới đã có Target Countries / Markets rồi").**

Vế Gate 1 vs Gate 2 thì **không** thừa và đã được SME xác nhận: B3 chọn phương án (a), *"These are preliminary fields and do not replace the complete Gate 2 assessment"* — hai mốc thời gian khác nhau, và nếu Gate 1 đọc checklist Gate 2 thì hai gate gộp thành một.

**Chỗ trùng thật là với `ProjectIdentity.markets`:** parameter `Countries / Markets` của workbook (ô `D12` sheet PHASE1), **bắt buộc** trên form Tạo dự án (`ProjectList.tsx`, `rules={[{ required: true }]}`), chọn từ danh sách có kiểm soát, và hiển thị ngay trong cùng thẻ Project Identification — cách ô `Initial target market(s)` hai dòng. Người dùng chọn thị trường một lần lúc tạo, rồi gõ tay lần nữa.

⚠️ **Và email B3 của ta nói sai tiền đề:** *"The only target-market and target-user information in the system is the Gate 2 selection"* (`docs/rounds/2026-07-31-our-questions-round3.md` dòng 113). `identity.markets` đã tồn tại từ trước. SME trả lời B3 mà không biết điều đó — riêng phần **thị trường**; phần **người dùng** thì câu đó đúng (không có field identity nào cho target user), nên `initialTargetUsers` không mắc vấn đề này.

**Vì sao không sửa bằng cách hiển nhiên:** bỏ `initialTargetMarkets` rồi cho check đọc `identity.markets` sẽ làm check **vacuous** — form bắt buộc nên nó luôn thoả, không bao giờ chặn. Đúng lỗi `sg01-owner` đã phải hoàn nguyên (xem `R4-Q17`).

| | Cách | Đánh đổi |
|---|---|---|
| (i) | Giữ nguyên | Gõ trùng; check Gate 1 chặn được thật |
| (ii) | Bỏ field, đọc `identity.markets` | Hết trùng; item Gate 1 không bao giờ chặn → phải gỡ khỏi readiness thay vì giữ một mục trang trí |
| (iii) | Bỏ `markets` khỏi diện bắt buộc lúc tạo dự án | Hết trùng **và** check vẫn chặn được; nhưng đổi form tạo dự án và đổi ý nghĩa một parameter của workbook |

Hiện đang ở **(i)**, không đổi hành vi khi chưa có trả lời.

**Câu hỏi:** thị trường ban đầu nên ghi ở đâu — ô `Countries / Markets` đã có sẵn lúc mở dự án, hay một ô "initial" riêng như hiện nay? Nếu ô sẵn có là đủ thì thị trường có nên thôi bắt buộc lúc tạo dự án, để việc ghi nó trở thành một phần công việc của Gate 1?

**Nếu trả lời khác:** (ii) bỏ `initialTargetMarkets` khỏi `ProjectIdentity` + `projects` + `OPPORTUNITY_FIELDS` trong `ProjectIdentificationCard.tsx`, và gỡ vế `initialTargetMarkets` khỏi `sg01-market-user` trong `gateReadiness.ts`; (iii) bỏ `required` của field `markets` trên form `ProjectList.tsx` rồi trỏ `sg01-market-user` sang `identity.markets`.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 24.** ⚠️ **Bỏ trường trùng.** Countries / Markets là nguồn sự thật duy nhất; trường free-text *Initial target market* bị gỡ. Và phản biện "check sẽ thành trang trí" được giải quyết trực tiếp: **Countries / Markets thôi bắt buộc lúc tạo dự án**, trở thành bắt buộc trước khi Gate 1 pass. *Initial target user* giữ nguyên. Xem Phụ lục 3 Phần 9.

#### ✅ R4-Q22 · Map option Target Users (Gate 02) sang Vulnerable group — mức chắc chắn không đều 🔴

**Đã build 2026-08-11, do project owner đề xuất** ("map tương ứng với các đối tượng trong target user phase 2, ứng dụng sẽ logic và đỡ sai sót hơn").

**Lỗ hổng nó bịt:** B5 cố ý tách hai bản ghi — *"distinguish between selecting a target user and explicitly recognising a vulnerable-use context"* — nhưng **không ai kiểm hai bản ghi có KHỚP nhau**. Trước 11/08, một dự án tick `Pregnancy` ở Target Users mà ghi `No vulnerable-user group identified` ở Vulnerable-User Assessment thì **Gate 2 vẫn qua**. Đó không phải hai phán định độc lập, đó là tự mâu thuẫn.

Check mới `vulnerableGroupsCovered` (`gateProgress.ts`) đọc bảng `TARGET_USER_TO_VULNERABLE_GROUP` (`config/vulnerableGroups.ts`): mọi target user đã tick mà có map thì phải có một dòng assessment mang đúng group đó. Nó chỉ **thêm** yêu cầu, không bao giờ tự thoả hộ — dòng đó vẫn phải đủ safety pathway + reviewer + notes.

**Ba mức chắc chắn của bảng map — đây là phần cần xác nhận:**

| Mức | Cặp map | Ghi chú |
|---|---|---|
| 1 · trùng chữ | `Pregnancy` · `Breastfeeding` · `Postpartum` · `Infant 0+` | không có suy luận nào |
| 2 · đổi tên cùng một nhóm dân số | `Child 2+` / `Child 3+` → **Young child** · `Cancer patient support` → **Oncology or medically vulnerable support context** · `Kidney disease support` → **Renal or other health-related support context** · `Sensitive skin` → **Sensitive or compromised skin** | gần như nguyên văn danh sách B5 |
| 3 · **KHÔNG map** | `Dry / eczema-prone skin` (da eczema có phải "compromised skin"? y học đọc là có, nhưng B5 không nói) · `Intimate area` · `Swimmers` · `Family use` (sản phẩm gia đình có thể tới tay trẻ nhỏ — workbook không nói) · `Oily skin` · `General adult` · `Professional / HCP recommendation` · `Other - specify` | map là cách đọc của ta, không phải đổi tên |

Hệ quả của mức 3: dự án **chỉ** nhắm `Dry / eczema-prone skin` vẫn ghi được "none" và qua Gate 2.

**Câu hỏi:** (a) 5 cặp ở mức 2 có đúng là cùng một nhóm dân số không? (b) `Dry / eczema-prone skin` có thuộc *"sensitive or compromised skin"* không? (c) `Family use`, `Intimate area`, `Swimmers` có ngụ ý nhóm dễ tổn thương nào không?

**Nếu trả lời khác:** thêm/bớt cặp trong `TARGET_USER_TO_VULNERABLE_GROUP` (`packages/shared/src/config/vulnerableGroups.ts`) — sweep S1 đã kiểm cả hai đầu của mỗi cặp phải tồn tại trong config, nên gõ sai tên sẽ fail build chứ không âm thầm vô hiệu hoá.

**Bổ sung 2026-08-11 (cùng ngày, project owner yêu cầu 4 việc):** ràng buộc nay đi **cả hai chiều**, và chỗ đáng chú ý là **mức cứng không đồng đều — có chủ ý**:

| Quy tắc | Mức | Vì sao |
|---|---|---|
| Một group chỉ một dòng | **chặn lưu** | 2 dòng Pregnancy không phải 2 đánh giá, mà là 1 đánh giá nhập 2 lần — sẽ lệch nhau ngay khi sửa một bên |
| Dòng "none" không đứng cạnh dòng nào khác | **chặn lưu** | "không xác định nhóm nào" là một khẳng định vắng mặt, mâu thuẫn trực tiếp |
| Ghi group **trùng chữ** với target user (Pregnancy · Breastfeeding · Postpartum · Infant 0+) mà target user đó chưa tick | **chặn lưu** | cùng một chữ, ai đọc cũng thấy mâu thuẫn — không cần map gì |
| Ghi group thuộc **map mức 2** (Young child · Sensitive or compromised skin · Oncology… · Renal…) mà không target user nào tương ứng | **chỉ cảnh báo** | các group này có thể đến hợp lệ từ một target user ta **chưa map** (Family use → trẻ nhỏ; Dry/eczema-prone → compromised skin) hoặc từ phán định của Safety/Regulatory — chính là chỗ B5 để sẵn option *"Other population identified by Safety or Regulatory"*. Chặn cứng ở đây là biến **cách đọc chưa xác nhận của ta** thành luật người dùng không lách được — đúng sai lầm mà màn hình caution thai kỳ đã mắc một lần |
| Bỏ tick target user đang có dòng assessment tham chiếu | **chặn** (UI disable + API từ chối) | cùng dạng với "không xoá được dòng Supplier & RM Evidence khi Formula BOM còn tham chiếu". Hai target user chung một group (`Child 2+`/`Child 3+` → `Young child`) thì chỉ **cái cuối cùng** bị ghim |

**Câu hỏi bổ sung (d):** hướng ngược lại có nên chặn cứng cho **cả** 4 cặp mức 2 không, hay giữ cảnh báo như hiện tại vì một nhóm dễ tổn thương có thể được Safety/Regulatory nhận diện mà không cần target user tương ứng?


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 25.** ✅ **Chín cặp ánh xạ và cách xử lý hai chiều đều đúng.** ⚠️ Bốn option chưa map đều KHÔNG phải "thêm vào map": **tách** Dry / eczema-prone (da khô đơn thuần không phải nhóm dễ tổn thương, da dễ chàm thì có) · family use phải **hỏi lại nhóm tuổi** · intimate area kích hoạt đánh giá use-site riêng · swimmers xác nhận là không. Xem Phụ lục 3 Phần 9 và 7.

#### ✅ R4-Q23 · Sổ Claim → Evidence Traceability thuộc gate nào (quyết định lúc nào nó khoá) 🔴

**Project owner phát hiện 2026-08-11:** NPD Front-End Roadmap ghi bước 4 — *"Evidence Plan & Claim Support"* — có **Sign-off gate: SG05 / SG08**. Nhưng trong app, ba register sinh ra từ sheet đó không cùng một hướng:

| Register | Mục của sheet | Gate trong app | Khớp roadmap? |
|---|---|---|---|
| `evidencePlanProspective` | §1 *"agree BEFORE formula lock — Gate 3/5"* | `05` | ✅ |
| `evidenceTestProtocol` | §2 *"complete once prototype exists — Gate 8"* | `08` | ✅ |
| `claimEvidenceTraceability` | §3 *"CLAIM → EVIDENCE TRACEABILITY (permanent claim IDs)"* — **header không ghi gate nào** | **`10/11`** | ❌ |

**Vì sao chuyện này không nhỏ:** `RegisterConfig.gate` điều khiển `isGateRefLocked`, tức **thời điểm bảng đóng băng**. `10/11` = còn sửa được đến khi qua cả Gate 10 lẫn 11. Nếu theo roadmap thành `05/08` thì nó khoá ngay sau Gate 8.

**Lý lẽ giữ `10/11` (cách đọc của ta):** §1 và §2 là **hai bước có sign-off**; §3 là **sổ cái sống**, không phải một bước. Claim vẫn phát sinh ở Gate 10 khi làm PIF và Published Information — `publishedInfoApproval` (gate 10) link tới Claim ID ở đây, và `unsupportedClaimRows()` chặn phát hành dựa trên trạng thái claim. Khoá sau Gate 8 nghĩa là **không thêm được claim ở Gate 10 nếu không Backtrack**, tức bắt người dùng mở lại một gate đã đóng chỉ để ghi một claim mới.

**Lý lẽ ngược lại:** roadmap là văn bản do chuyên gia soạn và nói rõ SG05/SG08 cho cả sheet; ta đang để một trong ba bảng lệch khỏi con số đó mà chưa ai xác nhận.

**Câu hỏi:** sổ Claim → Evidence Traceability nên đóng băng ở đâu — sau **SG08** như dòng roadmap của sheet, hay giữ mở tới **SG10/SG11** vì claim còn được tạo trong lúc làm PIF và Published Information? Nếu chọn SG08 thì việc thêm claim ở Gate 10 sẽ phải Backtrack — các anh chấp nhận điều đó chứ?

**Nếu trả lời khác:** đổi `gate` của `claimEvidenceTraceability` trong `packages/shared/src/config/registers.ts` (chỉ một chuỗi; `isGateRefLocked` và badge gate tự theo).


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 26.** ✅ **Sổ không đóng băng ở Gate 8** — mở suốt Gate 10 và 11, đúng như đã xây, nên không có chuyện thêm claim ở Gate 10 phải Backtrack. 🆕 Cái được thêm là **kiểm soát revision**: revision đã được Regulatory hoặc Gate 10 duyệt trở thành read-only. Xem Phụ lục 3 Phần 5.

#### ✅ R4-Q24 · C1 — bằng chứng nào chứng minh "đã Regulatory review", và 4/7 điều kiện chưa kiểm được 🔴

**Đã build 2026-08-11** sau khi project owner hỏi *"cơ chế này đã làm chưa"* và *"regulatory review đánh giá ở màn hình nào"*.

**Phần luật thì SME đã nói đủ, không phải suy đoán:** phụ lục F1 (21/07) liệt kê *"Regulatory review of high-risk or borderline claims"* trong mục **Required** của Gate 3; A1 vòng 3 xác nhận *"Conditional: hard-blocks only when its defined trigger applies"* và chấp nhận tier Conditional của item này; C1 cấp 7 điều kiện kích hoạt. Ghép lại: claim rơi vào diện đó thì review là **bắt buộc** và item **chặn Gate 3**.

**Phần SME chưa nói — ta phải bù, và đây là chỗ cần xác nhận:**

**(a) Bằng chứng nào tính là "đã review".** C1 không nói. Trước hôm nay app **không có ô nào** ghi ai review claim, ngày nào, kết luận gì — nên nếu chỉ wire trigger thì Gate 3 sẽ bị chặn mà không có cách nào gỡ. Đã thêm 5 cột vào sổ claim (nhóm gate 03), **mượn nguyên khuôn D3** — khuôn chính SME viết cho tình huống y hệt ở Gate 4 (*Reviewer assessment · Reviewer · Review date · Rationale · Evidence link*): `regulatoryReviewOutcome` · `regulatoryReviewer` · `regulatoryReviewDate` · `regulatoryReviewRationale` · `regulatoryReviewEvidence`. Item thoả khi **mọi claim đang trigger** có đủ 3 cột đầu.

**(b) Bộ giá trị của Outcome là của ta:** `Approved` · `Approved with conditions` · `Not approved` · `Further information required`. Bốn giá trị của D3 nói về việc một hit watch-list có thật hay không, không chuyển sang claim được.

**(c-bis) Vế *"varies from previously approved wording"* — cài được sau khi project owner phản biện.** Project owner chỉ ra: *"đến Evidence Plan & Claim Support mới bắt đầu khai báo claim thì làm gì có claim nào trước đó"*. Đúng ở thời điểm khai báo — và chính điều đó nói lên vế này **không nói về lúc khai báo**, mà về **thay đổi theo thời gian**. Thêm nữa, C1 đã có vế riêng *"not in the approved Claims Library"*, nên vế này không thể lại là chuyện thư viện claim, nếu không hai vế trùng nhau.

Đọc là: **câu chữ bị sửa SAU khi đã được duyệt**. Kịch bản thật nó chặn: Gate 3 duyệt *"helps soothe the **appearance** of dry skin"*, ba tuần sau thành *"soothes irritated skin"* — chữ ký cũ nằm dưới một câu chưa ai duyệt.

Đã cài: cột `reviewedWording` (**read-only**, do API ghi trong `snapshotReviewedWording`) chụp lại câu chữ **mỗi khi ngày review được ghi hoặc đổi**. Trigger bật lại — và item ngừng thoả — khi `approvedWording` khác `reviewedWording`. Snapshot do server tính chứ không phải người gõ: một ảnh chụp mà ai cũng sửa được thì không chứng minh gì.

Nhờ vậy **4/7** vế của C1 đã cưỡng chế được, không còn 3.

**Hai điểm mờ mới, vẫn là cách đọc:** (e) *"previously approved"* là lần duyệt trước **của chính claim này** (cách đọc trên) hay một claim đã duyệt ở **dự án/SKU khác** — nếu là vế sau thì lại phải chờ Claims Library; (f) sửa **chính tả hoặc rút gọn** có tính là "varies" không? Hiện so sánh **chuỗi thuần**, tức mọi khác biệt đều tính. D2 vòng 3 có tinh thần ngược lại cho nội dung published (*"Minor adaptation may be allowed where the meaning, scope, qualifiers and evidence burden remain unchanged"*), nhưng áp tinh thần đó ở đây cần một người xác nhận "khác nhưng cùng nghĩa", không phải một phép so chuỗi.

**(c) Chỉ 4/7 điều kiện của C1 đánh giá được (3 vế phân loại + vế wording ở trên).** Ba vế đọc phân loại B7 (category = Borderline / category = Therapeutic — not permitted / risk = High) đã chạy. Ba vế còn lại **không có nguồn dữ liệu**: wording không nằm trong Claims Library (F11 chưa có nội dung — và trước cả nội dung là câu hỏi nó nằm ở cấp nào, `R4-Q25`) · thị trường áp hạn chế (F10 chưa có) · claim liên quan pregnancy/breastfeeding/infant/disease… (đọc từ wording là phán định).

Ba vế đó **hiện thẳng trên item** qua trường mới `coverageNote` (*"Partly checked: …"*) thay vì im lặng — vì bỏ vế không đánh giá được rồi báo cáo như đã phủ hết luật đúng là một trong hai sai lầm CLAUDE.md ghi tên.

**(d) `Pending classification` được coi là đã trigger.** C1 không nhắc giá trị này. Ta đọc: chưa phân loại thì chưa biết rủi ro, nên phải review. (Đã ghi từ trước ở `R4-Q9`.)

**Câu hỏi:** (a) 5 cột review trên có đủ và đúng tên không, hay các anh muốn khuôn khác? (b) 4 giá trị Outcome có đúng không? (c) claim `Not approved` thì Gate 3 qua được nếu claim đó vẫn nằm trong sổ, hay phải xoá/đánh dấu bỏ? (d) review theo **claim** (một lần) hay theo **thị trường** — vế *"the market imposes a specific restriction"* của chính C1 hàm ý có thể phải theo thị trường?

**Nếu trả lời khác:** đổi `CLAIM_REVIEW_COLUMNS` / `CLAIM_REVIEW_OUTCOMES` trong `packages/shared/src/config/claimReview.ts`, và các cột tương ứng ở `claimEvidenceTraceability`.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 27.** ✅ **Năm trường và bốn outcome đều được chấp nhận**, và cơ chế snapshot wording được xác nhận ("A later change to the reviewed wording must invalidate the previous review"). 🆕 Thêm **11 cờ chủ đề claim có cấu trúc**, làm cho điều kiện C1 thứ ba hết là phán định. ⚠️ Outcome trong bản trả lời viết hoa (Approved with Conditions…). Xem Phụ lục 3 Phần 5.

#### ✅ R4-Q25 · Claims Library nằm ở cấp nào — và dự án tham chiếu tới nó ra sao 🔴

**Chưa build gì cả.** Đây là câu hỏi hỏi **trước khi** build, khác với R4-Q20…R4-Q24 (đều là thứ đã ship rồi mới đi xác nhận). Nêu ra 2026-08-12 sau khi project owner hỏi *"Claims Library mục đích để làm gì, workbook có phần này chưa"*.

**Đã kiểm, không phải phỏng đoán:** giải nén danh sách sheet của **cả hai** workbook (`MBc360 Master Product Development System File.xlsx` và bản `v2`) — **không có tab nào là Claims Library**. Bốn tab dính chữ "claim" đều ở cấp dự án: `George-Mechanism_Claims`, `George-Twinkle5_Claims`, `ChiChu-SKU_Claims_PIF`, `4. Evidence & Claim Support`. Chúng ghi *sản phẩm này nói gì*, không ghi *công ty được phép nói gì*.

**Cách đọc của ta:** Claims Library ở **cấp công ty**, đứng trên mọi dự án — một bộ từ vựng đã duyệt mà mọi dự án tra vào, không dự án nào sở hữu. Hai căn cứ: (1) chính C1 viết *"wording is **not in** the approved Claims Library"* — một phép đối chiếu với thứ nằm **ngoài** dự án; (2) workbook là hồ sơ của **một** dự án, nên về nguyên tắc không chứa được thư viện dùng chung — thiếu ở đây là thiếu thật, không phải ta bỏ sót khi số hoá.

**Phần SME đã nói rồi, không cần hỏi lại:** F11 (21/07) cấp đủ **8 trường** mỗi entry (approved term · prohibited alternatives · required evidence type · applicable products · applicable markets · approved context/channel · limitations/qualifiers · owner) và nói **Technical + Regulatory cùng duy trì**. Nên câu hỏi này **chỉ về cấp lưu trữ và cách tham chiếu**, không hỏi lại hình dạng entry.

**Vì sao cấp lưu trữ quyết định kiến trúc:** không dựng được bằng `RegisterConfig` như ~30 sổ còn lại. Register được **scaffold cho từng dự án** lúc tạo project (`store/factory.ts` + `project-scaffold.ts`), tức mỗi dự án một bản sao — sai hoàn toàn với thứ phải là **một** danh sách dùng chung. Phải là bảng Prisma toàn cục + trang admin riêng, gần `admin-users.controller.ts` hơn là gần `registers.ts`. Xây nhầm cấp thì không sửa được bằng đổi config.

**Câu hỏi:** (a) cấp công ty như ta đọc, hay theo brand / thị trường / product family? (b) claim của dự án có **bắt buộc trỏ tới một entry** không — nếu có thì *"không nằm trong library"* là dữ kiện máy biết, nếu không thì nó vẫn là phán định của người review và vế C1 này **không bao giờ tự động hoá được**; (c) ai được thêm/sửa entry, entry có quy trình duyệt riêng không, *"cùng duy trì"* có nghĩa cả hai phải đồng ý từng entry? (d) claim được duyệt trên một dự án với wording chưa có trong library thì có **đẩy ngược** vào library cho dự án sau dùng lại không? (e) entry bị sửa/thu hồi sau đó thì các claim đã duyệt từ nó trên sản phẩm **đang bán** xử lý thế nào — bật cờ review lại được, nhưng đó là quyết định có hệ quả thương mại, ta không tự đặt.

**Liên đới:** (b) quyết định vế *"not in the approved Claims Library"* của C1 có bao giờ rời khỏi `UNEVALUATED_C1_CONDITIONS` hay không. Câu (e) của `R4-Q24` (*"previously approved"* là của claim này hay của dự án khác) nếu trả lời là "dự án khác" thì cũng chỉ library mới trả lời được — lúc đó hai câu nhập làm một.

**Nếu trả lời khác:** chưa có code nào để sửa — đó là lý do hỏi trước. Nơi sẽ chịu ảnh hưởng: bảng Prisma mới + trang admin (nếu cấp công ty) **hoặc** một `RegisterConfig` mới trong `packages/shared/src/config/registers.ts` (nếu hoá ra là per-project); và `UNEVALUATED_C1_CONDITIONS` trong `packages/shared/src/config/claimReview.ts` bớt một vế nếu (b) là "bắt buộc trỏ".


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 28.** 🆕 **Cấp công ty, đúng như ta đọc.** Technical **và** Regulatory phải cùng duyệt mỗi entry; dự án đọc nhưng không sửa; claim mới được phép không có link nhưng phải mang dấu **"New claim — not yet in Claims Library"**; thăng hạng cần hành động riêng **"Propose for Claims Library"**; đổi/thu hồi kéo theo cascade đánh giá tác động. Xem Phụ lục 3 Phần 4.

#### ✅ R4-Q26 · D1 — 5 điểm đặc tả chữ ký gate chưa nói tới 🔴

**Chưa build gì cả** — cùng loại với `R4-Q25`: hỏi **trước khi** xây. Nêu ra 2026-08-12 khi project owner xác nhận lại rằng D1 là đặc tả của SME (không phải ta đề xuất rồi họ không phản đối) và hỏi phạm vi của nó.

**Phần KHÔNG cần hỏi, đã chốt:** D1 mở đầu *"The current implementation is not sufficient"* rồi tự viết ra cấu trúc thay thế — nên "mỗi gate 3 chữ ký riêng" và "6 trường mỗi chữ ký" là **đặc tả**, không phải suy đoán, không cần tag. Cũng đã rõ: chữ ký gate **cộng thêm** chữ ký phase chứ không thay (*"should not be replaced by the per-gate sign-offs"*) — 12 bộ gate + 4 bộ phase, không phải chuyển từ cái này sang cái kia. Và `R4-Q15` (câu 18) **không** phải chờ họ đồng ý per-gate; nó chỉ hỏi khoá bảng ở Gate 10/11.

**5 chỗ để hở — đều phải trả lời trước khi viết dòng code đầu tiên:**

| # | Nguyên văn D1 | Chưa nói | Hệ quả nếu đoán sai |
|---|---|---|---|
| 1 | *record version* | version **của cái gì**, và phủ **bao nhiêu** | xem phân tích riêng ngay dưới bảng — đây là điểm sâu nhất trong 5 điểm |
| 2 | *comment **where required*** | required **khi nào** | Đoán: khi decision ≠ Proceed thuần (PwC / Hold / Not approved). Đoán sai theo hướng lỏng thì mất lý do của một quyết định có điều kiện |
| 3 | *safety-, regulatory-, claims- hoặc release-critical decisions* | **gate số mấy** | Họ nêu LOẠI, hệ thống cần SỐ. Rõ: SG07 / SG10 / SG11. Tranh cãi được: SG04 (prohibited ingredients — vừa safety vừa regulatory), SG03 (phân loại claim), SG08 (bằng chứng claim), **SG09** (release criteria — chữ "release" nằm trong chính tên gate). Chọn hẹp = bỏ mất tính độc lập ở gate cần nó |
| 4 | *independent* | khác **người** hay khác **phòng ban** | Tiền lệ trong app là C2 (`setStudyApprovalsBulk`): Independent Reviewer ≠ phòng ban của Study Author. Nếu D1 chỉ cần khác người thì ta đang siết quá tay; nếu cần khác phòng ban mà ta chỉ kiểm khác người thì ta đang nới |
| 5 | *This should hard-block the gate decision* | chặn **lúc nào** | Đủ 3 chữ ký mới **ghi được** decision, hay mới **pass** được gate? |

**Điểm 1 nói rõ hơn (2026-08-12) — vì sao `projects.version` không dùng được, và khe hở nó để lộ:**

Chữ ký ghi version để trả lời hai câu: *người ký đã nhìn thấy nội dung nào* và *nội dung đó có đổi kể từ lúc ký không*. `projects.version` không trả lời được câu nào: `mutate()` gọi `bumpVersion()` ở **mọi** lần ghi trong cả 19 endpoint section, nên thêm một dòng CAPA ở Gate 12 cũng tăng đúng bộ đếm mà chữ ký Gate 3 trích. Chữ ký ghi `412`, ba tuần sau dự án ở `900` — nội dung Gate 3 có đổi không thì không suy ra được.

Hỏng theo **cả hai** hướng dùng: làm cờ vô hiệu hoá thì mọi sửa đổi không liên quan đều huỷ mọi chữ ký (và dạy người ta ký lại theo phản xạ, tức giết luôn ý nghĩa của việc ký); chỉ lưu để đó thì con số không so được với cái gì. Một số **hoặc luôn đổi, hoặc không so được** thì không phải version của thứ được ký.

**Câu hỏi nằm dưới: "the record" là (i) chỉ dòng `GateRecord` (status/decision/owner/evidenceLink/notes), hay (ii) toàn bộ bằng chứng của gate (gate checks + checklist + register gắn gate đó)?** (i) → một bộ đếm revision cho riêng dòng đó là đủ và chính xác. (ii) → version phải phủ nhiều bảng, tức hash một snapshot, hoặc một quy tắc định nghĩa bảng nào tính. Và (ii) mới là thứ **biện minh** cho quyết định.

**Khe hở cụ thể, hôm nay không phát hiện được.** `isGateRefLocked` chỉ khoá bằng chứng khi gate đã **PASS**. D1 lại nói chữ ký **chặn** quyết định — nên cả 3 chữ ký nằm **trước** thời điểm pass, đúng lúc bằng chứng còn sửa được:

> Prepared-by ký → có người sửa bằng chứng → Approved-by ký.

Hai chữ ký về hai nội dung khác nhau, không gì trên bản ghi lộ ra. Có thể đó là bình thường (bằng chứng vẫn đang hoàn thiện trong lúc ký) — nhưng nếu không bình thường thì version phải đủ mịn để lộ ra, tức **loại bỏ luôn bộ đếm cấp dự án**. Hình dạng bài toán **giống hệt** vế *"varies from previously approved wording"* của C1 vừa giải bằng `reviewedWording` (chụp nội dung tại thời điểm review, so lại sau) — nếu SME trả lời theo hướng (ii) thì đã có sẵn khuôn.

| Ứng viên | Nói được gì |
|---|---|
| `projects.version` | ❌ không gì |
| `formulaVersion` | có nghĩa Gate 4–9, vô nghĩa Gate 1–3 |
| bộ đếm revision riêng của gate record | ✅ *"chữ ký này thuộc lần thứ mấy của Gate 4"* — hữu ích vì gate có thể ký → backtrack → mở lại → ký lại |
| hash nội dung được ký | ✅ mạnh nhất, lộ được cả khe hở giữa chữ ký 1 và 3 — nhưng phải định nghĩa "nội dung" gồm bảng nào |

**Vòng lặp ở điểm 5, đáng nêu riêng:** D1 nói mỗi chữ ký ghi `decision`, mà `GateRecord` cũng có `decision`. Nếu decision của người *Approved by* **chính là** quyết định của gate thì "ký đủ 3 rồi mới quyết định" tự mâu thuẫn — chữ ký thứ ba **là** quyết định. Còn nếu là hai thứ khác nhau thì mỗi người đang quyết định điều gì? Câu này quyết định luôn `GateSignOff.decision` là enum riêng hay dùng lại `GateDecision`.

**Câu hỏi:** trả lời 1–5 ở trên (bản gửi: câu 29).

**Nếu trả lời khác:** chưa có code. Nơi sẽ chịu ảnh hưởng khi build: bảng `gate_sign_offs` mới (`schema.prisma`), 12 item `sgNN-signoff` trong `packages/shared/src/config/gateReadiness.ts` (bỏ luôn `GATE_SIGNOFF_COVERAGE_NOTE`), guard ở `ProjectsService.setGate`/`setGatesBulk`, và một `ReadinessCheck` kind mới cho "đủ 3 chữ ký hợp lệ". Điểm 3 và 4 là **cấu hình**, không phải logic — nên đặt thành hằng số cạnh nhau để sửa được khi họ trả lời.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 29.** 🆕 **Cả năm điểm có đáp án.** (1) record version = **ảnh chụp bằng chứng riêng của gate** (8 thành phần), chữ ký thành stale khi bằng chứng đổi — *"a project-wide save counter is not sufficient"*, tức loại `projects.version`. (2) 10 loại quyết định bắt buộc comment. (3) Gate critical = **3, 4, 7, 8, 9, 10, 11**. (4) độc lập = khác **người** ở mọi gate, cộng đúng **chức năng** ở 7 gate critical. (5) **quyết định của Approver CHÍNH LÀ quyết định gate** — gỡ đúng vòng lặp ta nêu. Xem Phụ lục 3 Phần 3.

#### ✅ R4-Q27 · D2 — 4 quyết định trong phần vừa xây, và 2 vế chưa có chỗ gắn 🔴

**Đã build 2026-08-12** sau khi project owner rà D2 và yêu cầu *"sửa cả các vấn đề trong D2"*. Trước đó **1 trong 4 quy tắc** của D2 được thực hiện, và **1 quy tắc đang chạy ngược đặc tả**.

**Hai hành vi D2 bác bỏ, nay đã bỏ:**

1. **Khoá wording tuyệt đối.** `exactWording` bị auto-fill rồi **lock** từ claim, và `save()` **ghi đè** lại mỗi lần lưu. D2: *"Do not enforce an absolute character-for-character lock across every channel."* Trên thực tế còn tệ hơn một cái lock: muốn rút gọn câu cho caption mạng xã hội thì chỉ còn cách sửa chính claim gốc — tức để một bài đăng viết lại wording đã duyệt của toàn dự án. Nay: cột `masterWording` (**read-only**, do API ghi từ claim) đứng cạnh `exactWording` (sửa tự do, nhãn mới *"Proposed wording as published"*); khác nhau thì phải có `wordingEquivalence` + `equivalenceConfirmedBy` + `equivalenceConfirmedDate` mới release được.
2. **Claim ID trống = "dòng này không claim gì".** `claimEvidence.ts` đọc trống là miễn trừ, nên **mọi dòng thoát toàn bộ luật bằng cách không điền gì** — ngoại lệ hẹp của D2 đang là mặc định của phần mềm. Nay trống chỉ được release khi tick `noProductClaim`, và `noProductClaimBy` do **server đóng dấu** từ session.

**Một cơ chế mới, cố ý chỉ là cảnh báo:** `wordingSimilarity()` (Jaccard trên từ) hiện % trùng từ. **Không chỗ nào rẽ nhánh theo con số này** — D2 nói rõ *"similarity checking may be used as a warning, but final equivalence must be confirmed by an authorised reviewer"*.

**Bốn quyết định của dev (cả bốn đã được xác nhận — bản gửi câu 30):**

| # | Quyết định | Vì sao chọn thế, và rủi ro |
|---|---|---|
| 1 | **Mọi điều kiện chỉ bật ở `RELEASED_INFO_STATES`**, không bật lúc nhập | Chính luật picker của D2 (*"Developing or Pending claims should be selectable… to document the intended claim early"*) chỉ có nghĩa nếu việc nhập sớm không bị chặn. Rủi ro: một dòng có thể nằm dở dang rất lâu mà không có claim nào |
| 2 | **3 giá trị** `WORDING_EQUIVALENCE_OPTIONS` | D2 nêu hai kết cục (minor adaptation / material change) nhưng không cấp từ vựng. Giá trị giữa **trích nguyên** phép thử của họ |
| 3 | **Chỉ khác nhau về khoảng trắng thì không tính** (`normaliseWording` gộp whitespace) | Hai dấu cách liền không đáng bắt ai phân loại. Chữ hoa/dấu câu **vẫn tính** — coi *"helps soothe"* = *"soothes"* là để **máy** phán tương đương, đúng thứ D2 giao cho người |
| 4 | **`Material change` chỉ CHẶN release, không tự tạo claim mới** | D2 nói *"must create a new or revised claim record"* nhưng không nói "revised" là **Claim ID mới** hay **cùng ID ở revision cao hơn**. Chọn hộ = quyết định lịch sử claim nằm trong một dòng hay nhiều dòng |

**Hai vế của D2 CHƯA xây, cố ý không đoán:** *"final artwork approval"* — `packagingSpecsArtwork` không có khái niệm claim nào, nối vào là quyết định thiết kế; và *"external publication"* như một hành vi tách khỏi việc đạt trạng thái released — nếu tách thì bản ghi nào thể hiện? Cả hai nằm ở câu 30 (c)(d).

**Một lỗ hổng tự tạo, tự phát hiện và đã bít trong cùng lượt:** bản đầu của `syncPublishedInfoDerived` chỉ đóng dấu `noProductClaimBy` khi ô **chuyển từ chưa tick sang tick**, và giữ nguyên giá trị client gửi trong các lần lưu sau — nên lưu lần hai với tên bất kỳ là **thay được người đã khai**. Nay giá trị client **luôn bị bỏ**: đang tick thì lấy giá trị đã lưu, chưa có thì đóng dấu người đang đăng nhập, bỏ tick thì xoá. Đã test bằng cách gửi thẳng `"Someone Else Entirely"` — server giữ tên thật.

**Nếu trả lời khác:** `WORDING_EQUIVALENCE_OPTIONS` / `WORDING_MATERIAL_CHANGE` trong `packages/shared/src/config/registers.ts`; ngưỡng release và 3 nhánh kiểm trong `publishedInfoViolations()` (`packages/shared/src/utils/claimEvidence.ts`); `normaliseWording` cho câu 3; `syncPublishedInfoDerived` (`apps/api/src/projects/projects.service.ts`) cho phần đóng dấu. Cả UI và API gọi **cùng một** `publishedInfoViolations`, nên sửa luật ở một chỗ là cả hai lớp theo.

**Bổ sung cùng ngày (project owner):** cột `noProductClaim` **đứng trước** `claimId` — nó là câu hỏi có trước (*bản ghi này có phát biểu gì về sản phẩm không?*), chỉ khi có thì Claim ID mới là thứ điền tiếp. Và hai cái **loại trừ nhau**, nên chặn **cả hai chiều**: tick rồi thì picker Claim ID disable; đang có Claim ID thì **không tick được** (tooltip "unlink the claim first"). Cố ý **không** tự xoá `claimId` khi tick — âm thầm bỏ một liên kết ai đó đã ghi đúng là lỗi "no silent corrections" (B4); người dùng tự unlink. Guard nằm ở `contradictoryClaimRows()` và được API từ chối ở **mọi** workflow state (khác 3 điều kiện release kia) vì dữ liệu đó vô nghĩa ở bất kỳ trạng thái nào. Đã test: gửi thẳng row có cả hai → 400.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 30.** ✅ **Cả bốn quyết định được chấp nhận**, kể cả việc mọi thứ chỉ bite ở release và việc bỏ qua khác biệt khoảng trắng. 🆕 Ba vế còn lại có đáp án: **(b)** tiêu chí revision-mới vs Claim-ID-mới, do reviewer Technical/Regulatory quyết; **(c)** artwork approval phải link mọi Claim ID và chặn cứng ở 5 trạng thái; **(d)** bản ghi **Publication / Deployment** tách khỏi Approved for Release; **(e)** miễn trừ phải do Technical hoặc Regulatory xác nhận. Xem Phụ lục 3 Phần 5.

#### ✅ R4-Q28 · D4 — "applicable" gồm những nguyên liệu nào, và "controlled conditional decision" là gì 🔴

**Đã build 2026-08-12.** Trước đó **3 trong 8 điều của D4** được thực hiện — và cả 3 là những điều D4 nói *"được phép"* (stub identity-only là acceptable/preferred; import không fail; không default Approved for Use). **4 trong 5 điều ở phần "However:"** — tức phần yêu cầu thật — thì chưa.

**Lỗ hổng nặng nhất, và nó không phải "chưa chặn" mà là "đang PASS":** `sg04-identity` đòi mọi dòng `supplierRmEvidence` có `inciName`. Import stub điền đúng `rmCode`/`inciName`/`supplier`/`grade`. Nên một sổ **toàn stub** vẫn thoả `sg04-identity`, thoả luôn `sg04-supplier` (chỉ đòi *có dòng*), còn `sg04-allergen` — cái duy nhất đọc evidence thật — là Conditional không trigger, tức advisory. **Import 20 nguyên liệu, không ai xem xét gì, Gate 4 hiện xanh.** Và **không một `ReadinessCheck` nào đọc `approvedForUse`** (nó chỉ được dùng ở BOM picker + guard xoá/thu hồi).

**Đã cài:** cột `evidenceStatus` (3 giá trị, giá trị đầu là **nguyên văn D4**), `defaultValue` trên `RegisterColumn` để mọi dòng mới bắt đầu ở `Incomplete — evidence review required`, 2 check kind mới (`rmEvidenceDispositioned` / `rmEvidenceNoneConditional`), cờ `clearedByConditions` trên `ReadinessRequirement`, và 5 item mới ở SG04 (2) / SG07 / SG10 / SG11.

**Ba quyết định của dev:**

| # | Quyết định | Vì sao |
|---|---|---|
| 1 | **"applicable" = mọi dòng trong sổ** | Ở Gate 4 **chưa có BOM** (BOM là Gate 5), nên sổ *chính là* tập ứng viên đang sàng — đúng như comment của `sg04-ingredients` đã ghi từ trước |
| 2 | Thêm trạng thái **`Considered — not used in this formula`**, thứ D4 **không** nhắc | Không có nó thì quyết định (1) làm một nguyên liệu đã loại **chặn Gate 4 vĩnh viễn** — đúng kiểu check-không-bao-giờ-thoả mà sweep S1 sinh ra để bắt. Cố ý là **một trạng thái, không phải xoá dòng**: xoá là mất bằng chứng đã sàng lọc |
| 3 | *"formally accepted through a controlled conditional decision"* = **`Proceed with Conditions` + controlled action**, không phải một trường mới | Cụm đó trùng khớp cơ chế F9 (Change Control đang mở) và D3 (*"assessed it as non-critical and created a controlled action"*, cùng Gate 4) mà SME đã tự viết. Cài bằng `clearedByConditions`: chặn `Proceed` thuần, không chặn PwC |
| 4 | Thêm **`sg04-rm-usable`** — ít nhất một nguyên liệu **dùng được** | **Project owner phát hiện lỗ hổng, 2026-08-12.** Hai check ở trên đều dạng *"mọi dòng thoả P"*, nên một sổ mà **mọi dòng** đều `Considered — not used` thoả **cả hai** — Gate 4 pass sau khi sàng lọc xong và không cho qua thứ gì. Sàng lọc kết luận "không có gì dùng được" thì chưa xong. **Cố ý KHÔNG phải "≥1 dòng approved"**, vì thế thì chặn đúng đường conditional mà D4 cho phép (dự án có mọi material conditionally accepted có **0** dòng approved và vẫn hợp lệ) — nên "dùng được" = approved **hoặc** conditionally accepted |

**Quyết định 4 là một quy tắc số lượng (cardinality), thứ config này thường tránh bịa** — nhưng `sg04-supplier` **đã** đòi ≥1 **dòng** ở gate này từ trước, nên tiền lệ "Gate 4 cần có nguyên liệu" không phải mới; cái mới chỉ là "không được loại hết". Và nó **non-vacuous by construction**: sổ rỗng thì **fail**, khác hai check `.every()` kia — nên trường hợp sổ rỗng giờ bị bắt bởi một check trên chính sổ này, không còn phụ thuộc duy nhất vào `registerHasRows` của `sg04-supplier`.

**Vì sao không được chỉ hard-block trên `approvedForUse`:** D4 cho **hai** đường (*"adequately reviewed" **hoặc** "formally accepted"*). Bỏ đường thứ hai là **lặng lẽ thu hẹp quy tắc** — đúng sai lầm CLAUDE.md ghi tên (vụ *"has been opened **or should be opened**"*). Nên đường thứ hai phải có chỗ ghi **trước** khi bật chặn.

**Một cách đọc nữa, ở Gate 7:** *"Gate 7 final safety approval must use the **completed** evidence status"* — một conditional acceptance có controlled action **đang mở** theo định nghĩa, nên không phải "completed". Vì thế SG07 (và SG10/SG11) đòi **cả hai** vế và **không** clear được bằng PwC, khác Gate 4.

**"Adequately reviewed" đọc là `approvedForUse`, không phải phép đếm ô đã điền** — chính câu *"It must not default to Approved for Use"* nói ô đó là thứ dòng chưa review **không được** có. Tính adequacy từ các cột sẽ buộc ta quyết định cột nào bắt buộc cho loại nguyên liệu nào, thứ chưa ai nói: `Micro / preservative info` và `Origin / vegan proof` rõ ràng không áp cho mọi material.

**Một hệ quả của (1) chỉ lộ ra khi giải thích lại cho project owner (2026-08-12), nên ghi thêm:** lý lẽ *"sổ chính là tập ứng viên"* chỉ đúng **ở Gate 4** — vì ở đó BOM chưa tồn tại. Đến **Gate 7/10/11 thì BOM đã có**, nên ở ba gate ấy tồn tại một cách đọc **hẹp hơn**: chỉ tính material đang thực sự nằm trong công thức. Ta đang áp cách đọc rộng (mọi dòng) ở cả bốn gate, vì nhất quán và vì trạng thái `Considered — not used` đã làm nó thoả được.

Khác biệt thực tế giữa hai cách đọc rất hẹp nhưng có thật: **một dòng để ở `Incomplete` cho material KHÔNG nằm trong công thức** sẽ chặn Gate 7/10/11 theo cách đọc rộng, và không chặn theo cách đọc hẹp. Lý lẽ cho cách rộng: một dòng chưa dispositioned là việc sàng lọc còn dở. Lý lẽ cho cách hẹp: chính chữ của D4 là *"must not **rely on** unresolved identity-only stubs"* — mà material không có trong công thức thì gate không "rely on" nó. Chưa ai xác nhận vế nào → câu 31(e).

**Câu hỏi:** (a) một nguyên liệu **đã cân nhắc rồi không dùng** ghi thế nào — trạng thái riêng như ta làm, hay cách khác? (b) *"controlled conditional decision"* có phải `Proceed with Conditions` + controlled action như F9/D3, hay một trường riêng trên từng dòng? (c) ở Gate 7/10/11, conditional acceptance có phải đóng hết không, hay được mang theo? (d) ở Gate 7/10/11 — nơi BOM đã tồn tại — "applicable" là **mọi dòng trong sổ** hay **chỉ material trong công thức**? (e) "ít nhất 1 nguyên liệu dùng được" có đúng không, hay Gate 4 có thể pass hợp lệ khi mọi ứng viên đều bị loại?

**Không cần migration:** dòng cũ trong DB không có `evidenceStatus`. Dòng đã `approvedForUse` vẫn resolved (approval thắng); dòng chưa approve thì **đúng là chưa được dispositioned** nên chặn là đúng — backfill một disposition mà không ai ghi mới là bịa.

**Nếu trả lời khác:** `RM_EVIDENCE_*` trong `packages/shared/src/config/registers.ts`; `packages/shared/src/utils/rmEvidence.ts` (4 predicate); `clearedByConditions` trong `gateReadiness.ts` + nhánh của nó trong `gateReadinessChecklist()`; 5 item `sg04-rm-*` / `sgNN-rm-evidence-complete`.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 31.** ✅ **Năm trên sáu ý đúng như đã xây** — (a) mọi dòng phải disposition trước Gate 4 · (b) giữ trạng thái "không dùng" thay vì xoá · (c) PwC + controlled action, không cần trường phê duyệt riêng · (d) chấp nhận có điều kiện phải đóng trước Gate 7 · (e) không được Proceed khi mọi ứng viên bị loại. ⚠️ **(f) đổi cách đọc**: ở Gate 7/10/11 chặn cứng chỉ áp cho nguyên liệu **có trong công thức hiện tại**; dòng ngoài công thức thì cảnh báo. Xem Phụ lục 3 Phần 6.

#### ✅ R4-Q29 · D3 — "flagged" gồm status nào, giá trị Resolution status, và "authorised acceptance" là gì 🔴

**Đã build 2026-08-12.** Trước đó D3 **chưa có gì cả** — chính ta đã báo điều đó với SME ở vòng 3 (*"we have to report that it is not implemented at all"*), và họ trả lời bằng một đặc tả đầy hơn thứ ta đề xuất: **7 trường** + **4 giá trị** assessment + **4 luật chặn** riêng cho từng giá trị.

**Lỗ hổng nó đóng:** một dòng ở `REVIEW - possible formula match` đi qua Gate 4 bằng **`Proceed` thuần**, không cần ai đánh giá. Cùng giá trị đó chỉ bị chặn ở **Gate 7** (`sg07-prohibited-closed`) — mà tới đó công thức đã chốt ở Gate 5. Tức app đang xử lý "có thể trùng chất cấm" bằng cách bỏ qua ở đúng gate sinh ra để sàng nó.

**Phần lớn là chép lại, không phải suy đoán:** 7 cột (`reviewerAssessment` · `reviewer` · `reviewDate` · `reviewRationale` · `evidenceLink` (đã có) · `linkedNextActionId` · `resolutionStatus`), 4 giá trị **nguyên văn và đúng thứ tự** của SME, và 4 luật map vào cơ chế `hardBlock` / `clearedByConditions` vừa dựng cho D4.

**Bốn quyết định của dev:**

| # | Quyết định | Vì sao |
|---|---|---|
| 1 | **"flagged" = `REVIEW - possible formula match` + `Needs Regulatory Review`** | D3 chỉ đặt tên vế đầu (tiêu đề là *"Possible formula match"*). Gộp vế sau vào vì **cùng tình huống** (đã đẩy cho người có chuyên môn, chưa xong) và bỏ ra thì escalation đó **không chặn gì ở Gate 4**. Hướng sai an toàn hơn: reviewer luôn gỡ được bằng `Not a true match` + rationale. `Prohibited - remove` **không** thuộc đây — nó không phải "possible", và `sg04-no-remove` đã chặn thẳng |
| 2 | **`Resolution status` = `Open` / `Closed`** | D3 nêu trường, không nêu giá trị. Suy từ chính câu *"Not a true match **may be closed** after…"* |
| 3 | **Dòng flagged CHƯA ai đánh giá → chặn cả PwC** | D3 nói từng *giá trị* làm gì, không nói dòng **chưa có giá trị** làm gì. Nếu "chưa đánh giá" mà PwC gỡ được thì cả cơ chế thành tùy chọn — chọn PwC là khỏi cần đánh giá — điều không thể là ý của một quy tắc mà mọi câu đều mở đầu *"blocks Proceed until…"* |
| 4 | *"authorised acceptance"* của mức `Further information required` **chưa cài riêng** | Ghi decision PwC đã là hành vi có audit của một role được phép quyết gate, nhưng **không phải một bước acceptance riêng**. Không im lặng: item mang `coverageNote` nói đúng chỗ chưa cài |

**Map 4 luật của D3:**

| Assessment | D3 nói | Cài thế nào |
|---|---|---|
| `Critical` | chặn cả Proceed và PwC | `watchlistReviewed` → `hardBlock` |
| chưa đánh giá / thiếu hồ sơ | *(D3 không nói)* | cùng check trên → `hardBlock` **[quyết định 3]** |
| `Non-critical` | chặn Proceed thuần tới khi có assessment + rationale + action; cho PwC | `watchlistNoneConditional` → `clearedByConditions` |
| `Further information required` | chặn Proceed; cho PwC **chỉ khi** có authorised acceptance + linked action | như trên + `coverageNote` **[quyết định 4]** |
| `Not a true match` | đóng được sau khi có rationale + evidence | không chặn gì khi đã đủ hai thứ đó |

**"A genuine controlled Next Action must be used. A note alone is not sufficient."** → `linkedNextActionId` là **picker** trỏ tới bản ghi thật (`NextActionSelect`, khuôn `ClaimSelect`), và API **từ chối** id không resolve được (`brokenNextActionLinks`) — một id gõ tay chính là "a note", đúng thứ câu đó cấm.


**Hai chỗ nữa lộ ra khi project owner hỏi *"Linked Next Action ID trỏ tới đâu?"* (2026-08-12):**

**(i) Một action `Cancelled` từng tính là hợp lệ — đã sửa.** Bản đầu của `verdictDocumented` chỉ kiểm id **resolve được**, nên một finding `Non-critical` có thể dựa trên một action đã bị **huỷ** — không theo dõi gì cả, đúng thứ câu *"a note alone is not sufficient"* muốn chặn. Nay có `isControlledAction()`: mọi status **trừ `Cancelled`** đều tính. `Closed` **vẫn tính** — action đã hoàn tất và được verify nghĩa là finding đã xử lý xong, tốt hơn action đang mở chứ không tệ hơn. Cố ý **không** dùng lại `NEXT_ACTION_TERMINAL_STATUSES` (gộp `Closed` + `Cancelled`), vì hằng số đó trả lời câu khác: *"action này còn chặn gate không"*. Picker cũng gắn tag đỏ *"not a controlled action"* lên dòng `Cancelled` để người chọn biết trước.

**(ii) Picker offer action của MỌI gate, không lọc theo Gate 4** — chưa tag, ghi lại ở đây. Cân nhắc rồi để nguyên: một controlled action hợp lệ có thể nằm ở gate sau (*"verify lại ở Gate 7"*), nên lọc cứng về SG04 sẽ chặn việc đúng; còn không lọc thì chỉ rủi ro link cẩu thả, mà `gateId` đã hiện thành tag trong picker. Nếu SME muốn buộc cùng gate: sửa `NextActionSelect` (lọc `options`) + `linkedNextAction()`.

**Câu hỏi:** (a) "flagged" có gồm `Needs Regulatory Review` không, hay chỉ `REVIEW - possible formula match`? (b) `Resolution status` gồm những giá trị nào? (c) *"authorised acceptance"* là gì — cùng cơ chế acknowledge của F9, một phép kiểm quyền riêng, hay ghi PwC là đủ? (d) dòng flagged **chưa ai đánh giá** thì PwC có gỡ được không (ta đang chặn)? (e) `PB_Caution_Limits` — watch-list thứ hai — có cần cùng bộ 7 trường không? D3 viết *"each flagged watch-list result"* nhưng tiêu đề chỉ nói possible formula match. (f) action linked có buộc phải cùng gate với finding không, hay được nằm ở gate sau?

**Không cần migration:** `prohibitedIngredients` là `mode:'fixed'` — thêm **cột** không đổi số dòng, và 12 dòng seed đều ở `No formula match recorded` nên **không dòng nào flagged** trên dự án mới → check tự thoả, không chặn oan (đúng chiều S3 muốn).

**Nếu trả lời khác:** `WATCHLIST_*` trong `packages/shared/src/config/registers.ts`; 5 hàm trong `packages/shared/src/utils/watchlistReview.ts`; 2 item `sg04-watchlist-*`.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 32.** ⚠️ **(a)** "Flagged" gồm **ba** status — ta thiếu **Needs Safety Review**. ⚠️ **(b)** Resolution status có **năm** giá trị, kèm trường đánh giá tách riêng. ✅ **(c)** PwC là đủ, nhưng phải kèm điều kiện **người duyệt gate có thẩm quyền Safety/Regulatory**. ✅ **(d)** dòng chưa đánh giá chặn cả PwC. 🆕 **(e)** sổ PB Caution Limits cần **cùng bộ trường**. ✅ **(f)** action được ở gate sau, nhưng phải hiện ở gate gốc và đến hạn trước gate đóng; **finding critical không được hoãn**. Xem Phụ lục 3 Phần 6.

#### ✅ R4-Q30 · E1 — bộ giá trị Severity / Status, "Required action" có phải controlled action, và dòng chưa phán định 🔴

**Đã build 2026-08-12.** E1 có **4 vế**; trước hôm nay chỉ **1** vế được làm.

| Vế E1 | Trước | Sau |
|---|---|---|
| Safety-finding control **riêng** (9 trường) + *"Gate 7 cannot pass while any critical safety finding is open"* | ❌ | ✅ sổ `criticalSafetyFindings` |
| Pregnancy/breastfeeding ở Gate 7 **không** unconditional | ✅ 07/08 | ✅ |
| Infant-only → Infant/Baby Safety pathway | ❌ chờ A2 | ❌ **vẫn là lỗ hổng an toàn** (câu 1) |
| General products **ghi N/A kèm lý do** | ✅ (đã đúng từ trước, tôi đánh giá sai) | ✅ + siết chiều ngược |

**E1 bác thẳng thứ đang chạy:** `sg07-no-critical` **dùng chung check** với `sg07-final-safety` (cả hai đọc *"10 câu Final Safety Sign-off đều Completed"*), tức đúng thứ câu đầu của E1 phủ định — *"rather than relying **solely** on the Final Safety Sign-off"*. Comment trong code còn đoán trước: *"if the team wants a distinct critical-finding field, that is a config addition, not a rule change"*. Họ muốn.

**Chữ "solely" tự trả lời một câu thiết kế:** sổ mới là `mode:'register'` (dự án có thể **không có** finding nào), nên sổ rỗng → check tự thoả. Đúng nghiệp vụ, nhưng ai xác nhận *"đã soi và không thấy gì"*? → **`sg07-final-safety` vẫn Mandatory, giữ nguyên**. Hai cơ chế, hai câu hỏi: *"đã review chưa"* vs *"còn finding nào mở không"*. Vì thế check này **cố ý không** đi kèm `registerHasRows` như S2 đòi ở các check `.every()` — đòi ≥1 dòng finding sẽ buộc mọi dự án bịa ra một cái. Đã ghi lý do ngay tại kind để người sau không "sửa" ngược.

**9 tên trường là của E1.** Bốn chỗ là của dev:

| # | Quyết định | Vì sao |
|---|---|---|
| 1 | `Severity` = `Low` / `Medium` / `High` | E1 nêu trường, không nêu giá trị |
| 2 | `Status` = `Open` / `Closed` | E1 chỉ hàm ý phải có `Open` (*"while any … is open"*). Đã cân nhắc dùng `WORK_STATUS_OPTIONS` và **loại** — `Backtracked` vô nghĩa với một safety finding |
| 3 | **`Required action` là free text**, không phải picker Next Action như D3 | E1 viết *"Required action"* và **không** nói *"a genuine controlled Next Action must be used"* như D3 đã nói. Không tự nâng chuẩn — nhưng đây là **khác biệt giữa hai luật cùng vòng**, đáng hỏi |
| 4 | Dòng **chưa phán định** (`criticalFinding` trống) **chặn**; và dòng `Yes` + `Closed` mà **thiếu** reviewer conclusion hoặc evidence cũng chặn | E1 nói *open critical finding* làm gì, không nói dòng **chưa ai phán** làm gì — để pass được thì có thể park một finding vô thời hạn, ngược hẳn nghĩa "control". Vế thứ hai **mượn khuôn D3**, nơi SME **đã** nói cho tình huống tương tự: *"may be closed after reviewer rationale and evidence are recorded"* |

Dòng đánh `No` **không chặn gì**, bất kể status — luật E1 nói về *critical* finding.

**Tự sửa nhận định, 2026-08-12 (project owner hỏi *"dòng Key Gate Check đó chưa xử lý à?"*):** tôi đã báo vế 4 là 🟡 *"app tự pass"*. Sai — điều đó chỉ đúng với `sg07-caution-closed`. Dòng **`sg07-screen-check`** là Mandatory và `gateCheckDone` chỉ thoả khi `done+Y` **hoặc** `NA + có notes`, tức nó **chính là** đường N/A-kèm-lý-do E1 đòi. Comment cũ trong code cũng đã ghi *"the only N/A route"*. Vế 4 **đã đạt từ trước**.

**Nhưng có lỗ hổng ở chiều ngược lại, và đã sửa:** dòng đó mang chữ *"where triggered"*, app **biết** trigger bật hay không, mà **NA vẫn được nhận bất kể**. Nên trên dự án đã chọn Pregnancy, dòng này có thể bị đánh `NA` + ghi bừa một chữ là qua — tuyên bố "không áp dụng" cho đúng thứ đang áp dụng, trong khi `sg07-maternal-infant` chặn cùng gate vì lý do ngược lại. Thêm `naInvalidWhenTrigger` trên `gateCheckDone`: trigger bật thì **chỉ `done+Y`** mới thoả.

**Không thành câu hỏi mới:** E1 nói thẳng *"It is mandatory when Pregnancy, Breastfeeding or Postpartum is selected"* — chặn N/A ở đó là **thi hành** câu đó, không phải diễn giải. Đã test 8 nhánh: general + NA-có-lý-do → qua (đúng vế 4); maternal + NA-có-lý-do → **chặn**; cả hai đều cần notes nếu dùng NA.

**Câu hỏi:** (a) `Severity` gồm giá trị nào? (b) `Status` gồm giá trị nào? (c) `Required action` có phải là một Next Action có kiểm soát như D3 đòi ở Gate 4, hay free text là đủ? (d) một finding **chưa ai phán định critical hay không** thì Gate 7 có được qua không (ta đang chặn)? (e) đóng một critical finding có buộc phải có reviewer conclusion + evidence link không (ta đang buộc, mượn khuôn D3)?

**Không cần migration:** `mode:'register'` nên không có dòng nào được seed; dự án cũ có sổ rỗng và **không bị chặn thêm** — đúng, vì họ chưa từng ghi finding nào.

**Nếu trả lời khác:** `SAFETY_FINDING_*` trong `packages/shared/src/config/registers.ts`; `openCriticalSafetyFindings()` trong `packages/shared/src/utils/safetyFindings.ts`; cột của `criticalSafetyFindings`.

**Cập nhật `R4-Q2` (2026-08-12) — lỗ hổng an toàn infant-only đã đóng phần lớn, KHÔNG bằng nội dung do dev viết.**

Project owner hỏi *"E1 Gate 7 hoàn thiện rồi chứ"*. Rà lại thì phát hiện: **nội dung pathway cho trẻ sơ sinh đã có trong app từ trước** — Phase 3, section `infantSafety`, *"Compartment 3 — Infant / Baby-Contact Safety & Characteristics"*, **8 dòng INF-01…INF-08, mọi dòng gate 07** (use context · MOS điều chỉnh cho infant · hand-to-mouth · sensitiser screen · pH/barrier · eye safety · claim wording · label/PIF). Đến từ workbook V18, không phải ta viết.

**Nó bị gác sau trigger sai:** section đó chỉ được đánh giá qua `skincareForTwoIncompleteSections()`, tức **chỉ khi có target user maternal**. Dự án chỉ-cho-trẻ-sơ-sinh (chọn `Infant 0+`, không chọn Pregnancy/Breastfeeding/Postpartum) **không bị đòi hoàn thành gì** ở Gate 7.

**Đã sửa:** trigger mới `infantContact` (đọc `Infant 0+` trên checklist Target Users), check kind mới `requirementSectionComplete`, và item `sg07-infant-safety` (Conditional, trigger `infantContact`). Cộng với việc `sg07-screen-check` giờ **không cho đánh N/A** khi trigger nào trong `['skincareForTwo','infantContact']` đang bật — dòng đó mang chữ *"and baby-contact"*, mà sản phẩm cho trẻ sơ sinh chính là baby contact.

Test 5 nhánh: general adult → item tự pass (advisory), không chặn · **Infant 0+ → chặn cả `sg07-infant-safety` lẫn `sg07-screen-check`** · Infant 0+ với 8 dòng Completed → item thoả · Pregnancy → item advisory (đã phủ qua `skincare-for-two`, không chặn trùng) · Pregnancy + Infant 0+ → chặn.

**Câu hỏi vẫn MỞ, và lý do đổi:** ta đang cưỡng chế **assessment của workbook**, không phải của SME. Họ nói `Infant 0+` kích hoạt một pathway riêng và liệt kê các chủ đề nó phải phủ; 8 dòng này **có thể hẹp hơn**, có thể thuộc gate khác, hoặc cần bằng chứng mà các dòng đó không đòi. Nên câu 1 đổi từ *"xin nội dung, hiện chưa có gì"* thành *"Compartment 3 có đúng là thứ các anh muốn, hay pathway còn rộng hơn"*.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 33.** ⚠️ **(a)** Severity = Low · Medium · High · **Critical**. ⚠️ **(b)** Status = Open · Under Review · Action Pending · Verification Pending · Closed · **Superseded**. ⚠️ **(c)** "Required action" **phải** là controlled Next Action với Critical/High/Medium-cần-hành-động — free text không thay thế được. ✅ **(d)(e)** hai cách đọc của ta đều đúng, và (e) được mở rộng thêm verification/verifier/ngày đóng. Kèm luật chặn theo bậc. Xem Phụ lục 3 Phần 2.

#### ✅ R4-Q31 · E3(b) — "Critical" ánh xạ sang thang rủi ro nào, và "authorised acknowledgement" là gì 🔴

**Đã build 2026-08-12.** `sg11-changes-closed` trước đó là `manual` với comment: *"adding a readiness check here would either duplicate it or contradict it. Left for the SME round."* Vòng đó đã trả lời — và trả lời **ngược lại**:

> *"Therefore, Gate 11 requires more than a duplicate warning. It must evaluate the impact classification and closure status of each open Change Control."*

Soft-lock F9/C4 đối xử **mọi** open change như nhau; E3(b) đòi **phân hạng**. Nên nó không phải trùng lặp — nó là thứ soft-lock không làm.

**Trường mới, vì không trường nào sẵn có là "impact classification":** `riskLevel` là Low/Medium/High, `affectedArea` là text tự do. Thêm `ChangeRecord.impactAreas: string[]` (cột Postgres `TEXT[]`, migration `20260812120000`), giá trị **chép nguyên câu của SME**: *Formula · Artwork · Claims · Safety · Regulatory · Packaging · Release*, cộng hai đầu thang họ nêu riêng — `Launch-impacting` và `Administrative only`.

**Và `changes` phải vào `ProjectData`.** Trước đây nó chỉ nằm ở một slice global của store (di sản thời demo) — API **đã** load per project nhưng không gắn vào `ProjectData`, nên engine readiness không **nhìn thấy** thứ E3(b) bảo nó đánh giá. Đã thêm.

**Map 4 mức:**

| E3(b) | Cài thế nào |
|---|---|
| *Critical hoặc launch-impacting → hard-block* | `impactAreas` chứa `Launch-impacting` **hoặc** `riskLevel === 'High'` → `changeControlNoHardImpact`, PwC không gỡ |
| *Formula/artwork/claims/safety/regulatory/packaging/release → hard-block unless implementation and verification are complete* | cùng check trên. *"Implementation và verification xong"* trên lifecycle này **chính là** đạt trạng thái terminal, nên một change **đang mở** với các impact đó luôn chặn |
| *Low-risk administrative → PwC sau authorised acknowledgement* | `changeControlNoAdminImpact` + `clearedByConditions` |
| *Completed/rejected/cancelled/superseded → không chặn **nếu final disposition được ghi*** | `isChangeDispositionRecorded()` — xem dưới |

**Ba quyết định của dev:**

| # | Quyết định | Vì sao |
|---|---|---|
| 1 | *"Critical"* đọc là **`riskLevel === 'High'`** | thang rủi ro của app là Low/Medium/High, **không có** `Critical`. Cần một ánh xạ, và High là ứng viên duy nhất |
| 2 | Change **chưa phân loại** (`impactAreas` rỗng) → **chặn** | E3(b) đòi Gate 11 *"must evaluate the impact classification"*; không có gì để evaluate thì không đánh giá được. Cho qua sẽ biến cả luật thành tuỳ chọn — cùng lập luận với D3 và E1 |
| 3 | *"final disposition is recorded"* = có `closureEvidence` **hoặc** `closedDate` | `isChangeOpen()` chỉ đọc **status**, nên một change `Completed` mà không ghi gì về cách đóng vẫn tính là đã đóng — tức **vế thứ hai của câu đó bị bỏ từ F9**. Nay bổ sung |

**Một chỗ chưa cài, đã ghi rõ trên item:** *"authorised acknowledgement"* ở mức administrative — đang dùng lại bước acknowledge sẵn có của F9 trên hàng Phase Gate Flow, **không** dựng bước riêng. `coverageNote` nói thẳng điều đó.

**Câu hỏi:** (a) *"Critical"* có phải là `High` trên thang Low/Medium/High không, hay cần thêm giá trị `Critical`? (b) change **chưa phân loại impact** thì Gate 11 có được qua không (ta đang chặn)? (c) *"final disposition is recorded"* gồm những gì — closure evidence, ngày đóng, hay cả hai? (d) *"authorised acknowledgement"* có phải bước acknowledge của F9, hay là một phê duyệt riêng có kiểm tra quyền?

**Test 11 nhánh:** không có change → qua · chưa phân loại → chặn · launch-impacting → chặn · High + admin-only → chặn (rủi ro thắng) · Formula → chặn, **PwC cũng không gỡ** · admin-only low risk → chặn `Proceed` thuần, **PwC gỡ** · Completed + có disposition → qua · Completed **không** disposition → chặn · change của dự án khác → không ảnh hưởng. Link blocker trỏ `/change-control` với `absolute: true` (trang global, không có prefix `/projects/:id`).

**Nếu trả lời khác:** `CHANGE_IMPACT_*` trong `packages/shared/src/config/changeTriggers.ts`; 4 hàm trong `packages/shared/src/utils/changeImpact.ts`; 2 item `sg11-changes-*`.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 34.** ⚠️ **(a)** Critical là mức riêng **trên** High — không được gộp vào High như đang làm. ✅ **(b)** change chưa phân loại chặn Gate 11, đúng như đã xây. ⚠️ **(c)** "final disposition" gồm **tám** thứ, một ngày đóng hay một ghi chú là không đủ. ✅ **(d)** acknowledgement sẵn có dùng được, **nhưng phải giới hạn theo role** và ghi 6 trường. Xem Phụ lục 3 Phần 2.

#### ✅ R4-Q32 · E2 — giá trị Status/Regulatory approval, và "Other - specify" xử lý ra sao 🔴

**Đã build 2026-08-12.** `sg10-checklist` trước đó là `manual`, với lý do đã ghi trong config: *"deliberately not enforced the ASEAN checklist for all projects, because that would wrongly block a product not being sold in ASEAN."*

**Tiền đề đúng, kết luận sai.** E2 chọn option (b) và nói thẳng: *"The absence of a built-in country template should not mean the item is unenforced."* Đáp án là cưỡng chế **theo từng thị trường**, không phải không cưỡng chế gì.

**Đã cài:**

| Thị trường | Yêu cầu |
|---|---|
| Thuộc ASEAN | sổ **ASEAN PIF Checklist** phải xong — item `sg10-checklist-asean`, **Conditional** trigger `aseanMarket` |
| Không thuộc ASEAN | phải có dòng trong sổ mới **Regulatory Checklist Status** với đủ 6 trường E2 liệt kê — item `sg10-checklist`, **Mandatory** |

Sổ mới `regulatoryChecklistStatus` — 6 cột **đúng tên E2**: applicable market · required dossier type · owner · checklist or evidence link · status · Regulatory approval.

**Tách làm 2 item vì hai vế có tier khác nhau:** dự án chỉ bán ngoài ASEAN **không được** bị đòi checklist ASEAN, và dự án chỉ bán trong ASEAN **không cần** dòng per-market nào. Gộp một item thì không diễn đạt được điều đó.

**Ba quyết định của dev:**

| # | Quyết định | Vì sao |
|---|---|---|
| 1 | `Status` dùng lại `WORK_STATUS_OPTIONS`, `Regulatory approval` dùng lại `MARKET_APPROVAL_STATUSES` | E2 nêu hai trường, **không nêu giá trị**. Dùng lại từ vựng app đã có thay vì bịa thêm hai bộ nữa |
| 2 | **`Other - specify` tính là NON-ASEAN** | một thị trường chưa đặt tên thì không thể mặc định coi là đã được template ASEAN phủ. Hướng an toàn: đòi một dòng ghi nhận |
| 3 | Dòng chỉ tính là đủ khi có **cả 6** trường | E2 liệt kê đủ 6; thiếu một là placeholder, không phải bản ghi họ đòi |

Danh sách `ASEAN_MARKETS` là **10 nước thành viên** — dữ kiện, không phải phán định. Chỉ 6 nước có mặt trong danh sách thị trường của workbook; 4 nước còn lại liệt kê sẵn để sau này thêm vào danh sách đó không phải sửa chỗ này.

**Test 8 nhánh:** chỉ ASEAN + checklist xong → qua · chỉ ASEAN + checklist dở → chặn · chỉ EU, chưa ghi → chặn (item ASEAN hiện **advisory "không trigger"**) · chỉ EU, ghi đủ → qua · chỉ EU, ghi thiếu → chặn · Vietnam+EU → hai vế độc lập · `Other - specify` chưa ghi → chặn.

**Câu hỏi:** (a) `Status` và `Regulatory approval` nên có giá trị gì — dùng lại như trên có ổn không? (b) một thị trường ghi là `Other - specify` xử lý thế nào? (c) dòng có buộc đủ cả 6 trường mới tính không, hay chỉ cần link + approval?

**Nếu trả lời khác:** `ASEAN_MARKETS` và `regulatoryChecklistStatus` trong `packages/shared/src/config/registers.ts`; 5 hàm trong `packages/shared/src/utils/marketDossier.ts`; 2 item `sg10-checklist*`.


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 35.** ⚠️ **(a)** Dùng **hai bộ giá trị riêng** chứ không tái sử dụng WorkStatus và thang market-track. 🆕 **(b)** "Other — specify" phải ghi quốc gia hoặc khu vực pháp lý thật; chưa nêu tên và chưa xác định dossier type thì bản ghi là chưa đầy đủ và **chặn Gate 10**. ✅ **(c)** phải đủ sáu trường, và N/A phải kèm lý do **cùng reviewer có thẩm quyền**. Xem Phụ lục 3 Phần 8.

#### ✅ R4-Q33 · A3 — claim loại `Cosmetic` có phụ thuộc bằng chứng product-level không, và trạng thái costing 🔴

**Hai chuyện nhỏ, gộp một câu vì cùng là "SME chưa nói gì".**

**(a) Ranh giới của `claimNeedsPerformanceEvidence` (Gate 10).** A3: *"Mandatory where any external claim depends on **product-level** efficacy, performance, sensory, clinical, instrumental, in vitro, in vivo, consumer-use or comparative evidence."* Catalogue ghi item này *"chờ B7"*; B7 đã xong 11/08 nên mở khoá — nhưng phải chọn **category nào của B7 thì tính**:

| Category | Tính? | Vì sao |
|---|---|---|
| `Product performance` · `Sensory` | ✅ | **trùng nguyên văn** hai chữ A3 dùng |
| `Ingredient-level` | ❌ | A3 nói **product-level**, đây là ingredient-level |
| `Borderline` · `Therapeutic` | ❌ | nói về rủi ro pháp lý, không phải loại bằng chứng |
| **`Cosmetic`** | ❌ **(đang để ngoài)** | đây là ranh giới thật: *"moisturising"* là claim cosmetic nhưng vẫn dựa trên bằng chứng hiệu năng. Lấy đúng chữ của họ là cách đọc **hẹp hơn**; nới rộng bằng phán đoán của mình là cách một gate bắt đầu đòi bằng chứng không ai yêu cầu |

Đã ghi `coverageNote` nói rõ `Cosmetic` hiện không kích hoạt.

**(b) `sg05-costing` — chưa từng hỏi ai.** Item Mandatory *"Costing or commercial feasibility status"* vẫn là `manual` vì `CostingInputs` **không có trường status nào**: nó luôn có sẵn số liệu từ lúc tạo dự án, nên không có tín hiệu "đã xong chưa". Muốn cưỡng chế thì phải **tự bịa** một trường status + bộ giá trị.

Lọt lưới vì sweep **S4** chỉ soi item `source: 'dev-decision'` đang **chặn** gate; item `manual` thì chưa chặn gì nên không bị soi. Đây là giới hạn của S4, không phải lỗi của nó — nhưng đáng ghi lại.

**Câu hỏi:** (a) claim loại `Cosmetic` có được coi là phụ thuộc bằng chứng product-level không? (b) *"Costing or commercial feasibility status"* nên đọc từ đâu — thêm một trường trạng thái vào phần Costing (nếu vậy thì giá trị gồm những gì, ai chốt), hay nó đã nằm ở chỗ nào khác mà ta chưa thấy?

**Nếu trả lời khác:** `CLAIM_CATEGORIES_NEEDING_PERFORMANCE_EVIDENCE` trong `packages/shared/src/config/registers.ts`; `sg05-costing` trong `gateReadiness.ts` (hiện `manual`).

---


> ✅ **Đã trả lời (24/08/2026) — bản gửi câu 36.** ⚠️ **(a)** Claim **Cosmetic CÓ** kích hoạt yêu cầu bằng chứng product-level khi nó khẳng định kết quả của thành phẩm — cách đọc hẹp của ta là sai. Kèm trường **Evidence basis required** (7 giá trị) để giữ ranh giới ingredient-level. 🆕 **(b)** thêm **Costing / Commercial Feasibility Status** (6 giá trị) + assessor/ngày/giả định/link; vẫn **Supporting** trừ khi dự án được chỉ định phụ thuộc thương mại. Xem Phụ lục 3 Phần 5 và 9.

## Round 5 — soạn dần, GỬI SAU KHI XONG CẢ 36 CÂU VÒNG 4

> **Quyết định của chủ dự án, 24/08/2026:** *"Round 5 gửi SME sẽ là sau khi đã đi qua 36 câu ở round 4, khi đó round 5 mới không có sự thay đổi gì thêm. Có thể vừa làm vừa soạn câu hỏi round 5."*
>
> Vòng 4 đã cho thấy vì sao: hai câu (`R4-Q15`, `R4-Q16`) phải chèn thêm **sau** khi bản gửi đã soạn, vì chúng chỉ lộ ra lúc build. Nhóm 1 vừa xong cũng đã thêm `R5-Q11`. Gửi sớm là gửi một danh sách còn động.
>
> **Hệ quả với cách build — quan trọng hơn cả việc gửi lúc nào.** Không nhóm nào được *chờ* một câu R5, vì có một vòng lặp không lách được: nhóm 3 cần `R5-Q7`, nhưng `R5-Q7` chỉ gửi sau khi 36 câu xong, mà **câu 18 và 29 chính là nhóm 3**. Nên từ nay: **build trên giả định có tài liệu, gắn `[ASSUMPTION: R5-Qn]` tại chỗ quyết định**. Tag không còn nghĩa "đang chờ để làm" mà là "đã làm theo cách đọc này, sẽ sửa nếu trả lời khác" — đúng cơ chế repo đã có và sweep TAG đã canh.
>
> Vì code sẽ chạy trên các giả định này lâu hơn Vòng 4, dòng **"Nếu trả lời khác thì sửa ở đâu"** của mỗi câu nay là phần bắt buộc, không phải phần trang trí. Ở Vòng 4 chính nó đã biến việc đóng 33 câu thành việc máy móc thay vì khảo cổ.
>
> **Bản gửi đi:** [`../rounds/2026-10-30-our-questions-round5.md`](../rounds/2026-10-30-our-questions-round5.md) — soạn song song, đánh số liền mạch 1–42 (đánh lại ngày 30/10 để gửi; đã gỡ các câu thành quy tắc phần mềm SW-38..51) theo ngôn ngữ nghiệp vụ, không có tên file hay định danh code. Đổi tên thành `YYYY-MM-DD-our-questions-round5.md` **đúng ngày gửi**, và sau đó không sửa nữa.
>
> *Sửa 24/08 sau khi chủ dự án hỏi lại:* trước đó tôi đã kết luận là **chưa** tạo file trong `docs/rounds/`, lấy lý do "thư mục đó là bằng chứng". Đọc lại `rounds/README.md` thì lý do đó lẫn hai việc — *không sửa sau khi gửi* ≠ *không được soạn trong đó* — và chính README nêu bài học ngược lại: *"lưu bản gửi đi ngay khi gửi, đừng đợi bản trả lời về"*, sau khi bộ câu hỏi Vòng 3 bị thiếu khỏi repo. Vòng 4 cũng đã làm đúng cách này: bản gửi tồn tại trong `rounds/` suốt ba ngày soạn (09/08 → 12/08) rồi mới đổi tên theo ngày gửi.

**Cột Gửi số** là cầu nối giữa hai bản — khi SME trả lời "3 — option (b)" thì biết ngay nó đóng câu nội bộ nào.

| ID nội bộ | Gửi số (bản nháp) | Chủ đề |
|---|---|---|
| R5-Q6 | **1** | "Responsible reviewer" của một item readiness là ai; item nào là critical; acknowledgement hết hiệu lực khi hoàn cảnh đổi (1(a)(b)(c)); danh sách dùng chung của công ty đổi sau khi gate qua (1(d)) |
| R5-Q11 | **2** | Câu trả lời "có cần Change Control không" — một mục cho mỗi phát hiện |
| ✅ R5-Q12 | **3** (đã trả lời 05/11, đã xây 11/11/2026) | Safety finding `Superseded` có cần bằng chứng đóng như `Closed` không — không: có bản ghi supersession riêng |
| ✅ R5-Q10 | — (SW-47) | Sáu giá trị disposition Gate 4 thay thế hay bổ sung cho Product status — đã quyết: bổ sung, hai cột |
| ✅ R5-Q34 · R5-Q76 | **4(a)** (R5-Q34 đã quyết SW-47; R5-Q76 còn mở cho danh sách Caution) | Hệ thống tự đặt "REVIEW - possible formula match" (Q34 hỏi, Q76 là bản đã build trên sổ Prohibited) |
| ✅ R5-Q63 | **4(b)** (đã trả lời 05/11, đã xây 11/11/2026) | Product status của hai watch-list nhập tới Gate 7 hay chỉ Gate 4 — tới Gate 7, như ta đọc |
| ✅ R5-Q8 | **5(a)** (đã trả lời 05/11, đã xây 11/11/2026) | Ai xác nhận mười dữ kiện supersession theo thị trường — từng function chịu trách nhiệm, Quality điều phối, final approver xác nhận |
| ✅ R5-Q53 | **5(b)–(e)** (đã trả lời 05/11, đã xây 11/11/2026) | Khi nào phiên bản cũ chuyển trạng thái; Minor; chưa từng launch; lịch review khi hai phiên bản cùng bán |
| ✅ R5-Q9 | **6** (đã trả lời 05/11, đã xây 11/11/2026) | Ai phán định một thay đổi Claims Library là "critical" — các function có chuyên môn xác nhận, Quality điều phối |
| ✅ R5-Q48 · R6-Q13 | **7** (đã trả lời 05/11, đã xây 11/11/2026; R6-Q13 hỏi lại các chỗ ta đọc) | "Công thức mới" trong trigger scale-up (vế 18 vùng ảnh hưởng, 7(a), là vế còn lại của câu 12 Vòng 4, chưa có ID R5; 02/11/2026 thêm phương án (iii): đánh giá thành danh sách một bản ghi cho mỗi lĩnh vực, theo cùng nguyên tắc độ chi tiết mịn hơn như câu 2 — chỉ hỏi, chưa xây, nên chưa cần ID hay tag) |
| ✅ R5-Q67 · R6-Q14 | **8** (đã trả lời 05/11, đã xây 11/11/2026; R6-Q14 hỏi lại các chỗ ta đọc) | Thẩm quyền Safety/Regulatory chấp nhận finding watch-list: ở người đánh giá hay người duyệt gate |
| ✅ R5-Q16 · R6-Q15 | **9** (đã trả lời 05/11, đã xây 11/11/2026; R6-Q15 hỏi lại các chỗ ta đọc) | Gap: "controlled action" và due date ghi ở đâu |
| ✅ R5-Q46 | — (SW-49) | Controlled action khi để ngỏ dạng sản phẩm ở Gate 2 — đã quyết: trường Confirmed product form là đủ |
| ✅ R5-Q20 · R6-Q16 | **10** (đã trả lời 05/11, xây phần lõi 11/11/2026; R6-Q16 hỏi lại các chỗ ta đọc và liệt kê phần chưa xây) | Change Control chạm gate đã pass: có tự mở lại gate đó không (gồm Gate 11–12 tự mất passed) |
| ✅ R5-Q19 · R6-Q17 | **11 (1)(2)** (đã trả lời 05/11, xây phần lõi 11/11/2026; R6-Q17 hỏi lại các chỗ ta đọc và liệt kê phần chưa xây) (11(3) cũ đã quyết SW-43) | Chín nơi ghi thay đổi: một loại sổ hay nhiều; ranh giới; Major version có tạo Change Control không |
| ✅ R5-Q18 · R6-Q17 | **11 (3)** (đã trả lời, chưa xây — xem R6-Q17) | Sổ do Final Approver kiểm soát (trước là "NP Controlled") là sổ riêng hay thẩm quyền trên sổ chung |
| ✅ R5-Q27 · R6-Q17 | **11 (4)** (đã trả lời, đã xây) | "Một bản ghi Change Control hợp lệ" của câu 8 — sổ nào được tính |
| ✅ R5-Q49 · R6-Q18 | **12** (đã trả lời 05/11, xây 13/11/2026; R6-Q18 hỏi lại các chỗ ta đọc) | Thêm thị trường sau Gate 1 có mở lại gate trước không |
| ✅ R5-Q52 | — (SW-53) | Phiên bản Major mở lại cả các dòng Gate 10–12 của dự án — đã quyết |
| ✅ R5-Q21 · R6-Q19 | **13** (đã trả lời 05/11, xây 13/11/2026; R6-Q19 hỏi lại các chỗ ta đọc) | Đóng sổ hai chữ ký theo từng gate |
| ✅ R5-Q22 · R6-Q20 | **14** (đã trả lời 05/11, xây 13/11/2026; R6-Q20 hỏi lại các chỗ ta đọc) | "N/A kèm lý do" ở Phase 2–4 |
| ✅ R5-Q23 · R6-Q21 | **15** (và 9(b)) (đã trả lời 05/11, xây 13/11/2026; R6-Q21 hỏi lại các chỗ ta đọc) | Hoãn Should/Could: ai sở hữu, hạn khi nào, có bắt buộc priority không |
| ✅ R5-Q24 · R6-Q22 | **16** (đã trả lời 05/11, xây 14/11/2026; R6-Q22 hỏi lại các chỗ ta đọc) | Sổ General Restricted & Caution: hình dạng, có thuộc Gate 4 không |
| ✅ R5-Q25 · R6-Q25 | **17(a)** (đã trả lời 05/11, xây 25/11/2026; R6-Q25 hỏi lại các chỗ ta đọc) | Danh sách Channel của bản ghi Publication / Deployment |
| ✅ R5-Q38 · R6-Q25 | **17(b)** (đã trả lời 05/11, xây 25/11/2026; R6-Q25 hỏi lại các chỗ ta đọc) | "Được duyệt cho thị trường / kênh" đọc ở đâu |
| ✅ R5-Q35 · R5-Q36 · R5-Q37 · R6-Q26 | **18(a) · (b) · (c)** (đã trả lời 05/11, xây 25/11/2026; R6-Q26 hỏi lại một chỗ ta đọc) | Claim "Not Approved" ở Gate 3 · Technical review · ai ghi nhận duyệt revision |
| ✅ R5-Q28 · R6-Q27 | **19(a)** (đã trả lời 05/11, xây 25/11/2026; R6-Q27 hỏi lại một chỗ ta đọc) | Thị trường đã rút còn cần làn ký Gate 12 không |
| ✅ R5-Q44 · R6-Q27 | **19(b)** (đã trả lời 05/11, xây 25/11/2026; R6-Q27 hỏi lại một chỗ ta đọc) | Gate 10–11 theo thị trường: dự án chỉ qua khi mọi thị trường sẵn sàng |
| ✅ R5-Q31 · R6-Q28 | **20** (đã trả lời 05/11, xây 25/11/2026; R6-Q28 hỏi lại một chỗ ta đọc) | Gate 10: trạng thái checklist và approval nào tính là xong |
| ✅ R5-Q32 · R6-Q29 | **21** (đã trả lời 05/11, xây 26/11/2026; R6-Q29 hỏi lại một chỗ ta đọc) | Dự án phụ thuộc thương mại: costing nào cho Proceed thường |
| ✅ R5-Q30 · R5-Q45 · R6-Q30 | **22(a) · (b)** (đã trả lời 05/11, xây 26/11/2026; R6-Q30 hỏi lại một chỗ ta đọc) | Gate 12: bằng chứng đóng product-performance feedback · tín hiệu kéo review sớm |
| ✅ R5-Q56 · R5-Q39 · R5-Q42 · R6-Q31 (R5-Q2 còn mở) | **23(a) · (b) · (c) · (d)** (đã trả lời 05/11, xây 26/11/2026; R6-Q31 hỏi lại các chỗ ta đọc) | Một người giữ hai vai: ba chữ ký gate · đóng action · xác nhận Major/Minor · chữ ký phase (một phần của Q2) |
| ✅ R5-Q60 · R5-Q61 · R6-Q32 | **24(a) · (b)** (đã trả lời 05/11, xây 26/11/2026; R6-Q32 hỏi lại các chỗ ta đọc) | Action Critical mở chặn cả Proceed with Conditions · action Critical đã đóng/huỷ |
| ✅ R5-Q40 · R6-Q33 | **25** (đã trả lời 05/11, xây 26/11/2026; R6-Q33 hỏi lại các chỗ ta đọc) | Thị trường đã bán có mở lại PIF mà giữ launch approval không |
| ✅ R5-Q41 · R6-Q34 | **26** (đã trả lời 05/11, xây 26/11/2026; R6-Q34 hỏi lại các chỗ ta đọc) | Bản ghi deviation khi phát hành chưa được duyệt |
| ✅ R5-Q43 · R6-Q35 | **27** (đã trả lời 05/11, xây 26/11/2026; R6-Q35 hỏi lại các chỗ ta đọc) | Ai chấp nhận pre-work của một phase |
| ✅ R5-Q54 | — (SW-46) | Nhóm dễ tổn thương mà Target Users Gate 02 không suy ra — đã quyết: ghi kèm cảnh báo và lý do |
| ✅ R5-Q47 · R5-Q62 · R6-Q36 | **28(a) · (b)** (đã trả lời 05/11, xây 26/11/2026; R6-Q36 hỏi lại các chỗ ta đọc) | Evidence basis required nhập ở gate nào · Release decision ở Gate 9 hay 11 |
| ✅ R5-Q50 · R6-Q37 | **29** (đã trả lời 05/11, xây 26/11/2026; R6-Q37 hỏi lại các chỗ ta đọc) | "Approved artwork version" ở Gate 11 đọc gì |
| ✅ R5-Q51 · R6-Q38 | **30** (đã trả lời 05/11, xây 26/11/2026; R6-Q38 hỏi lại các chỗ ta đọc) | Yêu cầu bao bì theo thị trường ghi ở đâu, chứng minh bằng gì |
| ✅ R5-Q65 · R6-Q39 | **31** (đã trả lời 05/11, xây 26/11/2026; R6-Q39 hỏi lại các chỗ ta đọc) | Sổ nào được để trống / phải có dòng (bảng 78 sổ) |
| ✅ R5-Q66 · R6-Q40 | **32** (đã trả lời 05/11, xây 26/11/2026; R6-Q40 hỏi lại các chỗ ta đọc) | Change Control mở trước hay sau khi thay đổi xảy ra |
| ✅ R5-Q68 · R6-Q41 | **33** (đã trả lời 05/11, xây 27/11/2026; R6-Q41 hỏi lại các chỗ ta đọc) | Dòng watch-list thuộc phạm vi gate nào theo Linked gate |
| ✅ R5-Q71 · R5-Q72 · R5-Q73 · R6-Q42 | **34** (đã trả lời 05/11, xây 27/11/2026; R6-Q42 hỏi lại các chỗ ta đọc) | Chuẩn bằng chứng Sheet 6: gate "đi tiếp" · Grade và transferability · hồ sơ tìm tài liệu |
| ✅ R5-Q33 | — (SW-39) | Đóng gap Critical/High đã giải quyết — đã quyết: trạng thái Resolved |
| ✅ R5-Q55 | **35** (đã trả lời 05/11, xây 27/11/2026; luật phần mềm, không hỏi lại) | Stage status phải Complete trước chữ ký Proceed |
| ✅ R5-Q57 · R5-Q59 · R6-Q43 (✅ R5-Q58 đã quyết SW-41, SW-40) | **36** (đã trả lời 05/11, xây 27/11/2026; R6-Q43 hỏi lại các chỗ ta đọc) | Next Action sau khi gate qua: thêm mới (SW-41) · thực hiện điều kiện không ký lại · ai được xoá |
| ✅ R5-Q74 · R6-Q44 | **37** (đã trả lời 05/11, xây 06/11 – 27/11/2026; R6-Q44 hỏi lại các chỗ ta đọc) | Chức năng ở cột Owner ứng với người nào của dự án |
| ✅ R5-Q77 · R6-Q45 | **38** (đã trả lời 05/11, xây 11/11 – 27/11/2026; R6-Q45 hỏi lại các chỗ ta đọc) | Cột "ref" thay đổi trỏ vào đâu |
| ✅ R5-Q78 · R6-Q46 | **39** (đã trả lời 05/11, xây 27/11/2026; R6-Q46 hỏi lại các chỗ ta đọc) | Trace ID của Batch Formula Trace |
| ✅ R5-Q79 · R6-Q47 | **40** (đã trả lời 05/11, xây 27/11/2026; R6-Q47 hỏi lại các chỗ ta đọc) | Artwork / Label Review Checklist: năm dòng tên PI và gate bắt buộc |
| ✅ R5-Q80 · R6-Q48 | **41** (đã trả lời 05/11, xây 27/11/2026; R6-Q48 hỏi lại các chỗ ta đọc) | "Incomplete — evidence review required" hiện bằng ô trống |
| ✅ R5-Q82 · R6-Q49 | **42** (đã trả lời 05/11, xây 27/11/2026; R6-Q49 hỏi lại các chỗ ta đọc) | Nhiều mẫu panel trong một dự án |
| ✅ R5-Q13 · ✅ R5-Q14 · ✅ R5-Q17 | — | Đã quyết là quy tắc phần mềm (SW-31, SW-32, SW-30), không gửi SME |
| R5-Q1 · R5-Q3 · R5-Q4 | **chưa có trong bản nháp** | Chữ ký phase (ai chỉ định và gỡ) · ba tên ở Guide · chữ ký vẽ tay + authenticator |
| R5-Q5 · R5-Q7 · R5-Q15 · R5-Q26 · R5-Q29 | **chưa có trong bản nháp** | "Chưa đánh giá" ghi ở đâu · phạm vi ảnh chụp bằng chứng theo gate · ai thấy/sửa trang dữ liệu tham chiếu · hai ô Claims Library nói ngược nhau (cảnh báo hay chặn) · mục Conditional đã kích hoạt có đánh N/A được không |
| R5-Q64 · R5-Q69 · R5-Q70 · R5-Q75 | **chưa có trong bản nháp** | Cột mã nguyên liệu của ma trận an toàn · ai đổi duyệt market · hai ô người của Product Development Report · Safety decision tự đặt của ma trận |

### Round 5, phần 1 — raised while implementing D1 ở cấp phase (2026-08-20)

**Chưa gửi.** Cùng quy ước với Round 4: ID ổn định, tag `[ASSUMPTION: Rn-Qm]` tại chỗ quyết định, và mỗi câu kết bằng "Nếu trả lời khác thì sửa ở đâu". Sweep TAG của `verify:readiness` trước đây hardcode `R4-Q…` nên **bỏ qua im lặng** tag `R5-Q1` đầu tiên vừa gắn — đã sửa thành `R\d+-Q\d+` cùng ngày; đây đúng là kiểu lỗi mà sweep đó tồn tại để bắt.

| ID | Chủ đề | Trạng thái |
|---|---|---|
| R5-Q1 | Chữ ký phase: Lead chỉ định người ký · chỉ người đó ký được · ai được gỡ chữ ký | 🔴 |
| R5-Q2 | D1 có áp cho khối chữ ký **phase** không, hay chỉ cho chữ ký **gate** | 🔴 |
| R5-Q3 | Ba cái tên trong dòng "Approval route" của Guide ứng với ba vai trò nào | 🔴 |
| R5-Q4 | Chữ ký vẽ tay + xác thực hai bước khi ký phase — có cần, và bắt buộc tới mức nào | 🔴 |

#### R5-Q1 · Chữ ký phase — ai chỉ định người ký, và ai được gỡ 🔴

**Đã làm (theo quyết định của chủ dự án 20/08):** khối Prepared / Reviewed / Approved của mỗi phase giờ hoạt động như sau — **Project Lead của dự án** (field `identity.projectLead`, bắt buộc chọn khi tạo dự án) chỉ định 1 người cho từng dòng; **chỉ đúng người được chỉ định mới ký được** dòng đó; dòng `Approved by` **ngoài ra** vẫn phải có capability `phase:N|approve`. Trước đây `Name`/`Signature / initials` là ô nhập tự do nên một dòng có thể ghi tên người này trong khi server ghi nhận người khác đã lưu.

**Ba điểm là suy đoán của dev, chưa hỏi ai:**

**(a) Lead được so bằng TÊN.** `identity.projectLead` lưu `displayName` (giống `reviewers`), nên kiểm tra là `session.displayName === identity.projectLead`. Hai người trùng tên sẽ cùng quyền chỉ định. Cách chắc chắn hơn là lưu user id trên `projects`, nhưng đó là đổi schema của `projects`, không phải của chữ ký.

**(b) Gỡ chữ ký: chỉ chính người đã ký (hoặc admin), kèm lý do bắt buộc.** Cố tình **không** cho Lead gỡ: Lead gỡ được chữ ký của reviewer thì Lead lật được kết luận mình không đồng ý. Admin được gỡ để xử lý trường hợp tài khoản đó đã rời công ty. Lý do bắt buộc theo B4.

**(c) Dòng đã ký thì không đổi được người.** Muốn đổi phải gỡ chữ ký trước — nếu không, bảng sẽ hiện một chữ ký nằm cạnh tên người khác.

**Câu hỏi:** (a) Người chỉ định người ký nên là **Project Lead** hay **Project Manager** (một trong 13 review role)? Hai từ này đang là hai thứ khác nhau trong hệ thống. (b) Ai được gỡ một chữ ký đã ký — chỉ chính người ký, hay Lead/Project Manager cũng được? (c) Người được chỉ định ký `Approved by` mà role không có quyền duyệt phase thì nên **chặn** (đang làm vậy) hay coi việc được chỉ định là đủ?

**Nếu trả lời khác:** `assertIsProjectLead`, `signSignOff`, `withdrawSignOff` trong `apps/api/src/projects/projects.service.ts`; `isLead`/`canApprove` trong `apps/web/src/components/SignOffBlock.tsx`.

#### R5-Q2 · D1 có áp cho khối chữ ký phase, hay chỉ cho chữ ký gate 🔴

D1 nói *"The phase-level sign-off block remains as an additional phase-closure approval and is not replaced"* — tức là **giữ nó**, nhưng **không nói** nó có phải mang đủ 6 trường (người đã xác thực · role · thời điểm · quyết định · phiên bản bản ghi · comment) như chữ ký gate hay không. Chúng tôi đã **áp cả 6 trường cho khối phase** với lập luận: một chữ ký lỏng hơn ở cấp phase thì làm hỏng luôn ý nghĩa của cấp gate, và ô nhập tự do là lỗ hổng thật (ghi tên A, hệ thống ghi B). Đây là hướng **siết chặt**, không nới, nhưng vẫn là suy đoán.

Hai hệ quả kèm theo, cũng chưa hỏi:

- **Comment bắt buộc khi quyết định khác `Proceed`.** D1 chỉ viết *"comment where required"* mà không nói khi nào. Đọc là: mọi thứ khác `Proceed` đều mang theo điều kiện hoặc lý do nên phải ghi ra. Cùng một chỗ trống với `R4-Q26`, đã gắn tag ở đó.
- **Tính độc lập ở cấp phase chỉ CẢNH BÁO, không chặn.** Điều khoản độc lập của D1 viết cho gate ("safety-, regulatory-, claims- or release-critical"), và không có định nghĩa nào cho biết phase nào là critical. Một người ký 2–3 dòng của cùng một phase hiện chỉ hiện banner vàng.

**Câu hỏi:** (a) Khối chữ ký phase có phải mang đủ 6 trường như chữ ký gate không? (b) Một người có được ký nhiều hơn một trong ba dòng của cùng một phase không — nếu không thì áp cho cả 4 phase hay chỉ những phase nhất định?

**Nếu trả lời khác:** `signSignOff` trong `apps/api/src/projects/projects.service.ts` (bỏ/nới các điều kiện); banner `sharedSigner` trong `apps/web/src/components/SignOffBlock.tsx`; `isSignedOff` trong `packages/shared/src/types/index.ts` và hai chỗ dùng nó trong `gateProgress.ts`.

#### R5-Q3 · Ba cái tên trong dòng "Approval route" của Guide ứng với ba vai trò nào 🔴

**Nguyên tắc chủ dự án nêu 20/08:** mọi tên người xuất hiện trong workbook, khi số hoá, đều là **dữ liệu động gán theo từng dự án**, không phải giá trị mặc định — Excel buộc phải viết tên cứng vào ô cho dễ hình dung, ứng dụng thì không.

Áp nguyên tắc đó, một dòng trong tab Guide phải đổi cách viết. Nguyên văn workbook: *"Current route: Chris prepares study proposal, George/Head of Department signs off, Sekar or nominated independent reviewer signs off outside the department."* Đã đổi thành ba **vai trò** mà workflow C2 đang có sẵn: Study Author chuẩn bị · Department Study Reviewer (head of department) ký · Independent Reviewer ngoài phòng ban ký.

**Vì sao vẫn là suy đoán:** câu gốc đúng cấu trúc 3 bước của C2 và chữ *"Head of Department"* / *"independent reviewer outside the department"* nằm ngay trong câu, nên tín hiệu rất mạnh — nhưng việc **Chris = Study Author** là suy ra từ ngữ cảnh câu, không phải từ một bảng ánh xạ nào. Trong `REVIEW_ROLES` thì Chris là **Project Manager**, không phải Study Author; nếu người viết câu đó thực sự muốn nói "Project Manager chuẩn bị proposal" thì bản dịch này sai một vai.

**Câu hỏi:** trong câu Approval route, ba người được nêu ứng với ba vai trò nào — Study Author / Department Study Reviewer / Independent Reviewer (đang hiểu vậy), hay là Project Manager / R&I / Quality & GMP theo đúng vùng phụ trách của họ trong workbook?

**Nếu trả lời khác:** dòng `Approval route` trong `SYSTEM_GUIDE` của `apps/web/src/pages/RegisterHubPage.tsx`.

#### R5-Q4 · Chữ ký vẽ tay + xác thực hai bước khi ký phase 🔴

**Đã làm (20–21/08):** ngoài 6 trường D1 yêu cầu, người ký có thể **đính thêm ảnh chữ ký vẽ tay** của mình vào dòng sign-off. Chữ ký được vẽ một lần ở My Account; mỗi lần đính vào một lần ký thì phải nhập **mã 6 số từ app authenticator** (TOTP) — mã được ràng buộc vào đúng một hành vi `(dự án, phase, vai trò)` và chỉ dùng được một lần. Ảnh được **chụp lại tại thời điểm ký**, không phải tham chiếu sống, nên sửa chữ ký sau này không làm thay đổi thứ một chữ ký cũ đã hiện. Gỡ chữ ký thì xoá cả ảnh.

Kênh xác thực là **quyết định của chủ dự án (21/08)**: chuyển từ mã gửi email sang app authenticator — không cần quyền `Mail.Send` cũng không cần mailbox có license, và yếu tố xác thực nằm trên thiết bị người ký giữ thay vì trong một hộp thư người khác cũng vào được. Cái **chưa hỏi ai** là ba điểm dưới đây.

**(a) D1 không hề nhắc tới ảnh chữ ký.** Danh sách 6 trường của D1 là: người đã xác thực · role · thời điểm · quyết định · phiên bản bản ghi · comment. Ảnh vẽ tay là **thứ chúng tôi thêm**, với lập luận: bản giấy/PDF xuất ra cho hồ sơ đọc như một chữ ký thật, và nó không thay thế bất cứ trường nào trong 6 trường kia. Nhưng nếu đội duyệt coi ảnh vẽ tay là **hình thức**, thậm chí gây nhầm là bằng chứng mạnh hơn thực tế, thì nên bỏ.

**(b) ~~Đính chữ ký là TÙY CHỌN~~ — ĐÃ CHỐT 22/08 bởi chủ dự án: BẮT BUỘC.** Bản đầu (21/08) để đính ảnh là tùy chọn qua một checkbox, nên ký "trơn" không hỏi mã và hai bước chỉ bảo vệ *cái ảnh*, không bảo vệ *hành vi ký*. Chủ dự án chỉ ra rằng đính chữ ký là việc bắt buộc để ký, nên đường ký "trơn" đã bị bỏ: **mọi** lần ký phase giờ đều đính chữ ký đã lưu và đều đòi mã authenticator mới. Ép ở **cả hai lớp** — UI chỉ còn một nút, và `signSignOff` ở API từ chối request không có proof (đã kiểm bằng curl: ký không token → 400, token bịa → 400, xin step-up khi chưa lưu chữ ký → 400).

**Hệ quả có chủ ý:** một người được chỉ định ký mà **chưa lưu chữ ký hoặc chưa đăng ký authenticator thì không ký được gì** — nút hiện lý do và link sang My Account, và phase không đóng được cho tới khi người đó tự thiết lập.

**(c) Mất điện thoại thì admin reset, không có backup code.** Người dùng tự gỡ authenticator phải nhập mã hiện hành (để session bị chiếm không gỡ được lớp bảo vệ). Mất thiết bị thì nhờ admin reset ở Users & Roles — admin không bao giờ thấy secret, người dùng tự đăng ký lại. Cố tình **không** làm backup code: một tờ mã in ra để trong ngăn bàn thì mở đúng cái cửa mà lớp này vừa khoá.

**Câu hỏi còn lại:** (a) Chữ ký vẽ tay có cần trong hồ sơ không, hay 6 trường D1 là đủ? Nếu đội duyệt trả lời "không cần" thì mức bắt buộc ở (b) phải xem lại theo, vì lớp thứ hai hiện gắn với việc đính ảnh. (b) ~~tùy chọn hay bắt buộc~~ — chủ dự án đã chốt BẮT BUỘC; phần còn mở là ở cấp **gate** sau này có áp cùng mức không. (c) Hai lớp có cần cho cả `Prepared by` / `Reviewed by`, hay chỉ `Approved by`? (Hiện áp cho cả ba.)

**Nếu trả lời khác:** khối `input.attachSignature` trong `signSignOff` và `verifySignOffStepUp` ở `apps/api/src/projects/projects.service.ts`; `apps/api/src/verification/totp.service.ts` (bỏ hẳn yếu tố thứ hai); `TotpEnrollCard.tsx` + thẻ Signature trong `apps/web/src/pages/MyAccount.tsx` (bỏ chỗ đăng ký); `wantsSignature`/`SignatureStepUpModal` trong `apps/web/src/components/SignOffBlock.tsx`.

---

### Round 5, phần 2 — phát sinh từ chính đáp án Vòng 4 (24/08/2026)

**Chưa gửi.** Vòng 4 đóng cả 33 câu, nhưng vài đáp án nêu ra một yêu cầu mà không nói nó được **ghi ở đâu** hoặc **ai quyết**. Sáu câu dưới đây là những chỗ đó — không phải chỗ ta bất đồng, mà chỗ ta không đủ thông tin để build mà không đoán. Cùng quy ước: ID ổn định, `[ASSUMPTION: Rn-Qm]` tại chỗ quyết định, và mỗi câu kết bằng "Nếu trả lời khác thì sửa ở đâu".

**Bảng này lớn dần theo từng nhóm được build** — cột cuối ghi nhóm nào làm nó lộ ra, để khi soạn bản gửi ở cuối biết câu nào đã chạy trên giả định bao lâu.

| ID | Chủ đề | Liên quan nhóm | Lộ ra khi |
|---|---|---|---|
| R5-Q5 | "Chưa đánh giá" hiển thị và được ghi ở đâu, cho 7 trigger đọc từ bảng | Nhóm 1 (nền tảng) | thiết kế nhóm 1 |
| R5-Q6 | "Responsible reviewer" của một *item readiness* là ai | Nhóm 1 (câu 16) | thiết kế nhóm 1 |
| R5-Q7 | Phạm vi của ảnh chụp bằng chứng theo gate | Nhóm 3 | đọc câu 29(1) |
| R5-Q8 | Ai được ký quyết định supersession theo thị trường | Nhóm 8 | đọc câu 2 |
| R5-Q9 | Ai phán định một thay đổi Claims Library là "critical" | Nhóm 4d | đọc câu 28(5) |
| R5-Q10 | Gate 4 sáu giá trị disposition ↔ ba status flagged sẵn có | Nhóm 6 | đối chiếu câu 6 với câu 32(a) |
| R5-Q11 | Câu trả lời câu 8 ghi một lần cho dự án hay từng phát hiện | Nhóm 1 (câu 8) | **build nhóm 1** |
| R5-Q12 | Safety finding `Superseded` có cần kết luận + bằng chứng như `Closed` | Nhóm 2 (câu 33) | **build nhóm 2** |
| R5-Q13 | Thiếu quyết định `Reject / Stop` mà câu 3 và 29 đều nêu | Nhóm 2 (câu 3) | **build nhóm 2** |
| R5-Q14 | "Safety **hoặc** Regulatory authority" — một trong hai đủ, hay cần cả hai | Nhóm 2 (câu 32c) | **build nhóm 2** |
| R5-Q15 | Trang dữ liệu tham chiếu cấp công ty: ai *thấy* khác ai *sửa* | Nhóm 4a/4b | **build nhóm 4b** |
| R5-Q16 | Gap High — "controlled action" là Next Action có kiểm soát?, due date ghi đâu | Nhóm 2 (câu 3) | **chủ dự án thử luồng gap** |
| R5-Q22 | 'N/A kèm lý do' có áp cho bảng requirement của Phase 2-4 không | Độc lập (câu 21) | **build nhóm độc lập** |
| R5-Q23 | Hoãn một requirement Should/Could: ai sở hữu, hạn khi nào, và có bắt buộc priority không | Độc lập (câu 21) | **build nhóm độc lập** |
| R5-Q24 | Sổ "General Restricted & Caution" mới — hình dạng đúng chưa, và có thuộc Gate 4 không | Nhóm 6 (câu 5) | **build nhóm 6** |
| R5-Q25 | Danh sách kênh của bản ghi Publication / Deployment | Nhóm 5 (câu 30d) | **build nhóm 5** |
| R5-Q28 | Thị trường đã rút còn cần làn ký Gate 12 không | Rà soát luật SME (A9) | **rà soát 04/10/2026** |
| R5-Q29 | Mục Conditional đã kích hoạt có còn được đánh N/A không | Rà soát luật SME (B8) | **rà soát 04/10/2026** |
| R5-Q30 | "Product-performance feedback" ở Gate 12 đọc bằng chứng nào | Rà soát luật SME (B9) | **rà soát 04/10/2026** |
| R5-Q31 | Những trạng thái nào của checklist thị trường được coi là xong ở Gate 10 | Rà soát luật SME (B10) | **rà soát 04/10/2026** |
| R5-Q32 | Dự án phụ thuộc thương mại: costing thế nào thì được Proceed thường | Rà soát luật SME (B11) | **rà soát 04/10/2026** |
| R5-Q33 | Đóng một gap Critical/High như thế nào | Rà soát luật SME (B14) | **rà soát 04/10/2026** |
| R5-Q34 | Thế nào là đã "tiếp nhận" một cờ đối chiếu tự động (C3) | Rà soát luật SME (B15) | **rà soát 04/10/2026** |
| R5-Q35 | Kết quả rà soát claim "Not Approved" ở Gate 3 | Rà soát luật SME (B19) | **rà soát 04/10/2026** |
| R5-Q36 | Technical review cho claim mới ghi bằng những trường nào | Rà soát luật SME (B20) | **rà soát 04/10/2026** |
| R5-Q37 | Ai được ghi nhận "đã duyệt revision" của một claim | Rà soát luật SME (B21) | **rà soát 04/10/2026** |
| R5-Q38 | "Được duyệt cho thị trường / kênh" đọc ở đâu | Rà soát luật SME (B22) | **rà soát 04/10/2026** |
| R5-Q39 | Khi nào chủ action không được tự đóng action của mình | Rà soát luật SME (B24) | **rà soát 04/10/2026** |
| R5-Q40 | Thị trường đã bán có được mở lại PIF mà giữ launch approval không | Rà soát luật SME (B25) | **rà soát 04/10/2026** |
| R5-Q41 | Bản ghi deviation khi phát hành chưa được duyệt | Rà soát luật SME (B23) | **rà soát 04/10/2026** |
| R5-Q42 | Người tạo phiên bản công thức có được tự xác nhận phân loại Major/Minor không | Rà soát luật SME (C1) | **rà soát 04/10/2026** |
| R5-Q43 | "Chủ phụ trách" chấp nhận pre-work là ai | Rà soát luật SME (C4) | **rà soát 04/10/2026** |
| R5-Q44 | Gate 10–11 theo thị trường: dự án chỉ qua gate khi mọi thị trường sẵn sàng? | Rà soát luật SME (E3(a)) | **rà soát 04/10/2026** |
| R5-Q45 | Tín hiệu nào kéo review hậu mãi sớm hơn, và claim question nào là "hiệu năng" | Rà soát luật SME (Q10/Q13/Q15) | **rà soát 04/10/2026** |
| R5-Q46 | "Controlled action" khi để ngỏ dạng sản phẩm ở Gate 2 | Rà soát luật SME (Q23(a)) | **rà soát 04/10/2026** |
| R5-Q47 | "Evidence basis required" bắt buộc ở gate nào | Rà soát luật SME (Q36(a)) | **rà soát 04/10/2026** |
| R5-Q48 | "Công thức mới" trong trigger scale-up đọc từ đâu | Rà soát luật SME (A3 (Gate 9)) | **rà soát 04/10/2026** |
| R5-Q49 | Thêm thị trường sau Gate 1 có phải mở lại các gate trước không | Rà soát luật SME (Q24/F4) | **rà soát 04/10/2026** |
| R5-Q50 | "Approved artwork version" ở Gate 11 đọc những cột nào | Rà soát luật SME (Gate 11) | **rà soát 04/10/2026** |
| R5-Q51 | Yêu cầu bao bì theo thị trường ghi ở đâu và chứng minh bằng gì | Rà soát luật SME (A2 (Gate 6)) | **rà soát 04/10/2026** |
| R5-Q52 | Phiên bản Major có mở lại cả Gate 10–12 không | Rà soát luật SME (F4) | **rà soát 05/10/2026** |
| R5-Q53 | Khi nào phiên bản cũ chuyển trạng thái, và lịch review khi hai phiên bản cùng bán | Rà soát luật SME (Q2/F4) | **rà soát 05/10/2026** |
| R5-Q54 | Có được ghi nhóm dễ tổn thương ngoài suy luận từ Cổng 02 không | Rà soát luật SME (25d) | **rà soát 05/10/2026** |
| R5-Q55 | Stage status có phải Complete trước khi ký gate không | Rà soát luật SME (29.1) | **rà soát 05/10/2026** |
| R5-Q56 | Ba chữ ký gate có phải ba người khác nhau không | Rà soát luật SME (29.4 / D1) | **rà soát 05/10/2026** |
| R5-Q57 | Gate đã passed có được tạo Next Action mới không | Rà soát luật SME (B2 / F8 / 29.1) | **rà soát 05/10/2026** |
| R5-Q58 | Ai được xoá một Next Action | F8 chỉ nói ai đóng | **chủ dự án hỏi 07/10/2026** |
| R5-Q59 | Thực hiện một điều kiện của gate Proceed with Conditions có làm chữ ký phải ký lại không | Rà soát luật SME (29.1 / B2) | **chủ dự án quyết 09/10/2026** |
| R5-Q60 | Action Critical còn mở có chặn cả Proceed with Conditions không | Rà soát luật SME (F8) | **lộ ra 09/10/2026** |
| R5-Q62 | Cột "Release decision" của sổ Stability & Release được nhập ở Gate 9 hay Gate 11 | Rà soát luật SME (F1 Gate 9 / Gate 11) | **chủ dự án giao chọn 09/10/2026** |
| R5-Q63 | Cột "Product status" của hai sổ watch-list được nhập tới Gate 7 hay chỉ ở Gate 4 | Rà soát luật SME (Round 4 câu 6) | **lộ ra 09/10/2026** |
| R5-Q64 | Ma trận an toàn thành phần có cột mã nguyên liệu (`rmCode`) để nối với BOM không | Rà soát luật SME (Round 4 câu 23(b)) | **lộ ra 09/10/2026** |
| R5-Q61 | Action Critical đã đóng hoặc huỷ có còn buộc gate dùng Proceed with Conditions không | Rà soát luật SME (B2 / F8) | **chủ dự án quyết 09/10/2026** |
| R5-Q65 | Sản phẩm không có claim hoặc chỉ hành chính: những sổ nào sau Gate 3 vẫn phải có hàng | Rà soát sổ có thể trống hợp lệ | **lộ ra 10/10/2026** |
| R5-Q69 | Ai được đổi duyệt market (PIF, regulatory, claims, launch) khi không còn cấp theo role | Chủ dự án bỏ quyền theo role 15/10/2026 | **lộ ra 15/10/2026** |
| R5-Q82 | Một dự án có thử nhiều mẫu với panel không: mỗi mẫu một khối "Sample under evaluation" và một bảng log riêng, hay một bảng log chung có cột mẫu | Chủ dự án hỏi sheet Product / Sample Feedback có ngụ ý nhiều mẫu không, 27/10/2026 | **lộ ra 27/10/2026** |
| R5-Q80 | "Incomplete — evidence review required" của Supplier & Raw Material Evidence không còn là giá trị lưu: ô trống và chưa tích Approved for use đã là trạng thái đó, ô trống hiện đúng dòng chữ ấy | Chủ dự án thấy trạng thái này thừa so với ô tick, 27/10/2026 | **lộ ra 27/10/2026** |
| R5-Q79 | Năm dòng "Correct names for PI" trong Artwork / Label Review Checklist: ghép tên INCI và tên phải in thành một yêu cầu, và gate khoá của bảng | Chủ dự án thấy trang thiếu bảng này, 27/10/2026 | **lộ ra 27/10/2026** |
| R5-Q78 | Cột Trace ID (BT-001…) do ứng dụng thêm vào Batch Formula Trace để ô Batch Formula Trace ref của Shipment Label & Batch Verification chọn được một dòng | Chủ dự án muốn ô ref là ô chọn, 27/10/2026 | **lộ ra 27/10/2026** |
| R5-Q77 | Artwork Change Control ref của Released Label vs Current Artwork Register trỏ vào đâu (bản ghi Change Control, hay một trong 5 trigger của sheet), và 8 cột "ref" thay đổi còn lại có đổi theo không | Chủ dự án hỏi ô ref có phải ô chọn không, 27/10/2026 | **lộ ra 27/10/2026** |
| R5-Q76 | Product status của Prohibited Ingredients tự đặt "REVIEW - possible formula match" khi BOM có khớp; người đã chọn kết luận thì giữ | Chủ dự án muốn ứng dụng tự đánh giá như công thức workbook, 26/10/2026 | **lộ ra 26/10/2026** |
| R5-Q75 | Cột Safety decision của ma trận nguyên liệu: ứng dụng tự đặt Needs Review / No listed match như công thức workbook, Needs Review không phải kết luận | Chủ dự án đưa công thức của workbook, 26/10/2026 | **lộ ra 26/10/2026** |
| R5-Q74 | Chức năng ghi ở cột Owner của hàng cố định (Project owner, R&I, Regulatory…) tương ứng người nào trong danh sách review của dự án | Chủ dự án muốn ghi tên người cụ thể cạnh chức năng, 26/10/2026 | **lộ ra 26/10/2026** |
| R5-Q73 | Hồ sơ tìm tài liệu của chuẩn bằng chứng: nằm ở trang nào, thế nào là đầy đủ | Chủ dự án hỏi chuẩn Sheet 6 thực thi thế nào, 19/10/2026 | **lộ ra 19/10/2026** |
| R5-Q72 | Grade và transferability của chuẩn bằng chứng: ghi ở đâu, "suy luận thì tối đa C" có bị chặn không | Cùng lượt, 19/10/2026 | **lộ ra 19/10/2026** |
| R5-Q71 | Chuẩn bằng chứng của Sheet 6: điểm "đi tiếp sang công thức / nhãn" là gate nào, áp cho sheet nào | Cùng lượt, 19/10/2026 | **lộ ra 19/10/2026** |
| R5-Q70 | Hai ô người trong khối Product / Project Identification của Product Development Report lấy từ đâu | Chủ dự án nói một số thông tin có dữ liệu khi tạo dự án, 16/10/2026 | **lộ ra 16/10/2026** |
| R5-Q68 | Dòng watch-list thuộc phạm vi kiểm của gate nào: theo cột Linked gate, từ gate được gắn trở đi | Chủ dự án chỉ ra 14/10/2026 | **lộ ra 14/10/2026** |
| R5-Q67 | Thẩm quyền Safety/Regulatory chấp nhận finding watch-list nằm ở người đánh giá hay người ký gate | Chủ dự án chuyển thẩm quyền 14/10/2026 | **lộ ra 14/10/2026** |
| R5-Q66 | Change Control mở trước hay sau khi thay đổi xảy ra, và bản ghi được duyệt có là điều kiện để tạo phiên bản công thức không | Chủ dự án hỏi về Change Control 12/10/2026 | **lộ ra 12/10/2026** |

Sáu câu cuối đáng chú ý: chúng chỉ lộ ra **khi viết code hoặc khi bấm thử**, không phải khi đọc đáp án — Q11 khi thấy app không có bản ghi "post-market finding" nào để gắn câu trả lời vào · Q12 khi một ca kiểm hành vi cho kết quả chặn mà không có quy tắc nào nói nên chặn · Q15 khi trang admin vừa xây xong thì lộ ra người bảo trì dữ liệu lại không thấy link · Q16 khi chủ dự án đặt Gap `High` và câu hướng dẫn trên màn hình bảo làm sai điều luật cho phép. Đó là lý do quyết định "gửi sau khi xong 36 câu" đúng: bốn nhóm còn lại gần như chắc chắn sẽ thêm nữa.

#### R5-Q5 · "Chưa đánh giá" được ghi ở đâu, cho 10 trigger đang chạy 🔴

**Đáp án Vòng 4 câu 7 (option b):** phân biệt ba trạng thái — đã xét-có áp dụng · đã xét-không áp dụng · **chưa xét** — và "chưa xét" phải chặn readiness với item Mandatory hoặc Conditional.

**Cái đáp án không nói:** trạng thái thứ ba đó **người dùng ghi ở đâu**. Trong 10 trigger đang chạy ở `isReadinessTriggerActive()`, đúng **ba** cái nói được: `microbiologicallySusceptible` đã nói được sẵn (trường rỗng cho tới khi có người chọn 1 trong 5 giá trị — chính là ca đáp án nêu đích danh), còn `openChangeControl` và `humanStudyPlanned` sẽ có trường Yes/No/Pending từ câu 8 và câu 9. **Bảy cái còn lại suy ra từ một checklist, một register hoặc `identity.markets`, và không cái nào có chỗ để một người nói "tôi đã xét, không áp dụng"** — bảng nguồn rỗng không phân biệt được với một câu "không" đã cân nhắc:

| Trigger | Suy từ | "Đã xét, không áp dụng" ghi ở đâu? |
|---|---|---|
| `skincareForTwo` · `infantContact` | checklist Target Users | chưa có — không chọn Pregnancy có thể là "không áp dụng" hoặc "chưa ai điền Target Users" |
| `aseanMarket` | `identity.markets` | chưa có — và câu 24 vừa bỏ tính bắt buộc của trường này lúc tạo dự án, nên "rỗng" nay là trạng thái thật |
| `microbiologicallySusceptible` | `formulaProperties` | ✅ có sẵn — 5 giá trị + rationale bắt buộc. Đây là mẫu đúng |
| `claimNeedsRegulatoryReview` · `claimNeedsPerformanceEvidence` | register claim | một phần — `Pending classification` là "chưa xét", nhưng **register rỗng** thì sao? |
| `newOrRepositionedProject` | checklist gate 01 | chưa có |
| `humanStudyPlanned` | register study | câu 9 cấp trường mới, giải quyết |
| `openChangeControl` | `project.changes` | câu 8 cấp trường mới, giải quyết |
| `pvPmsRequired` | checklist + register | chưa có |

**Suy đoán của dev nếu không có đáp án:** coi "bảng nguồn hoàn toàn trống" là **chưa xét** (chặn), và "bảng có dữ liệu nhưng không dòng nào khớp điều kiện" là **đã xét, không áp dụng** (không chặn). Cách này không cần thêm trường nào, và nó khớp với ca `microSusceptibility` mà đáp án nêu đích danh. Nhưng nó vẫn là suy đoán, và nó làm mọi dự án mới bị chặn ở vài gate cho tới khi có người mở từng bảng ra — đúng cái đánh đổi mà câu 7 nói là "your call rather than ours" nhưng theo chiều ngược lại.

**Câu hỏi:** với một trigger suy ra từ một bảng, "bảng còn trống" nên tính là **chưa đánh giá** (chặn) hay vẫn cần một ô tường minh để người dùng nói đã xét? Nếu cần ô tường minh thì nó nên nằm ở đâu — một dòng Key Gate Check cho mỗi trigger, hay một trường trên chính bảng nguồn?

**Nếu trả lời khác:** `isReadinessTriggerActive()` và `TRIGGER_INACTIVE_EXPLANATIONS` trong `packages/shared/src/utils/gateProgress.ts`; `gateReadinessChecklist()` cùng file.

#### R5-Q6 · "Responsible reviewer" của một item readiness là ai 🔴

**Đáp án Vòng 4 câu 16:** hệ thống được tự sinh lý do N/A, nhưng với item **safety-, regulatory-, claims- hoặc release-critical** thì lý do đó *"must still be acknowledged by the responsible reviewer before gate closure"*.

**Cái đáp án không nói:** "responsible reviewer" của một **item readiness** là ai. Câu 29 định nghĩa vai trò rất rõ ở cấp **gate** (Preparer / Reviewer / Approver, và ở 7 gate critical thì phải đúng chức năng độc lập) — nhưng một gate có 10–20 item, và không có gì gắn một item với một người.

Ba cách đọc, ba lượng công việc rất khác nhau:

1. **Người Reviewer của gate** xác nhận tất cả item N/A tự sinh của gate đó, một lần. Rẻ nhất, và khớp với việc câu 29 dùng đúng bốn chữ "safety-, regulatory-, claims- or release-critical" cho gate.
2. **Chủ sở hữu review area của register mà item đó đọc** (`identity.reviewers` + `ReviewOwnerSpec` đã có sẵn). Đúng nghĩa "responsible" hơn, nhưng một item `allOf` đọc nhiều register thì có nhiều owner.
3. **Một người được chỉ định cho từng item.** Chính xác nhất, đắt nhất, và chưa có chỗ lưu.

**Câu hỏi:** cách nào? Và "item critical" ở đây có cùng nghĩa với "gate critical" của câu 29 (tức mọi item ở Gate 3/4/7/8/9/10/11) hay là một tính chất riêng của từng item?

**Cập nhật 13/10/2026 — đã build theo giả định, và câu hỏi gửi SME đổi hình dạng.** Chủ dự án chọn: hỏi SME bằng **bảng 31 item** (mọi item Conditional có trigger — chỉ những item này mới có thể sinh N/A) để họ phân loại critical, và build luôn phần còn lại theo giả định rồi sửa khi có đáp án. Giả định đang chạy:
- **Critical = item nằm trên 7 gate critical của câu 29(3)** (18/31 item). Cách đọc cơ học, không ai xét từng item. Cột "Second look" của bản nháp đánh dấu 8 item mà quy tắc này và nội dung item có vẻ lệch (`sg02-infant-context`, `sg03-benchmark`, `sg05-preservative`, `sg05-infant-formula`, `sg06-infant-packaging`, `sg06-market-pack`, `sg12-pms-baseline`, `sg12-pv-pms`).
- **Responsible reviewer = người Lead nominate ở dòng "Reviewed by" của chữ ký phase** chứa gate (không phải lane Reviewer của gate: lane đó nominate lười theo từng thị trường, còn nominate của phase có từ ngày tạo dự án). Đổi người: người cũ không làm thêm được; **một dòng cho mỗi item, người mới sửa thẳng vào dòng đó** (có thể ghi "Not acknowledged" kèm lý do để bác bỏ cái trước); không xóa gì, audit giữ giá trị trước và sau. Các hành vi này là quyết định phần mềm của chủ dự án, ghi ở `Software_Rules.md` SW-29, không hỏi SME.
- **Xác nhận hết hiệu lực khi lý do đổi** (sự thật đằng sau N/A đổi): đây là cách đọc của mình, hỏi ở câu 1(c).
- **Chưa nominate thì không ai xác nhận được** → item chặn gate, và trang phase nhắc Lead nominate.

**Cập nhật 02/11/2026 — câu 1 có thêm phần (d), và ví dụ (c) đổi.** (1) Ví dụ cho 1(c) trước đây là "Marketing tích Pregnancy ở Gate 2 hai tuần sau khi reviewer xác nhận ở Gate 7": sai, vì Gate 2 đã passed thì bằng chứng của nó bị khoá, chỉ mở lại được bằng Backtrack. Ví dụ nay nói rõ Backtrack về Gate 2. (2) Chủ dự án chỉ ra rằng đối chiếu với Raw Material Risk Overlay chỉ đúng tại thời điểm đó, nên gate đã passed cần ảnh chụp dữ liệu tham chiếu; cơ chế là quyết định phần mềm, ghi ở `Software_Rules.md` SW-52. (3) Phần hỏi SME là 1(d): một cờ mới trên nguyên liệu của sản phẩm đã qua gate có buộc rà soát lại không, và ai quyết định. Đề xuất đang hỏi: gate đã passed giữ nguyên theo danh sách lúc đó, chỉ hiện thông báo. Chưa có code nào đọc ảnh chụp, nên chưa có tag `[ASSUMPTION]` mới; khi build SW-52, gắn tag R5-Q6 vào chỗ quyết định xử lý thông báo (`gateReadinessChecklist` / nơi dựng thông báo) và sửa nếu SME trả lời khác.

**Chỗ sửa khi SME trả lời:** phân loại từng item → `CRITICAL_ITEM_OVERRIDES` trong `packages/shared/src/utils/readinessAck.ts` (một dòng `itemId: true|false` mỗi item, `verify:ack` kiểm số lượng mặc định 18/31 và phải sửa theo); ai là reviewer → `responsibleReviewer()` cùng file (đổi sang lane gate, chủ review area hoặc người chỉ định từng item; hai phương án sau cần thêm chỗ lưu); xác nhận hết hiệu lực → `acknowledgementState()`; chức năng độc lập cho item safety (câu 1(b)) → thêm kiểm capability vào `ProjectsService.acknowledgeReadinessItem`. Nơi dùng: `gateReadinessChecklist()` (`gateProgress.ts`), `POST /projects/:id/readiness-acknowledgements`, `GateReadinessPanel.tsx`, `PhasePage.tsx`. Kiểm thử: `npm run verify:ack`, các case SG07 trong `gate-signing.e2e.ts`.

**Cập nhật 05/11/2026 — SME đã trả lời (Phụ lục 4 của Business_Rules_Confirmation). Một nửa đã xây dựng, một nửa khác với những gì đang chạy.**

- **1(a) phân loại 31 item — ✅ xong.** SME đánh dấu 27/31 là critical (không critical: hàng 1, 3, 8, 11) và nêu chức năng xác nhận cho từng item. Khác với cách đọc theo gate ở 11 item: 10 item mà luật cũ bỏ sót (5 item Gate 12; infant-use context Gate 2; preservative strategy và infant formula Gate 5; infant packaging và market pack Gate 6) và 1 item luật cũ làm quá (competitor/benchmark review Gate 3). Đã vào `CRITICAL_ITEM_OVERRIDES` (`utils/readinessAck.ts`); `verify:ack` nay kiểm từng dòng của bảng SME, không chỉ đếm.
- **1(b) ai xác nhận — ⚠️ khác hẳn cách đang build, chưa làm.** Đang chạy: người Lead nominate ở "Reviewed by" của phase. SME: người được chỉ định **đủ thẩm quyền chuyên môn của chính item đó**; "Reviewed by" của phase chỉ được xác nhận khi đồng thời có thẩm quyền ấy; item cần hai chức năng thì ghi **cả hai** kết luận; không suy thẩm quyền từ tài khoản admin hay ô Owner chưa gán. Cần quyết 3 điều trước khi làm: (1) "chức năng" (Safety, Regulatory, Quality, R&I, Technical claims, Commercial approver, human-study reviewer…) ánh xạ vào capability nào — chỉ có 4 chức năng độc lập `represent-*` của chữ ký gate; (2) chỗ lưu "người được chỉ định" theo từng item hoặc từng chức năng; (3) mô hình ghi nhận hai kết luận cho item cần hai chức năng (hiện một dòng `readiness_acknowledgements` cho mỗi cặp gate+item).
- **1(c) hết hiệu lực — ⚠️ mở rộng.** Đã có: xác nhận stale khi câu chữ lý do N/A do engine sinh thay đổi. SME thêm: thay đổi vật liệu về người dùng mục tiêu, công thức, thị trường, bằng chứng làm mất hiệu lực; và sửa chính tả/định dạng thuần túy được giữ lại kèm một ghi nhận chỉnh sửa biên tập (hiện mọi thay đổi chữ đều làm stale).
- **1(d) danh sách chung đổi sau khi gate qua — đã xây (06/11/2026): bản chụp danh sách khi gate qua và thông báo thay đổi (SW-52), đánh giá tác động có owner và hạn, và trạng thái giữ phát hành khi thay đổi Critical (SW-58); các chi tiết là cách hiểu của chúng ta, hỏi ở R6-Q6.** Giữ phiên bản danh sách trong bản chụp đã ký; đánh giá đang mở dùng danh sách hiện hành; thay đổi liên quan tạo đánh giá tác động có owner và hạn; vấn đề Critical/chất cấm/hạn chế bắt buộc đặt phần bị ảnh hưởng vào trạng thái giữ. Chồng lên R5-Q9 (ai tuyên bố một thay đổi là critical) và SW-52 (bản chụp dữ liệu tham chiếu khi gate qua, đang "đã quyết, chưa xây").
- **Năm điều chỉnh trigger — chưa làm:** (1) thiếu dữ liệu development/change không biện minh được N/A của competitor review (hiện: không có dữ liệu thì N/A); (2) công thức khan nước cần kết luận rủi ro vi sinh có ghi chép trước khi miễn preservative/PET; (3) không có khớp watch-list không chứng minh rà dị ứng/tạp chất là thừa; (4) N/A của giám sát tăng cường phải xét mọi trigger áp dụng, kể cả trigger chưa có cấu trúc trong app; (5) loại trừ nhóm mẹ/bé phải xét tiếp xúc dự kiến và có thể lường trước, không chỉ ô tick marketing. Điểm 4 và 5 đòi dữ liệu app chưa có: nếu chỉ làm nửa đánh giá được thì rơi vào bẫy "bỏ nửa điều kiện" của CLAUDE.md — mỗi cái cần một quyết định riêng về chỗ lưu và đặt `coverageNote` cho phần chưa đọc được.

**Cũng 05/11/2026 (chủ dự án, quyết định phần mềm, không hỏi SME):** (1) bỏ "Not acknowledged" kèm lý do bắt buộc: xác nhận chỉ một thao tác, không có từ chối (SW-29); (2) xác nhận làm tại khối chứa dữ liệu (`GeneratedNaAcks`) chứ không ở panel readiness. "Nhà" của từng item suy ra từ check của nó (`acknowledgementHome`); các item không có khối riêng được đặt: claims review → sổ Claim → Evidence Traceability · preservative strategy → thẻ Formula Properties · formula matches maternal list → sổ Pregnancy/Breastfeeding Caution · maternal and infant-contact → bảng Skincare for Two ở Gate 7 · human-study → bảng humanStudy (hàng Approval trail). Cần đổi nhà của item nào thì sửa `acknowledgementHome` trong `gateProgress.ts`. (3) Sửa lỗi: item Gate 7 "Maternal and infant-contact assessment" bị engine bỏ qua khi không kích hoạt nên không bao giờ hiện để xác nhận.

**Cập nhật 06/11/2026 — (b) đã xây theo chức năng.** Người xác nhận là người giữ chức năng ở cột "Acknowledgement function", khai trên từng dự án (mười chức năng tùy chọn, form tạo dự án có mục Functions; Lead hoặc admin gán sau), không còn là dòng "Reviewed by" của phase (`responsibleReviewer` đã xóa). Bảng 27 item × chức năng nằm ở `ACKNOWLEDGEMENT_FUNCTIONS` (`utils/readinessAck.ts`). Còn là cách đọc của mình, cần SME xác nhận khi gửi vòng sau: (i) ba tên có chữ đi kèm ("Quality / microbiology reviewer", "Quality / post-market reviewer", "Quality / change-control reviewer") là ba chức năng riêng, ghi đúng chữ SME (đã sửa 06/11/2026: ban đầu gộp vào Quality là sai); "Safety / study reviewer" là Safety **hoặc** Clinical / Study Coordinator; "Manufacturing / R&I" là một trong hai; (ii) "Authorised human-study reviewer" đọc là Clinical / Study Coordinator; (iii) ba điều kiện "Regulatory if limits apply", "Quality for pack controls", "Technical for claim impact" đọc là chức năng thứ hai **luôn** bắt buộc, vì app không đánh giá được điều kiện. Nếu SME trả lời khác, sửa `ACKNOWLEDGEMENT_FUNCTIONS`, không sửa nơi khác. Còn lại của R5-Q6: (c), (d) và 5 điều chỉnh trigger. **Sửa cùng ngày theo chủ dự án:** (1) "Production Support" là Quality và "Sales Manager" là Packaging / Artwork, nên Quality và Packaging / Artwork là chính hai vai khu vực đó (nhãn và nhóm sidebar đổi theo, bắt buộc khi tạo dự án), không còn ô chức năng riêng; (2) chữ thường sau dấu "/" là chuyên môn nằm trong chức năng đứng trước (Quality / microbiology, post-market, change-control; Safety / study reviewer), chữ hoa đầu là chức năng độc lập, và người giữ chức năng cha **không** xác nhận thay chuyên môn. Cả hai là cách đọc của mình, cần SME xác nhận khi gửi vòng sau; nếu khác thì sửa `ACKNOWLEDGEMENT_FUNCTIONS` và `ReviewRole.parent`.

**Cập nhật 06/11/2026 — năm điều chỉnh trigger của câu 1(d):** (1) **Competitor / benchmark review**: thiếu dữ liệu loại phát triển / thay đổi không còn được dùng làm lý do N/A, trigger `newOrRepositionedProject` trả `notAssessed` (chỉ N/A khi đã xác nhận administrative-only có tên người) — đã làm; (2) **Preservative / PET**: công thức Anhydrous cần kết luận rủi ro vi sinh (trường Rationale của Formula Properties, nhãn đã đổi) mới được miễn, thiếu thì `notAssessed` — đã làm; (3) **Allergen / impurity**: trigger `rmRiskFlagged` đọc Raw Material Risk Overlay do công ty phân loại và yêu cầu mọi nguyên liệu đã phân loại, không suy từ việc "không khớp watch-list" — **đã đúng sẵn, không cần sửa**; (4) **Enhanced-surveillance N/A phải xét cả các điều kiện chưa có cấu trúc** và (5) **loại trừ maternal/infant phải xét tiếp xúc có thể lường trước chứ không chỉ tick tiếp thị** — **chưa làm**: mỗi cái cần một trường ghi nhận tường minh mới (và làm mọi dự án phải trả lời trước khi mục tự qua), nên chờ chủ dự án chốt thiết kế. Đóng R5-Q6 khi (d) đã xây dựng. **(4) và (5) đã làm 06/11/2026 (chủ dự án chọn A)**: ba trường trả lời mới ở Gate 02 và Gate 12, xem R6-Q5.

#### R5-Q7 · Ảnh chụp bằng chứng theo gate gồm chính xác những gì 🔴

**Cập nhật 29/08/2026 — đã build, và việc build làm lộ ra một điều đáp án không thể lường trước.** Biên đã chọn: mọi register mà luật readiness của gate đó đọc · các section checklist mang gate đó · các dòng requirement mang gate đó · dòng Key Gate Check của gate · evidence link của gate · next action đang mở của gate · formula version · (chỉ ở lane per-market) bản ghi artwork. Xem `packages/shared/src/utils/gateSnapshot.ts`.

**Hai thứ cố ý KHÔNG nằm trong ảnh chụp, và cả hai đều vì cùng một lý do — chúng biến cơ chế thành tự vô hiệu:**

- **Quyết định gate (`GateRecord.decision`).** Đáp án ghi *"gate status and proposed decision"*, nhưng câu 29(5) lại nói quyết định của approver **chính là** quyết định gate — nên nó là **đầu ra** của sign-off. Chụp nó vào thì approver ký xong là decision đổi, ảnh chụp đổi, **cả ba chữ ký stale ngay lập tức**, và gate không bao giờ ký xong được. "Proposed decision" vẫn được ghi: mỗi dòng chữ ký mang `decision` riêng, đúng là khuyến nghị của vai đó.
- **Danh sách readiness.** Đường ngắn nhất tới "applicable checklist results" là chụp kết quả engine, nhưng danh sách đó chứa chính item `sgNN-signoff` — nên trả lời "gate đã ký chưa" phải đánh giá một ảnh chụp chứa câu trả lời cho câu hỏi đó.

**Câu hỏi giữ nguyên:** biên này có đúng không, và cụ thể là hai vế trên — quyết định gate có nên nằm trong bản ghi được ký không, và nếu có thì làm sao tránh vòng lặp?


**Đáp án Vòng 4 câu 29(1)** liệt kê 8 thành phần của bản ghi được ký, và nói rõ nếu bằng chứng bên trong ảnh chụp thay đổi thì chữ ký thành stale, hệ thống phải **chỉ ra cái gì đã đổi**, và phải ký lại. Câu *"A project-wide save counter is not sufficient"* loại `projects.version`.

**Cái đáp án không nói:** biên của ảnh chụp. Ba thành phần trong tám là **rộng vô định**: *"applicable checklist results"* · *"mandatory and triggered evidence-register states"* · *"evidence links and document revisions"*. Ở Gate 10, "mandatory and triggered evidence-register states" là khoảng 15 register, mỗi cái vài chục dòng.

**Suy đoán của dev:** chụp đúng những gì `gateReadinessChecklist(project, gateId)` đọc — tức mọi leaf check của gate đó, và với mỗi check là giá trị nó đọc chứ không phải cả register. Ưu điểm: biên do chính engine định nghĩa nên không bao giờ lệch với "cái gì chặn gate này", và "chỉ ra cái gì đã đổi" trở thành một phép diff trên danh sách item. Nhược điểm: một dòng register nằm ngoài mọi readiness check sẽ đổi mà chữ ký không biết.

**Câu hỏi:** biên như trên có đủ không, hay ảnh chụp phải phủ **toàn bộ** nội dung của những register mà gate đó dùng — kể cả cột không readiness check nào đọc?

**Nếu trả lời khác:** bảng `gate_sign_offs` mới + hàm chụp ảnh trong `apps/api/src/projects/projects.service.ts`; nếu phủ toàn bộ register thì kích thước ảnh chụp và cách so sánh đều khác hẳn.

#### R5-Q8 · Ai ký quyết định supersession theo thị trường ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 5(a)) và đã xây 11/11/2026 — khác cách ta đọc (Project Lead xác nhận cả mười).** Mỗi dữ kiện do **function chịu trách nhiệm** xác nhận (R&I; Quality/Manufacturing cho dữ kiện batch và release cuối; Regulatory cho PIF/thông báo/nhãn; Supply Chain cho xử lý tồn kho; Sales/Marketing cho truyền thông thị trường); **Quality điều phối** supersession cuối cùng của từng thị trường; **final approver có thẩm quyền xác nhận** quá trình chuyển đổi đã hoàn tất; chỉ định người ký có tên cho các function. **Đã xây:** `SUPERSESSION_FACTS` (`utils/formulaLifecycle.ts`) gắn từng dữ kiện với function; `POST …/supersession/confirm-fact` (người giữ function đó trên dự án, theo SW-57 admin không thay được), `…/coordinate` (người giữ Quality), `…/approve` (capability Final Approver — `formulation-change|approve-commercial`); cột `factConfirmations`, `coordinatedBy/At`, `finalApprovedBy/At` (migration `20261111130000`); sửa giá trị một dữ kiện đã xác nhận thì rút xác nhận của nó và phần điều phối; quyết định đã xác nhận một lần trước đây (một `confirmedBy`) vẫn tính là hoàn tất. Việc ai là "authorised final approver" và dữ kiện nào thuộc function nào là cách đọc của ta → **R6-Q11**. Phần dưới là lịch sử.

**Đáp án Vòng 4 câu 2** liệt kê 10 dữ kiện phải xác nhận để một phiên bản công thức cũ chuyển từ *Transition in Progress* sang *Superseded*, và nhấn mạnh *"The supersession decision must be recorded by a person — never inferred automatically by the system."*

**Cập nhật 13/10/2026 (chủ dự án):** "an authorised person" được đọc là **Project Lead của dự án** (admin vẫn giữ toàn quyền như mọi chỗ khác). Trước đó là quyền duyệt launch thị trường (`market-track|approve`). Server từ chối xác nhận nếu người gọi không phải Lead hay admin (403, nêu tên Lead); thẻ trên trang Formula BOM khóa nút Confirm với chú thích tương tự. Vẫn là cách đọc của mình, hỏi ở câu 5(a) bản nháp: SME có thể muốn mỗi chức năng tự xác nhận phần của mình.

**Cái đáp án không nói:** *"an authorised person"* là ai. Mười dữ kiện trải khắp Regulatory (thông báo/đăng ký), Quality (lô cuối được xuất xưởng), Supply Chain (xử lý tồn kho), Sales & Marketing (truyền thông) và Packaging (chuyển tiếp artwork) — nên không hiển nhiên đây là một chữ ký hay năm chữ ký.

**Câu hỏi:** quyết định supersession là **một** chữ ký của một vai trò (nếu vậy: vai trò nào?), hay là một khối nhiều vai trò giống Prepared/Reviewed/Approved? Và nó có cần lớp xác thực thứ hai như chữ ký phase hiện nay không?

**Nếu trả lời khác:** mô hình dữ liệu formula version (`FormulaVersionRecord` trong `types/index.ts` + bảng `formula_versions`), và nhóm 8 của lộ trình.

#### R5-Q9 · Ai phán định một thay đổi Claims Library là "critical" ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 6) và đã xây 11/11/2026 — phần dưới là lịch sử.** (a) Dùng cùng thang Low/Medium/High/Critical, kèm một đánh giá tác động claim được định nghĩa; thu hồi wording **không tự động** là sự kiện Critical hay thu hồi sản phẩm. (b) Regulatory ghi tác động thị trường/pháp lý; Technical ghi tác động bằng chứng; Safety đóng góp khi có vấn đề an toàn. Mức nghiêm trọng do **function có chuyên môn liên quan xác nhận**, Quality điều phối hành động. Dừng bán/thu hồi sản phẩm là **quyết định của công ty**, trừ vấn đề an toàn khẩn cấp hoặc hạn chế bắt buộc thì phải giữ lại ngay và báo cấp trên; một trạng thái phần mềm không được tự phát lệnh thu hồi ra ngoài. (c) Tự động nhận diện bản ghi bị ảnh hưởng và tạo nhiệm vụ đánh giá tác động. Regulatory và Technical, cùng Quality, quyết định có cần CHG không: **bắt buộc** khi thay đổi ảnh hưởng wording đã duyệt/đã phát hành, artwork, PIF hoặc việc dùng được phép ở thị trường; entry chưa dùng hoặc sửa biên tập thì đóng bằng lý do, không CHG. Ngừng dùng wording đã thu hồi; đánh giá tồn kho và tài liệu đã công bố theo kế hoạch chuyển đổi. **Đã xây:** tín hiệu thay đổi có `criticality` bốn mức do người sửa **đề xuất** (`reference_signals`, migration `20261111140000`); một function có chuyên môn trên từng dự án **xác nhận** (`POST …/impact-assessments/:id/confirm-criticality`, SW-57, người đề xuất không tự xác nhận) thì Critical mới giữ phát hành; cờ `urgent` (an toàn khẩn cấp/hạn chế bắt buộc) giữ ngay và chuyển cấp tới Safety, Regulatory, Quality; cờ `safetyIssue` thêm Safety; Quality là function thứ ba của đánh giá Claims Library; kết luận Claims Library ghi **ảnh hưởng gì** (wording đã duyệt/phát hành · artwork · PIF · dùng được phép ở thị trường · không gì cả) và quy tắc CHG theo đó (`impactConclusionProblem`); picker không cho **liên kết mới** tới wording Withdrawn và server từ chối (`newLinksToWithdrawnWording`). Chỗ ta đọc không chắc → **R6-Q12**. `npm run verify:impact-criticality`, các ca e2e mới.

**Đáp án Vòng 4 câu 28(5)**: khi một entry thư viện bị đổi hoặc thu hồi thì phải xác định mọi claim/SKU/thị trường/tài liệu liên quan, đánh giá tác động, tạo Change Control khi cần, và — quan trọng nhất — *"Changing/withdrawing must not automatically remove a product from the market **unless the change is critical or required by Regulatory**."*

**Cái đáp án không nói:** ai quyết định một thay đổi là "critical", và điều đó có dùng lại thang bốn mức của câu 3/33/34 hay là một phán định riêng. Đây là quyết định có hệ quả thương mại trực tiếp — nó có thể kéo một sản phẩm đang bán ra khỏi thị trường — nên đúng là loại việc file này tồn tại để không đoán.

**Câu hỏi:** "critical" ở đây có phải mức `Critical` trên thang Low/Medium/High/Critical mà câu 3, 33 và 34 vừa thống nhất không? Ai được ghi nó — Regulatory một mình, hay Technical và Regulatory cùng như khi duyệt entry (câu 28(3))?

**Nếu trả lời khác:** phần cascade của Claims Library, nhóm 4d.

#### ✅ R5-Q10 · ĐÃ QUYẾT 30/10/2026 — SW-47, không hỏi SME · Sáu giá trị disposition của Gate 4 quan hệ thế nào với ba status "flagged"

**Đã quyết 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** giữ hai cột riêng: Product status ghi điều sàng lọc thấy, Classification ghi điều reviewer quyết. Chi tiết và việc còn phải xây: SW-47 trong `Software_Rules.md`. Bản gốc của câu hỏi giữ nguyên bên dưới làm bằng chứng.

**Hai đáp án Vòng 4 chồng lên cùng một cột.** Câu 6 nói mỗi dòng ở Gate 4 phải được phân loại vào 1 trong **sáu** giá trị: No issue identified · Needs Safety Review · Needs Regulatory Review · Prohibited — remove · Considered — not selected · Further information required. Câu 32(a) nói "flagged" gồm **ba** status: REVIEW — possible formula match · Needs Safety Review · Needs Regulatory Review.

**Chỗ không khớp:** `REVIEW - possible formula match` nằm trong danh sách flagged nhưng **không** nằm trong sáu giá trị disposition; ngược lại `No issue identified`, `Considered — not selected` và `Further information required` nằm trong sáu giá trị nhưng không nằm trong flagged. Hôm nay cột `productStatus` của `prohibitedIngredients` là **một** cột giữ cả hai ý.

Hai cách đọc:

1. **Sáu giá trị thay thế danh sách hiện tại**, và `REVIEW — possible formula match` trở thành kết quả tự động của phép so watch-list chứ không phải một disposition người chọn — tức hai cột: *kết quả sàng lọc tự động* và *disposition của người*.
2. **Sáu giá trị là danh sách đầy đủ mới**, `REVIEW — possible formula match` được thêm vào thành bảy, và "flagged" chỉ là một tập con của nó.

Cách 1 sạch hơn về mô hình (máy tìm ra, người phán định — hai việc khác nhau) nhưng là một migration trên dữ liệu đã có. Cách 2 rẻ hơn nhưng để một cột tiếp tục làm hai việc.

**Câu hỏi:** sáu giá trị của câu 6 là **thay thế** danh sách status hiện tại, hay **bổ sung** vào nó? Và `REVIEW — possible formula match` là kết quả máy sinh hay một lựa chọn của người?

**Nếu trả lời khác:** `WATCHLIST_FLAGGED_STATUSES` và cột `productStatus` của `prohibitedIngredients` trong `packages/shared/src/config/registers.ts`; `flaggedWatchlistRows()` trong `utils/watchlistReview.ts`; `sg04-no-remove` / `sg04-pb-screen` trong `gateReadiness.ts`.

#### R6-Q8 · Mục nào là yêu cầu riêng của một thị trường (Vòng 5 câu 2(c): "unrelated markets may continue where their own requirements are met") 🟡

**Lộ ra 11/11/2026, khi xây phần SME nói thị trường không liên quan được tiếp tục.** Gate 10–12 đã ký theo từng thị trường (Vòng 4 câu 18) nhưng mọi mục readiness đọc cả dự án, nên một phát hiện Pending hay một dòng nhãn dở ở Vietnam giữ luôn Singapore. SME không nói mục nào là "yêu cầu riêng" của một thị trường.

**Hiện chạy theo (chủ dự án chốt 11/11/2026: dev tự quyết):** `PER_MARKET_ITEM_IDS` (`config/gateReadiness.ts`) liệt kê 37 mục (đếm lại 07/12/2026; ghi chú nội bộ trước đó nói 19 và 20) là của thị trường (đọc từ chỗ dữ liệu mang thị trường: cột market của sổ, track, review, phát hiện, thay đổi). Khi chấm một lane, các mục đó đọc **lát cắt của thị trường đó** (`marketView`, `rowsOfMarket`); mọi mục còn lại vẫn đọc cả dự án và **tiếp tục chặn mọi lane** (công thức, nguyên liệu, an toàn, bằng chứng claim, sản xuất, khiếu nại, CAPA, bốn câu giám sát). Một bản ghi không ghi thị trường được hiểu là mọi thị trường (quy ước SW-54), nên chỉ giữ được lane chứ không thả được. Chấm cả dự án (không nêu thị trường) thì không đổi, và dự án qua đúng khi mọi lane qua (`npm run verify:market-lanes`, 17 mục được so sánh). Không lưu dữ liệu mới. Giao diện: một công tắc thị trường chung ở tab Gate 10–12 (`MarketSwitch`), điều khiển rail readiness, lane chữ ký và danh sách phát hiện; mục dùng chung mang nhãn "All markets". API: `resolveDecision` nhận thị trường của lane đang ký.

**Hai chỗ chặt hơn trước, cần SME xác nhận:** (1) một thị trường không có phát hiện nào ghi cho nó thì lane bị giữ ở mục Change-control (trước đây một bản ghi "No" ở đâu cũng đủ cho cả dự án); (2) `sg11-changes-blocking` và `sg11-changes-admin` đọc các thay đổi có `markets` chứa thị trường đó (để trống = mọi thị trường).

**Bổ sung 11/11/2026 (chủ dự án: "các dòng của riêng thị trường thì về đúng thị trường đó", "kể cả next action cũng cần tách riêng"):** (1) **Dòng yêu cầu theo thị trường:** `RequirementRowConfig.marketScope` (`phases.ts`) — `'each'` = một dòng cho mỗi thị trường, `'asean'` = một dòng cho mỗi thị trường ASEAN. Chỉ đánh dấu hai dòng mà chính chữ của dòng nêu tên thị trường/quốc gia: **"ASEAN PIF mapped"** (asean) và **"Country-specific restrictions"** (each), trong bảng Dossier / HCP Evidence Checks. `expandRequirementRows` (`utils/marketRequirements.ts`) sinh dòng cho web, API và khi đổi danh sách thị trường (`syncMarketRequirementRows`); cột `requirement_items.market`; migration `20261111090000` + `20261111100000` nhân dòng đơn cũ thành từng thị trường và xếp lại thứ tự; `verify:scaffold` so khớp theo danh tính (yêu cầu + thị trường). `sg10-pif-mapped` thành mục theo thị trường và `requirementDone` đòi MỌI dòng cùng tên xong (một thị trường không thuộc ASEAN không bị dòng ASEAN giữ). Gỡ một thị trường bị từ chối nếu dòng riêng hoặc next action của nó đã có ghi nhận. (2) **Next Actions theo thị trường:** `NextAction.market` (cột `next_actions.market`), chỉ trên gate ký theo thị trường (10–12), để trống = mọi thị trường = giữ mọi lane (quy ước SW-54). Hai mục `critical-next-actions` và `open-next-actions` chấm theo lane. Chữ ký lane chỉ chứng nhận dòng yêu cầu và action của thị trường đó (không làm chữ ký stale khi thị trường khác sửa). (3) Giao diện: bảng yêu cầu và thẻ Next Actions lọc theo công tắc thị trường; bản nháp vẫn giữ mọi thị trường (một lần Save thay cả danh sách của gate, nên không được bỏ dòng của thị trường khác). (4) **Ba chỗ tách thêm (11/11/2026, chủ dự án chọn những chỗ rõ ràng):** (i) Key Gate Check Gate 10 **"Countries/regulatory pathway matched and PIF/evidence file mapped"** (`KeyGateCheckConfig.marketScope = 'each'`, cột `gate_checks.market`, migration `20261111120000`) — một dòng cho mỗi thị trường, `gateCheckDone` đòi MỌI dòng cùng tên xong; mục `sg10-regulatory-mapped` chấm theo lane. (ii) Hai dòng của bảng **Infant & Baby Safety (Gate 10)**: "Approved age and use statements" và "Label warnings and directions" (`marketScope = 'each'`, migration `20261111110000`); mục `sg10-infant-pif` chấm theo lane. (iii) Ba checklist **Post-Market Feedback** (Source, Issue type, Resulting action) của Gate 12 (`ChecklistSectionConfig.marketScope = 'each'`, cột `checklist_items.market`): toàn bộ lựa chọn lặp lại cho từng thị trường; mục `sg12-feedback` chấm theo lane. Các hàm sinh dòng ở `utils/marketRequirements.ts` (`expandGateChecks`, `expandChecklistOptions`); `verify:scaffold` so khớp theo danh tính; `verify:market-lanes` có ca kiểm cho cả ba. Các Key Gate Check, dòng yêu cầu, checklist khác của Gate 10–12 CHƯA tách — chờ SME trả lời (d) bên dưới.

**Đã xây (Vòng 5 câu 19 / R6-Q27, 25/11/2026): mỗi thị trường tự đi qua các gate riêng.** Lane là đơn vị: `marketGatePassed`, `isGateLaneOpen`, `sharedPrerequisitesDone` (`utils/gateProgress.ts`) mở lane của một thị trường khi phần dùng chung đã xong và chính thị trường đó đã qua gate trước, nên Singapore sang Gate 11 khi Vietnam còn ở Gate 10; hàng gate của dự án là tổng hợp. Không lưu gì về lane — luôn tính lại. Khoá bằng chứng của riêng một thị trường chưa làm (bảng gắn với gate vẫn chỉ khoá khi mọi lane đã qua).

**Câu hỏi:** (a) danh sách 37 mục chấm theo thị trường có đúng không (nhóm lại: hồ sơ và checklist quy định, PIF và bằng chứng claim, artwork và yêu cầu bao bì thị trường, thị trường thêm sau Gate 1, điều kiện quy định trước launch, liên kết thay đổi artwork, sai lệch (deviation) ở Gate 11 và 12, đường phát hành, phân loại tín hiệu hậu mãi, bản ghi Critical hậu mãi còn mở, chữ ký lane); (b) một thị trường chưa launch có phải qua Gate 10–11 độc lập với thị trường đã launch không; (c) hai chỗ chặt hơn ở trên có đúng ý SME không; (d) ngoài các mục đã tách ở trên ("ASEAN PIF mapped", "Country-specific restrictions", Key Gate Check về pathway, hai dòng infant, ba checklist feedback), mục nào khác — dòng yêu cầu (ví dụ "Approved HCP wording", "PIF/CPSR export-ready"), Key Gate Check hay checklist của Gate 10–12 — là của riêng từng thị trường; (e) một action ở Gate 10–12 không ghi thị trường có đúng là giữ mọi thị trường không; (f) ~~mỗi thị trường tự đi qua Gate 10 → 11 → 12 độc lập~~ — **đã xây theo Vòng 5 câu 19 (R6-Q27), bỏ khỏi bản gửi**; (g) Backtrack thủ công của riêng lane một thị trường có chạm thị trường khác không (phần còn mở); (h) ~~thêm hoặc rút một thị trường giữa chừng~~ — **đã được trả lời ở Vòng 5 câu 12 (R6-Q18), bỏ khỏi bản gửi**.

**Nếu trả lời khác:** `PER_MARKET_ITEM_IDS` (`config/gateReadiness.ts`), `marketView` và `rowsOfMarket` (`utils/gateProgress.ts`), `resolveDecision` (`projects.service.ts`), `PhasePage.tsx` [ASSUMPTION: R6-Q8].

#### R6-Q9 · Finding Superseded: cách kiểm từng xác nhận trong bản ghi supersession (Vòng 5 câu 3(b)) 🟡

**Lộ ra 11/11/2026, khi xây câu 3.** SME liệt kê bản ghi supersession nhưng không nói từng thứ trông thế nào trong dữ liệu. Cách đọc của ta: (1) lý do/kết luận của Safety reviewer dùng chung cột `safetyReviewerConclusion` với finding Closed; (2) **xác nhận action là MỘT lựa chọn cho mỗi finding** (không phải từng action), với ba giá trị là lời SME — *Transferred to the replacement · Retained on this finding · Validly cancelled* — cộng giá trị thứ tư của ta **"No outstanding action"** để finding không có action vẫn xác nhận được; (3) cách kiểm: Transferred = finding thay thế có action được kiểm soát của nó; Retained = action liên kết của finding này còn mở; Validly cancelled = action liên kết của finding này có trạng thái Cancelled; No outstanding = không có action liên kết nào còn mở (`supersessionRecordIncomplete`); (4) người cho phép và người xác minh là hai cột tự xác nhận bằng tài khoản đăng nhập, **không bắt buộc khác người** vì SME không nói; (5) bản ghi chỉ bắt buộc với High/Critical (câu trả lời nói "High or Critical"), Medium/Low chỉ cần con trỏ.

**Câu hỏi:** (a) một lựa chọn cho cả finding là đủ, hay phải xác nhận từng action khi có nhiều; (b) "validly cancelled" chỉ cần action ở trạng thái Cancelled hay cần thêm lý do/người duyệt hủy; (c) người cho phép và người xác minh có phải hai người khác nhau không; (d) có cần giá trị "No outstanding action" không.

**Nếu trả lời khác:** `SUPERSESSION_ACTION_OPTIONS` (`config/registers.ts`) và `supersessionRecordIncomplete` (`utils/safetyFindings.ts`) [ASSUMPTION: R6-Q9].

#### R6-Q50 · Pre-work của một sổ dùng ở nhiều gate (Vòng 5 câu 27) 🟡

**Lộ ra 01/12/2026, khi đi thử dự án từ Gate 1 bằng giao diện.** Câu 27: "một bảng lưu khi phase của nó chưa mở là một mục pre-work". Cách ta đọc: một sổ dùng ở nhiều gate (ví dụ Evidence Search Register, gate 02/05/10) thuộc về MỌI phase của các gate đó, nên lưu nó khi một phase trong số đó chưa mở thì đánh dấu pre-work cho phase ấy. Cách đọc đầu tiên làm nhập đúng lúc ở Gate 2 (Phase 1) vẫn tạo pre-work cho Phase 2 và 4; **02/12/2026 đã đổi** sang phase của gate đầu tiên (thấy khi nhập claim ở Gate 3: mục nhập hiện "Pre-work, waiting for its owner").

**Câu hỏi:** với một sổ dùng ở nhiều gate, phase của nó là phase của gate ĐẦU TIÊN (nhập ở gate đầu không phải pre-work), hay mọi phase liệt kê (cách đọc cũ, đã bỏ)?

**Nếu trả lời khác:** `projects.service.ts` (`setRegisterRows` → `notePreWork`, `phasesOfGateRef`) [ASSUMPTION: R6-Q50].

#### R6-Q49 · Nhiều mẫu panel trong một dự án: các chỗ ta đọc câu trả lời (Vòng 5 câu 42) 🟡

**Lộ ra 27/11/2026, khi xây câu 42.** SME: (a) hỗ trợ cả phiên bản công thức nối tiếp và biến thể / mẫu so sánh cùng lúc, giữ định danh mẫu, bản công thức, lô, cách chuẩn bị và liên kết nghiên cứu / protocol của từng mẫu; (b) một nhật ký phản hồi chung với Sample ID bắt buộc trên mỗi dòng, nhật ký và tổng hợp riêng cho mẫu đang chọn, một màn so sánh không trộn số tổng; tester đánh giá nhiều mẫu thì giữ liên kết tester / nghiên cứu và thứ tự / ngày đánh giá; giữ gán mẫu mặc định lúc nhập và cho sửa có rà soát mà không mất lịch sử; (c) liên kết CHG hợp lệ khi mẫu liên quan thay đổi có kiểm soát; mẫu phát triển trước khoá có thể liên kết lần lặp với CHG là "không áp dụng" kèm bối cảnh; mẫu thử chỉ cần CHG khi liên quan thay đổi có kiểm soát; công việc panel vẫn theo đường duyệt nghiên cứu người / an toàn trước khi người tham gia dùng. Cách đọc của ta (`utils/feedbackSamples.ts` là nơi duy nhất): (1) ba loại mẫu — Successive formula version / Simultaneous variant / Comparator / benchmark (`FEEDBACK_SAMPLE_KINDS`, tên của ta); (2) mã mẫu S-001… do máy chủ ghi, không gõ, không đổi; năm điều mỗi mẫu phải có: loại, bản công thức, lô, cách chuẩn bị, liên kết nghiên cứu / protocol — kiểm khi mẫu mới hoặc đổi, mẫu cũ không đổi thì không xét lại; (3) "liên quan thay đổi có kiểm soát" đọc là: công thức đã được duyệt một lần (`formulaWasApproved`) thì MỌI mẫu hoặc liên kết CHG hợp lệ (`changeLinkProblem` mục đích reference, FC- là bí danh của CHG) hoặc ghi "không có CHG nào áp dụng" kèm lý do; trước khi khoá còn cần liên kết lần lặp phát triển; (4) "đường duyệt trước khi người tham gia dùng" đọc là: ghi tên đường duyệt và có người xác nhận dưới tên mình (máy chủ ghi người và ngày; đổi tên đường duyệt thì rút xác nhận), chưa xác nhận thì không ghi được phản hồi nào cho mẫu đó — ta không đọc `studyApprovals` của dự án; mẫu có từ trước không có xác nhận nên phải xác nhận trước khi thêm phản hồi mới; (5) mỗi phản hồi nhớ `originalSampleId`; chuyển sang mẫu khác chỉ bằng thao tác "Move to another sample" có lý do, ghi người / ngày / lý do vào `sampleHistory`, lưu thường không đổi được; (6) thứ tự đánh giá của một tester xếp theo ngày rồi theo thứ tự ghi, tester khớp theo tên bỏ khác biệt hoa thường / khoảng trắng — là suy ra, không lưu; màn so sánh có số liệu riêng từng mẫu và danh sách tester đã đánh giá nhiều mẫu.

**Câu hỏi:** (a) ba loại mẫu và năm mục bắt buộc có đủ không; (b) "liên quan thay đổi có kiểm soát" đọc như trên (sau khi công thức được duyệt, mọi mẫu phải nêu CHG hoặc nói không có) có đúng không; (c) xác nhận đường duyệt do một người ghi tên mình có đủ không, hay phải đối chiếu với phê duyệt nghiên cứu người của dự án.

**Nếu trả lời khác:** `utils/feedbackSamples.ts`; `config/gates.ts` (`FEEDBACK_SAMPLE_KINDS`); `projects.service.ts` (`setFeedback`, `reassignFeedback`) [ASSUMPTION: R6-Q49].

#### R6-Q48 · Tình trạng bằng chứng của nguyên liệu: các chỗ ta đọc câu trả lời (Vòng 5 câu 41) 🟡

**Lộ ra 27/11/2026, khi xây câu 41.** SME: (a) không — lưu "Incomplete - evidence review required" làm trạng thái mặc định tường minh, hiện rõ ở dòng, danh sách readiness, bộ lọc và bản xuất; bản ghi nhập vào chưa đủ phải chặn Gate 4; (b) giữ tình trạng bằng chứng riêng với sáu giá trị (Incomplete; Under Review; Approved for Use; Conditionally accepted — controlled action open; Not Approved; Considered — not used in this formula), cờ Approved for Use suy ra từ quyết định có thẩm quyền, không cho mâu thuẫn; chấp nhận có điều kiện cần rà soát đủ năng lực, rủi ro tồn dư có giới hạn không nghiêm trọng, action liên kết và phạm vi / hạn; thiếu bằng chứng thiết yếu về an toàn / quy định, định danh hoặc thành phần thì không thể xoá bằng cách chọn chấp nhận có điều kiện. **Đảo quyết định của chủ dự án 27/10/2026** (R5-Q80: bỏ giá trị lưu, chỉ hiện gợi ý ô trống). Cách đọc của ta (`utils/rmEvidence.ts` là nơi duy nhất): (1) `evidenceStatus` ("Evidence disposition") là giá trị lưu, mặc định "Incomplete — evidence review required" (`defaultValue`; migration `20261127130000` điền cho dòng cũ: đã tick → Approved for Use, còn lại Incomplete); (2) `approvedForUse` do máy chủ suy ra từ tình trạng (`normalizeRmEvidenceRows`; client chỉ gửi tick thì đọc theo tick; tick ≠ tình trạng thì 400); (3) "quyết định có thẩm quyền" = quyết định ghi dưới tên người đăng nhập, máy chủ ghi `evidenceDecidedBy` / `evidenceDecidedAt` mỗi khi tình trạng chuyển sang một kết luận (Approved / Conditional / Not Approved / Not used), xoá khi về Incomplete / Under Review — chưa kiểm người đó giữ chức năng nào; (4) chấp nhận có điều kiện (`rmConditionalGaps`): `residualRisk` Low / Medium / High (không Critical) + `residualRiskBound`, `linkedNextActionId` tới Next Action tồn tại, chưa huỷ và qua `controlledActionGaps`, `conditionScope`, `conditionExpiry`; bằng chứng thiết yếu = tên INCI, SDS, TDS / spec, trạng thái quy định khác Not Started (`rmEssentialEvidenceGaps`) — các cột micro / origin / CoA không tính vì không áp dụng cho mọi nguyên liệu; lưu mới hoặc đổi thì 400, dòng cũ thiếu thì không được tính là đã có kết luận ở Gate 4; (5) Gate 4: Incomplete / Under Review chặn, Approved / Conditional (đủ) / Not Approved / Not used là kết luận; Gate 7 / 10 / 11 (phạm vi công thức): Not Approved trong công thức chặn; (6) nguyên liệu đang ở BOM không rời Approved for Use (400). Bộ lọc và bản xuất chưa tồn tại ở các trang sổ.

**Câu hỏi:** (a) ai "có thẩm quyền" quyết định tình trạng; (b) rủi ro tồn dư có giới hạn = Low / Medium / High kèm điều giới hạn và bằng chứng thiết yếu = bốn mục trên có đúng không; (c) chấp nhận có điều kiện đã hết hạn có ngừng được tính không.

**Nếu trả lời khác:** `utils/rmEvidence.ts`; `config/registers.ts` (`supplierRmEvidence`); `projects.service.ts` (`setRegisterRows`) [ASSUMPTION: R6-Q48].

#### R6-Q47 · Tên thành phần độc quyền và checklist nhãn: các chỗ ta đọc câu trả lời (Vòng 5 câu 40) 🟡

**Lộ ra 27/11/2026, khi xây câu 40.** SME: (a) năm dòng tên PI là danh sách tham chiếu có kiểm soát của công ty — R&I duy trì định danh / ánh xạ chế phẩm, Regulatory kiểm INCI / ghi nhãn thị trường, chủ thương hiệu duyệt tên thương mại; ghi ngày hiệu lực, tên / cách viết, dạng nhãn hiệu, thị trường / ngữ cảnh, quy tắc chuyển tiếp; tên đổi không áp dụng ngay, việc mới dùng quy tắc hiện hành, tồn kho / artwork theo quyết định CHG; mô tả kỹ thuật không phải INCI đã xác minh nếu chưa xác nhận; (b) xác định kiểm tra áp dụng ở Gate 6, rà soát regulatory / claims ở Gate 10, hoàn tất mọi kiểm tra trước Gate 11 Final proof; N/A có lý do + người rà soát; giữ tám nhiệm vụ gồm một kiểm tra "PI names match the approved company list" có Owner và Status; (c) danh sách chi phối cách viết tên trong claim và nội dung nhãn, giữ phiên bản danh sách đã dùng. Cách đọc của ta: (1) dataset công ty mới `pi-names` (bảng `pi_name_entries`, trang Company Reference Data, `PiNamesController`, sao chép khuôn restricted-caution): R&I sửa (`reference:pi-names|edit`), Regulatory duyệt (`pi-names|approve-regulatory`, coi là xác nhận INCI) và chủ thương hiệu duyệt (`pi-names|approve-brand`, seed cho Final Approver vì SME không nêu vai); chỉ tính khi duyệt cả hai và đang hiệu lực; sửa nội dung rút cả hai; thay đổi mục đã duyệt mở đánh giá tác động (dataset `pi-names`: R&I, Regulatory, Packaging); (2) năm tên workbook là mục **Proposed** (chỉ Honey có ngày 30/6/2026 và quy tắc chuyển tiếp); (3) năm dòng "Correct names for PI" rời checklist (migration xoá ở dự án chưa ai động tới); tám kiểm tra còn lại, dòng "Tags for Proprietary Extracts on Labels" **là** kiểm tra tên PI: hiện tên phải in cho công thức (`piNames`), không N/A khi công thức có nguyên liệu trong danh sách, máy chủ ghi `piListRevision` khi dòng chuyển sang Complete, dòng cũ đi khi mục danh sách đổi; (4) Gate 6 `sg06-label-checks-identified`: mỗi kiểm tra được chọn Status khác Not Started, N/A có `naRationale` + `naReviewer` (chính người ký); Gate 10 `sg10-label-review-regulatory`: dòng có Owner chứa Regulatory + dòng tên PI Complete (hoặc N/A đã rà soát); Gate 11 `sg11-artwork-review-complete`: mọi dòng Complete kèm liên kết bằng chứng hoặc N/A đã rà soát; (5) claim có câu chữ viết mô tả kỹ thuật thay tên thương mại được gắn cờ `piNameNote` (không chặn).

**Câu hỏi:** (a) dòng Tags có phải kiểm tra tên PI hay phải thêm dòng thứ chín; (b) "xác định" ở Gate 6 và "rà soát regulatory / claims" ở Gate 10 đọc vậy có đúng; (c) ai là chủ thương hiệu / nhãn hiệu; (d) năm tên workbook có phải mục khởi đầu đúng và ai đặt ngày hiệu lực.

**Nếu trả lời khác:** `utils/piNames.ts`; `utils/artworkChecklist.ts`; `registers.ts` (`artworkLabelReviewChecklist`); `pi-names.controller.ts`; `seed.ts` (grant brand) [ASSUMPTION: R6-Q47].

#### R6-Q46 · Batch Formula Trace: một lô trên nhiều dòng, thế nào là trùng: các chỗ ta đọc câu trả lời (Vòng 5 câu 39) 🟡

**Lộ ra 27/11/2026, khi xây câu 39.** SME: giữ Trace ID đã sinh; một lô lớn dùng cho nhiều cỡ gói / SKU / phân bổ nên không bắt chuỗi lô định danh một dòng; hiện lựa chọn có nghĩa "BT-007 | batch 24B017 | SKU/pack | formula version | date"; dùng lô + nơi sản xuất + ngữ cảnh sản phẩm / phân bổ khi cần và gắn cờ dòng trùng thật; giữ tham chiếu đã nhập, không để trống. Cách đọc của ta: (1) `traceId` giữ nguyên, `batchLot` không unique; (2) cột mới `manufacturingSite` ("Manufacturer / site", không có trong workbook); (3) cột tính `possibleDuplicate` (`deriveBatchTraceRows`): cùng **lô + nơi + sản phẩm** (so không phân biệt hoa thường, dòng không có lô không so, nơi trống cả hai coi như cùng) thì gắn cờ mọi dòng trong nhóm, mỗi dòng nêu các dòng kia; một lô trên hai SKU hoặc hai nơi không bị cờ; chỉ hiển thị, không từ chối lưu, không giữ gate; (4) ô `batchTraceRef` hiện nhãn "BT-007 | batch … | SKU | formula … | date" (`refLabelColumns` ở cột, đọc bởi `RowRefSelect`) kèm "(possible duplicate)"; (5) tham chiếu không khớp vẫn hiện (cảnh báo "not in Batch Formula Trace"), không thành trống — ghi chú cũ ở R5-Q78 nói hiện trống là sai.

**Câu hỏi:** (a) "cùng lô, nơi, sản phẩm" có đúng là phép thử trùng, hay cỡ gói / phân bổ phải là cột riêng; (b) chỉ cờ hay phải giữ gì (Gate 11); (c) thêm cột Manufacturer / site có đúng không.

**Nếu trả lời khác:** `deriveBatchTraceRows` trong `utils/registerDerived.ts`; cột `manufacturingSite`, `possibleDuplicate`, `batchTraceRef.refLabelColumns` trong `config/registers.ts` [ASSUMPTION: R6-Q46].

#### R6-Q45 · Nhiều thay đổi đứng sau một nhãn: các chỗ ta đọc câu trả lời (Vòng 5 câu 38) 🟡

**Lộ ra 27/11/2026, khi xây câu 38.** SME: (a) "Artwork Change Control ref" trỏ bản ghi CHG chính, trigger / loại là trường riêng; (b) các cột Change Control & Communication ID, Change register ID, Linked Change ID trỏ về CHG chính, FC cũ là alias, lựa chọn có kiểm trong phạm vi dự án / sản phẩm, thay đổi dùng chung nhiều dự án phải liệt kê dự án bị ảnh hưởng; (c) một bản artwork có thể triển khai nhiều CHG, một CHG ảnh hưởng nhiều bản artwork — hỗ trợ nhiều liên kết, hiện một bản ghi chính, kiểm mọi CHG liên quan đã giải quyết hoặc chấp nhận hợp lệ trước phát hành, không xoá lặng lẽ tham chiếu gõ tay không khớp. (a) và (b) đã xây cùng câu 11 (`changeRef`, alias, thông báo tham chiếu cũ); phần mới 27/11: cột `multiple` (`artworkChangeRef`, giá trị "CHG-003, CHG-007", cái đầu là chính; `splitChangeRefs`), trường "Change type" của dòng giữ nguyên là trường riêng (không bị liên kết ghi đè), giữ tham chiếu cũ không khớp và gắn cờ, hai mục Gate 11 theo thị trường (`sg11-artwork-changes-stand`: mọi liên kết là một thay đổi còn hiệu lực — không khớp / Rejected / Cancelled / Superseded giữ phát hành và không thể chấp nhận; `sg11-artwork-changes-closed`: mọi liên kết Completed kèm final disposition, hoặc còn mở thì được người phê duyệt chấp nhận bằng Proceed with Conditions, `clearedByConditions`). Cách đọc của ta (`utils/artworkChangeLinks.ts`): "resolved" = Completed + final disposition; "validly accepted" = Proceed with Conditions của người phê duyệt trên thay đổi còn mở; nhãn không liên kết CHG nào không bị giữ; thay đổi thuộc một dự án nên quy tắc "liệt kê dự án bị ảnh hưởng" chưa có gì để áp dụng.

**Câu hỏi:** (a) "resolved" và "validly accepted" đọc vậy có đúng không; (b) nhãn không liên kết CHG nào có bị giữ không; (c) công ty có thay đổi bao trùm nhiều dự án không và ghi nhận thế nào.

**Nếu trả lời khác:** `utils/artworkChangeLinks.ts` (`releasedLabelChangeGaps`); `config/gateReadiness.ts` (hai mục `sg11-artwork-changes-*`) [ASSUMPTION: R6-Q45].

#### R6-Q44 · Chữ ở cột Owner đại diện chức năng nào, và mỗi chức năng quyết định những gì: các chỗ ta đọc câu trả lời (Vòng 5 câu 37) 🟡

**Lộ ra 27/11/2026, khi xây câu 37.** SME: dùng phân công chức năng tường minh, không suy thẩm quyền từ chức danh giống nhau; nêu tên người giữ chức năng hoặc để Lead chỉ định từ ma trận vai trò của công ty; ô Owner chung có thể cần nhiều chức năng; chức năng chưa có người hiện Unassigned và chặn quyết định cần nó, không thay bằng Lead; ghi lại ma trận vai trò có thẩm quyền và các phân công có tên. Phần đã có từ 06/11 (SW-57, SW-60, `OWNER_FUNCTION_ROLES`) và phần xây thêm 27/11: (1) thẻ Project team có cột **What it decides** — mỗi vai kèm các quyết định nêu tên vai đó, **đọc từ chính các bảng luật** (`utils/functionAuthority.ts`: `ACKNOWLEDGEMENT_FUNCTIONS`, `SUPERSESSION_FACTS`, `CHANGE_AREA_FUNCTIONS`, `IMPACT_FUNCTIONS`, …), vai nào chưa luật nào nêu thì ghi "No decision names this role yet" (Clinical / Study Coordinator, Finance, Legal / IP, Project owner) chứ không bịa; (2) lịch sử "Who held each function" đọc từ audit `project.function_assignees_updated` (`functionAssignmentLog`). Chữ ở Owner chưa khớp chức năng nào (không đoán, hiện nguyên chữ): Claims (11) · QA (6) · PV-PMS (5) · Study owner (5) · Claims owner (3) · Scientific Review (2) · NP (2) · HOD (2) · và mỗi chữ một lần Accountable approver, Brand, Supply, Digital, Platforms, Commercial, PIF owner, Content owner, Reg, Panel, Relevant function owner, Document owner. Ma trận "company role matrix" theo nghĩa hạn chế người được chọn vẫn là R6-Q3.

**Câu hỏi:** (a) từng chữ chưa khớp là chức năng nào — nhất là Claims (Technical hay Regulatory), QA (Quality?), Scientific Review (Safety / Scientific Review?), PV-PMS (vai con của Quality?); (b) Clinical / Study Coordinator, Finance, Legal / IP quyết định gì; (c) danh sách quyết định của mỗi vai có đúng không.

**Nếu trả lời khác:** `OWNER_FUNCTION_ROLES` trong `config/reviewers.ts`; `utils/functionAuthority.ts` [ASSUMPTION: R6-Q44].

#### R6-Q43 · Điều kiện đã chấp nhận và vấn đề phát hiện sau khi gate qua: các chỗ ta đọc câu trả lời (Vòng 5 câu 36) 🟡

**Lộ ra 27/11/2026, khi xây câu 36.** SME: hoàn tất đã xác minh của điều kiện đã chấp nhận để nguyên chữ ký, lịch sử chỉ-thêm và bằng chứng đóng; action, người phụ trách, hạn, ưu tiên, tiêu chí đã chấp nhận giữ trong snapshot đã ký, trạng thái thực hiện hiện riêng; đổi người phụ trách đủ năng lực cùng phạm vi ghi nhận không duyệt lại; gia hạn, huỷ, hạ ưu tiên, đổi phạm vi / tiêu chí cần đánh giá tác động có thẩm quyền, làm yếu kiểm soát / điều kiện phát hành thì mở lại quyết định; điều kiện quá hạn leo thang; vấn đề mới giữ gate / phát hiện / CHG gốc kể cả ghi lúc gate sau đang mở, có thể phải mở lại gate sớm; hoàn tất điều kiện không biến quyết định có điều kiện thành vô điều kiện. Cách đọc của ta (`utils/acceptedConditions.ts` là nơi duy nhất): (1) snapshot chữ ký giữ owner, hạn, ưu tiên, tiêu chí (`openActions`), trạng thái hiện cạnh đó; (2) năm loại thay đổi (`CONDITION_CHANGE_KINDS`) là một bản ghi `ConditionChange` chỉ-thêm qua `POST …/next-actions/:id/condition-review`; sửa trực tiếp owner (đã có) / hạn lùi / ưu tiên hạ / mô tả, tiêu chí, trigger leo thang / huỷ trên action của gate đã qua bị từ chối (`nextActionFreezeViolation`), nâng ưu tiên bị từ chối hẳn; (3) đổi người phụ trách: người được sửa bản ghi (người nêu, Lead, admin) + xác nhận đủ năng lực + lý do; bốn loại kia: người được quyết định gate (người ký Approved-by, Lead, admin) và không phải chủ điều kiện; (4) kết quả "No weakening…" giữ chữ ký (lần đánh giá được tính là đã duyệt thay đổi: `reviewedValue` trong `gateActionStates`), "Weakens…" mở lại đúng gate của điều kiện bằng `reopenGates`; (5) quá hạn = còn mở và quá hạn, hiện nhãn + owner + trigger leo thang, không tự gửi, không giữ gì; (6) vấn đề mới: ghi ở gate đang mở với `originGateId` (gate sớm hơn), `originReference`, `linkedChangeId` (đánh giá được được); gate sớm mở lại qua triage của Change Control hoặc Backtrack, không tự động; (7) action bị xoá để lại nội dung trong audit (SW-40).

**Câu hỏi:** (a) thẩm quyền đánh giá tác động; (b) mở lại chỉ gate của điều kiện hay cả các gate sau; (c) leo thang quá hạn chỉ hiện hay còn giữ / báo; (d) vấn đề ở gate sớm có tự mở lại gate sớm khi Critical không.

**Nếu trả lời khác:** `utils/acceptedConditions.ts`; `utils/nextActionAccess.ts` (`nextActionFreezeViolation`); `gateSnapshot.ts` (`snapshotChanges`, `gateActionStates`); `projects.service.ts` (`reviewAcceptedCondition`, `guardNextActions`) [ASSUMPTION: R6-Q43].

#### R6-Q42 · Chuẩn bằng chứng (thang, tính chuyển giao, nhật ký tìm kiếm): các chỗ ta đọc câu trả lời (Vòng 5 câu 34) 🟡

**Lộ ra 27/11/2026, khi xây câu 34.** SME: (a) Gate 2 cơ sở khoa học đã chấm thang của nhu cầu; Gate 3 thang sơ bộ + kế hoạch bằng chứng; Gate 5 "tiến sang công thức"; Gate 8 cập nhật thang; Gate 10 trước khi duyệt claim ngoài; Gate 11 xác minh bản cuối; giả thuyết có thể còn khám phá nhưng không hiện như hiệu quả đã chứng minh; (b) áp dụng cho nhu cầu khoa học và claim trên Sheet 1–5, Mechanism & Claims Map, Efficacy Assurance/Study Plan, Functional Efficacy, Clinical/Human, Claim→Evidence, SKU Claims/PIF, Twinkle 5, HCP answer; ưu tiên thuần thương mại ghi "không phải khẳng định hiệu quả/khoa học" + lý do; hồ sơ hành chính (chứng nhận, stock log) chỉ kiểm hiệu lực; (c) thang A–E tại gate dựa vào khẳng định; sơ bộ và cuối ghi riêng; Gate 8 không được là lần đầu nếu đã dùng ở Gate 5; không đủ = giả thuyết, không cho phép claim hiệu quả; (d) sáu kiểm tra Pass/Fail/Unknown hoặc N/A có lý giải + rationale + bằng chứng, kết luận suy ra, người review đủ thẩm quyền xác nhận, mismatch/unknown chặn kết luận thành phẩm A/B và chặn ở C; "designed to" subject to Regulatory; (e1) một sổ tìm kiếm cho dự án, liên kết nhu cầu/thành phần/claim/revision; (e2) bản ghi đầy đủ gồm 10 mục + liên kết Need/Claim ID và nguồn (DOI/PMID/URL/mã báo cáo); (e3) mỗi nguồn chuẩn Searched hoặc N/A kèm lý do, không để trống dòng; supplier-only cần cơ sở và đánh giá chất lượng; không tìm thấy là một kết quả. Cách đọc của ta (`utils/evidenceStandard.ts`, `config/evidenceStandard.ts`): (1) thang của NHU CẦU ở ma trận Needs → Technology (`assertionKind`, `needEvidenceGrade`, `assertionRationale`, gate 02), thang của CLAIM ở sổ claim (`preliminaryEvidenceGrade` gate 03, `evidenceTransferBasis` gate 05, `evidenceGrade` = cuối/hiện hành, gate 08); các sheet hiệu quả khác tham chiếu claim nên thừa hưởng, không mang thang riêng; (2) tính chuyển giao áp dụng cho claim, không cho nhu cầu (nhu cầu chỉ cần thang + bản ghi tìm kiếm); (3) "người review đủ thẩm quyền" = người giữ `technical-claims` hoặc `technical-claims-reviewer` trên dự án, xác nhận dưới tên mình (`confirmedBy` selfAttest, ngày do server ghi, đổi nội dung đã đánh giá thì rút xác nhận); (4) kết luận chuyển giao suy ra (`deriveTransferConclusion`): tất cả Pass hoặc N/A có lý giải = Transferable, còn lại Inference only / insufficient; (5) cơ sở của claim: trực tiếp trên thành phẩm / đã kiểm tra chuyển giao (cần ≥1 kiểm tra đã xác nhận và mọi kiểm tra liên kết đều Transferable) / suy luận tường minh (không được A hoặc B); (6) claim đánh dấu Supported trên D, E hoặc không có thang bị từ chối ở mọi gate dùng nó; claim còn khám phá không bị chặn; (7) sổ tìm kiếm = `needsLiteratureSearchMethod` chuyển từ fixed 5 dòng sang sổ tự do (dòng cũ giữ giá trị, phải bổ sung cho đủ theo chuẩn mới); một chủ đề = các dòng cùng nội dung câu hỏi và hoàn tất khi đủ 5 nguồn chuẩn, mỗi dòng đầy đủ; Gate 5 mọi nhu cầu khoa học và claim phải được liên kết từ chủ đề hoàn tất; `supports` chỉ nhận Need ID / Claim ID có thật (server từ chối); server ghi `supportsRevisions`, Gate 10 đòi revision hiện hành của claim có trong bản ghi tìm kiếm; sổ này không có nghi thức ký đóng (`approvalRoute`), vì đã có reviewer và kết luận từng dòng và không được khoá bởi chữ ký đóng trang Needs. Các mục gate: `sg02-need-grades`, `sg03-claim-grade`, `sg05-claim-grade-basis`, `sg05-search-record`, `sg08-final-grade`, `sg10-grade-authorises`, `sg10-search-current` (nguồn `f-series`). Dự án có sẵn: dòng cũ của Literature-Search Method (5 dòng seed) nay tính là "đã nhập" ở mục áp dụng sổ của câu 31 vì cột `database` sửa được; chưa xử lý (chỉ ảnh hưởng dự án tạo trước).

**Câu hỏi:** (a) thang claim trên sổ claim, thang nhu cầu trên ma trận Needs, các sheet khác tham chiếu; (b) nhu cầu có cần chuyển giao không; (c) "người review đủ thẩm quyền" là Technical Claims; (d) claim không Supported có vẫn cần thang cuối ở Gate 10; (e) định nghĩa chủ đề và đủ 5 nguồn.

**Nếu trả lời khác:** `utils/evidenceStandard.ts`; `config/registers.ts` (`needsTechnologyTraceability`, `claimEvidenceTraceability`, `needsLiteratureSearchMethod`, `evidenceTransferability`); `config/gateReadiness.ts` (khối cuối file); `gateProgress.ts` (`needsGraded`, `claimsPreliminaryGraded`, `claimsEvidenceStandard`, `evidenceSearchComplete`); `projects.service.ts` (`setRegisterRows`) [ASSUMPTION: R6-Q42].

#### R6-Q41 · Sàng lọc watch-list ở Gate 4: các chỗ ta đọc câu trả lời (Vòng 5 câu 33) 🟡

**Lộ ra 27/11/2026, khi xây câu 33.** SME: Gate 4 sàng lọc mọi ứng viên liên quan theo danh sách cấm/hạn chế và, khi áp dụng thai kỳ, danh sách thận trọng thai kỳ; "Linked gate" là điểm đóng bổ sung/chi tiết, không hoãn sàng lọc ban đầu; chất liên quan bao bì đánh giá khi chọn bao bì ở Gate 6, nếu có thể ra quyết định áp dụng sớm hơn; Gate 7 đóng mọi vấn đề của sản phẩm cuối; Retinol hay tinh dầu thai kỳ trong công thức ứng viên không thể thoát Gate 4. **Đảo ngược SW-33 / R5-Q68** (project owner 14/10 từng thu hẹp "mọi dòng" thành "từ gate được gắn trở đi"). Cách đọc của ta (`utils/watchlistReview.ts`): (1) `watchlistFirstGate`: gate đầu tiên xét một dòng = Gate 4, hoặc Gate 6 nếu `linkedGate` là `06_…` (chất liên quan bao bì — thực tế dòng Bisphenol S); `watchlistRowInScope` dùng nó, nên Retinol và cả 12 dòng thai kỳ vào phạm vi từ Gate 4 (danh sách thai kỳ vẫn chỉ qua mục có trigger `skincareForTwo`, nên dự án không có sử dụng thai kỳ vẫn đọc "không áp dụng"); (2) dòng ở trong phạm vi từ gate đầu tiên trở đi, Gate 7 đóng tất cả; (3) dòng liên quan bao bì: quyết định áp dụng sớm hơn được phép (Classification điền ở Gate 4) và không bắt buộc; (4) nhãn "Blocks Gate …" trong `WatchlistRegister` đọc `watchlistFirstGate`. Tác động tới dự án có sẵn: dự án đã qua Gate 4 mà dòng Retinol (hoặc dòng thai kỳ khi trigger áp dụng) chưa có Classification thì Gate 4 không còn tính là đã qua cho tới khi ghi (`isGatePassed` đọc blocker hiện hành).

**Câu hỏi:** (a) "dòng gắn Gate 6" có đúng là chất liên quan bao bì không (phthalates gắn Gate 4 nhưng cũng ở vật liệu tiếp xúc bao bì); (b) với dòng bao bì, Gate 4 có nên đòi quyết định áp dụng thay vì chỉ cho phép; (c) dự án không có sử dụng thai kỳ có được bỏ cả danh sách thận trọng ở Gate 4 không.

**Nếu trả lời khác:** `watchlistFirstGate` / `watchlistRowInScope` trong `packages/shared/src/utils/watchlistReview.ts`; `blocksGateLabel` trong `WatchlistRegister.tsx` [ASSUMPTION: R6-Q41].

#### R6-Q40 · Change đã duyệt trước phiên bản công thức mới; change ghi sau khi đã xảy ra: các chỗ ta đọc câu trả lời (Vòng 5 câu 32) 🟡

**Lộ ra 26/11/2026, khi xây câu 32.** SME: với thay đổi của công thức đã kiểm soát/khoá/phát hành, duyệt master CHG liên kết trước khi tạo phiên bản thay thế; mẫu đánh giá làm dưới CHG đã nộp là thử nghiệm chưa duyệt, không ghi đè/phát hành phiên bản kiểm soát; lần lặp trước khi khoá dùng iteration log; giữ quy tắc Major của câu 11; NP và duyệt kỹ thuật vẫn nằm trong lộ trình; change ghi sau: ghi ngay, cùng kiểm soát gate/phát hành, đánh giá tác động thực, nêu deviation khi cần, giữ/mở lại sẵn sàng hiện hành tới khi review, giữ ngày triển khai thực và khoảng trống phê duyệt. **Đảo ngược một quy tắc ta tự đặt trong câu hỏi:** ta từng viết bản ghi hồi tố "không giữ gate"; SME nói ngược lại. Cách đọc của ta (`utils/changeOrder.ts`): (1) "đã kiểm soát" = `formulaWasApproved` (Gate 5 đã qua, nay hoặc trước một Backtrack); (2) với công thức đó `proposeFormulaVersion` đòi `changeId` (lưu trên `formula_version_proposals.changeId`) và `confirmFormulaVersionProposal` kiểm tra lại: `versionChangeProblems` — là change về công thức, `changeLinkProblem(…, 'implementation')`, status Approved – Implementation Pending hoặc In Implementation (không phải Completed), đã triage, các mảng kỹ thuật đã được function đánh giá (`areasAwaitingAssessment`), chưa mang phiên bản nào; phiên bản gắn `linkedChangeId` vào CHG đó và KHÔNG tạo CHG thứ hai (`syncFormulationOverlay` giữ dòng FC); công thức chưa từng được duyệt giữ lộ trình cũ; (3) `formulaChangeRequirement` nay đòi change đã duyệt triển khai (`hasApprovedFormulationChange`), change mới nộp thì không đủ; (4) dòng iteration log nêu change chưa duyệt = "thử nghiệm chưa duyệt" (`trialMark` dẫn xuất) và không được "Adopt this version"/"Adopted" (`iterationTrialProblems`, server từ chối); (5) `ChangeRecord.retrospective` + `actualImplementationDate` + `approvalGap` (migration `20261126260000`) nhập lúc mở change, giữ nguyên như lần đầu (`setChanges` từ chối đổi), nhận ở mọi gate (bỏ SW-30 cho bản ghi hồi tố), `isTriagePending` tính cả bản ghi hồi tố ở mọi status nên `change-hold` giữ các gate chưa qua cho tới khi `quality-change-control` triage; triage ghi thêm `retrospectiveReview` (có cần deviation không, cái nào/vì sao không) và kết quả Material cần một dòng Deviation Records có `changeId` trỏ tới change (`retrospectiveReviewProblems`).

**Câu hỏi:** (a) thời điểm tạo phiên bản = đã duyệt triển khai hoặc đang triển khai, chưa mang phiên bản; (b) công thức chưa từng duyệt có cũng cần change đã duyệt trước không; (c) thử nghiệm chưa duyệt có không được mang số phiên bản của bản kiểm soát nữa không; (d) deviation bắt buộc khi Material hay cả trường hợp khác.

**Nếu trả lời khác:** `utils/changeOrder.ts`; `utils/formulaBaseline.ts`; `utils/changeTriage.ts` (`isTriagePending`); `projects.service.ts` (`proposeFormulaVersion`, `confirmFormulaVersionProposal`, `setChanges`, `triageChange`, `setRegisterRows`); `FormulaVersionModal.tsx`; `ChangeControl.tsx`; `ChangeTriageBlock.tsx` [ASSUMPTION: R6-Q40].

#### R6-Q39 · Áp dụng theo từng sổ trong 78 sổ: các chỗ ta đọc bảng (Vòng 5 câu 31) 🟡

**Lộ ra 26/11/2026, khi xây câu 31.** SME: "Required" = đánh giá/bản ghi thực chất hoặc liên kết hợp lệ tới bằng chứng đã duyệt dùng lại; "Conditional" = một quyết định áp dụng có tài liệu; "Reference" = nội dung tham chiếu có kiểm soát, không cần chữ ký trùng lặp; bằng chứng sẵn có dùng lại được khi đã xác nhận phiên bản và phạm vi; sản phẩm không claim vẫn cần an toàn, ổn định, rủi ro vi sinh, sản xuất; "no claims" chỉ miễn sổ/hoạt động riêng của claim sau khi kiểm tra nhãn, website và tài liệu khác; mọi thông tin công khai vẫn cần duyệt; dự án chỉ ASEAN bỏ được checklist ngoài ASEAN nhưng không bỏ được kết luận tuân thủ theo thị trường (câu 20 đã làm). Cách đọc của ta (`config/registerApplicability.ts`, `utils/registerApplicability.ts`): (1) một bảng cho cả 82 sổ (78 của SME + 4 sổ ta thêm ở vòng này, mỗi sổ có luật riêng): `rule`, lời SME nguyên văn, gate sớm nhất SME nêu khi họ liệt kê nhiều gate, và cái gì được thay cho dòng nhập (`decisions`: reuse / na; `naNeedsAdministrativeOnly`); (2) quyết định ghi trong sổ mới `registerApplicability` (một dòng mỗi sổ, `decidedBy` selfAttest, `decidedOn` do server ghi, `stampApplicabilityDecisions`); `decisionSubstitutes` thay cho dòng nhập trong ba kiểu check đọc sổ (`registerHasRows` / `registerColumnFilled` / `registerRowsComplete`) — nên các mục có sẵn (kế hoạch bằng chứng Gate 5, quy trình thử Gate 8, bao bì, ổn định, publication…) cũng nhận "reuse"; (3) ~33 mục Mandatory mới (`<gate>-applic-<sổ>`, kind `registerApplicable`) sinh từ bảng ở gate sớm nhất, source `dev-decision`; không dùng Conditional-có-trigger vì bảng 31 mục của câu 1 đúng 31 mục; (4) "Not applicable" cho sổ đối thủ, câu hỏi nghiên cứu, Landscape, Current Solutions, Backbone, Needs→Technology chỉ khi `administrativeOnlyConfirmed` ("loại thay đổi để trống không phải miễn trừ"); (5) "no claims" nay cần quyết định N/A trên Claim → Evidence Traceability kèm ba xác nhận (nhãn / website / tài liệu khác) — `noClaimsDeclared` đọc `noClaimsVerified`, nên dự án đã khai "no claims" trước đây phải ghi thêm; (6) Artwork / Label Review Checklist: Gate 6 có dòng nhập, Gate 11 (`sg11-artwork-review-complete`) mọi dòng không N/A có evidence link; (7) sổ sự kiện / Optional / Reference không có mục gate (Publication/Deployment đã có luật riêng, Q17); Test Report Index giữ nhập tay (dòng nhập hoặc N/A), không tự sinh. Hai thay đổi nhỏ: `registerApplicability` có gate 12 và `testReportIndex` đổi gate `ALL` → `08/12` để khoá được (sweep S6).

**Câu hỏi:** (a) gate sớm nhất khi bảng liệt kê nhiều gate; (b) mục Conditional chặn mọi dự án tới khi có quyết định, hay chỉ khi có trigger; (c) Test Report Index sinh tự động hay nhập tay; (d) ai được ghi quyết định reuse / N/A.

**Nếu trả lời khác:** `config/registerApplicability.ts` (bảng); `utils/registerApplicability.ts`; `config/gateReadiness.ts` (khối sinh mục cuối file, `sg11-artwork-review-complete`); `gateProgress.ts` (`decisionSubstitutes`, `noClaimsDeclared`); `RegisterApplicabilityBlock.tsx` [ASSUMPTION: R6-Q39].

#### R6-Q38 · Yêu cầu bao bì theo thị trường: các chỗ ta đọc câu trả lời (Vòng 5 câu 30) 🟡

**Lộ ra 26/11/2026, khi xây câu 30.** SME: Regulatory duy trì hồ sơ thị trường có phiên bản (nguồn, ngày hiệu lực, người review); yêu cầu áp dụng liên kết với checklist packaging/artwork của dự án; Gate 6 đóng việc xác định và phân công, Gate 10 xác minh artwork/hồ sơ cuối đạt, Gate 11 xác minh phiên bản duyệt để phát hành; trường hồ sơ đã điền không phải bằng chứng tuân thủ; để trống = chưa đánh giá; N/A cần lý do đã review; hồ sơ đổi kích hoạt đánh giá tác động câu 1(d) (đã nối sẵn qua `raiseReferenceSignal`). Cách đọc của ta (`utils/marketPack.ts`): (1) hồ sơ thêm `effectiveFrom`, `packRequirementsNa` + `packRequirementsRationale` (không lưu N/A thiếu lý do hoặc khi đồng thời có yêu cầu), `packRequirementsReviewedBy/At` do server ghi; (2) trigger `marketPackRequirements` thành ba trạng thái — thị trường bán mà hồ sơ trống = `notAssessed` (chặn), đã bỏ khỏi `TRIGGERS_WITHOUT_UNASSESSED_STATE`; (3) sổ mới `marketPackChecklist` (gate 06/10/11, thuộc trang Packaging Specs & Artwork Evidence), mỗi thị trường có yêu cầu một dòng (dòng ảo từ `deriveMarketPackRows`, yêu cầu + revision hiện hành hiển thị chỉ đọc); (4) `sg06-market-pack` = `marketPackIdentified` (có dòng, có người phân công, `identifiedBy` do chính người đó ghi) + Key Gate Check cũ; `sg10-market-pack` (`marketPackVerified` final: Compliant + bằng chứng, hoặc N/A + lý do đã review, `verifiedBy` do chính người đó) và `sg11-market-pack` (như vậy + `releaseVerifiedVersion`) — hai mục Mandatory theo thị trường, không có trigger vì bảng 31 mục của câu 1 không có mục Gate 10/11 nào; một thị trường không có yêu cầu thì không có gì để xác minh; (5) server ghi `identifiedRevision`/`verifiedRevision` (`stampMarketPackRevisions`); hồ sơ lên revision mới thì cả hai thành cũ, phải làm lại. Dự án cũ không có dòng nào: thị trường có yêu cầu hiện dòng ảo, thị trường chưa đánh giá chặn Gate 6 cho tới khi Regulatory ghi hồ sơ.

**Câu hỏi:** (a) một khối yêu cầu mỗi thị trường hay danh sách tách dòng; (b) thị trường chưa đánh giá chặn Gate 6 của mọi dự án, Regulatory ghi N/A một lần là xong; (c) hai lần xác minh riêng ở Gate 10 và 11 hay một lần; (d) ai được ghi xác minh.

**Nếu trả lời khác:** `utils/marketPack.ts`; `config/registers.ts` (`marketPackChecklist`); `config/gateReadiness.ts` (`sg06-market-pack`, `sg10-market-pack`, `sg11-market-pack`, `TRIGGERS_WITHOUT_UNASSESSED_STATE`); `gateProgress.ts` (`marketPackRequirements`); `market-profiles.controller.ts`; `AdminMarketProfiles.tsx` [ASSUMPTION: R6-Q38].

#### R6-Q37 · Artwork đã duyệt và lịch sử phát hành: các chỗ ta đọc câu trả lời (Vòng 5 câu 29) 🟡

**Lộ ra 26/11/2026, khi xây câu 29.** SME: đọc cả hai sổ; Packaging Specs & Artwork Evidence giữ revision artwork đã duyệt, tệp, Claim ID và revision claim đã duyệt; Released Label Control ghi phiên bản nhãn/artwork/công thức đã duyệt được cho phép và thực tế dùng ở mỗi thị trường, kèm chuyển tiếp và đối chiếu; Gate 11 xác nhận bản phát hành đề xuất khớp bản ghi đã duyệt, chỉ tên tệp không phải phê duyệt; Yes và ngày phát hành thực tế ghi sau triển khai, không bắt buộc trước khi cho phép ra mắt lần đầu; không ép trả lời sai "đã phát hành". Cách đọc của ta (`utils/artworkApproval.ts`): (1) sổ packaging thêm `artworkId` (sinh tự động, tiền tố ART), `artworkFile` (Gate 10), `approvedClaimRevisions` (server ghi khi duyệt: `CLM-001 r2, …`, `stampArtworkClaimRevisions`); claim sau đó lên revision khác thì phê duyệt cũ (`artworkClaimRevisionDrift`, đọc trong `artworkClaimBlockers` nên giữ `sg10-artwork-claims`); (2) Released Label Control thêm `approvedArtworkId` (rowRef tới Artwork ID) và `formulaVersion` (Gate 11); `marketReleaseDate` bắt buộc khi `newLabelReleased = Yes`; (3) `sg11-artwork` thêm kiểm tra `releasedLabelMatchesApproval` theo thị trường: dòng nhãn phải nêu bản ghi tồn tại và Approved, cùng phiên bản nhãn, cùng tệp, được duyệt cho thị trường (để trống = mọi thị trường), cùng phiên bản công thức hiện tại (`releasedLabelApprovalGaps`); (4) Gate 11 không đọc `newLabelReleased`/`marketReleaseDate`; chuyển tiếp/đối chiếu giữ nguyên (sổ Platform Rollout và Shipment Verification). Dòng artwork/nhãn cũ chưa có Artwork ID/tệp/công thức sẽ chặn Gate 11 cho tới khi điền.

**Câu hỏi:** (a) khớp theo bản ghi đã duyệt (phiên bản, tệp, thị trường, công thức) hay chỉ phiên bản nhãn và tệp; (b) phê duyệt cũ do claim đổi revision giữ Gate 10 hay chỉ cảnh báo; (c) dòng nhãn có cần mang cả cho-phép theo thị trường không.

**Nếu trả lời khác:** `utils/artworkApproval.ts`; `utils/claimEvidence.ts` (`artworkClaimBlockers`); `config/registers.ts` (`packagingSpecsArtwork`, `releasedLabelRegister`); `config/gateReadiness.ts` (`sg11-artwork`); `projects.service.ts` (`setRegisterRows`) [ASSUMPTION: R6-Q37].

#### R6-Q36 · Cơ sở bằng chứng qua các gate và việc cho phép phát hành: các chỗ ta đọc câu trả lời (Vòng 5 câu 28) 🟡

**Lộ ra 26/11/2026, khi xây câu 28.** SME: (a) cơ sở bằng chứng đề xuất ở Gate 3, xác nhận kế hoạch trước Gate 5 (quyết định lập kế hoạch có phiên bản), Gate 8 ghi điều thực sự đã chứng minh, Gate 10 xác nhận cơ sở hỗ trợ wording cuối, thay đổi trọng yếu cần revision có kiểm soát + rà soát lại có mục tiêu (không backtrack tự động), tác dụng thành phẩm không được miễn chỉ bằng cách chọn "ingredient-level"; (b) kết luận ổn định/tương thích ở Gate 9, cho phép phát hành theo thị trường/phiên bản ở Gate 11 liên kết bằng chứng Gate 9 đã duyệt và quy trình phát hành Quality, trường riêng, xuất lô thực tế liên kết hồ sơ GMP ngoài. Cách đọc của ta: (1) sổ claim thêm cột `claimsProductEffect` (Yes/No, Gate 3, bắt buộc cùng cơ sở bằng chứng), `evidencePlanConfirmedBy/Date` (Gate 5, selfAttest), `evidenceDemonstrated` (Gate 8), `basisSupportsWording` + `basisConfirmedBy` (Gate 10); các mục `sg05-evidence-plan-confirmed`, `sg08-evidence-demonstrated`, `sg10-basis-supports-wording` (chỉ "Yes" qua; Partly/No giữ tới khi sửa wording); claim ngoài phạm vi hoặc sản phẩm khai không có claim thì không cần; (2) kế hoạch đã xác nhận làm đóng băng cơ sở bằng chứng (`frozenRevisionEdits`: chỉ đổi qua revision mới), revision mới rút xác nhận của riêng claim đó (`clearConfirmedPlansOnNewRevision`); (3) ngoại lệ miễn (`claimNeedsPerformanceEvidence`) cần cả cơ sở "Ingredient-level"/"No performance claim" lẫn `claimsProductEffect = No`; để trống hay Yes thì không miễn; lưu claim vừa Yes vừa cơ sở miễn bị từ chối (`evidenceBasisContradictions`); (4) sổ ổn định: cột `releaseDecision` thay bằng `stabilityConclusion` (Gate 9, mục `sg09-stability-conclusion`: Not Started/Does not meet criteria chưa qua); (5) sổ mới `releaseAuthorisation` (gate 11, một dòng một thị trường × phiên bản công thức: Authorised/Pending/Not authorised, bằng chứng Gate 9, quy trình Quality, người cho phép selfAttest, ngày, link hồ sơ xuất lô ngoài), mục `sg11-release-pathway` per-market giữ làn chưa có cho phép đang hiệu lực cho phiên bản hiện tại (`marketsWithoutReleaseAuthorisation`); dữ liệu cột `releaseDecision` cũ không được chuyển (không còn cột).

**Câu hỏi:** (a) ai xác nhận kế hoạch bằng chứng (hiện: bất kỳ ai trong nhóm rà soát của sổ), có cần chức năng cụ thể không; (b) "Yes" có đúng là phép thử Gate 10 và giữ claim khi Partly/No có đúng không; (c) cho phép phát hành có cần bị giữ tới khi kết luận Gate 9 là "Meets criteria" không.

**Nếu trả lời khác:** `config/registers.ts` (`claimEvidenceTraceability`, `stabilityRelease`, `releaseAuthorisation`); `config/releaseAuthorisation.ts`; `utils/releaseAuthorisation.ts`; `utils/claimEvidence.ts`; `utils/gateProgress.ts` (`claimNeedsPerformanceEvidence`, `marketReleaseAuthorised`); `config/gateReadiness.ts`; `projects.service.ts` (`setRegisterRows`) [ASSUMPTION: R6-Q36].

#### R6-Q35 · Pre-work: các chỗ ta đọc câu trả lời (Vòng 5 câu 27) 🟡

**Lộ ra 26/11/2026, khi xây câu 27.** SME: chủ sở hữu lĩnh vực chịu trách nhiệm chấp nhận các mục liên quan khi phase/gate mở; chủ rà soát phase điều phối; Project Lead chỉ chấp nhận ở lĩnh vực họ cũng có thẩm quyền, lãnh đạo một mình không chấp nhận kết luận Safety/Regulatory; đánh dấu từng mục (tác giả/ngày/trạng thái pre-work → accepted/updated/rejected, người rà soát, ngày); duyệt hàng loạt chỉ với danh sách tường minh và người rà soát đủ thẩm quyền. Cách đọc của ta (`utils/preWork.ts`): (1) **mục** = một bảng đã lưu của phase (checklist, requirement, Key Gate Checks của một gate, register) ghi vào `pre_work_entries` (migration `20261126240000`) khi lưu lúc phase chưa mở (`notePreWork` trong `setChecklistSection`, `setRequirementSection`, `setGateChecks`, `setRegisterRows`); lưu lại trước khi quyết định làm mới dấu; một mục **Rejected** quay về **Pre-work** khi bảng của nó được lưu lại sau khi phase đã mở (`notePreWork`, `projects.service.ts`, 07/12/2026) rồi được quyết định lại — cho tới lúc đó nó giữ phase; một sổ dùng ở nhiều gate tính theo phase của gate đầu tiên (R6-Q50); BOM/costing/packaging chưa đánh dấu; (2) **ai quyết định** (`preWorkDecisionProblem`): người được giao vai sở hữu lĩnh vực của bảng luôn được; chủ rà soát phase, Lead, quản trị viên được quyết định lĩnh vực không phải Safety/Regulatory; Safety/Regulatory = vai sở hữu `regulatory`, `quality-gmp` (sheet an toàn công thức), `safety-scientific`, `safety-study-reviewer` (`SAFETY_REGULATORY_OWNER_ROLES`) — chỉ chủ sở hữu, kể cả quản trị viên cũng không thay; (3) **quyết định** Accepted/Updated/Rejected từ danh sách tường minh (`POST …/phases/:phase/pre-work/review`), Updated/Rejected bắt buộc ghi chú, cả lô bị từ chối nếu một mục không đủ thẩm quyền; (4) **đóng phase**: `pendingPreWork` rỗng (Pre-work hoặc Rejected còn lại thì chưa), phase không có mục đánh dấu thì không có gì để rà soát nên nút "Accept pre-work" cũ bỏ; dữ liệu lưu trước khi có tính năng này không được đánh dấu.

**Câu hỏi:** (a) một bảng đã lưu là một mục để rà soát là đủ, hay người rà soát phải chấp nhận / từ chối từng dòng; (b) các lĩnh vực lãnh đạo không được chấp nhận và việc chủ rà soát phase điều phối phần còn lại có đúng không; (c) mục Rejected chặn phase tới khi bảng được lưu lại và quyết định lại (như đã xây) hay tới khi bản thay thế được chấp nhận.

**Nếu trả lời khác:** `utils/preWork.ts`; `utils/gateProgress.ts` (`phaseCompletionChecklist.preWorkAccepted`); `projects.service.ts` (`notePreWork`, `reviewPreWork`); `PreWorkReviewDrawer.tsx`, `PreWorkMark.tsx`, `PhasePage.tsx` [ASSUMPTION: R6-Q35].

#### R6-Q34 · Bản ghi deviation: các chỗ ta đọc câu trả lời (Vòng 5 câu 26) 🟡

**Lộ ra 26/11/2026, khi xây câu 26.** SME: (a) chặn phát hành trong workflow là đủ; nội dung phát hiện đã đăng ngoài workflow ghi như deviation, không gắn nhãn đã duyệt về sau; (b) các trường của bản ghi, giữ bằng chứng sự cố gốc; (c) sai lệch an toàn/tuân thủ/claim/phiên bản chưa giải quyết chặn Gate 11 bị ảnh hưởng, Gate 12 ghi nhận và rà soát, Critical chưa giải quyết chặn việc đóng, không Critical có thể ở dưới hành động kiểm soát được chấp nhận, không chặn toàn cục sản phẩm/thị trường không liên quan; (d) cảnh báo hết hạn/đến hạn/rút/thay thế cho chủ sở hữu và theo dõi disposition, hạn rà soát không tự chứng minh đăng sai, claim không được hỗ trợ/bị cấm cần ngăn chặn ngay. Cách đọc của ta: (1) **sổ** `deviationRecords` (gate `11/12`, `approvalRoute` riêng nên không có nghi thức đóng sổ, `utils/deviations.ts`, `config/deviations.ts`): một dòng một sự cố; `DEVIATION_ORIGINAL_COLUMNS` khoá khi đã lưu (`lockedOnceSaved`, server `deviationRecordViolations`), không xoá được dòng đã lưu (`neverRemoveRows`); High/Critical cần root cause; Closed cần xác minh + quyết định + ngày; (2) **Gate 11** `sg11-deviations` (per-market): deviation loại Safety/Compliance/Claims/Version mismatch chưa Closed và chưa được chấp nhận giữ làn của thị trường nó nêu (để trống = mọi thị trường); "Other" không giữ; "được chấp nhận" = Next Action còn sống đủ trường (`controlledActionGaps`) + người chấp nhận + mức dưới Critical; (3) **Gate 12** `sg12-deviations-reviewed` (mỗi deviation có reviewer và disposition khác Open) và `sg12-critical-deviation` (Critical chưa Closed giữ việc đóng, không được Proceed with Conditions xoá; chấp nhận không thay cho Critical); (4) **cảnh báo nội dung** (`contentValidityWarnings`): thông tin đã phát hành quá hạn `expiryReviewDate`, claim không còn Supported, hoặc wording thư viện bị rút; mở tới khi dòng ghi `validityDisposition` + `validityReviewedDate` (và với hạn rà soát: ngày ≥ ngày hạn); claim không được hỗ trợ/bị rút ghi "cần ngăn chặn ngay".

**Câu hỏi:** (a) sổ chỉ đọc sau khi Gate 11 và 12 đã qua — có nên ghi deviation bất cứ lúc nào; (b) bốn loại giữ Gate 11 và "Other" không giữ có đúng không; (c) ghi disposition trên dòng thông tin công bố có đủ để "theo dõi" cảnh báo không.

**Nếu trả lời khác:** `utils/deviations.ts`; `config/deviations.ts`; `config/registers.ts` (`deviationRecords`, `publishedInfoApproval`); `config/gateReadiness.ts` (`sg11-deviations`, `sg12-deviations-reviewed`, `sg12-critical-deviation`); `projects.service.ts` (`setRegisterRows`); `PublishedInformation.tsx`; `DynamicTable.tsx` [ASSUMPTION: R6-Q34].

#### R6-Q33 · Cập nhật PIF của thị trường đang bán: các chỗ ta đọc câu trả lời (Vòng 5 câu 25) 🟡

**Lộ ra 26/11/2026, khi xây câu 25.** SME: không ép rút phiên bản đã duyệt chỉ vì mở bản cập nhật nháp; giữ nguyên PIF/phiên bản đã duyệt và quyết định ra mắt; tạo bản sửa đổi nháp riêng theo CHG, không phát hành khi chưa duyệt; nếu thông tin mới làm suy yếu độ an toàn/tuân thủ của phiên bản hiện hành thì Regulatory/Quality phải đình chỉ phê duyệt bị ảnh hưởng và ghi lý do; phê duyệt theo từng phiên bản để một bản sửa nháp không huỷ phê duyệt hợp lệ hay đổi cơ sở của nó. Cách đọc của ta: (1) **bản sửa đổi nháp** (bảng `pif_revisions`, migration `20261126230000`, `utils/pifRevisions.ts`): chỉ mở trên PIF đang Approved, kèm bản ghi CHG chính của dự án và lý do, mỗi thị trường × phiên bản công thức một bản đang xử lý; Draft → Under Review → Approved (hoặc trả lại/rút); mở/duyệt do người được đổi market tracks (SW-37: Regulatory, Project Manager, Lead, quản trị viên); duyệt bản sửa đổi không đổi `pifStatus` hay `launchApproval`; (2) **cách sửa trực tiếp bị đóng** (`setMarketTracks`): không đưa PIF hay launch approval khỏi Approved bằng cách sửa khi phê duyệt còn hiệu lực (trừ thị trường đang ghi rút); (3) **đình chỉ** (`suspendMarketApproval`, `POST …/markets/:market/suspend-approval`): chỉ người Regulatory hoặc Quality của dự án, bằng tên mình, admin không thay; bắt buộc lý do; launch approval thành Blocked và ghi `approvalSuspendedBy/At/Reason`; đặt lại Approved thì xoá đình chỉ; "phê duyệt hiện hành bị ảnh hưởng" đọc là launch approval của phiên bản đang bán.

**Câu hỏi:** (a) ai duyệt bản sửa đổi PIF; (b) có nên giữ thêm thứ gì khi bản sửa đổi đang chờ (artwork/thông tin công bố trích PIF sửa đổi); (c) đình chỉ có cần với tới claims/regulatory approval không.

**Nếu trả lời khác:** `utils/pifRevisions.ts`; `projects.service.ts` (`openPifRevision`, `setPifRevisionStatus`, `suspendMarketApproval`, `setMarketTracks`); `PifRevisionBlock.tsx`, `MarketTrackingCard.tsx` [ASSUMPTION: R6-Q33].

#### R6-Q32 · Action Critical còn mở và việc huỷ nó: các chỗ ta đọc câu trả lời (Vòng 5 câu 24) 🟡

**Lộ ra 26/11/2026, khi xây câu 24.** SME nêu: (a) action Critical còn mở chặn cả Proceed và Proceed with Conditions của gate/phạm vi bị ảnh hưởng, Hold/Backtrack vẫn dùng được, không có ngoại lệ chấp nhận rủi ro; (b) action Critical đã xác minh đóng độc lập thì Proceed thường là khả thi; huỷ cần lý do, uỷ quyền đủ năng lực và xác nhận không còn vấn đề tồn dư; action nhầm/trùng huỷ được kèm dấu vết; không huỷ chỉ để gỡ chặn. Phần chặn và phần "đóng rồi thì không chặn" đã đúng sẵn (`critical-next-actions`, `hardBlock`); Hold/Backtrack không đi qua `resolveDecision`'s guard (chỉ Proceed/Proceed with Conditions bị kiểm). Phần thêm mới: trường `cancellationNoResidual` (migration `20261126220000`) — huỷ action Critical cần thêm xác nhận của người huỷ rằng không còn vấn đề tồn dư và mọi phát hiện liên quan đã giải quyết, ngoài lý do và đánh giá tác động đã đòi ở câu 23(b) (`actionCancellationGaps`). Cách đọc của ta: (1) "uỷ quyền đủ năng lực" = người có quyền quyết định gate (người ký Approved-by, Lead, quản trị viên), không bao giờ là chủ action (`actionClosureRefusal`); (2) phạm vi: ở Gate 10–12 action nêu một thị trường chỉ giữ làn của thị trường đó, action không nêu thị trường giữ mọi làn.

**Câu hỏi:** (a) "người có quyền quyết định gate" có đủ để huỷ action Critical không, hay còn phải là người giữ chức năng độc lập liên quan; (b) phạm vi theo thị trường có đúng không.

**Nếu trả lời khác:** `utils/actionVerification.ts` (`actionClosureRefusal`, `actionCancellationGaps`); `utils/gateProgress.ts` (`critical-next-actions`, `marketView`); `NextActionsCard.tsx` [ASSUMPTION: R6-Q32].

#### R6-Q31 · Một người giữ hai vai trên một bản ghi: các chỗ ta đọc câu trả lời (Vòng 5 câu 23) 🟡

**Lộ ra 26/11/2026, khi xây câu 23.** SME nêu: (a) ở Gate 3, 4, 7, 8, 9, 10, 11 ba chữ ký là ba người khác nhau gồm cả chức năng độc lập; ở gate khác người chuẩn bị khác người rà soát và người phê duyệt, hai người này có thể là một; một người được chuẩn bị nhiều gate khác nhau; (b) chủ action được hoàn thành và nộp bằng chứng, xác minh độc lập cho action Critical/High và action đóng rủi ro an toàn/quy định/claim/phát hành/chất lượng nguyên liệu, chỉ định người xác minh đủ năng lực, action hành chính rủi ro thấp được tự đóng kèm bằng chứng và dấu vết kiểm toán khi loại action cho phép, huỷ action thực chất cần lý do được uỷ quyền và đánh giá tác động; (c) người khởi xướng đề xuất Major/Minor, một người Technical/Quality khác xác nhận, hộp thoại ghi riêng hai người; (d) đóng phase: người chuẩn bị khác người rà soát và phê duyệt, người rà soát có thể phê duyệt, nếu phê duyệt phase đưa ra quyết định trọng yếu mới thì áp quy tắc ba người. Cách đọc của ta: (1) **gate**: \`utils/signerIndependence.ts\` (\`gateSignerConflicts\`: gate trọng yếu cấm mọi cặp trùng, gate khác cấm người chuẩn bị trùng với hai người còn lại), áp ở chỉ định, chỉ định người đại diện chức năng và lúc ký (\`setGateSignOffAssignees\`, \`setGateRepresentative\`, \`assertIndependence\`) và ở bộ chọn trên màn hình; (2) **action**: \`utils/actionVerification.ts\` — trường mới \`actionType\` (Administrative, Safety, Regulatory, Claims, Release, Material quality, Other — lấy từ các rủi ro SME nêu), \`verifier\` (người xác minh), \`cancellationReason\`, \`cancellationImpact\` (migration \`20261126200000\`); cần xác minh độc lập khi Critical/High hoặc loại thuộc năm rủi ro; người xác minh do người nêu action hoặc Lead chỉ định, không phải chủ action, và là người duy nhất đóng; "đủ năng lực" = người được chỉ định, không gắn chức năng; hành chính rủi ro thấp = loại Administrative ở Low/Medium, chủ action tự đóng khi có liên kết bằng chứng; action khác không cần xác minh độc lập giữ quy tắc cũ (người nêu, chủ gate, người có quyền quyết định gate; không bao giờ chủ action); huỷ action không phải hành chính rủi ro thấp cần người có quyền quyết định gate (không phải chủ action) kèm lý do và đánh giá tác động; action chưa ghi loại coi là thực chất; loại và người xác minh nằm trong "bản ghi" nên chỉ người tạo, Lead, quản trị viên sửa (\`NEXT_ACTION_RECORD_FIELDS\`) và bị đóng băng sau khi gate qua; (3) **phiên bản công thức**: \`proposeFormulaVersion\` → \`confirmFormulaVersionProposal\` (bảng \`formula_version_proposals\`, migration \`20261126210000\`), người xác nhận giữ \`gate-signoff|represent-technical\` hoặc \`…represent-quality\` và khác người đề xuất; mỗi lúc một đề xuất chờ; người đề xuất, Lead hoặc quản trị viên rút lại được; (4) **phase**: \`phaseSignerConflicts\` áp ở chỉ định và lúc ký; câu cuối của (d) không thực thi được vì hệ thống không nhận ra "quyết định trọng yếu mới".

**Câu hỏi:** (a) "Low hoặc Medium, loại Administrative" có đúng ranh giới tự đóng không, hay chỉ Low; (b) "người được chỉ định" đủ cho "đủ năng lực" chưa; (c) huỷ action thực chất có cần báo người nêu không; (d) nhận ra phê duyệt phase "quyết định trọng yếu mới" bằng tín hiệu nào.

**Nếu trả lời khác:** \`utils/signerIndependence.ts\`; \`utils/actionVerification.ts\`; \`utils/nextActionAccess.ts\`; \`projects.service.ts\` (\`setGateSignOffAssignees\`, \`setGateRepresentative\`, \`assertIndependence\`, \`setSignOffAssignees\`, \`signSignOff\`, \`guardNextActions\`, \`proposeFormulaVersion\`, \`confirmFormulaVersionProposal\`, \`withdrawFormulaVersionProposal\`); \`GateSignOffPanel.tsx\`, \`SignOffBlock.tsx\`, \`NextActionsCard.tsx\`, \`FormulaVersionModal.tsx\`, \`FormulaVersionProposalNotice.tsx\` [ASSUMPTION: R6-Q31].

#### R6-Q30 · Phản hồi hiệu năng và rà soát sớm sau ra mắt: các chỗ ta đọc câu trả lời (Vòng 5 câu 22) 🟡

**Lộ ra 26/11/2026, khi xây câu 22.** SME nêu: (a) triage và giao việc chỉ đóng bước tiếp nhận, phát hiện hiệu năng cần đánh giá, kết luận, bằng chứng, tác động claim/chất lượng và quyết định CHG, việc khắc phục cần đóng đã xác minh hoặc hành động không Critical đang mở được chấp nhận kèm hạn, vấn đề Critical chưa giải quyết chặn đóng; (b) biến cố đáng kể, tín hiệu chất lượng trọng yếu, yêu cầu cơ quan quản lý, xu hướng có ý nghĩa kéo review sớm, ghi mức độ/ý nghĩa/người rà soát/quyết định leo thang, xu hướng ghi ở Post-Market Sources/CAPA không ngưỡng số, phân biệt năm loại báo cáo. Cách đọc của ta: (1) mỗi **bản ghi Post-Market / CAPA** có thêm triage: `category` (năm loại của SME), `significance` (Significant / Not significant), `reviewer`, `escalation` (Review brought forward / Urgent safety triage / Not escalated — handled in triage), cả bốn bắt buộc cho mọi bản ghi (`capaTriageGaps`, mục mới `sg12-signals-triaged`, theo làn thị trường); (2) **phát hiện hiệu năng** = bản ghi loại "Performance or efficacy question": đánh giá, kết luận, bằng chứng, tác động claim/chất lượng, quyết định Change Control (Change Control raised kèm bản ghi, hoặc No change needed) ngay trong bản ghi đó (`capaFindingGaps`, nằm trong `sg12-performance` cùng Key Gate Check tiếp nhận); việc khắc phục: Complete cần `verifiedBy` (người xác minh tự ghi, máy chủ ghi ngày), chưa xong thì chỉ mang được khi không Critical và có `acceptedOpenBy` + `acceptedOpenDue`; (3) mục **`sg12-critical-open`** (Mandatory, không do Proceed with Conditions xoá): không còn bản ghi Critical chưa Complete; (4) **xu hướng**: sổ mới **Post-Market Trends** với đủ trường SME liệt kê (mẫu số tuỳ chọn), kết luận Meaningful trend / Not a meaningful trend do người rà soát quyết, xu hướng có ý nghĩa cần hành động; không có ngưỡng số; (5) **kéo review sớm** (`postMarketSignalsBringingReviewForward`): bản ghi có quyết định leo thang "Review brought forward"/"Urgent safety triage", hoặc Significant ở loại an toàn/chất lượng/quy định/hiệu năng, hoặc xu hướng có ý nghĩa; tick nguồn Regulator và tick sự cố an toàn/biến cố vẫn kéo (không thể biết là nhẹ); **tick "Quality issue" không còn tự kéo**, và **"Claim or communication question" bỏ khỏi trigger hiệu năng** (chỉ câu hỏi loại Performance or efficacy mới tính); một câu hỏi thông tin chung không đẩy lịch.

**Câu hỏi:** (a) "đáng kể" của một biến cố bất lợi hay tín hiệu chất lượng do ai và theo cách nào quyết: người rà soát tự đánh giá khi triage (như đã xây), hay theo tiêu chí công ty đặt.

**Nếu trả lời khác:** `config/postMarketReview.ts`; `utils/postMarketReview.ts` (`capaTriageGaps`, `capaFindingGaps`, `openCriticalCapa`, `trendRowGaps`, `postMarketSignalsBringingReviewForward`); `utils/gateProgress.ts` (`postLaunchReviewDue`, `productPerformanceFeedback`, `EARLY_REVIEW_ISSUE_TYPES`); `config/gateReadiness.ts` (`sg12-performance`, `sg12-signals-triaged`, `sg12-critical-open`); `projects.service.ts` (`setCapa`); `PostMarketCapa.tsx`; sổ `postMarketTrends` [ASSUMPTION: R6-Q30].

#### R6-Q29 · Costing ở Gate 5 của dự án phụ thuộc thương mại: các chỗ ta đọc câu trả lời (Vòng 5 câu 21) 🟡

**Lộ ra 26/11/2026, khi xây câu 21.** SME nêu: Feasible with Conditions và In Progress không cho Proceed thường; Feasible with Conditions có thể dùng Proceed with Conditions với chấp thuận thương mại và hành động theo dõi; In Progress cần đủ costing để chặn rủi ro còn lại, nếu không là Hold; Not Feasible thường là Hold hoặc điều chỉnh có thẩm quyền yêu cầu thương mại/quyết định kinh doanh, chữ ký có điều kiện không đủ; N/A cần quyết định phạm vi có lý do. Cách đọc của ta: (1) **plain Proceed** (`sg05-costing-must`, vẫn do Proceed with Conditions xoá): chỉ Commercially Feasible, hoặc N/A kèm quyết định phạm vi; (2) mục mới **`sg05-costing-must-carried`** (Conditional theo `commercialRequirementIsMust`, KHÔNG xoá bằng Proceed with Conditions): Proceed with Conditions chỉ mang được kết quả costing khi có điều nó cần (`costingCarriedGaps`, `utils/commercialFeasibility.ts`): **Feasible with Conditions** = chấp thuận thương mại của Commercial Approver + Next Action có kiểm soát (`conditionActionId`, `controlledActionGaps`, không Cancelled); **In Progress** = rủi ro còn lại và giới hạn của nó (`riskBound`), nếu không là Hold; **Not Feasible** = người Commercial Approver cho phép + một Change Control đã duyệt triển khai điều chỉnh yêu cầu (`revisionChangeId`, `changeLinkProblem` mục đích implementation), nếu không chữ ký có điều kiện không qua; **N/A** = lý do (Assumptions) VÀ quyết định phạm vi của Commercial Approver; (3) "chấp thuận thương mại"/"điều chỉnh có thẩm quyền"/"quyết định phạm vi" đều là một việc của **Commercial Approver của dự án** (vai khai báo ở New Project), máy chủ ghi người và ngày (`commercialDecisionBy/At`, chỉ chính họ, rút lại khi đổi trạng thái); (4) "đủ costing đã đánh giá để chặn rủi ro" ta đọc là một giới hạn ghi bằng chữ, chưa có ngưỡng.

**Câu hỏi:** (a) "Đủ costing đã đánh giá để chặn rủi ro còn lại" tối thiểu là gì (ví dụ một khoảng chi phí/biên lợi nhuận xấu nhất, hay một phần costing đã hoàn tất)?

**Nếu trả lời khác:** `utils/commercialFeasibility.ts` (`costingCarriedGaps`, `costingPlainProceedOk`, `costingNotApplicableGaps`); `config/gateReadiness.ts` (`sg05-costing-must`, `sg05-costing-must-carried`); `projects.service.ts` (`setCosting`); `BomCosting.tsx` (thẻ Commercial feasibility) [ASSUMPTION: R6-Q29].

#### R6-Q28 · Hồ sơ quy định theo thành phần ở Gate 10: các chỗ ta đọc câu trả lời (Vòng 5 câu 20) 🟡

**Lộ ra 25/11/2026, khi xây câu 20.** SME nêu: giá trị đạt (checklist Complete hoặc N/A có thẩm quyền; Approved hoặc Approved with Conditions chỉ khi điều kiện được ghi, được phép ở giai đoạn đó và gắn hành động có kiểm soát; điều kiện trước ra mắt chặn Gate 11); nhiều thành phần mỗi thị trường với loại, phiên bản, ID riêng, đánh giá mọi thành phần, một tóm tắt dẫn xuất; ASEAN PIF dùng chung nhưng mỗi thị trường cần kết luận riêng; tách phê duyệt nội bộ khỏi bằng chứng thông báo/ủy quyền bên ngoài. Cách đọc của ta: (1) **mỗi thị trường còn theo đuổi** (kể cả thị trường ASEAN — trước đây chỉ ngoài ASEAN) cần ≥1 dòng thành phần ở sổ Regulatory Checklist Status, mỗi dòng có ID sinh (`RC-001`), `component`, `componentVersion`; `market` không còn duy nhất; mọi dòng của thị trường phải xong (`marketsWithoutChecklist`); (2) **Approved with Conditions** qua Gate 10 khi có `approvalConditions`, `conditionTiming` (Before launch / After launch (permitted by the decision) — "được phép ở giai đoạn đó" ta đọc là quyết định nêu rõ thời điểm) và `conditionActionId` trỏ tới Next Action có kiểm soát (`controlledActionGaps`, không Cancelled); (3) mục mới **`sg11-reg-conditions`** (Mandatory, theo làn thị trường, `marketLaunchHolds`): điều kiện "Before launch" chặn Gate 11 cho đến khi hành động mang nó **Closed**; (4) **ngoài**: cột `externalAuthorisation` (Not required / Required — not yet notified / Notified / submitted / Authorised / accepted) + `externalEvidenceLink`, tách khỏi phê duyệt nội bộ; phải nêu trạng thái ở Gate 10, bản ghi "đã thông báo/ủy quyền" cần link bằng chứng, còn "cần mà chưa thông báo" **không chặn Gate 10 nhưng chặn Gate 11**; (5) **tóm tắt dẫn xuất**: Regulatory status của thẻ theo dõi thị trường là `marketRegulatorySummary` (không dòng = Not Started; có dòng bị từ chối/Blocked/On Hold/Withdrawn = Blocked; mọi dòng xong = Approved; tất cả N/A = N/A; còn lại In Progress), áp ở `toProjectData` và ở `everyMarket`, thẻ chỉ hiển thị không cho gõ.

**Câu hỏi:** (a) thông báo hoặc ủy quyền bên ngoài mà thị trường yêu cầu phải có trước Gate 10, hay chỉ cần trước khi ra mắt (Gate 11).

**Nếu trả lời khác:** `utils/marketDossier.ts` (`marketsNeedingDossier`, `checklistRowGap`, `marketLaunchHolds`, `marketRegulatorySummary`); `config/registers.ts` (`regulatoryChecklistStatus`, `CONDITION_*`, `EXTERNAL_*`); `config/gateReadiness.ts` (`sg10-checklist`, `sg11-reg-conditions`); `utils/gateProgress.ts` (`marketLaunchHoldsClear`, `everyMarket`); `project-mapper.ts`; `MarketTrackingCard.tsx` [ASSUMPTION: R6-Q28].

#### R6-Q27 · Gate 10-12 theo từng thị trường và nghĩa vụ Gate 12 của thị trường đã rút: các chỗ ta đọc câu trả lời (Vòng 5 câu 19) 🟡

**Lộ ra 25/11/2026, khi xây câu 19.** SME chọn (ii) cả hai ý: (a) thị trường đã rút vẫn giữ nghĩa vụ Gate 12 trong thời gian đóng riêng, tiêu chí do Regulatory/Quality đặt (tồn kho, ngày cung cấp cuối/hết hạn, nghĩa vụ liên quan), thị trường chưa từng ra mắt đóng được bằng một lý do; (b) Gate 10-12 mở, ký, qua theo từng thị trường sau điều kiện chung của Gate 1-9; tổng quan hiện từng thị trường kèm tóm tắt dẫn xuất. Cách đọc của ta: (1) **làn theo thị trường**: `marketGatePassed` (một làn qua khi mọi mục của thị trường đó đạt — mục riêng đọc lát cắt của thị trường, mục chung như công thức/an toàn/claim vẫn chặn mọi làn (`PER_MARKET_ITEM_IDS`) — và ba chữ ký còn hiệu lực với quyết định Proceed/Proceed with Conditions của người duyệt); `isGateLaneOpen` (làn mở khi Gate 1-9 xong và thị trường đó đã qua gate trước); `isGateUnlocked` và `gateState` coi gate theo thị trường là mở khi có làn nào mở, nên Việt Nam làm Gate 11 trong khi Úc còn ở Gate 10; máy chủ từ chối ký làn chưa mở (403); dòng gate của dự án vẫn là tổng hợp (qua khi mọi làn qua); (2) **"sẵn sàng"** = đã qua Gate 11; tóm tắt `marketsReadySummary` (Không thị trường nào sẵn sàng / Một số / Mọi thị trường) bỏ qua thị trường đã rút; (3) **thị trường đã rút**: Gate 10-11 hết cùng việc rút; Gate 12 còn làn (`gate12Markets`) chừng nào còn một đóng-sau-rút mở — thị trường đã có ngày bán thật mà chưa ai xác nhận đóng; đóng gồm hai việc, đặt tiêu chí + hạn (`PUT …/markets/:market/withdrawal-closure`) rồi xác nhận (`POST …/confirm`) sau khi hạn qua và không còn khiếu nại/biến cố/CAPA của thị trường chưa đóng (`withdrawalClosureGaps`); chỉ người vai Regulatory hoặc Quality của dự án làm, bằng tên mình, admin không thay; thị trường chưa từng ra mắt không có làn Gate 12 (lý do rút là lý do đóng); gỡ việc rút thì xoá bản ghi đóng.

**Câu hỏi:** (a) việc đặt và xác nhận đóng do Regulatory hoặc Quality (một trong hai) hay cả hai cùng xác nhận.

**Nếu trả lời khác:** `utils/postLaunch.ts` (`withdrawalClosureOpen`, `gate12Markets`, `withdrawalClosureGaps`); `utils/gateProgress.ts` (`marketGatePassed`, `isGateLaneOpen`, `isGateUnlocked`, `gateState`, `marketGateStandings`, `marketsReadySummary`); `config/gateSignOff.ts` (`gateSignOffMarkets`); `projects.service.ts` (`assertClosureAuthority`, `setWithdrawalClosure`, `confirmWithdrawalClosure`, lane check trong `signGateSignOff`); `WithdrawalClosureBlock.tsx`, `ProjectOverview.tsx` [ASSUMPTION: R6-Q27].

#### R6-Q26 · Rà soát claim ở Gate 3: phạm vi, điều kiện, tái dùng thư viện và duyệt revision: các chỗ ta đọc câu trả lời (Vòng 5 câu 18) 🟡

**Lộ ra 25/11/2026, khi xây câu 18.** SME nêu: (a) claim Not Approved có thể ở lại như khái niệm bị loại nhưng không nằm trong phạm vi Gate 3; Further Information Required cũng chặn; Approved with Conditions cần kế hoạch bằng chứng và điều kiện được chấp nhận; (b) Technical review dùng đúng 5 trường; phê duyệt thư viện chỉ tái dùng cho đúng câu chữ và bối cảnh, ghi revision thư viện và xác nhận hợp sản phẩm/bằng chứng/thị trường/kênh; (c) Regulatory duyệt tuân thủ thị trường/câu chữ, Technical duyệt chứng minh khi cần, Gate 10 xác nhận, người duyệt gate không tự có thẩm quyền Regulatory, đóng băng revision. Cách đọc của ta: (1) **phạm vi**: cột `claimScope` (In scope / "Excluded — rejected concept", trống = In scope) cùng lý do bắt buộc; claim bị loại giữ nguyên bản ghi nhưng không được rà soát (`claimReviewableInProject`), không tính vào các mục hoàn chỉnh Gate 3 (`when` trên `sg03-classification`, `sg03-evidence-basis`), không cho dùng (`claimUseRowRefusal`) và không được chọn cho liên kết mới (`ClaimSelect`); (2) **Approved with Conditions** (Regulatory hoặc Technical): cần kế hoạch bằng chứng (chính là "Preliminary evidence requirement"), `reviewConditions` và người chấp nhận (`reviewConditionsAcceptedBy`, tự ghi) — `claimConditionsGaps`, đọc trong `claimsRegulatoryReviewed`; (3) **tái dùng thư viện**: link tới mục Approved chỉ miễn Technical review khi server ghi `libraryRevision` bằng đúng revision hiện tại của mục và có `libraryFitVerification` + `libraryFitVerifiedBy` (`claimLibraryReuseHolds`), cùng điều kiện cho phê duyệt Technical của một lần dùng (câu 17); (4) **duyệt revision**: phê duyệt Regulatory (`revisionApprovedBy`) do người giữ chức năng Regulatory Claims ghi, phê duyệt Technical (`revisionTechnicalApprovedBy`) do người giữ Technical Claims ghi, bằng tên mình; quyền quyết Gate 10 và quyền admin không thay; một trong hai phê duyệt là đủ để đóng băng revision (`REVISION_APPROVAL_FUNCTIONS`, `isRevisionApproved`). "Gate 10 xác nhận" chưa có mục chặn riêng: phê duyệt Technical của revision không bị chặn ở Gate 10.

**Câu hỏi:** (a) ai chấp nhận điều kiện của một rà soát "Approved with Conditions" (chủ claim, người giữ chức năng, hay người rà soát); (b) phê duyệt Technical của một revision có bắt buộc trước khi Gate 10 qua không, và khi nào là "khi cần".

**Nếu trả lời khác:** `config/claimReview.ts` (`CLAIM_SCOPE_*`, `claimConditionsGaps`, `claimLibraryReuseHolds`); `utils/claimEvidence.ts` (`REVISION_APPROVAL_FUNCTIONS`, `newRevisionApprovals`, `isRevisionApproved`, `claimUseRowRefusal`); `utils/gateProgress.ts` (`claimReviewableInProject`, `claimsRegulatoryReviewed`); cột của `claimEvidenceTraceability` (`config/registers.ts`); khối `claimEvidenceTraceability` trong `setRegisterRows` (`projects.service.ts`) [ASSUMPTION: R6-Q26].

#### R6-Q25 · Kênh, sự kiện xuất bản và quyết định dùng claim: các chỗ ta đọc câu trả lời (Vòng 5 câu 17) 🟡

**Lộ ra 25/11/2026, khi xây câu 17.** SME nêu: (a) danh sách kênh của công ty, và "Release to Print" là một sự kiện của kênh Packaging/label cùng Published/Deployed, Updated, Withdrawn, Superseded, ghi in thật tách khỏi đưa ra thị trường thật; (b) "Complete" là trạng thái công việc, không phải phê duyệt, thêm quyết định dùng claim (Pending · Approved · Approved with Conditions · Not Approved · Withdrawn) kèm revision/wording, SKU/công thức, thị trường, kênh, phê duyệt Technical/Regulatory khi cần, ngày quyết định, hạn chế và ngày rà soát; điều kiện phải được đáp ứng cho mục đích dùng; artwork và publication đọc quyết định và revision khớp. Không nói mỗi sự kiện là một dòng hay một cột, ai ghi phê duyệt, "khi cần" là khi nào, quyết định còn hiệu lực đến bao giờ. Cách đọc của ta: (1) **bản ghi Publication / Deployment**: thêm cột `event`, **mỗi dòng là một sự kiện** (in thật và đưa ra thị trường là hai dòng); Release to Print chỉ đi với kênh Packaging/label; sự kiện đưa ra (Release to Print, Published/Deployed, Updated) cần ngày thật và thị trường, Withdrawn/Superseded cần ngày gỡ; một sự kiện đưa ra của một claim cần quyết định dùng claim phủ đúng thị trường và kênh (`publicationRecordProblems`, server và giao diện); (2) **quyết định dùng claim** nằm ở sổ SKU Claims / PIF Register (mỗi dòng: claim × SKU × thị trường × kênh): `claimUseDecision` (trống = Pending), `useDecisionDate`, `useConditions`, `conditionsMet`, `useReviewDate`, `approvedLimitation` làm "restrictions", `intendedChannel` thành dropdown kênh; (3) **các dấu ghi do server viết**, không ai gõ: `approvedRevision`, `approvedWording`, `decisionFormulaVersion`, ghi khi quyết định hoặc ngày quyết định đổi (`stampClaimUseDecisions`); (4) **một dòng cho phép dùng claim** khi quyết định là Approved (hoặc Approved with Conditions và `conditionsMet` = Y) VÀ revision đã ghi bằng revision hiện tại của claim (`claimUseRowRefusal`); Pending/trống, Not Approved, Withdrawn, điều kiện chưa đủ, hoặc claim đã đổi revision thì không; kênh khớp chính xác theo tên, một kênh một dòng; (5) **phê duyệt "khi cần"**: Regulatory khi dòng ghi Regulatory review required = Y, Technical khi claim chưa được phủ bởi một mục Claims Library đã duyệt (cùng điều kiện câu 28(2)); mỗi phê duyệt do người giữ chức năng Regulatory Claims / Technical Claims của dự án ghi, dưới tên mình (**chủ dự án quyết định 25/11/2026: mọi chức năng đều phải khai báo khi tạo dự án, nên luôn có người** — SW-60); (6) **artwork là kênh Packaging/label**: duyệt artwork cần quyết định dùng claim phủ kênh đó ở thị trường của artwork; (7) kênh của Published Information Approval cũng là danh sách này; (8) công thức được ghi nhưng một phiên bản công thức mới không tự làm quyết định hết hiệu lực (chỉ revision của claim làm vậy), và ngày rà soát quá hạn cũng không làm hết hiệu lực. Migration `20261125090000` đổi giá trị kênh cũ sang giá trị mới (giá trị không nhận ra được giữ vào Notes và để trống cho người chọn lại), gán Claim-use ID cho dòng cũ và **không bịa quyết định**: dòng chỉ "Complete" nay đọc là Pending, nên artwork và publication cần người ghi quyết định.

**Câu hỏi** (đã bỏ câu "mỗi sự kiện một dòng": chủ dự án quyết định 25/11/2026 là một dòng một sự kiện, không hỏi SME; "Release to Print thuộc Packaging/label" là chính lời SME; phần "ai ghi phê duyệt" cũng do chủ dự án quyết định, theo người giữ chức năng đã khai báo ở New Project); "khi cần" (Regulatory khi dòng cần Regulatory review, Technical khi claim chưa được phủ bởi mục thư viện đã duyệt) và "artwork là kênh Packaging/label" nay chỉ NÊU trong câu hỏi, không hỏi — chủ dự án 25/11/2026: việc đơn giản thì triển khai và nhắc, SME thấy sai sẽ nói): (a) một quyết định còn hiệu lực khi công thức đổi Major, hoặc khi ngày rà soát qua đi, hay phải quyết lại; (b) điều kiện của Approved with Conditions do ai xác nhận đã đáp ứng.

**Nếu trả lời khác:** `utils/claimEvidence.ts` (`claimUseBlocker`, `claimUseRowRefusal`, `claimUseRowProblems`, `stampClaimUseDecisions`, `publicationRecordProblems`, `artworkClaimBlockers`); các cột của `skuClaimsPifRegister` và `publicationRecord` (`config/registers.ts`, `CLAIM_USE_DECISIONS`, `PUBLICATION_EVENTS`, `PUBLICATION_CHANNELS`); khối `skuClaimsPifRegister` và `publicationRecord` trong `setRegisterRows` (`projects.service.ts`) [ASSUMPTION: R6-Q25].

#### R6-Q24 · Hồ sơ thị trường điền "Required dossier type" của sổ Regulatory Checklist Status 🟡

**Lộ ra 23/11/2026, khi áp SW-59 (chủ dự án) cho các sổ dùng dữ liệu tham chiếu công ty; không phải câu trả lời của SME.** Hồ sơ thị trường (Regulatory, Vòng 4 câu 4) có trường `dossierType`; sổ Regulatory Checklist Status (câu 35: mỗi thị trường ngoài ASEAN một dòng) có cột "Required dossier type" gõ tay. Cách đọc của ta: (1) hai chỗ là một thông tin của Regulatory; (2) hồ sơ khóa theo thị trường nên **chọn thị trường chính là liên kết**, không thêm cột; (3) ô lấy từ hồ sơ khi hồ sơ nêu loại dossier, **suy ra mỗi lần đọc và lưu** (đổi hồ sơ thì sổ thấy ngay), chỉ đọc; hồ sơ để trống thì gõ tay ở sổ; (4) không ánh xạ "Checklist or evidence link" của sổ với `evidenceLink` của hồ sơ vì ý nghĩa hai ô không rõ là một.

**Câu hỏi:** (a) "Required dossier type" của sổ có đúng là dossier type của hồ sơ thị trường không; (b) "Checklist or evidence link" của sổ có nên lấy từ hồ sơ không; (c) thị trường đã có hồ sơ nêu dossier type thì có còn cần một dòng trong sổ này không (sổ sinh ra cho thị trường "chưa có hồ sơ dossier trong MBc360").

**Nếu trả lời khác:** `inheritFromMarketProfile` ở cột `dossierType` của `regulatoryChecklistStatus` (`config/registers.ts`); `applyMarketProfileInheritance` (`utils/referenceInheritance.ts`) và nhánh trong `deriveRegisterRows` (`utils/registerDerived.ts`) [ASSUMPTION: R6-Q24].

#### R6-Q23 · Claim liên kết Claims Library: wording, category, risk lấy từ mục thư viện và chỉ đọc 🟡

**Lộ ra 23/11/2026, khi áp SW-59 (chủ dự án); không phải câu trả lời của SME.** Vòng 4 câu 28(2): claim dùng lại wording đã duyệt thì liên kết một mục thư viện; claim thực sự mới có thể đề xuất không liên kết, khai "New claim — not yet in Claims Library" và kích hoạt Regulatory và Technical review. Sổ claim có ba ô nhắc lại dữ liệu của mục (wording, category, risk) và một ô khai trạng thái liên kết, tất cả gõ tay. Cách đọc của ta: (1) claim **có liên kết** thì wording, category, risk và "Linked to Claims Library" lấy từ mục và chỉ đọc (ô nào mục không có dữ liệu thì vẫn gõ tay); (2) claim **không liên kết** là claim mới, gõ tay như trước, nên không bị khóa; (3) bỏ liên kết thì bỏ khai "Linked", người dùng khai "New claim" có chủ đích; (4) liên kết tới mục đã bị rút không được tạo mới (câu 6(c)) và liên kết có sẵn không bị ghi đè bằng wording không còn dùng; (5) liên kết vừa đổi được áp ngay, **trước** kiểm tra revision/baseline của claim đã duyệt (nên đổi wording bằng cách liên kết mục khác vẫn đòi đường chính thức), còn claim giữ nguyên liên kết thì theo thư viện ở lần lưu kế tiếp (sau các kiểm tra đó, để một thay đổi của thư viện không làm lần lưu không liên quan bị từ chối); (6) vì wording đổi theo thư viện, điều kiện C1 "wording khác wording đã review" (`claimWordingChangedSinceReview`) bật lại rà soát; (7) **không** ánh xạ "Evidence requirement" của mục với "Preliminary evidence requirement" của claim vì ý nghĩa hai ô chưa chắc là một.

**Câu hỏi:** (a) claim dùng lại wording đã duyệt có nên chỉ đọc, và muốn sửa thì bỏ liên kết, khai claim mới; (b) khi thư viện đổi wording, claim đã liên kết theo luôn và phải review lại có đúng không; (c) "Evidence requirement" của mục thư viện có phải là "Preliminary evidence requirement" của claim không; (d) audience, thị trường, kênh của mục thư viện có nên được kiểm tra với nơi claim được dùng không.

**Nếu trả lời khác:** `inheritFromLibrary` ở các cột của `claimEvidenceTraceability` (`config/registers.ts`); `applyClaimsLibraryInheritance` (`utils/referenceInheritance.ts`) và hai chỗ gọi trong `setRegisterRows` (`projects.service.ts`); nhánh trong `DynamicTable.tsx` [ASSUMPTION: R6-Q23].

#### R6-Q22 · Đánh giá hạn chế và thận trọng chung: các chỗ ta đọc câu trả lời (Vòng 5 câu 16) 🟡

**Lộ ra 14/11/2026, khi xây câu 16.** SME nêu bốn phần: (a) Regulatory và Safety cung cấp và phê duyệt nguồn được kiểm soát và overlay của công ty, kèm phiên bản và ngày hiệu lực, hai danh sách 12 dòng chỉ là gợi ý sàng lọc, chỉ nạp danh sách công ty hiện hành đã duyệt; (b) kết luận đã rà soát rõ ràng, bắt buộc với mọi sản phẩm, không có phát hiện = Complete kèm bằng chứng, không N/A; (c) Gate 4 sàng lọc/xử lý ban đầu, Gate 7 đóng công thức cuối, có dấu vết cho vấn đề bị gắn cờ, cập nhật gắn với phiên bản công thức, thị trường, nguồn; (d) thêm hai outcome, Gate 7 chặn mục chưa giải quyết trừ khi người rà soát đủ năng lực chấp nhận hành động tồn dư không critical (câu 8), Restricted-reformulate chặn tới khi sửa, Within limit cần nồng độ/phơi nhiễm, cơ sở thị trường và bằng chứng. Không nói trường của danh sách, cách khớp công thức, "kết luận đã rà soát" là gì. Cách đọc của ta: (1) **danh sách công ty** (`restricted_caution_entries`, trang `/admin/restricted-caution`, `RestrictedCautionController`): thành phần INCI, CAS, Prohibited/Restricted/Caution, giới hạn, thị trường (rỗng = mọi thị trường), nguồn, phiên bản nguồn, hiệu lực từ/đến; hai chữ ký riêng (`restricted-caution|approve-regulatory`, `|approve-safety`), `status` suy ra (Approved chỉ khi cả hai còn), sửa nội dung rút cả hai, chỉ mục Approved và đang hiệu lực mới được nạp (`isCurrentRestrictedCaution`), thay đổi mục Approved (duyệt, sửa, rút) mở đánh giá tác động như ba danh sách kia; app không kèm sẵn mục nào; (2) **khớp** theo CAS rồi tên INCI, trong thị trường của dự án (`restrictedCautionMatches`), mỗi khớp phải có một dòng (`restrictedCautionTakenUp`, Gate 4 và 7); **từ 23/11/2026 (SW-59) dòng liên kết với mục bằng cột `restrictedCautionId` chọn từ dropdown (bắt buộc với mọi dòng, không có lựa chọn "không thuộc danh sách": chủ dự án 23/11/2026), các ô ingredient/basis/source/version/markets tự điền từ mục và chỉ đọc, server sao lại mỗi lần lưu (`applyRestrictedCautionInheritance`), "đã nhận" so theo mã mục chứ không so tên; dòng thành gap khi chưa chọn mục, hoặc mục đã đổi phiên bản, hoặc mục không còn được duyệt và hiệu lực;** dòng ghi `sourceVersion`; (3) **kết luận** = Key Gate Check Gate 7 `strict` (không N/A) và `needsEvidence` (tham chiếu bằng chứng + tên viết tắt); sổ rỗng hợp lệ; (4) **Gate 4** (`sg04-general-caution`): mỗi dòng có outcome, dòng gắn cờ có dấu vết (assessment, reviewer, date, rationale); **Gate 7**: Restricted chặn, Within limit cần `formulaExposure`/`markets`/`evidenceLink` (`requiredWhen`, cả server), dòng gắn cờ chặn trừ khi assessment Non-critical + Next Action sống + người được nêu tên là reviewer giữ thẩm quyền Safety/Regulatory (server từ chối nếu không); (5) gắn phiên bản công thức: Major version mở lại Gate 4–9 nên các dòng được quyết định lại, không ghi phiên bản công thức trên dòng.

**Câu hỏi:** (a) trường của mục danh sách và "Regulatory và Safety cùng duyệt, chỉ mục đã duyệt đang hiệu lực mới tính"; (b) cách khớp CAS rồi INCI trong thị trường của dự án; (c) "đã làm kèm bằng chứng và tên viết tắt" là kết luận đã rà soát; (d) Gate 4: mỗi dòng có outcome và dấu vết cho dòng gắn cờ, sổ rỗng ở Gate 4 cần kết luận riêng không; (e) cách người rà soát đủ năng lực chấp nhận hành động tồn dư; (f) mỗi dòng có cần ghi phiên bản công thức.

**Nếu trả lời khác:** `utils/restrictedCaution.ts`; `utils/generalCaution.ts`; mục `sg04-general-caution`, `sg07-general-caution` (`config/gateReadiness.ts`, kind `generalCautionScreened`, `restrictedCautionTakenUp`, cờ `needsEvidence`); `RestrictedCautionController` (`reference/restricted-caution.controller.ts`); khối chấp nhận trong `setRegisterRows` (`projects.service.ts`); `AdminRestrictedCaution.tsx` [ASSUMPTION: R6-Q22].

#### R6-Q21 · Hoãn yêu cầu Should/Could: các chỗ ta đọc câu trả lời (Vòng 5 câu 15) 🟡

**Lộ ra 13/11/2026, khi xây câu 15.** SME chọn Next Action có kiểm soát gắn với yêu cầu bị hoãn (owner, due date, tiêu chí hoàn thành, escalation), Gate 2 không qua có điều kiện nếu thiếu; Must không hoãn được bằng cách đổi nhãn; yêu cầu đã thay đổi cần thay đổi phạm vi đã duyệt và đánh giá tác động; priority bắt buộc cho mọi dòng áp dụng (đã xây từ trước). Không nói thế nào là "bị hoãn", "có kiểm soát", "đã duyệt", "thay đổi". Cách đọc của ta (`utils/requirementDeferral.ts`): (1) **bị hoãn** = dòng áp dụng, là Should/Could, chưa Complete lúc quyết định Gate 2; Must không bao giờ (gate chờ); (2) **gắn** = dòng nêu `deferralActionId` là một Next Action của Gate 2; **có kiểm soát** = `controlledActionGaps` rỗng và chưa Cancelled (cùng phép thử R6-Q15); mục readiness mới `sg02-requirements-deferral-tracked` **không** được Proceed with Conditions bỏ qua, nên Proceed with Conditions chỉ mang yêu cầu bị hoãn khi có action; Proceed thường vẫn chờ mục cũ; (3) **đã duyệt** = Gate 2 đã passed bây giờ hoặc trước khi Backtrack mở lại (`requirementsWereApproved`, như `formulaWasApproved`); trước đó danh sách tự do; (4) **yêu cầu đã thay đổi** = đổi priority, nội dung (`requirementText`) hoặc việc áp dụng (vào/ra N/A), không tính chuyển sang Complete; cần `scopeChangeId` = Change Control **được duyệt triển khai và đã triage** (cùng luật liên kết `implementation` của R6-Q17); server từ chối khi thiếu; (5) mọi Must bị hạ xuống Should/Could được ghi vào audit (`priorityLowered`) kèm người thực hiện, ở mọi thời điểm.

**Câu hỏi:** (a) "bị hoãn" có đúng nghĩa; (b) phép thử action có kiểm soát; (c) "đã duyệt" từ lúc Gate 2 passed hay sớm hơn (ví dụ khi chữ ký Gate 2 bắt đầu); (d) danh sách những gì tính là thay đổi (priority, nội dung, áp dụng); (e) "duyệt triển khai và Quality đã đánh giá tác động" có đúng là "thay đổi phạm vi đã duyệt và đánh giá tác động".

**Nếu trả lời khác:** `utils/requirementDeferral.ts` (`isOpenDeferral`, `deferralProblem`, `requirementsWereApproved`, `requirementChangeKinds`, `scopeChangeProblem`); mục `sg02-requirements-deferral-tracked` (`config/gateReadiness.ts`); `setRequirementSection` (`projects.service.ts`); `RequirementTable.tsx` [ASSUMPTION: R6-Q21].

#### R6-Q20 · "Không áp dụng" trên dòng yêu cầu Phase 2–4: các chỗ ta đọc câu trả lời (Vòng 5 câu 14) 🟡

**Lộ ra 13/11/2026, khi xây câu 14.** SME trả lời Có (kèm lý do cụ thể và xác nhận của người rà soát liên quan với mục critical), liệt kê tám đánh giá bắt buộc phổ quát không được bỏ, và nêu quy tắc cho dòng infant; không nói "cụ thể", "critical", "người liên quan" là gì trong dữ liệu, cũng không ánh xạ tám đánh giá vào dòng cụ thể. Cách đọc của ta: (1) **"cụ thể"**: chỉ cần có lý do, không kiểm độ dài hay từ ngữ; (2) **critical**: các bảng infant, Skincare-for-Two, human-study theo bảng câu 1 (`isCriticalForAcknowledgement`), các bảng stability / dossier / change-control critical khi dòng ở bảy gate critical (câu 23(a)), Gate 5 không critical; (3) **người liên quan** = chức năng bảng câu 1 gọi tên (`ACKNOWLEDGEMENT_FUNCTIONS`), với stability = Quality, dossier = Regulatory, đóng change-control = Quality / change-control reviewer; xác nhận là của **câu chữ** (sửa lý do thì mất hiệu lực), chỉ ghi khi gate chưa passed, admin không thay (SW-57); (4) **tám đánh giá phổ quát**: định danh/mục đích/thị trường = thị trường và target users (không N/A); định danh/truy vết công thức = kiểm tra BOM (không N/A); sàng lọc hạn chế/thận trọng chung = Key Gate Check Gate 7 `strict` (không nhận N/A); kết luận an toàn cuối = Final Safety Sign-off (vốn chỉ nhận N/A ở dòng pregnancy/breastfeeding); chất lượng/ổn định/vi sinh = ba dòng stability `strict` (Stability program selected, Preservation / microbiology checks selected, Release readiness risks closed), còn Pack compatibility, Retest/CAPA được N/A; dossier/compliance = Product Safety Summary và PIF/CPSR export-ready `strict`; review hậu mãi = review Gate 12 (không N/A); **kiểm soát phát hành đã duyệt: không tìm thấy dòng nào đại diện nên chưa thêm gì**; (5) **kết luận infant lõi** = dòng `Infant-use safety conclusion` của bảng infant Gate 10 (`strictRows`); cả compartment ngoài phạm vi được N/A bằng trigger + xác nhận câu 1, bốn bảng compartment không có N/A theo dòng.

**Câu hỏi:** (a) có nên kiểm "cụ thể" (độ dài tối thiểu, trường "điều gì khiến nó không áp dụng"); (b) critical đọc vậy có đúng; (c) Quality / Regulatory / Quality-change-control có đúng chức năng xác nhận; (d) danh sách dòng không bao giờ N/A có đúng, thiếu hoặc thừa dòng nào; (e) dòng nào đại diện "kiểm soát phát hành đã duyệt".

**Nếu trả lời khác:** `REQUIREMENT_NA_RULES` (`utils/requirementNaAck.ts`); cờ `strict` / `strictRows` trên các mục trong `config/gateReadiness.ts`; `acknowledgeRequirementNa` (`projects.service.ts`); `RequirementTable.tsx` [ASSUMPTION: R6-Q20].

#### R6-Q19 · Đóng một sổ: các chỗ ta đọc câu trả lời (Vòng 5 câu 13) 🟡

**Lộ ra 13/11/2026, khi xây câu 13.** SME chỉ nêu nguyên tắc, không liệt kê sổ nào cần đóng, ai là người rà soát độc lập, hay thế nào là "đủ năng lực". Cách đọc của ta (mọi thứ nằm trong `utils/registerClosures.ts`): (1) **"bằng chứng dùng trong quyết định gate"** = sổ mà readiness của một gate **đọc** (`REGISTER_READS_BY_GATE`, bản đo thực); đóng ở gate đọc, hoặc nếu lúc đó chưa có cột nào được chốt thì ở gate đầu tiên sau đó trong danh sách gate của sổ có cột được chốt (Final Safety Sign-off đọc ở Gate 7, chốt ở Gate 10); **sổ không gate nào đọc không có bước đóng** — 43 trong 78 sổ, vẫn khoá khi mọi gate của nó passed; (2) **người rà soát độc lập bắt buộc ở bảy gate critical** của câu 23(a) (3, 4, 7, 8, 9, 10, 11), ở gate khác (2, 5, 6) chỉ chủ sổ đóng — đây là cách ta hiểu "nơi cần rà soát độc lập" và "bản ghi rủi ro thấp"; (3) **người rà soát độc lập** = người được gán vào vùng Co-sign của sổ, không kiểm "đủ năng lực" gì thêm; (4) **sổ đã có đường duyệt riêng** (`approvalRoute`): Publication Approval Register (workflow 12 trạng thái), Study Protocol Setup (chuỗi duyệt ba vai C2), Formulation Change Register (chữ ký Final Approver) không bị đóng lần hai; trang có khối Prepared/Reviewed/Approved sẵn có (`closureRoles`) giữ nó làm chữ ký đóng; (5) **"phê duyệt chuyên môn bổ sung"** ta đọc là đã đáp ứng bởi vùng review-owner của sổ và đường chữ ký Final Approver, không thêm chữ ký; (6) owner và Co-sign là một người ở gate critical thì **chặn ký** (không còn cảnh báo vĩnh viễn).

**Câu hỏi:** (a) "sổ mà readiness đọc" có đúng là "bằng chứng dùng trong quyết định gate" và bảng 78 sổ có đúng không; (b) bảy gate critical có đúng là nơi cần rà soát độc lập không; (c) vùng Co-sign có phải nguồn của "người rà soát độc lập đủ năng lực" và có nên chặn dự án tới gate critical khi chưa gán; (d) ba sổ có đường duyệt riêng có đúng không, còn sổ nào khác; (e) vùng review-owner có thoả "phê duyệt chuyên môn bổ sung" không, hay cần thêm chữ ký Safety/Regulatory/Quality/NP cho sổ nào.

**Nếu trả lời khác:** `registerClosureGateIds`, `registerClosureRoles`, `closureNeedsIndependentReview`, `closureSignerConflict` (`utils/registerClosures.ts`); `approvalRoute` trong `config/registers.ts`; `assertClosureSigner` (`projects.service.ts`); `RegisterClosurePanel.tsx` [ASSUMPTION: R6-Q19].

#### R6-Q18 · Thêm thị trường sau Gate 1: các chỗ ta đọc câu trả lời (Vòng 5 câu 12) 🟡

**Lộ ra 13/11/2026, khi xây câu 12.** SME chọn đánh giá tác động bắt buộc của Regulatory và bảng "khác biệt → các review mở lại", nhưng có chữ "if" ở nhiều gate và không nói ai ghi đánh giá hay "release" cụ thể là gì. Cách đọc của ta: (1) **thêm thị trường sau khi Gate 1 đã passed** tạo một đánh giá chờ (`market_addition_assessments`, bản ghi bản sửa phạm vi Gate 1); thêm trước đó chỉ là thuộc Gate 1, không đánh giá; (2) **người ghi** là người giữ chức năng **Regulatory** của dự án (SW-57: admin hay area khác không thay), ghi bằng chính mình; "đầu vào Safety/R&I/Quality" là ô chọn ghi nhận, không phải đồng ký; (3) **các review nêu thẳng** (Ingredient → Gate 4; Claim → Gate 3; Pack → Gate 6; An toàn → Gate 4 và 7) tự mở lại nếu gate đó **đang passed**, còn các review có điều kiện ("Gates 5 and 7 if formula or safety changes"…) do Regulatory **chọn** trong đánh giá — hệ thống không tự đoán điều kiện; (4) "Gate 10–11 liên quan của thị trường" ta đọc là làn của **chính thị trường mới** (vốn chưa có chữ ký nên đã mở), chỉ ghi lại trong đánh giá; (5) "không khác biệt đáng kể" cần kết luận tương đương, **không mở lại gì**; (6) **"không release"** = chặn ghi nhận launch approval / ngày launch thật của thị trường đó và chặn ký làn Gate 10–12 của nó, cộng mục readiness bắt buộc ở Gate 10, 11 và 12. **Sửa 07/12/2026:** `marketAdditionsAssessed` (`utils/gateProgress.ts`) nay chấm trên lane riêng của thị trường — trên lane một thị trường chỉ đánh giá đang chờ của CHÍNH thị trường đó giữ mục này ("thị trường hiện có tiếp tục"), còn xem cả dự án thì cần mọi đánh giá xong; áp cho Gate 10, 11 và 12. Đánh giá nằm ở tab **"Impact — <thị trường>"** trong thẻ đánh giá của Gate 10, 11, 12 (hiện cho thị trường thêm sau Gate 1 khi thị trường đó được chọn ở công tắc thị trường); thị trường được thêm ở New Project, Edit project, Project Identification và danh sách "Countries / Markets" của Gate 2; (7) đánh giá đã ghi **sửa lại được** bởi cùng người giữ chức năng kèm lý do (bản cũ giữ trong audit), gate đã mở vẫn mở; (8) thị trường đã được đánh giá **không xoá được** (đánh dấu Withdrawn); (9) "thị trường khác không bị vô hiệu nếu công thức không đổi" — ta không tự mở lại thị trường khác; "trừ khi có vấn đề chung" là ô **Other markets also affected** do Regulatory điền: với các thị trường đó chữ ký Gate 10 và 11 được mở lại (giữ trong audit `gate.market_lanes_reopened`) và thị trường **đã bán** (có ngày launch thật, chưa withdrawn) có thêm review Gate 12 liên kết `market-added:<thị trường mới>` (không xoá review cũ); thị trường chưa bán thì lịch của nó bắt đầu từ ngày launch của chính nó; (10) **thay đổi công thức Major** không bị chạm: nó áp cho công thức cả dự án, phiên bản đã bán giữ track và chữ ký riêng (SW-53), nên câu "không tự động vô hiệu thị trường không liên quan" đã đúng sẵn.

**Câu hỏi:** (a) ai ghi đánh giá — người giữ chức năng Regulatory của dự án có đúng không; (b) các review có điều kiện do Regulatory chọn như ta làm có đúng không, hay có mặc định khác; (c) "Gate 10–11 liên quan của thị trường" có phải làn của thị trường mới; (d) "không release" có đúng là chặn launch approval, ngày launch thật và ký làn Gate 10–12 của thị trường đó; (e) mục readiness ở Gate 10, 11 và 12 chỉ giữ lane của thị trường còn chờ đánh giá, còn xem cả dự án thì cần mọi đánh giá xong — có phù hợp "các thị trường khác tiếp tục"; (f) ~~đánh giá đã ghi có được sửa lại không~~ — quy tắc phần mềm, đã xây, bỏ khỏi bản gửi; (g→(f) trong bản gửi) chỉ Regulatory nêu các thị trường khác bị chạm, mở lại Gate 10–11 của chúng và chỉ mở review Gate 12 cho thị trường đã bán có đúng không.

**Nếu trả lời khác:** `utils/marketAdditions.ts` (`MARKET_DIFFERENCE_KINDS`, `MARKET_ADDITION_FUNCTION_KEYS`, `marketAdditionScope`); `setMarkets`, `assessMarketAddition` và các chốt chặn trong `setMarketTracks`/`signGateSignOff` (`projects.service.ts`); mục `sg10/11/12-market-additions` (`gateReadiness.ts`); `MarketAdditionAssessments.tsx` [ASSUMPTION: R6-Q18].

#### R6-Q17 · Một bản ghi CHG chủ: các chỗ ta đọc câu trả lời và phần chưa xây (Vòng 5 câu 11) 🟡

**Lộ ra 11/11/2026, khi xây câu 11.** SME chọn một CHG chủ với các sổ chuyên biệt là view hoặc bản ghi liên kết, và định nghĩa liên kết hợp lệ. Cách đọc của ta: (1) **một phiên bản Major của công thức CHƯA TỪNG được duyệt tạo một CHG chủ riêng; với công thức đã duyệt, phiên bản gắn vào một thay đổi đã được duyệt sẵn và không tạo CHG thứ hai (xem R6-Q40)** — CHG tạo ra có trạng thái Under Review, risk High, impact area Formula, **chưa triage**, trigger ghi "Formula version F1 -> F2 (Major)"; phiên bản Minor không tạo CHG (câu trả lời chỉ nói Major); (2) CHG đó **không tự là thay đổi baseline đã phát hành**: Quality triage quyết định (chỉ-phát-triển = No material impact hoặc Administrative; baseline phát hành = Material impact), phù hợp "chỉ áp tác động release khi baseline đã phát hành bị ảnh hưởng"; (3) dòng FC là **bí danh** của CHG chủ (`aliasIds`), một liên kết gõ hoặc chọn FC-001 resolve về CHG đó; một dòng FC không có chủ **không tính**; (4) **liên kết hợp lệ** (`utils/changeLinks.ts`): resolve được trong dự án này, có owner; đánh giá liên kết được CHG đang mở hoặc đã Completed (không phải Rejected/Cancelled/Superseded); triển khai cần CHG đã duyệt triển khai và đã triage; đóng cần CHG Completed có final disposition đầy đủ; CHG Completed trong quá khứ vẫn là tham chiếu hợp lệ; Rejected/Cancelled không cấp phép triển khai; "đúng dự án/sản phẩm/phạm vi" ta đọc chỉ là **thuộc dự án này** (không so mã sản phẩm gõ tay, không đánh giá phạm vi); (5) quy tắc này áp ở mọi nơi có liên kết thay đổi: ô liên kết đánh giá (scale-up, tác động, Change Control của Gate 12), Ingredient Substitution Evidence, thay đổi phạm vi yêu cầu (Vòng 5 câu 15), phiên bản Major của công thức đã duyệt, mẫu panel và nhãn đã phát hành; (6) CHG chủ từ phiên bản Major có impact Formula nên **chặn Gate 11 cho tới khi đóng** theo E3(b).

**Đã xây thêm (11/11/2026, cùng ngày):** Formulation Change Register là một **view** của bản ghi CHG chủ — dữ liệu nền (tiêu đề, SKU, người yêu cầu, ngày yêu cầu, giải thích, lý do, người thực hiện, thông báo thị trường, đã đóng chưa) đọc từ CHG và không lưu lần hai trên dòng FC; dòng FC chỉ giữ **lớp phủ**: hành động của từng bộ phận, đăng ký lại ở VN, câu hỏi truyền thông 4 trạng thái, và quyết định + chữ ký của Final Approver (NP). Chữ ký NP **ở lại trên view FC**, đúng như bảng của SME ("preserving the specialist formulation fields and NP approval") — không phải chỗ để hỏi. Dòng FC không có CHG chủ vẫn giữ giá trị đã lưu và không tính; không thêm hay xoá dòng ở sổ FC (tạo thay đổi ở trang Change Control), mỗi thay đổi công thức có đúng một dòng phủ (`syncFormulationOverlay`); phiên bản Minor không tạo CHG nên không ghi dòng FC (trước đây ghi). Cơ chế view là chung (`RegisterConfig.changeView`, `utils/changeViews.ts`); view artwork theo cùng khuôn là cách đọc của ta.

**Đã xây nốt (11/11/2026, cùng ngày):** (1) hai sổ luật **Formula Change Control** và **Artwork Change Control** chỉ liệt kê LOẠI thay đổi; các cột theo-từng-lần (Old/New version, Status, số Change Control) đã bỏ khỏi sổ và thay bằng một cột chỉ đọc "Changes of this type" lấy từ Change Control log (ghép dòng với trigger theo tên đã bỏ dấu câu; dòng không khớp trigger nào hiện dấu gạch, không đoán — hôm nay một dòng artwork, "Released label / market image mismatch", không có trigger trong danh mục); giá trị đã nhập ở các cột cũ vẫn nằm trong dữ liệu, không hiện, không xoá; CHG có thêm `newVersion`; (2) năm cột liên kết gõ tay thành ô chọn **changeRef** (Product Family & Version Register, Development Iteration Log, Released Label Register, Social Media & Marketing Campaign Register, và hai cột mới của Ingredient Substitution Evidence); giá trị mới hoặc đổi phải resolve về CHG của dự án (số FC resolve về bản ghi chủ), giá trị cũ không resolve được giữ nguyên và bị gắn cờ (cảnh báo trên ô chọn và trên trang Change Control, `legacyChangeReferences`); (3) **Ingredient Substitution Evidence** có thêm `linkedIterationId` (trước khoá) và `linkedChangeId` (sau khoá); khi công thức đã từng được duyệt, một dòng mới hoặc đã đổi phải nêu CHG; (4) **Formula version history** liên kết CHG chủ mà phiên bản Major tạo (`formula_versions.linkedChangeId`); (5) **luật nền công thức đã duyệt** (`utils/formulaBaseline.ts`): công thức từng được duyệt (Gate 05 đã passed, hoặc một Backtrack mở lại Gate 05 đã passed) là baseline có kiểm soát — quay lại Gate 05 vẫn không sửa được Formula BOM nếu không có một thay đổi công thức đang mở; (6) cột tính toán (`computed`, ví dụ Overall status) không bao giờ được lưu và không nằm trong nội dung chữ ký.

**Đã xây nốt (12/11/2026):** (1) **đánh giá theo từng lĩnh vực**: mỗi vùng tác động kỹ thuật của một CHG (Formula, Artwork, Packaging, Claims, Safety, Regulatory, Release) cần một đánh giá do người giữ chức năng phụ trách ghi bằng chính mình (`POST …/changes/:id/area-assessments`, `utils/changeAreaAssessments.ts`, cột `areaAssessments`, migration `20261112120000`); CHG không sang trạng thái duyệt triển khai trở đi khi còn vùng chưa đánh giá — phê duyệt thương mại của NP (Final Approver) **không thay thế** vì chỉ người giữ chức năng đó (SW-57, admin không thay) mới ghi được; ánh xạ vùng → chức năng là cách đọc của ta; (2) **luật baseline cho ba loại còn lại** (`utils/controlledBaselines.ts`): rút lại một phê duyệt đã Approved của thị trường cần CHG mở có vùng Regulatory/Launch-impacting cho thị trường đó; sửa một nhãn đã phát hành (`newLabelReleased` = Y, trừ owner/ghi chú) cần CHG mở có vùng Artwork/Packaging; chuyển một claim đã duyệt sang revision mới cần CHG mở có vùng Claims; (3) **mục đích implementation/closure** của luật liên kết đã được dùng ở Ingredient Substitution Evidence (`changeRefPurposeFor`, `changeRefProblem`: dòng Approved/Conditional cần CHG đã duyệt triển khai và đã triage, dòng Complete cần CHG Completed có final disposition; server từ chối giá trị mới không phục vụ được mục đích, ô chọn tắt kèm lý do). Đánh giá theo từng lĩnh vực, luật baseline cho thị trường / nhãn đã phát hành / claim đã duyệt, và việc phê duyệt thương mại của Final Approver không thay các đánh giá kỹ thuật đều **đã xây** (`utils/changeAreaAssessments.ts`, `controlledBaselines.ts`). **Vẫn chưa xây:** nhiệm vụ (task) theo vùng gắn vào CHG chủ ngoài đánh giá; ô chọn ở UI chưa tự báo trước luật baseline (server từ chối kèm lý do).

**Câu hỏi:** (a) phiên bản Minor có cần để lại CHG không (nếu có thì cũng có dòng FC); (b) CHG chủ của Major nên mở với risk High và chưa triage, hay có mặc định khác; (c) đánh giá có được liên kết CHG đã Completed không (ta cho phép); (d) "đúng sản phẩm và phạm vi" có cần so sánh gì ngoài việc thuộc dự án; (e) các trường nền và lớp phủ của sổ FC ta chia như sau: nền = tiêu đề, SKU, người yêu cầu, ngày yêu cầu, giải thích, lý do, người thực hiện, thông báo thị trường và người xác nhận truyền thông, đã đóng chưa; lớp phủ = hành động NPD/Regulatory/Manufacturing/Marketing & Sales, đăng ký lại ở VN, câu hỏi truyền thông 4 trạng thái, quyết định + chữ ký NP — có đúng không; (g) ánh xạ vùng → chức năng đánh giá (Formula→Formulation, Artwork/Packaging→Packaging / Artwork, Claims→Technical Claims hoặc Regulatory Claims, Safety→Safety / Scientific Review, Regulatory→Regulatory, Release→Quality) có đúng không, và đánh giá "Action required" có nên chặn tiếp không; (h) ba luật baseline ở trên (cái gì tính là thay đổi một giấy phép thị trường / nhãn đã phát hành / claim đã duyệt) có đúng không — **(g) và (h) được đưa vào bản gửi như một câu hỏi xác nhận (g) mới**, chưa ai xác nhận ánh xạ vùng → chức năng và ba luật baseline; (f) những thay đổi nào thuộc view công thức (ta lấy: vùng ảnh hưởng Formula / ingredient hoặc Formula version / pH / process, hoặc trigger nhóm Formula).

**Nếu trả lời khác:** `utils/changeLinks.ts`; khối tạo CHG chủ trong `createFormulaVersion` (`projects.service.ts`); cột `masterChangeId` của `formulationChangeRegister` (`config/registers.ts`) [ASSUMPTION: R6-Q17].

#### R6-Q16 · Change Control chạm gate đã pass: các chỗ ta đọc câu trả lời và phần chưa xây (Vòng 5 câu 10) 🟡

**Lộ ra 11/11/2026, khi xây câu 10.** SME chọn đánh giá tác động có kiểm soát rồi mở lại, nhưng không nói ai ghi triage, "giữ readiness" cụ thể là gì với gate đã passed, hay "duyệt triển khai" là thời điểm nào. Cách đọc của ta: (1) **người triage** là người giữ chức năng **Quality / change-control reviewer** của dự án (SW-57: Quality area hay admin không thay thế); "cùng các chức năng kỹ thuật liên quan" ta đọc là được tham vấn chứ không đồng ký; (2) **giữ readiness**: CHG đang chờ triage chặn mọi gate **chưa passed** từ gate bị ảnh hưởng sớm nhất trở đi (mục `change-hold`, không được Proceed with Conditions bỏ qua), còn gate **đã passed giữ nguyên hồ sơ** cho tới khi tác động được xác nhận — không tự mất passed trước khi có đánh giá; phạm vi trước triage là gate của trigger ('ALL' = mọi gate); (3) **Material impact** mở lại **mọi gate trong phạm vi Quality xác nhận đang passed**, thành một sự kiện ghi lại giống Backtrack (mã CHG + lý do + người thực hiện, bản cũ giữ trong lịch sử), các gate sau đó mở theo thứ tự thường; (4) **"duyệt triển khai"** = các trạng thái Approved - Implementation Pending / In Implementation / Verification Pending / Completed: không vào được khi chưa có triage; (5) **No material impact và Administrative correction** không mở lại gì, và "phụ lục có kiểm soát" chính là bản triage đã ghi kèm lý do; (6) **triage đã ghi sửa lại được** bởi cùng người giữ chức năng kèm lý do, bản cũ giữ trong lịch sử (xây 12/11/2026); (7) **Rejected/Cancelled** cần ô xác nhận "không triển khai và không còn tác động tồn dư, hoặc hoàn tác đã được xác minh" thì mới tính là đóng; (8) **nhiều CHG** mỗi cái giữ riêng, triage một cái không giải phóng cái khác; (9) **Gate 11–12**: khi một thay đổi làm gate đã passed mất passed, lịch sử gate ghi "Held by a change" (`gate.held_by_change`, đã xây 12/11/2026). Khối triage nằm ở tab **Assessment** trong ngăn của thay đổi.

**Đã xây thêm (12/11/2026) — cả bốn phần dưới đây đều ĐÃ xây, không còn mục "chưa xây" nào:** (1) **phạm vi theo thị trường ở Gate 10–12**: triage Material có thể nêu các thị trường bị ảnh hưởng (`confirmedMarkets`, migration `20261112100000`); khi có, chỉ các làn ký của những thị trường đó ở các gate theo-thị-trường trong phạm vi bị xoá (chữ ký cũ giữ trong audit `gate.market_lanes_reopened`), thị trường khác giữ nguyên; không nêu thị trường = mở cả gate như trước; (2) **review Gate 12 liên kết**: triage Material có Gate 12 trong phạm vi tạo cho mỗi thị trường (nêu tên, hoặc mọi thị trường đã launch chưa withdrawn) một review `change:<CHG>` kèm version hiện tại (`linkedChangeId`, `formulaVersion`, migration `20261112110000`), không xoá review cũ; (3) **sửa lại triage đã ghi**: cùng người giữ chức năng ghi lại kèm lý do, bản cũ giữ trong audit `change.triage_revised`; gate đã mở lại vì lần trước vẫn mở (không tự phục hồi); (4) **ghi lý do khi gate đã passed mất passed vì một thay đổi**: `gate.held_by_change` (gate nào, CHG nào, đang chờ gì), hiện ở mục "Held by a change" trong lịch sử gate. Cách đọc của ta ở bốn chỗ này cũng là [ASSUMPTION: R6-Q16]: nếu SME muốn khác, sửa `triageChange`, `marketsForLinkedReview` (`utils/postLaunch.ts`) và khối `gate_hold` ở `setChanges`.

**Câu hỏi:** (a) ai là người ghi triage, có cần thêm chữ ký của chức năng kỹ thuật; (b) gate đã passed giữ nguyên hồ sơ trong lúc chờ triage còn gate chưa passed bị giữ — có đúng ý "giữ readiness hiện tại" không; (c) "duyệt triển khai" có đúng là lúc CHG chuyển sang trạng thái Approved - Implementation Pending; (d) ~~triage đã ghi có được sửa lại không~~ — quy tắc phần mềm, đã bỏ khỏi bản gửi; (e) ta đã xây phạm vi theo từng thị trường ở Gate 10–12: có đúng không; (f) review Gate 12 liên kết nên tạo cho thị trường nào nếu triage không nêu (ta lấy: mọi thị trường đã launch và chưa withdrawn); (g) sửa lại triage có cần người khác hay cần lý do riêng không.

**Nếu trả lời khác:** `utils/changeTriage.ts` (`CHANGE_TRIAGE_FUNCTION_KEYS`, `changesHoldingGate`, `CHANGE_STATUSES_NEEDING_TRIAGE`, `suggestedScopeGateIds`); `triageChange` và `reopenGates` (`projects.service.ts`); mục `change-hold` (`gateProgress.ts`); `ChangeTriageBlock.tsx` [ASSUMPTION: R6-Q16].

#### R6-Q15 · Gap được mang bởi Next Action có theo dõi: các chỗ ta đọc câu trả lời (Vòng 5 câu 9) 🟡

**Lộ ra 11/11/2026, khi xây câu 9.** SME chọn Next Action có theo dõi cho mọi gap và liệt kê các trường action giữ, nhưng không nói thế nào là "controlled" tối thiểu, không nói gap "resolved" được ghi ra sao, và không nói ai là "người đủ thẩm quyền chấp nhận rủi ro". Cách đọc của ta: (1) **controlled** = có mô tả, tiêu chí hoàn thành, owner, due date và escalation trigger (priority luôn có mặc định) và không bị Cancelled; liên kết nguồn là chính liên kết từ gap sang action (action phải ở đúng gate của gap), còn bằng chứng và xác minh được ghi lúc đóng nên không cần có sẵn khi liên kết; (2) **action đã Closed vẫn tính** (gap đã được xử lý); (3) **áp cho cả High, Medium và Low** khi mang qua Proceed with Conditions, và cho cả High còn tồn tại dù status đã rời Gap; (4) **"người đủ thẩm quyền chấp nhận rủi ro còn lại"** vẫn là assessor ghi trên đánh giá (như R5-Q16 cũ), chưa có kiểm thẩm quyền theo function; (5) **"không liên quan tiền đề bắt buộc"** do chính readiness list đảm nhiệm — một quy tắc bắt buộc bị vi phạm đã là blocker riêng; (6) **Low/Medium đã giải quyết trước khi ký** cần ghi giải pháp và liên kết bằng chứng (hoặc một action có kiểm soát) và được đóng bằng thao tác Resolve (SW-39, đã xây 11–12/11/2026); (7) **các trường cũ** Required action / Action owner của gap chỉ còn hiển thị như lịch sử, không còn được tính; (8) **finding** (watch-list, safety) vẫn dùng định nghĩa cũ (chỉ cần action thật, không Cancelled), chưa ép đủ trường như gap.

**Câu hỏi:** (a) định nghĩa "controlled" ở (1) có đúng không, đặc biệt escalation trigger và completion criteria là bắt buộc; (b) có nên áp cùng định nghĩa đó cho action của finding (watch-list, safety); (c) ~~gap Low/Medium đã giải quyết trước khi ký có cần bằng chứng bắt buộc không~~ — **đã xây 12/11/2026, không cần hỏi**: câu trả lời đã nói gap Low/Medium đã giải quyết phải ghi giải pháp/bằng chứng (cột `gapResolution` + `gapEvidenceLink`, migration `20261112090000`), không bắt buộc tạo action; (d→(c) trong bản gửi) "người đủ thẩm quyền" chấp nhận rủi ro của gap High là function nào. Ý (c) cũ đã bỏ khỏi bản gửi (đã xây, SW-39).

**Nếu trả lời khác:** `controlledActionGaps` (`utils/controlledActions.ts`); `missingGapControls` (`utils/gapCriticality.ts`); `GapAssessmentBlock.tsx`; các ô mới ở `NextActionsCard.tsx` [ASSUMPTION: R6-Q15].

#### R6-Q14 · Thẩm quyền chấp nhận finding watch-list: các chỗ ta đọc câu trả lời (Vòng 5 câu 8) 🟡

**Lộ ra 11/11/2026, khi xây câu 8.** SME xác nhận thẩm quyền nằm ở người đánh giá đủ thẩm quyền và nêu ba điều: cả hai function liên quan thì lấy cả hai; không function nào thì chuyển triage; admin không thay thế được. Câu trả lời không nói "liên quan" xác định thế nào, "lấy cả hai" ghi ra sao, hay "kết luận riêng" cho Further information là gì. Cách đọc của ta: (1) **function liên quan** = status nêu tên function nào thì function đó (ưu tiên), nếu không thì cột Owner của hàng nêu Safety và/hoặc Regulatory; (2) **lấy cả hai** = hàng có **hai reviewer**: Reviewer (người được chọn) và Second reviewer (người của function còn lại tự ghi tên mình — không ai ghi hộ); hai người cùng phải phủ đủ cả hai function; thiếu người thứ hai là thiếu hồ sơ ở Gate 4; (3) **triage** = không ai được chọn làm Reviewer và không ai làm sạch/đóng/chấp nhận được, cho đến khi status của hàng nêu một function; (4) **các hành vi cần thẩm quyền:** đánh giá Non-critical, đánh giá Not a true match (đóng), tick "safe to carry", và chọn phân loại "No issue identified" / "Considered — not selected" trên một hàng **có match với công thức**; các hành vi nâng finding lên (Critical) hay xin thêm thông tin không cần thẩm quyền, vì thắt chặt không phải làm sạch; (5) **"kết luận riêng" cho Further information required** = một ô tick "Safe to carry" do reviewer đủ thẩm quyền ghi, cộng hành động liên kết; không có ô tick thì hàng chặn cả Proceed with Conditions; (6) **ai ghi hành vi:** một trong hai reviewer nêu trên hàng và có đúng thẩm quyền; admin chỉ ghi được nếu bản thân cũng giữ role có thẩm quyền đó; (7) "nhập nháp có thể uỷ quyền" = ai cũng nhập được các ô thông tin, chỉ các hành vi ở (4) bị giới hạn.

**Câu hỏi:** (a) "lấy cả hai" có đúng là hai reviewer, mỗi function một người, hay một người giữ cả hai thẩm quyền cũng đủ; (b) danh sách hành vi ở (4) có đúng không, đặc biệt: phân loại làm sạch chỉ áp cho hàng có match; (c) Critical có thật sự ai cũng được ghi không; (d) khi status nêu một function nhưng Owner nêu function kia, có cần cả hai không.

**Nếu trả lời khác:** `watchlistRequiredAuthority`, `watchlistNeedsTriage`, `newlyAcceptingActRows`, `newlyNamedReviewerRows` (`utils/watchlistReview.ts`); cột `secondReviewer` / `carriedConclusion` (`config/registers.ts`); khối kiểm trong `setRegisterRows` (`projects.service.ts`); `canAcceptWatchlistFinding` (`permissions.service.ts`); `RowDetail` trong `WatchlistRegister.tsx` [ASSUMPTION: R6-Q14].

#### R6-Q13 · Đánh giá scale-up theo vùng: các chỗ ta đọc câu trả lời (Vòng 5 câu 7) 🟡

**Lộ ra 11/11/2026, khi xây câu 7.** SME trả lời rõ (a)–(c) nhưng để ngỏ vài chi tiết. Cách đọc của ta: (1) **nhóm hiển thị:** quy trình/địa điểm/quy mô = Manufacturing site, Equipment type or scale, Batch size, Order of addition, Mixing speed or time, Homogenisation, Heating or cooling profile, Maximum temperature, Hold time, Pre-processing or ingredient hydration, Transfer method, Filling method, Packaging/filling interface; công thức/nguyên liệu = Formula composition, Active or preservative concentration, Water quality or process-water source, Process aid; rủi ro hiệu năng khác = vùng mở cuối cùng (`SCALE_UP_AREA_GROUPS`); (2) **"trước/sau khoá công thức":** người đánh giá tự nói thay đổi xảy ra trước hay sau khoá công thức (không suy từ ngày); sau khoá thì bắt buộc liên kết bản ghi Change Control đã có, trước khoá thì có ô iteration không bắt buộc; (3) **reformulation thường** bật đánh giá bắt buộc (cần ít nhất mục "no affected area" đã rà soát), vì câu trả lời nói vẫn cần "documented risk screen"; (4) **một "No" trên công thức mới là một waiver:** mỗi mục trả lời No trên dự án có "New development" cần lý do tương đương quy trình đã đạt, link xác minh và ba xác nhận Quality, Manufacturing, R&I (mỗi xác nhận do người giữ function đó trên dự án ghi bằng chính mình); điều này chặn Gate 9 chứ không chặn lưu, vì ba người xác nhận lần lượt; (5) "Any Yes requires the specified verification" = ô "pilot hoặc xác minh cần có" bắt buộc khi Yes; (6) mục "no affected area" luôn trả lời No, kèm lý do, người đánh giá và ngày; (7) dự án cũ có một câu trả lời đơn được chuyển thành một mục ở vùng mở cuối cùng, với phần mô tả cũ.

**Câu hỏi:** (a) việc xếp 18 vùng vào ba nhóm có đúng không; (b) có nên suy "trước/sau khoá công thức" từ dữ liệu (Gate 5 đã qua lúc ghi nhận) thay vì để người đánh giá nói; (c) reformulation thường có cần đủ như New development (waiver ba bên khi No) hay nhẹ hơn; (d) một waiver cho từng mục hay một waiver cho cả đánh giá; (e) ba người xác nhận waiver có phải ba người khác nhau không.

**Nếu trả lời khác:** `SCALE_UP_AREA_GROUPS` (`config/assessments.ts`); `scaleUpAssessmentProblems`, `SCALE_UP_WAIVER_ROLES`, `scaleUpListState` (`utils/scaleUpAssessments.ts`); trigger `scaleUpRiskIdentified` (`gateProgress.ts`); `setScaleUpAssessments` (`projects.service.ts`) [ASSUMPTION: R6-Q13].

#### R6-Q12 · Thay đổi Claims Library: các chỗ ta đọc câu trả lời về "critical" và CHG (Vòng 5 câu 6) 🟡

**Lộ ra 11/11/2026, khi xây câu 6.** SME trả lời rõ (a)–(c) nhưng để ngỏ vài chi tiết. Cách đọc của ta: (1) **một Critical ở mức đề xuất chưa giữ gì cho tới khi được xác nhận** — "Criticality is confirmed by the relevant qualified function(s)"; ngoại lệ là cờ khẩn cấp ("an urgent safety or mandatory restriction must trigger an immediate hold"); trước đây người sửa tự đánh dấu và giữ ngay, nên các tín hiệu Critical đã có được chuyển thành khẩn cấp để không dỡ hold nào; (2) **"function có chuyên môn liên quan"** là một trong các function ghi trên đánh giá của dự án đó (Claims: Technical, Regulatory, Quality; thêm Safety nếu có cờ an toàn); một người giữ function trên dự án xác nhận là đủ — không đòi tất cả; (3) **"chuyển cấp"** hiện là: đánh giá gắn thêm Safety, Regulatory, Quality, thẻ hiện "escalated", và người giữ các function thấy việc đang chờ — chưa có thông báo ra ngoài ứng dụng (email); (4) **"vấn đề an toàn"** là cờ do người sửa tích; (5) **ảnh hưởng nào buộc CHG:** bốn ảnh hưởng SME liệt kê (wording đã duyệt/phát hành, artwork, PIF, dùng được phép ở thị trường) — bất kỳ ảnh hưởng nào cũng buộc kết luận "Impact on this project" kèm CHG; chọn "không gì cả" thì kết luận "No impact" kèm lý do; (6) mỗi function trong ba function Claims ghi kết luận riêng và đánh giá chỉ xong khi cả ba xong (Quality "cùng quyết định" nên cũng là một người ghi); (7) liên kết mới tới wording Withdrawn bị chặn, liên kết đã có thì giữ và claim quay lại review.

**Câu hỏi:** (a) một Critical đề xuất có nên chưa giữ gì cho tới khi được xác nhận không; (b) một function xác nhận là đủ, hay cần Regulatory và Technical cùng xác nhận; (c) "chuyển cấp" cần gì ngoài việc hiện trên màn hình — thông báo tới ai, bằng kênh nào; (d) bốn ảnh hưởng buộc CHG có đủ không; (e) Quality có phải ghi một kết luận riêng hay chỉ điều phối.

**Nếu trả lời khác:** `impactIsHolding`, `impactFunctionsFor`, `IMPACT_FUNCTIONS`, `impactConclusionProblem` (`utils/impactAssessments.ts`); `confirmImpactCriticality` và `raiseReferenceSignal` (`projects.service.ts`); `ListChangeSignal.tsx` [ASSUMPTION: R6-Q12].

#### R6-Q11 · Supersession theo thị trường: các chỗ ta đọc câu trả lời (Vòng 5 câu 5) 🟡

**Lộ ra 11/11/2026, khi xây câu 5.** SME trả lời rõ (a)–(e) nhưng để ngỏ vài chi tiết. Cách đọc của ta: (1) **dữ kiện nào thuộc function nào:** câu nói "R&I; for formula identity, Quality/Manufacturing for batch and last-release facts, Regulatory for PIF/notification/labelling obligations, Supply Chain for stock disposition, Sales/Marketing for market communications" được ta ghép: bản thay thế → R&I; ngày hiệu lực chuyển đổi → Quality; ngày release cuối và xác nhận không còn lô → Quality hoặc Manufacturing (người giữ một trong hai); thông báo cơ quan quản lý, artwork và danh sách thành phần, PIF → Regulatory; tồn kho → Supply Chain; truyền thông Sales & Marketing và nhà phân phối → Sales/Marketing (`SUPERSESSION_FACTS`); (2) **"authorised final approver"** là người có capability Final Approver (`formulation-change|approve-commercial`, người đã duyệt thương mại cho thay đổi công thức), admin vẫn giữ toàn quyền; (3) **"ngày triển khai khác trong kế hoạch CHG"** = ngày hiệu lực chuyển đổi mà người ghi; ta coi việc ghi ngày là đã duyệt và bắt đầu chuyển đổi thị trường đó ngay khi ghi, **không so với ngày hôm nay** (Minor cũng chỉ bắt đầu khi có ngày này); (4) **trạng thái chung của phiên bản:** Superseded khi mọi thị trường đã Superseded; Active nếu còn thị trường nào Active; còn lại là Transition in Progress; (5) **bản sửa tài liệu:** ô "Documentation-only correction" do người tạo phiên bản tự chọn (chỉ với Minor, bắt buộc có lý do) và phiên bản bị sửa được Superseded ngay, không qua chuyển đổi; (6) **mốc review "sớm" của bản đổi đáng kể:** chỉ bản **Major** launch sau lần launch đầu của thị trường, với mốc 3 tháng (và 1 tháng nếu giám sát tăng cường), tính từ ngày launch của bản đó; không có mốc 12 tháng/hằng năm riêng vì lịch thị trường vẫn chạy; (7) review chung cho cả hai phiên bản: mỗi mốc là một bản ghi riêng, chưa có cách một bản ghi bao hai mốc.

**Câu hỏi:** (a) ghép dữ kiện–function ở (1) có đúng không (đặc biệt "ngày hiệu lực chuyển đổi" thuộc ai); (b) "authorised final approver" là ai trong công ty; (c) một ngày hiệu lực đã ghi có đủ để bắt đầu chuyển đổi, hay phải chờ tới ngày đó; (d) mốc review sớm của bản Major gồm những mốc nào; (e) một review có được ghi chung cho cả hai phiên bản không và cách ghi.

**Nếu trả lời khác:** `SUPERSESSION_FACTS`, `SUPERSESSION_FINAL_CAPABILITY`, `transitionStartedIn`, `derivedVersionState` (`utils/formulaLifecycle.ts`); `versionEarlyMilestones` (`utils/postLaunch.ts`); `createFormulaVersion` (`projects.service.ts`) [ASSUMPTION: R6-Q11].

#### R6-Q10 · Watch-list: cách ta đọc "cơ sở khớp", "phiên bản danh sách" và việc đánh giá lại (Vòng 5 câu 4) 🟡

**Lộ ra 11/11/2026, khi xây câu 4.** SME nói giữ cơ sở khớp và phiên bản công thức/danh sách, và đánh dấu kết luận cũ để đánh giá lại "where its basis changes", nhưng không nói thế nào là cơ sở thay đổi. Cách đọc của ta: (1) **cơ sở khớp là tập các nguyên liệu khớp** — mỗi dòng "CAS … / name "…" — tên nguyên liệu" — **không** gồm % hay thứ tự dòng, nên một lần tinh chỉnh % trước khi khóa công thức không mở lại gì (đúng câu "ordinary pre-lock trial refinement can update the screen without reopening every earlier gate"), còn thêm một nguyên liệu mới khớp hoặc bớt một nguyên liệu khớp thì đổi cơ sở; (2) **phiên bản danh sách**: hai danh sách vẫn là bảng dựng sẵn (F3, chưa có dữ liệu thật) nên ta ghi một nhãn `WATCH_LIST_VERSION` (`utils/ingredientWatch.ts`), đổi tay mỗi khi nhóm, từ khoá hay số CAS đổi; (3) **cờ xoá khi reviewer ghi lại ngày review** (hoặc đổi classification) — không tự xoá, vì đó là hành động đánh giá lại; (4) **dòng lỗi thời chặn Gate 4** (nên một Gate 4 đã pass mở lại tự động, vì `isGatePassed` đọc thẳng readiness) và Gate 7; đó là cách ta đọc "must reopen its affected review", không phải một lệnh Backtrack tự động; (5) kết luận cũ lưu trước khi có tính năng này không có cơ sở ghi kèm nên không bị coi là lỗi thời cho tới khi được lưu lại một lần.

**Câu hỏi:** (a) "cơ sở khớp" tính theo tập nguyên liệu khớp, bỏ qua % và thứ tự, có đúng không; (b) "phiên bản danh sách" nên là gì khi Regulatory/Safety đã có bộ danh sách kiểm soát (F3); (c) đánh giá lại xong là ghi lại ngày review có đủ không; (d) việc "mở lại phần đánh giá bị ảnh hưởng" là mở lại **dòng đó** (và vì thế gate đang chặn tới khi xong) hay phải **Backtrack gate** một cách rõ ràng.

**Nếu trả lời khác:** `watchlistMatchLines`, `WATCH_LIST_VERSION` (`utils/ingredientWatch.ts`); `watchlistConclusionStale`, `snapshotWatchlistBasis` (`utils/registerDerived.ts`); `watchlistDispositioned` (`gateProgress.ts`) và hai điều kiện `reassessmentNeeded` ở `sg07-prohibited-closed`, `sg07-maternal-caution` (`config/gateReadiness.ts`) [ASSUMPTION: R6-Q10].

#### R5-Q11 · Câu trả lời "có cần Change Control không" ghi một lần cho dự án hay từng phát hiện ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 2) và đã xây 10/11/2026.** (a) Đúng, mỗi phát hiện riêng biệt một đánh giá, gắn với chu kỳ review và thị trường; bản ghi CHG đang mở không miễn đánh giá phát hiện mới. (b) Định nghĩa phát hiện: sáu loại. (c) Các trường, và Yes/No/Pending đều phải có reviewer, ngày, lý do. Phần chi tiết còn hỏi: R6-Q7. Phần "thị trường không liên quan được tiếp tục" đã xây 11/11/2026 — xem R6-Q8.

**Cập nhật 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** phần đã quyết là SW-51: một lần rà soát không thấy gì ghi bằng một mục trả lời "No" kèm lý do (câu 2(c) của bản nháp đã gỡ). Còn hỏi SME: định nghĩa "phát hiện" và các trường của mục. Câu hỏi còn lại như bên dưới.

**Đã build 24/08/2026** cùng nhóm 1. Câu 8 yêu cầu một bước đánh giá tường minh — *"Change Control required? → Yes / No / Pending assessment"* kèm reviewer · ngày · lý do · Change Control ID liên kết (khi Yes) · evidence link — và **"Pending assessment must block closure of the post-market finding"**.

**Cập nhật 13/10/2026 — đã ĐỔI sang từng phát hiện, theo chủ dự án.** Lập luận của chủ dự án: đáp án viết *"the post-market finding"* ở số ít và **không** nói mỗi dự án chỉ có một; khi SME không nói rõ độ mịn thì mặc định là mịn hơn (nhiều mục), vì một ô cho cả dự án làm mất thông tin — nhất là ở Gate 12, vốn kéo dài nhiều năm và chạy theo từng thị trường (Q13/Q14). Cách làm trước đó (một đáp án cấp dự án, ghi ở 24/08) là suy đoán chọn cách rẻ nhất vì app chưa có bản ghi "phát hiện".

**Đang chạy:**
- Khối ở Gate 12 là **danh sách** `ProjectData.changeControlAssessments` (bảng `change_control_assessments`, `PUT /projects/:id/change-control-assessments` thay cả danh sách; mỗi lần lưu ghi audit nêu cái thêm, đổi, xóa). Mỗi mục: **Linked Change Control record (trường đầu tiên; chọn bản ghi thì Answer tự thành Yes)** · Answer (Yes/No/Pending assessment) · Reviewer · Review date · Rationale · Evidence link, đúng danh sách SME; cộng hai trường **của mình thêm**: **Finding** (bắt buộc — để biết mục nói về phát hiện nào) và **Market** (tùy chọn, vì Gate 12 chạy theo từng thị trường).
- Luật của SME áp cho từng mục: Yes cần bản ghi liên kết hợp lệ của dự án; No cần reviewer và lý do; Pending (và để trống) chặn Gate 12. Một hàm dùng chung (`changeControlAssessmentProblems`) quyết định mục sai ở đâu, đọc bởi cả màn hình và API. Reviewer mới/đổi phải là người đang lưu (C6). Gate 12 đã passed thì khóa (C9).
- **Trigger `openChangeControl`:** mục Pending/trống nào cũng chặn và **thắng** mọi thứ khác (không để một bản ghi đang mở của phát hiện KHÁC gỡ chặn cho một phát hiện chưa đánh giá); sau đó bản ghi đang mở hoặc một Yes thì áp dụng; **danh sách rỗng vẫn chặn** — một kỳ review không có phát hiện nào cần Change Control phải ghi MỘT mục trả lời No kèm lý do (chủ dự án chọn, 13/10/2026), để "chưa ai xem" khác "xem rồi, không có gì".
- Migration `20261013140000_change_control_assessment_list` chuyển đáp án cấp dự án cũ thành một mục (finding = "Post-market review (carried over from the project-level answer)") rồi mới bỏ 6 cột.

**Còn mở, đưa SME (câu 2 bản nháp):** (1) cách đọc theo từng phát hiện có đúng không; (2) **cái gì tạo thành một "phát hiện"** và nó phát sinh ở đâu trong quy trình của họ (mình chỉ cho nhập mô tả tự do); (3) hai trường Finding và Market có đủ để phân biệt các mục không.

**Nếu trả lời khác:** `utils/changeControlAssessments.ts` (luật từng mục), nhánh `openChangeControl` trong `evaluateTrigger()` (`utils/gateProgress.ts`), `ChangeControlAssessments.tsx`, `ProjectsService.setChangeControlAssessments`.

#### R5-Q12 · Một safety finding `Superseded` có cần kết luận + bằng chứng như `Closed` không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 3) và đã xây 11/11/2026 — phần dưới là lịch sử.** (a) Liên kết đánh giá thay thế, chuyển tiếp các mối nguy và action chưa giải quyết **mà không nhân đôi gói đóng**. (b) Bắt buộc: Finding ID thay thế hợp lệ · lý do/kết luận của Safety reviewer · **ngày supersession** (không ghi "đóng mối nguy" giả) · link tới đánh giá/bằng chứng thay thế · xác nhận từng action còn tồn là **chuyển / giữ lại / huỷ hợp lệ** · ai cho phép và ai xác minh. Gate readiness đi theo finding thay thế và các action giữ lại; finding thay thế đang mở High/Critical vẫn giữ block của nó; chặn chuỗi vòng; **giữ cả hai bản ghi**. **Đã xây:** sáu thứ của câu 33(e) giờ chỉ hỏi finding `Closed`; finding `Superseded` High/Critical có bản ghi riêng — cột `supersessionDate`, `supersessionLink`, `supersessionActions`, `supersessionAuthorisedBy`, `supersessionVerifiedBy` cùng `safetyReviewerConclusion` làm lý do (`config/registers.ts`, `supersessionRecordIncomplete` trong `utils/safetyFindings.ts`). Con trỏ `supersededBy` vẫn bắt buộc cho mọi mức severity; chuỗi vòng chặn Gate 7 (`inSupersessionCycle`); `findingRemovalBlockedReason` + `droppedSupersessionRecords` chặn xoá cả finding bị thay lẫn finding thay thế (nút xoá và API `setRegisterRows`). Phần SME không nói rõ là cách đọc của ta → **R6-Q9**. `npm run verify:safety-closure` có 40+ ca.

**Đã build 24/08/2026** cùng nhóm 2. Câu 33(b) cấp bộ trạng thái mới cho safety finding: Open · Under Review · Action Pending · Verification Pending · Closed · **Superseded**. Câu 33(e) nói riêng về việc *đóng*: *"Closing a High or Critical finding requires: Safety reviewer conclusion · Evidence link · Linked action completed · Verification · Verifier · Closure date."*

**Chỗ không có đáp án:** `Superseded` không phải `Closed`. Một finding bị thay thế bởi đánh giá sau về cùng mối nguy — bằng chứng của nó nằm ở *finding thay thế*, không phải ở chính nó. Nên câu 33(e) có áp cho `Superseded` hay không thì đáp án không nói.

**Cập nhật 13/10/2026:** ba thứ còn thiếu của câu 33(e) — **Verification · Verifier · Closure date** — đã có cột (`verification`, `verifier` tự xác nhận bằng người đang đăng nhập, `closureDate`), nên luật giờ kiểm đủ **sáu** thứ, cho cả `Closed` lẫn `Superseded` ở finding High/Critical. Đây là lời SME (33(e)) chứ không phải suy đoán; riêng việc áp cho `Superseded` vẫn là của mình (câu hỏi này). Dữ liệu cũ: các dòng High/Critical đã đóng trước đây sẽ chặn Gate 7 cho tới khi điền đủ ba cột mới (đúng ý SME, không có gì để chuyển).

**Cập nhật 13/10/2026 (chủ dự án):** một finding `Superseded` **bắt buộc trỏ tới finding thay thế** — cột `supersededBy` (`rowRef` vào `findingId` của chính sổ này, `requiredWhen` status = Superseded), thêm cột `findingId`. Không chọn được `Superseded` khi chưa có finding nào khác có Finding ID (`canChooseSuperseded`, đọc dữ liệu đã lưu, cùng nguồn với bộ chọn); trỏ vào chính nó hoặc vào thứ không tồn tại thì Gate 7 vẫn chặn (`supersededWithoutReplacement`, mọi mức severity). Phần còn mở cho SME: khi đã có con trỏ thì còn cần bao nhiêu trong sáu thứ.

**Đã làm — hướng an toàn:** áp cùng yêu cầu. Một finding High/Critical **không** được trở thành qua-được-gate chỉ nhờ bị đánh dấu Superseded; và nếu nó thật sự đã bị thay thế thì viết điều đó vào ô kết luận là một câu, không phải một gánh nặng.

**Cái mất khi làm vậy:** một dòng Superseded để trống ô kết luận sẽ **chặn Gate 7 vô hạn** cho tới khi có người điền. Với một finding đã bị thay thế, đòi "evidence link" nghe hơi lạ.

**Câu hỏi:** một safety finding ở trạng thái `Superseded` có phải ghi kết luận và bằng chứng như khi `Closed` không? Nếu không, thì cái gì thay thế — có cần trỏ tới finding đã thay nó không (kiểu "superseded by finding X")?

**Nếu trả lời khác:** `closedWithoutEvidence` và `RESOLUTION_CLOSED_STATES` trong `packages/shared/src/utils/safetyFindings.ts` + `config/registers.ts`.

#### ✅ R5-Q13 · ĐÃ QUYẾT 14/10/2026 — Stop là trạng thái cuối của dự án (quy tắc phần mềm SW-31, không hỏi SME). Câu 3 nói "Hold, Backtrack **hoặc Reject/Stop**" — app không có quyết định Reject/Stop 🔴

**Đã build 24/08/2026** cùng nhóm 2. Câu 3 nói một gap **Critical** *"must result in **Hold, Backtrack or Reject/Stop**"*.

**Chỗ không khớp:** dropdown `Gate decision` của app có 5 giá trị — `Proceed` · `Proceed with Conditions` · `Hold` · `Backtrack` · `N/A` — **không có `Reject/Stop`**. Danh sách đó chép nguyên văn từ workbook, và workbook là nguồn thẩm quyền của nó.

**Đã làm:** chặn cả hai quyết định Proceed và chỉ đề xuất `Hold` hoặc `Backtrack`. Hai trong ba lối ra câu 3 nêu đều tồn tại, nên luật vẫn thi hành được — chỉ là lối thứ ba không có.

**Vì sao không tự thêm:** thêm một giá trị vào dropdown mà workbook không có là đúng loại việc file này tồn tại để không làm. `Reject/Stop` cũng khác `Hold` về nghĩa nghiệp vụ — Hold là tạm dừng, Reject/Stop là kết thúc dự án — nên nó có thể kéo theo cả một trạng thái dự án (`archived`? một trạng thái mới?), không chỉ một option.

**Câu hỏi:** `Reject/Stop` có phải một quyết định gate thứ sáu cần thêm vào dropdown không? Nếu có, nó khác `Hold` ở chỗ nào về hệ quả — dự án có bị đóng/lưu trữ luôn không, hay chỉ là một nhãn khác? Nếu không cần thêm, thì `Hold` và `Backtrack` có đủ cho một gap Critical không?

**Đã quyết (14/10/2026, chủ dự án):** Reject/Stop không vào dropdown; nó là một trạng thái cuối cùng của dự án, chỉ Lead hoặc admin bấm, chỉ khi có gap Critical, kèm comment bắt buộc và lý do hệ thống tự ghi. Chi tiết ở SW-31 trong `Software_Rules.md`.

**(Cũ) Nếu trả lời khác:** `GATE_DECISIONS` trong `packages/shared/src/config/gates.ts` và `GateDecision` trong `types/index.ts`; các mảng `allowed` trong `packages/shared/src/utils/gapCriticality.ts`.

#### ✅ R5-Q14 · ĐÃ QUYẾT 14/10/2026 — trạng thái hoặc cột Owner của dòng quyết định (quy tắc SW-32, không hỏi SME). "Safety **hoặc** Regulatory authority" — bên nào cho finding nào

**Đã build 24/08/2026** cùng nhóm 2. Câu 32(c) nói việc ghi Proceed with Conditions có thể là authorised acceptance của một watch-list finding bị flag, *"không cần một bước acknowledgement trùng lặp riêng"* — nhưng một trong bốn điều kiện là **"the gate approver has the required Safety or Regulatory authority"**.

**Đã làm:** hai capability riêng (`watchlist-finding|accept-safety` và `|accept-regulatory`), và **một trong hai là đủ**. Seed gán theo đúng tên chức năng đáp án nêu: Safety Reviewer và Regulatory Reviewer.

**Chỗ không có đáp án:** chữ *"required"* hàm ý **có một bên đúng cho từng finding**, chứ không phải bên nào cũng được. Nhưng app thường không biết bên nào:

| Status bị flag | Bên nào là "required"? |
|---|---|
| `Needs Safety Review` | rõ — Safety |
| `Needs Regulatory Review` | rõ — Regulatory |
| `REVIEW - possible formula match` | **không rõ** — đây là kết quả máy so watch-list tự sinh, không ai escalate, nên không có chức năng nào được nêu tên |

Nếu siết thành "phải đúng bên" thì với dòng thứ ba không biết đòi bên nào; nếu để "một trong hai" thì một finding `Needs Safety Review` có thể được người chỉ có quyền Regulatory gánh qua — lỏng hơn chữ *"required"*.

**Câu hỏi:** với một dòng bị flag bởi phép so tự động (`REVIEW - possible formula match`), thẩm quyền nào là bắt buộc — Safety, Regulatory, hay bên nào cũng được? Và với `Needs Safety Review` / `Needs Regulatory Review`, có phải siết đúng bên tương ứng không?

**Nếu trả lời khác:** `canAcceptWatchlistFinding` trong `apps/api/src/rbac/permissions.service.ts` và `apps/web/src/utils/permissions.ts` (đổi từ OR sang chọn theo `productStatus` của dòng); `assertCanCarryConditions` trong `projects.service.ts` phải nhận từng dòng thay vì chỉ số lượng.

#### R5-Q15 · Dữ liệu tham chiếu cấp công ty — ai *thấy* trang, và ai *sửa* được 🔴

**Đã build 24/08/2026** cùng nhóm 4a/4b. Câu 4 nói *"Regulatory maintains a configurable market profile"*, câu 17 nói overlay nguyên liệu do *"authorised Technical, Safety and Regulatory users"* kiểm soát, câu 28 nói Claims Library cần **Technical VÀ Regulatory cùng duyệt**. Cả ba đều nói **ai được sửa**.

**Cái không đáp án nào nói:** ai được **thấy** trang quản trị các danh sách đó. Trong app hiện tại, link sidebar chỉ có một cờ `adminOnly`, và menu admin (`Users & Roles`) chỉ hiện với System Administrator.

**Đã làm — và nó lệch:** link `Market profiles` để `adminOnly`, còn nút Save khoá theo capability thật (`reference:market-profile|edit`, seed cho Regulatory). Hệ quả: **admin thấy link nhưng không phải người bảo trì dữ liệu; Regulatory là người bảo trì nhưng không thấy link** — phải vào qua ô tìm kiếm hoặc URL trực tiếp.

Ba cách sửa, ba mức việc:

1. **Cho link hiện với bất kỳ ai giữ capability sửa** — đúng nhất về nghĩa, nhưng `GlobalNavEntry` hiện chỉ có `adminOnly` (boolean), phải đổi thành một điều kiện đọc lưới quyền.
2. **Tách một nhóm sidebar riêng** ("Reference data") hiện với người giữ bất kỳ capability `reference:*|edit` nào — gọn hơn nếu cả ba dataset đều vào đó.
3. **Để nguyên admin-only** và coi Regulatory sửa qua link admin gửi cho họ — rẻ nhất, nhưng biến một quy trình thường xuyên thành thao tác cần người khác dẫn đường.

**Câu hỏi:** ai nên **thấy** các trang dữ liệu tham chiếu cấp công ty — chỉ admin, hay bất kỳ ai có quyền sửa dataset đó? Và ba dataset (market profile · raw material risk overlay · Claims Library) nên nằm chung một mục sidebar hay tách riêng?

**Nếu trả lời khác:** `GLOBAL_NAV` trong `apps/web/src/config/globalNav.tsx` (cờ `adminOnly` phải thành điều kiện đọc `permissionGrid`), và `globalNavFor()` cùng file.

#### R5-Q16 · Gap High — "a controlled action **and due date**": controlled nghĩa là gì, và due date ghi ở đâu ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 9) và đã xây 11/11/2026 — phần dưới là lịch sử.** Chọn phương án (a), mở rộng: dùng Next Action có theo dõi cho **mọi** gap còn tồn tại khi gate đi tiếp (High, Medium, Low) và cho mọi yêu cầu Should/Could bị hoãn; gap Critical chặn tiến trình; gap Low/Medium đã giải quyết trước khi ký cần ghi giải pháp/bằng chứng, không bắt buộc tạo action chỉ để đóng ngay. Action giữ: ID duy nhất, liên kết nguồn gap/finding/yêu cầu, mô tả và tiêu chí hoàn thành, owner chịu trách nhiệm, due date, priority, escalation trigger, status, bằng chứng và thông tin đóng/xác minh. Gap hiển thị owner/ngày từ action đã liên kết, không lưu bản sao cạnh tranh. Gap High còn cần người đủ thẩm quyền chấp nhận rủi ro còn lại và không được liên quan tiền đề bắt buộc về an toàn/quy định/phát hành. Ngày nằm trong văn bản tự do là không đủ. **Đã xây:** cột `gapLinkedNextActionId` trên `gate_records`; `next_actions` thêm `completionCriteria`, `escalationTrigger`, `evidenceLink` (migration `20261111160000`); `controlledActionGaps` (`utils/controlledActions.ts`); `gapBlocksDecision(gate, decision, nextActions)` đòi action liên kết thuộc đúng gate, chưa Cancelled, đủ mô tả/tiêu chí/owner/ngày/escalation; ô Required action / Action owner cũ chỉ còn hiển thị như lịch sử; khối Gap assessment có ô chọn Next Action. **Chưa xây ở câu này:** liên kết action cho yêu cầu Should/Could bị hoãn (thuộc câu 15 Vòng 5, cùng câu trả lời). Chỗ ta đọc không chắc → **R6-Q15**. `npm run verify:gap-controls`. Phần dưới là lịch sử.

**Do chủ dự án phát hiện 25/08/2026**, khi thử đúng luồng: đặt Gate 01 `Gap`, chấm `High`, chọn `Proceed with Conditions` — Save khoá kèm câu `Record "Hold" or "Backtrack" instead`. Chặn thì đúng (ba ô control còn trống), nhưng **câu hướng dẫn sai**: nó bảo từ bỏ PwC, trong khi câu 3 nói High *được* mang qua PwC — chỉ là chưa, cho tới khi ghi đủ control. Đã sửa: `GapVerdict` giờ có `missing` tách khỏi `allowed`, nên thông báo nói *"Record a required action, an action owner, the assessor … or choose Hold / Backtrack instead"* và chỉ liệt kê ô **thật sự** còn trống. Đó là bug hiển thị, không phải câu hỏi.

**Câu hỏi thật lộ ra từ đó, hai vế của cùng một câu.** Điều kiện thứ 3 của câu 3 nguyên văn: *"A controlled action **and due date** are recorded."*

1. **"Controlled action" nghĩa là gì ở đây?** Câu 33(c) — cùng vòng, cùng người trả lời — định nghĩa rõ: *"A controlled Next Action is required… Free text may describe the action but must not replace the controlled action record."* Nhưng câu 3 lại liệt kê `Required action` và `Action owner` như **hai trường thường** trong danh sách 8 trường của gap, tức đọc như bản tự-chứa. Hai cách đọc cần hai kiểu dữ liệu khác nhau:
   - **(a) Next Action có kiểm soát** — thêm cột `linkedNextActionId` kiểu `nextActionRef`, đúng như đã làm cho safety finding ở câu 33(c). Due date đến kèm luôn vì Next Action vốn có. Khi đó `gapActionOwner` thành dư.
   - **(b) Trường tự-chứa trên gap** — giữ `gapRequiredAction` + `gapActionOwner`, và thêm **cột thứ 9** cho due date.
2. **Due date ghi ở đâu?** Danh sách 8 trường của chính câu 3 **không có** ô ngày cho action, nên vế "and due date" hôm nay **không được thực thi** — nửa điều kiện. Không đoán: đang thực thi phần có thật và **nói ra trên màn hình** phần chưa có (dòng cảnh báo dưới ô Criticality bảo tạm ghi ngày vào chính nội dung action).

**Vì sao không tự chọn:** hai cách đọc đổi cả data model và cả bề mặt nhập liệu, mà bên nào cũng có căn cứ trong đúng vòng trả lời này. Chọn sai thì phải migrate một cột đã có dữ liệu thật của gap.

**Câu hỏi:** với một gap High, "controlled action" có nghĩa là một **Next Action có kiểm soát** như câu 33(c) đã định nghĩa, hay là hai trường Required action / Action owner ngay trên gap? Và due date của action đó ghi vào đâu?

**Vế phụ, cùng chỗ:** điều kiện thứ 2 — *"the relevant authorised function accepts the risk"* — hôm nay chỉ được thay thế bằng "có tên assessor", vì việc kiểm **thẩm quyền** cần bảng chữ ký per-gate của câu 29 (nhóm 3) mới có nghĩa. Nếu (a) hoặc (b) được chốt trước nhóm 3, vế này vẫn là proxy.

**Nếu trả lời khác:** `HIGH_GAP_CONTROLS` + `missingHighGapControls()` trong `packages/shared/src/utils/gapCriticality.ts` · danh sách trường `gap*` trong `packages/shared/src/types/index.ts` và `GATE_RECORD_FIELDS`/`GATE_FIELD_LABELS` · `GAP_ASSESSMENT_FIELDS` trong `apps/api/src/projects/projects.service.ts` · `apps/web/src/components/GapAssessmentBlock.tsx` · và một migration trên `gate_records`.

#### ✅ R5-Q17 · Change Control: trigger có nên giới hạn theo gate dự án đã pass không — ĐÃ QUYẾT 13/10/2026 (quy tắc phần mềm SW-30, không hỏi SME)

**Chủ dự án quyết (13/10/2026):** đây là logic của phần mềm, không phải quy tắc mỹ phẩm, nên dev quyết và không đưa vào Round 5. Đã build thành **SW-30** (`Software_Rules.md`): loại thay đổi dùng được khi dự án đã **passed gate sớm nhất** nó nêu tên (`ALL` luôn dùng được; gate đang mở không tính). Phần phân tích bên dưới giữ nguyên làm lý do; chỗ khác duy nhất là ngưỡng chọn là "gate sớm nhất đã passed" chứ không phải "gate cao nhất đã passed". Hai cái này chỉ khác nhau khi so với loại khai nhiều gate: dùng "cao nhất" thì "Ingredient added or removed" (Gate 05, 08) chỉ mở được từ Gate 08, quá muộn vì công thức khóa ở Gate 05.


**Phát hiện khi thảo luận UI trang Change Control (26/08/2026).** Trang `/change-control` hiện cho chọn **bất kỳ trigger nào** trong `CHANGE_TRIGGERS`, cho **bất kỳ dự án nào**, không đối chiếu với tiến độ gate thật của dự án đó. Mỗi trigger tự khai `gates` nó ảnh hưởng (ví dụ *"Ingredient percentage or active level changed"* → Gate 05/08) — nhưng không gì ngăn 1 dự án đang ở Gate 02 chọn 1 trigger chỉ liên quan Gate 10 (ASEAN PIF, dossier...), dù ở gate đó dự án chưa từng có quyết định/dữ liệu nào được chốt để mà "change".

**Hướng cần phân biệt rõ trước khi làm, vì đi sai hướng sẽ chặn nhầm đúng use-case đã xác nhận hoạt động:** một dự án **đã qua** Gate 05/08 (ví dụ đang ở Gate 11) mở lại trigger liên quan Gate 05/08 là **hoàn toàn hợp lệ** — đó chính là lý do Change Control tồn tại: sửa formal một quyết định đã khoá ở gate trước (cùng tinh thần B4/`isGateRefLocked` — evidence gate đã pass thì khoá, muốn sửa phải qua quy trình kiểm soát chính thức). Chỉ trigger trỏ tới gate **dự án chưa từng tới** mới là trường hợp vô lý cần chặn.

**Nếu triển khai (chưa build, chỉ ghi lại theo yêu cầu chủ dự án 26/08):** so `trigger.gates` với **gate đã PASS cao nhất** của dự án đang chọn — không phải gate hiện tại đang làm dở, vì dữ liệu còn đang làm dở thì sửa trực tiếp, không cần qua Change Control. Trigger có `gates: ['ALL']` luôn cho phép. Khi chưa chọn Project thì không kiểm gì cả (không có tiến độ nào để so — xem cách field Project vừa được auto-điền theo `activeProjectId` cùng ngày).

**Câu hỏi:** trigger của Change Control có nên bị giới hạn theo tiến độ (gate đã pass) của dự án đang chọn không? Nếu có, ngưỡng đúng là "gate đã pass cao nhất" hay tiêu chí khác? Và nên chặn cứng (disable option trong dropdown, kèm tooltip) hay chỉ cảnh báo mềm, cho phép chọn vẫn được?

**Nếu trả lời khác:** `apps/web/src/pages/ChangeControl.tsx` (`Form.Item name="triggerId"`, `triggerSelectOptions`) — cần đọc `project.gates`/`isGatePassed` của dự án đang chọn (`Form.useWatch('projectId', form)`) để tính gate đã pass cao nhất, rồi lọc/disable option theo đó.

#### R5-Q18 · "NP Controlled" là một cuốn sổ riêng, hay một thẩm quyền trên sổ chung 🔴

**Phát hiện khi chủ dự án đọc lại trang Formulation Change Register (26/08/2026):** *"NP là người quyết định tối cao ở công ty tôi, lẽ nào hệ thống cần riêng cho vai trò đấy 1 sổ"*.

Sheet `Formulation_Change_Register` mang tiêu đề **(NP Controlled)** và (từ 16/10/2026, đúng như workbook) có 21 cột, trong đó **3 cột** thuộc về NP (quyết định phê duyệt thương mại, ngày phê duyệt, chữ ký NP). 18 cột còn lại — Change ID, SKU, người yêu cầu, ngày, tiêu đề, giải thích, lý do, người thay đổi, hành động NPD/Reg/Manufacturing/Marketing & Sales, đăng ký VN, thông báo thị trường, đã đóng, trạng thái, người xác nhận — **phần lớn trùng phạm vi với `ChangeRecord`**, tức sổ Change Control & Communication Log. Excel phải tách sheet vì nó không có cơ chế phân quyền: cách duy nhất để nói "cái này NP phải duyệt" là tạo một sheet do NP sở hữu. App có sẵn quyền theo vai trò, chữ ký xác thực và điều kiện chặn gate, nên "NP kiểm soát" có thể diễn đạt bằng ba thứ đó thay vì bằng một bảng.

**Hệ quả đang tồn tại, không phải giả định:** hôm nay có **hai sổ ghi lần-thay-đổi song song với hai hệ mã số** — `CHG-xxx` (người dùng mở Change Request) và `FC-xxx` (hệ thống tự tạo khi `createFormulaVersion` chạy) — không liên kết với nhau. Một lần đổi công thức Major **không** hề bị bỏ qua: nó supersede phiên bản cũ, **mở lại Gate 04–09** và huỷ chữ ký của các phase phủ khoảng đó. Nhưng nó không sinh `CHG-xxx`, nên phía change control không nhìn thấy nó, và mất 4 thứ áp dụng cho mọi thay đổi khác: (1) không khoá mềm **Gate 10/11** — ngoài khoảng được mở lại; (2) **Gate 11 không xét tác động của nó** dù E3(b) bắt Gate 11 phải xét phân loại tác động của từng change đang mở; (3) đóng hồ sơ chỉ là một ô tick `Closed?` thay vì 8 trường final disposition của câu 34(c); (4) không có `impactAreas`, nên không gì đánh dấu được nó là `Launch-impacting`.

**Câu hỏi:** (a) Formulation Change Register là một sổ độc lập cần tồn tại riêng, hay chỉ là một cách nhìn (lọc) của sổ Change Control? (b) Nếu là cách nhìn, phê duyệt của NP là một **quyền** trên bản ghi thay đổi chung — và có phải là chữ ký xác thực như chữ ký phase không? (c) ~~Vai trò nào tương ứng với "NP"?~~ **Đã chốt 16/10/2026 (chủ dự án):** "NP Controlled" là người giữ role **Final Approver**; công ty hiện tại Final Approver chính là NP, và phần mềm cần một role cụ thể nên quyền `formulation-change|approve-commercial` cấp cho Final Approver (ai khác được cấp role đó cũng ký được; Role Editor vẫn chuyển được). Không còn hỏi SME điểm này. (d) Một lần đổi công thức Major có phải luôn sinh một bản ghi Change Control (và do đó khoá mềm Gate 05/08) không?

**Đã làm trước, vì đúng bất kể câu trả lời:** `npSignOff` đổi từ ô text tự gõ sang chữ ký xác thực (danh tính đăng nhập + mã authenticator + chữ ký đã lưu + vai trò + thời điểm, do server ghi), và `approvedByNp` thành ô dẫn xuất từ chữ ký đó thay vì tick tay.

**Nếu trả lời khác:** `packages/shared/src/config/registers.ts` (`formulationChangeRegister`) — bỏ 14 cột trùng và giữ lại dạng view lọc trên `ChangeRecord`; `apps/api/src/projects/projects.service.ts` (`createFormulaVersion`, đoạn "Formulation Change Register entry (A2)") — ghi một `ChangeRecord` thay vì một register row; `apps/api/prisma/seed.ts` (`permissionDefs`, grant `formulation-change|approve-commercial`) — đổi vai trò được cấp quyền.

#### R5-Q19 · Chín cuốn sổ change control chồng lấn nhau: cuốn nào ghi *sự kiện*, cuốn nào là *sách luật* ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 11) và đã xây phần lõi 11/11/2026 — phần dưới là lịch sử.** (1) Một bản ghi CHG chủ cho mỗi thay đổi có kiểm soát, kèm đánh giá/nhiệm vụ/phê duyệt theo từng lĩnh vực được liên kết; thay đổi chạm công thức, artwork và claim thường là một CHG chủ với các phạm vi đó; CHG riêng chỉ cho thay đổi quản lý độc lập về thời điểm hay người quyết định. Change Control & Communication Log là bản ghi chủ; Formulation Change Register (FC) là view công thức đã lọc của nó, giữ trường chuyên biệt và phê duyệt NP, các số FC cũ là bí danh; Formula Change Control / Artwork Change Control là sách luật trigger/phê duyệt (Old/New version và status theo từng lần thuộc đánh giá liên kết CHG); Released Label vs Current Artwork là sổ đối chiếu vận hành, liên kết CHG; Development Iteration Log, Ingredient Substitution Evidence, Product Family & Version Register và Formula version history là bản ghi thử nghiệm/bằng chứng/lịch sử, liên kết iteration trước khoá hoặc CHG sau khoá. (2) Mốc chuẩn là khoá công thức ở Gate 5: thử nghiệm chưa khoá dùng iteration log; mọi thay đổi với công thức đã duyệt, giấy phép thị trường, pack/claim đã phát hành hay baseline có kiểm soát khác đều cần CHG, kể cả khi đã gửi dự án về Gate 5; Backtrack không xoá lịch sử có kiểm soát; giữ CHG cho mọi phiên bản Major, kể cả thay đổi chỉ-phát-triển; chỉ áp tác động release khi baseline đã phát hành bị ảnh hưởng. **Đã xây:** `ChangeRecord.aliasIds` (migration `20261111180000`); một phiên bản công thức **Major** luôn tạo một CHG chủ (Under Review, risk High, impact Formula, chưa đánh giá — Quality quyết định đó là thay đổi baseline đã phát hành hay chỉ phát triển) và dòng FC là bí danh của nó, mang cột `masterChangeId`; Gate 11 và các hold của câu 10 nay thấy thay đổi này. **Đã xây thêm:** FC thành view lọc của bản ghi chủ, giữ trường chuyên biệt và phê duyệt NP trên view (xem R6-Q17). **Đã xây nốt:** sổ luật Formula/Artwork Change Control đọc từ Change Control log, năm cột liên kết thành ô chọn có kiểm tra và gắn cờ tham chiếu cũ, Ingredient Substitution liên kết iteration/CHG, Formula version history liên kết CHG chủ, luật nền công thức đã duyệt (xem R6-Q17). **Vẫn chưa xây:** đánh giá/nhiệm vụ theo từng lĩnh vực của CHG chủ, baseline khác ngoài công thức. → **R6-Q17**. `npm run verify:change-links`, `npm run verify:change-views`, `npm run verify:change-baseline`. Phần dưới là lịch sử.

**Cập nhật 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** phần đã quyết là SW-43: một Major formula version luôn để lại một bản ghi Change Control (câu 11(3) đã gỡ). Còn hỏi SME: số sổ, ranh giới, thế nào là bản ghi hợp lệ. Câu hỏi còn lại như bên dưới.

**Cập nhật 16/10/2026:** từ quyết định 12/10 (xem R5-Q66(d)), `createFormulaVersion` chỉ chạy khi Gate 05 là gate đang mở, tức **trước khi** công thức khóa. Hệ quả: mọi dòng `FC-xxx` do phần mềm tự ghi đều là thay đổi ở công thức chưa khóa; thay đổi sau khóa phải Backtrack về Gate 05 mới tạo được phiên bản. Câu hỏi (e) vì vậy không còn là "trường hợp lạ" mà là hiện trạng; đã đưa vào câu 12 của draft Round 5 (câu hỏi 2).

**Chủ dự án nêu 26/08/2026, và yêu cầu hỏi SME TRƯỚC khi làm logic sổ mẹ/sổ con:** *"Ứng dụng có nhiều sổ change control, các sổ này còn có cảm giác bao trùm nhau và có cảm nhận rằng excel làm thế này là do không có hệ thống phân quyền chuyên biệt."*

Đếm lại trong config chứ không theo cảm nhận — **9 bề mặt** liên quan tới thay đổi, thuộc ba loại khác nhau đang bị trộn:

| Bề mặt | Loại | Số dòng | Ai/Cái gì tạo ra dòng |
|---|---|---|---|
| Change Control & Communication Log (`Change_Ctrl_Comm`) | **sự kiện** | tự do, `CHG-xxx` | người dùng bấm Open Change Request |
| Formulation Change Register (`Formulation_Change_Register`) | **sự kiện** | tự do, `FC-xxx` | **hệ thống tự tạo** trong `createFormulaVersion` |
| Released Label vs Current Artwork (`Released_Label_Ctrl`) | **sự kiện** | tự do | người dùng (có `changeType`, `whatChanged`) |
| Development Iteration Log (`Product_Development_Report`) | **sự kiện** | tự do | người dùng (có `whatChanged`, `reasonTrigger`) |
| Ingredient Substitution Evidence | **sự kiện** | tự do | người dùng (có `decision`, `owner`) |
| Product Family & Version Register | **sự kiện** | tự do | người dùng (có `supersededDate`, `changeRegisterId`) |
| Formula Version history (`formula_versions`) | **sự kiện** | tự do | `createFormulaVersion` |
| Formula Change Control | **sách luật** | 5 cố định | config (5 trigger nhóm Formula) |
| Artwork Change Control | **sách luật** | 4 cố định | config (4 trigger nhóm Artwork) |
| Change Templates / Forms | **danh mục biểu mẫu** | 5 cố định | config |

**Ba vấn đề đo được, không phải ấn tượng:**

1. **Hai sổ sự kiện chạy song song với hai hệ mã số.** `CHG-xxx` và `FC-xxx` mô tả những sự kiện chồng lấn nhau và không liên kết. Hệ quả — nói cho chính xác, vì bản đầu của mục này viết quá tay thành "không khoá gate nào": đổi công thức Major **có** mở lại Gate 04–09 và huỷ chữ ký phase tương ứng, nhưng vì không sinh `CHG-xxx` nên phía change control mù hoàn toàn với nó — không khoá mềm Gate 10/11, Gate 11 không xét tác động (trái E3(b)), đóng hồ sơ chỉ bằng một ô tick thay vì 8 trường của câu 34(c), và không có phân loại `impactAreas`.
2. **Hai sổ vừa là sách luật vừa là sổ sự kiện.** `Formula Change Control` có 5 dòng = 5 *loại* thay đổi, nhưng lại mang thêm cột `Old version` / `New version` / `Status` — dữ liệu của một *lần*. Nghĩa là mọi lần đổi nguyên liệu trong suốt vòng đời sản phẩm dùng chung **một ô duy nhất**, lần sau đè lần trước.
3. **Tám cột tham chiếu chéo đều là text gõ tay**, không cột nào là picker và không gì kiểm tra: `productFamilyRegister.changeRegisterId` · `formulationChangeRegister.changeId` · `campaignsSocialMedia.linkedChangeId` · `productDevelopmentIterations.linkedChangeId` · `releasedLabelRegister.artworkChangeRef` · `labelPlatformRollout.linkedRecordId` · `labelShipmentVerification.linkedRecordId` · `labelShipmentVerification.batchTraceRef`.

**Giả thuyết của chúng tôi (cần SME xác nhận hoặc bác):** Excel phải tách sheet vì bảng tính không có cách nào nói "chỉ người này được duyệt ô này" hay "chỉ hiện phần việc của tôi" — một sheet riêng CHÍNH LÀ cơ chế phân quyền và cơ chế lọc. App có sẵn vai trò, chữ ký xác thực và view lọc, nên **một** bản ghi với nhiều cách nhìn có thể diễn đạt đúng cùng nội dung đó. Nhưng đây là suy đoán về ý định của người soạn workbook, đúng loại suy đoán mà working agreement bắt phải hỏi thay vì tự quyết.

**Cách đọc thứ hai, ngược lại — chủ dự án nêu 26/08 khi hỏi "Formulation Change Register thuộc Gate 5/7/10 tức là trong quá trình phát triển à?":** đọc kỹ mô tả và cột của ba sổ formula thì workbook **có thể đã phân biệt đúng ba giai đoạn khác nhau về bản chất**, và khi đó chúng KHÔNG trùng lặp:

| Sổ | Đối tượng | Trạng thái công thức | Bằng chứng trong config |
|---|---|---|---|
| Development Iteration Log (gate 04/05/08) | thử nghiệm, lặp | **chưa khoá** | *"Each improved formula version and the driving feedback, benchmark or decision behind it"*; cột `iterationNo`/`whatChanged`/`reasonTrigger`/`feedbackRef` |
| Formulation Change Register (gate 05/07/10) | đổi công thức **đã được kiểm soát** | **đã khoá / đã đăng ký** | *"Vietnam needs ~6 months to re-register formula changes"* — chỉ có nghĩa khi đã đăng ký; cột `vnRegistrationRequired`, `actionReg: new registration/label?`, `marketCommRequired`, `communicatedToMarket` |
| Change Control & Comm Log | **mọi** loại thay đổi (artwork, claim, thị trường…) | bất kỳ | banner: *"Artwork, formula, label, claim, supplier, process and market changes must be recorded here"* |

Lưu ý `gate: '05/07/10'` **không** có nghĩa "dùng trong lúc phát triển" — đó là quy tắc ĐÓNG BĂNG (`isGateRefLocked` đòi **mọi** gate trong danh sách đã pass), nên sổ này sửa được cho tới khi Gate 10 pass, tức xuyên qua cả giai đoạn hồ sơ pháp chế. Ba con số là ba điểm nó được soi, không phải khoảng thời gian nó tồn tại.

Nếu cách đọc này đúng thì gộp ba sổ là sai lầm nặng, và câu hỏi thật không còn là "gộp hay không" mà là **ranh giới giữa chúng nằm ở đâu**.

**Sai bất kể câu trả lời:** hôm nay không gì ngăn `createFormulaVersion` ghi một dòng `FC-xxx` cho công thức **chưa hề khoá** (dự án chưa qua Gate 5) — tức ghi một iteration phát triển vào cuốn sổ dành cho thay đổi có kiểm soát. Chưa sửa, vì cách sửa đúng phụ thuộc câu (f).

**Câu hỏi:** (a) Về nghiệp vụ, có **một** loại bản ghi thay đổi hay **nhiều loại khác nhau thật sự**? Nếu nhiều, cuốn nào khác nhau về bản chất và khác ở điểm nào? (b) Trong 9 bề mặt trên, cuốn nào là sách luật và cuốn nào là sổ sự kiện? (c) Một lần tăng phiên bản công thức có **bắt buộc** sinh một bản ghi Change Control (và do đó khoá mềm Gate 05/08) không? (d) Một thay đổi ảnh hưởng cùng lúc tới công thức, bao bì và claim là **một** bản ghi hay **nhiều** bản ghi liên kết? (e) Các cột tham chiếu chéo có nên thành liên kết thật (chọn từ danh sách) không? (f) Ranh giới giữa Development Iteration Log và Formulation Change Register có phải là **thời điểm công thức được khoá ở Gate 5** không? Nếu không thì là gì?

**Không làm gì tới khi có trả lời**, theo quyết định của chủ dự án: gộp nhầm hai loại bản ghi thật sự khác nhau còn tệ hơn để chúng rời rạc, vì lúc đó phải tách lại một cuốn sổ đã có dữ liệu thật. Ngoại lệ duy nhất đã làm trước là chữ ký NP ([[R5-Q18]]) — nó đúng bất kể sổ nằm ở đâu.

#### R5-Q20 · Change Control chạm gate đã pass — có tự mở lại gate đó không, và Reject/Cancel có cần quyết định lại ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 10) và đã xây phần lõi 11/11/2026 — phần dưới là lịch sử.** Chọn (3): đánh giá tác động có kiểm soát và mở lại các quyết định bị vô hiệu. Khi mở CHG: gắn cờ gate/version/market bị ảnh hưởng và bắt buộc triage; tác động release có thể trọng yếu hoặc chưa đánh giá thì giữ readiness hiện tại của phần bị ảnh hưởng cho tới khi đánh giá. Khi xác nhận tác động trọng yếu hoặc được duyệt triển khai thì mở lại các quyết định bị ảnh hưởng, giữ snapshot đã ký trước đó trong lịch sử. Trigger chỉ gợi ý phạm vi tối thiểu; Quality cùng các chức năng kỹ thuật liên quan xác nhận phạm vi đầy đủ; mở lại tất cả gate bị ảnh hưởng, không chỉ gate sớm nhất, và giữ thứ tự phụ thuộc. Thay đổi nguyên liệu công thức thường đánh giá lại Gate 4-9 cộng Gate 10-11 của thị trường liên quan; thay đổi đối tượng/claim có thể ảnh hưởng Gate 1-3. Thay đổi hậu mãi mở một review Gate 12 liên kết cho thị trường/version, không xoá các review trước. Chỉnh sửa hành chính có lý do dùng phụ lục có kiểm soát, không mở lại. Quyết định lại bằng các lựa chọn thường (Proceed khi đã giải quyết hết, Proceed with Conditions chỉ cho việc không chặn đã chấp nhận, hoặc Hold/Backtrack), không ép mọi gate mở lại phải có điều kiện. Ghi lý do, mã CHG, phạm vi, owner và ký duyệt có thẩm quyền. CHG bị Rejected/Cancelled cần xác nhận đã ghi rằng không có triển khai có kiểm soát và không còn tác động tồn dư trước khi khôi phục readiness; nếu đã triển khai thì đánh giá và xác minh việc hoàn tác. Nhiều CHG: mỗi kiểm tra bị ảnh hưởng phải được giải quyết hoặc chấp nhận hợp lệ, đóng một cái không giải phóng các cái khác. Gate 11-12 theo cùng nguyên tắc lịch sử đã ghi. **Đã xây:** `utils/changeTriage.ts` (kết quả triage Material impact / No material impact / Administrative correction, phạm vi gợi ý từ trigger, `changesHoldingGate`); cột triage và `restoreConfirmation` trên `change_records` (migration `20261111170000`); `POST …/changes/:changeId/triage` do người giữ chức năng Quality / change-control ghi bằng chính mình, và nếu Material thì mở lại mọi gate trong phạm vi đã xác nhận đang ở trạng thái passed bằng một sự kiện ghi lại (`reopenGates`, dùng chung với Backtrack, giữ bản cũ trong lịch sử); một CHG đang chờ triage chặn readiness của mọi gate chưa passed từ gate bị ảnh hưởng sớm nhất trở đi (mục `change-hold`); trạng thái duyệt triển khai/đang triển khai/hoàn tất bị từ chối cho tới khi có triage; đóng CHG bằng Rejected/Cancelled cần ô xác nhận không triển khai và không còn tác động. **Chưa xây:** review Gate 12 liên kết theo thị trường/version cho thay đổi hậu mãi; phạm vi Gate 10-11 theo từng thị trường (phạm vi hiện ở mức gate); sửa lại một triage đã ghi. Chỗ ta đọc không chắc và phần chưa xây → **R6-Q16**. `npm run verify:change-triage`. Phần dưới là lịch sử.

**Cập nhật 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** phần đã quyết là SW-42: một gate đã passed không tự rời passed mà không có bản ghi (Question B đã gỡ). Còn hỏi SME: Change Control chạm gate đã passed có mở lại gate không. Câu hỏi còn lại như bên dưới.

**Phát hiện khi giải thích cơ chế Change Control cho chủ dự án (27/08/2026).** Hiện tại mở 1 Change Control ảnh hưởng 1 gate ĐÃ PASS (ví dụ Gate 5, dự án đang ở Gate 10) không có tác dụng gì lên gate đó — quyết định "Proceed" cũ vẫn nguyên, gate vẫn hiện passed, chỉ có 1 tag cảnh báo trên dòng Gate Flow (dễ bỏ lỡ vì không ai quay lại phase đó nữa để xem). Đóng change (ghi disposition) cũng hoàn toàn tách rời — `setChanges` không kiểm tra gì về trạng thái gate cả.

**Đính chính 12/10/2026 — câu "không có tác dụng gì" ở trên đúng với Gate 1–10, KHÔNG đúng với Gate 11 (và có thể Gate 12).** Mục `sg11-changes-blocking` đọc `project.changes` trực tiếp (`gate11HardBlockingChanges`), và `isGatePassed` tính lại "passed" từ danh sách blocker mỗi lần đọc. Kiểm bằng script trên dữ liệu dựng tay: không có change thì mục thoả; thêm một change `Critical` đang Draft thì mục **không thoả** và nằm trong `gateBlockers('SG11')`; chuyển sang Completed mà thiếu bản ghi đóng vẫn không thoả. Nghĩa là một Change Control mở **sau khi Gate 11 đã ký** làm Gate 11 tự thôi "passed" mà không có Backtrack, không có `BacktrackEvent`, dữ liệu gate tự hết khoá. Chưa thử trên một Gate 11 đã ký thật trong app, chỉ kiểm tới mức mục readiness. Gate 12: mục post-market enhanced đọc `openChangeControl` theo cùng cách nhưng chưa kiểm. **Cập nhật 16/10/2026:** đã kiểm Gate 12 ở mức mục readiness trên dự án dựng tay (đã trả lời post-market "No", không có change record): mục `sg12-change-links` đạt; thêm một change record Draft thì mục không đạt. Vậy Gate 12 tự rớt giống Gate 11 (chưa thử trên gate đã ký thật trong app). Thêm vào câu hỏi (a): với Gate 11 và 12, việc một change mở làm gate tự rớt có đúng ý SME không, hay mọi trường hợp gate đã ký đều phải đi qua Backtrack? Nơi quyết định: `packages/shared/src/utils/gateProgress.ts` (`case 'changeControlNoHardImpact'`) [ASSUMPTION: R5-Q20].

**Đề xuất của chủ dự án:** mở Change Control ảnh hưởng gate đã pass → tự động **mở lại đúng những gate đó** (không phải cả dải, chỉ đúng gate trigger khai — ví dụ chỉ gate 3 và 5, không đụng gate 4 ở giữa), gate đó trở thành gate hiện tại có thể sửa lại (dùng đúng cơ chế "gate hiện tại" sẵn có — `currentGateIndex` tự nhảy về gate sớm nhất chưa pass, không cần cơ chế unlock mới), và chỉ được chọn "Proceed with Conditions" cho lần quyết định lại đó. Change Control chỉ được chuyển sang trạng thái đóng (Completed/Rejected/Cancelled/Superseded) sau khi mọi gate nó mở lại đã được quyết định lại.

**Đã hỏi và chốt một phần (27/08):** kể cả khi Change Control bị Rejected/Cancelled (thay đổi không thực sự triển khai), gate vẫn phải được quyết định lại thủ công — không tự động khôi phục về trạng thái pass cũ. Lý do: bản thân việc mở Change Control đã là tín hiệu "cần xem lại", và tự động phục hồi là đúng kiểu "silent correction" mà B4 cấm.

**Còn nguyên là suy đoán, chưa hỏi SME — 3 điểm:**

**(a) Có nên tự động mở lại gate đã pass chỉ vì một Change Control được mở, hay việc "sửa lại 1 gate đã pass" luôn luôn phải là hành động Backtrack thủ công (đúng như B4 hiện quy định) và Change Control chỉ nên tiếp tục *cảnh báo*, không tự thao túng gate?** Đây sẽ là lần đầu tiên một cơ chế TỰ ĐỘNG (không phải người bấm nút Backtrack) làm một gate đã pass quay về "Not Started", và theo TỪNG gate lẻ (không phải dải liên tục) — khác 2 tiền lệ duy nhất hiện có (`backtrack()` và nhánh Major của `createFormulaVersion()`, cả hai đều reset một DẢI liên tục theo index, không phải tập rời rạc theo `trigger.gates`).

**(b) Chỉ giới hạn "Proceed with Conditions" có đủ, hay cần thêm điều kiện khác** (ví dụ bắt buộc note giải thích, hoặc bắt buộc một vai trò cụ thể mới được quyết định lại thay vì primary owner mặc định của gate)?

**(c) Nếu 2 Change Control khác nhau cùng mở lại 1 gate — ai "sở hữu" việc gate đó cần giải quyết, và việc đóng change A có bị chặn bởi change B (đang mở, cùng chạm gate đó) không?**

**Chưa build gì cả — kế hoạch kỹ thuật đầy đủ (migration, hàm dùng chung, guard, UI) đã ghi lại ở `docs/plans/ChangeControl_Gate_Reopen_Plan.md`, chờ trả lời mới bắt đầu**, theo đúng quyết định của chủ dự án ngày 27/08.

**Nếu trả lời khác:** toàn bộ nội dung `docs/plans/ChangeControl_Gate_Reopen_Plan.md` cần viết lại theo hướng SME chọn trước khi code — chưa có dòng code nào bị ảnh hưởng vì chưa triển khai.

**Không phải câu hỏi SME (chủ dự án chốt 27/08): cách transcribe sheet Excel vào app — tab nào thuộc ai — là việc dev tự đọc và làm đúng, không cần hỏi.** Đã sửa trực tiếp trong code (`SHEET_METADATA` + mục `dept-quality` trong `packages/shared/src/config/registers.ts`): `Formulation_Safety`, `Test_Report_Index`, `Eye_Safety_Evidence`, `Product_Evid_Summ` đều nằm trong khối `George-` (R&I) của file v2 — sole nguồn xác thực — nên `reviewOwner` của cả 4 đổi từ Quality/Formulation thành `REVIEW_SPECS.ri`, khớp badge "· R&I" như 9 sheet liền kề. Xem chi tiết trong code comment tại các dòng đó.

#### R5-Q21 · Đóng sổ 2 chữ ký thay khóa tự động theo gate — đã build theo yêu cầu chủ dự án, chưa hỏi SME ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 13) và đã xây 13/11/2026 — phần dưới là lịch sử.** (a) Không bắt hai chữ ký mới trên cả 70 sổ: chỉ cần một bước rà soát có kiểm soát cho bằng chứng dùng trong quyết định gate, dùng phê duyệt sẵn có của sổ (báo cáo/sổ) nếu có và snapshot của gate để biết phiên bản nào đã được chấp nhận; danh sách tham chiếu, ghi chú làm việc và view dẫn xuất không cần nghi thức đóng riêng; đánh dấu yêu cầu phê duyệt của từng sổ trong Gate Rules & Sheet Map. (b) Chủ bằng chứng được gán cộng một người rà soát độc lập đủ năng lực cho một đánh giá thực chất; dùng khối Prepared/Reviewed/Approved sẵn có nếu sổ có; gate đưa ra quyết định cuối; cần phê duyệt chuyên môn thêm khi cần thẩm quyền Safety, Regulatory, Quality hay NP; không nhân đôi một phê duyệt giữa view cha và bản ghi hỗ trợ. (c) Một người ký hai lần là một người: nơi cần rà soát độc lập thì chặn đóng cho tới khi gán người rà soát khác; với bản ghi làm việc/tham chiếu rủi ro thấp bỏ chữ ký thứ hai thay vì cảnh báo vĩnh viễn; theo quy tắc người của câu 23. **Đã xây:** `registerClosureGateIds` chỉ đóng ở gate **đọc** sổ (hoặc gate đầu tiên sau đó có cột được chốt), sổ không gate nào đọc không có bước đóng (vẫn khoá khi mọi gate của nó đã passed); `approvalRoute` cho sổ đã có đường duyệt riêng; `registerClosureRoles(config, gateId)` — owner + Co-sign ở bảy gate critical, owner một mình ở gate khác; `closureSignerConflict` chặn ký (server và UI) khi owner và Co-sign là một người ở gate critical; cột "Close-out" trong Sheet Map. → **R6-Q19**. `npm run verify:register-closure`.

**Phát hiện khi giải thích "Review owner" chỉ là dòng chữ hiển thị, không có tác dụng phân quyền gì (27/08/2026).** Chủ dự án đề xuất thêm quyền thật cho field này: mọi register giữ nguyên "ai cũng thêm/sửa/xóa được" (không đảo ngược rule A4), nhưng thêm 1 hành động **đóng sổ** — 2 chữ ký (Review owner + Co-sign, dùng lại đúng cơ chế xác thực TOTP + chữ ký đã lưu đã có sẵn cho phase sign-off và register-row signature) — làm register read-only, và **gate không được phép pass nếu còn sổ liên quan (gate lớn nhất trong danh sách gate của sổ ≤ gate đang xét) chưa đóng đủ 2 chữ ký**. Đóng sổ trở thành điều kiện để pass gate, không phải hệ quả tự động sau khi gate pass như cơ chế `isGateRefLocked` cũ (vẫn giữ nguyên, cộng dồn — không thay thế).

**Đã build đầy đủ theo yêu cầu (27/08):** 2 model mới (`RegisterClosure`/`RegisterClosureSignOff`), 3 route ký/xác thực/rút chữ ký, guard chặn sửa sổ đã đóng trong `setRegisterRows`, hàm `unclosedRegistersBlocking` tự động chặn cứng mọi gate còn sổ chưa đóng (không cần cấu hình riêng cho từng register — áp dụng cho toàn bộ ~68 register có gate cụ thể), đồng bộ với Backtrack/Major formula version (sổ tự mở lại khi gate liên quan bị reopen), diff theo dòng ghi vào `AuditEvent` mỗi lần Save để trả lời yêu cầu "ghi lịch sử để blame", và giao diện (`RegisterClosurePanel.tsx`).

**Vì sao vẫn là suy đoán, chưa hỏi SME — đây là RULE MỚI hoàn toàn, không phải chuyển thể từ workbook:**

**(a) Có nên áp dụng cơ chế đóng sổ 2 chữ ký cho TẤT CẢ ~68 register có gate cụ thể, hay chỉ một số ít mang tính "hồ sơ kiểm soát" thật sự** (ví dụ NP sign-off, Published Info Approval — vốn đã có cơ chế ký riêng)? Áp dụng đồng loạt là suy đoán về phạm vi, không phải điều SME đã xác nhận.

**(b) Đúng 2 chữ ký (Review owner + Co-sign) có đủ, hay cần thêm/khác** — ví dụ 1 số sổ cần cả Co-review, hoặc không cần đóng sổ theo kiểu ký tay mà chỉ cần 1 tick đơn giản?

**(c) Ngưỡng gate của sổ nhiều-gate = gate LỚN NHẤT trong danh sách** — đã chọn khớp với `isGateRefLocked`, nhưng chưa hỏi có đúng ý muốn không.

**(d) Phát hiện khi build: một số register (thuộc nhóm "Project Manager") có Review owner VÀ Co-sign cùng trỏ về 1 người**, vì spec không khai Co-sign riêng và Owner đã là Project Manager — nghĩa là "2 chữ ký" thực chất là 1 người ký 2 lần, không phải 2 người độc lập. Đang chỉ cảnh báo trên UI (không chặn) — cần SME/chủ dự án quyết định có nên gán Co-sign fallback khác cho nhóm này không.

**(e) Mở lại sổ đã đóng chỉ qua Backtrack** (tự động, đồng bộ với gate reopen) — chưa có nút "mở lại" độc lập nào khác. Đủ chưa, hay cần thêm đường khác?

**Câu hỏi:** cơ chế đóng sổ 2 chữ ký (mô tả ở trên) có đúng hướng công ty muốn không? Nếu cần chỉnh, chỉnh ở điểm nào trong 5 điểm (a)-(e)?

**Nếu trả lời khác:** `apps/api/prisma/schema.prisma` (`RegisterClosure`/`RegisterClosureSignOff`), `apps/api/src/projects/projects.service.ts` (`setRegisterRows` guard, `signRegisterClose`/`verifyRegisterCloseStepUp`/`withdrawRegisterClose`, đoạn mở lại trong `backtrack()`/`createFormulaVersion()`), `packages/shared/src/utils/gateProgress.ts` (`unclosedRegistersBlocking`, `gateRefHighestGateId`), `packages/shared/src/config/reviewers.ts` (`registerClosureSignerRole`), `apps/web/src/components/RegisterClosurePanel.tsx`.

**Nếu trả lời khác:** `packages/shared/src/config/registers.ts` (`formulaChangeControl`, `artworkChangeControl`, `formulationChangeRegister`, `changeTemplates`) · `packages/shared/src/config/changeTriggers.ts` (`CHANGE_TRIGGERS`, hiện là bản chép tay của 2 sheet sách luật) · `apps/api/src/projects/projects.service.ts` (`createFormulaVersion`, đoạn "Formulation Change Register entry (A2)") · `apps/web/src/pages/ChangeControl.tsx`.

#### R5-Q22 · "N/A kèm lý do" chỉ dành cho bảng requirement của Phase 1, hay cả Phase 2-4 ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 14) và đã xây 13/11/2026 — phần dưới là lịch sử.** SME trả lời Có: N/A kèm lý do cụ thể và xác nhận của người rà soát liên quan với mục critical; các đánh giá bắt buộc phổ quát (định danh/mục đích/thị trường, định danh và truy vết công thức, sàng lọc hạn chế/thận trọng chung, kết luận an toàn cuối, đánh giá chất lượng/ổn định/vi sinh, đóng hồ sơ/tuân thủ áp dụng, kiểm soát phát hành đã duyệt, review hậu mãi đến hạn) không bao giờ được bỏ — từng test hay compartment có điều kiện bên trong thì được; dòng infant được N/A khi trigger thực sự không áp dụng, kể cả miễn test có lý do, nhưng kết luận an toàn lõi cho trẻ không bỏ được khi đã có sử dụng/tiếp xúc; ghi N/A có lý do cho cả compartment khi ngoài phạm vi. → **R6-Q20**. `npm run verify:requirement-na`.

**Cập nhật 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** phần đã quyết là SW-50: N/A kèm lý do ở bảng Phase 2–4 được tính là đã xử lý, đã xây. Còn hỏi SME: dòng nào không bao giờ nhận N/A. Câu hỏi còn lại như bên dưới.

**Lộ ra khi build câu 21 (29/08/2026).** Câu 21 nằm dưới tiêu đề *"Phase 1 requirements table"* và câu trả lời cũng nói về bảng đó. Nhưng lý do đằng sau nó không có gì riêng của Phase 1: *"The system must not require users to mark an empty requirement as Completed."* Bảng requirement của Phase 2, 3 và 4 có tổng cộng hàng chục dòng cố định lấy từ workbook, và một dự án hoàn toàn có thể có dòng không áp dụng cho mình — đúng vấn đề đó.

**Cập nhật 16/10/2026 (chủ dự án: SME chỉ nói về Phase 1 thì các phase khác theo Excel):** Excel v2 đã cho các bảng requirement của Phase 2–4 một danh sách Status riêng có sẵn **N/A, Gap, Hold** (bảng Stage status; bốn Compartment Phase 3 dùng danh sách ngắn hơn không có N/A). Đã build theo đúng danh sách đó (`statusOptions` trong `phases.ts`), N/A **không** cần lý do ở các bảng này. Còn mở: readiness (`requirementSectionComplete`, `requirementDone`) vẫn chỉ tính **Complete** là xong, nên một dòng chọn N/A, Gap hoặc Hold sẽ chặn gate; có nên tính N/A là đã xử lý ở các bảng này hay không là câu hỏi cho SME [ASSUMPTION: R5-Q22].

**Cập nhật 30/10/2026 (chủ dự án: "cho N/A kèm lý do được tính là đã xử lý") — đã build, chờ SME xác nhận.** Bảy bảng Phase 2–4 dùng danh sách Stage status (`formulationDesign`, `efficacyProcess`, `skincareForTwo`, `humanStudy`, `stabilityRelease`, `dossierEvidence`, `changeControlClosure`) giờ khai `allowNotApplicable`: có ô **N/A rationale**, và `requirementDone` tính một dòng là xong khi **Complete**, hoặc **N/A có lý do** (`requirementRowSettled`, `gateProgress.ts`, dùng chung cho luật và dấu `*` trên dòng). Ngoại lệ duy nhất là "Must-have product requirements" của Phase 1, khai `strict: true` vì câu 21 nói dòng đó "always mandatory". Bốn Compartment Phase 3 vẫn không có N/A trong Status (danh sách của workbook không có), và `requirementSectionComplete` (Compartment 3, Gate 7) không đổi. Việc này sửa lỗi N/A bấm được nhưng không bao giờ thoả luật (ví dụ N/A ở "Compatibility / use-with constraints" làm Gate 5 kẹt vĩnh viễn). Cái SME còn phải xác nhận: hàng nào được N/A, và có hàng Phase 2–4 nào "luôn bắt buộc" như Must-have không.

**Đã build (trước 30/10):** `N/A` chỉ bật ở section khai `allowNotApplicable` — `projectRequirements` (Phase 1), và từ 29/08 thêm **sáu section của luồng Infant & Baby Safety** (nhóm 7, câu 1) ở Phase 1/2/3/4. Sáu section đó là ca dùng rõ ràng nhất: nhiều dòng mang đúng chữ "where relevant" / "where appropriate" của SME, và mục Gate 8-9 được viết như một *thực đơn* ("Trigger by use context and risk") chứ không phải danh sách nghĩa vụ — bắt cả 7 test family cho mọi sản phẩm trẻ em là tự đặt ra luật SME cố ý không viết. Chúng dùng check riêng `requirementSectionDispositioned`; `requirementSectionComplete` (đỡ Compartment 3 ở Gate 7) **không đổi**, vì mọi dòng INF-01..08 là nghĩa vụ không kèm điều kiện. Lý do chọn hẹp: 2 loại check đang đọc các bảng Phase 2-4 (`requirementDone`, `requirementSectionComplete`) đều chỉ chấp nhận `Completed`. Nếu lặng lẽ cho chọn `N/A` ở đó, người dùng sẽ chọn được một giá trị mà luật đọc dòng đó **không bao giờ** thoả — gate kẹt vĩnh viễn, không có gì trên màn hình nói tại sao. Mở rộng phải đi kèm việc sửa hai check đó, tức là đổi luật của những câu khác.

**Câu hỏi:** một dòng requirement ở Phase 2-4 (ví dụ "Compatibility / use-with constraints" ở Phase 2, hay một dòng của `stabilityRelease` ở Phase 3) không áp dụng cho dự án này thì ghi thế nào — cũng `N/A kèm lý do` như Phase 1, hay phải làm và ghi "không áp dụng" trong phần ghi chú?

**Nếu trả lời "cũng N/A":** `packages/shared/src/config/phases.ts` (thêm `allowNotApplicable` cho các section Phase 2-4 còn lại và cột `naRationale` vào bộ cột mặc định) · `packages/shared/src/utils/gateProgress.ts` (`requirementDone` và `requirementSectionComplete` phải chấp nhận `N/A` có lý do — hoặc đơn giản là chuyển sang `requirementSectionDispositioned` đã có).

**Nếu trả lời "không" cho cả các section infant:** `packages/shared/src/config/phases.ts` (gỡ `allowNotApplicable` khỏi 6 section infant) · `gateReadiness.ts` (6 item đổi sang `requirementSectionComplete`) — và khi đó cần một cách khác để đóng những dòng SME tự gắn điều kiện.

#### R5-Q23 · Hoãn một requirement Should/Could — ai sở hữu, hạn khi nào, và có bắt buộc priority không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 15) và đã xây 13/11/2026 — phần dưới là lịch sử.** (a) Tạo một Next Action có kiểm soát gắn với yêu cầu bị hoãn, có owner, due date, tiêu chí hoàn thành và escalation; Gate 2 không thể qua có điều kiện nếu thiếu; Must không hoãn được bằng cách đổi nhãn thành Should/Could; yêu cầu đã thay đổi cần thay đổi phạm vi đã duyệt và đánh giá tác động. (b) Có: mọi yêu cầu áp dụng cần priority Must/Should/Could; dòng N/A cần lý do; priority để trống là chưa đủ. → **R6-Q21**. `npm run verify:requirement-deferral`.

**Lộ ra khi build câu 21 (29/08/2026).** Câu trả lời viết: *"A Should or Could requirement may be deferred only through Proceed with Conditions, with an owner and due date."* Hai vế đầu đã build (`sg02-requirements-deferred`, `clearedByConditions`). Vế thứ ba thì không có chỗ ghi: dòng requirement có cột **Owner** nhưng **không có due date**, và Next Action — thứ duy nhất trong app có owner + due date + trạng thái đóng — không có gì nối tới dòng requirement nào cả.

**(a) "With an owner and due date" nghĩa là gì:** (i) dòng requirement đó cần thêm một cột due date, hay (ii) việc hoãn phải sinh ra một **Next Action có kiểm soát** trỏ về dòng đó — đúng cách câu 33(c) yêu cầu cho hành động an toàn ("Required action" từ free text thành controlled Next Action)? Nếu là (ii) thì Proceed with Conditions ở Gate 2 nên bị chặn khi còn dòng Should/Could hoãn mà chưa có Next Action tương ứng.

**(b) Một dòng requirement *áp dụng* có bắt buộc phải có priority Must/Should/Could không?** Chúng tôi đã build theo hướng **có** — `requirementsDispositioned` coi một dòng không N/A mà chưa có priority là chưa xong. Lý do: luật *"every Must requirement must be complete"* không kiểm được trên những dòng chưa ai xếp hạng, và câu 36(b) đọc đúng cột đó để biết dự án có "commercially dependent" hay không (dòng *Target cost or commercial boundary* là Must ⇒ item costing ở Gate 5 chuyển từ Supporting sang chặn-mềm). Nhưng câu trả lời chỉ nói priority nhận giá trị nào và mỗi giá trị ràng buộc gì, không nói *mọi dòng đều phải có*. `[ASSUMPTION: R5-Q23]`

**(c) Trường hợp riêng của (b):** nếu dòng *Target cost or commercial boundary* chưa có priority thì hiện Gate 5 **bị chặn** (trigger `commercialRequirementIsMust` trả `notAssessed`, theo đúng luật tri-state của câu 7). Đó có phải điều mong muốn không, hay dự án không có ràng buộc thương mại nên được để trống?

**Nếu trả lời khác:** `packages/shared/src/utils/gateProgress.ts` (nhánh `requirementsDispositioned` — bỏ điều kiện priority; nhánh `commercialRequirementIsMust`) · `packages/shared/src/config/gateReadiness.ts` (`sg02-requirements-deferred`, `sg05-costing-must`) · `packages/shared/src/types/index.ts` (`RequirementItem` — thêm due date nếu là phương án (i)).

#### R5-Q24 · Sổ "General Restricted & Caution Assessment" — hình dạng đúng chưa, và nó có thuộc Gate 4 không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 16) và đã xây 14/11/2026 — phần dưới là lịch sử.** (a) Regulatory và Safety cung cấp và phê duyệt nguồn được kiểm soát và overlay của công ty, kèm phiên bản và ngày hiệu lực; hai danh sách 12 dòng chỉ là gợi ý sàng lọc, chỉ nạp danh sách công ty hiện hành đã duyệt. (b) Giữ kết luận đã rà soát rõ ràng; bắt buộc với mọi sản phẩm: không có phát hiện = Complete kèm bằng chứng, không N/A; sổ rỗng chỉ chấp nhận cùng kết luận đó. (c) Có — Gate 4 sàng lọc/xử lý ban đầu, Gate 7 đóng công thức cuối, có dấu vết người rà soát cho vấn đề bị gắn cờ; cập nhật gắn với phiên bản công thức, thị trường, nguồn. (d) Năm outcome dùng được; thêm "Further information required" và "Considered - not selected"; ở Gate 7 mục chưa giải quyết chặn trừ khi người rà soát đủ năng lực chấp nhận hành động tồn dư không critical (câu 8); "Restricted, reformulate" chặn tới khi sửa; "Within limit" cần nồng độ/phơi nhiễm, cơ sở thị trường và bằng chứng. → **R6-Q22**. `npm run verify:general-caution`.

**Lộ ra khi build câu 5 (29/08/2026).** Đáp án chọn phương án (b): Gate 7 cần **general restricted-and-caution screen cho MỌI sản phẩm**, maternal là lớp điều kiện thêm, infant là lớp thứ ba. Ba lớp giờ đã có, nhưng lớp general phải **xây mới** — trước đó mọi dòng "caution" trong app đều thuộc sổ maternal, còn `prohibitedIngredients` chỉ phủ prohibited/restricted.

**Đã xây, và mỗi lựa chọn dưới đây là của dev, không phải của SME:**

**(a) Sổ tự do, không seed chất nào.** Hai sổ watch-list hiện có ship sẵn 12 dòng tham chiếu vì **workbook V18 có 12 dòng đó**; không có danh sách nào tương đương cho "general caution", và tự bịa ra một danh sách chất là fabricate dữ liệu tham chiếu quy chế trong chính hệ thống dựng ra để kiểm soát nó. Nên sổ này chỉ chứa **phát hiện của sản phẩm này**. Đúng hướng, hay công ty có sẵn một danh sách restricted/caution tổng quát nên được seed vào?

**(b) Bằng chứng "đã xem mà không có gì" là một dòng Key Gate Check mới** (*"General restricted and caution ingredient assessment completed"*, gate 07). Sổ rỗng không thể phân biệt "sản phẩm không có chất nào bị hạn chế" với "chưa ai xem" — nên phải có một chỗ ghi tường minh. Đây là cùng cách `criticalSafetyFindings` dựa vào Final Safety Sign-off. Có ổn không, hay nên là một trường riêng trong sổ?

**(c) Sổ này hiện KHÔNG thuộc Gate 4.** Câu 5 nói về Gate 7, nên chúng tôi giữ đúng phạm vi đó: một phát hiện general-caution không được đưa vào cơ chế reviewer-trail (D3) ở Gate 4, dù các cột của nó dùng đúng tên khoá để làm được điều đó ngay khi có yêu cầu. Nhưng một chất bị hạn chế phát hiện lúc sàng lọc nguyên liệu (Gate 4) thì lẽ ra phải hiện ở Gate 4 chứ không phải đợi tới Gate 7. **Sổ này có nên chịu luật Gate 4 như hai sổ kia không?**

**(d) 5 giá trị "Assessment outcome"** (No issue identified · Within limit - evidence linked · Restricted - reformulate · Needs Safety Review · Needs Regulatory Review) là bản ghép từ hai sổ hiện có, không phải danh sách SME đưa. Ba giá trị cuối chặn cứng Gate 7.

**Nếu trả lời khác:** `packages/shared/src/config/registers.ts` (`generalRestrictedCaution`, và `WATCHLIST_REGISTERS` trong `utils/watchlistReview.ts` nếu là (c)) · `packages/shared/src/config/phases.ts` (dòng Key Gate Check gate 07) · `packages/shared/src/config/gateReadiness.ts` (`sg07-general-caution`) · migration `20260829...` đã backfill dòng Key Gate Check cho dự án hiện có.

#### R5-Q25 · Bản ghi Publication / Deployment — danh sách "Channel" gồm những gì ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 17(a)) và đã xây 25/11/2026 — phần dưới là lịch sử.** Danh sách kênh là của công ty: Packaging/label · Website · Social media · Sales/distributor material · HCP/professional material · Retailer/e-commerce listing · Advertising · Other - specify. "Release to Print" KHÔNG phải kênh: là một sự kiện của kênh Packaging/label, cùng với Published/Deployed, Updated, Withdrawn, Superseded; ghi việc in thật tách khỏi việc đưa ra thị trường thật. → **R6-Q25**.

**Lộ ra khi build câu 30(d) (29/08/2026).** Đáp án tách rõ hai sự kiện — *"Approved for Release means AUTHORISED for use"*, còn việc xuất bản thật là một bản ghi riêng — và liệt kê đủ **bảy trường** phải ghi: ngày xuất bản thật · **kênh** · thị trường · URL/file/artwork reference · phiên bản đã xuất bản · người chịu trách nhiệm · ngày rút hoặc thay thế. Sáu trong bảy có kiểu dữ liệu rõ ràng; **"kênh" thì không có danh sách giá trị**.

**Đã build:** một danh sách 8 giá trị do dev ghép — lấy từ các kênh mà sổ Published Information Approval vốn đã phân biệt, cộng giá trị mà chính đáp án nêu đích danh (*"for printed packaging the equivalent event may be Release to Print"*). Đó là suy đoán về từ vựng, không phải về luật: không có luật nào đọc cột này hôm nay, nên chọn sai chỉ tốn một migration giá trị chứ không làm sai một quyết định gate nào.

**Câu hỏi:** công ty có danh sách kênh chuẩn không? Nếu có thì gồm những gì, và "Release to Print" có phải một kênh trong danh sách đó hay là một loại sự kiện riêng bên cạnh?

**Nếu trả lời khác:** `packages/shared/src/config/registers.ts` (`PUBLICATION_CHANNELS`) + một migration đổi giá trị đã lưu (chưa có dữ liệu thật lúc build).

#### R5-Q26 · Hai ô Claims Library trên một claim nói ngược nhau — cảnh báo hay chặn 🔴

**Lộ ra khi đổi ô "Claims Library entry" từ ô gõ chữ thành ô chọn (02/10/2026).** Câu 28(2) cho mỗi claim hai cột: *entry nào* trong thư viện (`libraryEntryId`, thứ C1 đọc) và *lời khai* "Linked to Claims Library" / "New claim — not yet in Claims Library" (`libraryStatus`). Hai cột có thể nói ngược nhau: khai "Linked" mà không chọn entry nào, hoặc chọn một entry mà lại khai "New claim". Đáp án không nói gì về trường hợp này.

**Đã build:** một **cảnh báo**, không chặn — viền vàng trên ô và một dòng cảnh báo trên bảng (`claimLibraryLinkMismatch`). Lý do chọn cảnh báo: C1 chỉ đọc cột link, nên cả hai kiểu lệch đều không làm đổi kết quả Gate 3 — chỉ làm lời khai đánh lừa người đọc. Chặn lưu sẽ là thêm một luật mà đáp án không viết.

**Câu hỏi:** (a) lệch như vậy có nên **chặn lưu** không, hay cảnh báo là đủ? (b) Có nên bỏ hẳn cột lời khai và **suy ra** nó từ việc có chọn entry hay không — hay lời khai "New claim" là một hành động có chủ đích mà đáp án muốn người dùng tự làm?

**Nếu trả lời khác:** `packages/shared/src/config/referenceData.ts` (`claimLibraryLinkMismatch`) + `apps/web/src/components/DynamicTable.tsx` (chỗ gom `libraryWarnings`); nếu chặn thì thêm cùng kiểm tra vào `ProjectsService.setRegisterRows`.

#### R5-Q27 · "Một bản ghi Change Control hợp lệ" ở câu 8 — sổ nào được tính 🔴

**Lộ ra khi đổi ô "Linked Change Control ID" trên thẻ Assessments thành ô chọn (02/10/2026).** Câu 8: *"If Yes, a valid Change Control record must be linked."* Trước đây đó là ô gõ chữ tự do: gõ bất kỳ chữ gì, kể cả sai mã hay mã của dự án khác, cũng qua được luật.

**Đã build:** ô chọn lấy từ các bản ghi `CHG-…` của **chính dự án này** (trang Change Control), và server từ chối mã không thuộc danh sách đó. Đọc "valid" là "tồn tại trên dự án này" là cách hiểu hẹp nhất có thể, nhưng vẫn là cách hiểu của mình.

**Câu hỏi:** (a) Một dòng `FC-…` của Formulation Change Register có được tính là "Change Control record" ở đây không? (Câu này gắn với R5-Q19 — có bao nhiêu sổ ghi thay đổi.) (b) "Valid" có đòi thêm điều kiện nào khác ngoài tồn tại không — ví dụ bản ghi phải còn mở, hay phải đúng loại thay đổi?

**Nếu trả lời khác:** `apps/api/src/projects/projects.service.ts` (`setAssessments`, kiểm tra `changeControlRecordId`) + `apps/web/src/components/AssessmentBlock.tsx` (danh sách lựa chọn).

#### R5-Q28 · Thị trường đã rút (Withdrawn) còn cần làn ký Gate 12 không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 19(a)) và đã xây 25/11/2026 — phần dưới là lịch sử.** Chọn (ii): vẫn cần trong một thời gian đóng riêng của từng thị trường, tiêu chí và thời hạn do Regulatory/Quality đặt dựa trên tồn kho, ngày cung cấp cuối/hết hạn và nghĩa vụ liên quan; tiếp tục giám sát và theo dõi khiếu nại/biến cố/CAPA chưa giải quyết sau khi ngừng bán; thị trường chưa từng ra mắt có thể đóng bằng một lý do; không âm thầm bỏ nghĩa vụ Gate 12. → **R6-Q27**.

**Lộ ra khi rà soát luật SME (04/10/2026, mục A9).** Câu 18 cho Gate 10–12 ký theo từng thị trường. Trước đây làn ký đọc **mọi** thị trường của dự án, kể cả nước đã ghi ngày rút (`withdrawnDate`) — nên rút một nước là Gate 10–12 bị chặn mãi vì một chữ ký không ai còn ký. Supersession (câu 2) cũng đòi quyết định cho nước đã rút.

**Đã build:** thị trường đã rút **không còn làn ký** ở cả Gate 10, 11 và 12, và không còn bị đòi quyết định supersession. Với Gate 10–11 và supersession thì không có gì để bàn: không ra mắt hay chuyển đổi thêm gì ở nước đã rút. Với **Gate 12** thì là cách hiểu của mình: sản phẩm đã bán ở nước đó có thể vẫn cần theo dõi hậu mãi (khiếu nại, phản ứng phụ) sau khi rút.

**Câu hỏi:** Sau khi rút khỏi một thị trường, Gate 12 của thị trường đó (a) không còn áp dụng, (b) vẫn phải ký cho tới hết một khoảng thời gian nhất định, hay (c) vẫn phải ký như mọi thị trường đang bán?

**Nếu trả lời khác:** `packages/shared/src/utils/postLaunch.ts` (`activeMarkets`) + `packages/shared/src/config/gateSignOff.ts` (`gateSignOffMarkets`) — tách Gate 12 ra đọc `identity.markets` thay vì `activeMarkets`.

#### R5-Q29 · Mục Conditional đã kích hoạt có còn được đánh N/A không 🔴

**Lộ ra khi rà soát luật SME (04/10/2026, mục B8).** Round 3 A1 chỉ nói mục Conditional "chặn khi trigger áp dụng". Mình áp lập luận của chủ dự án ngày 12/08 cho `sg07-screen-check` ("dự án đã biết là có áp dụng") cho **mọi** mục Conditional đang được kích hoạt: dòng Key Gate Check của nó không còn nhận N/A, chỉ nhận Done + Y.

**Câu hỏi:** Khi một mục có điều kiện đã được hệ thống xác định là áp dụng cho dự án, người dùng còn được đánh dấu nó "không áp dụng" kèm lý do không, hay phải hoàn thành thật?

**Nếu trả lời khác:** `packages/shared/src/utils/gateProgress.ts` — `withNaInvalidWhen` trong `gateReadinessChecklist`.

#### R5-Q30 · "Product-performance feedback" ở Gate 12 đọc bằng chứng nào ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 22(a)) và đã xây 26/11/2026 — phần dưới là lịch sử.** Triage và giao việc chỉ đóng bước tiếp nhận; phát hiện về hiệu năng còn cần đánh giá, kết luận, bằng chứng, tác động lên claim/chất lượng và quyết định CHG; việc khắc phục cần đóng đã xác minh, hoặc một hành động không Critical đang mở được chấp nhận rõ ràng kèm hạn trong lần rà soát hiện tại; không cần báo cáo hiệu năng trùng nếu các trường nằm trong cùng bản ghi Post-Market/CAPA; vấn đề Critical chưa giải quyết chặn việc đóng. → **R6-Q30**.

**Lộ ra khi rà soát luật SME (04/10/2026, mục B9).** Câu 15 nêu 5 điều kiện kích hoạt nhưng không nói bằng chứng nào cho thấy đã xử lý. Trước đây mục tự đạt nhờ chính ô tích kích hoạt nó. Giờ mục đọc dòng Key Gate Check "Complaints/issues triaged and CAPA/improvement actions assigned".

**Câu hỏi:** Khi có phản hồi về hiệu năng sản phẩm, điều gì chứng tỏ nó đã được xử lý đủ để đóng Gate 12: phản hồi đã được phân loại và giao việc, hay cần một bản rà soát riêng?

**Nếu trả lời khác:** `packages/shared/src/config/gateReadiness.ts` — `sg12-performance`.

#### R5-Q31 · Những trạng thái nào của checklist thị trường được coi là xong ở Gate 10 ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 20) và đã xây 25/11/2026 — phần dưới là lịch sử.** Checklist phải Complete (hoặc N/A có thẩm quyền cho thành phần thật sự không áp dụng); Approved with Conditions chỉ qua Gate 10 khi điều kiện được ghi lại, được phép ở giai đoạn đó và gắn với hành động có kiểm soát; điều kiện cần có trước khi ra mắt chặn Gate 11 cho đến khi đạt; Pending, Not Approved, On Hold/Blocked, Withdrawn không cho phép phát hành; tách phê duyệt tuân thủ nội bộ khỏi bằng chứng thông báo/ủy quyền bên ngoài; cho nhiều thành phần hồ sơ mỗi thị trường (loại, phiên bản, ID riêng), đánh giá mọi thành phần, giữ một tóm tắt thị trường dẫn xuất, ASEAN PIF là bằng chứng dùng chung nhưng mỗi thị trường vẫn cần kết luận riêng. → **R6-Q28**.

**Lộ ra khi rà soát luật SME (04/10/2026, mục B10).** Câu 35(a) đưa hai danh sách giá trị nhưng không nói giá trị nào là đạt. Đang chọn: checklist = Complete (hoặc N/A có lý do + người duyệt); Regulatory approval = Approved, Approved with Conditions (hoặc N/A). "Not Approved", "Blocked", "Pending"… đều chặn.

**Câu hỏi:** Ở Gate 10, "Approved with Conditions" có đủ để qua không? Checklist có cần "Complete" không, hay "Awaiting Information" cũng được?

**Nếu trả lời khác:** `packages/shared/src/utils/marketDossier.ts` — `CHECKLIST_DONE_STATUSES` / `REGULATORY_APPROVAL_DONE`.

#### R5-Q32 · Dự án phụ thuộc thương mại: costing thế nào thì được Proceed thường ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 21) và đã xây 26/11/2026 — phần dưới là lịch sử.** Feasible with Conditions và In Progress đều không chứng minh đạt vô điều kiện mục tiêu chi phí Must, đều không cho Proceed thường. Feasible with Conditions dùng Proceed with Conditions với chấp thuận thương mại và hành động được theo dõi; In Progress cần đủ costing đã đánh giá để chặn rủi ro còn lại, nếu không thì Hold; Not Feasible thường là Hold hoặc điều chỉnh có thẩm quyền rõ ràng đối với yêu cầu thương mại/quyết định kinh doanh, chữ ký có điều kiện không đủ để tuyên bố một yêu cầu Must thất bại là đã đạt; N/A cần một quyết định phạm vi có lý do, không phải thiếu costing. → **R6-Q29**.

**Lộ ra khi rà soát luật SME (04/10/2026, mục B11).** Câu 36(b): khi yêu cầu thương mại là Must, "thất bại" phải dẫn tới Hold hoặc PwC. Đang chọn: chỉ "Commercially Feasible" (hoặc N/A có lý do) qua được Proceed thường; "Feasible with Conditions", "In Progress", "Not Feasible" đều cần Hold/PwC.

**Câu hỏi:** "Feasible with Conditions" và "In Progress" có được tính là "thất bại" theo nghĩa của câu 36(b) không?

**Nếu trả lời khác:** `packages/shared/src/config/gateReadiness.ts` — `sg05-costing-must` (`feasibleOnly`).

#### ✅ R5-Q33 · ĐÃ QUYẾT 30/10/2026 — SW-39, không hỏi SME · Đóng một gap Critical/High như thế nào

**Đã quyết 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** gap Critical/High đã giải quyết được giữ lại và ghi Resolved (người, thời điểm, cách giải quyết), không xoá đánh giá. Chi tiết và việc còn phải xây: SW-39 trong `Software_Rules.md`. Bản gốc của câu hỏi giữ nguyên bên dưới làm bằng chứng.

**Lộ ra khi rà soát luật SME (04/10/2026, mục B14).** Trước đây đổi status từ Gap sang Complete cùng lúc với Proceed là bỏ qua hết đánh giá gap. Giờ một mức Critical/High đã ghi vẫn có hiệu lực cho tới khi người dùng **xoá đánh giá gap** (việc xoá được ghi vào lịch sử gate).

**Câu hỏi:** Khi một gap đã được giải quyết, việc đóng nó nên ghi nhận ra sao: xoá đánh giá, hay cần một trạng thái "đã giải quyết" riêng kèm người xác nhận?

**Nếu trả lời khác:** `packages/shared/src/utils/gapCriticality.ts` — nhánh `gate.status !== 'Gap'`.

#### ✅ R5-Q34 · ĐÃ QUYẾT 30/10/2026 — SW-47, không hỏi SME · Thế nào là đã "tiếp nhận" một cờ đối chiếu tự động (C3)

**Đã quyết 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** hệ thống tự đặt "REVIEW - possible formula match" khi Formula BOM khớp (đã xây trên danh sách Prohibited); phần áp dụng cho danh sách Caution còn mở ở R5-Q76. Chi tiết và việc còn phải xây: SW-47 trong `Software_Rules.md`. Bản gốc của câu hỏi giữ nguyên bên dưới làm bằng chứng.

**Lộ ra khi rà soát luật SME (04/10/2026, mục B15).** C3: hệ thống tự đối chiếu BOM và gắn cờ. Mục mới ở Gate 7: mọi nhóm bị khớp phải có dòng watch-list đã rời trạng thái mặc định ("No formula match recorded" / "Not assessed"). Hệ thống không tự ghi kết luận.

**Câu hỏi:** Cờ tự động có nên **tự đặt** dòng watch-list sang "REVIEW – possible formula match" không, hay chỉ cần người rà soát cập nhật dòng đó trước Gate 7 như hiện tại?

**Nếu trả lời khác:** `packages/shared/src/utils/gateProgress.ts` — `bomMatchesNotTakenUp`; `gateReadiness.ts` — `sg07-bom-matches-*`.

#### R5-Q35 · Kết quả rà soát claim "Not Approved" ở Gate 3 ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 18(a)) và đã xây 25/11/2026 — phần dưới là lịch sử.** Claim "Not Approved" có thể ở lại như một khái niệm bị loại, nhưng không nằm trong phạm vi Gate 3 đang hoạt động; "Further Information Required" cũng không cho claim đi tiếp; hoặc loại khỏi phạm vi, hoặc sửa/giải quyết rồi rà soát lại. "Approved with Conditions" cần kế hoạch bằng chứng và điều kiện đã được chấp nhận; duyệt ở Gate 3 là duyệt khái niệm, không phải quyền công bố. → **R6-Q26**.

**Lộ ra khi rà soát luật SME (04/10/2026, mục B19).** Câu 27 chấp nhận 4 kết quả nhưng không nói kết quả nào cho claim đi tiếp. Đang chọn: chỉ Approved / Approved with Conditions; "Not Approved" và "Further Information Required" chặn Gate 3 cho tới khi claim được sửa câu chữ (rà soát lại) hoặc bỏ đi.

**Câu hỏi:** Một claim bị "Not Approved" có được giữ lại trong danh sách khi qua Gate 3 (ví dụ như claim còn đang phát triển) không?

**Nếu trả lời khác:** `packages/shared/src/config/claimReview.ts` — `CLAIM_REVIEW_OUTCOMES_PASSING`.

#### R5-Q36 · Technical review cho claim mới ghi bằng những trường nào ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 18(b)) và đã xây 25/11/2026 — phần dưới là lịch sử.** Đúng: kết quả, người rà soát đủ thẩm quyền, ngày, lý do, link bằng chứng. Phê duyệt thư viện hiện hành chỉ dùng lại cho đúng câu chữ và bối cảnh được bao phủ; ghi revision thư viện và xác nhận hợp sản phẩm, bằng chứng, thị trường, kênh; công thức/ứng dụng mới không thừa hưởng chứng minh kỹ thuật chỉ vì câu chữ thư viện khớp. → **R6-Q26**.

**Lộ ra khi rà soát luật SME (04/10/2026, mục B20).** Câu 28(2): claim mới (chưa có trong Claims Library) kích hoạt rà soát Regulatory **và** Technical. Chưa có trường nào cho Technical. Đã thêm 5 trường giống hệt bộ Regulatory của câu 27 (kết quả, người rà soát, ngày, lý do, link bằng chứng).

**Câu hỏi:** Technical review của một claim mới có cần đúng 5 trường như Regulatory review không, hay ít hơn/khác?

**Nếu trả lời khác:** `packages/shared/src/config/registers.ts` — cột `technicalReview*`; `claimReview.ts` — `CLAIM_TECHNICAL_REVIEW_COLUMNS`.

#### R5-Q37 · Ai được ghi nhận "đã duyệt revision" của một claim ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 18(c)) và đã xây 25/11/2026 — phần dưới là lịch sử.** Reviewer Regulatory được ủy quyền duyệt tuân thủ thị trường/câu chữ; reviewer Technical được ủy quyền duyệt chứng minh khi cần; Gate 10 xác nhận các quyết định đó, người duyệt gate không tự có thẩm quyền Regulatory; đóng băng đúng revision đã duyệt, sửa đổi tạo revision mới và rà soát lại; chỉ ký bằng danh tính của reviewer. → **R6-Q26**.

**Lộ ra khi rà soát luật SME (04/10/2026, mục B21).** Câu 26: revision bị khoá khi "nhận Regulatory hoặc Gate 10 approval". Đang chọn: người đại diện Regulatory, hoặc người có quyền quyết Gate 10; và chỉ được ghi tên chính mình.

**Câu hỏi:** Ai có quyền phê duyệt một revision claim?

**Nếu trả lời khác:** `packages/shared/src/utils/claimEvidence.ts` — `REVISION_APPROVAL_CAPABILITIES`.

#### R5-Q38 · "Được duyệt cho thị trường / kênh" đọc ở đâu ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 17(b)) và đã xây 25/11/2026 — phần dưới là lịch sử.** "Complete" là trạng thái công việc, không phải phê duyệt; thêm quyết định dùng claim rõ ràng (Pending · Approved · Approved with Conditions · Not Approved · Withdrawn) kèm revision/wording, SKU/công thức, thị trường, kênh, phê duyệt Technical/Regulatory khi cần, ngày quyết định, hạn chế, ngày rà soát; artwork và publication đọc quyết định cùng revision khớp, một dòng Complete không đủ. → **R6-Q25**.

**Lộ ra khi rà soát luật SME (04/10/2026, mục B22).** Câu 30(c) yêu cầu chặn khi claim chưa được duyệt cho thị trường hoặc kênh. Đang đọc sổ SKU Claims: phải có dòng của claim đó, đúng thị trường, status Completed; nếu cả hai bên ghi kênh thì kênh dự định phải bao gồm kênh dùng.

**Câu hỏi:** Việc một claim được duyệt cho một thị trường/kênh được ghi nhận ở đâu và bằng giá trị nào?

**Nếu trả lời khác:** `packages/shared/src/utils/claimEvidence.ts` — `claimUseBlocker`.

#### R5-Q39 · Khi nào chủ action không được tự đóng action của mình ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 23(b)) và đã xây 26/11/2026 — phần dưới là lịch sử.** Chủ action được hoàn thành và nộp bằng chứng; xác minh độc lập cho Critical/High và action đóng rủi ro an toàn/quy định/claim/phát hành/chất lượng nguyên liệu, chỉ định người xác minh đủ năng lực; action hành chính rủi ro thấp được tự đóng kèm bằng chứng; huỷ action thực chất cần lý do được uỷ quyền và đánh giá tác động. → **R6-Q31** [ASSUMPTION: R5-Q39].

**Lộ ra khi rà soát luật SME (04/10/2026, mục B24).** F8: chủ action không được tự xác nhận đóng "where independent confirmation is required". Không nói khi nào là required. Đang áp cho **mọi** action; riêng action Critical chỉ người nêu, chủ gate hoặc người có quyền quyết gate mới đóng/huỷ được.

**Câu hỏi:** Có loại action nào chủ action được tự đóng không?

**Cập nhật 07/10/2026:** người đóng action (raiser, chủ gate hoặc "authorised reviewer") giờ áp cho **mọi** mức ưu tiên, đúng chữ F8, không còn thu hẹp riêng cho Critical. "Authorised reviewer" đang đọc là người có quyền quyết định gate đó — F8 chưa nói reviewer là ai. **Câu hỏi thêm:** reviewer của một action là ai (vai nào, hay chọn theo từng action)?

**Nếu trả lời khác:** `apps/api/src/projects/projects.service.ts` — `guardNextActions`.

#### R5-Q40 · Thị trường đã bán có được mở lại PIF mà giữ launch approval không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 25) và đã xây 26/11/2026 — phần dưới là lịch sử.** Không ép rút phê duyệt chỉ vì mở bản cập nhật nháp; giữ nguyên PIF/phiên bản đã duyệt và quyết định ra mắt; bản sửa đổi nháp riêng theo CHG, không phát hành khi chưa duyệt; thông tin mới làm suy yếu phiên bản hiện hành thì Regulatory/Quality đình chỉ phê duyệt bị ảnh hưởng và ghi lý do. → **R6-Q33**.

**Lộ ra khi rà soát luật SME (04/10/2026, mục B25).** C5: launch approval cần PIF Approved. Giờ hệ thống từ chối hạ PIF khỏi Approved khi launch approval còn hiệu lực — phải đổi launch approval trước.

**Câu hỏi:** Khi PIF của một thị trường đang bán phải cập nhật (ví dụ do thay đổi công thức), launch approval có phải thu hồi trong lúc đó không?

**Nếu trả lời khác:** `apps/api/src/projects/projects.service.ts` — `setMarketTracks`.

#### R5-Q41 · Bản ghi deviation khi phát hành chưa được duyệt ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 26) và đã xây 26/11/2026 — phần dưới là lịch sử.** Chặn phát hành trong workflow là đủ; nội dung đăng ngoài workflow ghi như deviation, không gắn nhãn đã duyệt về sau; các trường của bản ghi và giữ bằng chứng gốc; chặn Gate 11 bị ảnh hưởng, Gate 12 ghi nhận và rà soát, Critical chặn việc đóng; cảnh báo hết hạn/đến hạn/rút kèm theo dõi disposition. → **R6-Q34**.

**Cập nhật 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** phần đã quyết là SW-48: mỗi phát hành chưa được duyệt có bản ghi deviation riêng. Còn hỏi SME: bản ghi chứa gì, có chặn Gate 11/12 không, có cảnh báo khi hết hiệu lực không. Câu hỏi còn lại như bên dưới.

**Lộ ra khi rà soát luật SME (04/10/2026, mục B23).** F11: *"Releasing without approval generates a deviation/violation record."* App chặn ngay từ đầu: một dòng Published Info không chuyển được sang trạng thái phát hành khi chưa đủ điều kiện, nên trong app không thể có lần phát hành chưa duyệt. Còn thiếu hai trường hợp: nội dung được đăng **ngoài app** mà chưa từng qua quy trình, và nội dung đã phát hành đúng quy trình nhưng **về sau không còn hợp lệ** (claim đổi revision, mục Claims Library bị rút, quá hạn rà soát).

**Đã chọn (chủ dự án, 04/10/2026):** chưa dựng sổ deviation; trong lúc chờ, sự cố như vậy ghi vào sổ CAPA.

**Câu hỏi:** (a) Việc app chặn ngay từ đầu có được coi là đã đáp ứng yêu cầu trong app không? (b) Một bản ghi deviation cần những trường nào? (c) Deviation đang mở có chặn Gate 11 hoặc Gate 12 không? (d) Có muốn app tự cảnh báo khi tài liệu đã phát hành không còn hợp lệ không?

**Nếu trả lời khác:** thêm một `RegisterConfig` mới trong `packages/shared/src/config/registers.ts`, và nếu (c) là có thì thêm một mục readiness ở `gateReadiness.ts`; chú thích tại `publishedInfoViolations` trong `packages/shared/src/utils/claimEvidence.ts`.

#### R5-Q42 · Người tạo phiên bản công thức có được tự xác nhận phân loại Major/Minor không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 23(c)) và đã xây 26/11/2026 — phần dưới là lịch sử.** Không: người khởi xướng đề xuất, một người Technical/Quality khác xác nhận; hộp thoại ghi riêng hai người. → **R6-Q31** [ASSUMPTION: R5-Q42].

**Lộ ra khi rà soát luật SME (04/10/2026, mục C1).** F5: *"the change initiator may propose the classification, but an authorised technical or quality reviewer must confirm it."* Trước đây người xác nhận là một tên gõ tay. Giờ người tạo phiên bản chính là người xác nhận, ghi theo phiên đăng nhập, và phải có quyền Technical hoặc Quality.

**Câu hỏi:** Người đề xuất và người xác nhận phân loại có được là cùng một người (nếu người đó có quyền Technical/Quality) không, hay phải là hai người?

**Nếu trả lời khác:** `apps/api/src/projects/projects.service.ts` — `createFormulaVersion` (`FORMULA_CLASSIFICATION_CAPABILITIES`).

#### R5-Q43 · "Chủ phụ trách" chấp nhận pre-work là ai ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 27) và đã xây 26/11/2026 — phần dưới là lịch sử.** Chủ sở hữu lĩnh vực chấp nhận các mục liên quan khi phase mở, chủ rà soát phase điều phối, Lead chỉ chấp nhận ở lĩnh vực có thẩm quyền và không bao giờ kết luận Safety/Regulatory, đánh dấu từng mục, duyệt hàng loạt chỉ với danh sách tường minh. → **R6-Q35** [ASSUMPTION: R5-Q43].

**Lộ ra khi rà soát luật SME (04/10/2026, mục C4).** F13: pre-work phải được *"the responsible owner"* duyệt và chấp nhận khi phase mở. Không nói là ai. Đang chọn: review owner của phase đó theo phân công dự án, hoặc Project Lead.

**Câu hỏi:** Ai là người chấp nhận pre-work của một phase?

**Nếu trả lời khác:** `apps/api/src/projects/projects.service.ts` — `acceptPreWork`.

#### R5-Q44 · Gate 10–11 theo thị trường: dự án chỉ qua gate khi mọi thị trường sẵn sàng? ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 19(b)) và đã xây 25/11/2026 — phần dưới là lịch sử.** Chọn (ii): Gate 10–12 mở, ký và qua theo từng thị trường sau các điều kiện chung của Gate 1–9; Việt Nam có thể phát hành khi Gate 10 và 11 của riêng nó đạt trong khi Úc còn chờ; Tổng quan hiện từng thị trường và tóm tắt dẫn xuất "một số/mọi thị trường sẵn sàng"; vấn đề chung về công thức/an toàn vẫn ảnh hưởng mọi thị trường liên quan; một thị trường chậm hồ sơ không chặn các thị trường còn lại. → **R6-Q27**.

**Lộ ra khi rà soát luật SME (04/10/2026, mục E3(a)).** E3(a)/Q18: Gate 10–11 vận hành theo từng thị trường. Dự án vẫn chỉ có một bản ghi Gate 10/11, nên ba mục `sg10-reg-approval`, `sg11-gate10`, `sg11-launch` giờ đòi **mọi** thị trường đang hoạt động đã đạt. Không thị trường nào chưa sẵn sàng lọt qua, nhưng một thị trường đã sẵn sàng phải chờ các thị trường khác.

**Câu hỏi:** Một thị trường đã đủ điều kiện có được đi tiếp (launch) trong khi thị trường khác còn chờ không? Nếu có, mình cần cho mỗi thị trường một tiến độ gate riêng.

**Nếu trả lời khác:** `packages/shared/src/config/gateReadiness.ts` — `sg10-reg-approval`, `sg11-gate10`, `sg11-launch`; và mô hình gate theo thị trường (F4).

#### R5-Q45 · Tín hiệu nào kéo review hậu mãi sớm hơn, và claim question nào là "hiệu năng" ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 22(b)) và đã xây 26/11/2026 — phần dưới là lịch sử.** Biến cố bất lợi đáng kể, tín hiệu chất lượng trọng yếu, yêu cầu của cơ quan quản lý hay xu hướng khiếu nại có ý nghĩa kéo review sớm; báo cáo khác ghi để triage; ghi mức độ, ý nghĩa, người rà soát, quyết định leo thang; triage an toàn khẩn không chờ mốc; xu hướng ghi ở Post-Market Sources/CAPA với đủ các trường, không đặt ngưỡng số chung; phân biệt hiệu năng/hiệu quả, an toàn/biến cố, chất lượng/bao bì, quy định, thông tin chung. → **R6-Q30**.

**Lộ ra khi rà soát luật SME (04/10/2026, mục Q10/Q13/Q15).** Q13: review sớm hơn khi có *adverse event, complaint trend, regulatory request hoặc quality signal*. Đang đọc: loại vấn đề 'Safety or adverse event' hoặc 'Quality issue', hoặc nguồn 'Regulator'. 'Complaint trend' chưa có dữ liệu. Q10 chỉ tính claim question *liên quan hiệu năng thật*, nhưng dữ liệu không phân biệt được, nên mọi claim question đều được tính.

**Câu hỏi:** Ba cách ghép trên có đúng ý không? 'Complaint trend' nên được ghi nhận ở đâu? Có cần phân biệt claim question về hiệu năng với claim question khác không?

**Nếu trả lời khác:** `packages/shared/src/utils/gateProgress.ts` — `EARLY_REVIEW_ISSUE_TYPES`, `EARLY_REVIEW_SOURCES`, `PERFORMANCE_ISSUE_TYPES`.

#### ✅ R5-Q46 · ĐÃ QUYẾT 30/10/2026 — SW-49, không hỏi SME · "Controlled action" khi để ngỏ dạng sản phẩm ở Gate 2

**Đã quyết 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** dạng sản phẩm để ngỏ ở Gate 2 ghi bằng trường Confirmed product form, không cần Next Action. Chi tiết và việc còn phải xây: SW-49 trong `Software_Rules.md`. Bản gốc của câu hỏi giữ nguyên bên dưới làm bằng chứng.

**Lộ ra khi rà soát luật SME (04/10/2026, mục Q23(a)).** Q23(a): để ngỏ dạng sản phẩm thì qua Gate 2 "with a controlled action". Đang đòi: có một Next Action (không bị huỷ) ở Gate 5, nơi dạng sản phẩm được chốt. Việc chốt được ghi ở trường mới 'Confirmed product form' trên trang BOM, vì danh sách Gate 2 đã khoá.

**Câu hỏi (cập nhật 15/10/2026):** (1) Trường 'Confirmed product form' đã ghi nhận việc chốt và đã chặn Gate 5, nhưng không có owner, hạn chót hay leo thang. SME vẫn muốn một controlled action giữa Gate 2 và Gate 5, hay trường đó là đủ? (2) Nếu vẫn cần: action đó có cần nằm ở Gate 5, có cần nêu đúng việc chốt dạng sản phẩm, hay chỉ cần có một action bất kỳ?

**Nếu trả lời khác:** `packages/shared/src/config/gateReadiness.ts` — `sg02-product-form-action` (bỏ mục này nếu trường là đủ), `sg05-product-form`. Nếu vẫn cần action, cân nhắc form tạo action ngay ở Gate 2 và tự đóng khi trường Confirmed product form được điền (chưa xây, chờ trả lời).

#### R5-Q47 · "Evidence basis required" bắt buộc ở gate nào ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 28(a)) và đã xây 26/11/2026 — phần dưới là lịch sử.** Đề xuất ở Gate 3, xác nhận kế hoạch trước Gate 5 (quyết định lập kế hoạch có phiên bản), Gate 8 ghi điều đã chứng minh, Gate 10 xác nhận hỗ trợ wording cuối; tác dụng thành phẩm không được miễn chỉ bằng "ingredient-level". → **R6-Q36** [ASSUMPTION: R5-Q47].

**Lộ ra khi rà soát luật SME (04/10/2026, mục Q36(a)).** Q36(a) thêm trường 'Evidence basis required' nhưng không nói bắt buộc ở gate nào. Đang bắt buộc ở Gate 3, cạnh 'preliminary evidence requirement', và vẫn cho qua khi đã ghi nhận "không có claim".

**Câu hỏi:** Trường này phải được điền ở Gate 3, hay muộn hơn (ví dụ Gate 8 hoặc Gate 10)?

**Nếu trả lời khác:** `packages/shared/src/config/gateReadiness.ts` — `sg03-evidence-basis`.

#### R5-Q48 · "Công thức mới" trong trigger scale-up đọc từ đâu ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 7) và đã xây 11/11/2026 — phần dưới là lịch sử.** **(a)** Chọn (iii) liên kết với (ii): dùng danh sách 18 vùng có sẵn; **mỗi vùng ảnh hưởng một mục** ghi chi tiết trước/sau, rủi ro Yes/No/Pending, lý do, pilot/xác minh cần có, bằng chứng, người đánh giá và ngày; ghi một đánh giá "no affected area / no scale-up activity required" đã rà soát khi phù hợp, **danh sách rỗng là chưa đủ**; nhóm các vùng để hiển thị thành quy trình/địa điểm/quy mô · công thức/nguyên liệu · rủi ro hiệu năng khác, giữ nguyên định danh; vùng mở cuối cùng bắt buộc mô tả; thay đổi sau khoá công thức liên kết CHG, làm trước khoá thì có thể liên kết iteration; **chọn vùng kích hoạt đánh giá, không định sẵn kết luận Yes**; bất kỳ mục Pending nào chặn Gate 9; bất kỳ Yes nào cần xác minh đã nêu. **(b)** "New development" ở phạm vi chính hoặc phụ kích hoạt đánh giá bắt buộc; Major reformulation cũng vậy; reformulation khác vẫn cần sàng lọc rủi ro có tài liệu và pilot/scale-up nếu thay đổi có thể ảnh hưởng sản xuất hay hiệu năng; loại thay đổi là trigger, không phải bằng chứng duy nhất. **(c)** Công thức mới phải có đánh giá scale-up/pilot; được ghi kết luận No nhưng **không thể tắt** đánh giá; bỏ pilot riêng cần Quality, Manufacturing và R&I chứng minh tương đương với một quy trình đã đạt, kèm xác minh; một No trơn không thể miễn bằng chứng sẵn sàng sản xuất. **Đã xây:** bảng `scale_up_assessments` (migration `20261111150000`, câu trả lời đơn cũ chuyển thành một mục, cột cũ bỏ); `ScaleUpAssessment` + `scaleUpAssessmentProblems` (`utils/scaleUpAssessments.ts`, một hàm cho màn hình và API); `PUT …/scale-up-assessments`; danh sách `ScaleUpAssessments.tsx` ở tab Gate 9; trigger `scaleUpRiskIdentified` bật khi Major / New development / Reformulation / có vùng được chọn, notAssessed khi danh sách rỗng, doesNotApply chỉ khi chỉ có mục "no affected area" đã rà soát; check mới `scaleUpAssessed` (rỗng = chưa đủ, Pending chặn, mục chưa ghi đủ chưa tính); waiver của công thức mới là ba xác nhận Quality/Manufacturing/R&I, mỗi người giữ function đó xác nhận bằng chính mình, và sửa lý do hay bằng chứng thì rút các xác nhận. Cũng đóng nốt câu 12 Vòng 4 (đã tick, gỡ marker). Chỗ ta đọc không chắc → **R6-Q13**. `npm run verify:scale-up-assessments`. Phần dưới là lịch sử.

**Lộ ra khi rà soát luật SME (04/10/2026, mục A3 (Gate 9)).** A3 Gate 9: scale-up bắt buộc với *new formulas, major reformulations, …*. Đang đọc 'New development' ở loại dự án Gate 1. 'Major reformulation' đã được phủ bởi phiên bản công thức Major.

**Câu hỏi:** "New formula" có tương ứng với loại dự án 'New development' không? 'Reformulation' (không phải Major) có cần tính không?

**Nếu trả lời khác:** `packages/shared/src/utils/gateProgress.ts` — trigger `scaleUpRiskIdentified`.

#### R5-Q49 · Thêm thị trường sau Gate 1 có phải mở lại các gate trước không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 12) và đã xây 13/11/2026 — phần dưới là lịch sử.** SME chọn (3): thị trường thêm sau Gate 1 có track Gate 10–12 riêng và một **đánh giá tác động của Regulatory bắt buộc** (có đầu vào Safety / R&I / Quality khi cần); tới khi xong, thị trường đó không được release, các thị trường đang chạy tiếp tục trừ khi có vấn đề chung. Khác biệt tìm thấy quyết định mở lại gì (Ingredient → Gate 4; Claim/mục đích/đối tượng → Gate 3; Pack/ngôn ngữ/cảnh báo → Gate 6 và Gate 10–11 của thị trường; An toàn/phơi nhiễm → Gate 4 và 7; kèm các gate có điều kiện), "không khác biệt đáng kể" thì ghi kết luận tương đương có chữ ký của Regulatory, tái dùng bằng chứng đã duyệt, không Backtrack. Thị trường thêm là một **bản sửa phạm vi đã duyệt** của baseline Gate 1. → **R6-Q18**. `npm run verify:market-additions`.

**Lộ ra khi rà soát luật SME (04/10/2026, mục Q24/F4).** F4: thêm thị trường tạo track mới, và *"may re-trigger earlier gates if that market differs"*. Giờ thêm thị trường được cả sau Gate 1, không cần Backtrack. Việc mở lại gate trước chưa làm. Bỏ thị trường đã có lịch sử thì phải đánh dấu Withdrawn, không xoá.

**Câu hỏi:** Khi nào việc thêm một thị trường phải mở lại các gate trước, và những gate nào?

**Nếu trả lời khác:** `apps/api/src/projects/projects.service.ts` — `setMarkets`.

#### R5-Q50 · "Approved artwork version" ở Gate 11 đọc những cột nào ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 29) và đã xây 26/11/2026 — phần dưới là lịch sử.** Đọc cả hai sổ: sổ packaging giữ artwork đã duyệt, Released Label Control ghi cái được phép và đang dùng; Gate 11 xác nhận bản đề xuất khớp bản ghi đã duyệt, tên tệp không phải phê duyệt; Yes và ngày phát hành ghi sau triển khai. → **R6-Q37**.

**Lộ ra khi rà soát luật SME (04/10/2026, mục Gate 11).** Trước đây chỉ cần sổ Released Label Control có một dòng bất kỳ. Giờ mỗi dòng phải có 'New label version' và 'New artwork file'.

**Câu hỏi:** "Approved artwork version" nên được chứng minh bằng những trường nào — có cần trạng thái duyệt hay ngày phát hành không?

**Nếu trả lời khác:** `packages/shared/src/config/gateReadiness.ts` — `sg11-artwork`.

#### R5-Q51 · Yêu cầu bao bì theo thị trường ghi ở đâu và chứng minh bằng gì ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 30) và đã xây 26/11/2026 — phần dưới là lịch sử.** Hồ sơ thị trường do Regulatory duy trì (nguồn, ngày hiệu lực, người review); yêu cầu liên kết với checklist packaging/artwork của dự án; Gate 6 đóng việc xác định và phân công, Gate 10 xác minh artwork/hồ sơ cuối, Gate 11 xác minh phiên bản duyệt để phát hành; trống = chưa đánh giá, N/A cần lý do. → **R6-Q38**.

**Cập nhật 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** phần đã quyết là SW-45: ô Pack requirements trống không được hiểu là "không có yêu cầu" (câu 31(b) đã gỡ). Còn hỏi SME: ghi ở đâu và cái gì đóng mục. Câu hỏi còn lại như bên dưới.

**Lộ ra khi rà soát luật SME (04/10/2026, mục A2 (Gate 6)).** A2: mục bắt buộc khi thị trường có yêu cầu riêng về ngôn ngữ, cảnh báo, khai báo thành phần, v.v. Đã thêm trường 'Pack requirements' vào hồ sơ thị trường (Regulatory duy trì); có nội dung là kích hoạt. Bằng chứng là dòng Gate 6 'Artwork/label needs and pack compatibility triggers identified'.

**Câu hỏi:** Yêu cầu bao bì theo thị trường nên do Regulatory ghi trên hồ sơ thị trường như vậy không? Bằng chứng đóng mục nên là gì?

**Nếu trả lời khác:** `packages/shared/src/config/gateReadiness.ts` — `sg06-market-pack`; `MarketProfile.packRequirements`.

#### ✅ R5-Q52 · ĐÃ QUYẾT 02/11/2026 — SW-53, không hỏi SME · Phiên bản Major có mở lại cả Gate 10–12 không

**Đã quyết 02/11/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** các dòng Gate 10–12 của dự án mở lại cùng Gate 4–9 vì chúng là phần tổng hợp của các track theo thị trường; giữ "Proceed" khi phiên bản mới chưa có phê duyệt thị trường nào là nói sai thực tế. Không mất hồ sơ: trạng thái cũ được chụp vào lịch sử Backtrack và track của phiên bản cũ giữ nguyên. Chi tiết: SW-53 trong `Software_Rules.md`. Câu 12(b) đã bỏ khỏi bản gửi SME. Khi kiểm lại (02/11/2026) thấy một phiên bản chỉ tạo được lúc Gate 05 đang mở, nên tình huống "dòng Gate 11 đang Proceed rồi tạo phiên bản Major" không xảy ra trực tiếp: phải Backtrack về Gate 05 trước, và Backtrack đã đưa các dòng đó về chưa bắt đầu. Bản gốc của câu hỏi giữ nguyên bên dưới là lịch sử.


**Lộ ra khi xây F4/Q2 (05/10/2026, mục F4).** A2 nói phiên bản Major mở lại Gate 4–9. F4 (sau đó) nói phiên bản mới có track Gate 10–12 mới cho từng thị trường. Giờ phiên bản Major mở lại Gate 4–12 cho phiên bản mới; track và chữ ký Gate 10–12 của phiên bản cũ được giữ nguyên làm lịch sử.

**Câu hỏi:** Khi có phiên bản Major, bản ghi Gate 10–12 của dự án có mở lại cho phiên bản mới không, hay chỉ track theo thị trường bắt đầu lại?

**Nếu trả lời khác:** `apps/api/src/projects/projects.service.ts` — `createFormulaVersion` (khoảng `fromIdx`).

#### R5-Q53 · Khi nào phiên bản cũ chuyển trạng thái, và lịch review khi hai phiên bản cùng bán ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 5(b)–(e)) và đã xây 11/11/2026.** (b) Bắt đầu chuyển đổi thông thường = phê duyệt triển khai/phát hành thị trường của bản thay thế **ở Gate 11**; chỉ phê duyệt hồ sơ Gate 10 là không đủ; ngày triển khai khác có thể đặt trong kế hoạch chuyển đổi CHG; giữ Active / Transition / Superseded **theo từng thị trường** và suy trạng thái chung của phiên bản từ đó. (c) Thay đổi Minor **không** tự động chuyển đổi ngay: dùng ngày hiệu lực đã duyệt và hệ quả thực tế về tồn kho/phát hành; chỉnh sửa chỉ ở tài liệu (công thức sản xuất không đổi) là một bản sửa tài liệu, không cần chuyển đổi tồn kho; phân loại Minor không bao giờ bỏ một kiểm tra an toàn/pháp lý/phát hành bị ảnh hưởng. (d) Phiên bản chưa từng phát hành có thể được supersede mà không qua chuyển đổi bán hàng/tồn kho; ghi bản thay thế và lý do, xác nhận không có phát hành; giữ lịch sử thử nghiệm và nghiên cứu. (e) Giữ lịch giám sát thị trường và truy vết phiên bản/lô; công thức đã launch bị đổi đáng kể có mốc review hiệu năng/an toàn sớm **riêng**; không khởi động lại hay xoá nghĩa vụ của phiên bản cũ; review chung được phép nếu phân tích nêu rõ từng phiên bản. **Đã xây:** trạng thái từng thị trường `marketVersionState` và trạng thái phiên bản `derivedVersionState` (suy ra khi đọc, `project-mapper`) — không còn ghi `status` ở `setMarketTracks`; Minor không còn tự chuyển (phiên bản cũ vẫn bán ở thị trường của bản Minor kế nhiệm, `versionMarkets`); tuỳ chọn "Documentation-only correction" khi tạo phiên bản (`documentationOnly`, cột mới); phiên bản chưa phát hành chỉ Superseded khi người tạo xác nhận (`confirmNoRelease`, ghi `noReleaseConfirmedBy`); lịch review của thị trường tính từ lần launch **đầu tiên** và không bị dịch khi phiên bản cũ rời thị trường; bản Major launch sau có mốc `F2.0:3m` (và `:1m` nếu giám sát tăng cường) riêng (`versionEarlyMilestones`, `utils/postLaunch.ts`). Chỗ ta đọc không chắc → **R6-Q11**. `npm run verify:formula-supersession` và các ca e2e mới. Phần dưới là lịch sử.

**Lộ ra khi xây F4/Q2 (05/10/2026, mục Q2/F4).** Q2: *"approval of the new version places the old version into Transition in Progress"*. Đang hiểu "approval" là launch approval của phiên bản mới ở một thị trường đang bán phiên bản cũ. Phiên bản chưa từng launch ở đâu chuyển thẳng sang Superseded khi có phiên bản mới, vì không có gì để chuyển tiếp. Thay đổi Minor không mở lại gate, nên track hiện có chuyển sang phiên bản mới, và phiên bản cũ đang bán chuyển ngay sang Transition in Progress. Lịch review hậu mãi vẫn tính theo thị trường, từ ngày launch sớm nhất còn trên thị trường.

**Câu hỏi:** "Approval of the new version" là launch approval ở thị trường đó, hay Gate 10/11 được duyệt? Phiên bản chưa từng bán có được coi là Superseded ngay không? Review hậu mãi có cần tách theo phiên bản không?

**Nếu trả lời khác:** `apps/api/src/projects/projects.service.ts` — `createFormulaVersion`, `setMarketTracks`; `packages/shared/src/utils/postLaunch.ts` — `reviewTracksByMarket`.

#### ✅ R5-Q54 · ĐÃ QUYẾT 30/10/2026 — SW-46, không hỏi SME · Có được ghi nhóm dễ tổn thương mà Target Users ở Cổng 02 không suy ra không

**Đã quyết 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** nhóm dễ tổn thương reviewer tự nhận ra được ghi kèm cảnh báo và lý do, không bắt sửa Target Users trước (đảo một phần đã xây). Chi tiết và việc còn phải xây: SW-46 trong `Software_Rules.md`. Bản gốc của câu hỏi giữ nguyên bên dưới làm bằng chứng.

**Lộ ra khi dựng lại màn Vulnerable-User Assessment (05/10/2026, chủ dự án yêu cầu).** Câu 25(d) đã chốt hai chiều kiểm có độ chặt khác nhau: mâu thuẫn chính xác thì từ chối thẳng, còn nhóm được đổi tên hoặc rộng hơn mà không có Target User tương ứng thì *"cảnh báo kèm lý do tốt hơn là từ chối thẳng, vì người rà soát Safety/Regulatory có thể tự nhận diện bối cảnh một cách độc lập"*. Rule engine và API vẫn đúng như vậy — **chỉ màn hình bị thu hẹp**: bộ chọn nhóm giờ chỉ liệt kê nhóm mà Cổng 02 suy ra. Muốn ghi một nhóm ngoài danh sách đó thì phải sửa Target Users ở Cổng 02 trước. Dòng đã ghi từ trước vẫn hiện, vẫn cảnh báo, vẫn xoá được.

**Lý do thu hẹp:** hai bản ghi tồn tại để khớp nhau, và quyền chọn tự do trên màn này chính là thứ làm chúng lệch nhau. Cái giá là phán đoán độc lập mà câu 25(d) bảo vệ giờ phải đi đường vòng.

**Câu hỏi:** Màn hình có nên giữ đúng câu 25(d) — cho phép nêu một nhóm Cổng 02 không suy ra, kèm cảnh báo và lý do — hay bắt sửa Target Users ở Cổng 02 trước là hành vi mong muốn?

**Nếu trả lời khác:** `apps/web/src/components/VulnerableUserAssessmentTable.tsx` — hiện chỉ có một đường thêm nhóm (nút "Add row" cạnh nhóm còn thiếu trong khối Cổng 02), nên phải thêm lại một bộ chọn mở trên toàn bộ `options` của cột `vulnerableGroup`.

#### R5-Q55 · Stage status có phải Complete trước khi ký gate không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 35) và đã xây 27/11/2026 — phần dưới là lịch sử.** Có: chữ ký Proceed / Proceed with Conditions cần stage Complete, ở cả màn hình (đã có) lẫn máy chủ (`signGateSignOff`, từ 10/10/2026) và nay cả trong `resolveDecision` (mọi quyết định vượt cổng). "Complete" = đánh giá bắt buộc đã xong; action không chặn còn mở vẫn được dưới Proceed with Conditions (đã đúng từ trước). Gap: giữ đánh giá, không xoá để chọn Complete — hành động Resolve (SW-39); thông báo cũ bảo "xoá đánh giá gap" đã đổi. Hold/Backtrack ký ở mọi status. Sửa thực chất sau khi ký làm chữ ký Stale (ký lại có kiểm soát). Đây là luật phần mềm nên không hỏi lại SME.

**Lộ ra khi chỉnh giao diện khối Gate sign-off (05/10/2026, chủ dự án yêu cầu).** Câu 29(1) liệt kê *"gate status and proposed decision"* trong những thứ chữ ký chứng thực, và `status` thật sự nằm trong `GateEvidenceSnapshot`. Hệ quả: ký đủ ba chữ ký khi status còn `In Progress`, rồi mới đổi sang `Complete`, thì `snapshotChanges` báo `Gate status: "In Progress" -> "Complete"` và **cả ba chữ ký thành Stale** — ba người phải ký lại.

**Đang siết:** chữ ký mang quyết định `Proceed` hoặc `Proceed with Conditions` bị chặn cho tới khi status là `Complete`; `Hold`, `Backtrack`, `Reject/Stop` vẫn ký được ở mọi status, vì chúng không khẳng định công việc đã xong. Chỉ siết ở UI — engine và API không đổi, vì câu 29(1) nêu status là bằng chứng được ký mà **không** nói nó phải Complete trước.

**Câu hỏi:** Bắt status phải Complete trước một chữ ký đạt có đúng ý không? Hay cho ký ở mọi status và chấp nhận việc đổi status sau đó làm chữ ký mất hiệu lực?

**Nếu trả lời khác:** `apps/web/src/components/GateSignOffPanel.tsx` — bỏ nhánh `stageIncomplete` trong `blockedReason` và khối `gso-gate-hold`.

#### R5-Q56 · Ba chữ ký gate có phải ba người khác nhau không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 23(a)) và đã xây 26/11/2026 — phần dưới là lịch sử.** Gate 3, 4, 7, 8, 9, 10, 11: ba người khác nhau; gate khác: người chuẩn bị khác người rà soát và người phê duyệt, hai người này có thể là một; một người được chuẩn bị nhiều gate khác nhau. → **R6-Q31** [ASSUMPTION: R5-Q56].

**Lộ ra khi chủ dự án hỏi lại (05/10/2026).** Câu 29(4) chỉ nêu **một** cặp: *"at all gates the reviewer must be a different authenticated person from the preparer"*. D1 còn nới theo chiều ngược: *"where risk is low the same person may prepare several gate records"*.

`assertIndependence` trước đó chặn **thêm hai cặp không có trong câu trả lời nào** — approver ≠ preparer và approver ≠ reviewer — nên trên thực tế bắt buộc **ba người khác nhau ở cả 12 cổng**. Thông báo lỗi còn ghi *"the reviewer and approver must be different people"*, một câu SME chưa bao giờ viết. Đã bỏ cả hai cặp theo yêu cầu của chủ dự án (nguyên tắc: SME không nói thì không cưỡng chế).

**Hệ quả đã nêu rõ với chủ dự án trước khi sửa:** cùng một người giờ được **chuẩn bị rồi tự duyệt** một cổng (có người khác rà soát ở giữa). Vì chữ ký của người duyệt CHÍNH LÀ quyết định cổng, đây là tự phê duyệt công việc của mình — một chốt kiểm soát đã được hạ có ý thức, không phải sơ suất.

**Vẫn giữ:** reviewer ≠ preparer ở mọi cổng, và yêu cầu chức năng độc lập ở 7 cổng trọng yếu (ít nhất một trong hai người rà soát/duyệt phải nắm capability tương ứng). Quy trình nghiên cứu trên người giữ nguyên luật khác-phòng-ban chặt hơn (C2).

**Câu hỏi:** Ba chữ ký có phải ba người khác nhau? Nếu không phải mọi nơi thì ở đâu — chỉ 7 cổng trọng yếu, hay chỉ các quyết định an toàn/pháp lý/claim/xuất xưởng? Và riêng: preparer có được đồng thời là approver không?

**Nếu trả lời khác:** `apps/api/src/projects/projects.service.ts` — `assertIndependence`, thêm lại hai nhánh đã bỏ.

#### R5-Q57 · Gate đã passed có được tạo Next Action mới không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 36) và đã xây 27/11/2026 — phần dưới là lịch sử.** Vấn đề phát hiện sau khi gate qua được ghi ở gate đang mở, mang gate / phát hiện / Change Control gốc, và có thể buộc mở lại gate sớm. → **R6-Q43**.

**Cập nhật 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** phần đã quyết là SW-41: vấn đề phát hiện sau khi gate passed vẫn phải ghi được, ở gate kế tiếp (câu 38(a) đã gỡ). Còn hỏi SME: không còn; điều kiện đã chấp nhận xem R5-Q59. Câu hỏi còn lại như bên dưới.

**Lộ ra khi chủ dự án xem màn Phase (05/10/2026).** `R1-B2` nói *"open actions may exist only if the gate decision is Proceed with Conditions"*, `R2-F8` cho Critical chặn đóng gate. Cả hai nói về action **tồn tại** lúc gate qua, **không** nói về việc tạo mới **sau** khi gate đã qua.

**Đã chặn, cho cả hai quyết định.** Lý do mang tính cơ chế chứ không phải khẩu vị: danh sách action đang mở của gate nằm trong `GateEvidenceSnapshot` (câu 29(1)), nên thêm một action sau khi gate qua làm **cả ba chữ ký thành Stale** — mà gate đã qua thì **không ký lại được** (`isGateUnlocked`), nên lane kẹt vĩnh viễn. Backtrack là lối ra.

**Đã sửa 09/10/2026:** đoạn này từng viết rằng sửa, đẩy trạng thái và đóng action đã có vẫn mở trên gate đã passed. **Sai** — chạy engine thật cho thấy đóng hoặc đổi trạng thái một action còn mở làm chữ ký stale và gate hết passed, nên bị chặn như thêm mới. Hệ quả là gate Proceed with Conditions không đóng được điều kiện của chính nó. Xem R5-Q59, là câu giải quyết việc này.

**Câu hỏi:** Cấm tạo action mới trên gate đã passed có đúng không? Nếu phát hiện việc sau đó thì nên ghi vào gate kế tiếp, hay phải mở lại gate?

**Nếu trả lời khác:** `apps/api/src/projects/projects.service.ts` — vòng kiểm "Creation" trong `guardNextActions`; `apps/web/src/components/NextActionsCard.tsx` — `addBlocked`.

#### ✅ R5-Q58 · ĐÃ QUYẾT 30/10/2026 — SW-40, không hỏi SME · Ai được xoá một Next Action

**Đã quyết 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** chỉ người nêu được xoá một Next Action và việc xoá để lại dấu vết. Chi tiết và việc còn phải xây: SW-40 trong `Software_Rules.md`. Bản gốc của câu hỏi giữ nguyên bên dưới làm bằng chứng.

**Lộ ra khi chủ dự án hỏi lại (07/10/2026).** F8 chỉ nói ai **đóng** action (người nêu, chủ gate hoặc người rà soát được uỷ quyền); không nói gì về **xoá**. Chủ dự án chốt: **chỉ người đã nêu action (Raised by) mới được xoá**, kể cả Project Lead và quản trị viên cũng không. Đó là quyết định dựng, chưa phải luật SME xác nhận.

**Hệ quả:** action cũ chưa có người nêu thì không ai xoá được (chỉ Cancel). Vẫn giữ nguyên các chặn có từ trước: action Critical đang mở không xoá được (phải Cancel để lại dấu vết xác nhận), và action của gate đã passed không xoá được (B4).

**Câu hỏi:** Ai được xoá một Next Action — chỉ người nêu, hay cả Project Lead / quản trị viên, hay không ai (chỉ Cancel)? Có cần giữ dấu vết của action đã xoá không?

**Nếu trả lời khác:** `packages/shared/src/utils/nextActionAccess.ts` — `mayRemoveNextAction`; `apps/api/src/projects/projects.service.ts` — vòng "Removal" trong `guardNextActions`; `apps/web/src/components/NextActionsCard.tsx` — `removeLocked`.

#### R5-Q59 · Thực hiện một điều kiện của gate Proceed with Conditions có làm chữ ký phải ký lại không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 36) và đã xây 27/11/2026 — phần dưới là lịch sử.** Có thể để nguyên chữ ký khi hoàn tất đã xác minh; đổi người phụ trách (đủ năng lực) ghi nhận không duyệt lại; gia hạn, huỷ, hạ ưu tiên, đổi phạm vi / tiêu chí cần đánh giá tác động có thẩm quyền, và mở lại nếu làm yếu kiểm soát. → **R6-Q43**.

**Lộ ra 09/10/2026, khi đối chiếu luật Next Action với snapshot chữ ký.** Câu 29(1) nói snapshot chữ ký gồm *"open actions and conditions"* và *"if evidence within the signed snapshot changes after a signature … the signature becomes stale/invalidated … re-signing is required"*. `R1-B2` nói gate Proceed with Conditions mở gate kế *"while the outstanding actions are tracked"*, tức các action đó phải đóng được. Đọc theo chữ thì hai điều này mâu thuẫn: đóng một điều kiện làm danh sách action còn mở đổi, chữ ký stale, mà gate đã passed không ký lại được (B4). Trước 09/10/2026 hệ thống rơi đúng vào chỗ này — gate Proceed with Conditions không đóng được điều kiện của mình nếu không Backtrack.

**Chủ dự án quyết (09/10/2026), chưa phải luật SME:** các action còn mở lúc ký là **các điều kiện đã chấp nhận**. Thực hiện chúng (đổi trạng thái, đóng, huỷ, đổi người phụ trách, đổi hạn) **không** làm chữ ký stale. Đổi *nội dung* điều kiện thì có: mô tả, gate, hạ priority, xoá, hoặc thêm điều kiện mới. Sau khi gate passed: action đã Closed/Cancelled bị đóng băng hoàn toàn; action còn mở **chỉ được sửa Status, Owner, Due date** — mô tả, gate và priority (cả tăng lẫn giảm) bị đóng băng.

**Câu hỏi:** Có đúng là việc thực hiện một điều kiện sau khi ký không làm chữ ký phải ký lại không? Nếu không, một gate Proceed with Conditions đóng điều kiện của mình bằng cách nào mà không Backtrack?

**Nếu trả lời khác:** `packages/shared/src/utils/gateSnapshot.ts` — `snapshotChanges` (phần điều kiện đã chấp nhận); `packages/shared/src/utils/nextActionAccess.ts` — `nextActionFreeze`, `nextActionFreezeViolation`; `apps/api/src/projects/projects.service.ts` — `guardNextActions`; `apps/web/src/components/NextActionsCard.tsx` — `freezeOf`.

#### R5-Q60 · Action Critical còn mở có chặn cả Proceed with Conditions không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 24(a)) và đã xây 26/11/2026 — phần dưới là lịch sử.** Có: chặn cả Proceed và Proceed with Conditions của gate/phạm vi bị ảnh hưởng; Hold/Backtrack vẫn dùng được; không có ngoại lệ chấp nhận rủi ro. → **R6-Q32**.

**Lộ ra 09/10/2026, khi chủ dự án nhớ lại rằng Proceed with Conditions cho action Critical đi qua.** F8 chỉ nói *"Critical actions must prevent normal gate closure"*. Code hiện đọc "normal" là mọi quyết định: một action Critical còn mở chặn **cả** Proceed with Conditions (`critical-next-actions`, `hardBlock: true`, không được xoá bởi Proceed with Conditions). Cách đọc khác, khớp với trí nhớ của chủ dự án: Critical chặn Proceed thường, còn Proceed with Conditions là đường đóng gate *không bình thường* nên cho qua. Cách đọc hiện tại chưa từng được ghi thành câu hỏi, và cũng chưa có dấu giả định; câu này bù lại.

**Chủ dự án xác nhận giữ cách đọc chặt hơn (09/10/2026):** *"Action Critical còn mở vẫn chặn mọi quyết định"* — kể cả Proceed with Conditions. Đây là quyết định của chủ dự án, chưa phải luật SME, nên câu hỏi vẫn mở. Hệ quả: nâng một điều kiện lên Critical sau khi ký làm gate hết passed và bị chặn; lối thoát duy nhất là đóng hoặc huỷ action đó, vì hạ priority bị đóng băng sau khi gate passed (SW-19).

**Câu hỏi:** Action Critical còn mở có chặn Proceed with Conditions không, hay chỉ chặn Proceed thường? Nếu chỉ chặn Proceed thường thì Critical có cần điều kiện gì thêm (người duyệt, lý do) khi đi qua không?

**Nếu trả lời khác:** `packages/shared/src/utils/gateProgress.ts` — mục `critical-next-actions` trong `gateReadinessChecklist` và `hardGateBlockers`.

#### R5-Q61 · Action Critical đã đóng hoặc huỷ có còn buộc gate dùng Proceed with Conditions không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 24(b)) và đã xây 26/11/2026 — phần dưới là lịch sử.** Không: sau khi xác minh đóng độc lập, Proceed thường khả thi; huỷ cần lý do, uỷ quyền đủ năng lực và xác nhận không còn tồn dư; không huỷ chỉ để gỡ chặn. → **R6-Q32**.

**Chủ dự án chốt (09/10/2026), sau khi có người đề xuất ngược lại.** Một phiên khác từng viết rằng gate từng có action Critical, dù đã đóng hoặc huỷ, vẫn không được Proceed thuần mà chỉ qua được bằng Proceed with Conditions. Chủ dự án bác đề xuất đó và chốt: **khi action Critical đã Closed hoặc Cancelled thì nó không còn chặn gì, gate pass với Proceed thuần** (miễn không còn action mở nào). Căn cứ chủ dự án nêu: *"tôi tôn trọng SME first"* — rà lại toàn bộ câu trả lời của SME thì `R1-B2` chỉ nói action mở chỉ được tồn tại khi quyết định là Proceed with Conditions và *"otherwise all actions should normally be completed before gate closure"*, `F8` chỉ nói *"Critical actions must prevent normal gate closure"* — cả hai nói về action **còn mở**. Không có câu nào buộc một gate từng có vấn đề Critical phải đi bằng Proceed with Conditions.

**Hiện xây như vậy:** chỉ action Critical **đang mở** chặn (`critical-next-actions`). Không có mục nào đọc lịch sử action Critical đã đóng. Việc không thêm ràng buộc đó là cách đọc của chúng ta về việc SME *không* nói, nên cần SME xác nhận chứ không coi là hiển nhiên.

**Câu hỏi:** Sau khi một action Critical đã được đóng hoặc huỷ, gate có được Proceed thuần không, hay vì gate từng mang một vấn đề Critical nên vẫn chỉ được Proceed with Conditions? Một action Critical bị huỷ vì tạo nhầm có tính như đã từng có vấn đề Critical không?

**Nếu trả lời khác:** `packages/shared/src/utils/gateProgress.ts` — mục `critical-next-actions` trong `gateReadinessChecklist` (thêm một mục mềm đọc các action Critical đã đóng hoặc huỷ, được Proceed with Conditions xoá).

#### R5-Q62 · Cột "Release decision" của sổ Stability & Release được nhập ở Gate 9 hay Gate 11 ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 28(b)) và đã xây 26/11/2026 — phần dưới là lịch sử.** Kết luận ổn định/tương thích ở Gate 9; cho phép phát hành theo thị trường/phiên bản ở Gate 11, trường riêng, liên kết bằng chứng Gate 9 và quy trình Quality. → **R6-Q36** [ASSUMPTION: R5-Q62].

**Lộ ra 09/10/2026, khi gắn gate nhập cho từng cột của sổ dùng chung.** Sổ `stabilityRelease` được Gate 9 (kết quả ổn định, tương thích) và Gate 11 (mục "Quality release pathway") đọc. F1 liệt kê ở Gate 9 *"Release-readiness conclusion"* và ở Gate 11 *"Quality release pathway"*, nhưng không nói thẳng cột "Release decision" của sổ do gate nào nhập.

**Chủ dự án không biết và giao chọn cái hợp lý hơn; hiện chọn Gate 11.** Lý do: Gate 9 kết luận mức *sẵn sàng* phát hành (readiness), còn quyết định phát hành thật (release decision) thuộc Gate 11 "Production and Launch", là gate có hard block phát hành theo từng thị trường. Hệ quả: sổ có gate `09/11`, cột `releaseDecision` thuộc Gate 11, các cột kết quả ổn định thuộc Gate 9. Sau khi Gate 9 pass thì các cột kết quả bị đóng băng và không thêm hay xoá hàng được; `releaseDecision` vẫn mở tới khi Gate 11 pass.

**Câu hỏi:** Quyết định phát hành ("Release decision") được ghi ở Gate 9 hay ở Gate 11? Nếu ở Gate 9 thì Gate 11 chỉ kiểm tra lại.

**Nếu trả lời khác:** `packages/shared/src/config/registers.ts` — `stabilityRelease`: `gate`, `referenceGates` và `gate` của cột `releaseDecision`.

#### R5-Q63 · Cột "Product status" của hai sổ watch-list được nhập tới Gate 7 hay chỉ ở Gate 4 ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 4(b)) — đúng như cách đọc của ta.** Gate 4 ghi lần sàng lọc đầu; việc đối chiếu và đánh giá còn hiệu lực suốt quá trình pha chế; Gate 7 đóng vấn đề cho công thức cuối. Tinh chỉnh thử nghiệm trước khi khóa công thức được cập nhật phần sàng lọc mà không mở lại mọi gate trước; một nguyên liệu, mối nguy hay hạn chế mới làm Gate 4 không còn đúng thì phải mở lại phần đánh giá bị ảnh hưởng. Gate 7 là chốt an toàn cuối, không phải giấy phép bỏ qua một thay đổi không an toàn trước đó. Đã xây 11/11/2026: `productStatus` giữ gate '07'; cơ chế mở lại ở dưới (R5-Q76 và R6-Q10). Phần dưới là lịch sử.

**Lộ ra 09/10/2026, cùng đợt.** Câu 6 của Round 4 nói Gate 4 sàng lọc và đưa ra kết luận cho mọi dòng, còn Gate 7 *"phải chính thức đóng mọi vấn đề restricted hoặc caution liên quan đến công thức cuối"*. Cột `productStatus` là kết quả sàng lọc tự động đối chiếu công thức; câu 6 không nói nó được chốt ở gate nào.

**Hiện đọc là Gate 7:** các cột review (người đánh giá, ngày, lý do, hành động liên kết, bằng chứng, disposition Gate 4) thuộc Gate 4 và đóng băng khi Gate 4 pass; `productStatus` và các cột còn lại thuộc Gate 7. Sổ có gate `04/07`. Nếu thực tế công thức đổi sau Gate 4 thì `productStatus` còn phải cập nhật tới Gate 7, nên khóa nó ở Gate 4 sẽ buộc Backtrack vì một việc bình thường.

**Câu hỏi:** Trạng thái sản phẩm so với watch-list được cập nhật tới Gate 7, hay chốt ở Gate 4 cùng các cột review?

**Nếu trả lời khác:** `packages/shared/src/config/registers.ts` — `prohibitedIngredients` và `pbCautionLimits`: `gate` của cột `productStatus`.

#### R5-Q64 · Ma trận an toàn thành phần có cột mã nguyên liệu để nối với dòng công thức không 🔴

**Lộ ra 09/10/2026, khi rà các lỗi cấu hình có từ trước.** Câu 23(b) của Round 4 đòi *"every formula line must show it has been covered and linked to the relevant assessment"*. Check `safetyMatrixCoversFormula` nối từng dòng BOM với một dòng của sổ `formulationSafetyMatrix` theo `rmCode` rồi mới theo tên INCI — nhưng sổ này không có cột `rmCode`, nên nhánh `rmCode` chưa bao giờ khớp và phép nối luôn chạy theo tên INCI. Hai nguyên liệu khác nhau cùng tên INCI (hai nhà cung cấp, hai cấp độ) bị coi là cùng được phủ bởi một dòng.

**Hiện đã thêm cột `rmCode` ("RM code") vào sổ** (chủ dự án chọn 09/10/2026), mọi dòng cũ để trống và vẫn nối được theo INCI như trước. Việc có cột này, và việc dùng nó làm khóa nối ưu tiên, là cách đọc của chúng ta: câu 23(b) chỉ nói "mỗi dòng công thức", không nói khóa nối là gì.

**Câu hỏi:** Mỗi nguyên liệu trong công thức có được nhận diện bằng mã nguyên liệu (cùng mã với Supplier & RM Evidence) khi đối chiếu với ma trận an toàn, hay tên INCI là đủ?

**Nếu trả lời khác:** `packages/shared/src/config/registers.ts` — `formulationSafetyMatrix`: cột `rmCode`; `packages/shared/src/utils/gateProgress.ts` — `uncoveredFormulaLines`: thứ tự khóa nối.

#### R5-Q65 · Sản phẩm không có claim: những sổ nào sau Gate 3 vẫn phải có hàng ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 31) và đã xây 26/11/2026 — phần dưới là lịch sử.** Sản phẩm không claim vẫn cần kế hoạch bằng chứng và quy trình thử áp dụng; công việc đối thủ/khoa học dùng lại hoặc miễn cho phạm vi chỉ hành chính đã xác minh; "no claims" cần kiểm tra nhãn, website, tài liệu khác; bảng 78 sổ có quy tắc, gate và điều kiện thoả riêng. → **R6-Q39**.

**Lộ ra 10/10/2026, khi rà các điều kiện đòi sổ phải có hàng** (40 điều kiện, `registerHasRows` / `registerRowsComplete`). Phần lớn là sổ mà sản phẩm nào cũng có dữ liệu (bao bì, ổn định, ma trận an toàn, nhà cung cấp). Nhưng Round 4 câu 19(d) cho phép một sản phẩm **không có claim**, được ghi rõ bằng sổ claim trống cộng với Key Gate Check claim ở Gate 3 là N/A có lý do (`noClaimsDeclared`), và Gate 3 đã dùng lối thoát đó. Gate 10 thì không: `sg10-claims-register` đòi `skuClaimsPifRegister` có hàng và `sg10-claim-evidence` đòi mọi hàng đủ bằng chứng, nên một sản phẩm không claim qua Gate 3 rồi **không bao giờ qua được Gate 10**.

**Đã sửa 10/10/2026** cho hai mục đó: cho phép `noClaimsDeclared` thay cho hàng claim, cùng điều kiện đã dùng ở Gate 3 (không vacuous: cần sổ claim rỗng và N/A có lý do). Đây là mở rộng lời SME sang gate sau, tín hiệu rất rõ vì không có nó thì sản phẩm không claim không thể hoàn tất.

**Chưa sửa, vì không chắc đây có phải là sổ bắt buộc hay không** (cả ba đều do tài liệu v2 của chuyên gia hoặc F1 đặt là Mandatory):
- `evidencePlanProspective` ở Gate 5 và `evidenceTestProtocol` ở Gate 8: kế hoạch và quy trình thử bằng chứng. Sản phẩm không claim vẫn cần thử an toàn và ổn định, nhưng có thể không cần kế hoạch bằng chứng cho claim.
- `competitorLandscape` ở Gate 3 (`sg03-npd-competitor-content`; mục lặp lại ở Gate 5 đã bỏ 19/10/2026 vì workbook ghi Step 2 chỉ ở SG03): không có ngoại lệ cho dự án chỉ hành chính (Administrative-only = Yes), trong khi `sg03-benchmark` lại có ngoại lệ đó.

**Câu hỏi:** với một sản phẩm không có claim, và với một thay đổi chỉ hành chính, sổ nào trong ba sổ trên vẫn bắt buộc có hàng?

**Nếu trả lời khác:** `packages/shared/src/config/gateReadiness.ts` — `sg10-claims-register`, `sg10-claim-evidence` (đã sửa), `sg05-npd-evidence-plan`, `sg08-npd-evidence-protocol`, `sg03-npd-competitor-content`.

**Cập nhật 10/10/2026 — danh sách đầy đủ.** Câu hỏi gửi SME (Câu 33 của bản nháp vòng 5) nay liệt kê **cả 82 sổ** (còn **76** từ 19/10/2026, sau khi bỏ bốn sổ tham chiếu của Roadmap và Sheet 6 và hai bảng ký gõ tay của Needs và Target Product — nhóm D còn 32, nhóm E còn 26), chia theo giả định hiện tại: **A** 14 sổ bắt buộc có hàng · **B** 2 sổ được trống nếu dự án ghi "không claim" · **C** 2 sổ được trống nhưng phải có xác nhận đã xem · **D** 34 sổ tham chiếu có sẵn hàng · **E** 30 sổ không gate nào đòi hàng. Nhóm A phải khớp đúng 13 sổ ghim trong `verify:empty-registers` (cộng `regulatoryChecklistStatus`, đòi một hàng cho mỗi thị trường qua `marketChecklistRecorded`), nên thêm một điều kiện bắt buộc-có-hàng cho sổ mới sẽ làm test fail cho tới khi có người trả lời "sổ này có thể trống không". Nếu SME đổi nhóm của sổ nào, sửa điều kiện tương ứng trong `gateReadiness.ts` và danh sách ghim trong `packages/shared/scripts/verify-empty-registers.ts`.

#### R5-Q82 · Product / Sample Feedback: một dự án có nhiều mẫu được panel chấm không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 42) và đã xây 27/11/2026 — SME trả lời CÓ: hỗ trợ cả hai kiểu, một nhật ký với Sample ID bắt buộc, màn so sánh không trộn số tổng, liên kết CHG hợp lệ hoặc "không áp dụng" kèm lần lặp trước khoá.** → **R6-Q49**. Phần dưới là lịch sử.

**Lộ ra 27/10/2026, khi chủ dự án thấy app thiếu khối "SAMPLE UNDER EVALUATION" của sheet và hỏi "PANEL FEEDBACK LOG (one row per tester per sample)" có ngụ ý nhiều mẫu không.** Sheet chỉ vẽ một khối mẫu (Product / SKU, Product Family, Development stage, Linked Change ID, Sample / batch code, Formula version, Date samples issued, Panel coordinator) và một bảng log không có cột nào ghi mẫu nào; chữ "per sample" gợi ý mỗi tab Excel là một mẫu và muốn thử mẫu khác thì sao chép tab. App không có thao tác sao chép tab.

**Hiện chạy theo (chủ dự án đồng ý 27/10/2026):** một dự án có thể có nhiều mẫu. Mỗi mẫu có đủ 8 ô của khối trên (nhập tay), mỗi phản hồi của tester thuộc về một mẫu, và số liệu tổng hợp cùng danh sách chỉ tính cho mẫu đang chọn. Dự án chỉ có một mẫu thì dùng như một khối duy nhất; mẫu đầu tiên được lưu khi điền khối hoặc khi thêm phản hồi đầu tiên. Dữ liệu cũ gom vào một mẫu mặc định mang tên sản phẩm của dự án.

**Câu hỏi:** (a) một dự án có thử nhiều mẫu với panel nội bộ không, và nếu có thì thường là nhiều phiên bản công thức nối tiếp nhau hay nhiều biến thể cùng lúc? (b) mỗi mẫu có bảng log riêng, hay một bảng log chung có thêm cột "mẫu"? (c) Linked Change ID của mẫu nên liên kết tới bản ghi Change Control (liên quan R5-Q19) hay chỉ là mã ghi tay?

**Nếu trả lời khác:** sửa `FeedbackSample` trong `packages/shared/src/types/index.ts`, bảng `feedback_samples` và trang `ProductFeedback.tsx` [ASSUMPTION: R5-Q82].

#### R5-Q80 · "Incomplete — evidence review required": hiện bằng ô trống thay vì một giá trị lưu ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 41) và đã xây 27/11/2026 — SME trả lời KHÔNG: phải lưu thành trạng thái mặc định tường minh, đảo cách làm dưới đây; phần dưới là lịch sử.** Sáu tình trạng bằng chứng được lưu, cờ Approved for Use suy ra, chấp nhận có điều kiện cần đủ điều kiện. → **R6-Q48**.

**Lộ ra 27/10/2026, khi chủ dự án hỏi vì sao cột Evidence review status của Supplier & Raw Material Evidence cần một giá trị nghĩa giống hệt ô trống cộng ô Approved for use chưa tích.** Đáp án D4 (Vòng 3) đòi dòng stub từ Cosmetri phải được "ghi rõ" là chưa đủ bằng chứng, không mặc định Approved for Use, hiện trong readiness và chặn Gate 4. Bản trước đáp ứng bằng cách lưu chuỗi "Incomplete — evidence review required" làm giá trị mặc định của mọi dòng mới.

**Hiện chạy theo:** cột để trống mặc định và chỉ còn hai giá trị thật (**Conditionally accepted — controlled action open**, **Considered — not used in this formula**, đều đã xác nhận ở Vòng 4 câu 31). Ô trống hiện chữ "Incomplete — evidence review required" làm chữ gợi ý. Mọi điều kiện của D4 vẫn giữ: không mặc định Approved, hiện trong readiness, chặn Gate 4 (luật vốn đã coi trống như chưa kết luận). Các dòng đã lưu chuỗi cũ được chuyển thành trống.

**Câu hỏi:** chữ "Incomplete — evidence review required" chỉ hiện như nhãn gợi ý của ô trống (không phải một lựa chọn người dùng thấy trong danh sách) có thỏa yêu cầu "ghi rõ" của D4 không?

**Nếu trả lời khác:** khôi phục giá trị vào `RM_EVIDENCE_STATUS_OPTIONS` và `defaultValue` của cột `evidenceStatus` trong `packages/shared/src/config/registers.ts` [ASSUMPTION: R5-Q80].

#### R5-Q79 · Artwork / Label Review Checklist: năm dòng "Correct names for PI" và gate khoá của bảng ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 40) và đã xây 27/11/2026 — phần dưới là lịch sử.** Năm dòng là danh sách tham chiếu công ty (R&I duy trì, Regulatory và chủ thương hiệu duyệt) rời khỏi checklist; tám kiểm tra còn lại, dòng Tags là kiểm tra tên PI; Gate 6 xác định, Gate 10 rà soát regulatory / claims, Gate 11 hoàn tất. → **R6-Q47**.

**Lộ ra 27/10/2026, khi chủ dự án thấy trang Packaging Specs & Artwork Evidence thiếu bảng ARTWORK / LABEL REVIEW CHECKLIST của sheet.** Bảng có 8 dòng chuẩn (bảy mục rà soát và dòng "Tags for Proprietary Extracts on Labels") theo đúng cột của sheet, rồi 5 dòng "Correct names for PI" đặt **dưới cùng tiêu đề nhưng dùng cột khác nghĩa**: ô "Requirement" ghi tên INCI (ví dụ "Salvia microphylla water extract") và ô "Evidence link" ghi tên thương mại phải in (ví dụ "Salvotect™ (MBc Research Parks PI)"), không có Owner hay Status.

**Hiện chạy theo:** ghép hai ô thành một yêu cầu, "tên INCI → tên phải in", để ô Evidence link của các dòng đó vẫn để trống cho người dán link thật (đặt tên thương mại vào ô Evidence link sẽ làm bảng trông như đã có bằng chứng). Bảng là sổ cố định, khoá theo cùng gate với bảng Packaging Component Evidence cùng sheet (06/10/11). Chưa có điều kiện readiness nào đọc bảng này.

**Câu hỏi:** (a) năm dòng tên PI là danh sách tên phải in (tham chiếu), hay là năm mục phải được rà soát như bảy mục trên (cần Owner, Status)? (b) bảng rà soát này nên là điều kiện bắt buộc của gate nào (đặc biệt "Final proof release")? (c) tên thương mại ghi ở đây có phải là nguồn chuẩn mà claim và nhãn phải khớp không?

**Nếu trả lời khác:** sửa `artworkLabelReviewChecklist` trong `packages/shared/src/config/registers.ts` [ASSUMPTION: R5-Q79], và thêm điều kiện vào `gateReadiness.ts` nếu bảng trở thành bắt buộc.

#### R5-Q78 · Batch Formula Trace: Trace ID do ứng dụng thêm để Shipment Label & Batch Verification chọn được một dòng ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 39) và đã xây 27/11/2026 — phần dưới là lịch sử.** Giữ Trace ID; một lô dùng nhiều dòng; lựa chọn hiện lô / SKU / công thức / ngày; dòng trùng thật gắn cờ; tham chiếu cũ không khớp được giữ. → **R6-Q46**.

**Lộ ra 27/10/2026, khi chủ dự án hỏi ô "Batch Formula Trace ref" có phải là ô chọn một giá trị của Batch Formula Trace không.** Workbook để cột đó là ô gõ tự do và sheet Batch_Formula_Trace không có cột nào định danh một dòng, nên không có gì để chọn.

**Hiện chạy theo:** thêm cột **Trace ID** (BT-001, BT-002…, ứng dụng sinh, không gõ) vào Batch Formula Trace; ô ref của Shipment Label & Batch Verification là ô chọn trong các Trace ID đó. Cột này không có trong workbook. Giá trị gõ tay cũ không khớp mã nào nên hiện trống cho tới khi chọn lại.

**Câu hỏi:** (a) mỗi dòng Batch Formula Trace có nên được gọi bằng một mã như vậy không, hay "ref" vốn là Batch / lot no. (có thể trùng giữa các SKU)? (b) nếu là Batch / lot, thì một lô dùng cho nhiều SKU thì ref trỏ vào dòng nào?

**Nếu trả lời khác:** sửa cột `traceId` và `batchTraceRef` của `batchFormulaTrace` / `labelShipmentVerification` và mục `batchFormulaTrace` trong `AUTO_ROW_IDS` ở `packages/shared/src/config/registers.ts` [ASSUMPTION: R5-Q78].

#### R5-Q77 · Artwork Change Control ref: trỏ vào bản ghi nào, và 8 cột "ref" thay đổi còn lại ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 38) và đã xây 11/11 – 27/11/2026 — phần dưới là lịch sử.** Trỏ vào bản ghi CHG chính (FC cũ là alias), trigger / loại là trường riêng, một nhãn có thể liên kết nhiều CHG, Gate 11 kiểm mọi liên kết, tham chiếu cũ không khớp được giữ và gắn cờ. → **R6-Q45** (và R6-Q17 cho phần đã xây cùng câu 11).

**Lộ ra 27/10/2026, khi làm ô "Batch Formula Trace ref" thành ô chọn và chủ dự án muốn làm tương tự cho "Artwork Change Control ref" của Released Label vs Current Artwork Register.** Sheet Artwork_Change_Control của workbook không phải sổ ghi từng lần đổi artwork mà là bảng quy tắc cố định gồm 5 trigger (lỗi artwork, đổi công thức ảnh hưởng nhãn, cập nhật quy định, đổi nội dung claim, lệch nhãn đã phát hành so với ảnh thị trường), nên không có dòng nào để một "ref" trỏ vào. Bản ghi thay đổi thật nằm ở trang Change Control & Communication (mã CHG-xxx), mà trang đó không phải register.

**Hiện chạy theo:** ô gõ tự do, chỉ đổi nhãn từ "Artwork_Change_Control ref" thành "Artwork Change Control ref". Tám cột tham chiếu thay đổi khác (`changeControlCommId`, `changeRegisterId`, `linkedChangeId` ×2, `artworkChangeRef`…) cũng là ô gõ tự do; cách các sổ thay đổi liên kết với nhau đang chờ R5-Q19.

**Câu hỏi:** (a) "Artwork Change Control ref" là mã bản ghi Change Control chính thức (CHG-xxx) hay chỉ cho biết lần đổi này thuộc trigger nào trong 5 trigger? (b) nếu là bản ghi, cả tám cột "ref" thay đổi có cùng trỏ về một bản ghi Change Control không? (c) một thay đổi artwork có thể liên quan nhiều bản ghi không?

**Nếu trả lời khác:** đổi kiểu cột `artworkChangeRef` (và các cột cùng nhóm) trong `packages/shared/src/config/registers.ts` [ASSUMPTION: R5-Q77]; liên quan R5-Q19.

#### R5-Q76 · Product status của Prohibited Ingredients: ứng dụng tự đặt REVIEW khi Formula BOM có khớp ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 4(a)) và đã xây 11/11/2026.** Có — tự động đánh dấu khớp tiềm năng trên **cả hai** danh sách (câu hỏi (c) ở dưới); giữ kết quả đối chiếu **tách khỏi** disposition của reviewer, kèm phiên bản công thức/danh sách và cơ sở khớp; công thức đổi làm cơ sở đổi thì **kết luận trước đó phải được đánh dấu để đánh giá lại, kể cả khi người đã chọn một trạng thái**. **Đã xây:** `deriveRegisterRows` (`utils/registerDerived.ts`) áp cho cả `prohibitedIngredients` và `pbCautionLimits` (thêm lựa chọn "REVIEW - possible formula match" cho danh sách Caution; `WATCHLIST_KINDS` nêu trạng thái "chưa khớp" của từng danh sách); cột dẫn xuất `matchBasis`, `matchedAgainst`, `reassessmentNeeded`, `basisAtReview` và `formulaMatchCount` cho cả hai; `snapshotWatchlistBasis` ghi cơ sở khớp khi reviewer ghi classification hoặc ngày review (server ghi, client gửi gì cũng bị bỏ); `watchlistConclusionStale` đánh dấu kết luận lỗi thời mà **không ghi đè** lựa chọn của người. Hiệu lực: `watchlistDispositioned` (Gate 4) không còn thoả cho dòng lỗi thời — nên Gate 4 đã pass sẽ **mở lại** khi một nguyên liệu mới khớp; Gate 7 có thêm điều kiện `reassessmentNeeded` cho cả hai danh sách (và REVIEW vào badValues của Caution). Cách ta đọc "cơ sở khớp", "phiên bản danh sách" và cách xoá cờ → **R6-Q10**. `npm run verify:watchlist-reassessment`. Phần dưới là lịch sử.

**Cập nhật 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** phần đã quyết là SW-47: hệ thống tự đặt REVIEW trên danh sách Prohibited được chốt. Còn hỏi SME: danh sách Pregnancy / Breastfeeding Caution có áp dụng không. Câu hỏi còn lại như bên dưới.

**Lộ ra 26/10/2026, khi chuyển công thức của workbook vào ứng dụng.** Công thức H của sheet Prohibited_Ingredients tự điền "REVIEW - possible formula match" khi có khớp và "No formula match recorded" khi không. Trước đây ứng dụng để người chọn trạng thái này; chủ dự án quyết định ứng dụng tự đánh giá, vì để người chọn thì họ có thể để "No formula match recorded" trong khi BOM có nguyên liệu khớp. "REVIEW - possible formula match" nằm trong các trạng thái bị gắn cờ (Round 4 câu 32(a)), nên Gate 4 và các quy tắc của dòng bị gắn cờ (Next Action, người rà soát, thẩm định) áp dụng ngay.

**Hiện chạy theo:** chỉ hai trạng thái do máy ghi mới tự đổi. Có khớp và dòng chưa có kết luận của người (trống hoặc "No formula match recorded") → REVIEW; hết khớp mà đang REVIEW → "No formula match recorded". Kết luận người đã chọn ("Not present - evidence linked", "Present within restriction", "Prohibited - remove", các trạng thái Needs … Review) được giữ nguyên, và đó là cách xoá một khớp giả. Số khớp tính bằng bộ so khớp CAS rồi từ khoá của ứng dụng (bảng mẫu theo follow-up F3), không phải tìm chữ như công thức Excel. Danh sách PB Caution **không** tự đặt trạng thái: nó không có trạng thái "có thể khớp", và Gate 4 cố ý chỉ chặn các trạng thái chuyển Safety/Regulatory.

**Câu hỏi:** (a) một khớp do máy tìm ra có nên tự chặn Gate 4 cho tới khi người ghi kết luận không? (b) kết luận nào của người đủ để xoá một khớp (hiện: mọi trạng thái người chọn ngoài hai trạng thái máy ghi)? (c) danh sách PB Caution có cần một trạng thái "có thể khớp" tương tự không?

**Nếu trả lời khác:** sửa `screenedProductStatus` trong `packages/shared/src/utils/registerDerived.ts` [ASSUMPTION: R5-Q76].

#### R5-Q75 · Safety decision của Ingredient-Level Safety Matrix: ứng dụng tự đặt "Needs Review" / "No listed match" (cả hai chỉ do máy đặt), "Needs Review" không phải kết luận 🔴

**Lộ ra 26/10/2026, khi chuyển các cột của ma trận thành công thức theo workbook.** Trong workbook, Safety decision là công thức: nguyên liệu khớp danh sách cấm hoặc PB caution thì "Needs Review", không khớp thì "No listed match". Round 4 câu 23(b) lại nói mọi nguyên liệu trong công thức cuối phải có một **safety disposition**, và Gate 7 đọc cột này.

**Hiện chạy theo (chủ dự án quyết định 26/10/2026):** ứng dụng tự đặt hai giá trị của công thức khi người chưa kết luận (trống hoặc "Not Started"): có khớp → "Needs Review", không khớp → "No listed match". "Needs Review" chỉ do máy đặt, người không chọn được; muốn bỏ một kết luận đã chọn thì bấm nút "Clear decision", ô về giá trị máy tính, và khi hết khớp "Needs Review" tự đổi thành "No listed match". Kết luận của người (Approved, Conditional, Rejected, Not Applicable) được giữ nguyên. Quyền đổi giá trị này là của những người được gán cho register (SW-34), không quy định riêng theo từng dòng. **"Needs Review" không được coi là kết luận**: Gate 7 chặn nguyên liệu còn "Needs Review" và nêu lý do theo từng nguyên liệu. "No listed match" thì được coi là có giá trị, nhưng Gate 7 vẫn đòi người ghi Coverage route (và Assessment referenced với ba route không phải đánh giá riêng), nên một nguyên liệu không khớp vẫn không qua nếu chưa ai ghi cách bao phủ.

**Câu hỏi:** (a) với nguyên liệu không khớp danh sách nào, "No listed match" tự động có đủ làm safety disposition của câu 23(b), hay người phải ghi một kết luận? (b) một nguyên liệu khớp danh sách cấm (không phải PB caution) có cần xử lý khác "Needs Review" không?

**Nếu trả lời khác:** sửa `screenedSafetyDecision` trong `packages/shared/src/utils/safetyMatrixSync.ts` và tập `blankValues` của mục `sg07-conclusion` trong `packages/shared/src/config/gateReadiness.ts` [ASSUMPTION: R5-Q75].

#### R5-Q74 · Chức năng ở cột Owner của hàng cố định tương ứng người nào của dự án ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 37) và đã xây 06/11 – 27/11/2026 — phần dưới là lịch sử.** Chức năng tường minh, Quality / Packaging không còn là Production Support / Sales Manager, chức năng nào chưa có người hiện Unassigned và không thay bằng Lead, ma trận quyết định của từng vai và lịch sử người giữ được ghi lại. → **R6-Q44** (và R6-Q3 cho việc hạn chế người được chọn).

**Lộ ra 26/10/2026, khi chủ dự án muốn cột Owner của các hàng cố định (ví dụ "Project owner") ghi thêm người cụ thể ("Project owner — Chris").** Workbook ghi chức năng, không ghi người, vì một file Excel không có dự án để lấy tên. Trên một dự án, mỗi chức năng khớp với một vai trong danh sách review (13 vai); workbook không nói chức năng nào là vai nào.

**Hiện chạy theo (chỉ để hiển thị, không ảnh hưởng quy tắc hay quyền):** Project owner → Project Manager · R&I → R&I · Regulatory → Regulatory Affairs Manager · Quality → Production Support (Quality) · Packaging → Packaging · Marketing, Sales → Project Lead (Sales & Marketing) · Procurement → Raw Material · Formulation, NPD → Technical Services. Chức năng không khớp (Safety, Clinical, Claims, Finance, Legal, Manufacturing, Artwork…) hiển thị nguyên chữ, không gán người.

**Câu hỏi:** (a) các cặp trên có đúng không — đặc biệt Project owner có phải Project Manager, và Quality có phải Production Support? (b) các chức năng chưa khớp (Safety, Clinical, Claims, Finance…) thuộc vai nào, hay không có người cố định?

**Cập nhật 06/11/2026 (cuối), chủ dự án đổi bốn nhãn vai khu vực về đúng chữ workbook** (rà soát thấy bốn chức danh thay chúng ngày 27/08 không có trong workbook hay lời SME): Technical Services → **Formulation**, QA & Regulatory Affairs → **Quality & GMP**, Raw Material Coordinator → **Raw Material Operations**, Logistics & Supply Chain Manager → **Supply Chain**; nhóm sidebar đổi theo. Vì vậy ô Owner "Formulation" và "NPD" nay hiện **"Formulation — <tên>"** thay cho Technical Services.

**Cập nhật 06/11/2026 (sau nữa), chủ dự án quyết thêm hai điều:** (1) "Formulation" và "NPD" ở ô Owner là một vai (người giữ làm cả hai): ô Owner hiện **"<tên vai> — <tên>"** (xem cập nhật cuối ở trên), và "Formulation / NPD" chỉ hiện một lần (`OWNER_FUNCTION_DISPLAY` trong `reviewers.ts`); (2) **Sales & Marketing là một vai riêng, không phải Project Lead của dự án**: nhãn vai khu vực `sales-marketing` đổi từ "Project Lead · Sales & Marketing" thành **Sales & Marketing** (nhóm sidebar cùng tên), và các ô Owner Marketing / Sales đọc vai này. (3) **"Project owner" là một vai riêng, không phải Project Manager hay Project Lead** (chủ dự án chọn phương án A, 06/11/2026): workbook ghi "Project owner" ở khoảng 25 ô Owner mà không nói là ai, và SME tách nó khỏi Project Lead (câu 27) và Project Manager (câu 37(a): chỉ chấp nhận nếu người đó là "nominated accountable owner"). Form New Project có thêm ô **Project owner** (bắt buộc, do Lead nêu tên, có thể trùng Project Manager); ô Owner "Project owner" đọc ô này. Dự án có từ trước chưa có ô này nên hiện "Unassigned" cho tới khi Lead nêu tên qua thẻ Project team (`LEAD_ASSIGNABLE_ROLE_KEYS`, `PUT …/function-assignees`). Cả ba cặp ánh xạ có điều kiện của câu 37(a) nay đã có quyết định của chủ dự án.

**Lỗi sửa cùng ngày:** các vai khu vực tạo từ form chỉ lưu tên chứ không lưu tài khoản, nên xác nhận N/A theo Quality, Regulatory hoặc R&I sẽ bị báo nhầm "chưa ai được gán". `holdsRole` (`readinessAck.ts`) nay khớp theo tài khoản nếu có, theo tên nếu chỉ có tên.

**Cập nhật 06/11/2026 (sau): chủ dự án quyết "Regulatory Affairs Manager" và "Regulatory" là một vai** — vai khu vực `regulatory` mang nhãn Regulatory, bỏ ô chức năng Regulatory trùng, ô Owner "Regulatory" và xác nhận N/A cùng đọc một người (migration `20261106140000_regulatory_is_area_role`).

**Cập nhật 06/11/2026 — SME đã trả lời (câu 37), phần đã làm:** (1) Quality **không** phải Production Support và Packaging **không** phải Sales Manager: hai chức năng này nay trỏ tới chức năng Quality và Packaging / Artwork do Lead gán, không còn trỏ tới hai vai khu vực mang chức danh đó. (2) Chức năng chưa ai giữ hiện "Unassigned" cạnh tên chức năng ở ô Owner (Safety, Clinical, Quality, Manufacturing, Packaging / Artwork, Artwork, Finance, Legal). (3) Các chức năng ở 37(b) đều có ô trên form New Project và dòng trong Project team (tùy chọn, Lead gán sau). **Còn giữ nguyên, chờ SME:** Project owner → Project Manager (SME: chỉ chấp nhận nếu người đó là chủ trách nhiệm được chỉ định), Formulation/NPD → Technical Services (SME: đối chiếu với phạm vi thực của người đó), và "Claims" để nguyên chữ vì không biết là Technical hay Regulatory Claims. **"Correct misleading form labels" (chủ dự án chỉ ra hai nhãn, 06/11/2026) — đã làm:** "Production Support" (vai `quality`) đổi thành **Quality** và "Sales Manager" (vai `packaging`) đổi thành **Packaging / Artwork** trên form New Project, thẻ Project team, popup Reviewers và nhóm sidebar. Chủ dự án xác định đây là cùng một vai nên đây là quyết định của chủ dự án; nếu SME nói khác, đổi `label` của hai dòng trong `REVIEW_ROLES` và `title` của hai nhóm trong `registers.ts`.

**Nếu trả lời khác:** sửa bảng `OWNER_FUNCTION_ROLES` trong `packages/shared/src/config/reviewers.ts` [ASSUMPTION: R5-Q74].

#### R5-Q73 · Điều kiện (c) của chuẩn bằng chứng — hồ sơ tìm tài liệu "đầy đủ, có ngày, có link": nằm ở trang nào, và thế nào là đầy đủ ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 34) và đã xây 27/11/2026 — phần dưới là lịch sử.** → **R6-Q42**.

**Lộ ra 19/10/2026, khi chuyển Sheet 6 thành trang tham chiếu và hỏi câu quy tắc của nó đang được thực thi bằng cách nào** (xem R5-Q71). Hiện chỉ trang Needs & Scientific Basis có bảng Literature-Search Method (5 hàng cố định: PubMed, Cochrane, ClinicalTrials.gov, Patent, Supplier / grey literature; các cột chuỗi tìm, ngày tìm, tiêu chí gồm/loại, số bản ghi, ghi chú). Competitor Landscape, Target Product & Tech, Evidence Plan & Claim Support và Ingredient Monograph **không có** bảng tìm tài liệu nào. Không mục readiness nào đọc bảng của Needs, nên điều kiện (c) **chưa bị kiểm tra ở đâu**.

**Hiện chạy theo:** không thực thi; chuẩn chỉ hiện ở trang tham chiếu và người dùng tự giữ.

**Câu hỏi:** (a) hồ sơ tìm tài liệu có cần cho **từng** sheet trong 1–5 và mọi sheet claim, hay một hồ sơ cho cả dự án (bảng của Needs) là đủ? (b) "đầy đủ" nghĩa là những cột nào bắt buộc điền — cơ sở dữ liệu, chuỗi tìm, ngày, tiêu chí gồm/loại, số bản ghi, DOI/PMID, link https? (c) 5 cơ sở dữ liệu cố định có phải đều bắt buộc, hay chỉ những cơ sở đã được dùng?

**Nếu trả lời khác:** thêm (hoặc nối) bảng tìm tài liệu vào các trang chưa có và một mục readiness đọc nó ở `packages/shared/src/config/gateReadiness.ts`; bảng hiện có là `needsLiteratureSearchMethod` trong `packages/shared/src/config/registers.ts` [ASSUMPTION: R5-Q73].

#### R5-Q72 · Điều kiện (a) và (b) của chuẩn bằng chứng — Grade và kiểm tra transferability: ghi ở đâu, và "suy luận thì tối đa Grade C" có do phần mềm chặn không ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 34) và đã xây 27/11/2026 — phần dưới là lịch sử.** → **R6-Q42**.

**Lộ ra 19/10/2026** (cùng lượt với R5-Q71, Q73). (a) Sổ claim có cột Evidence grade (chọn A–E) ở Gate 08, nhưng **không có mục readiness nào đọc nó**; các bảng claim khác chỉ có cột Evidence level là ô chữ tự do. (b) **Không có trường nào** ghi kết quả 6 phép thử transferability hay cờ "suy luận"; gần nhất là ô chữ tự do "Inference vs proof" ở Ingredient Monograph. Câu quy tắc của workbook còn nói: nếu BẤT KỲ phép thử nào trượt, claim là suy luận, **tối đa Grade C**, và chỉ được dùng cách nói "designed to".

**Hiện chạy theo:** không thực thi. Một claim để trống Grade, không có cờ transferability, vẫn qua gate.

**Câu hỏi:** (a) claim phải có Grade trước khi qua gate nào, và có áp cho "need" ở Sheet 1 không? (b) kết quả transferability ghi thế nào — sáu ô đạt/trượt (Same active, dose, vehicle, exposure, endpoint, combination effect) hay một cờ chung "đạt / suy luận"? (c) khi có phép thử trượt, phần mềm có phải từ chối Grade A và B, và yêu cầu cách nói "designed to" không?

**Nếu trả lời khác:** thêm cột transferability vào sổ claim và mục readiness đọc `evidenceGrade` trong `packages/shared/src/config/registers.ts` (`claimEvidenceTraceability`) và `packages/shared/src/config/gateReadiness.ts`; kiểm tra "suy luận ⇒ tối đa C" thuộc `packages/shared/src/utils/claimEvidence.ts` [ASSUMPTION: R5-Q72].

#### R5-Q71 · Câu quy tắc của Sheet 6 "No need or claim may progress to formula or label without (a) Grade, (b) transferability, (c) search record" — điểm "đi tiếp" là gate nào, áp cho sheet nào ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 34) và đã xây 27/11/2026 — phần dưới là lịch sử.** → **R6-Q42**.

**Lộ ra 19/10/2026, khi chủ dự án hỏi câu quy tắc đó được thực thi thủ công hay bằng phần mềm** (ô A36 của sheet "6. Evidence & Search Rules"). Câu do chuyên gia soạn nên quy tắc là đã xác nhận; cách thực thi thì chưa. Hiện **hoàn toàn thủ công**: ba bảng của Sheet 6 là trang tham chiếu ẩn khỏi menu (liên kết từ Sheets 1–5), và không có mục readiness nào đọc Grade, transferability hay hồ sơ tìm tài liệu (R5-Q72, Q73).

**Hiện chạy theo:** không thực thi gì; chưa chọn điểm chặn.

**Câu hỏi:** (a) "progress to formula" là Gate 5 (khóa công thức) và "progress to label" là Gate 10 (phát hành thông tin / nhãn), hay gate khác? (b) "Sheets 1–5 and every efficacy/claim sheet" gồm chính xác sheet nào ngoài 5 sheet đã đánh số (ví dụ Mechanism_Claims, Functional Efficacy, Clinical Evidence, SKU_Claims_PIF)? (c) quy tắc áp cho từng dòng claim, hay cho cả sheet?

**Nếu trả lời khác:** mục readiness mới ở `packages/shared/src/config/gateReadiness.ts` tại gate được chọn, và danh sách sổ áp dụng ở `packages/shared/src/config/registers.ts` [ASSUMPTION: R5-Q71].

#### R5-Q70 · "NPD lead (formulator)" và "Project owner" của Product Development Report là ai trong dự án 🔴

**Lộ ra 16/10/2026, khi chủ dự án đối chiếu khối Product / Project Identification với Excel và nói một số thông tin sẽ có sẵn từ lúc tạo dự án.** Workbook có 10 ô; app chỉ có 3. Bốn ô lấy thẳng từ dữ liệu tạo dự án và không còn nhập tay: Product / SKU, Project ID, Formula version (current), Target markets. Hai ô là người và workbook chỉ ghi vai ("NPD lead (formulator)", "Project owner"), không nói là ai; Product Family cũng có thể là nhóm sản phẩm hoặc một danh mục riêng.

**Hiện chạy theo (cách đọc của ta):** NPD lead = người được gán vùng review Formulation (nhóm công thức) của dự án; Project owner = người được gán vùng Project Manager; Product Family = Product group đã nhập khi tạo dự án. Report date và Overall status vẫn nhập tay.

**Câu hỏi (một dòng xác nhận):** NPD lead và Project owner của báo cáo có đúng là người được gán vùng Technical Services và Project Manager của dự án không, và Product Family có là Product group không?

**Nếu trả lời khác:** `fromProject` trong `apps/web/src/pages/ProductDevelopmentReport.tsx` [ASSUMPTION: R5-Q70].

#### R5-Q69 · Ai được đổi duyệt market (PIF, regulatory, claims, launch) khi không còn cấp theo role 🔴

**Lộ ra 15/10/2026, khi bỏ ba quyền `gate:decide`, `phase:approve`, `market-track|approve` khỏi Role Editor (SW-37).** A4 của SME nêu ví dụ *"only Regulatory can approve regulatory decisions"*; trước đây `market-track|approve` được cấp cho Regulatory Reviewer. Khi quyền trong dự án theo phân công, cần nói ai trong dự án được đổi duyệt PIF / regulatory / claims / launch của một market.

**Hiện chạy theo (cách đọc của ta, chủ dự án chưa chốt riêng điểm này):** người được gán vai Regulatory và Project Manager của dự án, Lead và Admin.

**Câu hỏi (một dòng xác nhận):** duyệt trạng thái PIF, regulatory, claims và launch của một market có thuộc về người Regulatory (và Project Manager) của dự án không, hay một người khác?

**Nếu trả lời khác:** `canChangeMarketTracks` trong `packages/shared/src/utils/projectAuthority.ts` [ASSUMPTION: R5-Q69].

#### R5-Q68 · Dòng watch-list thuộc phạm vi kiểm của gate nào — theo cột Linked gate, từ gate được gắn trở đi ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 33): KHÔNG, và đã xây 27/11/2026 — phần dưới là lịch sử.** Gate 4 sàng lọc mọi ứng viên liên quan; "Linked gate" là điểm đóng bổ sung, không hoãn sàng lọc; chất liên quan bao bì từ Gate 6; Gate 7 đóng tất cả. Quy tắc 14/10 (SW-33) bị đảo. → **R6-Q41**.

**Lộ ra 14/10/2026, khi chủ dự án nói "không phải toàn bộ các hàng đều liên kết tới gate 4, 6 hay 7 khi check readiness tại đó, nó dựa vào cột Linked gate".** Workbook gắn mỗi dòng của hai danh sách với một gate (`04_Ingredient_Screening`, `06_Packaging_Artwork`, `07_Maternal_Baby_Safety`): danh sách cấm có 10 dòng gắn Gate 4, Retinol gắn Gate 7, Bisphenol S gắn Gate 6; cả 12 dòng thai kỳ gắn Gate 7. Round 4 Q6 nói Gate 4 phân loại *"every row"* và Q32(e) áp cùng vết xem xét cho danh sách thai kỳ, nên đọc theo Linked gate là thu hẹp lời SME ở Gate 4.

**Hiện chạy theo (chủ dự án quyết):** một dòng thuộc phạm vi kiểm **từ gate được gắn trở đi** (gắn 04 thì kiểm ở Gate 4 và mọi gate sau; gắn 07 thì chỉ từ Gate 7). Không phải "đúng gate đó", vì như vậy một finding Gate 4 chưa giải quyết sẽ không chặn Gate 7. Hệ quả: ở Gate 4 chỉ 10 dòng danh sách cấm cần Classification, và danh sách thai kỳ chưa bị kiểm; ở Gate 7 cả 24 dòng. Dòng không đọc được Linked gate thì kiểm ở mọi gate.

**Câu hỏi (một dòng xác nhận):** các dòng watch-list có chỉ cần kiểm từ gate được gắn ở cột Linked gate trở đi, thay vì mọi dòng ở Gate 4 không?

**Nếu trả lời khác:** `watchlistRowInScope` trong `packages/shared/src/utils/watchlistReview.ts` và các chỗ gọi nó trong `evaluateReadinessCheck` (`gateProgress.ts`) [ASSUMPTION: R5-Q68].

#### R5-Q67 · Thẩm quyền Safety/Regulatory để chấp nhận một finding watch-list: ở người đánh giá, hay ở người duyệt gate ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 8) và đã xây 11/11/2026 — phần dưới là lịch sử.** **(a)** Đúng: chuyên viên đánh giá đủ thẩm quyền ghi nhận chấp nhận kỹ thuật trên finding; người duyệt gate được dựa vào kết luận đã duyệt đó, và vẫn chịu trách nhiệm chấp nhận các điều kiện nêu ra và kiểm tra các function cần thiết đã rà soát. Nếu cả Safety và Regulatory đều liên quan thì lấy cả hai; nếu không function nào được gán thì chuyển triage, không mặc định cho bên nào. Admin không thể thay thế thẩm quyền khoa học khi không có thẩm quyền yêu cầu. **(b)** Thẩm quyền áp cho mọi đánh giá thực chất làm sạch hoặc đổi một finding: "No issue identified", "Considered - not selected" khi nó loại một match, đóng finding và chấp nhận có điều kiện; nhập nháp có thể uỷ quyền. "Further information required" một mình không phải chấp nhận: người đánh giá đủ thẩm quyền phải kết luận riêng rằng phần chưa chắc là non-critical, có giới hạn và an toàn để mang theo, kèm hành động liên kết. Chất cấm hay rủi ro an toàn nghiêm trọng chưa giải quyết không thể đi tiếp có điều kiện. **Đã xây:** `watchlistRequiredAuthority` nay trả về **tất cả** function cần (Owner nêu cả hai = cần cả hai, một = một, không = triage, `watchlistNeedsTriage`); cột mới `secondReviewer` (tự ghi bằng chính mình) và `carriedConclusion` ("Safe to carry") trên cả hai danh sách; `newlyAcceptingActRows` thay `newlyCarriedVerdictRows` — Non-critical, Not a true match, tick "safe to carry", và phân loại làm sạch trên hàng có match; `canAcceptWatchlistFinding` **không còn đường tắt cho admin**; Further information required không có kết luận → chặn cả Proceed with Conditions. Chỗ ta đọc không chắc → **R6-Q14**. `npm run verify:watchlist-authority`. Phần dưới là lịch sử.

**Lộ ra 14/10/2026, khi chủ dự án hỏi "nếu Lead được nominate thì sao có quyền chuyên viên" rồi "sao lại bắt Regulatory hay Safety ký phase và chịu trách nhiệm toàn bộ nội dung".** Round 4 Q32(c) viết điều kiện thứ tư là *"the gate approver has the required Safety or Regulatory authority"*, và *"a separate duplicate acknowledgement is not required"*. Đọc đúng chữ thì người ký Approved của cả gate phải có thẩm quyền chuyên môn về một finding duy nhất — buộc một chuyên viên chịu trách nhiệm toàn bộ nội dung gate (công thức, bao bì, claim…), và Lead không có cách chọn đúng người.

**Hiện chạy theo (chủ dự án quyết, cập nhật 15/10/2026):** thẩm quyền nằm ở **người đánh giá**: Reviewer là ô chọn người chỉ gồm người có role đúng chức năng của finding (trạng thái flag, hoặc cột Owner — SW-32), và chỉ người ở Reviewer (hoặc admin) ghi được Non-critical / Further information required. Người ký Approved ký như thường; readiness đã kiểm finding.

**Câu hỏi (một dòng xác nhận):** thẩm quyền Safety/Regulatory cần để chấp nhận một finding watch-list có nằm ở người đánh giá đã ghi kết luận (thay vì người duyệt gate) không?

**Nếu trả lời khác (lịch sử, nay là `newlyAcceptingActRows`):** `newlyCarriedVerdictRows` + khối kiểm trong `setRegisterRows` (`apps/api/src/projects/projects.service.ts`) và khối kiểm trong `assertCanCarryConditions`; `RowDetail` trong `WatchlistRegister.tsx` [ASSUMPTION: R5-Q67].

#### R5-Q66 · Change Control mở trước khi thay đổi xảy ra, hay có thể mở sau để ghi nhận ngược ✅

**Đã trả lời 05/11/2026 (Vòng 5 câu 32) và đã xây 26/11/2026 — phần dưới là lịch sử.** Với công thức đã kiểm soát: duyệt master CHG trước khi tạo phiên bản thay thế; mẫu đánh giá dưới CHG đã nộp là thử nghiệm chưa duyệt; bản ghi hồi tố ghi ngay, **giữ** gate/sẵn sàng tới khi review (đảo ngược quy tắc ta tự đặt "không giữ gate"), giữ ngày thực và khoảng trống phê duyệt. → **R6-Q40**.

**Cập nhật 30/10/2026 (chủ dự án, nguyên tắc ghi nhận — SW-38):** phần đã quyết là SW-44: một thay đổi đã xảy ra vẫn ghi được sau đó, như bản ghi bổ sung không giữ gate (câu 33(a)(c) đã gỡ). Còn hỏi SME: Change Control đã duyệt có là điều kiện tiên quyết của version mới không, và cách sửa công thức sau Gate 05. Câu hỏi còn lại như bên dưới.

**Lộ ra 12/10/2026, khi chủ dự án hỏi "Change Request SME làm ra khác gì Backtrack" và ta đọc code để trả lời.** Trang Change Control nói *"Open one … before the change is made, not after"* — câu chữ do chúng ta viết, không phải của SME. Trong code hai luồng không nối với nhau: mở một `CHG-xxx` không tạo và không dẫn tới phiên bản công thức; tạo phiên bản (nút *New formula version*) không cần `CHG-xxx` nào, chỉ tự ghi một dòng `FC-xxx` (xem R5-Q18/R5-Q19). Không có ràng buộc thứ tự: bản ghi có thể mở trước, sau, hoặc không bao giờ. Vòng đời trạng thái (Draft → … → Approved – Implementation Pending → In Implementation → Completed) gợi ý duyệt trước khi thực hiện, nhưng đó cũng chỉ là cách đọc của ta.

**Câu hỏi:** (a) Change Control phải được mở và duyệt **trước** khi thay đổi được thực hiện, hay được phép mở **sau** để ghi lại một thay đổi đã xảy ra (ví dụ nhà cung cấp đổi nguyên liệu đột xuất)? (b) Với thay đổi công thức, bản ghi Change Control đã duyệt có là điều kiện để được tạo phiên bản mới, hay phiên bản được tạo trước rồi bản ghi ghi nhận sau? (c) Nếu ghi nhận sau được phép, nó có khác trước ở chỗ nào — ví dụ không soft lock gate, vì thay đổi đã xảy ra rồi? (d) Chủ dự án (12/10/2026) đã giới hạn nút tạo phiên bản công thức chỉ dùng được khi Gate 05 là gate hiện tại. Sau khi Gate 05 đã qua (Gate 06 trở đi, kể cả sau khi bán), một thay đổi công thức đã được duyệt đi đường nào — Backtrack về Gate 05 rồi tạo phiên bản, hay có đường riêng?

**Hiện chạy theo:** Change Control không ràng buộc thứ tự — mở trước, mở sau, hay không mở đều được; tạo phiên bản không đòi bản ghi, nhưng **chỉ tạo được khi Gate 05 là gate hiện tại** (chủ dự án quyết 12/10/2026, cả nút ở trang Formula BOM lẫn server). Hệ quả đã báo chủ dự án: từ Gate 06 trở đi, và ngay sau một phiên bản Major (gate hiện tại quay về Gate 04), không tạo thêm phiên bản được nếu không Backtrack tới Gate 05.

**Nếu trả lời khác:** `apps/web/src/pages/ChangeControl.tsx` (câu chữ trạng thái rỗng và `openNewChangeModal`) [ASSUMPTION: R5-Q66]; `apps/api/src/projects/projects.service.ts` (`createFormulaVersion`: có đòi một `changeId` đã duyệt; và điều kiện `currentGateIndex === SG05`) [ASSUMPTION: R5-Q66]; `apps/web/src/pages/BomCosting.tsx` (`formulaVersionOpen`); `packages/shared/src/config/changeTriggers.ts` (trạng thái nào cho phép thực hiện).

---

## Round 6 — soạn dần, chưa gửi

Bản gửi đi: [`../rounds/DRAFT-our-questions-round6.md`](../rounds/DRAFT-our-questions-round6.md) (kèm bản dịch `.vi.md` để rà soát nội bộ). Đổi tên đúng ngày gửi khi gửi (xem `rounds/README.md`). Câu nội bộ `R6-Qn` tương ứng câu `n` của bản gửi.

**Rà soát 07/12/2026 (bản gửi còn 57 câu `R6-Q1`–`R6-Q57`, id không đổi):** các phần là quy tắc phần mềm của chủ dự án, hoặc đã được SME trả lời ở Vòng 5, đã bị gỡ khỏi bản gửi: **Q50 chỉ còn là thông tin** (không còn câu hỏi), và các câu con Q51(b), Q56(a), Q16(d), Q18(f), Q19(c nửa sau), Q20(a), Q34(a), Q6(a), Q8(f)(h) đã bị bỏ. Các mục dưới đây vẫn ghi đủ để biết vì sao; chữ cái câu hỏi trong bản gửi đã được đánh lại.

#### R6-Q1 · Cách đọc chữ hoa và chữ thường trong cột "Acknowledgement function" của Vòng 5 câu 1(a) 🟡

**Lộ ra 06/11/2026, khi xây xác nhận theo chức năng (SW-57) và chủ dự án hỏi nên hiểu thế nào các tên có dấu "/".** SME viết nhiều dạng tên mà không giải thích quan hệ giữa chúng: "Quality / microbiology reviewer", "Quality / post-market reviewer", "Quality / change-control reviewer", "Safety / study reviewer" (chữ thường sau dấu gạch chéo), "R&I / Marketing", "Manufacturing / R&I" (chữ hoa), và hai tên không có chức năng đứng trước ("Authorised human-study reviewer", "Technical claims reviewer").

**Hiện chạy theo (cách đọc của chủ dự án 06/11/2026, suy từ cách viết cả bảng):** chữ thường sau dấu gạch chéo là chuyên môn nằm trong chức năng đứng trước (`ReviewRole.parent`); chữ hoa đầu là chức năng độc lập. Người giữ chức năng cha **không** xác nhận thay chuyên môn. Hai tên không có chức năng cha vẫn là chức năng riêng, đúng chữ SME, không suy là Clinical / Study Coordinator hay Technical Claims.

**Câu hỏi:** (a) đọc chữ hoa/chữ thường như vậy có đúng không; (b) sửa từng dòng của bảng 10 tên nếu đọc sai; (c) ai được xác nhận một item nêu chuyên môn: chỉ người giữ chuyên môn, hoặc cả người giữ chức năng cha, hoặc người giữ chức năng cha và chuyên môn chỉ khi được nêu tên; (d) "Authorised human-study reviewer" và "Technical claims reviewer" có nằm trong Clinical / Study Coordinator và Technical Claims không.

**Nếu trả lời khác:** `ACKNOWLEDGEMENT_FUNCTIONS` trong `packages/shared/src/utils/readinessAck.ts` và `ReviewRole.parent` cùng các dòng role tương ứng trong `packages/shared/src/config/reviewers.ts` [ASSUMPTION: R6-Q1]. Nếu (c) chọn (ii) hoặc (iii), đổi `acknowledgementSlots` để một slot chấp nhận khóa của chức năng cha, và `acknowledgeReadinessItem` (`projects.service.ts`) để kiểm người giữ khóa đó.

**Đóng khi:** SME trả lời (a)–(d) và `ACKNOWLEDGEMENT_FUNCTIONS`, `ReviewRole.parent` khớp. Phần điều kiện "Regulatory if limits apply", "Quality for pack controls", "Technical for claim impact" vẫn thuộc R5-Q6, không thuộc câu này.

#### R6-Q2 · Bảng vai có thẩm quyền (trang Role & Authority Matrix) đúng chưa 🟡

**Lộ ra 06/11/2026, khi làm câu 37(b) "Record the authorised role matrix and named assignments".** Trang `Role & Authority Matrix` (`apps/web/src/pages/RoleMatrix.tsx`, dữ liệu từ `packages/shared/src/utils/roleMatrix.ts`) sinh bảng vai từ cấu hình đang thực thi: ai giữ vai trên dự án, vai sở hữu / đồng rà soát / đồng ký bao nhiêu sheet, vai xác nhận các lý do N/A nào, thẩm quyền khác, các quy tắc theo phân công của dự án, và chức năng độc lập của từng gate critical. Mọi vai (khu vực rà soát lẫn chức năng) đều bắt buộc khi tạo dự án từ 25/11/2026 (SW-60) nên trang không còn cột "optional"; cột Role đánh dấu vai là khu vực rà soát, chức năng hay chuyên môn nằm trong một chức năng.

**Câu hỏi:** (a) thẩm quyền của từng vai trên trang có đúng không, thiếu gì; (b) các hành động theo phân công của dự án có đúng không. Việc ai ký một phase hay một gate (chỉ định người ký, SW-73/SW-66) là quy tắc phần mềm của chủ dự án nên **bỏ khỏi bảng gửi SME** (bản gửi nói "sáu loại"; trang trong code vẫn liệt kê bảy dòng — lưu ý cho dev). Dòng "xác nhận một phiên bản công thức cũ đã bị thay thế" nay là: mỗi trong mười sự kiện do người giữ chức năng chịu trách nhiệm xác nhận, thị trường do Quality điều phối, và việc chuyển đổi hoàn tất do thẩm quyền Final Approver xác nhận (`SUPERSESSION_FACTS`, `utils/formulaLifecycle.ts`).

**Nếu trả lời khác:** `ACKNOWLEDGEMENT_FUNCTIONS` (`readinessAck.ts`), `REVIEW_SPECS` và `reviewers.ts` cho sheet, `MARKET_TRACK_ROLE_KEYS` và các hàm trong `projectAuthority.ts` cho thẩm quyền theo phân công, `PROJECT_WIDE_AUTHORITY` trong `roleMatrix.ts` cho câu chữ [ASSUMPTION: R6-Q2]. Trang đọc lại từ các nơi đó, nên sửa nơi thực thi thì trang đổi theo.

**Ghi chú 06/11/2026 — vì sao không hỏi SME "quyết định nào phải chờ khi vai còn Unassigned" (chủ dự án):** câu 37(b) "block decisions that need that authority" chỉ là lời nhắc. Chỉ các chức năng tùy chọn mới có thể Unassigned, và chúng chỉ được dùng để xác nhận lý do N/A, nơi đã chặn đúng như SME nói. Quyết định gate, ký, duyệt phase đi theo người Lead chỉ định; duyệt thị trường thuộc vai Regulatory và Project Manager, cả hai bắt buộc khi tạo dự án; dữ liệu thì ai cũng đóng góp được. Không có chỗ nào để hỏi, nên không có câu.

#### R6-Q3 · "Company role matrix" ở câu 37(b) là gì, và người giữ chức năng có bị giới hạn theo nó không 🟡

**Lộ ra 06/11/2026, khi chủ dự án hỏi "company role matrix là role hay vai trò trong project".** Câu 37(b): *"allow the project Lead to nominate authorised people from the company role matrix"* và *"Record the authorised role matrix and named assignments"*. Đáp án không định nghĩa cụm này.

**Hiện chạy theo:** bộ chọn người giữ chức năng (form New Project mục Functions, thẻ Project team) liệt kê **mọi người dùng đang hoạt động**, không lọc theo vai hệ thống (quyết định 23/07/2026: 13 khu vực của workbook không khớp 1–1 với 17 vai hệ thống). Trang Role & Authority Matrix chỉ cho thấy tầng theo dự án, chưa có tầng công ty. Cách đọc của ta: "company role matrix" là 17 vai F6 (`SSO_ROLES` trong `config/roles.ts`) mà quản trị viên gán cho từng người; người giữ chức năng đúng ra phải có vai tương ứng.

**Câu hỏi:** (a) "company role matrix" có phải 17 vai F6 không; (b) giới hạn người chọn theo vai công ty (i), cảnh báo (ii), hay mở (iii); (c) bảng chức năng ↔ vai công ty được giữ; (d) chức năng không có vai tương ứng (Clinical / Study Coordinator, Finance, Legal / IP, Commercial approver) thì thêm vai hay cho chọn tự do.

**Nếu trả lời khác:** bộ chọn người ở `ProjectList.tsx` (mục Functions) và `ProjectTeamCard.tsx` dùng `usePickerUsers`; thêm bộ lọc theo vai hệ thống ở đó, kiểm lại ở `ProjectsService.setFunctionAssignees` (hiện chỉ kiểm người đó là user đang hoạt động) và thêm bảng chức năng ↔ vai công ty vào `packages/shared/src/config/reviewers.ts` hoặc `roles.ts` [ASSUMPTION: R6-Q3]. Nếu (b) chọn (i) hoặc (ii), trang Role & Authority Matrix cần thêm cột "vai công ty được giữ".

#### R6-Q4 · Thế nào là "material change" làm mất hiệu lực một xác nhận (Vòng 5 câu 1(c)) 🟡

**Lộ ra 06/11/2026, khi xây 1(c).** SME: *"A material change to target users, formula, markets, evidence or the rationale invalidates the affected acknowledgement … Pure spelling or formatting corrections may retain the acknowledgement with a recorded editorial change."* Đáp án không nói thế nào là material.

**Hiện chạy theo (cách đọc của ta):** xác nhận ghi `basis` = đối tượng sử dụng được tick (Gate 02) + nhóm tuổi family-use + thị trường + **phiên bản công thức major** (`acknowledgementBasis`, `readinessAck.ts`). Basis đổi thì xác nhận stale và mục chờ lại. Chỉ câu chữ lý do đổi thì xác nhận vẫn đứng và khối ghi "wording corrected" (chính là "recorded editorial change"). **Bằng chứng không nằm trong basis**; phiên bản **minor** không làm mất hiệu lực vì nó không mở lại gate, và làm stale xác nhận của gate đã passed sẽ lặng lẽ mở lại gate đó. **Gate đã được đóng dấu passed thì basis không còn làm xác nhận stale** (thêm thị trường sau khi mọi gate đã qua là được phép theo F4, và không được lặng lẽ mở lại gate; muốn đổi sự thật của gate đã qua thì Backtrack, xóa dấu và đưa basis trở lại). Xác nhận từ trước khi có cột basis vẫn xét theo câu chữ.

**Câu hỏi:** (a) danh sách bốn thứ có đúng không; (b) bằng chứng nào làm mất hiệu lực; (c) phiên bản công thức minor có không, và gate đã passed thì sao; (d) ai quyết định một chỉnh sửa chỉ là câu chữ.

**Nếu trả lời khác:** `acknowledgementBasis` và `acknowledgementSlots` trong `packages/shared/src/utils/readinessAck.ts` [ASSUMPTION: R6-Q4]; nếu bằng chứng vào basis thì thêm các sổ liên quan vào hàm đó; nếu minor cũng làm mất hiệu lực thì quyết định cách xử lý gate đã passed trước (SW-52, ảnh chụp lúc gate qua).

#### R6-Q5 · Ghi "tiếp xúc có thể lường trước" (maternal, infant) và các điều kiện giám sát chưa có cấu trúc thế nào (Vòng 5 câu 1(d)) 🟡

**Lộ ra 06/11/2026, khi xây hai điều chỉnh trigger còn lại của câu 1(d).** SME: loại trừ maternal/infant *"must consider intended and reasonably foreseeable contact, not only marketing ticks"* và N/A của giám sát tăng cường *"must assess all applicable triggers, including those not yet structured in the app"*. Đáp án không nói ghi ở đâu, ai trả lời, đáp án thế nào.

**Hiện chạy theo (chủ dự án chọn A rồi chốt chi tiết, 06/11/2026):** sáu câu hỏi trong `ProjectAssessments`, mỗi câu **Yes / No** (không có Pending), **No bắt buộc có lý do** (cột `*Rationale`; Yes không bắt buộc) — `foreseeableMaternalContact`, `foreseeableInfantContact` (khối "Foreseeable maternal and infant contact" ở Gate 02) và bốn điều kiện của câu 4 mà app không đọc được, mỗi điều kiện một câu: `pmsNewActive`, `pmsComplaintTrend`, `pmsRecurringIssue`, `pmsSurveillancePlan` (khối "Enhanced-surveillance conditions the application cannot read" ở Gate 12). Migration `20261106160000`. `personAnswer()` (`gateProgress.ts`) là nơi duy nhất quyết định một câu đã trả lời chưa: Yes là có, No chỉ tính khi có lý do, còn lại là chưa. Trigger `skincareForTwo` / `infantContact` chỉ "không áp dụng" khi câu trả lời là No kèm lý do; `pvPmsRequired` chỉ "không áp dụng" khi cả bốn câu là No kèm lý do, và một Yes ở bất kỳ câu nào là áp dụng. Trống hoặc No thiếu lý do là `notAssessed` (chặn); server từ chối lưu No thiếu lý do (400). Các câu trả lời (không gồm lý do — sửa câu chữ lý do không đổi sự thật) nằm trong `basis` của xác nhận (đổi thì xác nhận hết hiệu lực) và đổi thành "áp dụng" bị chặn khi còn xác nhận (phải withdraw trước). Mọi dự án đang có bắt đầu với cả sáu trống.

**Cập nhật 09/11/2026 — hai câu maternal/infant gộp làm một (chủ dự án: SME chỉ nói một câu).** Còn năm câu hỏi: `foreseeableContact` (+ `foreseeableContactRationale`) và bốn câu giám sát. Câu duy nhất nằm **trong card Target Users** ở Gate 02, chỉ hiện khi chưa tick Pregnancy / Breastfeeding / Postpartum / Infant 0+ (`foreseeableContactAsked`, `gateProgress.ts`); đang hiện thì nút Save của card bị khóa cho đến khi trả lời (Yes, hoặc No kèm lý do), và câu trả lời lưu cùng lần Save với các tick. Tick một trong các đối tượng đó thì câu hỏi ẩn, dữ liệu giữ nguyên nhưng engine không đọc (chỉ các tick quyết định). Migration `20261109090000`: Yes ở một trong hai câu cũ → Yes; cả hai No kèm lý do → No (lý do ghép cả hai); còn lại để trống. **Cập nhật cùng ngày (lần hai) — bỏ Yes/No, chỉ còn một ô lý do bắt buộc (chủ dự án).** Nếu chỉ hiện khi chưa tick đối tượng nào thì Yes không còn gì để nói: có tiếp xúc thì tick. Cột `foreseeableContact` bỏ, còn `foreseeableContactRationale`; `foreseeableContactExcluded()` (`gateProgress.ts`) là nơi duy nhất quyết định "đã có lý do". Lý do chưa viết thì chặn như chưa đánh giá; một lý do viết ra tắt cả hai pathway. Migration `20261109120000`: lý do của câu trả lời cũ là No được giữ, lý do của Yes bị xóa (bản cũ còn trong audit). **Cập nhật cùng ngày (lần ba) — thêm người xác nhận, và lý do cho Administrative-only (chủ dự án chọn "cách 1").** SME chỉ nói bắt buộc xác nhận ở Administrative-only (Vòng 4 câu 11: "must be confirmed by an authorised reviewer"; điều kiện thứ hai: không có thay đổi nào về claim, formula, market positioning, product performance, packaging function hay ý nghĩa với khách hàng). Chủ dự án muốn hai assessment cùng một khuôn: **Yes/No (nếu có nghĩa) + lý do + "Confirmed by"**. Làm: cột mới `foreseeableContactConfirmedBy` và `administrativeOnlyRationale` (migration `20261109150000`); lý do chưa có người xác nhận không tắt pathway (`foreseeableContactExcluded`), Administrative-only cần đủ Yes + lý do + người xác nhận (`administrativeOnlyConfirmed`, `gateProgress.ts`); sửa câu trả lời hoặc lý do thì xác nhận cũ bị từ chối ở server (người xác nhận mới phải là người đang đăng nhập) và giao diện tự xóa ô "Confirmed by". **Xác nhận chỉ là tự ghi tên mình (`assertSelfAttested`), chưa kiểm tra thẩm quyền** — giống Scale-up assessor và Family use; việc người xác nhận cho Foreseeable contact là bổ sung của mình, SME chưa nói, nên thuộc [ASSUMPTION: R6-Q5] (xem câu (c) mới của vòng 6). Ô lý do của Administrative-only là chỗ để người xác nhận ghi rằng đã kiểm tra điều kiện thứ hai của SME. **Bốn câu giám sát cùng khuôn (chủ dự án, 09/11/2026, "áp dụng cho toàn bộ các chỗ còn lại"):** mỗi câu có thêm cột `pms…ConfirmedBy` (migration `20261109180000`); một No chỉ tính khi có lý do **và** người xác nhận (`personAnswer` nhận ba tham số, `gateProgress.ts`), nếu không là "chưa đánh giá"; Yes không cần cả hai. Server từ chối No thiếu người xác nhận, từ chối xác nhận mang tên người khác sang nội dung đã đổi (`setAssessments`). Chỗ sửa nếu SME trả lời khác: `UNSTRUCTURED_PMS_CONDITIONS` (`types/index.ts`), `personAnswer`, `AssessmentBlock.tsx`. **Chưa áp dụng cho** Family use (đã có người xác nhận và ngày, chưa có lý do), Scale-up (đã có người đánh giá, ngày và lý do), Human study (chỉ Yes/No, và Study Protocol bắt đầu thì tự là Yes), Change Control (danh sách riêng): mỗi cái đã có cấu trúc riêng do SME hoặc chủ dự án đặt. **Dòng Key Gate Check của benchmark (chủ dự án, 09/11/2026):** dòng Gate 03 "Concept direction and benchmark/competitor review recorded" được đọc bởi cả `sg03-concept` (bắt buộc) lẫn `sg03-benchmark` (có điều kiện), nên trước đây miễn trừ Administrative-only không có tác dụng thật: người dùng vẫn phải tick dòng đó dù đã được miễn, và khối Assessment nằm xa dòng nên không ai thấy liên hệ. Nay `gateCheckExemption()` (`gateProgress.ts`) coi dòng là không bắt buộc, chỉ đọc và đạt khi Administrative-only đã xác nhận đủ (Yes + lý do + người xác nhận); mọi nơi đọc dòng đó (`gateCheckDone`, `keyChecksDone` của phase, `setGateChecks` ở API, `GateChecksTable`) đều theo. Rút lại xác nhận thì dòng trở lại như cũ. **Ta miễn cả nửa "concept direction" của dòng, SME chỉ miễn rà soát competitor/benchmark** — [ASSUMPTION: R6-Q5], câu (f) của vòng 6. Chỗ sửa nếu SME trả lời khác: `gateCheckExemption`, `coverageNote` của `sg03-concept`. Chỗ sửa nếu SME trả lời khác: `foreseeableContactExcluded` và `administrativeOnlyConfirmed`, `setAssessments` (`projects.service.ts`), `ChecklistSection.tsx`, `AssessmentBlock.tsx`. **Hệ quả là cách đọc của mình, cần SME xác nhận [ASSUMPTION: R6-Q5]:** (1) một lý do tắt **cả hai** pathway vì một ô không nói được là pathway nào; (2) khi đã tick một đối tượng maternal thì pathway infant chỉ do các tick (và nhóm tuổi Family use) quyết định, và ngược lại — không còn câu hỏi riêng nào hỏi "có thể có tiếp xúc infant dù chỉ tick maternal không". Điểm (2) nới hơn cách xây trước ngày 09/11, và là điều cần nói rõ với SME ở câu (a). Chỗ sửa: `foreseeableContactAsked` và hai nhánh `skincareForTwo` / `infantContact` trong `evaluateTrigger`, `ChecklistSection.tsx` (prop `foreseeableContact`).

**Điều kiện thứ 14 từng bị bỏ sót:** câu 4 liệt kê 14 điều kiện, app đọc 10; ghi chú cũ chỉ nêu 3 điều kiện không đọc được, thiếu **xu hướng khiếu nại đáng kể** (app chỉ đọc loại vấn đề "Safety or adverse event", nên khiếu nại không có yếu tố an toàn thì không thấy). Đã thêm thành câu thứ tư; hiểu "không đọc được" này là của chúng ta nên hỏi lại ở (d).

**Câu hỏi:** (a) câu hỏi có đúng không; (b) ai trả lời ở gate nào; (c) có ghi người và ngày không; (d) xu hướng khiếu nại có thật sự ngoài tầm đọc của app không; (e) còn điều kiện nào khác.

**Nếu trả lời khác:** `ASSESSMENT_HOMES` và `ASSESSMENT_FIELDS` (`config/assessments.ts`), `FORESEEABLE_CONTACT_OPTIONS`, `UNSTRUCTURED_PMS_OPTIONS`, `UNSTRUCTURED_PMS_CONDITIONS` (`types/index.ts`), `personAnswer` và ba nhánh trong `evaluateTrigger` (`gateProgress.ts`), `coverageNote` của `sg12-pv-pms` (`gateReadiness.ts`), `AssessmentBlock.tsx` [ASSUMPTION: R6-Q5]. Nếu (c) đồng ý thì thêm cột người và ngày giống `familyUseConfirmedBy`.

#### R6-Q6 · Một thay đổi ở danh sách công ty đến các dự án đang dựa vào nó thế nào (Vòng 5 câu 1(d)) 🟡

**Lộ ra 06/11/2026, khi xây nửa sau của 1(d).** SME: gate đã passed giữ danh sách nó đã dùng; thay đổi liên quan *"creates a tracked impact assessment, with an owner and due date"*; vấn đề Critical *"puts affected current use/release on hold pending qualified review"*; *"Safety/Regulatory and Quality decide scope, urgency and any reopening"*. Đáp án không nói ai phát tín hiệu, ai là owner, "use/release" nghĩa là gì trong app.

**Hiện chạy theo (chủ dự án chốt 06/11/2026):** người sửa danh sách phát tín hiệu và tự đánh dấu Critical (kèm lý do) cùng hạn rà soát; app tìm các dự án đang chạy, đã passed ít nhất một gate và dùng mục đó (`entryTouchesProject`), mở cho mỗi dự án một `ImpactAssessment` với owner là chức năng đánh giá loại danh sách (`IMPACT_FUNCTIONS`); thay đổi Critical đặt phát hành vào trạng thái giữ — **chỉ phát hành** theo lời SME (chủ dự án đã bảo "sửa theo SME nói"): Gate 10–12 có mục hard block `impact-hold` (Proceed with Conditions không gỡ được) và thị trường bị giữ không thể được duyệt launch hay ghi ngày launch thực tế; mọi thứ khác vẫn mở để sửa. Mỗi chức năng ghi một kết luận ("No impact" hoặc "Impact on this project" kèm Change Control record, luôn có rationale); người phát tín hiệu không kết luận được, admin không thay chức năng; khi mọi chức năng đã kết luận thì trạng thái giữ hết. Thay đổi không Critical chỉ mở đánh giá.

**Cập nhật 11/11/2026 (sửa 07/12/2026):** câu (a) đã được trả lời bởi Vòng 5 câu 6 — người sửa chỉ **đề xuất** mức Low / Medium / High / Critical cùng "urgent safety issue or mandatory restriction" và "safety involved"; một đề xuất Critical chỉ giữ phát hành khi một function có chuyên môn trên dự án đã xác nhận, trừ trường hợp khẩn cấp thì giữ ngay (xem R5-Q9 và R6-Q12). **Câu (a) đã bỏ khỏi bản gửi, các câu còn lại đánh lại (b)→(a)…** Câu 6 của bản gửi nay mô tả cơ chế chung cho **năm** danh sách công ty cùng phát tín hiệu này: Raw Material Risk Overlay, Market profiles, Claims Library, Restricted & Caution List, Proprietary Ingredient Names. Owner của một đánh giá Claims Library là Technical claims reviewer, Regulatory **và Quality** (thêm Safety khi có vấn đề an toàn).

**Câu hỏi:** (a) người sửa danh sách có đủ để nói là Critical hay Safety/Regulatory xác nhận trước; (b) "use/release" đọc thế có đúng không, có nên chạm tới sản phẩm đã bán; (c) owner có đúng; (d) dự án chưa passed gate nào có nhận đánh giá không; (e) kết luận có nên tự mở lại gate không.

**Nếu trả lời khác:** `IMPACT_FUNCTIONS`, `impactHolds`, `heldMarkets` (`utils/impactAssessments.ts`); mục `impact-hold` trong `gateReadinessChecklist` (`gateProgress.ts`); `raiseReferenceSignal`, `concludeImpactAssessment` và chặn launch trong `setMarketTracks` (`projects.service.ts`); ba controller danh sách (`apps/api/src/reference/`) [ASSUMPTION: R6-Q6].

#### R6-Q7 · Các trường của một "phát hiện hậu mãi" mà SME liệt kê nhưng chưa nói giá trị hay mức bắt buộc (Vòng 5 câu 2(c)) 🟡

**Lộ ra 10/11/2026, khi xây câu 2.** SME đã trả lời rõ (a) một đánh giá cho mỗi phát hiện riêng biệt, gắn với chu kỳ review và (các) thị trường bị ảnh hưởng, một bản ghi CHG đang mở **không** miễn đánh giá một phát hiện mới; (b) định nghĩa phát hiện (sáu loại); (c) các trường: Finding ID tự sinh, source/category, source record link, date identified, affected SKU/formula/batch, market(s), review-cycle ID, severity/priority, disposition; Yes/No/Pending đều phải có reviewer, ngày và lý do, Yes liên kết CHG; Pending chặn việc đóng phát hiện và việc đóng review bị ảnh hưởng. Đã xây: danh sách đổi sang đủ các trường trên (migration `20261110090000`), Finding ID do server sinh (`FND-001`…), bản ghi CHG đang mở không còn thay cho mục đánh giá của phát hiện mới (`openChangeControl`), và một review đã ghi nhận không đóng được khi còn phát hiện Pending gắn với chu kỳ của nó (`setPostLaunchReviews`).

**Những chỗ SME liệt kê tên trường nhưng không nói giá trị hay mức bắt buộc — cách đọc của chúng ta:** (1) **source/category** là sáu loại của (b), bắt buộc, vì đó là thứ làm một vấn đề thành "phát hiện"; (2) **market(s)** bắt buộc, chọn nhiều, vì (a) nói "linked to ... affected market(s)"; (3) **review cycle** chọn trong lịch review của dự án (`thị trường|mốc`, ví dụ `Vietnam|3m`) cộng các review đã ghi, bắt buộc **khi dự án có chu kỳ nào**, chưa thị trường nào launch thì không đòi; (4) **severity/priority** dùng thang chung Low/Medium/High/Critical, tùy chọn; (5) **disposition** là chữ tự do, tùy chọn, vì SME không nói các giá trị; (6) **affected SKU/formula/batch** là một ô chữ; (7) **source record link** và **date identified** tùy chọn; (8) Pending cũng phải có reviewer, ngày, lý do (đúng chữ SME), nên một mục chưa chọn câu trả lời thì chưa đòi gì.

**"Unrelated markets may continue where their own requirements are met" — đã xây 11/11/2026 (chủ dự án: dev tự quyết, vì không cần lưu dữ liệu mới và rút lại rẻ).** Xem R6-Q8: Gate 10–12 chấm theo từng thị trường (lane), mục nào là yêu cầu riêng của thị trường thì chỉ đọc phần dữ liệu của thị trường đó.

**Câu hỏi:** (a) disposition có danh sách giá trị không; (b) hai cách đọc ở (3): chu kỳ review có bắt buộc cho phát hiện ở thị trường chưa launch không; (c) các trường nào bắt buộc, danh sách ở trên đúng chưa; (d) thang severity chung có đúng không; (e) affected SKU/formula/batch có nên là ba ô riêng không.

**Hệ quả của lane (R6-Q8) cho phát hiện hậu mãi:** một thị trường chưa có phát hiện nào ghi cho nó (kể cả "No") thì lane của nó bị giữ ở mục Change-control — "no findings requiring Change Control" là một bản ghi của review của thị trường đó.

**Nếu trả lời khác:** `changeControlAssessmentProblems` (`utils/changeControlAssessments.ts`), `POST_MARKET_FINDING_CATEGORIES` và `ChangeControlAssessment` (`types/index.ts`), `reviewCycleOptions` (`utils/postLaunch.ts`), `ChangeControlAssessments.tsx` [ASSUMPTION: R6-Q7].

#### R6-Q51 · Review claim do người giữ chức năng ghi, không phải chủ sổ (Vòng 5 câu 18(c)) 🟡

**Lộ ra 02/12/2026, khi đi thử Gate 3 bằng giao diện.** Kết luận review Regulatory / Technical, người review và phê duyệt revision của sổ Claim -> Evidence Traceability là ô "quan trọng" (SW-34) nên chỉ người được gán cho sheet (R&I, Quality, Project Manager) đổi được; người giữ Regulatory Claims (Chi Chu) và Technical Claims (Tuan) nhìn thấy ô ở dạng chỉ đọc, dù câu 18(c) nói đúng họ là người duyệt. Cách đọc của ta: cột có `accountableFunctions` (`config/registers.ts`) cho phép người giữ chức năng đó trên dự án đổi riêng cột ấy (`holdsColumnFunction` trong `utils/registerAccess.ts`, dùng cho cả máy chủ lẫn bảng); họ không thêm / xóa được dòng. Chủ sổ vẫn đổi được như trước.

**Câu hỏi:** (a) review là việc của người giữ chức năng, đúng không; (b) chủ sổ có được ghi thay không.

**Nếu trả lời khác:** `accountableFunctions` trên bốn cột review và hai cột phê duyệt revision của `claimEvidenceTraceability`; các sổ khác có cùng dạng (claim-use decision, library fit) chưa chuyển [ASSUMPTION: R6-Q51].

#### R6-Q52 · Phân loại lần đầu một nguyên liệu không cờ: có cần đánh giá tác động (Vòng 5 câu 1(d))? 🟡

**Lộ ra 02/12/2026, khi đi thử Gate 4 bằng giao diện.** Lưu một nguyên liệu chưa từng phân loại đòi "Impact review due by" và mức nghiêm trọng như một thay đổi, dù nó chỉ gỡ chặn Gate 4. Cách đọc của ta: một phân loại đầu tiên KHÔNG có cờ không phải thay đổi (`rm-risk.controller.ts`: `firstWithoutFlags` không raise signal; `AdminRmRisk.tsx`: `needsSignal` ẩn khối "Effect on projects"); có cờ, hoặc đổi phân loại đã có, vẫn raise.

**Câu hỏi:** (a) đúng không, hay phân loại đầu tiên không cờ cũng phải được đánh giá.

**Nếu trả lời khác:** bỏ điều kiện `firstWithoutFlags` và `needsSignal` [ASSUMPTION: R6-Q52].


#### R6-Q53 · Gate 10 cần artwork đã duyệt cho TỪNG thị trường (Vòng 4 câu 18 / E3(a)) 🟡

**Lộ ra 03/12/2026, khi đi thử Gate 11 bằng giao diện với dự án hai thị trường.** Mục "Label and artwork review" (`sg10-artwork`) chỉ đòi mọi dòng của sổ Packaging Specs & Artwork Evidence được duyệt, không đòi mỗi thị trường có một bản ghi artwork. Dự án Vietnam + Australia qua Gate 10 với hai bản ghi chỉ cho Vietnam; sang Gate 11, mục "Approved artwork version" của Australia cần một bản ghi artwork đã duyệt cho Australia, mà sổ đã đóng lúc Gate 10 passed nên nút thêm dòng bị khoá — kẹt, chỉ Backtrack Gate 10 mới gỡ được.

**Cách đọc của ta (chủ dự án chốt 03/12/2026):** E3(a) của SME nói mỗi thị trường có artwork version riêng, nên lane Gate 10 của một thị trường cần ít nhất một bản ghi artwork Approved phủ thị trường đó (cột Market để trống = mọi thị trường). Mục `sg10-artwork` thêm check `artworkApprovedForMarket` và nằm trong danh sách chấm theo lane. Một dự án đã passed Gate 10 mà thiếu bản ghi cho một thị trường sẽ không còn tính là passed (đúng như mọi mục mới thêm).

**Câu hỏi:** (a) mỗi thị trường cần một bản ghi artwork đã duyệt ở Gate 10, hay một bản ghi dùng chung cho nhiều thị trường là đủ (cột Market trống)? (b) nếu thị trường dùng nguyên artwork của thị trường khác, có cần ghi rõ điều đó không.

**Nếu trả lời khác:** `marketsWithoutApprovedArtwork` (`utils/artworkApproval.ts`), mục `sg10-artwork` (`config/gateReadiness.ts`) [ASSUMPTION: R6-Q53].

#### R6-Q54 · Thông báo / cho phép từ cơ quan quản lý ghi ở Gate 11, không đóng cùng sổ ở Gate 10 (Vòng 5 câu 20) 🟡

**Lộ ra 03/12/2026, khi đi thử Gate 11 bằng giao diện.** Sổ Regulatory Checklist Status thuộc Gate 10 và đóng băng khi Gate 10 passed, còn Gate 11 chỉ *đọc* nó. Nhưng SME nói thông báo / cho phép của cơ quan quản lý là việc riêng, làm **sau** phê duyệt nội bộ và phải xong trước khi ra mắt, và một thông báo bắt buộc mà chưa làm thì giữ Gate 11 chứ không giữ Gate 10. Sổ đã khóa thì không ai ghi được "Đã thông báo" — Gate 11 của thị trường đó không bao giờ qua được, chỉ Backtrack Gate 10 mới gỡ.

**Cách đọc của ta (chủ dự án chốt 03/12/2026, theo hướng sửa app):** sổ thuộc Gate 10 và 11; các cột của quyết định nội bộ (thành phần, trạng thái, phê duyệt, điều kiện, N/A) do Gate 10 chốt; hai cột `externalAuthorisation` và `externalEvidenceLink` (và Notes) do Gate 11 nhập, nên Gate 11 có thêm một lần đóng sổ cho phần này.

**Câu hỏi:** (a) thông báo / cho phép của cơ quan quản lý được ghi và đóng ở Gate 11, đúng không; (b) phần Notes có nên ở Gate 10 hay 11.

**Nếu trả lời khác:** `gate` của `regulatoryChecklistStatus` và cột `gate` của ba cột trên (`config/registers.ts`) [ASSUMPTION: R6-Q54].

#### R6-Q55 · Một kênh công bố mới sau Gate 10 cần quyết định claim-use, nhưng sổ đã khóa (Vòng 5 câu 17) 🟡

**Lộ ra 03/12/2026, khi đi thử Gate 11 bằng giao diện.** Sổ SKU Claims / PIF Register (một dòng cho mỗi claim × SKU × thị trường × kênh) thuộc Gate 3 và 10 và chỉ đọc sau khi Gate 10 passed. Thông tin công bố (Publication Approval) thuộc Gate 10 và 11, nên ở Gate 11 có thể xuất hiện một kênh mới (trang web, mạng xã hội…) mà claim chưa có quyết định claim-use cho kênh đó — và không có chỗ nào để thêm nó, ngoài Backtrack Gate 10.

**Hiện chạy theo (chưa quyết, nên giữ hành vi cũ):** thông báo chặn nói rõ lý do và đường đi (Backtrack về Gate 10). Không có thay đổi luật.

**Câu hỏi:** (a) mọi kênh dự định phải có quyết định claim-use từ Gate 10 (cách đọc hiện tại), hay (b) một kênh mới ở Gate 11 được thêm quyết định claim-use mà không phải Backtrack (thì sổ cần thuộc cả Gate 11, và Gate 11 ký thêm một lần đóng sổ).

**Nếu trả lời (b):** `gate` của `skuClaimsPifRegister` và `rowsOpenToLaterGates` (`config/registers.ts`), cột `gate` của các cột đã khóa ở Gate 10; mục đọc của Gate 11 để sổ có lần đóng thứ hai [ASSUMPTION: R6-Q55].

#### R6-Q56 · Checklist artwork: ai hoàn tất các kiểm tra của Regulatory, và revision đầu của một claim 🟡

**Lộ ra 03/12/2026, khi đi thử Gates 10–11 bằng giao diện.** (a) Các kiểm tra của Artwork / Label Review Checklist mà SME giao cho Regulatory (tuân thủ ở Gate 10, dòng tag chiết xuất độc quyền) nằm trên một sổ mà quyền sửa ô quan trọng (SW-34) chỉ dành cho người được giao sổ — ở đây là Packaging — nên người giữ vai Regulatory không ghi được trạng thái. (b) Một claim chưa bao giờ đặt số revision làm dấu duyệt artwork ghi "CLM-001 r?".

**Cách đọc của ta:** (a) người giữ vai Regulatory của dự án được ghi bằng chứng, trạng thái, lý do "không áp dụng" của MỌI kiểm tra trên sổ này (cấp cột, không phân biệt dòng nào là của Regulatory); (b) một claim chưa đặt revision đang ở revision 1.

**Câu hỏi:** (a) có đúng không, hay chỉ các dòng Regulatory sở hữu mới do Regulatory ghi; (b) revision đầu tiên của một claim là 1 hay phải được đặt tường minh.

**Nếu trả lời khác:** `accountableFunctions` trên bốn cột của `artworkLabelReviewChecklist` (`config/registers.ts`); `stampOf` (`utils/artworkApproval.ts`) [ASSUMPTION: R6-Q56].

#### R6-Q57 · Một lần review không thấy finding nào vẫn phải chọn nhóm nguồn (Vòng 5 câu 2) 🟡

**Lộ ra 04/12/2026, khi đi thử Gate 12 bằng giao diện.** SME nói một review không có finding thì ghi MỘT mục trả lời No, kèm người review, ngày và lý do. Nhưng mục nào cũng bắt buộc chọn "Source / category" trong sáu nhóm của SME, và không nhóm nào nói "không có gì" — người ghi buộc chọn một nhóm sai nghĩa (ví dụ "Individual complaint or adverse event") cho một review không thấy khiếu nại nào.

**Cách đọc của ta (chủ dự án đồng ý 04/12/2026):** thêm một lựa chọn thứ bảy "No finding — the review found nothing", chỉ hợp lệ khi câu trả lời là No; sáu nhóm của SME giữ nguyên.

**Câu hỏi:** (a) một review không thấy gì có ghi bằng lựa chọn "không có finding" như vậy, hay SME muốn cách khác (ví dụ để trống nhóm); (b) một mục có thể nêu nhiều thị trường và lane Gate 12 của mỗi thị trường cần ít nhất một mục nêu tên nó (hoặc không nêu thị trường nào): một mục nêu mọi thị trường có đủ cho một review không thấy gì, hay SME muốn một mục cho từng thị trường.

**Nếu trả lời khác:** `POST_MARKET_FINDING_CATEGORIES` / `POST_MARKET_NO_FINDING` (`types/index.ts`), `changeControlAssessmentProblems` (`utils/changeControlAssessments.ts`) [ASSUMPTION: R6-Q57].

#### R6-Q58 · Khi tạo phiên bản công thức Major, bằng chứng nào của phiên bản cũ không còn dùng được? 🟡

**Lộ ra 07/12/2026, khi chủ dự án hỏi về Gate 9.** Một phiên bản Major mở lại Gate 04–12 và xoá chữ ký, nhưng dữ liệu bằng chứng bên dưới giữ nguyên. Các kiểm tra của Gate 5, 7, 8, 9 chỉ hỏi "đã điền đủ chưa", không hỏi "của phiên bản nào" — nên F2.0 có thể qua Gate 9 chỉ bằng dữ liệu stability, hiệu quả chất bảo quản (PET) và an toàn mắt của F1.0 và ba chữ ký mới. Chỉ Release Authorisation, Released Label Control và artwork đã được duyệt đối chiếu phiên bản.

**Cách đọc của ta (chủ dự án thiết kế 07/12/2026, wireframe phương án A):** việc "cái gì không còn đúng" là phán đoán của người, không phải của phần mềm. Sau khi change control của thay đổi công thức được duyệt, Quality / change-control chọn, cho từng loại bằng chứng (27 sổ mà Gate 05–11 đọc), "Redo for F2.0" hay "Reuse F1.0 evidence". Loại có dấu hiệu rõ — sổ có cột Formula version và đã có dòng ghi một phiên bản — được xếp sẵn vào "Redo"; giữ nó ở "Reuse" cần lý do bằng chữ. Gate 5, 7, 8, 9, 10, 11 mỗi gate có một mục Bắt buộc: quyết định đã được ghi và mọi loại "Redo" mà gate đó đọc đã được làm lại — với sổ có cột phiên bản, là có ít nhất một dòng ghi phiên bản thuộc dòng Major mới (F2.0, và F2.1… nếu sau đó chỉ có thay đổi Minor); với sổ không có cột phiên bản, là Quality / change-control xác nhận đã làm lại. Không có phiên bản Major nào tạo từ một change thì mục luôn thoả. Chỉ áp dụng cho Major; Minor không mở lại gate nên không đụng bằng chứng. **Quyết định phải có trước khi một change công thức được duyệt cho thực hiện** (trạng thái "Approved - Implementation Pending" trở đi), cùng chỗ với chốt triage — lúc đó tác động đã được triage và các vùng kỹ thuật đã được đánh giá, mà phiên bản mới chưa tồn tại; nhờ vậy quyết định luôn có trước khi change đóng. Một change đã đóng từ trước vẫn ghi được quyết định chừng nào nó còn là change đứng sau phiên bản Major hiện tại. Change nào cũng bị hỏi, kể cả khi cuối cùng phiên bản tạo ra là Minor (lúc duyệt chưa biết).

**Phạm vi sau khi rà (2026-12-08, chủ dự án):** cơ chế (ai quyết, mặc định Redo khi có dấu hiệu rõ, "Reuse" cần lý do, thời điểm hỏi, xác nhận làm lại) là luật phần mềm, ghi ở SW-75, không hỏi SME. Chỉ còn **danh mục các loại bản ghi** — loại nào mô tả chính công thức nên phải được xét lại khi đổi Major — là cách đọc nghiệp vụ của ta (33 loại: 27 sổ Gate 05–11 đọc, cộng ba sổ an toàn cố định, đánh giá scale-up, kết quả chi phí/khả thi và chuỗi phê duyệt nghiên cứu, những thứ không phải sổ hoặc là sổ cố định mà ta thêm vào).

**Câu hỏi:** (a) loại nào trong danh sách là sai (không mô tả công thức); (b) loại nào còn thiếu; (c) loại nào luôn phải làm lại với mọi Major, hoặc không bao giờ.

**Nếu trả lời khác:** `evidenceRedoCatalog`, `EVIDENCE_REDO_RECORDS`, `EVIDENCE_REDO_SEEDED_REGISTERS`, `VERSION_MATCHED_REGISTERS` (`utils/evidenceRedo.ts`) [ASSUMPTION: R6-Q58].

#### R6-Q59 · Next Action đã mang qua gate: đến gate nào thì mọi việc phải được đóng hết? 🟡

**Lộ ra 09/12/2026, khi chủ dự án xem slide "Đi tiếp có điều kiện" và hỏi: sang gate sau thì có phải hoàn thành next action outstanding không.** Câu trả lời của SME về B2 (`Business_Rules_Confirmation`): việc còn mở chỉ được tồn tại khi gate qua bằng Proceed with Conditions, còn lại mọi việc phải xong trước khi đóng. Không có câu nào nói **đến lúc nào** việc đã mang qua gate phải đóng. Hiện trạng trong code: `open-next-actions` / `critical-next-actions` của gate N chỉ đếm Next Action có `gateId` đúng gate N (`openNextActions`), và phase completion xét từng gate (`actionsClosed`: một gate qua bằng Proceed with Conditions thì cho phép còn việc thường mở). Kiểu check `nextActionsClosed` có trong `ReadinessCheck` nhưng không mục nào dùng, và nó gọi `openNextActions(project, '')` nên không khớp việc nào. Việc quá hạn chỉ bị đánh dấu (`isOverdue`); trường hợp duy nhất một việc đã mang qua chặn gate sau là điều kiện pháp lý "Before launch" của một thị trường (`sg11-reg-conditions`, Round 5 câu 20).

**Cách đọc của ta:** chưa quyết gì. Chủ dự án nhận xét đúng rằng đến một gate nào đó mọi việc đang tồn đọng phải xong, nếu không việc sẽ bị quên ngay; gate nào là quyết định nghiệp vụ nên hỏi SME, không tự chọn.

**Câu hỏi:** (a) mọi Next Action mang từ các gate trước có phải đóng trước một gate nhất định không, và gate nào (gate liền sau, Gate 10, Gate 11, Gate 12 / đóng dự án, khác); (b) nếu không có một gate duy nhất, có nên chặn gate kế tiếp ngay khi một việc quá hạn riêng không; (c) có loại việc nào được còn mở sau gate đó (ví dụ việc chạy sau ra mắt) không.

**Nếu trả lời khác:** `gateReadinessChecklist` (mục `open-next-actions` / `critical-next-actions`) và `phaseCompletionChecklist` (`actionsClosed`) trong `utils/gateProgress.ts`; kiểu check `nextActionsClosed` (`config/gateReadiness.ts`) nếu chọn một gate cố định [ASSUMPTION: R6-Q59].

#### R6-Q60 · Mức ưu tiên Must / Should / Could trên các bảng yêu cầu của Phase 2–4: có áp dụng không? 🟡

**Lộ ra 10/12/2026, khi chủ dự án chụp bảng "Infant & Baby Safety - Gate 10 PIF and claims" và hỏi sao ta chỉ nói Gate 2, trong khi Gate 10 cũng có cột Priority.** Đáp án 21 của Vòng 4 đặt mức ưu tiên Must / Should / Could cho bảng **Phase 1** `projectRequirements`. `RequirementTable` hiện cột Priority cho mọi bảng yêu cầu của Phase 2–4 vì chỉ `category` là cột phải bật riêng (`OPT_IN_ONLY`), nhưng các kiểm tra đọc priority — `requirementsDispositioned` (mọi dòng áp dụng phải có priority, Must phải xong), `requirementsNoOpenDeferrals`, `requirementDeferralsTracked` — chỉ được khai báo với `section: 'projectRequirements'` ở Gate 2. Các bảng của Phase 2–4 dùng `requirementSectionDispositioned`, chỉ hỏi mỗi dòng Completed hoặc N/A kèm lý do (và `strictRows`, ví dụ "Infant-use safety conclusion" không bao giờ N/A); priority chọn gì hay để trống đều không đổi kết quả. Không có đáp án SME nào nói quy tắc áp dụng cho các bảng đó.

**Cách đọc của ta:** chưa quyết gì. Mở rộng quy tắc là đổi điều gì được qua gate nên là quyết định nghiệp vụ, không tự chọn (chủ dự án, 10/12/2026).

**Câu hỏi:** (a) có áp dụng cho các bảng yêu cầu Phase 2–4 không, tất cả hay một số bảng; (b) nếu có, dòng chưa có priority có giữ gate như ở Gate 2 không; (c) nếu có, Should/Could chưa xong có mang qua gate bằng Proceed with Conditions kèm Next Action như Gate 2 không, hay cách khác (một số dòng không bao giờ được để mở); (d) nếu không, có bỏ cột Priority khỏi các bảng này không.

**Nếu trả lời khác:** `columns` mặc định của `RequirementSectionConfig` (`config/phases.ts`) và `shows('priority')` trong `RequirementTable.tsx` nếu bỏ cột; nếu mở rộng thì khai báo thêm `requirementsDispositioned` / `requirementsNoOpenDeferrals` / `requirementDeferralsTracked` với `section` của từng bảng (`config/gateReadiness.ts`), và `DEFERRABLE_PRIORITIES`, `REQUIREMENTS_SECTION` trong `utils/requirementDeferral.ts` đang chỉ nhận một bảng [ASSUMPTION: R6-Q60].
