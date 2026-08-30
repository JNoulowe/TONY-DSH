// orchestrator/plugins/agents/architect.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE, MEMORY_READ } from './shared'

export default defineAgent({
  id: 'architect',
  model: routing.architect,
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/architect.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'architect@1.0.0',
  },
  tools: {
    allow: [
      ...MEMORY_READ,
      'github.repo.read',
      'github.repo.write', // .product/ only, enforced by repo scoping
      'web.search',
      'capabilities.read',
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 0.15, perTaskUsd: 0.5 },
  concurrency: { maxParallel: 1, requireDisjointTouches: false },
})
