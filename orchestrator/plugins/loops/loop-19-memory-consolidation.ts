// orchestrator/plugins/loops/loop-19-memory-consolidation.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('memory_consolidation')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.memory,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Nightly cron | significant event',

  states: [
    'TRIGGERED',
    'INGEST_STREAMS',
    'CLASSIFY',
    'SYNTHESIZE',
    'PRUNE',
  ],

  successCriteria: [
    'Skills actually get retrieved and used — measured by retrieval rate and by token reduction on tasks where a skill applied',
    'Tuning proposals carry measurement, never intuition, 100%',
    'Vault proposals accepted by principal ≥50% (below that, Memory is proposing noise)',
    'No auto-commits to vault, 100%',
  ],

  failureModes: [
    'Proposals without measurement (rejected — tuning proposals must carry measurement)',
    'Vault proposal noise (acceptance below 50% — tighten synthesis)',
    'Auto-commit to vault (hard requirement — proposals only, principal approval required)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'skills created',
    'skills retrieved',
    'skill hit rate',
    'patterns identified',
    'proposals made vs accepted',
    'storage growth',
  ],
})
