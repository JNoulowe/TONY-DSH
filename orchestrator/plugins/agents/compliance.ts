// orchestrator/plugins/agents/compliance.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE } from './shared'

export default defineAgent({
  id: 'compliance',
  model: routing.compliance,
  // Active only when the project's compliance profile is non-empty.
  enabled: ctx => (ctx.project.compliance_profile?.length ?? 0) > 0,
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/compliance.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'compliance@1.0.0',
  },
  tools: {
    allow: [
      'github.repo.read',
      'github.repo.write', // compliance specs + test definitions only
      'hermes.skill.retrieve',
      'vault.read',
      'web.search', // current regulation
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 0.15, perTaskUsd: 0.5 },
  concurrency: { maxParallel: 3, requireDisjointTouches: false }, // parallel with Reviewer/Security
})
