// orchestrator/plugins/loops/loop-12-reproduction-synthesis.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('reproduction_synthesis')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.qa_adversarial,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Candidate finding from adversarial exploration (Loop 11)',

  states: [
    'RECEIVED',
    'SYNTHESIZE_SCRIPT',
    'RUN',
    'CONFIRMED_BUG',
    'FLAKY_FINDING',
    'REJECTED',
  ],

  successCriteria: [
    'Every confirmed bug has a deterministic repro, 100%',
    'Confirmed bugs enter the permanent suite, 100%',
    'False-positive rate feeds adversarial prompt tuning',
  ],

  failureModes: [
    'Non-deterministic repro script (revise script until deterministic)',
    'Environment contamination (run in a clean environment each time)',
    'Repeated flaky findings (log as hypothesis, flag possible race condition, re-test next cycle)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'confirmation distribution (3/3, 1-2/3, 0/3)',
    'time to reproduction',
    'false-positive rate fed to adversarial tuning',
    'regression suite additions per confirmed bug',
  ],
})
