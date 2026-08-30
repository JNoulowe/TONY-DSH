// orchestrator/plugins/loops/loop-21-evaluation.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('evaluation')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.eval_judge,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Every loop completion',

  states: [
    'TRIGGERED',
    'LOAD_RUBRIC',
    'SCORE',
    'RECORD',
    'AGGREGATE',
    'DETECT',
    'ALERT',
    'TUNING_INVESTIGATION',
    'FEED',
  ],

  successCriteria: [
    'Every loop completion scored, 100%',
    'Scores correlate with real outcomes — validated periodically by comparing eval scores against production incidents and principal satisfaction',
    'Regressions detected within 10 runs',
    'Every tuning change measured against the same rubric pre and post',
  ],

  failureModes: [
    'Rubric ossification (criteria stop reflecting what matters — quarterly review)',
    'Judge drift (track judge-human agreement)',
    'Metric gaming (escaped-defect backstop plus score-outcome correlation)',
    'Regression missed within 10 runs',
  ],

  escalation:
    'Significant regression → alert + tuning investigation; tuning proposals → principal approval',

  telemetry: [
    'score per loop per run',
    'rolling-window aggregates (10/50/200-run)',
    'regression and drift alerts',
    'judge-human agreement',
    'score-outcome correlation',
  ],
})
