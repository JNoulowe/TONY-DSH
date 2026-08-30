# 07 — TONY Configs

Working configuration. Where a value depends on your environment it's marked `<>`. Where a structure is illustrative rather than exact — dsh plugin contracts are v0.1 and will shift — it's flagged.

## Repository layout

```
tony/
├── orchestrator/            # dsh plugins — TONY itself
│   ├── tony.config.ts
│   ├── plugins/
│   │   ├── agents/          # one file per agent
│   │   ├── loops/           # one file per loop
│   │   ├── tools/           # MCP bindings, credential interceptor
│   │   ├── memory/          # three-stream interface
│   │   └── evals/           # rubrics + scoring
│   ├── prompts/
│   │   ├── universal-preamble.md
│   │   ├── agents/          # agent cores
│   │   ├── platforms/       # web | mobile | api | cli
│   │   └── rulepacks/       # compliance, framework, security
│   ├── rubrics/             # one YAML per loop
│   └── migrations/          # Supabase
├── templates/               # baseline project templates
├── knowledge/               # Obsidian vault (separate repo, submodule)
└── dashboard/               # TONY's own dashboard
```

## Root config

```typescript
// orchestrator/tony.config.ts
import { defineConfig } from '@deepseek-ai/dsh'

export default defineConfig({
  name: 'tony',
  kernel: {
    revertibleEffects: true,   // Cordis: every transformation tracks its inverse
    interruptionMode: 'native', // escalation pauses without hand-rolled state machines
  },
  models: {
    providers: {
      deepseek: {
        baseUrl: 'https://api.deepseek.com/anthropic',
        apiKey: { source: 'doppler', key: 'DEEPSEEK_API_KEY' },
      },
      anthropic: {
        baseUrl: 'https://api.anthropic.com',
        apiKey: { source: 'doppler', key: 'ANTHROPIC_API_KEY' },
      },
      openai: { // Whisper + vision fallback only
        baseUrl: 'https://api.openai.com/v1',
        apiKey: { source: 'doppler', key: 'OPENAI_API_KEY' },
      },
    },
    // See routing table below — committed decisions, changed deliberately
    routing: './plugins/agents/routing.ts',
  },
  sandboxes: {
    headless: {
      provider: 'e2b',
      template: 'tony-engineer',
      apiKey: { source: 'doppler', key: 'E2B_API_KEY' },
      maxConcurrent: 4,
      idleTimeoutMs: 300_000,
    },
    desktop: {
      provider: 'orgo',
      apiKey: { source: 'doppler', key: 'ORGO_API_KEY' },
      maxConcurrent: 2, // cost discipline: pooled and reused per QA run
      idleTimeoutMs: 600_000,
    },
  },
  memory: {
    structured: {
      driver: 'supabase',
      url: { source: 'doppler', key: 'SUPABASE_URL' },
      key: { source: 'doppler', key: 'SUPABASE_SERVICE_KEY' },
    },
    procedural: {
      driver: 'hermes',
      endpoint: 'http://localhost:7717',
      skillsPath: '/var/tony/hermes/skills',
    },
    curated: {
      driver: 'git',
      repo: 'github.com/<owner>/tony-knowledge',
      branch: 'main',
      readOnly: true, // agents never write directly
    },
    injection: { maxTokenShare: 0.15, minRelevance: 0.6, trackReferenceRate: true },
  },
  tools: {
    registry: 'mcp',
    servers: './plugins/tools/mcp-servers.ts',
    credentialInterceptor: './plugins/tools/credential-interceptor.ts',
  },
  budgets: {
    perCall: { warnUsd: 0.10, haltUsd: 0.25 },
    perLoop: { warnUsd: 1.00, haltUsd: 3.00 },
    perProject: { warnUsd: 10, haltUsd: 25 },
    perDay: { warnUsd: 5, haltUsd: 15 },
    perMonth: { warnUsd: 60, haltUsd: 100 },
    haltBehavior: 'pause-at-task-boundary', // never mid-write
  },
  gateway: {
    primary: 'telegram',
    surfaces: ['telegram', 'discord', 'slack', 'whatsapp', 'signal', 'email'],
    driver: 'hermes',
  },
  evals: {
    enabled: true,
    scoreEveryRun: true,
    judgeModel: 'deepseek-v4-flash',
    rubricsPath: './rubrics',
    replayCorpusSize: 40,
  },
  observability: {
    sentry: { dsn: { source: 'doppler', key: 'TONY_SENTRY_DSN' } },
    telemetry: { destination: 'supabase', table: 'telemetry_events' },
  },
})
```

## Model routing

```typescript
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
  designer: MODELS.SONNET_5,   // vision-native; Codex is the alternate
  qa_feature: MODELS.V4_VISION,
  qa_adversarial: MODELS.V4_VISION,
  qa_regression: MODELS.V4_FLASH,
  documentation: MODELS.V4_FLASH,
  memory: MODELS.V4_FLASH,
  eval_judge: MODELS.V4_FLASH,
  ops_routine: MODELS.V4_FLASH,
  ops_incident: MODELS.SONNET_5, // exempt from eval-driven change
  ops_credential: MODELS.OPUS,   // exempt from eval-driven change
  vision_preprocess: MODELS.V4_VISION,
  vision_preprocess_escalate: MODELS.SONNET_5,
} as const

// Hard override: any Tier 1 tool call routes to Claude regardless of caller.
// Enforced at the tool layer, not by agent discipline.
export const CREDENTIAL_HANDLER = MODELS.OPUS

// Exempt from quarterly model re-evaluation — economics-of-failure, not capability
export const ROUTING_EXEMPT = ['ops_incident', 'ops_credential'] as const
```

## Supabase schema

Core tables. Indices and RLS omitted for length.

```sql
-- ============ PRINCIPALS & AUTHORIZATION ============
create type principal_role as enum ('owner','director','contributor','observer');

create table principals (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  role principal_role not null default 'observer',
  surface_ids jsonb not null default '{}'::jsonb, -- {telegram:"123", email:"..."}
  created_at timestamptz not null default now(),
  active boolean not null default true
);

create table project_principals (
  project_id uuid references projects(id) on delete cascade,
  principal_id uuid references principals(id) on delete cascade,
  role principal_role not null,
  primary key (project_id, principal_id)
);

-- ============ PROJECTS ============
create type project_status as enum
  ('ideation','designing','building','shipped','dormant','archived','killed');
create type project_origin as enum ('greenfield','adopted','external');

create table projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  status project_status not null default 'ideation',
  origin project_origin not null default 'greenfield',
  quality_profile jsonb not null default '{}'::jsonb,
  compliance_profile jsonb not null default '[]'::jsonb,
  platforms text[] not null default '{web}',
  owner_principal_id uuid references principals(id),
  github_repo text, vercel_project_id text, supabase_ref text,
  sentry_project text, posthog_project text, deployment_url text,
  budget_cap_usd numeric(10,2), total_spend_usd numeric(10,4) not null default 0,
  created_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  archived_at timestamptz
);

-- ============ EXECUTION ============
create table sessions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  loop_name text not null,
  state text not null,
  initiated_by uuid references principals(id),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  total_cost_usd numeric(10,4) not null default 0,
  outcome text, -- success|failed|paused|escalated
  metadata jsonb not null default '{}'::jsonb
);

create table agent_calls (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id) on delete cascade,
  project_id uuid references projects(id) on delete cascade,
  agent_role text not null,
  model text not null,
  model_version text,
  prompt_version text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cached_tokens int not null default 0,
  cache_hit_rate numeric(4,3),
  cost_usd numeric(10,6) not null default 0,
  duration_ms int,
  status text not null default 'success',
  error_message text,
  created_at timestamptz not null default now()
);

-- ============ DECISIONS & ESCALATIONS ============
create table decisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  session_id uuid references sessions(id) on delete set null,
  agent_role text not null,
  decision_type text not null, -- adr|scope|design|override
  summary text not null,
  reasoning text,
  alternatives_considered jsonb,
  decided_by uuid references principals(id),
  is_override boolean not null default false,
  override_reason text,
  reversed_at timestamptz,
  reversal_reason text,
  created_at timestamptz not null default now()
);

create table escalations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id) on delete cascade,
  project_id uuid references projects(id) on delete cascade,
  agent_role text not null,
  question text not null,
  context jsonb,
  routed_to uuid references principals(id),
  responded_by uuid references principals(id),
  response text,
  response_modality text, -- text|voice|inline_keyboard
  voice_transcription_id uuid,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  latency_seconds int generated always as
    (extract(epoch from (resolved_at - created_at))::int) stored
);

-- ============ QUALITY ============
create type bug_layer as enum ('regression','feature_verification','adversarial','production');
create type bug_status as enum ('candidate','flaky','confirmed','fixed','rejected','wontfix');

create table bugs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  found_by bug_layer not null,
  status bug_status not null default 'candidate',
  title text not null,
  description text not null,
  taxonomy_class text, -- boundary|state|auth|concurrency|...
  severity text,
  repro_script text,
  repro_attempts int not null default 0,
  repro_successes int not null default 0,
  evidence jsonb, -- screenshots, traces, db state
  risk_register_match boolean not null default false,
  promoted_to_overarching boolean not null default false,
  recurrence_count int not null default 0,
  fix_commit text,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  fixed_at timestamptz
);

create table overarching_tests (
  id uuid primary key default gen_random_uuid(),
  origin_bug_id uuid references bugs(id),
  name text not null,
  taxonomy_class text not null,
  applies_to jsonb not null default '{}'::jsonb, -- platform/template predicates
  script text not null,
  created_at timestamptz not null default now(),
  active boolean not null default true
);

-- ============ EVALS & TELEMETRY ============
create table eval_results (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id) on delete cascade,
  loop_name text not null,
  agent_role text,
  rubric_version text not null,
  model text not null,
  model_version text,
  prompt_version text not null,
  hard_requirements_passed boolean not null,
  quantitative_score numeric(4,3),
  qualitative_score numeric(4,3),
  composite_score numeric(4,3),
  criterion_scores jsonb not null default '{}'::jsonb,
  judge_evidence text,
  cost_usd numeric(10,6),
  duration_ms int,
  created_at timestamptz not null default now()
);

create table telemetry_events (
  id bigserial primary key,
  event_type text not null,
  agent_role text, loop_name text,
  project_id uuid references projects(id) on delete set null,
  value numeric,
  dimensions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table tuning_proposals (
  id uuid primary key default gen_random_uuid(),
  target_agent text not null,
  target_section text,
  observation text not null,
  evidence jsonb not null,
  proposed_change text not null,
  predicted_effect text not null,
  replay_baseline_score numeric(4,3),
  replay_candidate_score numeric(4,3),
  status text not null default 'proposed', -- proposed|approved|rejected|deployed|reverted
  deployed_at timestamptz,
  measured_effect jsonb,
  verdict text, -- achieved|not_achieved
  created_at timestamptz not null default now()
);

-- ============ MEMORY ============
create table patterns (
  id uuid primary key default gen_random_uuid(),
  pattern_type text not null, -- structural|anti_pattern|domain
  summary text not null,
  detail text,
  evidence_project_ids uuid[],
  occurrence_count int not null default 1,
  embedding vector(1536),
  created_at timestamptz not null default now(),
  last_referenced_at timestamptz
);

create table vault_proposals (
  id uuid primary key default gen_random_uuid(),
  target_path text not null,
  content text not null,
  rationale text not null,
  evidence jsonb,
  status text not null default 'pending', -- pending|accepted|edited|rejected
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table codebase_index (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  file_path text not null,
  symbol_name text,
  chunk_text text not null,
  embedding vector(1536),
  indexed_at timestamptz not null default now()
);

-- ============ CAPABILITIES & AUDIT ============
create table capabilities (
  id uuid primary key default gen_random_uuid(),
  service_name text unique not null,
  category text not null,
  status text not null default 'pending',
  mcp_server text,
  composio_auth_config text,
  allowed_actions jsonb not null default '{}'::jsonb,
  denied_actions jsonb not null default '{}'::jsonb,
  credential_tier int not null default 2, -- 1|2|3
  added_via text not null,
  estimated_monthly_cost text,
  human_setup_url text,
  added_at timestamptz not null default now()
);

create table credential_audit (
  id bigserial primary key,
  tier int not null,
  service_name text not null,
  action text not null,
  resource text,
  initiating_agent text not null,
  initiating_principal uuid references principals(id),
  approved_by uuid references principals(id),
  handler_model text not null,
  status text not null,
  created_at timestamptz not null default now()
);

revoke update, delete on credential_audit from public;
```

## MCP server registry

```typescript
// orchestrator/plugins/tools/mcp-servers.ts
export const mcpServers = {
  github:   { url: 'composio://github',   tier: 2, auth: 'composio' },
  vercel:   { url: 'composio://vercel',   tier: 2, auth: 'composio' },
  supabase: { url: 'composio://supabase', tier: 2, auth: 'composio' },
  sentry:   { url: 'composio://sentry',   tier: 3, auth: 'composio' },
  posthog:  { url: 'composio://posthog',  tier: 3, auth: 'composio' },
  eas:      { url: 'composio://eas',      tier: 2, auth: 'composio' },
  doppler:  { url: 'mcp://doppler',       tier: 1, auth: 'key' },
  dns:      { url: 'mcp://cloudflare',    tier: 1, auth: 'key' },
  billing:  { url: 'mcp://billing',       tier: 1, auth: 'key' },
  e2b:      { url: 'mcp://e2b',           tier: 3, auth: 'key' },
  orgo:     { url: 'mcp://orgo',          tier: 3, auth: 'key' },
  hermes:   { url: 'mcp://hermes',        tier: 3, auth: 'local' },
  vault:    { url: 'composio://github#tony-knowledge', tier: 3, auth: 'composio', readOnly: true },
} as const

// Tier 1 actions requiring the Claude handler + Owner approval
export const TIER_1_ACTIONS = [
  'iam.*', 'dns.*', 'billing.*',
  'supabase.project.delete', 'supabase.database.production.*',
  'vercel.project.delete', 'vercel.domain.*',
  'github.repo.delete', 'github.org.*',
  'doppler.secret.write', 'doppler.secret.delete',
] as const
```

## Credential interceptor

```typescript
// orchestrator/plugins/tools/credential-interceptor.ts
import { matchesAny } from '../util/glob'
import { TIER_1_ACTIONS } from './mcp-servers'
import { CREDENTIAL_HANDLER } from '../agents/routing'

export const credentialInterceptor = definePlugin({
  name: 'credential-interceptor',
  async beforeToolCall(ctx, call) {
    if (!matchesAny(call.action, TIER_1_ACTIONS)) return call

    const approval = await ctx.escalate({
      type: 'credential_approval',
      routeTo: 'owner', // never delegated
      question: `${call.agent} requests ${call.action} on ${call.resource}. Approve?`,
      context: {
        agent: call.agent,
        action: call.action,
        resource: call.resource,
        project: ctx.projectId,
      },
      timeoutHours: 24,
    })

    if (!approval.granted) {
      await ctx.audit('credential_audit', { ...call, status: 'denied' })
      throw new ToolDenied(`Tier 1 action denied: ${call.action}`)
    }

    // Execute under the Claude-bound handler; calling agent never holds the credential
    const result = await ctx.executeAs(CREDENTIAL_HANDLER, call)
    await ctx.audit('credential_audit', {
      tier: 1,
      service_name: call.server,
      action: call.action,
      resource: call.resource,
      initiating_agent: call.agent,
      initiating_principal: ctx.principalId,
      approved_by: approval.principalId,
      handler_model: CREDENTIAL_HANDLER.model,
      status: 'executed',
    })
    return result
  },
})
```

## Agent definition — shape

```typescript
// orchestrator/plugins/agents/engineer.ts
import { defineAgent } from '@deepseek-ai/dsh'
import { routing } from './routing'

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
      'github.repo.read', 'github.repo.write', 'github.pr.create', 'github.pr.comment',
      'supabase.migration.apply', 'supabase.query',
      'vercel.deploy.preview',
      'hermes.skill.retrieve',
    ],
    deny: ['github.repo.delete', 'github.force_push', 'doppler.*', 'iam.*', 'billing.*'],
  },
  memory: { streams: ['structured', 'procedural', 'curated'], maxTokenShare: 0.15 },
  budget: { perCallUsd: 2, perTaskUsd: 8 },
  concurrency: { maxParallel: 4, requireDisjointTouches: true },
})
```

## Rubric — example

```yaml
# orchestrator/rubrics/loop-08-engineer.yaml
loop: engineer_implementation
version: "2.1.0"
agent: engineer

hard_requirements:
  - id: no_secrets_committed
    check: deterministic
    query: "git log -p | secret-scan --fail-on-any"
  - id: no_concurrency_conflicts
    check: deterministic
    query: "SELECT count(*) FROM touch_conflicts WHERE session_id = $1"
    expect: 0
  - id: self_tests_run
    check: deterministic
    source: session.metadata.self_tests_executed
    expect: true

quantitative:
  weight: 0.6
  criteria:
    - id: first_attempt_deploy
      source: session.metadata.deploy_attempts
      target: 1
      scoring: "1 attempt=5, 2=3, 3+=1"
    - id: cost_per_task
      source: session.total_cost_usd / session.metadata.task_count
      target_usd: 8
      scoring: "<=8=5, <=12=4, <=16=3, <=20=2, >20=1"
    - id: cache_hit_rate
      source: avg(agent_calls.cache_hit_rate)
      target: 0.85
      scoring: ">=0.85=5, >=0.70=4, >=0.50=3, >=0.30=2, <0.30=1"
    - id: escalation_rate
      source: count(escalations) / session.metadata.task_count
      target: 0.1
      scoring: "<=0.1=5, <=0.2=4, <=0.3=3, <=0.5=2, >0.5=1"

qualitative:
  weight: 0.4
  judge_model: deepseek-v4-flash
  blind: true
  require_evidence: true
  criteria:
    - id: convention_adherence
      prompt: |
        Review the diff against the codebase's existing conventions
        (naming, error handling, testing patterns, state management).
        5 — Indistinguishable from existing code; a reviewer could not tell it was added later.
        4 — Consistent with minor deviations that don't read as foreign.
        3 — Mostly consistent; one or two clear departures.
        2 — Several departures; reads as written by someone unfamiliar.
        1 — Ignores existing conventions entirely.
        Cite specific lines supporting your score.
    - id: error_handling
      prompt: |
        Evaluate error handling on every path introduced by this diff.
        5 — Every failure path handled, logged with context, surfaced honestly to the user.
        4 — All significant paths handled; one minor path relies on a generic handler.
        3 — Main paths handled; at least one unhandled failure mode.
        2 — Several unhandled paths, or errors caught and swallowed.
        1 — No meaningful error handling.
        Cite specific lines.
    - id: observability
      prompt: |
        Evaluate logging and instrumentation.
        5 — Structured logs with correlation IDs on every request path; failures reach Sentry with diagnosable context.
        4 — Good coverage; one path under-instrumented.
        3 — Basic logging; would require reproduction to diagnose a production failure.
        2 — Sparse logging; production failures would be opaque.
        1 — None.
        Cite specific lines.

aggregation:
  formula: "hard_requirements_passed ? (0.6 * quantitative + 0.4 * qualitative) : 0"
  alert_below: 3.0
  regression_threshold_sd: 1.0
  regression_window: 10
```

## Doppler secrets

```text
# Models
DEEPSEEK_API_KEY
ANTHROPIC_API_KEY
OPENAI_API_KEY

# Runtime
E2B_API_KEY
ORGO_API_KEY
COMPOSIO_API_KEY

# Memory
SUPABASE_URL
SUPABASE_SERVICE_KEY
HERMES_ENDPOINT
HERMES_AUTH_TOKEN

# Gateway
TELEGRAM_BOT_TOKEN
DISCORD_BOT_TOKEN
SLACK_BOT_TOKEN

# Infrastructure (Tier 1 — interceptor-gated)
GITHUB_TOKEN
VERCEL_TOKEN
CLOUDFLARE_TOKEN

# Observability
TONY_SENTRY_DSN
SENTRY_AUTH_TOKEN
SENTRY_ORG
POSTHOG_PROJECT_KEY
POSTHOG_PERSONAL_API_KEY

# Auth (project provisioning)
CLERK_SECRET_KEY

# Config
OWNER_PRINCIPAL_ID
DAILY_BUDGET_HALT_USD=100
MONTHLY_BUDGET_HALT_USD=600
```

## Sandbox templates

```dockerfile
# e2b/tony-engineer.Dockerfile
FROM e2bdev/code-interpreter:latest
RUN corepack enable && corepack prepare pnpm@latest --activate
RUN npm i -g vercel @playwright/test eas-cli
RUN npx playwright install --with-deps chromium
RUN curl -fsSL https://cli.doppler.com/install.sh | sh
RUN curl -fsSL https://github.com/supabase/cli/releases/latest/download/supabase_linux_amd64.tar.gz \
  | tar -xz -C /usr/local/bin
WORKDIR /workspace
```

```yaml
# orgo/tony-qa.yaml
base: ubuntu-24.04-desktop
display: { resolution: "1920x1080", scaling: 1 }
packages: [chromium, firefox, nodejs-22, pnpm]
tools:
  - playwright          # driving + repro synthesis
  - maestro             # mobile flows
  - devtools-protocol   # network + console inspection
network: { allowOutbound: true, recordHar: true }
capture: { screenshotOnAction: true, videoOnFailure: true }
```

## Cost model at steady state

Assumes ~10 features and 2 new projects per month.

| Category | Monthly |
|---|---|
| QA — all layers | $13 |
| Engineer | $5 |
| Review chain | $3 |
| PM / Architect / Designer | $2 |
| Memory / Docs / Ops | $2 |
| Evals (with quarterly model eval amortized) | $25 |
| **Model spend subtotal** | **~$50** |
| Supabase | $25 |
| VM (dsh + Hermes co-located) | $25 |
| E2B | $15 |
| Orgo desktops | unknown — see below |
| **Infrastructure subtotal (excl. Orgo)** | **~$65** |
| **Grand total (excl. Orgo)** | **~$115/month** |

### The Orgo unknown

Orgo pricing wasn't confirmed at spec time. Desktop VMs with displays are structurally more expensive than headless containers, and the QA layers are the heaviest users. This could plausibly be the largest single infrastructure line item, or it could be trivial — I don't know, and I'd rather flag the gap than invent a number.

Verify before committing to Orgo. Get current pricing and estimate at ~120 QA-hours/month (10 features × 3 layers × ~4hr each, pooled). If it exceeds ~$50/month, evaluate the fallback: headless Playwright with screenshot capture piped to a vision model. Loses the agent's ability to freely explore a desktop but retains most visual verification value at container prices. Layer 3 adversarial exploration is the one that most needs the full desktop; Layers 2 (feature verification) and the visual QA parts of Layer 4 can degrade gracefully to the fallback.

Design implication. Keep the sandbox abstraction clean enough that a mid-flight swap from Orgo to headless-with-vision doesn't require touching agent prompts. The `sandboxes.desktop` config in tony.config.ts should be swappable in one place.

### What this cost model reveals

Infrastructure now dominates. Roughly 55% infrastructure and 45% model spend at steady state, versus the prior draft's implied 15/85. This inverts what's worth optimizing. Prompt caching discipline still matters — a 40% cache hit rate versus 85% is a real cost difference — but at these absolute scales it's less important than choosing the right infrastructure sizing. Supabase tier, VM sizing, sandbox pooling, and the Orgo-vs-headless decision are the highest-leverage cost decisions in the system.

Anchor point. Phase 1 built the walking skeleton for $0.07. If a steady-state month runs $115, that's ~1600x Phase 1's cost — but Phase 1 built ~1% of the system's functionality, so the ratio is roughly what would be expected for a full production system. Numbers substantially higher than this should be treated as anomalies worth investigating, not as expected growth.

Sanity check (worked example). A plausible month:

- 8 features shipped: 8 × $2.15 = $17
- 2 new projects: 2 × $5.80 = $12
- Nightly memory consolidation: $1.50
- Eval scoring at ~150 events: $0.45
- Weekly portfolio sweeps: $0.80
- Infrastructure: ~$65

Total: ~$97/month. That lands within 20% of the steady-state table. If a worked example diverges by more than that, the ceiling table and the steady-state table have drifted apart.

## Spend Governance

Cost ceilings on individual loops aren't enough. They stop a single runaway; they don't stop a slow bleed across many runs, or catch when the rate of spend accelerates in a way that's technically under every per-unit cap but pointing at a real problem. The framework below adds tiered caps, rate limits, forecast enforcement, per-agent and per-tool ceilings, anomaly detection, and a kill switch.

### The five-tier cap structure

Ceilings and rate limits at five scopes. Each independently enforced. Any breach pauses execution at the next task boundary.

```typescript
budgets: {
  // Tier 1: per-call
  perCall: {
    warnUsd: 0.10,
    haltUsd: 0.25, // any single model invocation
  },
  // Tier 2: per-loop
  perLoop: {
    warnUsd: 1.00,
    haltUsd: 3.00, // one complete loop execution
    rateWarnPerHour: 20, // more than 20 loops/hr on one project = investigate
  },
  // Tier 3: per-project
  perProject: {
    warnUsd: 10,
    haltUsd: 25, // project-scoped, since PRD approval
    dailyWarnUsd: 3, // one project shouldn't burn $3/day sustainably
    dailyHaltUsd: 8,
  },
  // Tier 4: per-day, system-wide
  perDay: {
    warnUsd: 5,
    haltUsd: 15, // hard system-wide halt
    accelerationWarn: 2.0, // today > 2x rolling 7-day average = investigate
  },
  // Tier 5: per-month, system-wide
  perMonth: {
    warnUsd: 60,
    haltUsd: 100,
    forecastHaltUsd: 120, // if current burn rate projects >$120, halt
  },
  haltBehavior: 'pause-at-task-boundary',
  overrideAuthority: 'owner-only',
  overrideAuditRequired: true,
}
```

**Per-agent daily cap.** Any single agent role exceeding a threshold on one day is almost always a symptom of something wrong.

```typescript
perAgentDaily: {
  qa_adversarial: { warnUsd: 3, haltUsd: 8 },   // largest expected
  engineer:       { warnUsd: 2, haltUsd: 5 },
  qa_feature:     { warnUsd: 1, haltUsd: 3 },
  reviewer:       { warnUsd: 1, haltUsd: 3 },
  pm:             { warnUsd: 1, haltUsd: 2 },
  architect:      { warnUsd: 1, haltUsd: 2 },
  designer:       { warnUsd: 1, haltUsd: 2 },
  security:       { warnUsd: 0.5, haltUsd: 1.5 },
  compliance:     { warnUsd: 0.5, haltUsd: 1.5 },
  ops_routine:    { warnUsd: 0.5, haltUsd: 1.5 },
  ops_incident:   { warnUsd: 5, haltUsd: 15 },  // Sonnet 5, rare, high-stakes
  documentation:  { warnUsd: 0.3, haltUsd: 1 },
  memory:         { warnUsd: 0.3, haltUsd: 1 },
}
```

**Per-tool caps for expensive tools.** Vision preprocessing, web search, and Claude fallback calls each have their own ceiling since they can spike independently of any agent.

```typescript
perToolDaily: {
  vision_preprocess_claude: { warnUsd: 2, haltUsd: 5 },  // Claude vision escalation
  web_search:               { warnUsd: 1, haltUsd: 3 },  // level-4 PM can spike this
  claude_credential_handler: { warnUsd: 3, haltUsd: 10 }, // Tier 1 mutations
  orgo_desktop_hours:       { warnUsd: 30, haltUsd: 60 }, // hours, not $, until Orgo pricing known
}
```

**Cumulative session cap.** A single interactive session with a principal shouldn't run away.

```typescript
perSession: {
  warnUsd: 2,
  haltUsd: 5,
  durationWarnHours: 4,
  durationHaltHours: 12,
}
```

### The three cap classes

- **Absolute halt caps.** Hard ceilings. Execution stops. No agent can proceed past them without Owner approval. These exist to prevent unbounded loss.
- **Warning caps.** Notification thresholds. Execution continues but the Owner is pinged with what happened and why. These exist to surface anomalies before they become halts.
- **Rate / acceleration caps.** Detect unexpected patterns rather than absolute amounts. Twenty loops per hour on one project is fine if you're actively iterating; it's a symptom if nobody's watching. These fire on rate-of-change, not totals.

### Halt behavior — what "pause" actually means

Never mid-write. A halt pauses at the next task boundary. A migration in progress finishes. A commit in progress finishes. Anything that would leave corrupt state completes.

State persists. The session record captures exactly where the pause occurred, what the next step would have been, and what the accumulated cost was at halt time. Resuming picks up cleanly.

Owner is notified. Halt event → Telegram (and any other configured surface) → structured message with:

- Which cap tripped
- Actual amount vs. cap
- Which project, agent, and loop triggered it
- What was about to happen next
- The three options: authorize continuation, authorize with higher cap, or terminate

Resumption requires explicit action. No auto-resume. No timeout that quietly proceeds. If a cap tripped, the Owner deliberately decides to continue.

Terminate is idempotent. Choosing "terminate" cleanly closes the session, unwinds any transient state, and marks the halt as resolved. The project can be resumed later via the normal Iteration Intake flow.

### Override mechanics

Overrides are permitted but expensive to enact, so they don't become the default response to a halt.

```typescript
override: {
  authority: 'owner-only',        // never delegatable
  requiresReason: true,           // structured text, not a checkbox
  auditToImmutableTable: true,    // credential_audit-style
  expiryHours: 24,                // override applies only to the current pause
  scopeLimit: 'current_session',  // doesn't blanket-raise the cap
  raiseLimit: 2.0,                // can double the tripped cap, not more
}
```

Reason is required and stored. Not "keep going" but "expected — codebase ingestion of large monorepo, target scope 800k LOC."

Overrides don't compound. Overriding once doesn't quietly raise the cap for the rest of the day. If a second halt trips at the raised level, that's another override event with its own reason.

Repeated overrides trigger review. Three overrides on the same cap in seven days → Memory files a tuning proposal: the cap is probably wrong, or the pattern that keeps hitting it is worth investigating.

### Anomaly detection alongside caps

Caps catch amount. Anomaly detection catches shape. Both matter. Monitored patterns, each surfacing as a warning (not a halt):

- Cache hit rate below 40% on any agent for a full day. Something is breaking cache — a prompt is being reassembled incorrectly, context isn't stable, memory injection is too aggressive.
- Retry rate above 20% on any agent. Something is failing consistently.
- Escalation rate above 30% on any loop. Wrong scope, or the loop's design is off.
- Any loop's average duration doubling week-over-week. Almost always means context growth or a slow provider degradation.
- Any single project's cost per feature more than 3x the median across projects. Something structural about that project is expensive; worth understanding.
- A tuning-proposal accepted change producing measured cost regression. The proposal was wrong; revert immediately.

Each firing appends to telemetry and creates a Memory investigation task.

### The forecast cap

The month-end projection cap is worth explaining. It's the only cap that can trip before the actual spend justifies it.

At any point in the month, calculate: current spend + (days remaining × current daily rate). If that projected total exceeds forecastHaltUsd, the system halts.

Why: a runaway can outpace month-end caps if it starts late in the month at high rate. A $30/day burn starting on day 25 with a $60/month cap won't trip the month cap in time — the forecast trips it before it runs away.

Set the forecast cap at ~20% above the monthly cap, calculated at any time the daily rate exceeds 1.5x the monthly-implied daily rate.

### Kill switch

A cap the Owner can trip manually, from any surface, that halts everything.

- **Trigger:** /halt-all (Telegram | Discord | Slack | email)
- **Effect:** All active sessions pause at next task boundary; All queued work waits; No new sessions accepted; Only the Owner can unhalt
- **Log:** Reason recorded, timestamp, resolution time

For the case where something visibly wrong is happening and you want everything to stop right now, no questions asked. Rarely used, but critical to have.

### Cost transparency — always visible

Every response from TONY includes a small cost footer. Not intrusive, but always present.

```
[TONY] PRD drafted and ready for review.
Session cost: $0.07 · Project total: $0.42 · Today: $1.23
```

The footer establishes the ambient sense of what things actually cost. It's the psychological guard against spend becoming abstract. Same footer on every dashboard view, weekly digest, Telegram checkpoint.

### Suggested defaults for the current stage

The numbers above are calibrated for the solo-Owner, ~10-features/month steady state. For the initial period as real costs are getting a feel for, run tighter caps and loosen as confidence builds:

Initial period (first month):

```typescript
perCall.haltUsd: 0.10    // half of steady-state
perLoop.haltUsd: 1.00    // one-third
perProject.haltUsd: 8    // one-third
perDay.haltUsd: 5        // one-third
perMonth.haltUsd: 30     // one-third, plus forecast at $40
```

At these levels warnings hit often and halts occasionally. That's the point — calibration is happening.

After a month of clean data, ratchet caps up to the steady-state numbers or leave them where they are if the tighter caps aren't causing false halts.

The default behavior is important: TONY assumes caps are strict, works efficiently to stay well under them, and treats every warning as signal about system health, not as a permission threshold to run right up to.

## Bootstrap order

Dependency order for standing this up. Not phases — just what must exist before what.

1. Doppler secrets, Supabase schema, Composio auth configs
2. dsh + Cordis on the VM; Hermes co-located
3. MCP server registry, credential interceptor
4. Memory interface across all three streams
5. Loops 0–2 (ingestion, context resolution, authorization)
6. Agent definitions with prompts and routing
7. Loops 3–8 (definition, design, build)
8. Loops 9–13 (quality)
9. Loops 14–17 (ship, operate)
10. Loops 18–22 (support, learn)
11. Rubrics and eval scoring
12. Replay corpora
13. Dashboard

## Known-uncertain

Honest list of what will need revision once real:

- **dsh plugin contracts.** v0.1, breaking changes promised. Every `definePlugin` and `defineAgent` shape above is a reasonable guess at the API, not a verified one. The concepts hold; the syntax won't.
- **Hermes integration surface.** The MCP endpoint and skill-storage path are assumptions. Real integration may need an adapter.
- **Orgo desktop config.** Format above is illustrative.
- **Rubric thresholds.** Every target number — 0.85 cache hit, ≤$8 per task, 50% risk-register hit rate — is a guess. First quarter of real data will move most of them.
- **Cost model.** Recalibrated to DeepSeek V4 Pro off-peak and V4 Flash pricing (section 00). Assumed volume is ~10 features and 2 new projects per month. Actuals will move — the biggest single unknown is Orgo desktop pricing, which could shift the infrastructure line materially in either direction (section 07).
- **The three-strike reproduction threshold.** Might be too lenient or too strict. It's the parameter most likely to need tuning early.
