-- Round 5 question 42: several internal-panel samples in one project. Additive; existing samples get a code and existing entries keep the
-- sample they were recorded against as their original attribution.
ALTER TABLE "feedback_samples"
  ADD COLUMN "sampleCode" TEXT,
  ADD COLUMN "sampleKind" TEXT,
  ADD COLUMN "preparation" TEXT,
  ADD COLUMN "studyProtocolLink" TEXT,
  ADD COLUMN "iterationId" TEXT,
  ADD COLUMN "changeNotApplicable" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "changeContext" TEXT,
  ADD COLUMN "studyRoute" TEXT,
  ADD COLUMN "studyRouteConfirmedBy" TEXT,
  ADD COLUMN "studyRouteConfirmedAt" TIMESTAMP(3);

ALTER TABLE "feedback_entries"
  ADD COLUMN "originalSampleId" TEXT,
  ADD COLUMN "sampleHistory" JSONB;

UPDATE "feedback_samples" s
SET "sampleCode" = 'S-' || LPAD(n.rn::text, 3, '0')
FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY "projectId" ORDER BY "sampleOrder") AS rn FROM "feedback_samples") n
WHERE n.id = s.id;

UPDATE "feedback_entries" SET "originalSampleId" = "sampleId" WHERE "sampleId" IS NOT NULL;
