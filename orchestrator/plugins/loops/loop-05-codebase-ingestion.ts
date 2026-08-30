// orchestrator/plugins/loops/loop-05-codebase-ingestion.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('codebase_ingestion')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.architect,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Project adoption (tier-2) or external repo ingestion (tier-3)',

  states: [
    'INITIATED',
    'CLONE',
    'INVENTORY',
    'STRUCTURE_MAP',
    'CONVENTION_EXTRACT',
    'QUALITY_ASSESS',
    'RISK_REGISTER',
    'INDEX',
    'SUMMARY_REPORT',
    'DONE',
  ],

  successCriteria: [
    'Structure map accurate — verified by Engineer\'s first three tasks in that codebase not requiring re-exploration',
    'Conventions correctly extracted — measured by Reviewer rejection rate on convention grounds in first ten PRs (target <15%)',
    'Risk register identifies at least the issues a competent human reviewer would find in an hour',
    'No credential exposure during external ingestion, 100% (hard requirement)',
    'Index supports semantic retrieval with ≥80% relevance on spot-checked queries',
  ],

  failureModes: [
    'Monorepo too large for full index (index by subproject, prioritize by activity)',
    'Build fails in sandbox (report, proceed with static analysis only)',
    'Obfuscated or generated code (flag as opaque, exclude from convention extraction)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'LOC ingested',
    'index quality score',
    'first-task re-exploration rate',
    'convention rejection rate',
  ],
})
