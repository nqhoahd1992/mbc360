-- Round 5 question 41: the evidence disposition of a Supplier & Raw Material Evidence row is a STORED state. "Incomplete - evidence review required" is the default of every row,
-- and Approved for Use is a disposition the approved flag follows from. A row saved before this existed has a blank disposition: it becomes Approved for Use when it was
-- ticked, and Incomplete otherwise. Rows that already say Conditionally accepted, Not used or anything else are left exactly as they are (a conditional acceptance that lacks the
-- residual risk, linked action, scope and expiry the answer asks for will block Gate 4 until it carries them: nothing is invented here).
UPDATE "register_rows"
SET data = data || jsonb_build_object(
  'evidenceStatus', CASE WHEN (data->>'approvedForUse') = 'true' THEN 'Approved for Use' ELSE 'Incomplete — evidence review required' END,
  'approvedForUse', ((data->>'approvedForUse') = 'true')
)
WHERE "registerKey" = 'supplierRmEvidence' AND COALESCE(data->>'evidenceStatus', '') = '';
