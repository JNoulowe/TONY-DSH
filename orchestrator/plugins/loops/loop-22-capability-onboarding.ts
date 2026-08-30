// orchestrator/plugins/loops/loop-22-capability-onboarding.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('capability_onboarding')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.ops_routine,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Capability gap detected',

  states: [
    'TRIGGERED',
    'CLASSIFY',
    'CHECK_REGISTRY',
    'ESCALATE_TO_PRINCIPAL',
    'GUIDED_SETUP',
    'VERIFY',
    'REGISTER',
    'RESUME_BLOCKED_WORK',
  ],

  successCriteria: [
    'Gaps detected before Engineer blocks ≥95%',
    'Guided setup completes without the principal consulting external docs ≥80%',
    'Verification confirms real functionality, not just credential presence',
  ],

  failureModes: [
    'Gap detected only after Engineer blocks (tighten gap detection during Architect resource planning)',
    'Guided setup requires external docs (improve step-by-step guidance)',
    'Verification checks credentials only (test a real call through Composio/MCP)',
  ],

  escalation:
    'Capability request escalated to principal with cost estimate and setup URL; principal completes OAuth/keys',

  telemetry: [
    'gaps detected pre-block vs during',
    'guided setup completion rate without external docs',
    'verification pass rate (real functionality)',
    'time from gap detection to registration',
  ],
})
