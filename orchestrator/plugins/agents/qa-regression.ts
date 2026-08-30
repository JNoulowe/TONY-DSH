// orchestrator/plugins/agents/qa-regression.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE } from './shared'

export default defineAgent({
  id: 'qa_regression',
  model: routing.qa_regression,
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/qa-regression.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'qa-regression@1.0.0',
  },
  tools: {
    allow: [
      'e2b.*',
      'playwright.*',
      'github.repo.read',
      'github.repo.write', // test files only
      'supabase.bugs.read',
      'supabase.bugs.write',
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 0.05, perTaskUsd: 0.2 },
  concurrency: { maxParallel: 4, requireDisjointTouches: true },
})
