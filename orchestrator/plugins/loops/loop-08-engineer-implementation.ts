// orchestrator/plugins/loops/loop-08-engineer-implementation.ts
//
// CANONICAL TEMPLATE. All loop files follow this exact `defineLoop` shape.
// dsh plugin contracts are v0.1 and this shape is illustrative (see
// docs/07-CONFIGS.md → Known-uncertain). Loop identity fields come from
// registry.ts so IDs stay consistent with rubrics and telemetry.

import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('engineer_implementation')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.engineer,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'PRD + ADR + task graph approved; design tokens committed',

  states: [
    'INITIATED',
    'LOAD', // task graph, design tokens, conventions, relevant skills from Hermes
    'SHARED_BOOTSTRAP', // sequential: schema, shared types, contracts, auth config
    'PARALLEL_EXECUTION', // fan-out ≤4 on disjoint touches sets; each: IMPLEMENT → SELF_TEST → COMMIT
    'INTEGRATION', // sequential: cross-cutting wiring, shared type reconciliation
    'PREVIEW_DEPLOY',
    'HANDOFF_TO_QUALITY',
  ],

  successCriteria: [
    'Zero concurrency conflicts (enforced by touches; violation is an Architect defect)',
    'Preview deploy succeeds first attempt ≥90%',
    'Self-tests pass before handoff, 100%',
    'No secrets committed, 100% (hard requirement, pre-commit hook + Security scan)',
    'Conventions respected in adopted codebases — Reviewer convention rejections <15%',
  ],

  failureModes: [
    'Task blocked by unclear spec (escalate to PM/Architect, continue other tasks)',
    'Dependency conflict (resolve or escalate)',
    'Build failure loop (three attempts, then escalate with diagnosis)',
  ],

  escalation:
    'Architect for design inadequacy; PM for spec ambiguity; Owner after three failed build attempts',

  telemetry: [
    'tasks per feature',
    'parallel efficiency',
    'first-attempt deploy rate',
    'escalation rate by cause',
    'cost per task',
    'cache hit rate',
  ],
})
