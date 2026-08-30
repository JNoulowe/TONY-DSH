// orchestrator/plugins/agents/shared.ts
//
// Shared constants for agent definitions. Tool globs are illustrative —
// the mcp-servers registry (../tools/mcp-servers.ts) is the source of truth
// for server names; dsh plugin contracts are v0.1 and will shift.

// Universal denials — enforced at the tool layer (credential interceptor +
// secret scanning), restated in every agent's deny list so the tool layer and
// the prompt agree. Any action here is rejected before it reaches an agent.
export const UNIVERSAL_DENY = [
  'iam.*',
  'dns.*',
  'billing.*',
  'doppler.*',
  'supabase.project.delete',
  'supabase.database.production.*',
  'vercel.project.delete',
  'vercel.domain.*',
  'github.repo.delete',
  'github.org.*',
  'github.force_push',
  'github.history_rewrite',
  'github.branch.delete',
] as const

export const ALL_MEMORY_STREAMS = ['structured', 'procedural', 'curated'] as const
export const MEMORY_MAX_TOKEN_SHARE = 0.15

// Memory read/retrieve primitives across the three streams. A superset for
// agents that only read memory (PM, Architect, Reviewer, etc.).
export const MEMORY_READ = [
  'hermes.skill.retrieve', // procedural
  'supabase.query', // structured read
  'vault.read', // curated read
] as const
