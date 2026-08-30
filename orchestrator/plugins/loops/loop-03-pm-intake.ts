// orchestrator/plugins/loops/loop-03-pm-intake.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('pm_intake')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.pm,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Resolved intent to create a new project',

  states: [
    'INITIATED',
    'SELECT_ENGAGEMENT_LEVEL',
    'PHASE_1_PROBLEM',
    'STRATEGIC_REFLECTION',
    'AWAITING_RESPONSE',
    'PHASE_2_SCOPE',
    'PHASE_3_CRITERIA',
    'STRATEGIC_DEEP_DIVE',
    'DRAFTING_PRD',
    'PRD_REVIEW',
    'DONE',
  ],

  successCriteria: [
    'Every acceptance criterion is executable — QA can write a test from it without interpretation. Measured: QA-Feature reports zero "cannot verify" criteria',
    'Non-goals explicitly stated',
    'Compliance profile determined, not defaulted',
    'Principal approves within two revision rounds ≥80% of the time',
    'At level 3+, at least one substantive framing challenge raised on ≥60% of projects',
  ],

  failureModes: [
    'Principal disengages mid-intake (park, resume on return)',
    'Circular strategic discussion (hard cap at three rounds, proceed with best understanding, note the unresolved tension in the PRD)',
  ],

  escalation:
    'Principal unresponsive 24h → park, summarize state, notify',

  telemetry: [
    'engagement level distribution',
    'revision rounds per PRD',
    'criteria-executability score from QA',
    'override frequency',
    'time-to-approval',
  ],
})
