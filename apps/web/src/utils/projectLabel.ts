// "MBc-2026-001 · Product name" — or just the ID while the product has no name yet (the name is optional at creation).
export function projectLabel(id: string, name: string | undefined, separator = ' · '): string {
  const n = (name ?? '').trim();
  return n ? `${id}${separator}${n}` : id;
}
