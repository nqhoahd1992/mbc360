# MBc360 — Follow-up questions, Round 6

**For:** the subject-matter team (NPD / Quality / Regulatory / Safety)

This round has sixty questions. They follow from your answers in Round 5, and from details we found while building them. In short:

- **Questions 1 to 17** are the details your Round 5 answers 1 to 11 and 37 leave open: how to read the reviewer names (1); a page listing every role and what it decides (2); who may be named to hold a function (3); what voids an acknowledgement (4); how foreseeable contact and the unstructured surveillance conditions are recorded (5); how a change to a company list reaches the projects relying on it (6); how the fields of a post-market finding are filled (7); which readiness items belong to one market (8); how a superseded safety finding is confirmed (9); what counts as a change of basis on the watch-lists (10); a version's supersession market by market (11); "critical" and Change Control for a Claims Library change (12); the scale-up assessment area by area (13); who may accept a watch-list finding (14); a gap carried by a tracked Next Action (15); a Change Control that names a passed gate (16); and one master change record (17).
- **Questions 18 to 24** are details of other Round 5 answers: a market added after Gate 1 (18); closing a register (19); "not applicable" on a requirement row (20); deferring a Should or Could requirement (21); the general restricted-and-caution assessment (22); and two places where a field is now filled from company reference data (23 and 24).
- **Questions 25 to 45** ask "have we read your answer correctly?": publication channels and the claim-use decision (25); the claim review at Gate 3 (26); Gates 10 to 12 per market and withdrawn markets (27); the regulatory dossier by component (28); costing at Gate 5 (29); performance feedback and early post-launch review (30); one person holding two roles (31); an open Critical action (32); updating the PIF of a market on sale (33); deviation records (34); pre-work (35); the evidence basis across the gates and release authorisation (36); approved artwork and release history (37); market pack requirements (38); register applicability (39); the approved change before the new formula version (40); watch-list screening at Gate 4 (41); the evidence standard (42); accepted conditions and problems found after a gate passed (43); which function each Owner word stands for (44); several changes behind one label (45).
- **Questions 46 to 60** are later findings: Batch Formula Trace (46); proprietary-ingredient names and the label checklist (47); the evidence disposition of a raw material (48); several panel samples (49); pre-work on a register used at several gates (50); who records the claim review (51); classifying a raw material for the first time (52); artwork for each market (53); where the authority's notification is recorded (54); a publication channel first needed after Gate 10 (55); who completes the Regulatory checks on the artwork checklist (56); how a review that found nothing is recorded (57); which records describe the formula when a Major version is made (58); by which gate every Next Action carried past a gate must be closed (59); and whether the Must / Should / Could priority applies to the requirement tables of Phases 2 to 4 (60).

Where we say "the software development team" we mean the team building this application — not the owner of any product development project.

You can reply by letter, for example "(a) — yes, (b) — row 3 should be …, (c) — option (ii)".

---

## Question 1 — How should we read the reviewer names in the "Acknowledgement function" column?

*Where in the application:* On the **New Project** form (**All Projects** page) the **Functions** section lists who holds each function on a project. On a gate's tab of a **Phase** page, a "not applicable" reason that the system wrote for a critical item is acknowledged by the person who holds the function you named for that item, and it shows "Unassigned" while nobody holds it.

In the table in your answer 1(a) you named who has to acknowledge each critical item. The names are written in several shapes:

- plain function names: *Safety*, *Regulatory*, *Quality*;
- a function with a word after a slash: *Quality / microbiology reviewer*, *Quality / post-market reviewer*, *Quality / change-control reviewer*, *Safety / study reviewer*;
- two functions joined with "with", "and" or ";": *Safety with Regulatory*, *Quality with Manufacturing / R&I*;
- two or three names that stand alone: *Authorised human-study reviewer*, *Technical claims reviewer*, *R&I / Marketing*.

You did not say how these relate to each other, so the software development team has to choose. We noticed one pattern in how you wrote them and we have built on it. **We want to check that we read it correctly, because it decides who is allowed to acknowledge an item.**

**Our reading.** A word that starts with a **capital letter** names a **function that stands on its own**. A word in **lower case after a slash** names a **specialist who sits inside** the function written before the slash. So *Quality / microbiology reviewer* is a Quality person who covers microbiology, and *Safety / study reviewer* is a Safety person who covers studies. A name with no function in front of it (*Authorised human-study reviewer*, *Technical claims reviewer*) we have **kept as its own function with exactly your wording**, because you did not say which function it belongs to.

| Name in your table | How we read it | Right? Or what should it be? |
|---|---|---|
| Safety | A function on its own | |
| Regulatory | A function on its own | |
| Quality | A function on its own | |
| Quality / microbiology reviewer | A specialist inside **Quality** (for *Preservative strategy*, *Preservative efficacy status*) | |
| Quality / post-market reviewer | A specialist inside **Quality** (for *Scheduled market feedback review*, *Baseline post-market surveillance*) | |
| Quality / change-control reviewer | A specialist inside **Quality** (for *Change-control links*) | |
| Safety / study reviewer | A specialist inside **Safety** (for *Infant testing triggered by use and risk*) | |
| Authorised human-study reviewer | Its own function, no function named in front of it (for *Human-study approval before recruitment*) | |
| Technical claims reviewer | Its own function, no function named in front of it (for *Product-performance evidence*) | |
| Manufacturing / R&I | Two separate roles — the Manufacturing function and the R&I review area — either of which may acknowledge (for *Scale-up / pilot status*, alongside Quality) | |

**(a)** Is this the right way to read the capital letters and the lower-case words? If not, how should they be read?

**(b)** Please correct any row of the table above that we have read wrongly.

**(c)** Where a specialist is named — for example *Quality / microbiology reviewer* — who may acknowledge that item?

- (i) Only the person who holds that specialism. A person who holds *Quality* but not the specialism may not acknowledge it. *This is what we have built.*
- (ii) Either the person who holds the specialism or the person who holds the function it sits in (here, *Quality*).
- (iii) The person who holds the function it sits in, and the specialist only where one has been named for the project.
- (iv) Something else (please describe).

**(d)** For the two names with no function in front of them, does either belong inside one of the functions you listed in answer 37(b)?

- *Authorised human-study reviewer* — does it sit inside **Clinical / Study Coordinator**?
- *Technical claims reviewer* — does it sit inside **Technical Claims**?

**What we have built, so you can see the effect.** The four specialists and the two stand-alone names are each a separate field on the New Project form, and each is required like every other role. Only a project created before that rule can show one as **Unassigned**, and then the item waits until somebody is named, as you asked in answer 37(b). We have **not** treated a Quality person as able to stand in for *Quality / microbiology reviewer*, and we have **not** treated *Authorised human-study reviewer* or *Technical claims reviewer* as the same as the functions you listed in 37(b). If you answer differently, we change who may acknowledge each item.

---

## Question 2 — Please check the page that lists every role and what it is authorised to do

*Where in the application:* On a project, **System Guide & Reference** in the sidebar, then **Role & Authority Matrix**. It is read-only and is generated from the same settings the application uses, so it cannot show something the application does not do. We can also send you a copy of the page.

In answer 37(b) you asked us to record the authorised role matrix and the named assignments. The page does this. For every role a project can name, it shows:

- whether it is a review area, a function, or a specialist inside a function;
- who holds it on this project (or Unassigned);
- how many sheets it owns, co-reviews and co-signs;
- which "not applicable" reasons it acknowledges (from your answer 1(a)), and which other role must acknowledge the same reason with it;
- any other authority it has.

Below that the page lists the authority that does not belong to a role but to the project's assignments, and the independent function required at each critical gate.

**(a)** Please read the page. Is each role's authority correct? Please tell us what is wrong or missing.

**(b)** The page lists seven kinds of authority that follow the project's assignments rather than a role. Six of them are below for you to confirm or correct (who nominates the signers of a phase or a gate is decided by the project owner, so it is shown on the page but not asked here):

| Action | Who may do it today | Right? Or what should it be? |
|---|---|---|
| Record a gate's decision, or backtrack from it | The person nominated as "Approved by" for that gate, the project Lead, or an administrator | |
| Approve a phase | The person the project Lead nominated for that row | |
| Change a market's PIF, regulatory, claims and launch approvals | The project's Regulatory and Project Manager people, the project Lead, or an administrator | |
| Confirm that an old formula version is superseded in a market | Each of the ten facts: the person holding the function accountable for it; the market is coordinated by Quality; the completed transition is confirmed by the Final Approver authority | |
| Assign or change who holds a function on the project | The project Lead, or an administrator | |
| Acknowledge a "not applicable" reason the system wrote | The person holding the function named for that item | |

---

## Question 3 — Who may be named to hold a function on a project?

*Where in the application:* On the **New Project** form (**All Projects** page), the **Functions** section; and the **Project team** card on a project's overview, which shows who holds each function. The project Lead names or changes the holder with **Edit project** on the same Overview.

In answer 37(b) you said to "allow the project Lead to nominate authorised people **from the company role matrix**". We are not sure what the company role matrix is, so we have not built the limit it may imply.

Our reading is that it is the company-wide list of roles you gave us in answer F6 (21 July): Project Owner, R&I/Formulation Contributor, Safety Reviewer, Quality Reviewer, Regulatory Reviewer, Packaging/Artwork Contributor, Marketing/Sales Contributor, Supply Chain Contributor, Manufacturing Link Contributor, Study Author, Department Study Reviewer, Independent Study Reviewer, Published Information Technical Reviewer, Published Information Regulatory Reviewer, Final Approver, System Administrator and Read-only Viewer. Each person in the application is given one of these roles by an administrator. On that reading, when the Lead names the person who holds a function, the choice would be limited to people who hold a matching company role — for example only a Safety Reviewer for *Safety / Scientific Review*.

**What we have built.** When the Lead names the person who holds a function, the list offers **every active user**, whatever company role that person has. We did this because the functions in your answers do not line up one-to-one with the 17 roles, and a strict limit would have left some functions with nobody to choose. The consequence is that, for example, a person whose company role is *Read-only Viewer* can currently be named as *Safety / Scientific Review*.

**(a)** Is "company role matrix" the list of 17 roles from answer F6? If not, what is it?

**(b)** When the Lead names who holds a function, should the choice be:

- (i) limited to people who hold a matching company role;
- (ii) open to anyone, but with a visible warning when the person does not hold a matching company role;
- (iii) open to anyone, as it is now;
- (iv) something else (please describe).

**(c)** If the choice is limited (or warned), which company role or roles may hold each function? Please fill in the right-hand column. Four of the functions have no obvious match in the list of 17: *Clinical / Study Coordinator*, *Finance*, *Legal / IP* and *Commercial Approver*.

| Function | Company role(s) that may hold it |
|---|---|
| Safety / Scientific Review | |
| Clinical / Study Coordinator | |
| Technical Claims | |
| Regulatory Claims | |
| Manufacturing | |
| Finance | |
| Legal / IP | |
| Commercial Approver | |
| Authorised human-study reviewer | |
| Technical claims reviewer | |
| Quality / microbiology reviewer | |
| Quality / post-market reviewer | |
| Quality / change-control reviewer | |
| Safety / study reviewer | |

Quality, Regulatory, Packaging / Artwork and Project owner are also roles the Lead may assign. Should they too be limited to a matching company role?

**(d)** For a function with no matching role in the list of 17, should a new company role be added, or may the Lead name anyone?

---

## Question 4 — What counts as a "material change" that voids an acknowledgement?

*Where in the application:* The block that asks a named person to acknowledge a "not applicable" reason the system wrote, on the page that holds the data behind it (for example the Pregnancy / Breastfeeding Caution Limits register). Once acknowledged, the block shows who acknowledged it and when.

In answer 1(c) you said that "a material change to target users, formula, markets, evidence or the rationale invalidates the affected acknowledgement", that the item is then reassessed against the new facts, and that "pure spelling or formatting corrections may retain the acknowledgement with a recorded editorial change". You did not say what counts as material, so we have read it as follows.

**What we have built.** An acknowledgement is recorded against these facts of the project, and it stops counting, with the item waiting again, as soon as any of them changes:

- the **target users** ticked at Gate 02;
- the **age groups** confirmed for a family-use product;
- the project's **markets**;
- the **major** formula version;
- whether the **foreseeable-contact reason** is given and confirmed (this counts only while no maternal or infant user is ticked);
- the **Yes / No answers** to the four surveillance conditions the application cannot read (question 5).

The item is then waiting for an acknowledgement again and the person is told the facts changed. Once the item's gate has passed its evidence is locked, so a change made afterwards (a market added after launch, for example) does not void it; changing those facts for a gate that has passed is a Backtrack, which reopens the gate. A change to the **wording** of the reason alone leaves the acknowledgement standing and the block says the wording was corrected.

**What we have not built.** *Evidence* is not one of these facts, because we could not tell which evidence you mean. A **minor** formula version does not void an acknowledgement: it does not reopen any gate, and voiding the acknowledgement of a gate that has already passed would reopen it without anyone deciding to.

**(a)** Is this list of six facts right? Please add or remove any.

**(b)** Which evidence should void an acknowledgement, if any? For example a new or changed safety, stability or claim-evidence record, or a change to the ingredient list's risk classification.

**(c)** Should a **minor** formula version void it, or only a major one? If a minor one should, what should happen to a gate that has already passed?

**(d)** Who decides that a correction is purely editorial: the person who holds the function, or the system?

---

## Question 5 — How should "reasonably foreseeable contact" and the unstructured surveillance conditions be recorded?

*Where in the application:* **Phase 1, Gate 02 tab**, inside the Target Users card, a box "Foreseeable maternal and infant contact" that appears only while no pregnant, breastfeeding, postpartum or infant user is ticked; and **Phase 4, Gate 12 tab**, a new block "Enhanced-surveillance conditions the application cannot read".

In the closing paragraph of answer 1 you said that a maternal or infant exclusion "must consider intended and reasonably foreseeable contact, not only marketing ticks", and that an enhanced-surveillance "not applicable" "must assess all applicable triggers, including those not yet structured in the app". You did not say where those judgements are recorded or what the answer looks like, so we have built the following. The four surveillance questions are answered **Yes** or **No**; a **No** must carry its reason and the person who confirmed it ("Record as me"), and editing either withdraws the confirmation; a Yes needs neither. The foreseeable-contact box has no Yes or No, only the reason.

- **Foreseeable contact (one written reason, as you wrote one sentence):** "Why is contact with a pregnant, breastfeeding or postpartum user, or with an infant, not reasonably foreseeable?" It appears only while none of those users is ticked, and Save stays disabled until a reason is written **and a person has recorded themselves as confirming it** ("Record as me", the same way a change is confirmed as administrative-only). A reason nobody has confirmed does not switch anything off. Editing the reason withdraws the confirmation, so the person confirms the new wording. There is no Yes: if such contact is foreseeable, the user is ticked, and that switches the pathway on. A written reason switches both the maternal and the infant pathway off (one reason cannot say which, so we read it as both). Ticking one of those users hides the box and keeps the text, and the ticks then decide on their own: a pregnant, breastfeeding or postpartum user ticked alone means the infant pathway is not assessed from this box, and an infant ticked alone means the same for the maternal pathway.
- **Surveillance, one question per condition** (these are the four of your fourteen conditions for enhanced surveillance that the application has no data to read):
  - "Is there a new or unusual active ingredient?"
  - "Is there a significant complaint trend?"
  - "Is there a recurring quality or performance issue?"
  - "Does an approved surveillance plan require enhanced surveillance?"

A project with no maternal or infant user ticked and no written reason is treated as **not yet assessed**, not as "does not apply": the items that depend on it wait. Ticking the user makes the pathway apply; for surveillance a single Yes on any of the four puts the product under enhanced surveillance, and "does not apply" needs all four answered No with a reason. Every existing project starts with all five unanswered, except where its earlier maternal and infant answers were both No with a reason: that reason carries over.

**(a)** Are these the right questions? Please correct the wording.

**(b)** Who answers each one, and at which gate? We placed the first two at Gate 02 and the four surveillance questions at Gate 12.

**(c)** The four surveillance answers already carry the person who confirmed them ("Record as me"); what they lack is a date, which the family-use ages carry. Should they also carry one? And who counts as an authorised person for each of them? Today any signed-in person can record themselves, and the application cannot tell whether they are authorised.

**(d)** Is the complaint trend one of the conditions the application cannot read? We read "a safety or adverse-event issue recorded on the post-market feedback list" as covering safety signals and adverse events only, so a trend of complaints with no safety component is not seen by the application. Please confirm.

**(e)** Are there other conditions the application cannot read that should be asked?

**(f)** On Gate 03 one Key Gate Check row reads "Concept direction and benchmark/competitor review recorded". When a change is confirmed as administrative-only (answer 11) the competitor/benchmark review is not required, so we made the whole row not required and read-only for that project. Is the concept-direction half also exempt for an administrative-only change, or should it stay required and be recorded on its own?

---

## Question 6 — How should a change to a company list reach the projects that already rely on it?

*Where in the application:* the five company lists (Raw Material Risk Overlay, Regulatory market profiles, Claims Library, Restricted & Caution List, Proprietary Ingredient Names — they all raise the same signal, and this question describes the mechanism common to all) and, on each project, the **Project Overview**, in a block "Impact of changes to the company lists".

In answer 1(d) you said that a passed gate keeps the list version it used; that a relevant list change "creates a tracked impact assessment, with an owner and due date"; that "a credible Critical safety issue, prohibition or mandatory market restriction puts affected current use/release on hold pending qualified review"; and that Safety/Regulatory and Quality decide scope, urgency and any reopening. You did not say who raises it, who owns the assessment, or what "use/release" means in the application. We have built the following.

- **A passed gate keeps the lists it passed on.** A later edit changes nothing it decided; the project shows a notice of what changed.
- **The person who changes a list raises the signal and proposes how critical it is.** When saving they propose a level (Low, Medium, High or Critical), say whether it is an urgent safety issue or mandatory restriction and whether a safety issue is involved, give the reason, and give the date by which the affected projects must review it.
- **Every live project that relies on the entry and has passed at least one gate gets an impact assessment**, owned by the function that judges that kind of list: Safety for a material's risk classification; Regulatory for a market's requirements; for a Claims Library change, the Technical claims reviewer, Regulatory and Quality (and Safety when a safety issue is ticked).
- **A Critical change puts release on hold, and only release.** A proposed Critical level holds release only once a qualified function on the project has confirmed it, unless it is urgent, which holds at once (see question 12 for the detail). Gates 10 to 12 cannot pass, and the markets the change covers cannot have launch approved or an actual launch date recorded, until every function on the assessment has concluded. Everything else in the project stays open so the work can be corrected. A market's requirements hold only that market; a material or a claim holds every market of the project.
- **Each function records one conclusion**: "No impact", or "Impact on this project" naming the Change Control record that deals with it, with a rationale either way. The person who raised the change cannot conclude it, and an administrator account does not stand in for the function.
- **A change that is not proposed as Critical** only opens the assessment; nothing is held.

**(a)** Is "use/release" the right reading? We hold the release gates (10 to 12) and the launch of the markets affected. Should the hold also stop anything else, or should it reach products already on sale (for example by requiring a decision on their current use)?

**(b)** Are the owners right: Safety for a material's classification, Regulatory for a market's requirements, and for claims wording the Technical claims reviewer, Regulatory and Quality (with Safety when a safety issue is ticked)?

**(c)** Should a project that has not yet passed any gate also receive an assessment? We left it out because its checks already read the current list.

**(d)** An impact that needs rework is concluded by naming a Change Control record. Should concluding also reopen the affected gates, or is that for the people with authority to decide, as now?

## Question 7 — How should the fields of a post-market finding be filled and which are mandatory?

*Where in the application:* **Phase 4**, **Gate 12** tab, block "Change Control required for the post-market finding?".

In answer 2 you listed what each finding carries: a generated Finding ID, source/category, source record link, date identified, affected SKU/formula/batch and market(s), review-cycle ID, severity/priority and disposition, and you said Yes, No and Pending each carry a reviewer, a date and a rationale. All of it is built. You did not say which fields are mandatory or what values some of them take, so we read it as follows:

- **Source / category:** the six kinds in your answer 2(b), plus one of ours, "No finding — the review found nothing" (it can only be answered No), used when a review found nothing (see question 57); mandatory, since that is what makes an issue a finding.
- **Affected market(s):** several may be chosen; mandatory.
- **Review cycle:** chosen from the project's post-launch review schedule (for example "Vietnam, three months") and the reviews already recorded; mandatory once the project has any review cycle. Until a market has launched there is none, and none is asked for.
- **Severity / priority:** the same Low, Medium, High, Critical scale used elsewhere; optional.
- **Disposition:** free text, optional, because you did not give the values.
- **Affected SKU / formula / batch:** one text box.
- **Source record link** and **date identified:** optional.
- **Pending** also needs a reviewer, a date and a rationale (what is awaited), as you wrote; an entry with no answer yet asks for nothing.

*Unrelated markets continue:* a Pending finding in one market no longer holds the other markets (see question 8). A review that a Pending finding belongs to cannot be closed.

**(a)** Does disposition have a list of values? If so, which?

**(b)** Should a finding in a market that has not launched yet be tied to a review cycle, and if so to which?

**(c)** Is the split between mandatory and optional fields above right?

**(d)** Is the shared Low / Medium / High / Critical scale right for severity / priority?

**(e)** Should the affected SKU, formula and batch be three separate boxes?

## Question 8 — Which readiness items are a market's own requirements?

*Where in the application:* **Phase 4**, the **Gate 10, 11 and 12** tabs, which now start with a market switch.

You said that unrelated markets may continue where their own requirements are met. Gates 10 to 12 were already signed one market at a time, but every readiness item looked at the whole project, so an open finding or an unfinished label row in Vietnam also held Singapore. We now judge each market's lane on its own data. You did not list which items belong to a market, so we read it off which data carries a market:

- **Judged per market (37 items in all):** the regulatory checklist and the ASEAN checklist, claim evidence in the SKU claims register, artwork approval and artwork claims, published-information approval, GMP links, released labels, regulatory approval, launch approval, the Gate 10 sign-off of each market, changes that name a market, and the post-launch review, baseline surveillance and Change-control items. Also per market: the infant PIF content, the market pack requirements, markets added after Gate 1, the regulatory conditions that must be met before launch, the artwork change links, deviations (Gates 11 and 12) and a Critical deviation, the release pathway, the triage of post-market signals, and an open Critical post-market record.
- **Judged for the whole project, so they hold every market:** the formula and the raw-material evidence, safety evidence, the dossier content, claim evidence wording and exemptions, production, complaints and CAPA, and the four surveillance conditions the application cannot read.
- A record that names no market is treated as concerning every market, so it can hold a market but never release one.

Two things are stricter than before: a market with no finding recorded for it is held at the Change-control item (a review that found nothing records a No for that market), and a project is ready exactly when all its markets are.

**(a)** Is the list of items judged per market right?

**(b)** May a market that has not launched yet pass Gates 10 and 11 independently of one that has?

**(c)** Is it right that each market's review records its own "no findings requiring Change Control"?

We went further than the readiness items, so that a market is not held by another's:

- **Requirement rows that belong to a market.** In the table "Dossier / HCP Evidence Checks" the row **ASEAN PIF mapped** is now one row for each ASEAN market (none for a market outside ASEAN), and **Country-specific restrictions** is one row for each market. We only split the two rows whose own wording names a market or a country; every other row is still one row for the product.
- **The country/pathway Key Gate Check, two Infant & Baby Safety rows, and the post-market feedback lists.** The Gate 10 check "Countries/regulatory pathway matched and PIF/evidence file mapped" is now one check for each market. In the Infant & Baby Safety table for Gate 10, **Approved age and use statements** and **Label warnings and directions** are one row for each market. The three Gate 12 lists (feedback source, issue type, resulting action) are listed separately for each market.
- **Next actions belong to one market or to all.** On Gates 10 to 12 an action can name a market; one that names none holds every market.
- The Gates 10 to 12 tabs show the rows and actions of the market chosen at the top, and a market's signature covers only that market's rows and actions.

**(d)** Besides the rows, checks and lists named above, which others on Gates 10 to 12 are a market's own (for example the rows "Approved HCP wording" and "PIF/CPSR export-ready", or the other Key Gate Checks)?

**(e)** Is it right that an action on Gates 10 to 12 that names no market holds every market?

**(f)** When one market's lane is sent back by a manual Backtrack, should that affect only that market, or the other markets too?

## Question 9 — A superseded High or Critical safety finding: how should each confirmation be checked?

*Where in the application:* **Formulation Safety** page, table **Critical Safety Findings**, when a finding's Status is "Superseded".

You told us what a superseded High or Critical finding needs: a valid replacement Finding ID, the safety reviewer's reason, the date of supersession, a link to the replacement assessment or evidence, confirmation that each outstanding action is transferred, retained or validly cancelled, and who authorised and who verified it. We have built that. A superseded finding is no longer asked for the closing package, only for this record, and neither it nor its replacement can be removed. Your answer leaves a few details open, so we read them as follows:

- **The reason** goes in the same "Safety reviewer conclusion" box a closed finding uses.
- **The action confirmation is one choice for the finding**: *Transferred to the replacement*, *Retained on this finding*, *Validly cancelled* (your words), and a fourth of ours, *No outstanding action*, so that a finding with no action to account for can still be confirmed. We check it against the actions: *Transferred* needs the replacement to carry an action of its own; *Retained* needs this finding's action to be still open; *Validly cancelled* needs this finding's action to have the status Cancelled; *No outstanding action* is refused while this finding's action is still open.
- **Authorised by** and **verified by** are each recorded as the signed-in person. They may be the same person.
- The record is asked of **High and Critical** findings only; a Medium or Low superseded finding needs only its replacement.

**(a)** Is one choice for the whole finding enough, or must each action be confirmed separately when there are several?

**(b)** Is an action with the status Cancelled enough for "validly cancelled", or must the cancellation also carry a reason or an approver?

**(c)** Must the person who authorises the supersession and the person who verifies it be two different people?

**(d)** Is the fourth choice, "No outstanding action", right?

## Question 10 — Watch-lists: what counts as a change of "basis", and how is a reassessment cleared?

*Where in the application:* Registers **Prohibited Ingredient Watch-list** and **Pregnancy / Breastfeeding Caution Limits**, the match shown on each row, and the Gate 4 and Gate 7 readiness lists.

You told us both lists must flag a formula match by themselves, keep the matching result apart from the reviewer's classification with the formula and list version and the match basis, and mark an earlier conclusion for reassessment where the basis changes. We have built that. A matching ingredient now sets the row to "REVIEW - possible formula match" on both lists; each row shows what matched, against which formula version and which list; and a conclusion reached on a different match is marked "Reassessment needed" without changing what the reviewer chose. Your answer leaves a few things open, so we read them as follows:

- **The basis is the set of matching ingredients**, each by the CAS number or name it matched on. Percentages and the order of the lines are not part of it, so a trial batch that only changes a percentage reopens nothing. Adding a new matching ingredient, or removing one, changes the basis.
- **The list version** is a label we keep for the built-in lists and change whenever a group, keyword or CAS number changes. The controlled lists you described have not been supplied yet.
- **A reassessment is cleared when the reviewer records a new review date** (or changes the Gate 4 disposition). Saving the same date again does not clear it, and it is never cleared by itself.
- **A row marked for reassessment holds Gate 4 and Gate 7.** Because Gate 4 is only passed while nothing blocks it, a Gate 4 that had passed opens again when a new matching material appears. We read "must reopen its affected review" this way, rather than as an automatic Backtrack.

**(a)** Is the basis, as the set of matching ingredients without percentages or order, right?

**(b)** What should the "list version" be once the controlled lists exist?

**(c)** Is recording a new review date (or changing the disposition) enough to clear a reassessment, or must the reviewer record something more?

**(d)** Should a new matching material reopen only that row, and so hold the gate until it is reassessed, or should it send the whole project back to Gate 4 explicitly?

## Question 11 — A version's supersession market by market: how should we read the details your answer leaves open?

*Where in the application:* **Formula BOM** page, card **Formula supersession (per market)**, the **Propose a new formula version** form, and **Phase 4**, post-launch reviews.

You told us how an older formula version is superseded: each of the ten facts is confirmed by the function accountable for it, Quality coordinates the market, the authorised final approver confirms the completed transition; the state is kept per market (Active, Transition, Superseded) and the version's state follows from those; a Minor change starts nothing by itself; a documentation-only correction needs no stock transition; a version never released can be superseded once there is confirmation that it was not released; the market's review schedule continues and a materially changed formula has its own early reviews. We have built all of that. Where your answer leaves a detail open we read it as follows:

- **Who confirms which fact.** Replacement version: R&I. Effective transition date: Quality. Last release date and "no further batches": Quality or Manufacturing (whoever holds either on the project). Regulatory notification, artwork and ingredient-list transition, PIF update: Regulatory. Stock disposition: Supply Chain. The Sales & Marketing and the distributor communications: Sales & Marketing.
- **The authorised final approver** is the person holding the Final Approver authority, the one who already gives the commercial approval of a formulation change. An administrator keeps full rights.
- **A different implementation date in the transition plan** is the "effective transition date" a person records. Recording it starts that market's transition at once; we do not wait for the date to arrive. The transition also starts when a Major replacement version is approved for launch in that market (Gate 11), without any date being recorded.
- **The version's own state:** Superseded when every market is; Active while any market is still Active; otherwise in Transition.
- **A documentation-only correction** is ticked by the person proposing the version (Minor only, with its reason); a Technical or Quality person other than the proposer then confirms it (see question 31), and the version it revises is superseded at once.
- **A materially changed formula's early reviews:** only a **Major** version launched in a market after the first launch there, with the three-month review (and the one-month review where enhanced surveillance applies), counted from that version's own launch. The market's schedule keeps running from the first launch beside them.

**(a)** Is this assignment of the facts to functions right — in particular, whose is the effective transition date?

**(b)** Who, in the company, is the "authorised final approver"?

**(c)** Is a recorded effective date, or the approval of a Major replacement for launch in that market, enough to start the transition, or must a date have arrived?

**(d)** Which are the early review milestones of a materially changed formula?

**(e)** May one review cover both versions in a market, and how should it be recorded?

## Question 12 — A change to the Claims Library: how should we read "critical" and the Change Control rule?

*Where in the application:* Company-level page **Claims Library** (menu "Company Reference Data"): the "Effect on projects that already use this" block when saving or withdrawing; and, on each project, the card **Impact of changes to the company lists**.

You told us how a Claims Library change is judged: the same four words (Low, Medium, High, Critical); Regulatory records the market and legal impact, Technical the evidence impact, Safety where a safety issue is involved; criticality is confirmed by the relevant qualified functions with Quality coordinating; an urgent safety issue or mandatory restriction holds at once and escalates; stopping a sale is a company decision; a Change Control is required when the change affects approved or released wording, artwork, the PIF or authorised market use, and not for an unused entry or an editorial correction; and further use of withdrawn wording stops. We have built that. Where your answer leaves a detail open we read it as follows:

- **A Critical proposal holds nothing until it is confirmed.** The person changing the list proposes the level. A proposed Critical change holds release on a project only once a qualified function on that project has confirmed it, unless it is marked an urgent safety issue or mandatory restriction, which holds at once. (Before your answer, marking a change Critical held release immediately; changes already marked that way are kept as urgent, so no hold was lifted.)
- **One qualified function is enough to confirm.** Any one of the functions named on the project's assessment (Technical, Regulatory, Quality, and Safety where a safety issue is ticked). The person who proposed it cannot confirm it.
- **Escalation** means the assessment also goes to Safety, Regulatory and Quality, and shows as escalated. The application sends nothing outside itself.
- **Safety involved** is a box the person changing the list ticks.
- **What forces a Change Control:** any one of the four effects you listed. Choosing "none — unused entry or editorial correction" closes the assessment as "No impact" with its reason.
- **Each of Technical, Regulatory and Quality records its own conclusion**, and the assessment is concluded when all have.
- **Withdrawn wording** can no longer be newly picked for a claim; a link a claim already had stays on record and the claim goes back to review.

**(a)** Should a proposed Critical change really hold nothing until it is confirmed?

**(b)** Is one qualified function's confirmation enough, or must Regulatory and Technical confirm together?

**(c)** What should escalation do beyond showing on screen — which functions must be told when a change is escalated?

**(d)** Are those four effects the whole list that forces a Change Control?

**(e)** Does Quality record a conclusion of its own, or only coordinate?

## Question 13 — The scale-up assessment, area by area: how should we read the details your answer leaves open?

*Where in the application:* **Phase 3**, **Gate 9** tab, the block "Scale-up risk identified?", now a list with one entry for each affected area.

You told us to record the assessment as one entry for each affected area, picked from the existing eighteen, with before and after, the Yes / No / Pending risk, the reason, the pilot or verification required, the evidence, the assessor and the date; an empty list is incomplete; a Pending entry blocks Gate 9; a Yes needs its verification; the open-ended area needs a description; a new formula must be assessed and a No cannot switch that off; a separate pilot may be waived only with Quality, Manufacturing and R&I. We have built that. Where your answer leaves a detail open we read it as follows:

- **The display groups.** *Process, site and scale:* manufacturing site, equipment type or scale, batch size, order of addition, mixing speed or time, homogenisation, heating or cooling profile, maximum temperature, hold time, pre-processing or ingredient hydration, transfer method, filling method, packaging/filling interface. *Formula and materials:* formula composition, active or preservative concentration, water quality or process-water source, process aid. *Other performance risks:* the open-ended area.
- **Before or after the formula lock** is said by the person assessing the change, not worked out. A change after the lock must link its Change Control record; before the lock it may name the development iteration.
- **An ordinary reformulation** also switches the assessment on, because you wrote that it still needs a documented risk screen; the least that can be recorded is the reviewed "no affected area" entry.
- **On a new formula, every entry answered No is a waiver of a separate pilot.** It needs the reason it is equivalent to a qualified process, a link to the supporting verification, and a confirmation from each of Quality, Manufacturing and R&I (each given by the person holding that function on the project, as themselves). The three come one after another, so this holds Gate 9 rather than refusing the save.
- **The "no affected area" entry** is always answered No, with its reason, assessor and date.
- **Projects that already answered** have that single answer turned into one entry under the open-ended area.

**(a)** Is the grouping of the eighteen areas right?

**(b)** Should "before or after the formula lock" be worked out from the data (for example, whether Gate 5 had passed when the change was recorded) instead of being said by the assessor?

**(c)** Should an ordinary reformulation need the same waiver on a No as a new formula, or something lighter?

**(d)** Is the waiver one per entry, or one for the whole assessment?

**(e)** Must Quality, Manufacturing and R&I be three different people?

## Question 14 — Who may accept a watch-list finding: how should we read the details your answer leaves open?

*Where in the application:* Registers **Prohibited Ingredient Watch-list** and **Pregnancy / Breastfeeding Caution Limits**: the finding's detail panel, "Handling the finding" (Reviewer assessment, Reviewer, Second reviewer, Safe to carry, and the Classification).

You confirmed that the qualified subject reviewer records the acceptance, that where both Safety and Regulatory are relevant we obtain both, that where neither is assigned the row is routed for triage, that an administrator cannot supply the acceptance without the authority, and that the authority covers every assessment that clears or changes a finding. We have built that. Where your answer leaves a detail open we read it as follows:

- **Which functions are relevant.** The row's status decides when it names a function (Needs Safety Review, Needs Regulatory Review). Otherwise the row's Owner column decides: it names Safety, Regulatory or both. An Owner naming neither sends the row to triage.
- **"Obtain both"** means two reviewers on the row: the Reviewer, and a Second reviewer from the other function who names themselves (nobody can be named for them). Together they must cover both functions, and a row without the second reviewer is incomplete at Gate 4.
- **Triage** means nobody can be chosen as Reviewer and nobody can clear, close or accept the row until its status names a function.
- **The acts that need the authority** are: assessing as Non-critical, assessing as Not a true match (the closure), ticking "safe to carry", and choosing the classification "No issue identified" or "Considered — not selected" on a row that has a match with the formula. Raising a finding (Critical) and asking for further information are not acceptance, so anyone may record them.
- **"A separate conclusion" for Further information required** is a tick, "The remaining uncertainty is non-critical, bounded and safe to carry", given by a qualified reviewer, together with the linked action. Without the tick the row blocks even Proceed with Conditions.
- **Who records an act** is one of the reviewers named on the row, holding the right authority. An administrator can do it only by also holding a role with that authority.

**(a)** Is "obtain both" two reviewers, one for each function, or is one person holding both authorities enough?

**(b)** Is the list of acts right — in particular, does a clearing classification apply only to a row that has a match?

**(c)** May anyone really record a Critical assessment?

**(d)** When the status names one function but the Owner names the other, are both needed?

## Question 15 — A gap carried by a tracked Next Action: how should we read the details your answer leaves open?

*Where in the application:* the **Gap assessment** block on a gate tab (when the Stage status is Gap), and the **Next Actions** table on that tab.

You told us that every gap left unresolved when a gate proceeds — High, Medium or Low — is carried by a tracked Next Action holding an owner, due date, completion criteria and escalation trigger, that the gap displays the action's owner and date rather than its own copies, and that a date in free text is not enough. We have built that. Where your answer leaves a detail open we read it as follows:

- **"Controlled"** means the action has a description, completion criteria, an accountable owner, a due date and an escalation trigger, and has not been cancelled. The action must be one raised on the gap's own gate. Evidence and verification are recorded as the action is closed, so they are not needed to link it.
- **A Closed action still counts**: the gap has been dealt with.
- **It applies to High, Medium and Low** when carried under Proceed with Conditions, and to a High grade that is still recorded after the status has left Gap.
- **"A qualified function accepts the residual risk"** is still the assessor named on the assessment; we do not yet check which function they belong to.
- **"No mandatory safety, regulatory or release prerequisite"** is handled by the readiness list itself: a breached mandatory rule is already a blocker in its own right.
- **A Low or Medium gap resolved before signing** needs its resolution and an evidence link (or a controlled action), and is closed by the person recording the Resolve act.
- **The older plain-text Required action and Action owner** of a gap are shown as history only and no longer count.
- **Findings** (the watch-lists and the safety findings) still use the older rule, a real linked action that is not cancelled, and are not yet held to the full list of fields.

**(a)** Is that the right meaning of "controlled" — in particular, are completion criteria and an escalation trigger required?

**(b)** Should the same definition apply to the actions that carry a watch-list or safety finding?

**(c)** Which function should accept the residual risk of a High gap?

## Question 16 — A Change Control that names a passed gate: how should we read the details your answer leaves open?

*Where in the application:* the **Change Control** page, a change's detail panel, the tab **Assessment**; and the readiness list of every gate that is not yet passed.

You told us a change gets a controlled impact assessment, that Quality confirms the full scope, that a confirmed material impact reopens every affected decision while keeping the earlier signed snapshot in history, that an administrative correction does not reopen anything, and that a Rejected or Cancelled change needs a recorded confirmation before readiness is restored. We have built the core of that. Where your answer leaves a detail open we read it as follows:

- **Who records the assessment** is the person holding the *Quality / change-control reviewer* function on the project (no one stands in for them, and an administrator does not). The technical functions you mention are consulted rather than co-signing.
- **"Holds current readiness"** means a change that has not been assessed holds every gate that has **not** passed, from the earliest gate it can affect onward. A gate that has already passed keeps its record until the impact is confirmed. Before the assessment the affected gates are the ones the trigger names (a trigger that names every gate means every gate).
- **A material impact** reopens every gate in the scope Quality confirmed that stands passed, as one recorded event with the CHG id, the reason and the person; the gates then open in their normal order.
- **"Approval to implement"** is the moment the change moves to *Approved - Implementation Pending* (or later); it cannot do so before the assessment.
- **No material impact** and **Administrative correction** reopen nothing; the recorded assessment with its reason is the controlled addendum.
- **A recorded assessment can be revised** by the same holder with a reason; the earlier one stays in the change's history.
- **A Rejected or Cancelled change** counts as closed only once it records that nothing was implemented and no residual impact remains, or that the reversal was verified.
- **Several changes** each hold on their own; assessing one does not release the others.
- **Gates 11 and 12** still stop counting as passed by themselves when a change is opened; the gate's history then shows "Held by a change", with the reason.

**Also built:** a linked Gate 12 review for each market and formula version when a material change reaches Gate 12; choosing the Gates 10–11 scope market by market; revising a recorded assessment; and the reason in the gate history when a passed gate stops counting as passed.

**(a)** Is that the right person to record the assessment, and do the technical functions need to confirm as well?

**(b)** Is it right that an unassessed change holds the gates that have not passed while leaving a passed gate's record alone until the impact is confirmed?

**(c)** Is "approval to implement" the move to *Approved - Implementation Pending*?

**(d)** We built the Gates 10–11 scope per market: is that right?

## Question 17 — One master change record: how should we read the details your answer leaves open?

*Where in the application:* the **Change Control** page, the **Formulation Change Register**, and the places that ask for a linked change (the scale-up assessment, the impact assessments, the post-market change-control assessment).

You told us there is one master change record, the CHG, with the other books as linked or filtered views; that a Major formula version keeps a CHG; and what makes a link to a change valid. We have built the master record for a Major version and the link rule. Where your answer leaves a detail open we read it as follows:

- **A Major formula version raises its own master CHG only for a formula that was never approved.** For an approved formula the version attaches to an already-approved change and no second CHG is raised (see question 40). The CHG opens *Under Review*, with risk High, impact on the formula, and **no impact assessment yet**. Whether it is a change to a released baseline or a development-only change is decided by Quality's assessment (no material impact or administrative for development-only), so a development-only change does not carry release impacts. A Minor version raises none, because you wrote Major.
- **The FC row is an alias of that CHG**: a link to FC-001 resolves to the CHG, and an FC row with no master counts for nothing.
- **A valid link** resolves to a change of this project and the change has an owner. An *assessment* may link an open change or a completed one, not a rejected, cancelled or superseded one; *implementation* needs a change approved to implement whose impact has been assessed; *closure* needs a completed change with its final disposition recorded; a completed change is always a valid reference; a rejected or cancelled change never authorises implementation. "The right product and relevant scope" we read as "belongs to this project": we do not compare typed product codes or judge scope.
- **Today** that rule applies wherever a change is linked: the assessment links, Ingredient Substitution Evidence, the scope change of requirements (Round 5 question 15), the Major version of an approved formula, panel samples and released labels.
- **The master CHG blocks Gate 11 until it is closed**, as any open change that affects the formula does.

**Built as you described:** the Formulation Change Register is a view of the master record. Each row is a change recorded in the Change Control log; its title, SKU, who asked for it and when, what changed and why, who made the change, the communication to the market and whether it is closed are read from that record and entered there. The register's own row keeps only the overlay: the action of each department, the re-registration question, the four-state market-communication question, and the Final Approver's decision and signature. A change raised on the Change Control page brings its row into the register, and a row cannot be added or removed in the register itself. A Minor version raises no change record, so it no longer writes a row.

**Also built:** the two rulebook sheets (Formula Change Control and Artwork Change Control) list only the types of change, and show beside each type the changes of that type from the Change Control log, with their old and new version and status; the typed change references in the Product Family & Version Register, the Development Iteration Log, the Released Label register and the campaign register are now pickers over the log, and a reference that matches no change is flagged and kept; Ingredient Substitution Evidence links an iteration before the lock and a change after it; the formula version history names the change a Major version raised; and a formula that has been approved is a controlled baseline, so editing the Formula BOM needs an open formulation change even when the project is back at Gate 5. Where a rulebook row names a type with no trigger in our catalogue ("Released label / market image mismatch"), it shows a dash rather than a guess.

**Also built:** area-specific assessments of a master change (each technical impact area is assessed by the holder of its function, and a change cannot be approved to implement while one is missing); the controlled-baseline rule for market authorisations, released labels and approved claim revisions; and the rule that the Final Approver's commercial approval cannot replace the technical approvals.

**Not built yet:** tasks per area beyond the assessment, and a check on screen of the baseline rule before saving (the server refuses with the reason).

**(a)** Should a Minor version also leave a CHG?

**(b)** Is it right that the master CHG of a Major version opens at risk High with its impact not yet assessed?

**(c)** May an assessment link a change that is already completed?

**(d)** Does "the right product and relevant scope" need anything more than belonging to the project?

**(e)** Is this the right split? *Read from the change record:* title, SKU, who asked for the change and when, the explanation, the reasons, who made the change, the communication to the market and who acknowledged it, and whether it is closed. *The register's own overlay:* the actions of NPD, Regulatory, Manufacturing and Marketing & Sales, the re-registration question, the four-state market-communication question, and the Final Approver's decision and signature.

**(f)** Which changes belong in the formulation view? We take those whose affected area is *Formula / ingredient* or *Formula version / pH / process*, or whose trigger is one the catalogue files under Formula.

**(g)** The mapping we used for the area assessments (which function assesses which impact area) and the three baseline rules (market authorisations, released labels, approved claim revisions) have not been confirmed by you. Please confirm them or correct them. We can send the mapping and the wording of each rule.


## Question 18 — A market added after Gate 1: how should we read the details your answer leaves open?

*Where in the application:* the **Gate 10, 11 and 12** tabs, in the gate's assessments card, the tab **"Impact — <market>"** (shown for a market added after Gate 1, once that market is chosen in the market switch); markets are added on **New Project**, **Edit project**, **Project Identification** and the Gate 2 "Countries / Markets" list.

You told us that a market added after Gate 1 gets its own Gates 10-12 track and a mandatory Regulatory impact assessment, that it cannot release until the assessment is complete while the other markets carry on, and which reviews reopen for each kind of difference. We have built it. Where your answer leaves a detail open we read it as follows:

- **The assessment is opened when the market is added after Gate 1 has passed.** Before that the market simply belongs to Gate 1. The record is the "approved scope amendment to the Gate 1 baseline".
- **Only the person who holds the Regulatory function on the project records it**, as themselves; an administrator does not stand in. Input from Safety, R&I or Quality is ticked on the record, not signed.
- **The reviews your table states outright reopen by themselves** (ingredient: Gate 4; claim: Gate 3; pack: Gate 6; safety: Gates 4 and 7) if that gate has passed. **The conditional ones** ("Gates 5 and 7 if the formula or safety changes", "Gate 9 if functional pack compatibility changes" …) **are chosen by Regulatory** in the assessment, because the system cannot judge the condition.
- **"Relevant market Gates 10-11"** we read as the new market's own lane, which is open anyway because it has no signature yet; it is only recorded.
- **"No substantive difference"** needs Regulatory's equivalence conclusion and reopens nothing.
- **"Cannot release"** means: no launch approval and no actual launch date for that market, and no signing of its Gate 10-12 lane. Gates 10, 11 and 12 also list the open assessment as a requirement. On a market's own lane only **that market's** pending assessment holds the item; the whole-project view needs every market's assessment (see questions 8 and 27).
- **"Unless a shared issue is identified"**: Regulatory may name other markets of the project that the same finding reaches. For those markets the Gate 10 and 11 sign-offs are reopened (the earlier signatures stay in the history) and a market already on sale gets a linked Gate 12 review beside its earlier ones. Markets not named keep every decision.
- **A Major formula change** is not touched by this: it applies to the whole project's formula, and a version already on sale in a market keeps its own track and signatures. We read your "do not automatically invalidate unrelated markets using an unchanged approved formula" as already true.
- **A recorded assessment can be revised** by the same person with a reason; the earlier one stays in the history and gates already reopened stay reopened. A market that has been assessed cannot be deleted, only marked Withdrawn.

**(a)** Is the person who holds the Regulatory function the right one to record the assessment?

**(b)** Is it right that Regulatory chooses the conditional reviews, or should some of them be automatic?

**(c)** Is "relevant market Gates 10-11" the new market's own lane?

**(d)** Does "cannot release" mean the three things above?

**(e)** At Gates 10, 11 and 12, is it right that a market's own lane is held only by that market's pending assessment, while the whole-project view of the gate needs every market's assessment, given that "existing markets continue"?

**(f)** Is it right that only Regulatory names the other markets a finding reaches, and that for those markets we reopen their Gate 10 and 11 sign-offs and open a Gate 12 review only for a market already on sale?

## Question 19 — Closing a register: how should we read the details your answer leaves open?

*Where in the application:* the **closing panel** at the foot of an evidence register page ("closing for Gate N"), the register's entry in **Gate Rules & Sheet Map**, and the line "Registers that must be closed for Gate N" in a gate's readiness list.

You told us not to require two new signatures on all 70 registers: a controlled review is needed for evidence used in a gate decision, using the register's own approval where it has one; reference lists, working notes and derived views need no close-out ceremony; the evidence owner plus an independent qualified reviewer sign a substantive assessment; one person signing twice is one person, so closure is blocked until a distinct reviewer is assigned, and at low-risk records the second signature is removed rather than warned about. We have built it. Where your answer leaves a detail open we read it as follows:

- **"Evidence used in a gate decision"** is a register whose entries a gate's readiness list reads. It is closed at the gate that reads it, or, when nothing of it is settled yet at that gate, at the first later gate of its own list that settles something (the Final Safety Sign-off is read at Gate 7 but settles at Gate 10). **A register no gate reads has no close-out.** It is still locked when every gate it is tied to has passed.
- **The independent reviewer is required at the seven critical gates** of your answer to Round 5 question 23 (3, 4, 7, 8, 9, 10, 11); at the other gates (2, 5, 6, 12) the register owner alone closes it.
- **The independent reviewer** is the person assigned to the register's Co-sign area on the project. We check nothing more about whether they are "qualified".
- **Registers that already have their own approval** (the Publication Approval Register's twelve-state workflow, the Study Protocol Setup's three-role approval trail, the Formulation Change Register's Final Approver signature, and five registers whose entries carry their own reviewer: Transferability Checks, Register Applicability Decisions, Market Pack Requirements Checklist, Deviation Records and the Evidence Search Register) are not closed a second time. A page that carries the workbook's own Prepared / Reviewed / Approved block keeps it as its closing. A register closed together with its page is not signed separately.
- **"Additional specialist approval where Safety, Regulatory, Quality or NP authority is required"**: we read it as already given by the register's own review-owner area (a Safety, Regulatory or Quality area owns the register) and, for NP, by the Final Approver's signature route above. We add no further signature.
- **One person in both roles** blocks the closing at a critical gate, and the panel says who to change. Nothing is blocked at a gate where the owner alone signs.

Today the 84 registers fall as follows. Please mark any that is wrong.

**Closed by its owner and an independent reviewer (owner alone where marked) (47)**

| Register | Gate(s) |  |
|---|---|---|
| Release Authorisation (per market) | 11 |  |
| Product Safety Profile | 10 |  |
| Ingredient-Level Safety Matrix | 10 |  |
| Critical Safety Findings | 07 |  |
| Final Safety Sign-off | 10 |  |
| Supplier & Raw Material Evidence | 04, 07 |  |
| Prohibited Ingredient Watch-list | 04, 07 |  |
| General Restricted & Caution Assessment | 07 |  |
| Post-Market Trends | 12 (owner only) |  |
| Pregnancy / Breastfeeding Caution Limits | 04, 07 |  |
| Eye Safety Evidence | 08 |  |
| Fragrance Workflow | 07 |  |
| Fragrance / Allergen Log | 07 |  |
| Microbiology & PET Evidence | 09 |  |
| Stability, Compatibility & Release Evidence | 09 |  |
| Potency & Process Control Evidence | 08 |  |
| Mechanism & Claims Evidence Map | 10 |  |
| Twinkle 5 Claims Map | 10 |  |
| Efficacy Assurance Control | 08 |  |
| Functional Efficacy Evidence | 10 |  |
| Clinical / Human Evidence | 10 |  |
| Participant / Sample Log | 08 |  |
| Efficacy Study Plan | 08 |  |
| Test Report Index | 12 (owner only) |  |
| Packaging Specs & Artwork Evidence | 06 (owner only), 10, 11 |  |
| Artwork / Label Review Checklist | 11 |  |
| ASEAN PIF / Dossier Map | 10 |  |
| Regulatory Checklist Status (per market) | 10, 11 |  |
| ASEAN PIF Checklist (Closure) | 10 |  |
| SKU Claims / PIF Register | 10 |  |
| PIF Evidence Closure (Workflow) | 11 |  |
| Safety / Medical Summary | 10 |  |
| Batch Formula Trace | 11 |  |
| Product Family & Version Register | 06 (owner only) |  |
| Development Brief | 02 (owner only) |  |
| Vulnerable-User Assessment | 02 (owner only) |  |
| GMP Links | 11 |  |
| Product / Project Identification | 08 |  |
| Released Label vs Current Artwork Register | 11 |  |
| Platform / Channel Rollout & Stock Confirmation | 11 |  |
| Carrier / Emollient System Review | 02 (owner only) |  |
| Carrier Review — Summary | 02 (owner only) |  |
| Competitor Product Register — Identity, Claims & IP | 03 |  |
| Prospective Evidence Plan | 05 (owner only) |  |
| Detailed Test Protocol | 08 |  |
| Claim -> Evidence Traceability | 03, 05 (owner only), 08, 10 |  |
| Ingredient Monograph | 05 (owner only) |  |

**Closed by the page's own sign-off block (2)**

| Register | Gate(s) |  |
|---|---|---|
| Needs — Executive Brief | 02 |  |
| Target Product Profile (TPP) | 05 |  |

**Has its own approval route, so it is not closed a second time (8)**

| Register | Gate(s) | Route |
|---|---|---|
| Transferability Checks | — | The reviewer confirms each assessment in their own name |
| Register Applicability Decisions | — | Each decision is recorded on its row by the person who made it |
| Market Pack Requirements Checklist | — | Identification and verification are each recorded on the row by the person who did them |
| Deviation Records | — | The reviewer's own disposition and closure on each deviation |
| Protocol Setup | — | The three-role study approval trail (rule C2) |
| Publication Approval Register | — | Its own 12-state approval workflow with Technical and Regulatory reviewers (F11) |
| Formulation Change Register (Final Approver Controlled) | — | The Final Approver's authenticated signature on each row |
| Evidence Search Register | — | Each entry's own reviewer and conclusion |

**Closed together with its page (9)**

| Register | Gate(s) | Page |
|---|---|---|
| Development Iteration Log | — | Signed with Product Development Report |
| Team Feedback & Competitor Benchmark Notes | — | Signed with Product Development Report |
| Framed Scientific Research Questions | — | Signed with Needs & Scientific Basis |
| Anatomy, Physiology, Exposure Science & Contradictory / Null Evidence | — | Signed with Needs & Scientific Basis |
| Needs -> Technology Traceability Matrix | — | Signed with Needs & Scientific Basis |
| Comparative Testing Protocol | — | Signed with Competitor Landscape |
| Current Solutions & Standard of Care | — | Signed with Competitor Landscape |
| Landscape Decision Summary | — | Signed with Competitor Landscape |
| Backbone / Platform Technology | — | Signed with Target Product & Tech Platform |

**No close-out: no gate reads it (18)**

| Register | Gate(s) |  |
|---|---|---|
| Publication / Deployment Record | — |  |
| Ingredient Substitution Evidence | — |  |
| Artwork Change Control | — |  |
| Formula Change Control | — |  |
| PIF Evidence Export | — |  |
| Publication Rules | — |  |
| Ready-to-Answer Pack | — |  |
| HCP / Distributor Efficacy Answer | — |  |
| HCP Test Report Pack | — |  |
| Change Templates / Forms | — |  |
| Social Media & Marketing Campaign Register | — |  |
| Shipment Label & Batch Verification | — |  |
| Evidence Template Index | — |  |
| System Requirements | — |  |
| MBc360 Feedback | — |  |
| Evidence Hierarchy | — |  |
| Transferability & Inference Rules | — |  |
| Literature-Search & Referencing Standard | — |  |


**(a)** Is "a register that a gate's readiness list reads" the right meaning of "evidence used in a gate decision", and is the list above right?

**(b)** Is the independent reviewer right at the seven critical gates and not at the others?

**(c)** Is the Co-sign area the right source for the "distinct qualified reviewer"?

**(d)** Are the eight registers with their own approval route right, and should any other register be on that list?

**(e)** Does the register's own review-owner area satisfy "additional specialist approval", or should a Safety, Regulatory, Quality or NP signature be added for particular registers? Which?

## Question 20 — "Not applicable" on a requirement row: how should we read the details your answer leaves open?

*Where in the application:* the requirement tables of **Phase 2, 3 and 4** (the row's Status and the "N/A rationale" in its drawer), and the readiness list of the gate that reads them.

You told us a Phase 2–4 requirement row may be marked not applicable, with a specific rationale and the relevant reviewer's acknowledgement for critical items; that a list of universally required assessments is never waived (individual tests or conditional compartments inside them may be); and that the infant rows may be N/A where their trigger genuinely does not apply, but the core infant safety conclusion cannot be waived once infant use or contact is in scope. We have built it. Where your answer leaves a detail open we read it as follows:

- **"Specific rationale"**: a rationale has to be written; we do not judge how specific it is (no minimum length, no wording check).
- **"Critical items"**: for the infant tables and the Skincare-for-Two and human-study tables we use your own table of critical items from Round 5 question 1; for the stability, dossier and change-control tables a row is critical when it sits on one of the seven critical gates of Round 5 question 23 (3, 4, 7, 8, 9, 10, 11). The Gate 5 formulation-design and efficacy tables are not critical.
- **"The relevant reviewer"** is the person holding the function your Round 5 question 1 table names for the infant, Skincare-for-Two and human-study rows (both functions where it names two); for stability rows, Quality; for dossier rows, Regulatory; for change-control closure rows, the Quality / change-control reviewer. The acknowledgement is of the words: if the rationale is changed afterwards it no longer counts and the reviewer must look again. Nobody is substituted for a function that nobody holds, and an administrator is not the holder.
- **The universally required assessments** that you listed are met in the application as follows. *Project identity, use and market scope*: the markets and target users are recorded on their own screens and cannot be marked N/A. *Formula identity and traceability*: the Formula BOM identity checks, which have no N/A. *General ingredient restriction and caution screening*: the Gate 7 Key Gate Check "General restricted and caution ingredient assessment completed" no longer accepts N/A. *Final safety conclusion*: the Final Safety Sign-off, which already accepted N/A only on the pregnancy / breastfeeding row. *Product-quality, stability and microbiological-risk assessment*: the rows "Stability program selected", "Preservation / microbiology checks selected" and "Release readiness risks closed" never accept N/A; the other stability rows (for example "Pack compatibility assessed") may be N/A. *Applicable dossier and compliance closure*: "Product Safety Summary" and "PIF/CPSR export-ready" never accept N/A; the other dossier rows may be. *Due post-market review*: the Gate 12 reviews have no N/A. *Approved release controls*: we found no requirement row that stands for it, so nothing is added.
- **The core infant safety conclusion** is the row "Infant-use safety conclusion" of the Gate 10 infant table. A whole compartment outside scope is recorded as not applicable by its trigger (no infant use, no maternal user), with the reviewer's acknowledgement from Round 5 question 1; there is no row-level N/A on the four compartment tables.

**(a)** Is "critical" right: your Round 5 question 1 table for the infant, Skincare-for-Two and human-study tables, and the seven critical gates for the others?

**(b)** Are Quality (stability), Regulatory (dossier) and the Quality / change-control reviewer (change-control closure) the right functions to acknowledge?

**(c)** Is the list of rows that never accept N/A right: the three stability rows, the two dossier rows, the Gate 7 general restriction and caution screening, and the infant-use safety conclusion? Which rows are missing or should come off?

**(d)** Which requirement row, if any, stands for "approved release controls"?

## Question 21 — Deferring a Should or Could requirement: how should we read the details your answer leaves open?

*Where in the application:* **Phase 1**, Gate 2: the table **Project Requirements & Exclusions** (the row's drawer) and the **Next Actions** of Gate 2; the Gate 2 readiness list.

You told us that a deferred requirement is carried by a controlled Next Action linked to it (owner, due date, completion criteria, escalation), that Gate 2 cannot pass with conditions without it, that a Must cannot be deferred by relabelling it Should or Could, and that a changed requirement needs an approved scope change and an impact review. You also confirmed that every applicable row needs a Must / Should / Could priority. We have built it. Where your answer leaves a detail open we read it as follows:

- **A requirement is deferred** when it applies (it is not N/A), is a Should or a Could, and is not Complete when Gate 2 is decided. A Must is never deferred: the gate waits for it.
- **"Linked"** means the row names a Next Action of Gate 2. **"Controlled"** means that action has a description, an owner, a due date, completion criteria and an escalation trigger and has not been cancelled — the same test as for a gap carried through a gate. The row shows the action's owner, date and status instead of keeping copies.
- **"Gate 2 cannot pass with conditions without it"**: Proceed with Conditions no longer carries a deferred requirement unless it has such an action; a plain Proceed still waits for the requirement to be completed.
- **"Approved"** requirements are those of a project whose Gate 2 has passed, now or before a Backtrack reopened it. Before that the list is still being drafted and may be changed freely. After it, a **changed requirement** is a change of a row's priority, of what it says, or of whether it applies (moving a row to Complete is progress, not a change). It needs a **scope change**: a Change Control record approved to implement whose impact has been assessed by Quality. Relabelling a Must as a Should is such a change.
- **Every Must lowered to Should or Could**, at any time, is recorded in the project history with who did it.

**(a)** Is "a Should or Could that is not Complete when Gate 2 is decided" the right meaning of a deferred requirement?

**(b)** Is the test of a controlled action — description, owner, due date, completion criteria, escalation trigger, not cancelled — right for a deferral?

**(c)** Is "Gate 2 has passed, now or before a Backtrack" the right moment from which a requirement is approved and a change needs a scope change? Or should it be earlier, for example once the Gate 2 sign-off has been started?

**(d)** Is "a change of priority, wording or applicability" the right list of what counts as a changed requirement?

**(e)** Is "approved to implement and impact assessed by Quality" the right meaning of "approved scope change and impact review"?

## Question 22 — The general restricted-and-caution assessment: how should we read the details your answer leaves open?

*Where in the application:* the new page **Company Reference Data → Restricted & caution list**; the register **General Restricted & Caution Assessment**; the Gate 7 Key Gate Check "General restricted and caution ingredient assessment completed"; the Gate 4 and Gate 7 readiness lists.

You told us that Regulatory and Safety supply and approve the controlled sources and company overlays with versions and effective dates, and that only the approved current company list is loaded; that the assessment is mandatory for every product, with an explicit reviewed conclusion — no findings means Complete with evidence, never N/A; that Gate 4 does the initial screening and disposition and Gate 7 the closure of the final formula, with reviewer trails for flagged issues; and what the outcomes mean. We have built it. Where your answer leaves a detail open we read it as follows:

- **The company list.** An entry has the ingredient (INCI name), an optional CAS number, whether it is Prohibited, Restricted or Caution, the limit or condition, the markets it applies to (none = every market), the controlled source, the source's version, and an effective-from date and an optional effective-to date. Regulatory and Safety each give their own approval; the entry is Approved only while both stand, and it is loaded only while it is also in effect today. Editing what an entry says puts it back to Proposed, and a change to an approved entry (approved, edited, withdrawn) opens an impact assessment on the projects that use the ingredient, like the other company lists. The application ships **no** entries: the two twelve-row workbook lists stay screening prompts.
- **What a project checks.** A formula ingredient matches an entry when the CAS number is the same, else the INCI name, and the entry applies to one of the project's markets. Every match must have a row in the assessment (Gates 4 and 7), so a listed ingredient cannot slip past the screen. A row is linked to the list entry it was assessed against by choosing that entry from a drop-down (the ingredient, the basis, the source, the source's version and the markets then fill in from the entry and cannot be typed over); there is no "not on the list" choice, an ingredient the list lacks is proposed on the list first; the link, not a retyped name, is what takes up a match. If the entry later changes version, or is no longer approved and current, the row is flagged until it is assessed again.
- **The conclusion.** The Key Gate Check "General restricted and caution ingredient assessment completed" never accepts N/A, and counts only when it is done with its evidence reference and the initials of the person who concluded. An empty register is acceptable alongside it.
- **Gate 4** needs every row to have an outcome, and a flagged one (Needs Safety Review, Needs Regulatory Review, Further information required) its reviewer trail — assessment, reviewer, date, rationale. **Gate 7** closes them: "Restricted - reformulate" blocks until the outcome is changed, "Within limit" needs the formula percentage / exposure, the markets and the evidence link, and a flagged row stays blocking unless a qualified reviewer has accepted it as a non-critical residual action — assessment Non-critical, a live tracked Next Action carrying it, recorded by the person named as reviewer who holds the Safety or Regulatory authority (either, for a request for further information).
- **Linked to the formula version:** a Major formula version reopens Gates 4–9, so these rows are decided again with the new formula; we record no formula version on the row itself.

**(a)** Are these the right fields for an entry of the company list, and is "Regulatory and Safety both approve; only an approved entry in effect counts" right?

**(b)** Is matching by CAS number, else INCI name, within the project's markets the right way to decide that a formula ingredient is on the list?

**(c)** Is "done, with evidence and the initials of the person who concluded" the right meaning of a "reviewed conclusion"?

**(d)** At Gate 4, is "every row has an outcome, and a flagged row its reviewer trail" the right initial disposition? Should an empty register at Gate 4 also need a recorded conclusion of its own?

**(e)** Is "assessment Non-critical, a live tracked Next Action, recorded by the named reviewer who holds Safety or Regulatory authority" the right way for a qualified reviewer to accept a residual action?

**(f)** Should each row also carry the formula version it was assessed against?

## Question 23 — A claim linked to the Claims Library: should its wording, category and risk come from the entry?

*Where in the application:* register **Claim -> Evidence Traceability**, the "Claims Library entry" column.

You told us that a claim reuses approved wording by linking a Claims Library entry, and that a genuinely new claim may be proposed without a link, declared as "New claim — not yet in Claims Library", which triggers Regulatory and Technical review.

The claim register repeats three things the entry already holds — the wording, the claim category and the claim risk — and each was typed by hand, so the claim and the entry could disagree. For information, this is how it now works: **when a claim is linked, those three are filled from the entry and cannot be typed over** (a field the entry leaves empty is still typed), and the "Linked to Claims Library" declaration follows the link. A claim with **no** link is a new claim and is typed as before. Un-linking a claim drops the "Linked" declaration, so the person declares "New claim" on purpose. When the library entry's wording later changes, a linked claim follows it the next time the register is saved, and because its wording then differs from the wording that was reviewed, the existing "wording varies from what was reviewed" condition sends it back to review.

**(a)** Is changing already-approved Claims Library wording a new claim (a fresh library link, or marked "New claim")? We show the reused wording as fixed.

**(b)** Is it right that a reworded library entry carries into every linked claim and sends it back to review?

**(c)** Is the entry's "Evidence requirement" the same thing as the claim's "Preliminary evidence requirement"? We have not filled one from the other.

**(d)** Should the entry's audience, markets and channels be checked against where the claim is used?

## Question 24 — Should the Regulatory Checklist Status take its dossier type from the market profile?

*Where in the application:* register **Regulatory Checklist Status (per market)**, the column "Required dossier type"; **Company Reference Data → Market profiles**.

A market profile already holds the dossier type Regulatory sets for that market, and the Regulatory Checklist Status asks for a "Required dossier type" per market and had it typed by hand. For information, this is how it now works:  **choosing the market fills the dossier type from that market's profile whenever the profile names one**, read-only, and shows a later change to the profile at once; where the profile names none, it is still typed in the register. We did not fill "Checklist or evidence link" from the profile's evidence link, because we are not sure they are the same thing.

**(a)** Is the register's "Required dossier type" the same thing as the profile's dossier type?

**(b)** Should the register's "Checklist or evidence link" come from the profile as well?


## Question 25 — Channels, publication events and the claim-use decision: have we read your answer correctly?

*Where in the application:* registers **Publication / Deployment Record** and **SKU Claims / PIF Register**; artwork approval on **Packaging Specs & Artwork**; the **Channel** of **Published Information Approval**.

You gave us the company's channel list, said that "Release to Print" is an event of the Packaging/label channel alongside Published/Deployed, Updated, Withdrawn and Superseded, and that print release is recorded separately from market deployment. You also said "Complete" is a work status, not approval, and listed the claim-use decision (Pending · Approved · Approved with Conditions · Not Approved · Withdrawn) and what it records; artwork and publication read that decision and the matching revision.

We built it as follows. **Each row of the Publication / Deployment Record is one event of a channel** — a print release and a market deployment are two rows — and Release to Print is allowed only on the Packaging/label channel. An event that puts something out needs its actual date and a market, and, for a claim, a claim-use decision that covers that market and channel; Withdrawn and Superseded need the withdrawal or supersession date. **The claim-use decision sits on the SKU Claims / PIF Register** (one row per claim, SKU, market and channel), with the decision date, restrictions, conditions, review date and the Technical and Regulatory approvals. The system itself records what the decision stands on — the claim's revision and wording and the formula version — when the decision is recorded. **A row authorises the use only when its decision is Approved** (or Approved with Conditions once the conditions are confirmed met) **and the revision it recorded is the claim's current revision**; a blank decision reads as Pending, so a row that is only Complete authorises nothing. A Regulatory approval is needed when the row says Regulatory review is required, and a Technical approval when the claim does not reuse a current Approved library entry with the fit to product, evidence, market and channel recorded (see question 26); each is recorded by the person who holds that function (Regulatory Claims or Technical Claims), named when the project was created, in their own name. Artwork is the Packaging/label channel. Existing rows were not given a decision: those that were only Complete now read as Pending.

We read "as required" as: a Regulatory approval when Regulatory review is required, a Technical approval when the claim does not reuse a current Approved library entry with its fit recorded. If any of this is not what you meant, please tell us.

**(a)** Does a claim-use decision stay valid when the formula changes (for example a Major version), or when its review date passes, or must it be decided again? We only void it when the claim's revision changes.

**(b)** Who confirms that the conditions of an "Approved with Conditions" decision have been met?

## Question 26 — The claim review at Gate 3 and who approves a revision: have we read your answer correctly?

*Where in the application:* **Evidence Plan & Claim Support** page, table **Claim -> Evidence Traceability**; the Gate 3 readiness list; the SKU Claims / PIF Register.

You said a Not Approved claim may stay as a clearly excluded concept but not in the active Gate 3 scope, that Further Information Required also stops a claim, that Approved with Conditions needs the evidence plan and accepted conditions, that a library approval is reused only for the exact wording and context with the library revision recorded and the fit checked, and that the Regulatory and Technical reviewers approve a revision while Gate 10 only confirms.

We built it as follows. Each claim has a **scope**: "In scope" or "Excluded — rejected concept" (with the reason); an excluded claim stays on the list but is not reviewed, does not count towards Gate 3 completeness, cannot be chosen for a new use and authorises no use. **Approved with Conditions**, from either review, needs the claim's preliminary evidence requirement, the conditions themselves and a person who accepts them. A claim linked to an **Approved library entry** is spared the Technical review only while the system has recorded the entry's current revision on the claim and a person has recorded that the entry fits this product, evidence, market and channel; otherwise it needs the Technical review like a new claim (and the Technical approval of a use). The **Regulatory approval of a revision** is recorded by the person who holds Regulatory Claims on the project, the **Technical approval** by the person who holds Technical Claims, each in their own name; being able to decide Gate 10, or being an administrator, grants neither. Either approval freezes the exact words of that revision. If any of this is not what you meant, please tell us.

**(a)** Who accepts the conditions of an "Approved with Conditions" review: the owner of the claim, the person who holds the function, or the reviewer who gave the review?

**(b)** Must the Technical approval of a revision be on record before Gate 10 can pass, and when is it "where required"? We do not block Gate 10 on it today.

## Question 27 — Gates 10–12 per market and withdrawn markets: have we read your answer correctly?

*Where in the application:* **Phase 4** page, Gates 10–12 tabs (the per-market sign-off and **Market Regulatory & Launch Tracking**); the **Market readiness** card on the project **Overview**.

You chose one gate per market and, for a withdrawn market, a closure period set by Regulatory and Quality.

We built it as follows. A market's lane at Gate 10, 11 or 12 passes when everything that gate asks of that market is met and its three signatures stand with the approver's Proceed; the shared items (formula, safety, claims, changes holding the gate) still block every market. A market's lane opens once Gates 1–9 are done and that market passed the gate before it, so Vietnam can work Gate 11 while Australia is still at Gate 10. The project's gate row stays a roll-up that passes when every market has. The Overview shows where each market stands and "No market ready / Some markets ready / All markets ready", where "ready" means the market passed Gate 11. A withdrawn market keeps its Gate 10–11 obligations only until the withdrawal, but keeps its Gate 12 sign-off while a **closure** is open: when the product was sold there and nobody has confirmed the closure. Closing takes two acts by the project's Regulatory or Quality person, in their own name: set the criteria (remaining stock, last supply and expiry, applicable obligations) and the end of the period, then confirm once the period has ended and no complaint, adverse event or CAPA of that market is still open. A market the product never launched in has no Gate 12 sign-off to keep; the reason recorded with its withdrawal is the closing reason. If any of this is not what you meant, please tell us.

**(a)** May the closure be set and confirmed by either Regulatory or Quality, or must both confirm it?

## Question 28 — Gate 10 regulatory dossier by component: have we read your answer correctly?

*Where in the application:* register **Regulatory Checklist Status (per market)**; the **Market Regulatory & Launch Tracking** card; the Gate 10 and Gate 11 readiness lists.

You said a market's dossier is several components, that an approval with conditions passes Gate 10 only with the conditions documented and linked to controlled actions, that a condition required before launch blocks Gate 11, and that the internal Regulatory approval and the external notification or authorisation are not interchangeable.

We built it as follows. **Every market the product is still pursued in has its own rows in the Regulatory Checklist Status, ASEAN markets included** (the ASEAN PIF checklist is shared evidence, not the market's own conclusion). One row is one **component**, with its generated ID, its name, its version, its checklist or evidence link, its owner, its checklist status and its Regulatory approval; every component of a market has to be done. An **Approved with Conditions** component records the conditions, whether they must be met before launch or may follow it (the decision permits it), and the controlled Next Action that carries them. A condition required **before launch** holds Gate 11 until its action is Closed. The **external notification or authorisation** is its own field beside the internal approval — "Not required", "Required — not yet notified", "Notified / submitted", "Authorised / accepted" — and one that was made needs its evidence link. The market's **regulatory status** on the tracking card is no longer typed: it is derived from its components (none recorded, in progress, blocked, approved, not applicable). If any of this is not what you meant, please tell us.

**(a)** Must an external notification or authorisation that a market requires be on record before Gate 10, or only before launch (Gate 11)? We stop Gate 11 on it and not Gate 10: Gate 10 only needs the status to be stated (and its evidence link once the notification is made); Gate 11 stops while it is Required and not yet made.

## Question 29 — Costing at Gate 5 on a commercially dependent project: have we read your answer correctly?

*Where in the application:* **Costing Calculator** page, card **Commercial feasibility**; the Gate 5 decision on the **Phase 2** page.

You said Feasible with Conditions and In Progress do not allow a plain Proceed; that Feasible with Conditions can use Proceed with Conditions with commercial acceptance and tracked actions; that In Progress needs enough assessed costing to bound the outstanding risk, otherwise Hold; that Not Feasible normally means Hold or an explicit authorised revision of the requirement, and a conditional signature alone cannot declare a failed Must requirement met; and that N/A needs a justified scope decision.

We built it as follows. A plain Proceed accepts only **Commercially Feasible**, or an **N/A** with its rationale and the scope decision recorded. A Proceed with Conditions can carry the other results only with what each needs: **Feasible with Conditions** needs the commercial acceptance and a tracked Next Action carrying the conditions; **In Progress** needs the outstanding risk and its bound written down (without it the gate is Hold); **Not Feasible** needs the authorisation and an approved Change Control record that revises the commercial requirement, otherwise a conditional signature does not pass. The commercial acceptance, the authorised revision and the scope decision are given by the project's **Commercial Approver**, as themselves, and are withdrawn if the costing status changes. If any of this is not what you meant, please tell us.

**(a)** What is the minimum that counts as "enough assessed costing to bound the outstanding risk" for an In Progress costing — for example the worst-case cost or margin written down, or a share of the costing finished?

## Question 30 — Performance feedback and early post-launch review: have we read your answer correctly?

*Where in the application:* **Post-Market / CAPA** page (each record now has a Triage and an Assessment tab); the new register **Post-Market Trends**; the Gate 12 readiness list.

You said triage and assignment close only the intake step, that a performance finding needs its assessment, conclusion, evidence, impact on claims and quality and Change Control decision, that corrective work needs verified closure or an explicitly accepted non-critical open action, and that a Critical unresolved issue blocks closure; that a significant adverse event, material quality signal, regulator request or meaningful complaint trend brings the review forward; that trends are recorded without a numerical threshold; and that the five kinds of report are told apart.

We built it as follows. **Every post-market record is triaged**: its kind (your five), whether it is significant, the reviewer and the escalation decision (review brought forward, urgent safety triage, or handled in triage). A **performance or efficacy question** is dealt with in the same record: assessment, conclusion, evidence, impact on claims and quality, and a Change Control decision; its corrective work is either closed and verified by the person who verified it, or still open, non-critical, explicitly accepted with a due date in the current review. **A Critical issue still open blocks Gate 12** whatever else is in order. **Trends** are rows of a new register with the fields you listed (the denominator optional); the reviewer concludes whether a trend is meaningful, and one that is brings the review forward. The review comes forward on a record the reviewer escalated, on a significant safety, quality, regulatory or performance report, on a meaningful trend, on a regulator as the source, or on the issue type "Safety or adverse event"; a ticked quality issue no longer does by itself, and a routine claim question about wording no longer counts as performance feedback. If any of this is not what you meant, please tell us.

**(a)** Who decides that an adverse event or quality signal is "significant", and how: the reviewer's own judgement recorded at triage (as built), or criteria the company sets?

## Question 31 — One person holding two roles on one record: have we read your answer correctly?

*Where in the application:* (a) **Gate sign-off** panel on a gate tab; (b) **Next Actions** (the action drawer: new fields Type of action and Verifier, and the cancellation fields); (c) **Formula BOM** — the "Propose a new formula version" dialog and the notice that waits for confirmation; (d) phase **Sign-off** (close-out tab).

You told us that at the seven critical gates Prepared, Reviewed and Approved are three different people; that at other gates the preparer differs from the reviewer and the approver, who may be one qualified person; that owners may complete actions but Critical and High actions and those closing safety, regulatory, claims, release or material quality risks need independent verification by a nominated qualified verifier, low-risk administrative actions may be closed by their owner with evidence, and cancelling a substantive action needs an authorised justification and an impact review; that a formula change is proposed by its initiator and confirmed by a different authorised Technical or Quality reviewer; and that at phase closure the preparer differs from the reviewer and the approver, who may be the same. We built it. Where your answer leaves a detail open we read it as follows:

- **(a) Gates.** "Different people" is judged by account, on one record at a time; the same person may prepare several different gates. The function representative of a critical gate takes the Reviewed or the Approved signature, and cannot also hold another one. Nominating, naming the representative and signing all refuse a conflict.
- **(b) Actions.** The kind of action is a new field with the values Administrative, Safety, Regulatory, Claims, Release, Material quality and Other, taken from the risks you name. An action needs independent verification when it is Critical or High, or when its type is one of the five risks. Its raiser (or the Lead) nominates the **verifier**, who may not be the owner and is the only person who closes it. "Qualified" is the person nominated; we do not tie it to a function. A **low-risk administrative** action is one of type Administrative at Low or Medium priority: its owner may close it once the evidence link is filled in. Any other action that does not need independent verification keeps today's rule (its raiser, the gate owner or someone who may decide the gate closes it, never its owner). **Cancelling** any action that is not low-risk administrative needs someone who may decide its gate (its Approved-by signer, the Lead or an administrator — not its owner), with a written justification and an impact review. An action with no type recorded is treated as substantive. The type and the verifier can be changed only by whoever created the action, the Lead or an administrator, so an owner cannot re-type their own action to close it.
- **(c) Formula version.** Creating a version is two acts. The initiator **proposes** it (nothing changes); a different person holding Technical or Quality authority **confirms** it, which creates the version and, for a Major change, reopens Gates 4–9 (for a formula that was already approved an approved Change Control record is needed first, see question 40). Proposer and confirmer are recorded separately on the version. One proposal waits at a time; the proposer, the Lead or an administrator can withdraw it.
- **(d) Phase.** The preparer cannot also be the reviewer or the approver; the reviewer may also approve. Your last sentence — that a phase approval making a new substantive critical decision needs three people — is not something the system can recognise, so it is not enforced.

**(a)** Is "Low or Medium, type Administrative" the right line for an action its owner may close, or should only Low qualify?

**(b)** Is "the person nominated as verifier" enough for "qualified", or should the verifier have to hold a particular function (for example Safety for a Safety action)?

**(c)** Should a cancelled substantive action also need the person who raised it to be told, or is the authorised justification and impact review enough?

**(d)** How should the system recognise a phase approval that "makes a new substantive critical decision"? Is there a signal we can read, or should the Lead decide when nominating?

## Question 32 — An open Critical action and cancelling one: have we read your answer correctly?

*Where in the application:* **Next Actions** (the action drawer when a Critical action is cancelled); the **Phase Gate Flow** decision and the "What's blocking Gate N" list.

You told us that an open Critical action blocks both Proceed and Proceed with Conditions for its affected gate or scope, that Hold and Backtrack stay available, that nothing lets a risk-acceptance override release an unresolved Critical issue; that once a Critical action is independently verified closed a plain Proceed is possible; and that cancelling one needs a reason, qualified authorisation and confirmation of no residual issue, is allowed for a mistaken or duplicate action with that trail, and is never done merely to remove a block. This was already how the application behaved, and we have added what was missing. We read the open parts as follows:

- **Scope.** On a gate signed per market (Gates 10–12) a Critical action that names a market holds that market's lane only; one that names no market holds every lane.
- **Hold and Backtrack** are never refused because of a Critical action; only the two passing decisions are.
- **Cancelling a Critical action** needs, besides the justification and the impact review already asked of any substantive action, an explicit confirmation by the person cancelling that no residual issue remains and any associated finding is resolved. "Qualified authorisation" is read as someone who may decide the gate (its Approved-by signer, the project Lead or an administrator), and never the action's owner.

**(a)** Is "someone who may decide the gate" the right qualified authorisation to cancel a Critical action, or should it also have to be someone holding the relevant independent function (for example Safety for a safety action)?

**(b)** Is the per-market scope above right, in particular that a Critical action naming no market holds every market?

## Question 33 — Updating the PIF of a market on sale: have we read your answer correctly?

*Where in the application:* **Phase 4** page, card **Regulatory & launch tracking** of a market (new block "PIF revisions", with "Suspend the approval").

You told us not to force the withdrawal of the approved version merely because a draft PIF update is opened; to keep the approved PIF/version and the market's launch decision intact and create a separate draft revision under a Change Control record, which cannot release until approved; and that if new information undermines the current version's safety or compliance, Regulatory or Quality must suspend the affected approval and record the reason. We built it as follows:

- **A draft revision.** On a market whose PIF is Approved, an authorised person (the Regulatory and Project Manager people, the Lead or an administrator) opens a revision with the Change Control record it is raised under and the reason. Only one revision per market and formula version is in progress at a time. It goes Draft → Under Review → Approved (or is sent back or withdrawn). Opening, reviewing or approving it changes **nothing** on the market: the PIF stays Approved and the launch approval stays Approved.
- **The old edit is closed.** The PIF cannot be moved off Approved, and the launch approval cannot be taken off Approved, by editing them while the approval stands; the screen and the server say to open a revision or to suspend.
- **Suspending.** Only the project's Regulatory person or Quality person (as themselves; an administrator does not stand in) suspends the launch approval of the version on sale, with a required reason. The launch approval then reads Blocked, and the track shows who suspended it, when and why. Setting the launch approval back to Approved ends the suspension.

**(a)** Who should approve a PIF revision: the people who may change the market tracks (as built), or Regulatory only?

**(b)** "The new version cannot release until approved": we leave everything that is on sale as it is and release nothing from the draft. Should anything else be held while a revision is pending (for example, new artwork or published information that cites the revised PIF)?

**(c)** Is suspending the **launch approval** the right meaning of suspending "the affected current approval", or should a suspension also be able to reach the claims approval or the regulatory approval?

## Question 34 — Deviation records: have we read your answer correctly?

*Where in the application:* the new register **Deviation Records** (Regulatory, beside the Publication / Deployment Record); the **Published Information Approval** page (a warning list and a new Validity review section on each row); the Gate 11 and Gate 12 readiness lists.

You told us that blocking release inside the workflow is right and that content found published outside it is logged as a deviation, never labelled approved afterwards; what a deviation records, with the evidence of the original incident preserved; that an unresolved safety, compliance, claims or version mismatch blocks the affected Gate 11 release (never unrelated products or markets), that Gate 12 records and reviews deviations and a Critical unresolved one blocks the affected review's closure, and that a non-critical one may stay under explicitly accepted controlled actions; and that expiry, review-due and withdrawn or superseded content show as warnings to their owners with the disposition tracked. We built it as follows:

- **The record.** One row per incident with every field you listed. The original incident (how it was found, dates, reporter, SKU, market, channel, claim, evidence, approval expected and actual) cannot be changed once the row is saved, and a saved deviation can never be removed — it is closed, with its verification, closure decision and date. A High or Critical one also needs its root cause. A deviation names a market; one that names none counts for every market of the project.
- **Gate 11.** A deviation whose kind is Safety, Compliance, Claims or Version mismatch, and that is neither closed nor accepted, holds that market's launch lane only. A kind of "Other" is recorded and reviewed but holds nothing. A deviation is **accepted** under a controlled action when it has a tracked Next Action that is live and fully specified, an accepter, and a severity below Critical.
- **Gate 12.** Every deviation of the market needs a reviewer and a disposition other than Open; a Critical deviation holds the market's closure until it is closed (an accepted action does not stand for a Critical one), even under Proceed with Conditions.
- **Content warnings.** Released published information past its review date, or whose claim is no longer Supported or whose approved wording was withdrawn, shows to its content owner until a person records what was decided (re-reviewed and still valid, use restricted, withdrawn or superseded, deviation raised) with the date; a due review date is shown as a request for re-review, not as proof of unlawful publication, and an unsupported or withdrawn claim is flagged as needing prompt containment.

For information: a deviation found after Gate 12 has passed is recorded through the "problem found after a gate passed" route, or by a Backtrack.

**(a)** Are Safety, Compliance, Claims and Version mismatch the right kinds to hold Gate 11, and is "Other" correctly left as record-and-review only?

**(b)** Is recording the decision on the published-information row (a disposition, a date and any use restriction) the right way to "track the disposition" of a content warning?

## Question 35 — Pre-work: have we read your answer correctly?

*Where in the application:* the phase strip at the top of **Phase 2, 3 and 4** (the "Pre-work: N to review" tag and **Review pre-work**), the new **Pre-work entries** drawer, and a **Pre-work** line above each checklist, requirement table, Key Gate Checks table and register that was saved before its phase opened.

You told us that the accountable subject-area owner accepts the relevant entries when the phase opens, that the phase review owner coordinates, that the Project Lead accepts only for areas where they also have the authority and never a Safety or Regulatory conclusion, that individual entries are marked with author, date and status and then accepted, updated or rejected with reviewer and date, and that a batch needs an explicit list and authorised reviewer coverage. We built it as follows:

- **An entry** is one saved table of the phase — a checklist section, a requirement section, a gate's Key Gate Checks, or a register — recorded when it is saved while its phase is not open yet. It is marked with who saved it and when, and stays marked until decided; saving it again before the decision refreshes the mark.
- **Who decides.** The person assigned to the area that owns the table on this project always may. The phase's review owner and the project's Lead (and an administrator) may decide an area that is not Safety or Regulatory. For Regulatory, Quality & GMP (which owns the formulation safety sheets) and Safety areas only the accountable owner may — leadership alone cannot.
- **A decision** is Accepted, Updated (accepted after the reviewer corrected it, with what was corrected) or Rejected (to be redone, with what is wrong), recorded with reviewer and date. Decisions are made from an explicit list of ticked entries; if the person may not decide any one of them, nothing in the batch is recorded.
- **Closing.** A phase can close once no entry is waiting. A rejected entry holds the phase; when its table is saved again after the phase has opened, it goes back to "Pre-work" and is decided again. A phase with no marked entry has no pre-work to review, so the old single "Accept pre-work" button is gone. Tables saved before this existed are not marked. A register used at several gates counts by the phase of its first gate (see question 50).

**(a)** Is it enough that a whole saved table is one reviewable item, or must a reviewer accept or reject single rows?

**(b)** Are Regulatory, Quality & GMP and Safety the areas whose conclusions leadership cannot accept, and may the phase review owner coordinate by deciding the rest?

**(c)** Should a rejected entry block the phase until its table is saved again and decided again (as built), or until a replacement is accepted?

## Question 36 — Evidence basis across the gates, and the release authorisation: have we read your answer correctly?

*Where in the application:* (a) **Claim → Evidence Traceability** (tabs Claim and Evidence and release of a claim) and the Gate 3, 5, 8 and 10 readiness lists; (b) **Stability, Compatibility & Release Evidence** and the new register **Release Authorisation (per market)**, and the Gate 9 and Gate 11 readiness lists.

You told us that the evidence basis required is proposed at Gate 3 and the plan confirmed before Gate 5 — a versioned planning decision, not a proof; that Gate 8 records what was actually demonstrated and Gate 10 confirms the basis supports the final wording; that a material change needs a controlled revision and a targeted re-review, never silent editing or automatic backtracking of unaffected decisions; that a claimed finished-product effect cannot be exempted merely by choosing ingredient-level evidence; and that the stability and compatibility conclusion is recorded at Gate 9 while the market- and version-specific authorisation to release is a separate record at Gate 11, linked to the approved Gate 9 evidence and the Quality release pathway, with actual batch release linked to the external GMP / Quality record. We built it as follows:

- **(a) Claim evidence basis.** Gate 3 asks, besides the proposed basis, whether the claim states an effect of the finished product (Yes or No). **Gate 5** needs the evidence plan confirmed for every in-scope claim, by a person in their own name. Once confirmed, the basis can change only through a new revision of that claim, which withdraws that claim's confirmation and asks for it again — nothing later and no other claim is touched. **Gate 8** needs "what was actually demonstrated" for every in-scope claim. **Gate 10** needs, for every in-scope claim, a Yes to "the demonstrated basis supports the final wording" (Partly or No holds it until the wording is revised).
- **The exemption.** A Cosmetic claim declared as ingredient-level evidence, or as no performance claim, is exempt from product-level evidence only when the claim also says it does not claim an effect of the finished product. A claim that says it does, or says nothing, is not exempt; saving a claim that says both a finished-product effect and an exempting basis is refused.
- **(b) Stability and release.** The stability register carries the Gate 9 conclusion (Meets criteria, Meets criteria with conditions, Does not meet criteria, or Not Started); the old "Release decision" column is gone from it. The authorisation to release is its own record, one row per market and formula version: Authorised / Pending / Not authorised, the approved Gate 9 evidence it rests on, the Quality release pathway, who authorised it (in their own name) and when, and a link to the external batch release record. Gate 11 holds a market's lane until that market has a standing authorisation for the current formula version; a passing stability result alone does not release anything.

**(a)** Who should confirm the evidence plan before Gate 5 (we accept any person in the register's review team, recorded in their own name), and should it be a specific function such as Technical?

**(b)** Is "Yes to the demonstrated basis supports the final wording" the right Gate 10 test, and is holding the claim until its wording is revised the right consequence of Partly or No?

**(c)** Should the release authorisation also be held until the Gate 9 conclusion itself is "Meets criteria" (today it is held by the Gate 9 item, and the authorisation names the evidence by text)?

## Question 37 — Approved artwork and the release history: have we read your answer correctly?

*Where in the application:* **Packaging Specs & Artwork Evidence** (new Artwork ID, Approved artwork file and Claim revisions approved columns), **Released Label Control** (new Approved artwork record and Formula version columns), and the Gate 11 item "Approved artwork version".

You told us to read both registers: the packaging register holds the approved artwork revision, file and linked Claim IDs with the approved claim revisions; Released Label Control records which approved label, artwork and formula version is authorised and actually used in each market, with transition and reconciliation; Gate 11 confirms that the proposed release matches the approved record, and a filename alone is not approval; a "Yes" and the actual market-release date are recorded after deployment and are not required before first-launch authorisation; and Gate 11 must never push anyone to give a false "already released" answer. We built it as follows:

- **The approved record.** Each row of the packaging register gets a generated **Artwork ID** and an **Approved artwork file** beside the artwork / label version, the market, the Claim IDs and the approval. When an artwork is approved the server records the revision of every claim it names, as they stood then. If one of those claims later moves to a new revision the approval is shown as stale at Gate 10 until the artwork is approved again.
- **The release record.** Each Released Label Control row names the **approved artwork record** it releases (picked by Artwork ID) and the **formula version**, besides the new label version and artwork file it already carried.
- **What Gate 11 confirms.** For each market, every released-label row that covers it must name an approved record that exists and is Approved, with the same label version and the same artwork file, approved for that market (a blank market on the approved record covers all), and on the project's current formula version. A row that gives only a filename does not pass.
- **Not read at Gate 11.** "New label released to market?" and the market release date. If the answer is Yes the date is required with it; both are recorded after deployment.
- Transition and reconciliation stay where they were (the Platform / Channel Rollout and the Label Shipment Verification registers).

**(a)** Is naming the approved record (and comparing version, file, market and formula) the right way to say "matches the approved record", or should the match be on label version and file alone?

**(b)** Should a stale approval (a claim moved to a new revision after the artwork was approved) hold Gate 10 as built, or only warn?

**(c)** Should the released-label row also carry the market-specific authorisation, or is the market on the approved record plus the markets affected enough?

## Question 38 — Market pack requirements: have we read your answer correctly?

*Where in the application:* Company page **Market profiles** (pack requirements, new "not applicable" answer and rationale, effective-from date, who recorded it), the project's **Packaging Specs & Artwork Evidence** page (new **Market Pack Requirements Checklist**), and the Gate 6, Gate 10 and Gate 11 items about market pack requirements.

You told us Regulatory maintains versioned market profiles with source, effective date and reviewer; the applicable requirements are linked to the project's packaging / artwork checklist; Gate 6 closes identifying and assigning them, Gate 10 verifies compliant final artwork or dossier, and Gate 11 verifies the approved version for release; a filled market-profile field is not proof that the product complies; blank means unassessed, and N/A needs a reviewed rationale; and a relevant profile change triggers the impact assessment of Round 5 question 1(d). We built it as follows:

- **The profile.** The market profile keeps its source (evidence link) and revision history, and gains an **effective-from** date and an explicit **"not applicable" answer with its rationale**. The server records who set the pack answer and when. A blank pack-requirements block is **unassessed**, never "no requirements"; "not applicable" cannot be saved without a rationale or together with requirements. Changing the pack requirements raises the Round 5 question 1(d) impact signal as before.
- **The project checklist.** A new register, **Market Pack Requirements Checklist**, offers one row for each market the project sells into whose profile states requirements. The row shows the requirements and the profile revision as they stand now, and records who is assigned, who identified them, the compliance of the final artwork / dossier (Not assessed / Compliant / Not compliant / N/A), the evidence, the reviewed N/A rationale, the approved version verified for release, and who verified.
- **Gate 6** (the existing item, now holding a market nobody has assessed): every market has an assessed profile, and every market with requirements has them identified and assigned by a person. **Gate 10** (new item, per market): the final artwork / dossier is verified — Compliant with its evidence, or N/A with a reviewed rationale — by a person. **Gate 11** (new item, per market): the same, plus the approved version being released is named.
- **A profile change makes both acts stale.** The server records the profile revision each identification and verification stood on; if the profile moves to a later revision, both must be done again.

**(a)** Is one block of requirements per market (rather than a list split line by line — language, warnings, ingredient declaration and so on) the right unit for the checklist?

**(b)** Is it right that a market whose profile says nothing holds Gate 6 for every project selling there, even where the market in fact has no pack rules — Regulatory records "not applicable" once, with its rationale, and every project then passes?

**(c)** Should Gates 10 and 11 have two separate verifications (final artwork / dossier, then the approved release version), or is one verification of the approved version enough?

**(d)** Which function is accountable for the verification — the one assigned to the market's requirements, or only Regulatory or Packaging?

## Question 39 — Register applicability across the 78 registers: have we read your table correctly?

*Where in the application:* every register page (a new **Applicability** strip above its table), the new register **Register Applicability Decisions** (System Guide & Reference), the **Gate Rules & Sheet Map** (a new "Applicability" tag per sheet), and about thirty new gate items.

Your table gives each register a rule (Required, Scope-dependent, Conditional, Reference, Optional, Event record, Own rules), a gate, and what satisfies it, and says that "Conditional" needs a documented applicability decision, that existing evidence may be reused where its version and applicability are confirmed, and that "no claims" waives only claim-specific registers after the label, website and other intended material are checked. We built it as follows:

- **One table.** Each register carries your rule and your wording of "when / what satisfies it"; it is shown above the register and on the Sheet Map.
- **A decision stands in for entries.** Where your table allows a stand-in, a person records on the register page either **Reuse an approved record** (a link to it and why its version and scope apply) or **Not applicable** (a reviewed rationale), in their own name; the server writes the date. The registers that you made Required with no stand-in (for example the Ingredient-Level Safety Matrix, GMP Links, Released Label vs Current Artwork) accept entries only. **Not applicable** is accepted for the competitor register, the framed research questions and the other items you marked "administrative-only waiver" only on a project confirmed as administrative-only; a blank change type is not a waiver.
- **Gate items.** Where no gate yet looked at a register that your table makes Required or Conditional, one item at the earliest gate you name is added: the register has entries, or a valid decision stands in for them. This adds, for example, the Anatomy / Physiology notes (Gate 2), Carrier Review Summary (2), Landscape Decision Summary, Current Solutions and Comparative Testing Protocol (3), Twinkle 5 Claims Map (3), Backbone Technology (5), Efficacy Assurance Control (5), Needs → Technology Traceability (5), Product Family & Version (5), Product Safety Profile (7), Eye Safety Evidence (7), Microbiology & PET Evidence (9), Safety / Medical Summary (10), PIF Evidence Closure (10), Platform / Channel Rollout (11), Batch Formula Trace (11), and so on; and the Artwork / Label Review Checklist must be complete before the final proof is released (Gate 11).
- **Not given a gate item:** Reference sheets, Optional ones, and the event records (Publication / Deployment Record, PIF Evidence Export, HCP packs, Ready-to-Answer Pack, Shipment Label & Batch Verification, Development Iteration Log, Team Feedback, Social Media): they are written when the event occurs.
- **"No claims" needs the check.** The "no claims" record now also needs three confirmations — label, website and other intended material checked for express or implied efficacy claims — as well as the reason on the Gate 3 check. Projects that had declared "no claims" before need to record these.
- **Claim-free product.** The evidence plan, test protocol, stability evidence and safety matrix remain required as you said; "Not applicable" is not offered for them.

**(a)** Is the earliest gate you name the right place for the decision where your table lists several ("Gate 2/5", "Gate 4/7", "Gates 3 and 10")?

**(b)** For the registers you marked Conditional, should the item block every project until someone has made the decision (as built), or only when a trigger shows the register is likely to apply?

**(c)** For the Test Report Index, you said it may be generated from the unique linked reports. We kept it manual (entries, or "not applicable" when no report is relied on). Should it be generated?

**(d)** Which function is accountable for a reuse or "not applicable" decision — the area assigned to the register, the project Lead, or a named function?

## Question 40 — The approved change before the new formula version, and changes recorded after they happened: have we read your answer correctly?

*Where in the application:* **Formula BOM** ("Propose a new formula version"), **Change Control** ("Open Change Request" and the change's Assessment tab), and the **Development Iteration Log**.

You told us that for a change to a controlled, locked or released formula the linked master change record is approved before the controlled replacement version is created; evaluation samples may be made under the submitted change as clearly unapproved trials, and cannot overwrite or release the controlled version; routine pre-lock iterations stay in the iteration log; the Major-version rule of Round 5 question 11 stays; NP's commercial approval and the qualified technical approvals remain part of the route; and a change recorded after it happened is recorded promptly, with the same gate and release controls, its actual impact assessed, a deviation raised where necessary, the affected current readiness held or reopened until it is reviewed, and the real implementation date and approval gap preserved. We built it as follows:

- **A controlled formula.** A formula is controlled once it has been approved (Gate 5 passed, now or before a Backtrack). For such a formula a new version is proposed against an **approved master change record**: a formulation change that has been assessed, approved to implement (Approved – Implementation Pending, or In Implementation), has had its technical areas assessed by the accountable functions, and does not already carry a version. It is checked again when the version is confirmed. The version implements that change; no second change record is raised for it. A formula that has never been approved keeps the earlier route (a Major version raises its own change record).
- **Editing the controlled formula** now needs a formulation change that is **approved** to implement; a change that is only submitted or under review is not enough. It is also allowed while that change is Verification Pending, because a correction found there belongs to the same approved change.
- **Trials.** An iteration-log row that names a change that is not approved is shown as an **unapproved trial** and cannot be adopted (decision "Adopt this version" or status "Adopted") until the change is approved.
- **A change recorded after it happened.** The Open Change Request form has "This change has already been made", with the **real implementation date** and the **approval gap**; both are kept exactly as first recorded and cannot be edited later. Such a record is accepted at whatever gate the project is on, and — whatever status it carries, even Completed — it **holds the readiness of the gates it can affect until Quality's change-control reviewer has assessed its impact**; a Material outcome reopens the confirmed gates as for any change. The reviewer also records, in words, whether a deviation is needed and which one; a **Material** outcome needs a Deviation Record that names the change.

**(a)** Is "approved to implement (or in implementation) and not yet carrying a version" the right moment for the new version to be created?

**(b)** Must a version of a formula that has never been approved (still before Gate 5) also have its approved change first, or is the iteration log enough there until the lock?

**(c)** Should an unapproved trial also be unable to carry the controlled formula's version number, or is "cannot be adopted" enough?

**(d)** For a retrospective change, is a deviation required whenever its impact is Material, as built, or in other cases too (for example a Quality or Safety impact that is not Material)?

## Question 41 — Watch-list screening at Gate 4: have we read your answer correctly?

*Where in the application:* registers **Prohibited Ingredient Watch-list** and **Pregnancy / Breastfeeding Caution Limits** (column "Linked gate", and the "Blocks Gate …" label on a row), and the Gate 4 and Gate 7 items that read them.

You told us that Gate 4 screens every relevant ingredient or raw-material candidate against the applicable prohibited / restricted list and, where maternal use or contact applies, the maternal caution list; that "Linked gate" marks an additional or detail closure point and does not postpone the first screening; that packaging-related substances are assessed when packaging is selected at Gate 6, with an earlier applicability decision where possible; that Gate 7 closes all relevant issues for the final product; and that Retinol, or an essential oil on the maternal list, cannot escape Gate 4 because its reference row says Gate 7. We changed the rule as follows:

- **Gate 4 looks at every row.** On the prohibited list every ingredient row is in scope from Gate 4, including Retinol (linked to Gate 7 in the workbook). On the maternal caution list every row is in scope from Gate 4 — when the maternal trigger applies, as before; a project with no maternal use or contact still reads the generated "not applicable".
- **Packaging-related substances** — in practice the Bisphenol S row, linked to Gate 6 — stay in scope from **Gate 6**. We read "packaging-related" as "a row whose Linked gate is Gate 6".
- **An earlier applicability decision** on such a row is allowed (the row's Gate 4 classification can be filled in at Gate 4) and never required.
- **Gate 7 closes everything**, as before. A row stays in scope from its first gate onwards, so a finding left open at Gate 4 still holds Gate 7.
- The "Blocks Gate …" label on a row now names the first gate that looks at it (Gate 04, or Gate 06 for a packaging-related one), not the workbook's Linked gate.

**(a)** Is "a row linked to Gate 6" the right way to recognise a packaging-related substance, or should other rows (for example phthalates, which the workbook links to Gate 4 but which also appear in packaging-contact material) be treated as packaging-related too?

**(b)** For a packaging-related row, should Gate 4 ask for an applicability decision ("could this substance come from packaging — yes / no / not yet known") rather than only allow one?

**(c)** Is a project that has recorded no maternal use or contact entitled to skip the whole maternal caution list at Gate 4, as built, or should the list still be looked at for ingredients such as essential oils that a general-use product may contain?

## Question 42 — The evidence standard (grades, transferability, search records): have we read your answer correctly?

*Where in the application:* the **Needs → Technology Traceability Matrix** (new columns), the **Evidence Search Register** (was the Literature-Search Method) on the Needs & Scientific Basis page, the claim register on **Evidence Plan & Claim Support** (preliminary grade, how the evidence applies, final grade), the new **Transferability Checks** register on that page, and seven new gate items.

You told us that Gate 2 needs the graded scientific basis of the need, Gate 3 the preliminary claim grade and evidence plan, Gate 5 is "progress to formula", Gate 8 updates the grade from completed testing, Gate 10 is before external claims are approved and Gate 11 verifies the authorised final revision; that the standard applies to scientific needs and claims (a purely commercial preference is marked "not an efficacy / scientific assertion" with a rationale); that preliminary and final grades are recorded separately and inadequate evidence cannot authorise an efficacy claim; that transferability is six structured checks, derived and confirmed by a qualified reviewer, capping an inference at C; and that there is one project search register with complete, linked entries. We built it as follows:

- **Needs (Gate 2).** Each row of the Needs → Technology matrix says whether it is a scientific / efficacy premise (then it needs its A–E grade) or not an efficacy / scientific assertion (then it needs its rationale).
- **Claims.** Gate 3: a **preliminary grade** on every claim in scope. Gate 5: every claim has a grade and says **how its evidence applies to this product** — direct evidence on the finished product, a **confirmed transferability check**, or an **explicit inference** (an inference cannot carry Grade A or B). Gate 8: a claim that rests on a performance test has its **final / current grade** updated from the testing. Gate 10: every claim has its final grade, and a claim marked **Supported on Grade D or E, or on no grade, is refused** (a hypothesis cannot authorise an efficacy claim). A hypothesis that stays exploratory is not blocked.
- **Transferability checks.** One row per claim and source: the six checks (same active / material, dose, vehicle, exposure / use, endpoint, combination effects), each Pass, Fail, Unknown or a justified N/A, with its rationale and evidence. The conclusion is **derived** — only all Pass or justified N/A is "Transferable", otherwise "Inference only / insufficient" — and the holder of Technical Claims (or the Technical claims reviewer) confirms it in their own name; changing what was assessed withdraws the confirmation. A claim whose basis is "transferability checked" needs every linked check to be confirmed and transferable; otherwise a Grade A or B finished-product conclusion cannot rest on it.
- **Search register.** One register for the project. One entry per topic and source; every standard source (PubMed, Cochrane, ClinicalTrials.gov, patents, supplier / grey literature) is **Searched, or Not applicable with a reason** — never blank. A Searched entry is complete only with the question, coverage, exact string, date, who ran it, inclusion and exclusion criteria, the counts (zero included is a result), the results link, key included and contradictory evidence, the reviewer and conclusion, the **sources found by DOI, PMID, URL or report ID** (counts alone are insufficient), and the **Need ID / Claim ID it supports**; supplier or grey-literature evidence also needs its quality assessment. Gate 5: every scientific need and claim is linked from a **complete topic**. Gate 10: the server records the claim revision each entry stood on, and a search recorded against an earlier revision must be updated or re-confirmed.
- Earlier rows of the Literature-Search Method keep their values; they must be completed to the new standard.

**(a)** Is the grade of a claim kept on the claim register (the other efficacy sheets referencing the claim), and the grade of a need on the Needs matrix, the right place, or must each efficacy sheet carry its own grade?

**(b)** For a need, is a grade and a search record enough, or does a need also need a transferability check?

**(c)** Is the holder of Technical Claims (or the Technical claims reviewer) the right "qualified reviewer" for a transferability conclusion?

**(d)** Gate 10 asks for a final grade on every claim in scope (not rejected), including one still Pending or Unsupported. Is that right, or only for claims marked Supported or going on external material?

**(e)** Is "a topic is the question text, and a topic is complete when all five sources are recorded" the right way to define one search record, or should a topic be able to cover fewer sources by default?

## Question 43 — Working off accepted conditions, and problems found after a gate passed: have we read your answer correctly?

*Where in the application:* the **Next Actions** table of a gate tab after the gate has passed — the action's panel (**Review a change**, and the accepted record shown beside the current status) and the **Record a problem found at this gate** button.

You told us that verified completion of an accepted condition can leave the original signatures valid, with an append-only history and closure evidence; that the accepted action, owner, due date, priority and criteria are kept in the signed record with the current execution status shown separately; that a qualified owner reassignment with unchanged competence and scope is recorded without reapproval; that a due-date extension, cancellation, priority reduction or scope / criteria change needs an authorised impact review, and reopens the affected decision if it weakens the accepted control or a release prerequisite; that overdue conditions are escalated; and that a new problem keeps the gate, finding and Change Control record it came from, even if it is recorded while a later gate is open. We built it as follows:

- **The signed record.** The approver's signature now keeps each accepted condition's owner, due date, priority and completion criteria. Its status is shown beside them and is not part of what was signed, so completing every condition leaves the signatures valid and the decision stays "Proceed with Conditions" — completing conditions never turns it into an unconditional Proceed.
- **A change to an accepted condition is a review.** From the action's panel, **Review a change** records one of five kinds — owner reassigned, due date extended, priority lowered, scope or criteria changed, cancelled — as a record of its own: what it was and became, who reviewed, the rationale, and the outcome. Reviews are only added to, never edited. Editing those fields directly is refused and points at the review. Raising a priority is refused altogether, because a Critical condition would contradict the rule that let the gate pass.
- **Owner reassignment** is recorded without reapproval, by whoever may edit the action (who raised it, the project Lead, an administrator), with a confirmation that the new owner is qualified for the same scope and a reason.
- **The other four kinds** are an impact review made by whoever may decide that gate (its nominated Approved-by signer, the project Lead, an administrator) and **not the owner of the condition being relaxed**. The outcome is either "No weakening of the accepted control" (the signatures stay valid) or "Weakens the control or a release prerequisite" — which **reopens the gate the condition was accepted under**, keeping its earlier decision in the history.
- **Overdue.** An open action past its due date is tagged Overdue, and its panel shows the owner and the escalation trigger recorded for it. Nothing is sent automatically and nothing is held.
- **A problem found after the gate passed.** It cannot be added to the passed gate (that would change what was signed). **Record a problem found at this gate** records it on the gate that is open now, marked "Found at Gate N", with the finding or check it came from and the Change Control record if there is one (the change's own impact assessment is what reopens the earlier gate, or the gate is reopened with Backtrack). An action that is removed leaves what it said in the history.

**(a)** Is "whoever may decide that gate, other than the owner of the condition" the right authority for an impact review, or should it be a specific function (for example Quality)?

**(b)** Should reopening, when a review finds the control weakened, reopen only the gate the condition belongs to, as built, or also the gates after it?

**(c)** Is showing an overdue condition with its owner and escalation trigger enough for "escalate overdue conditions", or should an overdue condition also hold something, or notify someone?

**(d)** For a problem found at an earlier gate, is recording it on the open gate with its origin and Change Control link enough, or should the earlier gate be reopened automatically when the problem is Critical?

## Question 44 — Which function does each Owner word stand for, and what does each function decide?

*Where in the application:* the **Owner** column of the fixed-row registers and phase tables, and the **Project team** card on the project overview.

You told us to use explicit functional assignments and not derive authority from a similar job label; to name functional owners (Safety / Scientific Review, Clinical / Study Coordinator, Technical Claims, Regulatory Claims, Quality, Manufacturing, Packaging / Artwork, Finance, Legal / IP) or let the Lead nominate them; that a joint Owner cell can need more than one function; that an unfilled function shows Unassigned and blocks the decisions that need it, with nobody put in its place; and to record the role matrix and the named assignments. We built:

- **The Owner cell** shows each function it names with the person who holds it on that project, or "Unassigned" when nobody does. The Lead is never put in its place.
- **Project team** now shows, for every role, **what it decides** — the decisions in the application that name that role (the not-applicable items it acknowledges, the facts it confirms, the changes it assesses, the claim revisions it approves …). The list is read from the same tables the rules use, so it cannot say something the rules do not. A role no rule names yet says so.
- **Project team** also shows the **history of who held each function** — who assigned whom, when, and who held it before.

Some words in the Owner cells match none of the functions, and are shown exactly as written. These are the ones we could not place: **Claims**, **QA**, **PV-PMS**, **Study owner**, **Claims owner**, **Scientific Review**, **NP**, **HOD**, Accountable approver, Brand, Supply, Digital, Platforms, Commercial, PIF owner, Content owner, Reg, Panel, Relevant function owner, Document owner.

**(a)** For each of those words, which function does it stand for? In particular: is **Claims** Technical Claims or Regulatory Claims; is **QA** the Quality function; is **Scientific Review** the Safety / Scientific Review function; and is **PV-PMS** one of the Quality sub-roles?

**(b)** Clinical / Study Coordinator, Finance, Legal / IP and Project owner are named in no decision yet. Which decisions, if any, belong to them?

**(c)** Is the list of what each role decides right, or is a decision missing from a role or given to the wrong one?

## Question 45 — Several changes behind one label: have we read your answer correctly?

*Where in the application:* **Released Label Control** (the "Artwork Change Control ref" column) and the Gate 11 readiness list.

You told us that "Artwork Change Control ref" points to the actual master Change Control record and not to the name of a trigger, with the trigger / type kept as its own field; that the other change-reference columns resolve to the master record, with legacy FC numbers kept as aliases; and that one artwork revision may implement several linked changes and one change may affect several artwork revisions — support several links, show one primary where useful, check before release that every relevant linked change is resolved or validly accepted, and never silently erase a typed reference that matches nothing. The first two were built with Round 5 question 11; the rest is now built:

- **Several links.** "Artwork Change Control ref" takes several changes picked from the project's Change Control log; the **first is the primary**. One change can be linked from as many labels as it touches.
- **The type stays its own field.** The row keeps its own "Change type" field; the links do not overwrite it.
- **A typed reference that matches nothing is kept.** A value the row already held is not discarded by an unrelated edit; it is shown flagged as not in the Change Control log, and it is listed on the Change Control page for reconciliation. A new reference has to resolve.
- **Gate 11, per market.** Two items read every change linked from the label rows that cover the market: **every link still stands** (a reference that matches nothing, or a change that was Rejected, Cancelled or Superseded, holds the release and cannot be accepted), and **every link is Completed with its final disposition, or accepted** — a change still open is accepted by the approver's Proceed with Conditions. A label that links no change holds nothing.
- Changes belong to one project in the application; there is no shared change across projects yet, so the "list its affected projects" rule has nothing to apply to today.

**(a)** Is "resolved" a Completed change with its final disposition, and "validly accepted" the approver's Proceed with Conditions over a change that is still open?

**(b)** Should a label that links no change at all be held (every release needs a change), or is it right that a release need not involve a change?

**(c)** Does the company run changes that span several projects or products? If so, how should one be recorded and which projects does it list?

## Question 46 — Batch Formula Trace: one lot on several rows, and what counts as a duplicate

*Where in the application:* **Batch Formula Trace** and the "Batch Formula Trace ref" of **Shipment Label & Batch Verification** (both on Released Label Control).

You told us to keep the generated Trace ID; that one bulk lot can be used across pack sizes, SKUs and allocations, so the lot string must not have to identify one row; to show a meaningful selection such as "BT-007 | batch 24B017 | SKU/pack | formula version | date"; to use lot, site / manufacturer and product / allocation context as needed and flag genuine duplicate trace rows; and to preserve original imported references, never silently blanking an unmatched value. We built:

- **Trace ID kept** (BT-001, BT-002 … generated, never typed). The lot is **not** unique: one lot can be on as many rows as it is used for.
- **The pick shows what the verifier recognises.** In Shipment Label & Batch Verification the choice reads, for example, "BT-007 | batch 24B017 | Cream 50ml | formula 2.0 | 2026-10-01" (and "(possible duplicate)" where that applies).
- **A new "Manufacturer / site" column** on Batch Formula Trace (not in the Excel file), so one lot made at two sites can be told apart.
- **A "Possible duplicate" flag.** Two rows are flagged, each naming the other, only when they carry the **same lot, the same site and the same product**. One lot on two SKUs, or at two sites, is not flagged. The flag only shows; it does not refuse a save or hold a gate.
- **Unmatched references are kept.** A reference that matches no Trace ID stays on the row, visible and marked "not in Batch Formula Trace", until someone chooses again — it never becomes blank. (We earlier told you such a value would show empty; that was wrong.)

**(a)** Is "same lot, same site, same product" the right test for a genuine duplicate, or should pack size or allocation be a column of its own to compare as well?

**(b)** Is a flag enough, or should a duplicate trace row hold something (for example Gate 11)?

**(c)** Is adding a "Manufacturer / site" column right? GMP Links already has a "Manufacturing site" column (Gate 11): should Batch Formula Trace take the site from there instead of a second typed column?

## Question 47 — Proprietary-ingredient names and the label review checklist: have we read your answer correctly?

*Where in the application:* **Company Reference Data → Proprietary ingredient names** (new), and the **Artwork / Label Review Checklist** on Packaging Specs & Artwork Evidence.

You told us to treat the five "Correct names for PI" rows as a company-wide controlled list: R&I maintains ingredient identity and preparation mapping, Regulatory checks INCI and market labelling, the authorised brand / trademark owner approves trade names; each entry records its effective date, approved name and spelling, trademark form, market / context and transition rule; a changed trade name does not apply instantly to every existing label — new work uses the current rule and existing stock and artwork follow a documented Change Control decision; a technical extract description is not a verified INCI name without confirmation. For the checklist: identify the applicable checks at Gate 6, complete the regulatory and claims review at Gate 10, complete every applicable check before the Gate 11 final proof release; a conditional Not Applicable needs a rationale and a reviewer; keep the eight tasks, with one PI-names check that has an Owner and a Status. And the list governs the spelling of a trade name in claims and label copy, with the list revision used in the approved artwork retained. We built:

- **A company list of proprietary-ingredient names.** Each entry: the ingredient as the formula names it, botanical identity, the approved trade name, trademark form, context, markets, transition rule, effective dates. R&I edits it; **Regulatory** approves (it then counts as a confirmed INCI name — until then the field is labelled a description) and the **brand owner** approves the trade name. It counts only when both have approved and it is in effect; editing it retracts both approvals; a change to an approved entry opens an impact assessment for the projects using the ingredient, so a Change Control decision says how stock and artwork move to the new name. The five workbook names are on the list as **Proposed** (the Honey name carries its transition rule and its 30 June 2026 date; no other date was given).
- **The checklist keeps its eight checks.** The five name rows are gone from it (from every project where nobody had touched them). The row on **tags for proprietary extracts on labels** is the one PI-names check: for this project's formula it shows the names the label must print, it cannot be Not Applicable while the formula carries a listed ingredient, and when it is completed the server records the revision of the list it was checked against; if an entry changes afterwards the check shows as stale until it is looked at again.
- **Gates.** Gate 6: every check is marked applicable or Not Applicable (not left at Not Started), and each Not Applicable has its rationale and the person who reviewed it. Gate 10: the checks owned by Regulatory, and the PI-names check, are complete. Gate 11: every check is Complete with its evidence link, or reviewed Not Applicable.
- **Claims.** A claim whose approved wording spells a listed ingredient out by its technical description where the list says to print the trade name is flagged on the claim; nothing is blocked.

**(a)** Is the "Tags for Proprietary Extracts on Labels" row the "PI names match the approved company list" check, or should that be a ninth row beside the eight?

**(b)** Is "identified at Gate 6" right as "each check marked applicable or Not Applicable", and is "the regulatory and claims review" at Gate 10 right as the checks Regulatory owns plus the PI-names check?

**(c)** Who is the authorised brand / trademark owner who approves a trade name? We gave the approval to the Final Approver role for now.

**(d)** Are the five workbook names the right starting entries, and who sets their effective dates?

## Question 48 — The evidence disposition of a raw material: have we read your answer correctly?

*Where in the application:* **Supplier & Raw Material Evidence**, the "Evidence disposition" column and the fields that appear when a material is conditionally accepted.

You told us not to show "Incomplete — evidence review required" as a grey hint on an empty cell but to store it as an explicit default state, clearly visible in the row, the readiness list, filters and exports, with an incomplete imported record blocking Gate 4; to keep a distinct evidence disposition (Incomplete; Under Review; Approved for Use; Conditionally accepted — controlled action open; Not Approved; Considered — not used in this formula), with the Approved for Use flag derived from an authorised decision and no contradictory values; and that a conditional acceptance needs a qualified review, a bounded non-critical residual risk, a linked action and a scope or expiry, and can never stand in for missing essential safety, regulatory, identity or composition evidence. We built:

- **The six dispositions, stored.** Every new row — a Cosmetri import included — starts at "Incomplete — evidence review required", visible in the row and in the readiness list. Rows saved before this became Approved for Use if they were ticked, and Incomplete otherwise.
- **Approved for use follows the disposition.** The tick is no longer something a person sets: it is Yes exactly when the disposition is Approved for Use. A save that says otherwise is refused. The server records **who** decided and **when** each time a row reaches a conclusion (Approved for Use, Conditionally accepted, Not Approved, Considered — not used); moving it back to Incomplete or Under Review clears that.
- **Conditional acceptance.** It cannot be saved without: a **residual risk** that is Low, Medium or High (never Critical) with **what bounds it**, a **linked controlled Next Action** (owner, due date, completion criteria and escalation trigger, not cancelled), the **scope** of the acceptance and **when it expires**. It is also refused while the material lacks essential evidence: the **INCI name** (identity), the **SDS** (safety), the **TDS / specification** (composition) or a **regulatory status**. A conditional acceptance that lacks these, even one saved earlier, does not count at Gate 4.
- **Gate 4** still needs every candidate to have a conclusion: Incomplete and Under Review block it; Approved, Conditionally accepted (complete), Not Approved and Considered — not used all count as conclusions. At Gates 7, 10 and 11 a material the formula actually uses cannot be Not Approved.
- A material the Formula BOM uses cannot leave Approved for Use until it is removed from the BOM.
- The register pages have no filters or exports yet; because the disposition is now a stored value, both will show it when they exist.

**(a)** Who is "authorised" to decide a disposition — is recording it under the signed-in person's own name enough, or must the decision be made by a particular function (for example Quality, Safety or R&I)?

**(b)** Is "bounded non-critical residual risk" right as a Low, Medium or High grade with the bound written down, and is the essential evidence right as the INCI name, SDS, TDS / specification and a regulatory status?

**(c)** Should a conditional acceptance that has expired stop counting, or only be flagged?

## Question 49 — Several internal-panel samples in one project: have we read your answer correctly?

*Where in the application:* **Product / Sample Feedback** — the sample list, the sample form, the compare view and each feedback entry.

You told us to support successive formula versions and simultaneous variants or comparators, keeping each sample's identity, formula revision, batch, preparation and study / protocol link; to keep one feedback log with a required Sample ID, a separate log and summary per selected sample and a combined view that compares without mixing totals; to keep the tester and assessment order where one person assesses several samples and to allow a reviewed correction without losing history; and to link a controlled change with a valid CHG, or a pre-lock development sample to its iteration with CHG not applicable, with panel work still following its human-study or safety approval route first. This is what the application now does:

- **Samples.** Each has a code (S-001, S-002 …) written by the application, never typed and never changed, and five things it must carry: a **kind** (Successive formula version, Simultaneous variant, or Comparator / benchmark — our three names), the **formula version**, the **batch code**, the **preparation** and the **study / protocol link**. A sample saved earlier and not edited is not judged again.
- **Change link.** Once the formula has been approved, **every** sample either links a valid Change Control record (an FC- number counts through the change it belongs to) or says that none applies and why. Before the formula is locked, a sample with no change links its development iteration as well as saying why none applies.
- **Approval route.** A sample names the human-study / safety approval route it follows, and a person confirms it in their own name (the application records who and when; changing the route withdraws the confirmation). Until it is confirmed, no feedback can be recorded for that sample. Samples created before this have no confirmation, so it has to be given before new feedback is added to them.
- **One log, a summary per sample.** Each entry belongs to one sample and shows it. The summary and the list are per sample; the Compare view shows each sample's own testers, averages, recommendation rate and slip-risk count side by side and never adds them together. A tester who assessed several samples is listed with the samples in the order assessed, and each of their entries says "assessment 2 of 3" (ordered by date, then by the order recorded; testers matched by name ignoring capitals and spacing).
- **Reviewed correction.** An entry cannot be moved to another sample by editing it. "Move to another sample" needs a reason and records who, when and why; the entry keeps the sample it was first recorded against and a history of every move.

**(a)** Are the three kinds and the five required items right?

**(b)** We read "relates to a controlled change" as: once the formula has been approved, every sample either names a change or says none applies. Is that right, or should a trial sample that plainly has nothing to do with any change need no statement at all?

**(c)** Is confirmation of the approval route by a person in their own name enough, or must it be checked against the project's human-study approval record?

## Question 50 — Pre-work on a register used at several gates: which phase does it belong to? (for information — no answer needed)

*Where in the application:* any register tied to more than one gate (for example the Evidence Search Register, Gates 2, 5 and 10), and the Pre-work lines and drawer.

No answer is needed. You told us a table saved while its phase has not opened is "pre-work", decided entry by entry by the accountable owner. For a register used at several gates we first read it as belonging to **every** one of their phases, which made entries at its own first gate (Gate 2, Phase 1) pre-work for Phase 2 and Phase 4. That blocked ordinary work, so the application now reads it as belonging to the phase of its **first** gate: entering it at that gate is ordinary work, and only entries made before that phase opens are pre-work. We tell you so that you know how pre-work is counted for such a register.

## Question 51 — The claim review belongs to the Regulatory and Technical Claims people: have we read it correctly?

*Where in the application:* the Claim -> Evidence Traceability register, Review and Revision tabs (the Regulatory and Technical review outcome, the reviewer, and the approval of a revision).

You said the authorised Regulatory reviewer approves market and wording compliance and the authorised Technical reviewer approves substantiation. For information: in the application the important cells of a register (a status, an outcome, an approval, who did something) were changeable only by the people assigned to the sheet, so the people you name could not record their own review. The holder of **Regulatory Claims** now records the Regulatory review outcome, the Regulatory reviewer and the Regulatory revision approval, and the holder of **Technical Claims** the Technical ones, without being able to add or remove claims.

**(a)** Is that the right reading: the Regulatory and Technical reviews and revision approvals are recorded by the people who hold Regulatory Claims and Technical Claims, rather than by the owner of the sheet?

## Question 52 — Classifying a raw material for the first time: does it need an impact review?

*Where in the application:* Company Reference Data → Raw material risk, when a material that has never been classified is saved.

You said a change to a company list opens an impact review on the projects that rely on it, and that a person says how critical the change is. A material that has never been classified is "unclassified" and holds Gate 4's allergen, impurity and contaminant review on every project that uses it, so classifying it with **no risk flag** changes nothing for those projects — it only lets them go ahead — yet it was asking for an impact-review date and a criticality. We now ask for them only when the classification carries at least one risk flag, or when an existing classification changes.

**(a)** Is that right, or should even a first, flag-free classification be reviewed by the projects that use the material?


## Question 53 — Does each market need its own approved artwork at Gate 10?

*Where in the application:* Packaging Specs & Artwork Evidence (the artwork approval) and the "Label and artwork review" item of Gate 10, per market.

You said each market carries its own applicable artwork version. Until now Gate 10 only asked that every artwork row be approved, not that every market had one. A project with two markets could pass Gate 10 with approved artwork for one market only, and then reach Gate 11, where a market's released label must name an approved artwork record for that market. By then the artwork sheet is closed, so the record could no longer be added.

The application now asks, at Gate 10, for at least one **Approved** artwork record that covers each market (a record with no market stated covers every market).

**(a)** Is that right, or is one approved record shared by several markets enough only when it says so?

**(b)** When a market uses another market's artwork unchanged, should the record say so for that market?

## Question 54 — Where is the authority's own notification recorded: Gate 10 or Gate 11?

*Where in the application:* Regulatory Checklist Status (per market), the "External notification / authorisation" fields.

You said the internal regulatory approval and the authority's own notification or authorisation are separate, and that a required notification not yet made holds Gate 11 but not Gate 10. In the application the sheet belonged to Gate 10 and was locked once Gate 10 passed, so a notification made between the two gates could never be recorded and Gate 11 could not pass.

The application now lets Gate 10 settle the dossier and the internal decision, and Gate 11 enter and sign off the notification fields (a second closing signature on the sheet).

**(a)** Is that right — the notification is recorded and signed off at Gate 11?

**(b)** Today the free Notes column is entered at Gate 11 together with the notification fields. Should it be settled at Gate 10 or at Gate 11?

## Question 55 — A publication channel first needed after Gate 10: may its claim-use decision still be added?

*Where in the application:* SKU Claims / PIF Register (one row per claim, SKU, market and channel) and Published Information Approval.

The claim-use decisions are recorded at Gates 3 and 10, and the sheet is read-only once Gate 10 has passed. Published information is approved at Gates 10 and 11, so a channel nobody planned for (a website page, say) can appear at Gate 11 with no claim-use decision for it and no place to add one except by going back to Gate 10.

**(a)** Must every intended channel have its claim-use decision by Gate 10 (what the application does now, naming the Backtrack in its message)?

**(b)** Or may a new channel be added at Gate 11 without going back, with its own sign-off at that gate?

## Question 56 — Who completes the Regulatory checks on the artwork checklist, and what is a claim's first revision?

*Where in the application:* Artwork / Label Review Checklist, and the "claim revisions approved" line on an approved artwork record.

**(a)** The checks you gave to Regulatory (compliance at Gate 10, the proprietary-extract tags) are completed by the Regulatory person, who records the evidence, status and not-applicable reason; the other checks stay with Packaging. Is that right: are the Regulatory-owned checks theirs to record?

**(b)** An approved artwork records the revision of each claim it carries. A claim whose revision was never set read "r?". The application now treats it as revision 1. Is a claim's first revision 1, or must it always be set explicitly?

## Question 57 — A review that found nothing: which source category does the record carry?

*Where in the application:* Gate 12, "Change Control required for the post-market finding?".

You said that when a review finds nothing, one entry is recorded, answered No, with the reviewer, the date and the reason. Every entry must also carry a source category from your six, and none of them says "nothing", so the person recording it had to pick one that was untrue (for example "Individual complaint or adverse event").

The application now offers a seventh choice, "No finding — the review found nothing", which can only be answered No. Your six are unchanged.

**(a)** Is that how a review with no finding should be recorded, or would you rather the category be left blank?

**(b)** One entry can already name several markets, and each market's Gate 12 lane needs at least one entry that names it (or names none). Is one entry naming all markets enough for a review that found nothing, or do you want one entry per market?

---
## Question 58 — Changing an approved formula to a new Major version: which records describe the formula itself?

*Where in the application:* Change Control, when a formula change is approved; then Gates 5 to 11.

When a Major formula version is made, the gates from Gate 4 to Gate 9 reopen, but the records filled in for the earlier version stay in place. So the new version could pass a gate on the earlier version's stability, safety or study data. To prevent that, the person who triages the change (Quality / change-control) now decides, for each kind of record below, whether it has to be redone for the new version or whether the earlier one still holds (with the reason written down). Nothing is decided by the software, and the person can always choose either way. What we need from you is the list they choose from.

The list has 33 kinds, by the first gate that reads them:

- **Gate 5:** Claim → Evidence Traceability · Costing and commercial feasibility · Evidence Search Register · Needs → Technology Traceability Matrix · Potency & Process Control Evidence · Product Family & Version Register · Prospective Evidence Plan · Transferability Checks
- **Gate 7:** Critical Safety Findings · Eye Safety Evidence · Final Safety Sign-off · General Restricted & Caution Assessment · Ingredient-Level Safety Matrix · Product Safety Profile · Supplier & Raw Material Evidence
- **Gate 8:** Clinical / Human Evidence · Detailed Test Protocol · Efficacy Study Plan · Functional Efficacy Evidence · Participant / Sample Log · Study and human-trial approvals · Test Report Index
- **Gate 9:** Microbiology & PET Evidence · Scale-up and pilot assessment · Stability, Compatibility & Release Evidence
- **Gates 10 to 11:** Publication Approval Register · Regulatory Checklist Status (per market) · Safety / Medical Summary · SKU Claims / PIF Register · Batch Formula Trace · Deviation Records · GMP Links · Platform / Channel Rollout & Stock Confirmation

Left out on purpose: the two ingredient watch-lists (they reopen on their own when the formula's matching ingredients change), and the Release Authorisation, the Released Label Control and the approved artwork record (they already compare their version with the current formula).

**(a)** Is any kind in the list wrong, because it does not describe the formula and never needs redoing?

**(b)** Is any kind missing, because a new Major version would make it untrue?

**(c)** Should any kind always be redone for every Major version, or never?

---

## Question 59 — Next Actions carried past a gate: by which gate must every one of them be closed?

*Where in the application:* The **Next Actions** list on a gate's tab of a **Phase** page, and the gate decision **Proceed with Conditions**.

Your answer on Next Actions (item B2) says that open actions may exist only when the gate is passed with **Proceed with Conditions**, and that otherwise all actions should normally be completed before the gate closes. It does not say **by when** an action that was carried past a gate has to be closed.

Today each gate counts only its own Next Actions. So an action carried from Gate 5 does not stop Gate 6, Gate 7 or any later gate, however long it stays open. Only two things happen: an action past its due date is marked as overdue, and one specific case holds a later gate (a regulatory condition marked "before launch" must be closed before Gate 11 lets a market launch). We do not want an action to be forgotten simply because the project has moved on, but choosing the gate is a business decision, so we ask you.

**(a)** Must every Next Action carried from earlier gates be closed before a particular gate can pass? If yes, which one:
  (i) the gate right after the one that carried it;
  (ii) Gate 10, before the regulatory dossier is closed;
  (iii) Gate 11, before any market is released;
  (iv) Gate 12, or when the project is closed;
  (v) another gate — please say which.

**(b)** If there is no single gate, should an action instead block the next gate as soon as it is past its own due date?

**(c)** May any kind of action stay open beyond that gate, for example one that is meant to run after launch? If so, which kinds?


---

## Question 60 — The Must / Should / Could priority on the requirement tables of Phases 2 to 4: should it apply there too?

*Where in the application:* The **requirement tables** on the **Phase 2, 3 and 4** pages, for example **Infant & Baby Safety - Gate 10 PIF and claims**. Each row has a **Priority** list with Must, Should and Could.

Your answer 21 gave the Must / Should / Could priority to the Phase 1 table **Project Requirements & Exclusions**. There, every applicable row needs a priority, every Must has to be complete before Gate 2, and a Should or a Could that is not finished may be carried past the gate with **Proceed with Conditions** if a Next Action follows it.

The requirement tables of Phases 2 to 4 show the same Priority list, but nothing reads it. At those gates every row has to be Completed, or marked not applicable with a reason, whatever its priority, and a row with no priority is not held back. Your answers do not say whether the priority was meant to apply to these tables too, so today the list is only a label. We do not want to decide this ourselves, because it changes what may pass a gate.

**(a)** Should the Must / Should / Could rule apply to the requirement tables of Phases 2 to 4? If yes, to all of them, or only to some (please name them)?

**(b)** If yes, should a row with no priority hold the gate, as it does at Gate 2?

**(c)** If yes, may a Should or Could row that is not finished be carried past the gate with Proceed with Conditions and a Next Action, as at Gate 2? Or should these tables be treated differently, for example because some of their rows must never be left open?

**(d)** If no, may we remove the Priority list from these tables, so that it does not suggest a rule that is not there?
