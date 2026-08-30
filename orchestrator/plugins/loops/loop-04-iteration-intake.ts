// orchestrator/plugins/loops/loop-04-iteration-intake.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('iteration_intake')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.pm,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Change request against an existing project, context already loaded',

  states: [
    'INITIATED',
    'LOAD_FULL_CONTEXT',
    'CLASSIFY_CHANGE',
    'SCOPE_CHANGE',
    'IMPACT_CHECK',
    'ESCALATE_TO_ARCHITECT',
    'ACCEPTANCE_CRITERIA',
    'SPEC_REVIEW',
    'DONE',
  ],

  successCriteria: [
    'Blast radius correctly identified — measured by whether QA finds regressions outside the declared radius (target: <10% of iterations)',
    'Architectural impacts escalated rather than absorbed, 100%',
    'Change spec references existing ADRs where relevant ≥90%',
    'Substantially cheaper than Loop 3 — target 30% of PM Intake cost',
  ],

  failureModes: [
    'Insufficient context loaded before scoping (reload PRD, ADRs, bug corpus before SCOPE_CHANGE)',
    'Change classification ambiguous (ask principal for intent before scoping)',
    'Blast radius underestimated (flag regression risk areas for QA explicitly)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'change type distribution',
    'blast radius accuracy',
    'architectural escalation rate',
    'cost vs Loop 3',
  ],
})
