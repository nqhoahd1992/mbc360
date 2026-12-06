// SW-74 (project owner, 2026-12-06): the Gate 2 "Target Countries / Markets" list and Countries / Markets in Project Identification are ONE
// fact. `identity.markets` is the source (every per-market gate, record and rule reads it); the Gate 2 list shows it as ticked options and
// keeps only what is the row's own — owner / function, status, evidence link and notes.
//
// Pure functions, used by the server when it builds a project and when it writes the section, and by the screen.
import type { ChecklistItem } from '../types';

export const MARKET_CHECKLIST_SECTION = 'targetMarkets';

// The section as it should read for these markets: an option is ticked exactly when the project has that market. A ticked row that
// carries no status yet reads Y (ticking has always set it), an un-ticked one reads N/A, and an un-ticked row cannot be Primary.
export function marketChecklistFor(items: ChecklistItem[], markets: readonly string[]): ChecklistItem[] {
  const wanted = new Set(markets.map((m) => m.trim()));
  return items.map((item) => {
    const selected = wanted.has(item.label);
    const { isPrimary: _drop, ...rest } = item;
    void _drop;
    return { ...rest, selected, status: selected ? (item.status === 'NA' ? 'Y' : item.status) : 'NA' };
  });
}

// The markets a draft of the section ticks, in the section's own order.
export function marketsTicked(items: readonly ChecklistItem[]): string[] {
  return items.filter((i) => i.selected).map((i) => i.label);
}

// True when a draft ticks a different set of markets than the project has.
export function marketsDiffer(items: readonly ChecklistItem[], markets: readonly string[]): boolean {
  const a = [...marketsTicked(items)].sort().join('|');
  const b = [...new Set(markets)].filter((m) => items.some((i) => i.label === m)).sort().join('|');
  return a !== b;
}
