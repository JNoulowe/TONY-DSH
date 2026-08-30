// orchestrator/plugins/loops/loop-06-architect-design.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('architect_design')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.architect,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Approved PRD; design phase start',

  states: [
    'INITIATED',
    'LOAD',
    'OPTIONS',
    'ADR_DRAFT',
    'TASK_GRAPH',
    'RESOURCE_PLAN',
    'ESCALATE',
    'RISK_REGISTER',
    'DESIGN_REVIEW',
    'DONE',
  ],

  successCriteria: [
    'Every significant decision has an ADR with real alternatives — not strawmen. Spot-audited.',
    'Task graph touches sets are complete: zero concurrency conflicts during Engineer execution (hard requirement)',
    'Risk register drives QA-Adversarial prioritization: ≥50% of reproduced bugs fall in areas the register flagged',
    'Capability gaps identified before Engineer starts, not during, ≥95%',
  ],

  failureModes: [
    'Strawman alternatives in ADRs (rework until alternatives are genuine)',
    'Incomplete touches sets (Architect defect — Engineer escalates, design revised)',
    'Capability gap missed during planning (escalate to Loop 22 when discovered)',
  ],

  escalation:
    'Capability gap → Loop 22; design rejected twice → Owner review',

  telemetry: [
    'ADRs per project',
    'alternatives per ADR',
    'concurrency conflicts (should be zero)',
    'risk register hit rate',
    'capability gaps caught pre-build vs during',
  ],
})
