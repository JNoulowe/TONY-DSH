-- ============================================================
-- TONY — Supabase schema
-- Core tables. Indices and RLS omitted for length.
-- Source: docs/07-CONFIGS.md §Supabase schema
-- ============================================================

-- ============ PRINCIPALS & AUTHORIZATION ============
create type principal_role as enum ('owner', 'director', 'contributor', 'observer');

create table principals (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  role principal_role not null default 'observer',
  surface_ids jsonb not null default '{}'::jsonb, -- {telegram:"123", email:"..."}
  created_at timestamptz not null default now(),
  active boolean not null default true
);

-- ============ PROJECTS ============
create type project_status as enum
  ('ideation', 'designing', 'building', 'shipped', 'dormant', 'archived', 'killed');
create type project_origin as enum ('greenfield', 'adopted', 'external');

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

create table project_principals (
  project_id uuid references projects(id) on delete cascade,
  principal_id uuid references principals(id) on delete cascade,
  role principal_role not null,
  primary key (project_id, principal_id)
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

-- Concurrency conflicts detected during Engineer execution.
-- Referenced by the engineer rubric's no_concurrency_conflicts hard requirement.
create table touch_conflicts (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id) on delete cascade,
  project_id uuid references projects(id) on delete cascade,
  task_a text not null,
  task_b text not null,
  shared_resource text not null,
  detected_at timestamptz not null default now()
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
create type bug_layer as enum ('regression', 'feature_verification', 'adversarial', 'production');
create type bug_status as enum ('candidate', 'flaky', 'confirmed', 'fixed', 'rejected', 'wontfix');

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
