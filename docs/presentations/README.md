# Presentation and speaker document

Two things that must change together:

| What | Where |
|---|---|
| The slides (25), for the director | Claude artifact **https://claude.ai/artifact/TeCmo3yuwR19QE93DruyWX** (slug `d7bf612d-0c41-4f7e-96b4-ad05aa397dc0`). `deck/` here is a **mirror** of it. |
| The speaker document: what to say and an example, per slide, plus appendices (questions, glossary, examples) | `speaker-doc/build.py` → `MBc360_Tai_lieu_noi_thuyet_trinh.html` / `.pdf` |

## The rule

**When a slide changes, its section of the speaker document changes too.** The document is written section by section, one per slide id (the file name in `deck/slides/`, e.g. `req-gate`), so the link is the id: slide numbers are read from `deck/deck.json` when the document is built and are never typed by hand (the cover is not counted: the second slide of the deck is "slide 1" in the document — `UNNUMBERED` in `build.py`) (cross-references are written `{n:req-hard}`, ranges `{r:cover:req-overview}`).

## How the link is kept

1. `deck/` mirrors the artifact. `deck/SYNCED_VERSION.txt` says which artifact version it was pulled from.
2. `speaker-doc/reviewed.json` holds, for each slide, the hash of the slide at the moment its section was last written or checked.
3. `npm run presentation:check` compares the two and says what needs a look:
   - `SLIDE CHANGED` the slide moved since its section was written;
   - `NEW SLIDE` a slide with no section in `build.py`;
   - `REMOVED SLIDE` a section for a slide that is gone;
   - `MISSING FILE` / `NEVER CHECKED`.

## Working procedure

1. **Pull the live slides into `deck/`** first (the artifact can be edited on its page, which this repo cannot see). With Claude: `read_file` of the artifact with `paths` for `project/deck.json`, `project/deck.css` and every `project/slides/*.html`, copy them into `deck/`, and update `deck/SYNCED_VERSION.txt`.
2. `npm run presentation:check`.
3. For each slide it lists: read the slide, update the matching `slide('<id>', …)` in `speaker-doc/build.py` (what to say, example), then `npm run presentation:ack -- <id>`.
4. `npm run presentation:doc` rebuilds the HTML and the PDF (needs `npm i --no-save playwright-core` and a Chromium; `UI_CHECK_CHROME` points at one).
5. After editing a slide yourself (publishing it to the artifact), copy the same change into `deck/slides/` in the same step, so the check sees it.

## Slides left out of the document on purpose

`speaker-doc/not-covered.json` lists the slides that have no section (id → why): since 2026-12-06 the Gate 1 walk-through (slides `walk`, `g1-*`) and the closing `status` and `faq` slides. The check neither asks for a section for them nor reports their changes. To give one a section again: write `slide('<id>', …)` in `build.py`, delete its entry from `not-covered.json`, `npm run presentation:ack -- <id>`.

## Not covered by the check

- Numbers and claims written inside a section (counts such as "8 mục", the progress figure, the time table totals) are checked by reading, not by the script.
