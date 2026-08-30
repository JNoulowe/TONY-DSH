// orchestrator/plugins/agents/memory.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE } from './shared'

export default defineAgent({
  id: 'memory',
  model: routing.memory,
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/memory.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'memory@1.0.0',
  },
  tools: {
    allow: [
      'supabase.*', // all tables: structured state, patterns, telemetry
      'hermes.skill.read',
      'hermes.skill.write',
      'vault.read',
      'vault.propose', // vault proposals — never auto-committed
      'eval.results.read',
      'hermes.gateway.send',
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 0.05, perTaskUsd: 0.2 },
  concurrency: { maxParallel: 1, requireDisjointTouches: false },
})
