// Scenario table for the readiness triggers, run on a ProjectData built THROUGH THE REAL MAPPER (apps/api/scripts/lib/mapped-project.ts),
// so the fixtures have the shape the server really produces. Each row is a set of facts and the state the SME's rule says the trigger must
// be in. It is the executable form of the answer, not a copy of the implementation. Run: npm run verify:trigger-scenarios
// (the rules are read from packages/shared/dist: run `npm run build -w @mbc360/shared` first after editing them).
import { evaluateTrigger } from '@mbc360/shared/utils/gateProgress';
import type { ReadinessTrigger } from '@mbc360/shared/config/gateReadiness';
import { mappedProject, type MappedProjectOptions } from './lib/mapped-project';

interface Scenario {
  trigger: ReadinessTrigger;
  name: string;
  facts: MappedProjectOptions;
  expect: 'applies' | 'doesNotApply' | 'notAssessed';
}

// Round 5 question 7(b): "A formula change classified Major also counts as a major reformulation for the Gate 9 scale-up trigger."
// The first version (F1.0) is not a change, a Minor change is not Major, and a Major change keeps counting after a later Minor one.
const SCALE_UP: Scenario[] = [
  { trigger: 'scaleUpRiskIdentified', name: 'only the first version F1.0 exists: nothing has been changed', facts: { versions: [{ version: 'F1.0' }] }, expect: 'notAssessed' },
  { trigger: 'scaleUpRiskIdentified', name: 'the CURRENT version is a Major change (F1.0 -> F2.0 Major)', facts: { versions: [{ version: 'F1.0' }, { version: 'F2.0', revises: 'F1.0', changeType: 'Major' }] }, expect: 'applies' },
  { trigger: 'scaleUpRiskIdentified', name: 'the current version is only a Minor change (F1.0 -> F1.1 Minor)', facts: { versions: [{ version: 'F1.0' }, { version: 'F1.1', revises: 'F1.0', changeType: 'Minor' }] }, expect: 'notAssessed' },
  { trigger: 'scaleUpRiskIdentified', name: 'an EARLIER Major change still counts after a later Minor one (F2.0 Major, then F2.1 Minor)', facts: { versions: [{ version: 'F1.0' }, { version: 'F2.0', revises: 'F1.0', changeType: 'Major' }, { version: 'F2.1', revises: 'F2.0', changeType: 'Minor' }] }, expect: 'applies' },
];

const SCENARIOS: Scenario[] = [...SCALE_UP];

let bad = 0;
for (const s of SCENARIOS) {
  const got = evaluateTrigger(mappedProject(s.facts), s.trigger);
  const ok = got === s.expect;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${s.trigger}: ${s.name}${ok ? '' : `   expected ${s.expect}, got ${got}`}`);
  if (!ok) bad++;
}
console.log(bad === 0 ? `\nAll ${SCENARIOS.length} scenarios pass.` : `\n${bad} of ${SCENARIOS.length} scenario(s) FAILED.`);
process.exit(bad === 0 ? 0 : 1);
