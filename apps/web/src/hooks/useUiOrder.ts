import { useLayoutEffect, useMemo, useState } from 'react';
import { workflowRank, type GateReadinessItem } from '@mbc360/shared/utils/gateProgress';

// Puts the readiness items whose section is on the page already open in the order that page shows those sections, top to bottom
// (project owner, 2026-12-06: "blockers on a gate page follow the order of the UI"). The page is the authority, so this reads the real
// position of each linked section instead of keeping a second copy of the page layout in code.
//
// Only the slots those items already hold are rearranged: an item whose work is on ANOTHER page (a register, the BOM) and the closing
// steps (next actions, registers to close, the Phase Gate Flow card, the signatures) keep the place the work order gives them. The
// Phase Gate Flow card sits at the top of the page but needs the rest done first, which is why it stays near the end of the list.
export function useUiOrder(items: GateReadinessItem[], gateId: string, projectId: string | undefined, currentPath: string): GateReadinessItem[] {
  const [tops, setTops] = useState<Record<string, number>>({});

  const measure = (): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const item of items) {
      const link = item.link;
      if (!link || link.absolute || !link.scrollToId || workflowRank(gateId, item) >= 1000) continue;
      if (`/projects/${projectId}${link.href}` !== currentPath) continue;
      const el = document.getElementById(link.scrollToId);
      if (el) out[item.id] = Math.round(el.getBoundingClientRect().top + window.scrollY);
    }
    return out;
  };

  // After every render (cheap: a handful of elements); state changes only when a position really moved, so it settles at once.
  useLayoutEffect(() => {
    const next = measure();
    setTops((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  });

  return useMemo(() => {
    const anchored = items.map((item, index) => ({ item, index })).filter((x) => tops[x.item.id] !== undefined);
    if (anchored.length < 2) return items;
    const sorted = [...anchored].sort((a, b) => tops[a.item.id] - tops[b.item.id] || a.index - b.index);
    const result = [...items];
    anchored.forEach((slot, k) => {
      result[slot.index] = sorted[k].item;
    });
    return result;
  }, [items, tops]);
}
