// orchestrator/plugins/loops/loop-14-ops-provisioning.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('ops_provisioning')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.ops_routine,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Architect resource plan approved',

  states: [
    'INITIATED',
    'RESOURCE_PLAN',
    'CHECK_CAPABILITIES',
    'PROVISION',
    'CONFIGURE',
    'VERIFY',
    'DONE',
  ],

  successCriteria: [
    'All resources provisioned and verified, 100%',
    'No orphaned resources on failure (cleanup on abort)',
    'Credential mutations routed through the Claude handler, 100%',
  ],

  failureModes: [
    'Capability gap in registry (escalate to Loop 22)',
    'Provisioning failure mid-sequence (cleanup provisioned resources, then retry)',
    'Credential mutation outside the Claude handler (hard requirement violation — route through handler)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'resources provisioned vs requested',
    'provision time per resource',
    'verification pass rate',
    'orphaned resource count (should be zero)',
    'credential-handler routing rate (should be 100%)',
  ],
})
