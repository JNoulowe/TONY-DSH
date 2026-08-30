// orchestrator/plugins/loops/loop-18-documentation.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('documentation')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.documentation,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Feature merged | scheduled drift check',

  states: [
    'TRIGGERED',
    'DIFF_ANALYSIS',
    'IDENTIFY_AFFECTED_DOCS',
    'UPDATE',
    'VERIFY',
    'COMMIT',
  ],

  successCriteria: [
    'Documented commands execute successfully, 100% (verified, not assumed)',
    'Doc drift detected within one week',
    'Changelog entries for every user-visible change',
  ],

  failureModes: [
    'Documented command fails to execute (fix doc or fix command — verify in sandbox)',
    'Drift undetected past one week (scheduled drift check missed)',
    'Changelog missing user-visible changes',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'documented command verification pass rate',
    'doc drift detection latency',
    'changelog completeness',
    'docs updated per feature',
  ],
})
