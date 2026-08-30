// orchestrator/plugins/agents/security.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE } from './shared'

export default defineAgent({
  id: 'security',
  model: routing.security,
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/security.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'security@1.0.0',
  },
  tools: {
    allow: [
      'github.repo.read',
      'e2b.exec', // scanning: static analysis, dependency advisories
      'deps.advisory.read',
      'hermes.skill.retrieve', // vulnerability patterns from memory
      'hermes.skill.write',
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 0.15, perTaskUsd: 0.5 },
  concurrency: { maxParallel: 3, requireDisjointTouches: false }, // parallel with Reviewer/Compliance
})
