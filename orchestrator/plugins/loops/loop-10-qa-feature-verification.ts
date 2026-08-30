// orchestrator/plugins/loops/loop-10-qa-feature-verification.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('qa_feature_verification')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.qa_feature,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Preview deployed',

  states: [
    'TRIGGERED',
    'SPAWN_DESKTOP',
    'LOAD_CRITERIA',
    'DRIVE_UI',
    'OBSERVE',
    'VERDICT',
    'REPORT',
    'TEARDOWN',
  ],

  successCriteria: [
    'Every PRD criterion has a verdict with evidence, 100%',
    'Verification reflects real user experience — measured by production incidents in verified paths (target: near zero)',
    'Unverifiable criteria reported back to PM rather than silently skipped',
  ],

  failureModes: [
    'Unverifiable criterion (report to PM as a PM defect — never silently skip)',
    'Verdict without evidence (assertion alone is not verification)',
    'Desktop session failure (restart Orgo session, resume remaining criteria)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'verdict pass/fail distribution per criterion',
    'unverifiable criteria count',
    'evidence completeness per verdict',
    'production incidents in verified paths',
    'verification time per feature',
  ],
})
