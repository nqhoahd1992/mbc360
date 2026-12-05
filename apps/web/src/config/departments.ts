// The department tree, used by the Department pickers (New Project, Requester department). Since 2026-12-05 (project
// owner) it is ONLY what sits inside Max Biocare Australia — the other companies of the group are not offered; the
// root is that company, so the list opens straight on its departments and the stored path does not repeat its name. A node with no `children` is a leaf; a requester may
// stop at any node, so choosing an outer level is a real answer, not an unfinished one.
export interface DepartmentNode {
  name: string;
  children?: DepartmentNode[];
}

export const DEPARTMENT_TREE: DepartmentNode = {
  name: 'Max Biocare Australia',
  children: [
    { name: 'Sales & Marketing' },
    { name: 'Quality Assurance & Regulatory Affairs' },
    { name: 'Research & Innovation' },
    { name: 'Technical Services' },
    { name: 'Operations', children: [{ name: 'Human Resources' }, { name: 'Admin' }] },
    { name: 'Finance & Accounting' },
    {
      name: 'Max Biocare Laboratories (Manufacturing)',
      children: [{ name: 'Operations' }, { name: 'Technical Production' }],
    },
    { name: 'Max Biocare Research Parks' },
    { name: 'Logistics & Supply Chain' },
  ],
};

// A chosen path is stored as one plain string with this separator, because a leaf name alone collides
// ("Operations" appears under two divisions).
export const DEPARTMENT_PATH_SEPARATOR = ' / ';
