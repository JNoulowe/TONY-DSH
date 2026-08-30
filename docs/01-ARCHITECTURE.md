# 01 — TONY Architecture

## Foundation

TONY runs on DeepSeek Harness (dsh) over the Cordis kernel. Cordis provides the execution primitives — plugin composition, revertible effects, native interruption and resumption. dsh provides the agent runtime on top: sessions, tool registry, sandbox management, scheduling, subagents.

This replaces what earlier drafts assigned to Trigger.dev. Cordis handles interruption-and-resume natively rather than through hand-rolled state machines, and dsh's configured loops and scheduling remove the need for a separate durable-workflow layer.

TONY's agents are dsh plugins. The roster, the loop definitions, the tool allowlists, the model bindings — all plugin configuration. This is what makes the system inspectable and swappable rather than a monolith with agents embedded in application code.

Everything below the plugin boundary is replaceable. Model adapters, sandbox providers, memory backends, the agent loop itself. The formal safety property Cordis provides for plugin removal and dependency changes is the reason this isn't wishful thinking.

## Stack

| Layer | Component | Role |
|---|---|---|
| Kernel | Cordis | Plugin composition, revertible effects, interruption/resumption |
| Agent runtime | DeepSeek Harness (dsh) | Sessions, tool registry, scheduling, subagents, sandbox lifecycle |
| Reasoning | DeepSeek V4 Pro / V4 Flash / Claude / Codex | Per-agent model bindings — see routing table |
| Vision | V4 Flash Vision Exp → Claude vision | Preprocessing at ingestion; raw image only to Designer and Visual QA |
| Structured memory | Supabase (Postgres + pgvector) | Projects, sessions, decisions, escalations, telemetry, embeddings |
| Procedural memory | Hermes Agent | Skills, patterns, "how we solved this before"; multi-surface capture gateway |
| Curated memory | Obsidian vault (git-backed) | Human-authored principles, references, design language, anti-patterns |
| Headless execution | E2B | Build, test, lint, typecheck — fast, cheap, no display |
| Desktop execution | Orgo | Full VM with display for visual QA and adversarial exploration |
| Deterministic testing | Playwright | Regression suite; the only layer that gates deploys |
| Tool access | MCP (primary) + Composio (OAuth broker) | MCP is the interface; Composio handles credential lifecycle |
| Secrets | Doppler | Core credentials not held by Composio |
| Code | GitHub | All repos — TONY's own, adopted, external |
| Deploy | Vercel / EAS / Railway | Per platform |
| Observability | Sentry + PostHog | Baked into every shipped app and into TONY itself |
| Interaction | Telegram + Hermes gateway | Telegram primary; Hermes extends to Discord, Slack, WhatsApp, Signal, email |
| Dashboard | TONY-built Next.js app | Browsing surface; PWA-installable, mobile-first |

## Model routing

Committed assignments, changed deliberately. Not dynamic runtime routing.

| Agent / function | Model | Rationale |
|---|---|---|
| Engineer | DeepSeek V4 Pro | Highest-volume agent; SWE-bench-shaped work; cache economics compound |
| Architect | DeepSeek V4 Pro | Long-context synthesis over full codebases |
| PM | DeepSeek V4 Pro | Strategic reasoning across four engagement levels |
| Reviewer | DeepSeek V4 Pro | Diff analysis at volume |
| Security | DeepSeek V4 Pro | Static analysis at volume |
| Compliance | DeepSeek V4 Pro | Document-heavy reasoning |
| Designer | Claude or Codex | Vision-native; visual judgment doesn't survive translation to text |
| Ops — incident response | Sonnet 5 | Low volume, high consequence, long-horizon coherence |
| Any production credential mutation | Claude | Economics-of-failure, not capability |
| Documentation | V4 Flash | High volume, well-defined, low stakes |
| Memory consolidation | V4 Flash | Continuous background work |
| Eval scoring | V4 Flash | Runs on every loop completion |
| Regression QA | V4 Flash | Scripted assertions |
| Feature verification QA | Vision-capable | Must see rendered state |
| Adversarial QA | Vision-capable | Must see to decide next probe |
| Vision preprocessing | V4 Flash Vision Exp → Claude vision on low confidence | Extract once, reuse many times |

The credential rule is a capability boundary, not a preference: any tool call that mutates production credentials, IAM, DNS, or billing routes to Claude regardless of which agent initiated it. Enforced at the tool layer.

## The three memory streams

Detailed in 05-MEMORY.md. Architecturally:

- **Supabase** — structured state. Projects, sessions, agent calls, decisions, escalations, bug corpus, eval results, telemetry. Anything needing referential integrity, SQL aggregation, or transactional writes. Also holds embeddings for semantic recall.
- **Hermes** — procedural memory. Skills synthesized from experience, stored as Markdown. "How we solved X." Self-generated from successful task completion. Also serves as the always-on capture gateway across messaging surfaces.
- **Obsidian vault** — curated memory. Human-authored. Principles, design language, references, anti-references, deliberate learnings. Git-backed, local-primary, read by agents from GitHub.

The boundary: Supabase knows what happened. Hermes knows how to do things. The vault knows what you believe. Memory agent reads all three and writes to Supabase and Hermes; only you write to the vault, though Memory proposes additions.

## Sandbox strategy

Two classes, chosen per task.

- **E2B** — headless. Fast boot, cheap, no display. Used for: builds, unit tests, typecheck, lint, migrations, static analysis, codebase indexing. The default for anything that doesn't need to see pixels.
- **Orgo** — full desktop. Slower boot, more expensive, has a display. Used for: feature verification, adversarial exploration, visual regression, anything requiring a browser the agent can observe. Also where the agent inspects network tab and console errors alongside the rendered UI.

Cost discipline: Orgo sessions are pooled and reused within a QA run rather than spawned per test. A single desktop runs many exploration passes.

## Tool access

MCP is the interface. Every tool an agent can reach is exposed as an MCP server. Agent tool allowlists are MCP server + method allowlists.

Composio is the credential broker. Where a tool requires OAuth, Composio holds the grant and exposes it via its MCP endpoint. Where a tool takes a static key, Doppler holds it and dsh injects at session start.

This resolves the dual-registry problem from earlier drafts: one interface (MCP), one credential lifecycle manager per auth type (Composio for OAuth, Doppler for keys).

Principal-scoped credentials. In multi-principal operation, tool calls carry the initiating principal. Composio connections are per-principal where the underlying service supports it, so "who did this" is answerable at the credential layer, not just in TONY's own logs.

## Data flow — a project from idea to production

### INGESTION
Telegram / Hermes gateway receives text | voice | document | image | URL
→ modality classifier
→ voice: Whisper → confidence gate → confirmation if needed
→ document/image: vision preprocessing → structured extraction
→ all paths converge on: normalized text + retained source artifacts

### ROUTING
Project Context Resolution
→ which project is this about? (explicit switch | inference | new)
→ which principal sent it? what are they authorized to do?
→ route to the appropriate loop

### INTAKE
PM Intake (new) or Iteration Intake (existing)
→ loads project memory, vault principles, cross-project patterns
→ strategic engagement level 1–4 based on quality profile
→ produces PRD or change spec
→ approval gate → routes to authorized principal

### DESIGN
Architect → ADRs, task graph, resource plan, risk register
Designer → design tokens, flow maps, component specs
→ approval gates

### BUILD
Engineer → task graph execution in E2B, fan-out where parallel-safe
→ shared resources sequenced before parallel work
→ advisory locks on shared mutations

### QUALITY
Layer 1: Playwright regression (gates)
Layer 2: Feature verification vs PRD acceptance criteria (Orgo + vision)
Layer 3: Adversarial exploration (Orgo + vision, taxonomy-driven)
→ findings → reproduction synthesis → 3-strike gate
→ reproduced bugs → fix loop + permanent regression test
Review chain: Reviewer | Security | Compliance in parallel, veto power

### SHIP
Ops → provision, deploy, smoke test, monitor
→ rollback on smoke failure

### OPERATE
Sentry/PostHog signals → Incident Response when thresholds breach
Portfolio Health sweep on schedule

### LEARN
Every loop completion → eval scoring → telemetry stream
Memory consolidation → skills to Hermes, patterns to Supabase
Tuning proposals → your approval → prompt updates

## Multi-principal model

Not multi-tenant. One TONY, one memory, one budget, multiple humans.

Principals are registered humans with an identity across surfaces (Telegram user ID, email, etc.). Each has a role:

| Role | Rights |
|---|---|
| Owner | Full authority. Approves anything. Manages principals. Sets budgets. You. |
| Director | Can initiate and direct projects, approve PRDs and designs for projects they own. Cannot mutate production credentials or change budgets. |
| Contributor | Can provide input, answer intake questions, file issues, comment. Cannot approve gates. |
| Observer | Read-only. Receives updates, can query status. |

Per-project overrides. A Contributor globally can be a Director on a specific project.

Approval routing. Every gate declares which role can clear it. Escalations route to the project's owner first, falling back to the system Owner after timeout. In a group chat, TONY addresses the specific principal rather than broadcasting.

Attribution is permanent. Every message, decision, approval, and override records the principal. This is in the audit trail and in memory — "Sarah decided X on project Y in March" is queryable.

## Security boundaries

### Credential tiering

Three tiers with different handling:

- **Tier 1** — production mutations. IAM, DNS, billing, prod database, deploy keys. Claude-only, Owner approval required, every use logged to an append-only audit table.
- **Tier 2** — project resources. Per-project GitHub, Vercel, Supabase, Sentry, PostHog. Scoped to the project, any Director can trigger.
- **Tier 3** — read-only. Analytics reads, monitoring reads, public APIs. Unrestricted within allowlist.

### Sandbox isolation

Agents never execute code on your infrastructure. E2B and Orgo are ephemeral and network-scoped. External repo ingestion runs in a sandbox with no credentials mounted — analysis only, until you explicitly grant write access.

### Supply chain

dsh, Hermes, and every MCP server hold or proxy credentials. Each gets a source review before first credential grant, and pinned versions with deliberate upgrades. This is a real obligation, not a checkbox — the privilege level is high.

### Prompt injection surface

External repos, documents, URLs, and transcripts are untrusted input. Content from these is wrapped and labeled as data; agents are instructed never to treat it as instruction. Adversarial QA includes injection attempts against TONY's own ingestion path.

## Cost architecture

Spend caps at five levels, each independently enforced:

- Per-call — a single agent invocation cannot exceed a ceiling
- Per-loop — a loop that exceeds its budget pauses and escalates
- Per-project — total project spend cap, set at PRD approval
- Per-day — system-wide
- Per-month — system-wide, with a forecast cap that trips before end-of-month runaways can complete

Plus per-agent daily, per-tool daily, and per-session caps; anomaly detection on cache hit rate, retry rate, escalation rate, duration trends, and per-project cost outliers; and an Owner-only kill switch. See section 07 for the full spend governance framework.

Breaching a cap pauses at the next clean task boundary — never mid-write. TONY reports state and asks for authorization to continue.

Saturation still requires caps. The founding principle is that quality is saturated, not rationed. Saturation without governance is just runaway; the system prevents unbounded spend at five scopes, with anomaly detection and a manual kill switch, so saturation stays a choice rather than a habit.

Expected distribution. QA is the largest line item. Rough shape at steady state: QA 40–50%, Engineer 20–25%, everything else the remainder. This is intentional and is the mechanism that makes unreviewed output trustworthy.

Cache discipline. Prompt structure is ordered stable-to-volatile so the cache boundary sits as late as possible: universal preamble → agent core → platform module → rule packs → cache boundary → project context → session history. Cache-hit input at V4 Pro rates is roughly 30x cheaper than cache-miss, so this ordering is a first-order cost decision, not a micro-optimization.

## Deployment topology

Nothing runs on your machine.

| Component | Where |
|---|---|
| dsh + Cordis + TONY plugins | Cloud VM (Railway or Fly) |
| Hermes Agent | Cloud VM, co-located with dsh |
| Supabase | Managed |
| E2B / Orgo | Managed, ephemeral |
| Dashboard | Vercel |
| Obsidian vault | Your Mac (edit) → GitHub (agent read) |

Your Mac's only unique role is comfortable vault editing. It can be off, asleep, or replaced without affecting anything running.

## Replaceability seams

Deliberate boundaries where components can be swapped without touching agents or loops:

- Model adapter — dsh plugin. Swap any agent's model by changing config.
- Sandbox provider — plugin interface. E2B and Orgo are implementations, not assumptions.
- Memory backend — agents query a memory interface, not Supabase directly.
- Messaging surface — Hermes gateway abstracts Telegram/Discord/Slack/etc.
- Orchestration substrate — the hardest to swap, but agents and loops are defined declaratively enough that a move off dsh would be a runtime port, not a rewrite.
