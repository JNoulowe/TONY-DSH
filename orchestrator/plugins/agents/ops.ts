// orchestrator/plugins/agents/ops.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE } from './shared'

// Ops has three behavioral modes with different model bindings — the split is
// deliberate. Routine provisioning is high-volume and mechanical; incidents are
// rare, high-consequence, and demand long-horizon coherence; credential
// mutation routes through the Claude-bound handler. Mode selection is driven by
// the loop, not by the agent guessing.
export default defineAgent({
  id: 'ops',
  model: routing.ops_routine, // default; loops override for incident/credential
  modelOverrides: {
    incident: routing.ops_incident, // Sonnet 5 — exempt from eval-driven change
    credential: routing.ops_credential, // Opus — exempt from eval-driven change
  },
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/ops.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'ops@1.0.0',
  },
  tools: {
    allow: [
      'vercel.*',
      'supabase.*',
      'sentry.*',
      'posthog.*',
      'eas.*',
      'railway.*',
      'github.admin.read',
      'github.repo.read',
      'doppler.read',
      'e2b.exec',
      'credential.audit.write', // append-only audit table
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 0.1, perTaskUsd: 0.5 },
  concurrency: { maxParallel: 4, requireDisjointTouches: false },
})
