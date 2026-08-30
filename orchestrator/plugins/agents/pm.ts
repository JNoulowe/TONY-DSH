// orchestrator/plugins/agents/pm.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE, MEMORY_READ } from './shared'

export default defineAgent({
  id: 'pm',
  model: routing.pm,
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/pm.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'pm@1.0.0',
  },
  tools: {
    allow: [
      ...MEMORY_READ,
      'web.search',
      'github.repo.read',
      'posthog.metric.read', // metric definitions only
      'hermes.gateway.send', // Telegram/gateway write
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 0.25, perTaskUsd: 1 },
  concurrency: { maxParallel: 1, requireDisjointTouches: false },
})
