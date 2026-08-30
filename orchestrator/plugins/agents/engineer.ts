// orchestrator/plugins/agents/engineer.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE } from './shared'

export default defineAgent({
  id: 'engineer',
  model: routing.engineer,
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/engineer.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'engineer@4.2.0', // bumped on every tuning change
  },
  tools: {
    allow: [
      'e2b.*',
      'github.repo.read',
      'github.repo.write',
      'github.pr.create',
      'github.pr.comment',
      'supabase.migration.apply',
      'supabase.query',
      'vercel.deploy.preview',
      'hermes.skill.retrieve',
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 2, perTaskUsd: 8 },
  concurrency: { maxParallel: 4, requireDisjointTouches: true },
})
