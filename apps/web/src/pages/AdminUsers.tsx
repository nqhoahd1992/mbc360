import { useEffect, useMemo, useState } from 'react';
import { Button, Drawer, Form, Grid, Input, Modal, Popconfirm, Select, Switch, message } from 'antd';
import { Link } from 'react-router-dom';
import { CloudOutlined, DeleteOutlined, PlusOutlined, RightOutlined, SafetyCertificateOutlined, SearchOutlined, UserOutlined } from '@ant-design/icons';
import { ADMIN_ROLE } from '@mbc360/shared/config/roles';
import Notice from '../components/Notice';
import { useExclusiveDrawer } from '../hooks/exclusiveDrawer';
import { usePermissionView } from '../auth/previewMode';
import '../styles/concept.css';
import './AdminUsers.css';

interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  active: boolean;
  department: string | null;
  roles: { key: string; name: string }[];
  // An ACTIVATED authenticator enrolment (a pending one authorises nothing).
  totpEnrolled: boolean;
  // Listed in PINNED_ADMINS on the server: always admin, re-applied on every
  // deploy, so its role, Active switch and Delete are locked here.
  pinned?: boolean;
}

const PINNED_HELP = 'Listed in PINNED_ADMINS on the server — always System Administrator. Remove it there to change this.';
// The role of a pinned admin: System Administrator stays, and other roles can be added beside it.
const PINNED_ROLE_HELP = 'Listed in PINNED_ADMINS on the server — always System Administrator, which cannot be removed here. You can add other roles beside it.';

interface AdminRole {
  key: string;
  name: string;
}

type Filter = 'active' | 'no-role' | 'inactive';

interface NewUser {
  email: string;
  displayName?: string;
  roleKeys?: string[];
}

const NO_ROLE_PLACEHOLDER = 'No role (cannot sign in)';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

// The user's role is decided HERE, inside MBc360 — never inferred from Graph/
// AD attributes. SSO logins create a user with no role. Admin-only: the
// backend returns 403 for non-admins, surfaced below as a notice.
//
// 2026-10-02 redesign (wireframe option A): search + Active / No role /
// Inactive chips, one compact row per person with the two everyday controls
// (Role, Active) inline, and the rare destructive actions (reset authenticator,
// delete) moved into a detail drawer's Danger zone instead of sitting beside
// every row. People without a role sort first — they are the ones an admin
// opens this page for.
export default function AdminUsers() {
  const screens = Grid.useBreakpoint();
  // The server answers this page with the REAL session, so a preview of a
  // non-admin role has to be refused here or it would show the admin list.
  const { isAdmin } = usePermissionView();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [forbidden, setForbidden] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('active');
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [addForm] = Form.useForm<NewUser>();
  const [saving, setSaving] = useState(false);
  useExclusiveDrawer(openId !== null, () => setOpenId(null));

  const load = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [usersRes, rolesRes] = await Promise.all([fetch('/api/admin/users'), fetch('/api/admin/roles')]);
      if (usersRes.status === 403 || rolesRes.status === 403) {
        setForbidden(true);
        return;
      }
      if (!usersRes.ok || !rolesRes.ok) {
        setFailed(true);
        return;
      }
      setForbidden(false);
      setUsers(await usersRes.json());
      setRoles(await rolesRes.json());
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const replaceUser = (updated: AdminUser) => setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));

  // Add somebody before they sign in (2026-11-17: the only way an account is
  // created besides PINNED_ADMINS — signing in no longer creates one). The
  // person signs in with Microsoft 365 through AppHub, which finds this record
  // by email — so the address has to be their real Microsoft one.
  const createUser = async (values: NewUser) => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: values.email,
          displayName: values.displayName,
          roleKeys: values.roleKeys ?? [],
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => undefined);
        message.error(body?.message ?? 'Could not add the user');
        return;
      }
      const created: AdminUser = await res.json();
      setUsers((prev) => [...prev, created]);
      setAdding(false);
      addForm.resetFields();
      // A user added with no role is invisible under the default filter, which
      // would read as the add having failed.
      setFilter(created.roles.length === 0 ? 'no-role' : 'active');
      setQuery('');
      message.success(`${created.displayName} added — they can sign in with Microsoft 365`);
    } finally {
      setSaving(false);
    }
  };

  // A user may hold several roles (2026-10-05). The whole set is sent on every
  // change — the endpoint replaces it — so removing the last one clears every
  // role, which is how an account is locked out without deactivating it.
  const saveRoles = async (id: string, roleKeys: string[]) => {
    const res = await fetch(`/api/admin/users/${id}/roles`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roleKeys }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => undefined);
      message.error(body?.message ?? 'Could not update roles');
      return;
    }
    replaceUser(await res.json());
  };

  const setActive = async (id: string, active: boolean) => {
    const res = await fetch(`/api/admin/users/${id}/active`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => undefined);
      message.error(body?.message ?? 'Could not update user');
      return;
    }
    replaceUser(await res.json());
  };

  // Hard delete — the backend only allows this for an account with no
  // historical footprint (never signed/edited/uploaded/audited anything) that
  // is not nominated to sign anything either; it refuses with a clear message
  // otherwise. Deactivating (the Active switch)
  // is the right action for a user who has done real work.
  const deleteUser = async (id: string) => {
    const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const body = await res.json().catch(() => undefined);
      message.error(body?.message ?? 'Could not delete user');
      return;
    }
    setOpenId(null);
    setUsers((prev) => prev.filter((u) => u.id !== id));
  };

  // Recovery for a lost or replaced device: the user cannot produce a code, so
  // they cannot remove their own enrolment. This removes it; they re-enrol
  // themselves in My Account, so no secret ever passes through an admin's
  // hands. Audited with the admin as actor.
  const resetTotp = async (id: string) => {
    const res = await fetch(`/api/admin/users/${id}/totp`, { method: 'DELETE' });
    if (!res.ok) {
      const body = await res.json().catch(() => undefined);
      message.error(body?.message ?? 'Could not reset the authenticator');
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, totpEnrolled: false } : u)));
    message.success('Authenticator reset — the user can set up a new one in My Account');
  };

  const counts = useMemo(
    () => ({
      active: users.filter((u) => u.active).length,
      noRole: users.filter((u) => u.active && u.roles.length === 0).length,
      inactive: users.filter((u) => !u.active).length,
    }),
    [users],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((u) =>
        filter === 'active' ? u.active : filter === 'no-role' ? u.active && u.roles.length === 0 : !u.active,
      )
      .filter((u) => !q || `${u.displayName} ${u.email}`.toLowerCase().includes(q))
      .sort((a, b) => Number(a.roles.length > 0) - Number(b.roles.length > 0) || a.displayName.localeCompare(b.displayName));
  }, [users, query, filter]);

  const roleOptions = roles.map((r) => ({ value: r.key, label: r.name }));
  // On a pinned admin the System Administrator tag is locked (an option that is disabled and selected shows no remove cross); every other role can be picked.
  const roleOptionsFor = (u: AdminUser) => (u.pinned ? roleOptions.map((o) => (o.value === ADMIN_ROLE ? { ...o, disabled: true } : o)) : roleOptions);
  const roleSelect = (u: AdminUser) => (
    <Select
      className="au-role"
      title={u.pinned ? PINNED_ROLE_HELP : undefined}
      mode="multiple"
      value={u.roles.map((r) => r.key)}
      onChange={(keys: string[]) => void saveRoles(u.id, keys)}
      popupMatchSelectWidth={false}
      maxTagCount="responsive"
      showSearch={{ optionFilterProp: 'label' }}
      status={u.active && u.roles.length === 0 ? 'warning' : undefined}
      placeholder={NO_ROLE_PLACEHOLDER}
      options={roleOptionsFor(u)}
    />
  );
  const activeSwitch = (u: AdminUser) => (
    <Switch
      checked={u.active}
      disabled={u.pinned}
      title={u.pinned ? PINNED_HELP : undefined}
      aria-label={`${u.displayName} active`}
      onChange={(checked) => void setActive(u.id, checked)}
    />
  );

  if (forbidden || !isAdmin) {
    return (
      <div className="concept">
        <Notice tone="warn" title="Admin access required">
          Sign in with an account that holds the System Administrator role to manage users and roles.
        </Notice>
      </div>
    );
  }

  const open = users.find((u) => u.id === openId);
  const chips: [Filter, string, number][] = [
    ['active', 'Active', counts.active],
    ['no-role', 'No role', counts.noRole],
    ['inactive', 'Inactive', counts.inactive],
  ];

  return (
    <div className="concept au">
      <header className="au-header">
        <h1 className="au-title">Users</h1>
        <Button className="au-add" type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>
          Add user
        </Button>
        {!loading && !failed && (
          <div className="au-meta">
            {counts.active} active
            {counts.noRole > 0 && (
              <>
                {' · '}
                <b className="au-meta-warn">{counts.noRole} without a role</b>
              </>
            )}
            {' · '}
            {counts.inactive} inactive
          </div>
        )}
        <p className="au-desc">
          A role is granted only here — never inferred from Microsoft Entra ID or department data. A user with no role
          cannot enter the app — signing in with Microsoft 365 only proves who they are, and someone not listed here cannot enter at all. Edit what each role can do under{' '}
          <Link to="/admin/roles">Roles</Link>.
        </p>
      </header>

      {failed ? (
        <div className="c-card au-empty">
          <CloudOutlined className="au-empty-icon" />
          <div className="au-empty-title">Could not load users</div>
          <p>The server did not respond.</p>
          <Button onClick={() => void load()}>Try again</Button>
        </div>
      ) : (
        <>
          <div className="au-toolbar">
            <Input
              className="au-search"
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Search name or email"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {chips.map(([key, label, n]) => (
              <button key={key} type="button" className="au-chip" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                {label} <b>{n}</b>
              </button>
            ))}
          </div>

          <div className="c-card au-list">
            <div className="au-head" aria-hidden>
              <span className="au-col-user">User</span>
              <span className="au-col-dept">Department</span>
              <span className="au-col-role">Role</span>
              <span className="au-col-active">Active</span>
              <span className="au-col-chev" />
            </div>
            {loading ? (
              <div className="au-skel">
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="c-skel" style={{ height: 40 }} />
                ))}
              </div>
            ) : visible.length === 0 ? (
              <div className="au-empty">
                <UserOutlined className="au-empty-icon" />
                <div className="au-empty-title">{query ? `No user matches “${query}”` : 'No users here'}</div>
                <p>People appear here when you add them — signing in does not create an account.</p>
                {query && <Button onClick={() => setQuery('')}>Clear search</Button>}
              </div>
            ) : (
              visible.map((u) => {
                const noRole = u.active && u.roles.length === 0;
                return (
                  <div
                    key={u.id}
                    className={`au-row${noRole ? ' au-row-norole' : ''}`}
                    aria-selected={openId === u.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setOpenId(u.id)}
                    onKeyDown={(e) => {
                      if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        setOpenId(u.id);
                      }
                    }}
                  >
                    <div className="au-col-user au-who">
                      <span className={`au-avatar${u.active ? '' : ' au-avatar-off'}`}>{initials(u.displayName)}</span>
                      <div className="au-who-text">
                        <div className="au-name">
                          <span className="au-name-text">{u.displayName}</span>
                          {noRole && <span className="c-tag c-tag-warn">No role</span>}
                          {u.pinned && (
                            <span className="c-tag" title={PINNED_HELP}>
                              Pinned admin
                            </span>
                          )}
                          {!u.active && <span className="c-tag">Inactive</span>}
                        </div>
                        <div className="au-email">{u.email}</div>
                      </div>
                    </div>
                    <div className="au-col-dept au-dept">{u.department ?? '—'}</div>
                    {/* The inline controls act on their own; a click on them
                        must not also open the drawer. */}
                    <div className="au-controls" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                      <div className="au-col-role">{roleSelect(u)}</div>
                      <div className="au-col-active">{activeSwitch(u)}</div>
                    </div>
                    <RightOutlined className="au-col-chev au-chev" />
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      <Modal
        open={adding}
        title="Add user"
        okText="Add user"
        confirmLoading={saving}
        onCancel={() => setAdding(false)}
        onOk={() => void addForm.submit()}
        rootClassName="concept-tokens"
        destroyOnHidden
      >
        <p className="au-add-note">
          Use their exact Microsoft 365 address (as they sign in to AppHub) — that is how their sign-in finds this record.
        </p>
        <Form form={addForm} layout="vertical" requiredMark={false} onFinish={(v) => void createUser(v)}>
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'An email address is required' },
              { type: 'email', message: 'That is not a valid email address' },
            ]}
          >
            <Input placeholder="name@maxbiocare.com" autoComplete="off" />
          </Form.Item>
          <Form.Item name="displayName" label="Full name" extra="Optional — defaults to the part of the address before @.">
            <Input placeholder="Nguyen Van A" autoComplete="off" />
          </Form.Item>
          <Form.Item
            name="roleKeys"
            label="Roles"
            extra="A user may hold several. Without any, they cannot enter the app."
          >
            <Select
              mode="multiple"
              allowClear
              showSearch={{ optionFilterProp: 'label' }}
              placeholder={NO_ROLE_PLACEHOLDER}
              options={roleOptions}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer

        closable={{ placement: 'end' }}
        open={!!open}
        onClose={() => setOpenId(null)}
        size={screens.md ? 480 : '100%'}
        mask={!screens.xxl}
        rootClassName="concept-tokens"
        title="User details"
      >
        {open && (
          <div className="au-detail">
            <section className="au-detail-who">
              <span className="au-avatar au-avatar-lg">{initials(open.displayName)}</span>
              <div style={{ minWidth: 0 }}>
                <div className="au-detail-name">{open.displayName}</div>
                <div className="au-email">{open.email}</div>
              </div>
            </section>
            <dl className="au-dl">
              <dt>Department</dt>
              <dd>{open.department ?? '—'}</dd>
              <dt>Sign-in</dt>
              {/* Same test as My Account: the seeded …@demo.mbc360.local
                  accounts have no way to sign in (no dev login any more). */}
              <dd>{open.email.endsWith('@demo.mbc360.local') ? 'Seeded account (cannot sign in)' : 'Microsoft 365'}</dd>
              <dt>Authenticator</dt>
              <dd>{open.totpEnrolled ? 'Set up' : 'Not set up'}</dd>
            </dl>

            <section className="au-detail-fields">
              <label className="au-field">
                <span className="au-field-label">Role</span>
                {roleSelect(open)}
                <span className="au-field-help">{open.pinned ? PINNED_ROLE_HELP : 'Saved as soon as you pick it.'}</span>
              </label>
              <div className="au-field-inline">
                <div>
                  <div className="au-field-label">Active</div>
                  <div className="au-field-help">An inactive user cannot sign in and drops out of every person picker.</div>
                </div>
                {activeSwitch(open)}
              </div>
            </section>

            <section className="au-danger">
              <div className="au-danger-title">Danger zone</div>
              <div className="au-danger-row">
                <div className="au-danger-text">
                  <div className="au-danger-name">Reset authenticator</div>
                  <div className="au-danger-desc">
                    {open.totpEnrolled
                      ? 'For a lost or replaced phone. They set up a new one in My Account before they can attach a signature again.'
                      : 'Nothing to reset — this user has not set up an authenticator.'}
                  </div>
                </div>
                <Popconfirm
                  title="Reset this user's authenticator?"
                  description="Use this when they have lost the device. They must set up a new one before they can attach a signature again."
                  onConfirm={() => void resetTotp(open.id)}
                  okText="Reset"
                  okButtonProps={{ danger: true }}
                  disabled={!open.totpEnrolled}
                >
                  <Button icon={<SafetyCertificateOutlined />} disabled={!open.totpEnrolled}>
                    Reset
                  </Button>
                </Popconfirm>
              </div>
              <div className="au-danger-row">
                <div className="au-danger-text">
                  <div className="au-danger-name">Delete user</div>
                  <div className="au-danger-desc">
                    {open.pinned ? PINNED_HELP : 'Only for an account with no history — otherwise turn Active off instead.'}
                  </div>
                </div>
                <Popconfirm
                  disabled={open.pinned}
                  title="Delete this user?"
                  description="Only succeeds if the account has never signed, edited, uploaded or acted in the audit trail, and is not nominated to sign anything."
                  onConfirm={() => void deleteUser(open.id)}
                  okText="Delete"
                  okButtonProps={{ danger: true }}
                >
                  <Button danger icon={<DeleteOutlined />} disabled={open.pinned}>
                    Delete
                  </Button>
                </Popconfirm>
              </div>
            </section>
          </div>
        )}
      </Drawer>
    </div>
  );
}
