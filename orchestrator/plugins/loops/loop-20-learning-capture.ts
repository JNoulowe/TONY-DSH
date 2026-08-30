// orchestrator/plugins/loops/loop-20-learning-capture.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('learning_capture')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.memory,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Principal message on any surface, flagged as learning (/learn) or classified as insight',

  states: [
    'TRIGGERED',
    'NORMALIZE',
    'CLASSIFY',
    'ENRICH',
    'STAGE',
    'CONFIRM',
    'WRITE_TO_VAULT',
    'HOLD_IN_QUEUE',
  ],

  successCriteria: [
    'Capture-to-acknowledgment under 10s',
    'Classification accepted without correction ≥70%',
    'Zero learnings lost — everything captured reaches the queue, 100%',
    'Principal can capture without leaving their current context',
  ],

  failureModes: [
    'Learning lost before staging (everything must reach the queue — 100% capture)',
    'Classification correction loop (measure correction rate, tune classifier)',
    'Capture latency over 10s (optimize acknowledgment path)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'capture-to-acknowledgment latency',
    'classification correction rate',
    'learnings staged vs lost (loss must be zero)',
    'acceptance vs deferral rate',
  ],
})
