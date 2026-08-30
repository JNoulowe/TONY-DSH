// orchestrator/plugins/agents/documentation.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE } from './shared'

export default defineAgent({
  id: 'documentation',
  model: routing.documentation,
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/documentation.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'documentation@1.0.0',
  },
  tools: {
    allow: [
      'github.repo.read',
      'github.repo.write', // /docs and README only
      'e2b.exec', // verify documented commands actually run
      'hermes.skill.retrieve',
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 0.05, perTaskUsd: 0.2 },
  concurrency: { maxParallel: 2, requireDisjointTouches: false },
})
