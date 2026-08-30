// orchestrator/plugins/agents/reviewer.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE } from './shared'

export default defineAgent({
  id: 'reviewer',
  model: routing.reviewer,
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/reviewer.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'reviewer@1.0.0',
  },
  tools: {
    allow: [
      'github.repo.read',
      'github.pr.comment',
      'github.pr.review', // review status, veto
      'e2b.exec', // verify claims by running code
      'hermes.skill.retrieve',
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 0.15, perTaskUsd: 0.5 },
  concurrency: { maxParallel: 3, requireDisjointTouches: false }, // parallel with Security/Compliance
})
