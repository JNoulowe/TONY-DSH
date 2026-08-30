// orchestrator/plugins/loops/loop-00-ingestion.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'

const meta = loopById('ingestion')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: null, // no single owner model; modality-specific routing
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Message on Telegram, or any Hermes-gateway surface',

  states: [
    'RECEIVED',
    'CLASSIFY_MODALITY',
    'TRANSCRIBE',
    'CONFIDENCE_GATE',
    'NORMALIZED',
    'CONFIRM',
    'VISION_EXTRACT',
    'CLAUDE_VISION_ESCALATE',
    'PARSE',
    'CHUNK',
    'FETCH',
    'EXTRACT',
    'SPEAKER_ATTRIBUTE',
    'SEGMENT',
    'HANDOFF',
  ],

  successCriteria: [
    'Modality classified correctly ≥99%',
    'Voice transcription confirmed-or-skipped correctly ≥95% (measured against principal EDIT rate)',
    'Document extraction preserves structure — headings, tables, lists — verified by spot-check scoring',
    'No external content ever reaches an agent unwrapped as instruction (100%, hard requirement)',
    'Median latency under 5s for text/voice, under 20s for documents',
  ],

  failureModes: [
    'Transcription API down (retry ×2, then ask for text)',
    'Document parse failure (report format, request alternative)',
    'Vision extraction low-confidence loop',
  ],

  escalation:
    'Three consecutive transcription failures → notify principal, suggest text fallback',

  telemetry: [
    'modality distribution',
    'transcription confidence histogram',
    'EDIT rate',
    'extraction confidence',
    'latency percentiles',
  ],
})
