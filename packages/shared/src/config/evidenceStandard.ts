// Round 5 question 34 (SME answer, 2026-11-05): enforcing the "Evidence & Search Rules" standard — evidence grades, transferability and search records.
// The vocabularies the rules in utils/evidenceStandard.ts read. The grade definitions themselves stay in the controlled Evidence Hierarchy sheet.
export const EVIDENCE_GRADES = ['A', 'B', 'C', 'D', 'E'] as const;
// What each grade means, shortened from the Evidence Hierarchy sheet (`evidenceHierarchyGrades`, which stays the controlled definition), so a person choosing
// a grade sees it beside the letter instead of a bare A to E.
export const EVIDENCE_GRADE_HELP: Record<string, string> = {
  A: 'Systematic review, or two or more controlled human trials on the finished product — supports a strong efficacy claim',
  B: 'One controlled human study on the product, or robust human data on the same active, level and vehicle — supports a qualified claim',
  C: 'Ex-vivo, in-vitro or mechanistic data, or human data in a different vehicle or dose — supports a mechanism or "designed to" statement only',
  D: 'Supplier data, monographs, reviews or secondary sources — background and hypothesis only',
  E: 'Traditional use, anecdote or marketing material — not usable for a regulated claim',
};
// "Inadequate evidence stays identified as a hypothesis / unsupported proposition and cannot authorise an efficacy claim": the hierarchy's own words for
// D (background and hypothesis generation only) and E (not usable to support a regulated claim). C supports a mechanism or a "designed to" statement only.
export const HYPOTHESIS_GRADES: readonly string[] = ['D', 'E'];
export const INFERENCE_CAP_GRADE = 'C';

// A need's scientific premise needs a grade; a purely commercial preference is marked as not being an efficacy / scientific assertion, with its reason.
export const NEED_SCIENTIFIC = 'Scientific / efficacy premise';
export const NEED_NOT_ASSERTION = 'Not an efficacy / scientific assertion';
export const NEED_ASSERTION_KINDS = [NEED_SCIENTIFIC, NEED_NOT_ASSERTION] as const;

// How a claim's evidence applies to THIS product (the rule: "a passed transferability check or an explicit inference flag").
export const BASIS_DIRECT = 'Direct evidence on the finished product';
export const BASIS_CHECKED = 'Transferability checked';
export const BASIS_INFERENCE = 'Inference only — "designed to" wording';
export const EVIDENCE_TRANSFER_BASES = [BASIS_DIRECT, BASIS_CHECKED, BASIS_INFERENCE] as const;

// The six structured transferability checks, in the answer's order.
export const TRANSFER_CHECKS = [
  { key: 'identity', label: 'Same active / material identity' },
  { key: 'dose', label: 'Dose' },
  { key: 'vehicle', label: 'Vehicle' },
  { key: 'exposure', label: 'Exposure / use' },
  { key: 'endpoint', label: 'Endpoint' },
  { key: 'combination', label: 'Combination effects' },
] as const;
export const TRANSFER_PASS = 'Pass';
export const TRANSFER_NA = 'N/A';
export const TRANSFER_RESULTS = [TRANSFER_PASS, 'Fail', 'Unknown', TRANSFER_NA] as const;
export const TRANSFERABLE = 'Transferable';
export const INFERENCE_ONLY = 'Inference only / insufficient';
export const TRANSFER_CONCLUSIONS = [TRANSFERABLE, INFERENCE_ONLY] as const;

// The standard sources of a search. The first five are the rows the Literature-Search Method has always listed (same words), so earlier rows keep their value.
export const SEARCH_SOURCES = ['PubMed', 'Cochrane', 'ClinicalTrials.gov', 'Patent (Espacenet / Google Patents)', 'Supplier / grey literature'] as const;
export const SEARCH_SUPPLIER_SOURCE = 'Supplier / grey literature';
export const SEARCH_SEARCHED = 'Searched';
export const SEARCH_NA = 'Not applicable';
export const SEARCH_STATUSES = [SEARCH_SEARCHED, SEARCH_NA] as const;
