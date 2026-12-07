-- 2026-12-07 (project owner): a Major formula version made from a master change no longer passes Gates 05-11 on the earlier version's evidence.
-- Quality / change-control records, per kind of evidence, Redo or Reuse; the gates read it. Additive and nullable: a change with no decision simply has
-- none, and a project whose current Major version came from a change then waits for that decision (the correct state for a control that did not exist).
ALTER TABLE "change_records" ADD COLUMN "evidenceRedo" JSONB;
