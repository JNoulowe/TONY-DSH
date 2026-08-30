// orchestrator/plugins/agents/qa-feature.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE } from './shared'

export default defineAgent({
  id: 'qa_feature',
  model: routing.qa_feature, // vision-capable
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/qa-feature.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'qa-feature@1.0.0',
  },
  tools: {
    allow: [
      'orgo.desktop.open',
      'vision.input',
      'supabase.query', // database read on the project's Supabase
      'sentry.query.read',
      'posthog.query.read',
      'github.repo.read',
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 0.15, perTaskUsd: 0.5 },
  concurrency: { maxParallel: 2, requireDisjointTouches: false },
})
