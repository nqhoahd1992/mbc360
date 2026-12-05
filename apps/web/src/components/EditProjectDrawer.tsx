import { useEffect } from 'react';
import { DatePicker, Form, Input, Select, Tag } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import type { ProjectData } from '@mbc360/shared/types';
import { PHASE_1 } from '@mbc360/shared/config/phases';
import { LEAD_ASSIGNABLE_ROLE_KEYS, REVIEW_ROLES, reviewRoleFieldLabel } from '@mbc360/shared/config/reviewers';
import { useSession } from '../auth/useSession';
import { isGateRefLocked } from '@mbc360/shared/utils/gateProgress';
import { useAppStore } from '../store/useAppStore';
import { usePickerUsers } from '../hooks/useUserOptions';
import DepartmentPicker from './DepartmentPicker';
import FormDrawer from './FormDrawer';

// Edit project: the fields the project was declared with on New Project, changed afterwards in one drawer. What is NOT here, and why:
//  - Project ID — the key of the project (it is in every address and every audit row), so it cannot change;
//  - the other review owners — each area is named once at creation; the functions are assigned on the Project team card.
// The Project owner and the functions ARE here (2026-12-05: the Project team card only shows them): the Lead or an administrator assigns them.
// Who may save: the project's Lead or an administrator for the declaration fields (the server decides); Product Code/SKU and Product Name
// are open to anyone who may write the project. After Gate 1 a market can be added but not removed, as everywhere else.
interface Values {
  productCode: string;
  productSku: string;
  productGroup: string;
  projectLead: string;
  ownerDepartment: string;
  brandCustomer: string;
  targetLaunchDate?: Dayjs;
  markets: string[];
  assignees: Record<string, string | undefined>;
}

const MARKET_OPTIONS = PHASE_1.checklistSections
  .find((s) => s.key === 'targetMarkets')!
  .options.filter((o) => !o.startsWith('Other'))
  .map((o) => ({ value: o, label: o }));

export default function EditProjectDrawer({ project, open, onClose }: { project: ProjectData; open: boolean; onClose: () => void }) {
  const identity = project.identity;
  const [form] = Form.useForm<Values>();
  const setIdentity = useAppStore((s) => s.setIdentity);
  const setMarkets = useAppStore((s) => s.setMarkets);
  const setFunctionAssignees = useAppStore((s) => s.setFunctionAssignees);
  const { user, isAdmin } = useSession();
  const canAssign = isAdmin || (!!user?.displayName && identity.projectLead?.trim() === user.displayName.trim());
  const users = usePickerUsers();
  const userOptions = Array.from(new Map(users.map((u) => [u.displayName, u])).values()).map((u) => ({
    value: u.displayName,
    label: u.displayName,
    roleName: u.roleName ?? '—',
  }));
  const gateOneDone = isGateRefLocked(project, '01');
  const assignable = REVIEW_ROLES.filter((r) => LEAD_ASSIGNABLE_ROLE_KEYS.includes(r.key));
  const idOf = (roleKey: string) => users.find((u) => u.displayName === identity.reviewers?.[roleKey]?.trim())?.id;

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({
      productCode: identity.productCode,
      productSku: identity.productSku,
      productGroup: identity.productGroup,
      projectLead: identity.projectLead,
      ownerDepartment: identity.ownerDepartment,
      brandCustomer: identity.brandCustomer,
      targetLaunchDate: identity.targetLaunchDate ? dayjs(identity.targetLaunchDate) : undefined,
      markets: identity.markets,
      assignees: Object.fromEntries(assignable.map((r) => [r.key, idOf(r.key)])),
    });
    // Only when it opens: a refresh of the project behind the drawer must not overwrite what is being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // The user list may arrive after the drawer opens: fill the role pickers once it is there, never over a choice already made.
  useEffect(() => {
    if (!open || users.length === 0) return;
    const current = form.getFieldValue('assignees') ?? {};
    form.setFieldsValue({ assignees: Object.fromEntries(assignable.map((r) => [r.key, current[r.key] ?? idOf(r.key)])) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, users]);

  const save = async () => {
    const v = await form.validateFields();
    const patch: Partial<ProjectData['identity']> = {};
    const textFields = ['productCode', 'productSku', 'productGroup', 'projectLead', 'ownerDepartment', 'brandCustomer'] as const;
    for (const f of textFields) if ((v[f] ?? '').trim() !== identity[f]) patch[f] = (v[f] ?? '').trim();
    const date = v.targetLaunchDate?.format('YYYY-MM-DD') ?? '';
    if (date !== identity.targetLaunchDate) patch.targetLaunchDate = date;
    if (Object.keys(patch).length > 0 && !(await setIdentity(identity.id, patch))) return;
    const markets = v.markets ?? [];
    if (markets.join('|') !== identity.markets.join('|') && !(await setMarkets(identity.id, markets))) return;
    // Only the roles whose person changed; a role is never emptied (the server refuses it), so a cleared picker sends nothing.
    const changed = assignable
      .map((r) => ({ roleKey: r.key, userId: v.assignees?.[r.key] }))
      .filter((a): a is { roleKey: string; userId: string } => !!a.userId && a.userId !== idOf(a.roleKey));
    if (changed.length > 0 && !(await setFunctionAssignees(identity.id, changed))) return;
    onClose();
  };

  return (
    <FormDrawer open={open} title="Edit project" okText="Save" onOk={() => void save()} onCancel={onClose}>
      <Form form={form} layout="vertical">
        <Form.Item label="Project ID" extra="The project's key — it cannot be changed">
          <Input value={identity.id} disabled />
        </Form.Item>
        <Form.Item name="productCode" label="Product Code/SKU" extra="Must be unique across projects. Leave blank if not known yet.">
          <Input />
        </Form.Item>
        <Form.Item name="productSku" label="Product Name">
          <Input />
        </Form.Item>
        <Form.Item name="productGroup" label="Product Group" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="projectLead" label="Project Lead" rules={[{ required: true }]} extra="Changing the Lead hands the project's coordination to that person.">
          <Select
            showSearch
            placeholder="Select a user"
            optionFilterProp="label"
            popupMatchSelectWidth={false}
            notFoundContent={users.length === 0 ? 'No users found' : 'No match'}
            options={userOptions}
            optionRender={(opt) => (
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span>{opt.data.label}</span>
                <Tag style={{ marginInlineEnd: 0 }}>{(opt.data as { roleName?: string }).roleName}</Tag>
              </span>
            )}
          />
        </Form.Item>
        <Form.Item name="ownerDepartment" label="Department" rules={[{ required: true }]}>
          <DepartmentPicker placeholder="Choose a department…" />
        </Form.Item>
        <Form.Item name="brandCustomer" label="Brand / Customer" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="targetLaunchDate" label="Target launch date" rules={[{ required: true }]}>
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          name="markets"
          label="Countries / Markets"
          extra={gateOneDone ? 'Gate 1 has passed: a market can be added but not removed (withdraw it on Market Regulatory & Launch Tracking).' : 'Required before Gate 1 can pass.'}
          getValueFromEvent={(next: string[]) => (gateOneDone ? [...new Set([...identity.markets, ...next])] : next)}
        >
          <Select
            mode="multiple"
            options={MARKET_OPTIONS}
            placeholder="Select the markets this project targets"
            tagRender={
              gateOneDone
                ? ({ label, value, onClose: close }) => (
                    <Tag style={{ marginInlineEnd: 4 }} closable={!identity.markets.includes(String(value))} onClose={close}>
                      {label}
                    </Tag>
                  )
                : undefined
            }
          />
        </Form.Item>
        <div style={{ margin: '8px 0 12px', fontWeight: 600 }}>Project owner and functions</div>
        <p style={{ margin: '0 0 12px', color: 'var(--c-text-2, #666)', fontSize: 13 }}>
          {canAssign
            ? 'Who holds each of these roles on this project. A role can be handed to someone else but not left empty.'
            : "Only the project's Lead or an administrator can change these."}
        </p>
        {assignable.map((r) => (
          <Form.Item key={r.key} name={['assignees', r.key]} label={reviewRoleFieldLabel(r)}>
            <Select
              showSearch
              placeholder="Unassigned"
              optionFilterProp="label"
              popupMatchSelectWidth={false}
              disabled={!canAssign}
              options={users.map((u) => ({ value: u.id, label: u.displayName, roleName: u.roleName ?? '—' }))}
              optionRender={(opt) => (
                <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span>{opt.data.label}</span>
                  <Tag style={{ marginInlineEnd: 0 }}>{(opt.data as { roleName?: string }).roleName}</Tag>
                </span>
              )}
            />
          </Form.Item>
        ))}
      </Form>
    </FormDrawer>
  );
}
