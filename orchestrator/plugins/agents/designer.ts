// orchestrator/plugins/agents/designer.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE } from './shared'

export default defineAgent({
  id: 'designer',
  model: routing.designer, // vision-native; Codex is the alternate
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/designer.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'designer@1.0.0',
  },
  tools: {
    allow: [
      'vault.read',
      'vault.propose', // design-language/ proposals — never auto-committed
      'github.repo.read',
      'github.repo.write', // .product/design/ only
      'orgo.desktop.open',
      'vision.input', // raw images, not preprocessed descriptions
      'hermes.gateway.send',
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 0.2, perTaskUsd: 0.5 },
  concurrency: { maxParallel: 1, requireDisjointTouches: false },
})
