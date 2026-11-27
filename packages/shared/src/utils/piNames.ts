// Round 5 question 40(a) and (c) (SME answer, 2026-11-05): the company's controlled list of proprietary-ingredient (PI) names.
//
//   (a) "Treat the five naming rows as a company-wide controlled reference list. R&I maintains ingredient identity and preparation mapping; Regulatory checks
//       INCI/market labelling; the authorised brand/trademark owner approves trade names. Record the effective date, approved name/spelling, trademark form,
//       market/context and transition rule. Do not assume a changed trade name applies instantly to every existing label. New work uses the current approved
//       rule; existing stock/artwork transitions follow a documented CHG decision. ... A technical extract description must not be represented as a verified
//       INCI name without confirmation."
//   (c) "The controlled trade-name list governs approved spelling/identity wherever the trade name is used in claims and label copy. It does not replace the
//       required ingredient declaration or prove efficacy. Match preparation, botanical identity and approved naming context; retain the list revision used in
//       the approved artwork."
//
// One reading for the screen, the rule engine and the server. Our readings (`[ASSUMPTION: R6-Q47]`):
//   - an entry counts only while it is APPROVED — by Regulatory (INCI name and market labelling) AND by the brand owner (the trade name) — and CURRENT: its
//     effective dates include today; editing what it says retracts both approvals; R&I maintains the list (the edit capability, not an approval);
//   - the entry's INCI field is a DESCRIPTION until Regulatory's approval stands: only then is it called a verified INCI name;
//   - an ingredient of the project's formula MATCHES an entry when its INCI name is the entry's, and the entry applies to one of the project's markets;
//   - the revision of the list a project's label check stood on is stamped by the server when that check is completed, and the check shows as stale once an
//     entry it used changes (a changed name never rewrites an existing label by itself: a change record decides how stock and artwork transition).
import type { PiNameEntry, ProjectData } from '../types';

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const norm = (v: unknown): string => text(v).toLowerCase().replace(/\s+/g, ' ');

export const isApprovedPiName = (e: Pick<PiNameEntry, 'status'>): boolean => e.status === 'Approved';

export function isCurrentPiName(e: PiNameEntry, today: string): boolean {
  if (!isApprovedPiName(e)) return false;
  if (text(e.effectiveFrom) !== '' && (e.effectiveFrom as string) > today) return false;
  if (text(e.effectiveTo) !== '' && (e.effectiveTo as string) < today) return false;
  return true;
}

// The status of an entry follows from its approvals and is never typed.
export function piNameStatusOf(e: { status?: string; approvedByRegulatory?: string; approvedByBrand?: string }, withdrawn = false): PiNameEntry['status'] {
  if (withdrawn || e.status === 'Withdrawn') return 'Withdrawn';
  return text(e.approvedByRegulatory) !== '' && text(e.approvedByBrand) !== '' ? 'Approved' : 'Proposed';
}

// What an entry needs to be saved (the name and what it stands for), and what it needs before either approval can be given (a date it takes effect and
// its trademark form).
export function piNameProblems(e: Partial<PiNameEntry>, forApproval = false): string[] {
  const missing: string[] = [];
  if (text(e.inciName) === '') missing.push('the ingredient as the formula names it (the INCI name or technical description)');
  if (text(e.tradeName) === '') missing.push('the approved trade name and spelling');
  if (forApproval) {
    if (text(e.effectiveFrom) === '') missing.push('the date it takes effect');
    if (text(e.trademarkForm) === '') missing.push('its trademark form');
  }
  if (text(e.effectiveFrom) !== '' && text(e.effectiveTo) !== '' && (e.effectiveTo as string) < (e.effectiveFrom as string)) missing.push('an end date after the start date');
  return missing;
}

export const currentPiNames = (entries: readonly PiNameEntry[] | undefined, today: string = new Date().toISOString().slice(0, 10)): PiNameEntry[] =>
  (entries ?? []).filter((e) => isCurrentPiName(e, today));

export interface PiNameMatch {
  ingredient: string; // as the formula names it
  entry: PiNameEntry;
}

// The approved current entries the formula's ingredients match, by INCI name, for the project's markets (an entry with no market applies to every market).
export function piNameMatches(project: ProjectData, today: string = new Date().toISOString().slice(0, 10)): PiNameMatch[] {
  const entries = currentPiNames(project.reference?.piNames, today);
  const markets = new Set(project.identity.markets.map(norm));
  const out: PiNameMatch[] = [];
  const seen = new Set<string>();
  for (const line of project.bom) {
    const inci = norm(line.inciName);
    if (inci === '') continue;
    for (const entry of entries) {
      if (norm(entry.inciName) !== inci || seen.has(entry.id)) continue;
      if (entry.markets.length > 0 && !entry.markets.some((m) => markets.has(norm(m)))) continue;
      seen.add(entry.id);
      out.push({ ingredient: text(line.inciName), entry });
    }
  }
  return out;
}

// One line of the list as the label check shows it: "Salvia microphylla water extract → Salvotect™ (MBc Research Parks PI)", with where it applies and how it transitions.
export function piNameLine(e: PiNameEntry): string {
  const where = [e.markets.length > 0 ? e.markets.join(', ') : '', text(e.context)].filter((x) => x !== '').join('; ');
  return [`${text(e.inciName)} → ${text(e.tradeName)}`, where !== '' ? `(${where})` : '', text(e.transitionRule) !== '' ? `Transition: ${text(e.transitionRule)}` : ''].filter((x) => x !== '').join(' ');
}

// The revision of the list a label check stands on: the entries it matched, each at its revision. Empty when the formula carries no listed ingredient.
export function piListRevision(project: ProjectData, today?: string): string {
  return piNameMatches(project, today)
    .map((m) => `${m.entry.id}@${m.entry.revision}`)
    .sort()
    .join(',');
}

// The text a label check row shows about the list: the names the artwork must print for this formula, or that nothing in it is on the list.
export function piNamesSummary(project: ProjectData, recordedRevision: string | undefined, today?: string): string {
  const matches = piNameMatches(project, today);
  const lines = matches.length === 0 ? ['No ingredient of this formula is on the company list of proprietary-ingredient names.'] : matches.map((m) => piNameLine(m.entry));
  const recorded = text(recordedRevision);
  if (recorded !== '' && recorded !== piListRevision(project, today)) lines.push('The company list has changed since this check was completed: look at it again.');
  return lines.join('\n');
}

// The PI names a draft text uses by their technical description instead of the approved trade name — a claim or label wording that spells out "Salvia microphylla
// water extract" where the list says to print Salvotect™. Matching is by the description appearing in the text.
export function piNamesNotUsed(textToCheck: string, entries: readonly PiNameEntry[], today?: string): PiNameEntry[] {
  const body = norm(textToCheck);
  if (body === '') return [];
  return currentPiNames(entries, today).filter((e) => norm(e.inciName) !== '' && body.includes(norm(e.inciName)) && !body.includes(norm(e.tradeName)));
}
