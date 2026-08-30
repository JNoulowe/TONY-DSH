// orchestrator/plugins/agents/routing.ts
export const MODELS = {
  V4_PRO: { provider: 'deepseek', model: 'deepseek-v4-pro', effort: 'max' },
  V4_FLASH: { provider: 'deepseek', model: 'deepseek-v4-flash' },
  V4_VISION: { provider: 'deepseek', model: 'deepseek-v4-flash-vision-exp' },
  SONNET_5: { provider: 'anthropic', model: 'claude-sonnet-5' },
  OPUS: { provider: 'anthropic', model: 'claude-opus-5' },
  CODEX: { provider: 'openai', model: 'codex-latest' },
} as const

export const routing = {
  pm: MODELS.V4_PRO,
  architect: MODELS.V4_PRO,
  engineer: MODELS.V4_PRO,
  reviewer: MODELS.V4_PRO,
  security: MODELS.V4_PRO,
  compliance: MODELS.V4_PRO,
  designer: MODELS.SONNET_5, // vision-native; Codex is the alternate
  qa_feature: MODELS.V4_VISION,
  qa_adversarial: MODELS.V4_VISION,
  qa_regression: MODELS.V4_FLASH,
  documentation: MODELS.V4_FLASH,
  memory: MODELS.V4_FLASH,
  eval_judge: MODELS.V4_FLASH,
  ops_routine: MODELS.V4_FLASH,
  ops_incident: MODELS.SONNET_5, // exempt from eval-driven change
  ops_credential: MODELS.OPUS, // exempt from eval-driven change
  vision_preprocess: MODELS.V4_VISION,
  vision_preprocess_escalate: MODELS.SONNET_5,
} as const

// Hard override: any Tier 1 tool call routes to Claude regardless of caller.
// Enforced at the tool layer, not by agent discipline.
export const CREDENTIAL_HANDLER = MODELS.OPUS

// Exempt from quarterly model re-evaluation — economics-of-failure, not capability
export const ROUTING_EXEMPT = ['ops_incident', 'ops_credential'] as const
