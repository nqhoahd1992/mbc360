import { Empty } from 'antd';
import { useParams } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { claimEvidenceTraceability, evidencePlanProspective, evidenceTestProtocol, evidenceTransferability } from '@mbc360/shared/config/registers';
import { composeReviewOwner } from '@mbc360/shared/config/reviewers';
import { isGateRefLocked } from '@mbc360/shared/utils/gateProgress';
import { registerClosureGateIds, registerReviewSpec } from '@mbc360/shared/utils/registerClosures';
import ClosingLayout from '../components/ClosingLayout';
import DynamicTable from '../components/DynamicTable';
import EvidenceRulesLink from '../components/EvidenceRulesLink';
import NpdFrontEndSteps from '../components/NpdFrontEndSteps';
import RegisterClosurePanel from '../components/RegisterClosurePanel';
import { CompositePageHeader } from '../components/RegisterPageHeader';

// NPD Front-End Roadmap Step 4 (v2 workbook, 2026-07-24). The prospective plan
// must be agreed BEFORE formula lock (Mandatory hard-block at SG05); the
// detailed test protocol is completed once a prototype exists (Mandatory at
// SG08). Claim -> Evidence traceability is Supporting-tier only (see
// gateReadiness.ts — hard-enforcing "no claim without a Supported Claim ID"
// on artwork/HCP/sales material would mean touching the existing Published
// Info / SKU_Claims_PIF workflow, out of scope here).
export default function EvidenceClaimSupport() {
  const { projectId } = useParams();
  const project = useAppStore((s) => s.projects.find((p) => p.identity.id === projectId));
  const setRegisterRowsBulk = useAppStore((s) => s.setRegisterRowsBulk);

  if (!project) return <Empty description="Project not found" />;
  const id = project.identity.id;
  const reviewOwnerText = evidencePlanProspective.reviewOwner
    ? composeReviewOwner(evidencePlanProspective.reviewOwner, project.identity.reviewers)
    : undefined;
  const lockedPlan = isGateRefLocked(project, evidencePlanProspective.gate);
  const lockedProtocol = isGateRefLocked(project, evidenceTestProtocol.gate);
  const lockedClaims = isGateRefLocked(project, claimEvidenceTraceability.gate);
  const lockedTransfer = isGateRefLocked(project, evidenceTransferability.gate);

  return (
    <div className="concept">
      <CompositePageHeader
        project={project}
        title="Evidence Plan & Claim Support"
        description={<>Plan the proof BEFORE the formula is locked, then trace every claim to it. Defining pass/fail before results prevents outcome-shopping. <strong>Question it answers:</strong> Does the finished product deliver, and is every claim substantiated?</>}
        note={{
          title: "Prospective plan required before formula lock",
          text: (
            <>
              <strong>Step 4 of 4</strong> — sign-off gate SG05 / SG08 · Owner: R&amp;I / Quality. Formula work is held until Steps 1–3 are signed off.
              <NpdFrontEndSteps projectId={id} current={4} />
              <strong>Minimum output:</strong> Prospective evidence plan (endpoint, comparator, method, minimum acceptable result, failure definition) BEFORE formula lock; detailed protocol AFTER prototype; then final formula + tests that substantiate each claim.
              <br />
              <strong>Note:</strong> Feeds Formula BOM and efficacy/study sheets.
              <br />
              <strong>Evidence must be graded and searched to the corporate standard:</strong> <EvidenceRulesLink projectId={id} />
            </>
          ),
        }}
        reviewOwnerText={reviewOwnerText}
      />

      <ClosingLayout>

      {/* Each table is closed at its OWN gate(s), so each has its own closing block directly under it (SW-36). */}
      <nav aria-label="Tables on this page" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', marginBottom: 12, fontSize: 13 }}>
        <span style={{ color: 'var(--text-secondary, #666)' }}>On this page:</span>
        {[evidencePlanProspective, evidenceTestProtocol, claimEvidenceTraceability, evidenceTransferability].map((c) => (
          <a
            key={c.key}
            href={`#${c.key}`}
            onClick={(e) => {
              e.preventDefault();
              document.getElementById(`evidence-table-${c.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            {c.title}
          </a>
        ))}
      </nav>
      {[
        { config: evidencePlanProspective, readOnly: lockedPlan },
        { config: evidenceTestProtocol, readOnly: lockedProtocol },
        { config: claimEvidenceTraceability, readOnly: lockedClaims },
        { config: evidenceTransferability, readOnly: lockedTransfer },
      ].map(({ config, readOnly }) => {
        const spec = registerReviewSpec(config);
        return (
          <div key={config.key} id={`evidence-table-${config.key}`}>
            <DynamicTable
              config={config}
              rows={project.registers[config.key] ?? []}
              onSave={(rows) => setRegisterRowsBulk(id, config.key, rows)}
              readOnly={readOnly}
            />
            {registerClosureGateIds(config).length > 0 && spec && (
              <RegisterClosurePanel
                projectId={id}
                registerKey={config.key}
                spec={spec}
                reviewers={project.identity.reviewers}
                closures={project.registerClosures}
              />
            )}
          </div>
        );
      })}
      </ClosingLayout>
    </div>
  );
}
