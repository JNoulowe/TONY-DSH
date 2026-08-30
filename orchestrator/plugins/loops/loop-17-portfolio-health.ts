// orchestrator/plugins/loops/loop-17-portfolio-health.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('portfolio_health')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.ops_routine,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Scheduled weekly (cron)',

  states: [
    'TRIGGERED',
    'ENUMERATE_PROJECTS',
    'ASSESS',
    'AGGREGATE',
    'PRIORITIZE',
    'REPORT',
    'AUTO_REMEDIATE',
  ],

  successCriteria: [
    'Every project assessed weekly, 100%',
    'CVEs surfaced within 7 days of publication',
    'Auto-remediation never breaks a build (verified by full regression before merge)',
    'Stale projects flagged before context degrades past recovery',
  ],

  failureModes: [
    'Auto-remediation breaking a build (full regression gate before merge)',
    'CVE surfacing beyond 7 days (missed 7-day requirement)',
    'Project assessment skipped (100% weekly coverage requirement)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'projects assessed per sweep',
    'CVEs surfaced and time-to-surfacing',
    'auto-remediation success rate',
    'doc drift count',
    'cost trend per project',
  ],
})
