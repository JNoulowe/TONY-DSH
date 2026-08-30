// orchestrator/plugins/tools/mcp-servers.ts
export const mcpServers = {
  github: { url: 'composio://github', tier: 2, auth: 'composio' },
  vercel: { url: 'composio://vercel', tier: 2, auth: 'composio' },
  supabase: { url: 'composio://supabase', tier: 2, auth: 'composio' },
  sentry: { url: 'composio://sentry', tier: 3, auth: 'composio' },
  posthog: { url: 'composio://posthog', tier: 3, auth: 'composio' },
  eas: { url: 'composio://eas', tier: 2, auth: 'composio' },
  doppler: { url: 'mcp://doppler', tier: 1, auth: 'key' },
  dns: { url: 'mcp://cloudflare', tier: 1, auth: 'key' },
  billing: { url: 'mcp://billing', tier: 1, auth: 'key' },
  e2b: { url: 'mcp://e2b', tier: 3, auth: 'key' },
  orgo: { url: 'mcp://orgo', tier: 3, auth: 'key' },
  hermes: { url: 'mcp://hermes', tier: 3, auth: 'local' },
  vault: { url: 'composio://github#tony-knowledge', tier: 3, auth: 'composio', readOnly: true },
} as const

// Tier 1 actions requiring the Claude handler + Owner approval
export const TIER_1_ACTIONS = [
  'iam.*',
  'dns.*',
  'billing.*',
  'supabase.project.delete',
  'supabase.database.production.*',
  'vercel.project.delete',
  'vercel.domain.*',
  'github.repo.delete',
  'github.org.*',
  'doppler.secret.write',
  'doppler.secret.delete',
] as const
