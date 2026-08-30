# 03 — TONY Loops

Twenty-two loops. Each has defined success criteria written before the loop is built — that's what makes them evaluable rather than merely observable.

Every loop declares: purpose, trigger, states, success criteria, failure modes, escalation path, cost ceiling, and the telemetry it emits.

## Loop taxonomy

| # | Loop | Class | Owner |
|---|---|---|---|
| 0 | Ingestion & Routing | Infrastructure | — |
| 1 | Project Context Resolution | Infrastructure | — |
| 2 | Principal Authorization | Infrastructure | — |
| 3 | PM Intake | Definition | PM |
| 4 | Iteration Intake | Definition | PM |
| 5 | Codebase Ingestion | Definition | Architect |
| 6 | Architect Design | Design | Architect |
| 7 | Designer Flow | Design | Designer |
| 8 | Engineer Implementation | Build | Engineer |
| 9 | QA Regression | Quality | QA-Regression |
| 10 | QA Feature Verification | Quality | QA-Feature |
| 11 | QA Adversarial Exploration | Quality | QA-Adversarial |
| 12 | Reproduction Synthesis | Quality | QA-Adversarial |
| 13 | Review Chain | Quality | Reviewer / Security / Compliance |
| 14 | Ops Provisioning | Ship | Ops |
| 15 | Deploy | Ship | Ops |
| 16 | Incident Response | Operate | Ops (Sonnet 5) |
| 17 | Portfolio Health | Operate | Ops |
| 18 | Documentation | Support | Documentation |
| 19 | Memory Consolidation | Learn | Memory |
| 20 | Learning Capture | Learn | Memory |
| 21 | Evaluation | Learn | — |
| 22 | Capability Onboarding | Support | Ops |

Numbering runs 0–22 with 22 entries; Loop 5 covers both project-adoption and external-repo ingestion.

## Infrastructure loops

### Loop 0 — Ingestion & Routing

**Purpose:** Convert any inbound message on any surface into normalized text plus retained artifacts, then hand off.

**Trigger:** Message on Telegram, or any Hermes-gateway surface.

**States:**

```
RECEIVED → CLASSIFY_MODALITY
├─ text ────────────────→ NORMALIZED
├─ voice → TRANSCRIBE → CONFIDENCE_GATE
│ ├─ high + short + command-shaped → NORMALIZED
│ └─ else → CONFIRM (YES/EDIT/REDO) → NORMALIZED
├─ image → VISION_EXTRACT → CONFIDENCE_GATE
│ ├─ high → NORMALIZED (description + retained image)
│ └─ low → CLAUDE_VISION_ESCALATE → NORMALIZED
├─ document → PARSE → CHUNK → VISION_EXTRACT (if scanned) → NORMALIZED
├─ url → FETCH → EXTRACT → NORMALIZED
└─ transcript → SPEAKER_ATTRIBUTE → SEGMENT → NORMALIZED
→ HANDOFF (to Loop 1)
```

**Success criteria:**
- Modality classified correctly ≥99%
- Voice transcription confirmed-or-skipped correctly ≥95% (measured against principal EDIT rate)
- Document extraction preserves structure — headings, tables, lists — verified by spot-check scoring
- No external content ever reaches an agent unwrapped as instruction (100%, hard requirement)
- Median latency under 5s for text/voice, under 20s for documents

**Failure modes:** transcription API down (retry ×2, then ask for text); document parse failure (report format, request alternative); vision extraction low-confidence loop.

**Escalation:** three consecutive transcription failures → notify principal, suggest text fallback.

**Cost ceiling:** $0.05 per ingestion event.

**Telemetry:** modality distribution, transcription confidence histogram, EDIT rate, extraction confidence, latency percentiles.

### Loop 1 — Project Context Resolution

**Purpose:** Determine which project a message concerns. This is the fix for multi-project confusion.

**Trigger:** Normalized message from Loop 0.

**States:**

```
RESOLVING
├─ explicit command (/switch, /project X) → RESOLVED
├─ active session for this principal → RESOLVED (continue)
├─ strong name/attribute match in message → RESOLVED (confirm inline)
├─ ambiguous between candidates → DISAMBIGUATE (present options) → RESOLVED
├─ no match, intent looks like creation → RESOLVED (new)
└─ no match, intent unclear → ASK → RESOLVED
→ CONTEXT_LOADED (project state, memory, principal rights)
```

**Success criteria:**
- Correct project identified ≥95% without asking
- Zero cross-project contamination — no action ever executes against the wrong project (hard requirement)
- Disambiguation offered rather than guessed when confidence <0.8
- Context load under 3s

**Failure modes:** stale active session pointing at an archived project (detect, offer revival); two projects with similar names (always disambiguate).

**Cost ceiling:** $0.005 per resolution.

**Telemetry:** resolution method distribution, disambiguation rate, misresolution rate (measured by principal correction within two turns).

### Loop 2 — Principal Authorization

**Purpose:** Establish who is speaking and what they may do.

**Trigger:** Every message, after Loop 1.

**States:**

```
IDENTIFY (surface ID → principal record)
├─ known → LOAD_RIGHTS
└─ unknown → REGISTER_REQUEST → Owner approval → LOAD_RIGHTS
→ CHECK_ACTION (does the requested action fall within rights?)
├─ permitted → AUTHORIZED
├─ requires higher role → ROUTE_APPROVAL (to project Owner, then system Owner)
└─ forbidden → DECLINE (explain, log)
```

**Success criteria:**
- Every action attributed to a principal, 100%
- No unauthorized action executes, 100% (hard requirement)
- Approval routed to the correct principal ≥99%
- Unknown-principal requests never auto-approved, 100%

**Escalation:** approval timeout 6h → fall back to system Owner. Second timeout 24h → park the action, notify.

**Cost ceiling:** negligible; database lookups.

**Telemetry:** actions per principal, approval latency, decline rate by reason, unknown-principal frequency.

## Definition loops

### Loop 3 — PM Intake

**Purpose:** Ambiguous idea → testable PRD.

**Trigger:** Resolved intent to create a new project.

**States:**

```
INITIATED → SELECT_ENGAGEMENT_LEVEL (1-4 from quality profile)
→ PHASE_1_PROBLEM (who, what problem, current alternative, why now)
→ STRATEGIC_REFLECTION (levels 3-4: surface framing tensions)
→ AWAITING_RESPONSE → [accept | override | discuss ×3 max]
→ PHASE_2_SCOPE (smallest valuable version, explicit non-goals)
→ PHASE_3_CRITERIA (executable acceptance criteria, quality bar, compliance profile)
→ STRATEGIC_DEEP_DIVE (level 4 only: competitive research, wedge, trajectory, kill conditions)
→ DRAFTING_PRD → PRD_REVIEW → [approved | revise ×3 max] → DONE
```

**Success criteria:**
- Every acceptance criterion is executable — QA can write a test from it without interpretation. Measured: QA-Feature reports zero "cannot verify" criteria.
- Non-goals explicitly stated
- Compliance profile determined, not defaulted
- Principal approves within two revision rounds ≥80% of the time
- At level 3+, at least one substantive framing challenge raised on ≥60% of projects

**Failure modes:** principal disengages mid-intake (park, resume on return); circular strategic discussion (hard cap at three rounds, proceed with best understanding, note the unresolved tension in the PRD).

**Escalation:** principal unresponsive 24h → park, summarize state, notify.

**Cost ceiling:** $0.05 level 1–2, $0.10 level 3, $0.25 level 4 (web search dominates).

**Telemetry:** engagement level distribution, revision rounds per PRD, criteria-executability score from QA, override frequency, time-to-approval.

### Loop 4 — Iteration Intake

**Purpose:** Change request → scoped change spec against known context.

Distinct from Loop 3: the project exists, context is loaded, the question is what changes and why, not what are we building.

**States:**

```
INITIATED → LOAD_FULL_CONTEXT (PRD, ADRs, current state, bug corpus, recent activity)
→ CLASSIFY_CHANGE (feature | bugfix | refactor | migration | config)
→ SCOPE_CHANGE (what changes, what must not, blast radius)
→ IMPACT_CHECK (which ADRs affected? contract changes? migration needed?)
└─ if architectural → ESCALATE_TO_ARCHITECT
→ ACCEPTANCE_CRITERIA (for the change, plus regression risk areas)
→ SPEC_REVIEW → [approved | revise] → DONE
```

**Success criteria:**
- Blast radius correctly identified — measured by whether QA finds regressions outside the declared radius (target: <10% of iterations)
- Architectural impacts escalated rather than absorbed, 100%
- Change spec references existing ADRs where relevant ≥90%
- Substantially cheaper than Loop 3 — target 30% of PM Intake cost

**Cost ceiling:** $0.05.

**Telemetry:** change type distribution, blast radius accuracy, architectural escalation rate, cost vs Loop 3.

### Loop 5 — Codebase Ingestion

**Purpose:** Make an unfamiliar codebase workable. Covers tier-2 (your pre-TONY code) and tier-3 (external repos).

**States:**

```
INITIATED → CLONE (sandbox, no credentials mounted for external repos)
→ INVENTORY (languages, frameworks, package manifests, entry points, LOC by area)
→ STRUCTURE_MAP (module boundaries, dependency graph, data flow)
→ CONVENTION_EXTRACT (naming, error handling, testing patterns, state management, style)
→ QUALITY_ASSESS (test coverage, type coverage, lint state, dependency age, known CVEs)
→ RISK_REGISTER (fragile areas, untested paths, security concerns, tech debt)
→ INDEX (embed for semantic retrieval, store in Supabase)
→ SUMMARY_REPORT → principal review
→ [adopt: full write access | analyze-only: read access] → DONE
```

**Success criteria:**
- Structure map accurate — verified by Engineer's first three tasks in that codebase not requiring re-exploration
- Conventions correctly extracted — measured by Reviewer rejection rate on convention grounds in first ten PRs (target <15%)
- Risk register identifies at least the issues a competent human reviewer would find in an hour
- No credential exposure during external ingestion, 100% (hard requirement)
- Index supports semantic retrieval with ≥80% relevance on spot-checked queries

**Failure modes:** monorepo too large for full index (index by subproject, prioritize by activity); build fails in sandbox (report, proceed with static analysis only); obfuscated or generated code (flag as opaque, exclude from convention extraction).

**Cost ceiling:** $1 per 100k LOC, capped at $5.

**Telemetry:** LOC ingested, index quality score, first-task re-exploration rate, convention rejection rate.

## Design loops

### Loop 6 — Architect Design

**States:**

```
INITIATED → LOAD (PRD, vault stack preferences, similar past projects from memory)
→ OPTIONS (2-3 genuine alternatives for each significant decision)
→ ADR_DRAFT (context, options, decision, consequences, revisit triggers)
→ TASK_GRAPH (tasks with touches sets, dependencies, parallel-safety marks)
→ RESOURCE_PLAN (services, capabilities needed, gaps)
└─ if capability gap → ESCALATE (Loop 22)
→ RISK_REGISTER (what could break, what's fragile, what QA should attack)
→ DESIGN_REVIEW → [approved | revise ×2 max] → DONE
```

**Success criteria:**
- Every significant decision has an ADR with real alternatives — not strawmen. Spot-audited.
- Task graph touches sets are complete: zero concurrency conflicts during Engineer execution (hard requirement)
- Risk register drives QA-Adversarial prioritization: ≥50% of reproduced bugs fall in areas the register flagged
- Capability gaps identified before Engineer starts, not during, ≥95%

**Cost ceiling:** $0.15.

**Telemetry:** ADRs per project, alternatives per ADR, concurrency conflicts (should be zero), risk register hit rate, capability gaps caught pre-build vs during.

### Loop 7 — Designer Flow

**States:**

```
INITIATED → GATHER_DIRECTION (principal references, vault design language, quality profile)
→ TOKEN_PROPOSAL (palette, type scale, spacing, radii, motion)
→ RENDER_PREVIEW (sample screens in Orgo, screenshot)
→ TOKEN_APPROVAL → [approved | revise ×3]
→ FLOW_MAPS (per critical path: states, transitions, error states, empty states, loading states)
→ COMPONENT_SPECS (with a11y requirements: focus order, contrast, keyboard paths, ARIA)
→ DONE
```

**Success criteria:**
- Token approval within three rounds ≥85%
- Every critical path has error, empty, and loading states specified — 100%, this is where UX quality actually lives
- Accessibility requirements specified per flow, not deferred to QA — 100%
- Compliance with vault design language when it has an opinion ≥90%

**Cost ceiling:** $0.20 (Sonnet 5 for vision judgment adds cost).

**Telemetry:** approval rounds, state-coverage completeness, a11y findings that trace to unspecified requirements (should be near zero).

## Build loop

### Loop 8 — Engineer Implementation

**States:**

```
INITIATED → LOAD (task graph, design tokens, conventions, relevant skills from Hermes)
→ SHARED_BOOTSTRAP (sequential: schema, shared types, contracts, auth config)
→ PARALLEL_EXECUTION (fan-out ≤4 on disjoint touches sets)
each task: IMPLEMENT → SELF_TEST → COMMIT
→ INTEGRATION (sequential: cross-cutting wiring, shared type reconciliation)
→ PREVIEW_DEPLOY
→ HANDOFF_TO_QUALITY
```

**Success criteria:**
- Zero concurrency conflicts (enforced by touches; violation is an Architect defect)
- Preview deploy succeeds first attempt ≥90%
- Self-tests pass before handoff, 100%
- No secrets committed, 100% (hard requirement, pre-commit hook + Security scan)
- Conventions respected in adopted codebases — Reviewer convention rejections <15%

**Failure modes:** task blocked by unclear spec (escalate to PM/Architect, continue other tasks); dependency conflict (resolve or escalate); build failure loop (three attempts, then escalate with diagnosis).

**Cost ceiling:** $0.50 per feature, $3 per new project.

**Telemetry:** tasks per feature, parallel efficiency, first-attempt deploy rate, escalation rate by cause, cost per task, cache hit rate.

## Quality loops

Detailed in 04-QA.md. State machines here.

### Loop 9 — QA Regression

```
TRIGGERED (every commit) → LOAD_SUITE (project + inherited overarching)
→ EXECUTE (parallel where safe)
→ [all pass → PASS] | [any fail → FAIL + report]
→ FLAKE_CHECK (failures re-run ×3; inconsistent → quarantine + file)
```

**Success criteria:** suite runs under 10 min; flake rate <1%; zero false-pass (a passing suite on broken software is the worst failure this loop can have — measured by bugs found in later layers that a regression test should have caught).

**Cost ceiling:** $0.05 per run.

### Loop 10 — QA Feature Verification

```
TRIGGERED (preview deployed) → SPAWN_DESKTOP (Orgo)
→ LOAD_CRITERIA (PRD acceptance criteria)
→ FOR EACH CRITERION: DRIVE_UI → OBSERVE (screen, network, console, database) → VERDICT + EVIDENCE
→ REPORT (per-criterion pass/fail with evidence)
→ TEARDOWN
```

**Success criteria:** every PRD criterion has a verdict with evidence, 100%; verification reflects real user experience — measured by production incidents in verified paths (target: near zero); unverifiable criteria reported back to PM rather than silently skipped.

**Cost ceiling:** $0.15 per feature (vision preprocessing).

### Loop 11 — QA Adversarial Exploration

```
TRIGGERED (after feature verification) → SPAWN_DESKTOP
→ LOAD_CONTEXT (risk register, compliance profile, data model, bug corpus, attack patterns from memory)
→ PRIORITIZE_TAXONOMY (weight by risk register + domain)
→ EXPLORATION_PASSES (n passes, each: hypothesize → probe → observe → record)
→ CANDIDATE_FINDINGS → HANDOFF (Loop 12)
→ TEARDOWN
```

**Success criteria:** finds real bugs — measured as reproduced findings per feature, tracked over time; ≥50% of reproduced findings fall within risk-register areas; false-positive rate after reproduction gating <5%; novel attack patterns written to memory.

**Cost ceiling:** $1.00 per feature. This is the largest single QA line item and intentionally so.

### Loop 12 — Reproduction Synthesis

```
RECEIVED (candidate finding) → SYNTHESIZE_SCRIPT (deterministic Playwright repro)
→ RUN ×3 (clean environment each time)
├─ 3/3 reproduce → CONFIRMED_BUG → file + add to permanent regression suite
├─ 1-2/3 → FLAKY_FINDING → log as hypothesis, do not gate, re-test next cycle
└─ 0/3 → REJECTED → log as false positive, feed back to adversarial tuning
```

**Success criteria:** every confirmed bug has a deterministic repro, 100%; confirmed bugs enter the permanent suite, 100%; false-positive rate feeds adversarial prompt tuning.

**Cost ceiling:** $0.05 per finding.

### Loop 13 — Review Chain

```
TRIGGERED (PR opened) → PARALLEL_FANOUT
├─ Reviewer: correctness, architecture adherence, observability, error handling
├─ Security: authz, injection, secrets, dependencies, data exposure
└─ Compliance: executable regulatory assertions (if profile non-empty)
→ COLLECT_VERDICTS
├─ all approve → APPROVED
└─ any veto → CHANGES_REQUESTED → back to Engineer (max 3 cycles → escalate)
```

**Success criteria:** all three run in parallel, wall-clock under 5 min; veto reasons are specific and actionable — measured by Engineer's fix succeeding first attempt ≥80%; zero approved PRs later found to have a defect any reviewer should have caught (tracked retrospectively).

**Cost ceiling:** $0.15 per PR.

## Ship loops

### Loop 14 — Ops Provisioning

```
INITIATED → RESOURCE_PLAN (from Architect)
→ CHECK_CAPABILITIES (registry) → gap? → Loop 22
→ PROVISION (sequential where dependent, parallel where not)
Supabase → Clerk/Auth → Vercel → Sentry → PostHog → domain
→ CONFIGURE (env vars via Doppler, webhooks, integrations)
→ VERIFY (each service reachable and correctly configured)
→ DONE
```

**Success criteria:** all resources provisioned and verified, 100%; no orphaned resources on failure (cleanup on abort); credential mutations routed through the Claude handler, 100%.

**Cost ceiling:** $0.10.

### Loop 15 — Deploy

```
TRIGGERED (all gates cleared) → PRE_DEPLOY_CHECK (migrations, env parity)
→ DEPLOY (platform-specific; parallel across platforms)
→ SMOKE_TEST (critical paths against production)
├─ pass → MONITOR_WINDOW (15 min: error rate, latency)
│ ├─ clean → DEPLOYED
│ └─ degraded → ROLLBACK
└─ fail → ROLLBACK → report
→ NOTIFY (principal, per platform)
```

**Success criteria:** rollback within 2 min of smoke failure, 100%; no deploy proceeds with failing gates, 100%; multi-platform failures are independent, 100%; smoke tests cover every critical path.

**Cost ceiling:** $0.05 per deploy.

## Operate loops

### Loop 16 — Incident Response

**Model:** Sonnet 5. Rare, high-consequence, ambiguous.

```
TRIGGERED (Sentry threshold | PostHog anomaly | principal report | health check fail)
→ ASSESS (severity, blast radius, affected users)
→ STABILIZE (rollback | feature flag | rate limit | scale — fastest safe path)
→ NOTIFY (principal, with what happened and what was done)
→ DIAGNOSE (root cause, not symptom)
→ FIX (through the normal pipeline — no hotfix bypass of the review chain)
→ POSTMORTEM (timeline, cause, fix, prevention → memory + regression test)
→ RESOLVED
```

**Success criteria:** stabilize before diagnose, 100% — no debugging a burning system; principal notified within 5 min of detection; every incident produces a postmortem and a regression test, 100%; no hotfix bypasses review (hard requirement — this is where autonomous systems cause disasters).

**Cost ceiling:** $2 per incident (Sonnet 5, still the biggest single unit), escalating with Owner approval.

### Loop 17 — Portfolio Health

Scheduled weekly.

```
TRIGGERED (cron) → ENUMERATE_PROJECTS
→ FOR EACH: dependency freshness | CVE scan | build health | doc drift | cost trend | uptime | stale check
→ AGGREGATE → PRIORITIZE (by risk × effort)
→ REPORT (digest to principal)
→ AUTO_REMEDIATE (safe items only: patch bumps with passing tests)
```

**Success criteria:** every project assessed weekly, 100%; CVEs surfaced within 7 days of publication; auto-remediation never breaks a build (verified by full regression before merge); stale projects flagged before context degrades past recovery.

**Cost ceiling:** $0.20 per weekly sweep.

## Support loops

### Loop 18 — Documentation

```
TRIGGERED (feature merged | scheduled drift check)
→ DIFF_ANALYSIS (what changed?)
→ IDENTIFY_AFFECTED_DOCS
→ UPDATE (README, API docs, ADR index, changelog, runbooks)
→ VERIFY (documented commands actually execute in sandbox)
→ COMMIT
```

**Success criteria:** documented commands execute successfully, 100% (verified, not assumed); doc drift detected within one week; changelog entries for every user-visible change.

**Cost ceiling:** $0.05 per feature.

### Loop 22 — Capability Onboarding

```
TRIGGERED (capability gap detected)
→ CLASSIFY (what service? what's needed?)
→ CHECK_REGISTRY (already available? partially configured?)
→ ESCALATE_TO_PRINCIPAL (what's needed, why, cost estimate, setup URL)
→ GUIDED_SETUP (step-by-step via gateway, principal completes OAuth/keys)
→ VERIFY (test call through Composio/MCP)
→ REGISTER (capability table, allowlists, entity assignment)
→ RESUME_BLOCKED_WORK
```

**Success criteria:** gaps detected before Engineer blocks ≥95%; guided setup completes without the principal consulting external docs ≥80%; verification confirms real functionality, not just credential presence.

**Cost ceiling:** $0.05.

## Learn loops

### Loop 19 — Memory Consolidation

Scheduled nightly plus event-triggered.

```
TRIGGERED (cron | significant event)
→ INGEST_STREAMS (project events, system telemetry, principal captures)
→ CLASSIFY (specific incident | emerging pattern | confirmed pattern)
→ SYNTHESIZE
├─ successful task pattern → SKILL → Hermes
├─ cross-project structure → PATTERN → Supabase
├─ recurring failure → ANTI_PATTERN → Supabase + regression suite candidate
├─ principle-level insight → VAULT_PROPOSAL → principal approval queue
└─ agent performance signal → TUNING_PROPOSAL → principal approval queue
→ PRUNE (consolidate raw events older than 90 days into summaries)
```

**Success criteria:** skills actually get retrieved and used — measured by retrieval rate and by token reduction on tasks where a skill applied; tuning proposals carry measurement, never intuition, 100%; vault proposals accepted by principal ≥50% (below that, Memory is proposing noise); no auto-commits to vault, 100%.

**Cost ceiling:** $0.05 per nightly run.

**Telemetry:** skills created, skills retrieved, skill hit rate, patterns identified, proposals made vs accepted, storage growth.

### Loop 20 — Learning Capture

**Purpose:** Low-friction capture from anywhere. Solves "I'm walking and just realized something."

```
TRIGGERED (principal message on any surface, flagged as learning: /learn, or classified as insight)
→ NORMALIZE (Loop 0)
→ CLASSIFY (which vault section? which project? general principle?)
→ ENRICH (link to related existing entries, relevant projects, prior decisions)
→ STAGE (into vault proposal queue with suggested placement)
→ CONFIRM (brief acknowledgment with proposed placement, one-tap accept)
→ [accepted → write to vault branch → PR | deferred → hold in queue]
```

**Success criteria:** capture-to-acknowledgment under 10s; classification accepted without correction ≥70%; zero learnings lost — everything captured reaches the queue, 100%; principal can capture without leaving their current context.

**Cost ceiling:** $0.10 per capture.

### Loop 21 — Evaluation

The loop that closes the learning cycle. Detailed in 06-EVALS.md.

```
TRIGGERED (every loop completion)
→ LOAD_RUBRIC (that loop's defined success criteria)
→ SCORE (automated where measurable, model-judged where qualitative)
→ RECORD (score + model + version + prompt version + cost + duration)
→ AGGREGATE (rolling windows: 10-run, 50-run, 200-run)
→ DETECT (regression vs baseline, drift, outliers)
└─ significant regression → ALERT + TUNING_INVESTIGATION
→ FEED (telemetry stream → Loop 19)
```

**Success criteria:** every loop completion scored, 100%; scores correlate with real outcomes — validated periodically by comparing eval scores against production incidents and principal satisfaction; regressions detected within 10 runs; every tuning change measured against the same rubric pre and post.

**Cost ceiling:** $0.003 per scoring event.

## Cross-loop rules

Every loop respects the spend governance framework. Per-loop ceilings listed in this document are the tier-2 caps. They interact with tier-1 (per-call), tier-3 (per-project), tier-4 (per-day) and tier-5 (per-month) caps documented in section 07. Any of the five can trip; the tighter one wins.

Cost pause is always at a clean boundary. No loop halts mid-write. Budget breach pauses at the next task boundary with state persisted.

Escalation defaults: 6h to project Owner, 24h fallback to system Owner, then park with notification.

Retry policy: transient failures retry ×3 with exponential backoff. Logic failures escalate immediately — retrying a wrong approach is waste.

Every loop emits telemetry. No exceptions. A loop without telemetry can't be evaluated, and a loop that can't be evaluated can't be improved.
