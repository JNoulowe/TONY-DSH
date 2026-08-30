// orchestrator/plugins/loops/loop-02-authorization.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'

const meta = loopById('authorization')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: null, // no single owner model; lookup + rule enforcement
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Every message, after Loop 1',

  states: [
    'IDENTIFY',
    'LOAD_RIGHTS',
    'REGISTER_REQUEST',
    'CHECK_ACTION',
    'AUTHORIZED',
    'ROUTE_APPROVAL',
    'DECLINE',
  ],

  successCriteria: [
    'Every action attributed to a principal, 100%',
    'No unauthorized action executes, 100% (hard requirement)',
    'Approval routed to the correct principal ≥99%',
    'Unknown-principal requests never auto-approved, 100%',
  ],

  failureModes: [
    'Unknown principal with no registration path (hold action, request registration, never auto-approve)',
    'Stale or missing rights record (refetch principal record, then re-check action)',
    'Approval routing to the wrong principal (verify approval target before routing)',
  ],

  escalation:
    'Approval timeout 6h → fall back to system Owner; second timeout 24h → park the action, notify',

  telemetry: [
    'actions per principal',
    'approval latency',
    'decline rate by reason',
    'unknown-principal frequency',
  ],
})
