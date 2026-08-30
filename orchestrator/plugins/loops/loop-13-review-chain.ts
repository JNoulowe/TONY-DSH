// orchestrator/plugins/loops/loop-13-review-chain.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'

const meta = loopById('review_chain')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  // fan-out across reviewer/security/compliance
  model: null,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'PR opened',

  states: [
    'TRIGGERED',
    'PARALLEL_FANOUT',
    'COLLECT_VERDICTS',
    'APPROVED',
    'CHANGES_REQUESTED',
  ],

  successCriteria: [
    'All three reviews run in parallel, wall-clock under 5 min',
    'Veto reasons are specific and actionable — measured by Engineer\'s fix succeeding first attempt ≥80%',
    'Zero approved PRs later found to have a defect any reviewer should have caught (tracked retrospectively)',
  ],

  failureModes: [
    'Vague veto reason (return to reviewer for specific, actionable feedback)',
    'Review-cycle deadlock (max 3 cycles, then escalate)',
    'Reviewer blind spot (retrospective tracking of approved PRs with later defects)',
  ],

  escalation:
    'Max 3 review cycles → escalate to Owner',

  telemetry: [
    'parallel wall-clock time',
    'veto rate by agent (reviewer/security/compliance)',
    'Engineer first-attempt fix rate after veto',
    'retrospective defect rate on approved PRs',
  ],
})
