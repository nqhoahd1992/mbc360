import { Card, Descriptions, Select, Tag } from 'antd';
import type { ProjectData } from '@mbc360/shared/types';
import { PHASE_1 } from '@mbc360/shared/config/phases';
import { isGateRefLocked } from '@mbc360/shared/utils/gateProgress';
import { useAppStore } from '../store/useAppStore';
import { useDraft } from '../hooks/useDraft';
import SaveBar from './SaveBar';
import './ProjectIdentificationCard.css';

// The workbook's PROJECT IDENTIFICATION block, transcribed: 10 parameters in two
// column pairs (`A8:C12` Project ID → Brand / Customer, `D8:F12` Date opened →
// Countries / Markets), repeated verbatim on all four phase sheets. Nine of the
// ten are write-once at project creation, so this card is display-only wherever
// `editableMarkets` is not passed — which is every page except Phase 1.
//
// Countries / Markets is the exception since 2026-08-29 (Round 4 question 24):
// it stopped being mandatory at creation and became mandatory before Gate 1
// passes instead, so a project can now exist without it and something has to be
// able to record it. Phase 1 is where that happens, because that is where Gate 1
// evidence is entered and where the "Initial target market and user" blocker
// links to. It freezes with gate 01 like every other gate-1 surface (rule B4).
//
// The Gate 01 opportunity fields (SME Round 3 B1/B2/B3) used to hang off the
// bottom of this card behind an `editable` flag; they moved to
// OpportunityRequestCard on 2026-08-11 — they are not Project Identification
// parameters, and this card appears on 11 pages, so they were showing up on
// pages that have nothing to do with Gate 1.
const MARKET_OPTIONS = PHASE_1.checklistSections
  .find((s) => s.key === 'targetMarkets')!
  .options.filter((o) => !o.startsWith('Other'))
  .map((o) => ({ value: o, label: o }));

export default function ProjectIdentificationCard({
  project,
  editableMarkets,
}: {
  project: ProjectData;
  editableMarkets?: boolean;
}) {
  const identity = project.identity;
  const setMarkets = useAppStore((s) => s.setMarkets);
  const { draft, dirty, update, markSaved, discard } = useDraft(identity.markets);
  // After Gate 1 a market can still be ADDED (F4: a new market gets its own
  // track) but not removed — a market already in the project is withdrawn on
  // Market Regulatory & Launch Tracking instead. The API refuses a removal too.
  const locked = isGateRefLocked(project, '01');
  const editing = !!editableMarkets && !project.identity.archived;

  const save = async () => {
    if (await setMarkets(identity.id, draft)) markSaved();
  };

  return (
    <Card size="small" title="Project Identification" className="pic-card ph-card">
      <Descriptions size="small" column={{ xs: 1, sm: 2, md: 3 }}>
        {/* In the order of the New Project form. Everything here is read; it is changed with Edit project on the Overview. */}
        <Descriptions.Item label="Project ID">{identity.id}</Descriptions.Item>
        <Descriptions.Item label="Product Code/SKU">
          {identity.productCode || <span style={{ color: '#999' }}>Not set yet</span>}
        </Descriptions.Item>
        <Descriptions.Item label="Product Name">
          {identity.productSku || <span style={{ color: '#999' }}>Not set yet</span>}
        </Descriptions.Item>
        <Descriptions.Item label="Product Group">{identity.productGroup}</Descriptions.Item>
        <Descriptions.Item label="Project Lead">{identity.projectLead}</Descriptions.Item>
        <Descriptions.Item label="Department">{identity.ownerDepartment}</Descriptions.Item>
        <Descriptions.Item label="Brand / Customer">{identity.brandCustomer}</Descriptions.Item>
        <Descriptions.Item label="Target Launch">{identity.targetLaunchDate}</Descriptions.Item>
        <Descriptions.Item label="Date Opened">{identity.dateOpened}</Descriptions.Item>
      </Descriptions>
      <div className="pic-markets">
        <div className="pic-markets-label" id="pic-markets-label">
          Countries / Markets{editing && <span className="pic-req"> *</span>}
        </div>
          {editing ? (
            <Select
              mode="multiple"
              style={{ width: '100%' }}
              options={MARKET_OPTIONS}
              // Gate 1 passed: existing markets stay; tags cannot be removed.
              tagRender={
                locked
                  ? ({ label, value, onClose }) => (
                      <Tag
                        style={{ marginInlineEnd: 4 }}
                        closable={!identity.markets.includes(String(value))}
                        onClose={onClose}
                      >
                        {label}
                      </Tag>
                    )
                  : undefined
              }
              value={draft}
              // Required before Gate 1 can pass, so an empty list is flagged here
              // rather than only in the readiness panel.
              status={draft.length === 0 ? 'error' : undefined}
              aria-labelledby="pic-markets-label"
              placeholder="Select the markets this project targets"
              onChange={(v: string[]) =>
                update(() => (locked ? [...new Set([...identity.markets, ...v])] : v))
              }
            />
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {identity.markets.length === 0 && <span style={{ color: '#999' }}>Not recorded yet</span>}
              {identity.markets.map((m) => (
                <Tag key={m} style={{ marginInlineEnd: 0 }}>
                  {m}
                </Tag>
              ))}
            </div>
          )}
        {editing && draft.length === 0 && (
          <div className="pic-markets-error">Add at least one market — required before Gate 1 can pass.</div>
        )}
        {editing && locked && draft.some((m) => !identity.markets.includes(m)) && (
          <div className="pic-markets-error" style={{ color: 'inherit' }}>
            A market added after Gate 1 needs Regulatory's impact assessment before it can be approved for launch. It is recorded on the Gate 10, 11 and 12 tabs, under the market.
          </div>
        )}
      </div>
      {editing && dirty && (
        <div className="pic-footer">
          <SaveBar dirty={dirty} onSave={save} onDiscard={discard} />
        </div>
      )}
    </Card>
  );
}
