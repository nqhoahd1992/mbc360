import { useEffect, useRef } from 'react';
import { App, Button, Tooltip, Typography } from 'antd';
import { SaveOutlined, UndoOutlined } from '@ant-design/icons';
import './SaveBar.css';

// A page can carry several tables, each with its own Save bar. Pressing one saves that table only, so the bars that are dirty at this moment are counted here and
// the person is told when saving one leaves others unsaved (the others keep their own "Unsaved changes" mark; this just says it where they pressed).
const dirtyBars = new Set<symbol>();

// Paired with useDraft: appears only while a table/section has unsaved local
// edits, and commits (or discards) them all at once in a single store write.
export default function SaveBar({
  dirty,
  onSave,
  onDiscard,
  // Blocks Save (e.g. a validation error in the draft, like a duplicate raw
  // material) — Discard stays available so the user can still back out.
  // The caller is expected to also surface `disabledReason` as a visible
  // Alert near the table; this tooltip is a secondary hint, not the primary
  // explanation.
  disabled,
  disabledReason,
  // Set while an async save is in flight: the button shows a spinner and
  // stops accepting a second click.
  loading,
}: {
  dirty: boolean;
  onSave: () => void;
  onDiscard: () => void;
  disabled?: boolean;
  disabledReason?: string;
  loading?: boolean;
}) {
  const { message } = App.useApp();
  const id = useRef(Symbol('save-bar'));
  useEffect(() => {
    const mine = id.current;
    if (dirty) dirtyBars.add(mine);
    else dirtyBars.delete(mine);
    return () => {
      dirtyBars.delete(mine);
    };
  }, [dirty]);
  const save = () => {
    const others = dirtyBars.size - 1;
    void Promise.resolve(onSave()).then(() => {
      if (others > 0) message.warning(`${others} other table${others === 1 ? '' : 's'} on this page ${others === 1 ? 'still has' : 'still have'} unsaved changes — each has its own Save.`);
    });
  };
  if (!dirty) return null;
  return (
    <div className="save-bar">
      <Typography.Text type="warning" className="save-bar-note" style={{ fontSize: 12 }}>
        Unsaved changes
      </Typography.Text>
      <Button size="small" icon={<UndoOutlined />} onClick={onDiscard} disabled={loading}>
        Discard
      </Button>
      {/* A disabled antd Button's root DOM node is a genuine `disabled`
          <button>, which doesn't fire the hover events Tooltip listens for —
          wrapping in a plain <span> gives it a non-disabled hover target
          (the standard antd workaround; see Tooltip's own FAQ). */}
      <Tooltip title={disabled ? disabledReason : undefined}>
        <span>
          <Button
            size="small"
            type="primary"
            icon={<SaveOutlined />}
            onClick={save}
            disabled={disabled}
            loading={loading}
          >
            Save
          </Button>
        </span>
      </Tooltip>
    </div>
  );
}
