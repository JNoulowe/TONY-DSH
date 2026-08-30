// orchestrator/plugins/loops/loop-11-qa-adversarial.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('qa_adversarial')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.qa_adversarial,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'After feature verification passes',

  states: [
    'TRIGGERED',
    'SPAWN_DESKTOP',
    'LOAD_CONTEXT',
    'PRIORITIZE_TAXONOMY',
    'EXPLORATION_PASSES',
    'CANDIDATE_FINDINGS',
    'HANDOFF',
    'TEARDOWN',
  ],

  successCriteria: [
    'Finds real bugs — measured as reproduced findings per feature, tracked over time',
    '≥50% of reproduced findings fall within risk-register areas',
    'False-positive rate after reproduction gating <5%',
    'Novel attack patterns written to memory',
  ],

  failureModes: [
    'Plausible-sounding false positives (gated by Loop 12 reproduction; feed back to adversarial tuning)',
    'Over-anchoring on the risk register (probe beyond flagged areas)',
    'Exploration wandering without findings (tighten scoping from risk register and PRD)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'reproduced findings per feature',
    'false-positive rate after reproduction gating',
    'risk register hit rate',
    'novel attack patterns written to memory',
    'cost per confirmed bug',
  ],
})
