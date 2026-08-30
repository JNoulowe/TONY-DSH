// orchestrator/plugins/loops/loop-15-deploy.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('deploy')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.ops_routine,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'All gates cleared (QA, review, compliance)',

  states: [
    'TRIGGERED',
    'PRE_DEPLOY_CHECK',
    'DEPLOY',
    'SMOKE_TEST',
    'MONITOR_WINDOW',
    'DEPLOYED',
    'ROLLBACK',
    'NOTIFY',
  ],

  successCriteria: [
    'Rollback within 2 min of smoke failure, 100%',
    'No deploy proceeds with failing gates, 100%',
    'Multi-platform failures are independent, 100%',
    'Smoke tests cover every critical path',
  ],

  failureModes: [
    'Smoke test failure (rollback within 2 min, report)',
    'Degraded monitor window (rollback, report)',
    'Failing pre-deploy gates (block deploy until resolved)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'smoke pass rate',
    'rollback frequency',
    'rollback latency',
    'deploy duration per platform',
    'monitor-window incident rate',
  ],
})
