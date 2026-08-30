// orchestrator/plugins/loops/loop-01-context-resolution.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'

const meta = loopById('context_resolution')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: null, // no single owner model; rule-based resolution
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Normalized message from Loop 0',

  states: [
    'RESOLVING',
    'RESOLVED',
    'DISAMBIGUATE',
    'ASK',
    'CONTEXT_LOADED',
  ],

  successCriteria: [
    'Correct project identified ≥95% without asking',
    'Zero cross-project contamination — no action ever executes against the wrong project (hard requirement)',
    'Disambiguation offered rather than guessed when confidence <0.8',
    'Context load under 3s',
  ],

  failureModes: [
    'Stale active session pointing at an archived project (detect, offer revival)',
    'Two projects with similar names (always disambiguate)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'resolution method distribution',
    'disambiguation rate',
    'misresolution rate (measured by principal correction within two turns)',
  ],
})
