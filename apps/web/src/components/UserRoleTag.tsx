import { Tag, Tooltip } from 'antd';

/**
 * Role tag for a user option in a picker. A user can hold many roles and `roleName` is all of them joined with " · ",
 * which used to be printed whole and stretched the dropdown across the screen. This shows the first role and a "+N"
 * count, truncated to a fixed width; the full list is in the tooltip.
 */
export function UserRoleTag({ roleName }: { roleName?: string | null }) {
  if (!roleName) return null;
  const roles = roleName.split(' · ').map((r) => r.trim()).filter(Boolean);
  if (roles.length === 0) return null;
  const extra = roles.length - 1;
  return (
    <Tooltip title={roles.length > 1 ? roles.join(', ') : undefined}>
      <Tag
        style={{
          marginInlineEnd: 0,
          flexShrink: 0,
          maxWidth: 200,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {roles[0]}
        {extra > 0 ? ` +${extra}` : ''}
      </Tag>
    </Tooltip>
  );
}

/** One row of a user picker's dropdown: the name (ellipsised) on the left, the role tag on the right. */
export function UserOptionRow({ label, roleName }: { label: React.ReactNode; roleName?: string | null }) {
  return (
    <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minWidth: 0 }}>
      <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
      <UserRoleTag roleName={roleName} />
    </span>
  );
}
