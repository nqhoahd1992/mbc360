import { Select, Tag } from 'antd';
import { useParams } from 'react-router-dom';
import type { ChangeRecord } from '@mbc360/shared/types';
import { changeLinkProblem, resolveChangeRef, splitChangeRefs, type ChangeLinkPurpose } from '@mbc360/shared/utils/changeLinks';
import { useAppStore } from '../store/useAppStore';
import ReferenceSource from './ReferenceSource';

// Picks a change record of this project from the Change Control log (Round 5 question 11(4)). A register used to hold a typed Change ID, so a typo or
// another project's number satisfied it and nothing checked that it existed. The value stored is the change's own number; an FC- number an older book
// used for the same change still resolves (it is the change's alias).
//
// A value the register already holds that matches no change stays visible and is flagged — "Preserve imported text and flag unresolved legacy
// references rather than discarding them" — never silently cleared. Reads the project from the route, like ClaimSelect.
const NO_CHANGES: ChangeRecord[] = [];

export default function ChangeRefSelect({
  hideSource,
  value,
  onChange,
  disabled,
  purpose = 'reference',
  multiple,
}: {
  // Leave out the "taken from" line under the picker where space is tight (a table cell).
  hideSource?: boolean;
  value?: string;
  onChange: (value: string | undefined) => void;
  disabled?: boolean;
  // What the reference is for: an option that cannot serve it is shown disabled, with the reason (Round 5 question 11(4)).
  purpose?: ChangeLinkPurpose;
  // Round 5 question 38(c): several changes can be linked (one artwork revision may implement several); the value is then "CHG-003, CHG-007" and the
  // first one is the primary record.
  multiple?: boolean;
}) {
  const { projectId } = useParams();
  const changes = useAppStore((s) => s.projects.find((p) => p.identity.id === projectId)?.changes ?? NO_CHANGES);
  const current = multiple ? '' : String(value ?? '').trim();
  const chosen = multiple ? splitChangeRefs(value) : [];
  const resolved = current === '' ? undefined : resolveChangeRef(changes, current);
  const options = [
    ...changes.map((c) => {
      const why = changeLinkProblem(c, purpose);
      return {
        value: c.changeId,
        label: c.trigger ? `${c.changeId} — ${c.trigger}` : c.changeId,
        status: c.status,
        // The one already chosen stays selectable, so an old value can be seen and replaced.
        disabled: !!why && c.changeId !== current,
        title: why,
      };
    }),
    ...(current && !resolved ? [{ value: current, label: current, status: 'not in the Change Control log' }] : []),
    // A typed reference that matches no change stays on the row, visible and flagged, never silently dropped (Round 5 question 38(c)).
    ...chosen.filter((c) => !resolveChangeRef(changes, c)).map((c) => ({ value: c, label: c, status: 'not in the Change Control log' })),
  ];
  const select = (
    <Select
      allowClear
      showSearch
      mode={multiple ? 'multiple' : undefined}
      // The first change picked is the primary one; the tags wrap rather than collapse into a count, so every linked change stays readable.
      tagRender={
        multiple
          ? (tag) => (
              <Tag
                closable={tag.closable}
                onClose={tag.onClose}
                style={{ marginInlineEnd: 4 }}
                color={chosen.indexOf(String(tag.value)) === 0 ? 'processing' : undefined}
                title={chosen.indexOf(String(tag.value)) === 0 ? 'Primary change' : undefined}
              >
                {chosen.indexOf(String(tag.value)) === 0 && chosen.length > 1 ? `Primary · ${tag.value}` : tag.value}
              </Tag>
            )
          : undefined
      }
      disabled={disabled}
      status={(current && !resolved) || chosen.some((c) => !resolveChangeRef(changes, c)) ? 'warning' : undefined}
      placeholder={changes.length > 0 ? 'Link a change' : 'No changes recorded yet'}
      style={{ width: '100%', minWidth: 140 }}
      value={multiple ? chosen : current || undefined}
      options={options}
      optionFilterProp="label"
      onChange={(v?: string | string[]) => onChange(Array.isArray(v) ? (v.length > 0 ? v.join(', ') : undefined) : v)}
      optionRender={(option) => (
        <span>
          {option.data.label}
          {option.data.status && <Tag style={{ marginLeft: 6 }}>{option.data.status}</Tag>}
        </span>
      )}
    />
  );
  return (
    <>
      {select}
      {!hideSource && <ReferenceSource kind="change" />}
    </>
  );
}
