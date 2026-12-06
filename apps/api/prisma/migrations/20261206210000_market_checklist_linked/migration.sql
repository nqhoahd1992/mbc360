-- SW-74 (project owner, 2026-12-06): the Gate 2 "Target Countries / Markets" list is the project's Countries / Markets, not a second answer.
-- Which options are ticked is now read from project_markets every time a project is built, so this migration only (1) removes the
-- "Other - specify" option, which Countries / Markets has never had, and (2) makes the stored rows say what is read.

-- A recorded answer on the "Other" row is never dropped silently: if anyone ticked it or wrote on it, stop and let a person decide.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM checklist_items
    WHERE "sectionKey" = 'targetMarkets' AND label = 'Other - specify'
      AND (selected OR COALESCE(notes, '') <> '' OR COALESCE("evidenceLink", '') <> '')
  ) THEN
    RAISE EXCEPTION 'A project recorded something on the Gate 2 "Other - specify" market option; move it to a real market (or its notes) before this migration runs';
  END IF;
END $$;

DELETE FROM checklist_items WHERE "sectionKey" = 'targetMarkets' AND label = 'Other - specify';

-- The stored rows follow the project's markets. A ticked row keeps the status a person gave it (Y when none), an un-ticked one is N/A.
UPDATE checklist_items c
SET selected = m.has_market,
    status = CASE WHEN m.has_market THEN (CASE WHEN c.status = 'NA' THEN 'Y' ELSE c.status END) ELSE 'NA' END,
    "isPrimary" = FALSE
FROM (
  SELECT ci.id, EXISTS (
    SELECT 1 FROM project_markets pm WHERE pm."projectId" = ci."projectId" AND pm.market = ci.label
  ) AS has_market
  FROM checklist_items ci WHERE ci."sectionKey" = 'targetMarkets'
) m
WHERE c.id = m.id;
