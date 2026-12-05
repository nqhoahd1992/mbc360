// The project ID: "MBc-<year>-<sequence>" — the year the project is opened and a running number within that year,
// at least three digits ("MBc-2026-001", "MBc-2026-012"). The Create form offers the next free one and the person may
// change it; left blank, the server gives the next free one (ProjectsService.create). Projects opened before the prefix was
// written "MBc" are "MBC-…": the prefix is matched ignoring case, so their numbers still count.

export const PROJECT_ID_PREFIX = 'MBc';

const pattern = (year: number) => new RegExp(`^${PROJECT_ID_PREFIX}-${year}-(\\d+)$`, 'i');

/** The ID shape the Create form asks for (prefix ignoring case). */
export const PROJECT_ID_FORMAT = new RegExp(`^${PROJECT_ID_PREFIX}-\\d{4}-\\d{3,}$`, 'i');

/** The next free project ID for `year`, given the IDs that already exist (any year; other years and other shapes are ignored). */
export function nextProjectId(existingIds: readonly string[], year: number): string {
  const re = pattern(year);
  let highest = 0;
  for (const id of existingIds) {
    const match = re.exec(id);
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  return `${PROJECT_ID_PREFIX}-${year}-${String(highest + 1).padStart(3, '0')}`;
}
