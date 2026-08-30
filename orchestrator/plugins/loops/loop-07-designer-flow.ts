// orchestrator/plugins/loops/loop-07-designer-flow.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('designer_flow')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.designer,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Approved architecture; design direction needed',

  states: [
    'INITIATED',
    'GATHER_DIRECTION',
    'TOKEN_PROPOSAL',
    'RENDER_PREVIEW',
    'TOKEN_APPROVAL',
    'FLOW_MAPS',
    'COMPONENT_SPECS',
    'DONE',
  ],

  successCriteria: [
    'Token approval within three rounds ≥85%',
    'Every critical path has error, empty, and loading states specified — 100%, this is where UX quality actually lives',
    'Accessibility requirements specified per flow, not deferred to QA — 100%',
    'Compliance with vault design language when it has an opinion ≥90%',
  ],

  failureModes: [
    'Token approval exceeding three rounds (park for principal direction)',
    'Missing error/empty/loading states on critical paths (QA findings trace back to unspecified states)',
    'Design language conflict with vault opinion (escalate for override decision)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'approval rounds',
    'state-coverage completeness',
    'a11y findings that trace to unspecified requirements (should be near zero)',
  ],
})
