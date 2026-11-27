-- Round 5 question 40: the five "Correct names for PI" rows of the Artwork / Label Review Checklist are a company-wide controlled reference list, not checks.
-- The list starts with the workbook's own five names as PROPOSED entries (nothing is approved on anyone's behalf, and no effective date is invented: only the Honey
-- name states one); Regulatory and the brand owner approve them. The five rows leave every project's checklist, but only where nobody has touched them, so that
-- nothing a person entered is lost.
CREATE TABLE "pi_name_entries" (
  "id" TEXT NOT NULL,
  "inciName" TEXT NOT NULL,
  "botanical" TEXT,
  "tradeName" TEXT NOT NULL,
  "trademarkForm" TEXT,
  "context" TEXT,
  "markets" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "transitionRule" TEXT,
  "effectiveFrom" TEXT,
  "effectiveTo" TEXT,
  "status" TEXT NOT NULL DEFAULT 'Proposed',
  "approvedByRegulatory" TEXT,
  "approvedByRegulatoryAt" TIMESTAMP(3),
  "approvedByBrand" TEXT,
  "approvedByBrandAt" TIMESTAMP(3),
  "revision" INTEGER NOT NULL DEFAULT 1,
  "updatedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "pi_name_entries_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "pi_name_entries_inciName_idx" ON "pi_name_entries"("inciName");
ALTER TABLE "pi_name_entries" ADD CONSTRAINT "pi_name_entries_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "pi_name_entries" ("id", "inciName", "tradeName", "trademarkForm", "context", "transitionRule", "effectiveFrom", "updatedAt") VALUES
  ('pi-seed-salvotect', 'Salvia microphylla water extract', 'Salvotect™ (MBc Research Parks PI)', '™', NULL, NULL, NULL, CURRENT_TIMESTAMP),
  ('pi-seed-stacregenix', 'Stachys byzantina water extract', 'Stacregenix™ (MBc Research Parks PI)', '™', NULL, NULL, NULL, CURRENT_TIMESTAMP),
  ('pi-seed-honey', 'Honey', 'MBc Biofloral Honey (MBc Research Parks PI)', 'None', NULL, 'Changed from MBc Herbal Honey since 30 June 2026. New work uses the current name; existing stock and artwork transition under a documented Change Control decision.', '2026-06-30', CURRENT_TIMESTAMP),
  ('pi-seed-uvalife', '[VITIS VINIFERA (GRAPE) SEED EXTRACT, VITIS VINIFERA (GRAPE) FRUIT EXTRACT, WINE (RED WINE) EXTRACT]', 'Uvalife® Antioxidant Blend (MBc Proprietary Blend)', '®', NULL, NULL, NULL, CURRENT_TIMESTAMP),
  ('pi-seed-aquadene', 'Aqua (mineral water)', 'Aquadene®Mineral-Rich Water (MBc Research Parks PI)', '®', NULL, NULL, NULL, CURRENT_TIMESTAMP);

-- The five rows leave the checklist of every project where none of them has been touched (no evidence link, no notes, status still unset or Not Started).
DELETE FROM "register_rows" r
WHERE r."registerKey" = 'artworkLabelReviewChecklist'
  AND r.data->>'reviewItem' = 'Correct names for PI'
  AND NOT EXISTS (
    SELECT 1 FROM "register_rows" t
    WHERE t."projectId" = r."projectId"
      AND t."registerKey" = 'artworkLabelReviewChecklist'
      AND t.data->>'reviewItem' = 'Correct names for PI'
      AND (COALESCE(t.data->>'evidenceLink', '') <> '' OR COALESCE(t.data->>'notes', '') <> '' OR COALESCE(t.data->>'status', 'Not Started') NOT IN ('', 'Not Started'))
  );
