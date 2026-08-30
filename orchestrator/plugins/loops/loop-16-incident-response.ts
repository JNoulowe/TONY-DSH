// orchestrator/plugins/loops/loop-16-incident-response.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('incident_response')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.ops_incident,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Sentry threshold | PostHog anomaly | principal report | health check fail',

  states: [
    'TRIGGERED',
    'ASSESS',
    'STABILIZE',
    'NOTIFY',
    'DIAGNOSE',
    'FIX',
    'POSTMORTEM',
    'RESOLVED',
  ],

  successCriteria: [
    'Stabilize before diagnose, 100% — no debugging a burning system',
    'Principal notified within 5 min of detection',
    'Every incident produces a postmortem and a regression test, 100%',
    'No hotfix bypasses review (hard requirement — this is where autonomous systems cause disasters)',
  ],

  failureModes: [
    'Diagnosis before stabilization (violates stabilize-first rule — halt and stabilize)',
    'Hotfix bypass of the review chain (hard requirement — route fix through the normal pipeline)',
    'Incomplete postmortem (every incident must produce a regression test)',
  ],

  escalation:
    'Cost ceiling $2 escalates with Owner approval; hotfix-bypass attempts escalate immediately',

  telemetry: [
    'time to stabilization',
    'time to principal notification',
    'postmortem completion rate',
    'regression test coverage per incident',
    'incident cost',
  ],
})
