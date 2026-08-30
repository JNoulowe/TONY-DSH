// orchestrator/plugins/agents/qa-adversarial.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'
import { UNIVERSAL_DENY, ALL_MEMORY_STREAMS, MEMORY_MAX_TOKEN_SHARE } from './shared'

export default defineAgent({
  id: 'qa_adversarial',
  model: routing.qa_adversarial, // vision-capable
  prompt: {
    preamble: '../../prompts/universal-preamble.md',
    core: '../../prompts/agents/qa-adversarial.md',
    platform: ctx => `../../prompts/platforms/${ctx.project.platform}.md`,
    rulepacks: ctx => ctx.project.compliance_profile.map(p => `../../prompts/rulepacks/${p}.md`),
    version: 'qa-adversarial@1.0.0',
  },
  tools: {
    allow: [
      'orgo.desktop.open',
      'vision.input',
      'supabase.query', // database read
      'network.inspect',
      'sentry.query.read',
      'supabase.bugs.read',
      'supabase.bugs.write',
      'hermes.skill.retrieve', // attack patterns from memory
      'hermes.skill.write', // novel attack patterns → memory
    ],
    deny: [...UNIVERSAL_DENY],
  },
  memory: { streams: [...ALL_MEMORY_STREAMS], maxTokenShare: MEMORY_MAX_TOKEN_SHARE },
  budget: { perCallUsd: 0.2, perTaskUsd: 1.0 },
  concurrency: { maxParallel: 2, requireDisjointTouches: false },
})
