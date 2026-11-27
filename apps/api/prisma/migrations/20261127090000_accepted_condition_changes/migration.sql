-- Round 5 question 36: changes to a condition a passed gate accepted are authorised reviews kept append-only, and a problem found after a gate passed keeps its origin.
-- Additive and empty: no existing action gains an origin and no review is invented.
ALTER TABLE "next_actions" ADD COLUMN "originGateId" TEXT, ADD COLUMN "originReference" TEXT, ADD COLUMN "linkedChangeId" TEXT;
CREATE TABLE "condition_changes" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "actionId" TEXT NOT NULL,
  "gateId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "before" TEXT NOT NULL,
  "after" TEXT NOT NULL,
  "outcome" TEXT NOT NULL,
  "rationale" TEXT NOT NULL,
  "impact" TEXT,
  "competenceConfirmed" BOOLEAN NOT NULL DEFAULT false,
  "reviewer" TEXT NOT NULL,
  "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reopenedGateIds" TEXT NOT NULL DEFAULT '',
  CONSTRAINT "condition_changes_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "condition_changes_projectId_actionId_idx" ON "condition_changes"("projectId", "actionId");
ALTER TABLE "condition_changes" ADD CONSTRAINT "condition_changes_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
