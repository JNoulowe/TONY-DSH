# 05 — TONY Memory

Three streams with clean boundaries. Supabase knows what happened. Hermes knows how to do things. The vault knows what you believe.

The addition that matters most: TONY learns from its own telemetry, not only from what you tell it.

## Why three streams

A single memory store forces one access pattern onto three genuinely different kinds of knowledge.

| Stream | Nature | Access pattern | Writer |
|---|---|---|---|
| Structured state | Facts with relationships | SQL, aggregation, transactional | System |
| Procedural | "How we solved X" | Semantic retrieval at task start | Memory agent |
| Curated | Judgment and taste | Read at reasoning time, human-authored | You |

Collapsing these produces a store that's bad at all three. Separating them means each is optimized for its access pattern, and the boundaries make it obvious where a given piece of knowledge belongs.

## Stream 1 — Supabase (structured state)

Postgres with pgvector. Everything needing referential integrity, aggregation, or transactional writes.

### What it holds

- **Project records** — identity, status, quality profile, compliance profile, resource pointers, principal ownership, lifecycle state.
- **Sessions and agent calls** — every invocation with model, tokens, cost, duration, cache hit rate, outcome.
- **Decisions** — every ADR and significant choice, with alternatives considered, the reasoning, who approved, and whether it was later reversed.
- **Escalations** — question, context, which principal, response, latency, modality.
- **Bug corpus** — every finding: which layer found it, reproduction script, severity, fix commit, whether promoted to overarching, recurrence count.
- **Eval results** — every loop completion scored against its rubric, tagged with model version, prompt version, cost, duration.
- **Telemetry** — the aggregated system-performance stream. Detailed below.
- **Codebase indices** — embeddings for every ingested repo, supporting semantic retrieval over unfamiliar code.
- **Capability registry** — available services, allowlists, entity bindings, usage, gaps.
- **Credential audit** — append-only. Every Tier 1 mutation with principal, agent, action, approval, timestamp.

### Retention

- Raw agent calls: 90 days, then consolidated into daily aggregates
- Decisions, bugs, escalations: permanent
- Eval results: permanent (needed for long-horizon drift detection)
- Telemetry: rolling raw 90 days, aggregates permanent
- Credential audit: permanent, immutable

## Stream 2 — Hermes (procedural memory)

Hermes Agent as the skill substrate and multi-surface capture gateway.

### Skills

Self-generated Markdown files encoding reusable procedure. After a successful task, Memory evaluates whether the approach generalizes. If so, it extracts the reasoning pattern as a skill.

A skill has: trigger conditions (when does this apply?), the procedure, known pitfalls, and provenance (which projects, how often retrieved, success rate when applied).

The claimed efficiency gain — roughly 40% faster on similar tasks once an agent has accumulated 20+ skills — refers to token consumption and wall-clock time, not output quality. Worth holding accurately: skills make TONY faster and cheaper at things it has done before. They don't make it smarter at things it hasn't.

### What becomes a skill vs. a pattern

**Skill (Hermes)** — procedural, actionable, retrievable at task start.

> "Setting up Clerk auth in a Next.js app router project: these five files, in this order, with these gotchas around middleware matcher config."

**Pattern (Supabase)** — structural, informational, surfaces during reasoning.

> "Projects with real-time collaboration requirements have needed schema revision 4 of 5 times when we didn't model presence explicitly upfront."

Skills tell an agent what to do. Patterns tell an agent what to think about.

### Retrieval

At task start, the agent's context assembly queries Hermes for skills matching the task signature. Matched skills inject into layer 6 of the prompt stack (memory injection, post-cache-boundary).

Retrieval is measured. A skill never retrieved is dead weight; a skill retrieved often but correlated with poor outcomes is actively harmful. Both get pruned.

### The gateway

Hermes' second role: always-on presence across Telegram, Discord, Slack, WhatsApp, Signal, and email. One agent, one memory, every surface.

This solves low-friction capture. You're walking, you have a thought, you send it to whichever surface is closest. It lands in the same queue.

Telegram remains primary for project work — richer interaction model, inline keyboards, voice. The other surfaces are capture endpoints.

## Stream 3 — Obsidian vault (curated memory)

Git-backed, local-primary. Only you write to it. Memory proposes; you approve.

### Structure

```
tony-knowledge/
├── principles/           how you build, what you believe, what you refuse
├── stack-preferences/    tools you favor and why, tools you avoid and why
├── design-language/
│   ├── palettes/
│   ├── typography/
│   ├── references/       work you admire, with articulated reasons
│   └── anti-references/  work you dislike, with articulated reasons
├── decisions/            cross-project judgment calls you've made
├── learnings/            postmortems, insights, hard-won knowledge
└── references/           external material worth keeping
```

### Why local-primary

The editing experience is genuinely better than any cloud alternative, you own the file format permanently, and there's no vendor lock-in. The git mirror means agents read from GitHub, so your machine being off doesn't matter.

Reviewing cloud alternatives later is open, but the bar is high: whatever replaces it has to be as good to write in, and plain-text-durable.

### The proposal flow

```
Memory identifies a principle-level insight
↓
Drafts a vault entry with suggested placement
↓
Queues for your approval (with rationale and supporting evidence)
↓
You accept | edit | reject
↓
Accepted → commit to a branch → PR against the vault repo
↓
You merge when convenient
```

Never auto-committed. The vault is the one place where your judgment is the whole point, and letting an agent write to it directly would dilute exactly what makes it valuable.

Acceptance rate is a health metric. Below 50%, Memory is proposing noise and its prompt needs tuning.

## The telemetry stream

This is the piece that makes TONY learn about itself rather than only about you.

### What's collected

**Per agent** — Invocation count, cost distribution, escalation frequency and cause, retry rate, cache hit rate, eval scores over time, model version, prompt version.

**Per loop** — Completion rate, duration distribution, cost distribution, escalation points, failure modes by frequency, eval scores against the loop's rubric.

**Quality signals** — Review chain rejection rate by agent and by reason. Bugs found per layer. Escaped defects reaching production. False positive rate post-reproduction. Risk register hit rate. Regression suite growth. Overarching promotion rate.

**Delivery signals** — Time from intake to deploy. Revision rounds per artifact. First-attempt deploy success. Rollback frequency and cause. Incident frequency and MTTR.

**Cost signals** — Spend by agent, loop, project, model. Cache efficiency. Cost per feature. Cost per confirmed bug. Trend against budget.

**Principal signals** — Override frequency and topic. Approval latency. Correction rate on Memory's classifications. Vault proposal acceptance rate.

### What it produces

Memory reads telemetry and generates tuning proposals — always with measurement attached, never intuition:

> **Proposal:** amend Engineer prompt, error handling section
>
> Reviewer has rejected Engineer's PRs on missing error handling in 14 of the last 40 (35%), up from 12% over the prior 40. The rejections cluster on async operations in server actions.
>
> **Proposed amendment:** [specific prompt text]
>
> **Expected effect:** rejection rate on this cause returns below 15%.
>
> **Measurement:** same rubric, next 40 PRs.
>
> Accept / Reject / Modify

Every accepted proposal is measured against the same rubric before and after. If the change doesn't produce the expected effect, it's reverted and the hypothesis is recorded as wrong.

This is the closed loop: measure → hypothesize → change → measure → keep or revert.

### Drift detection

Model behavior changes without warning — providers update weights, prompts interact differently at different context lengths, accumulated skills shift behavior.

Detection: rolling eval scores per agent against fixed rubrics. A statistically significant drop over a 50-run window triggers investigation.

Attribution is why every eval result is tagged with model version and prompt version. When a score drops, the first question is "what changed?" and the data answers it.

## How memory is used at reasoning time

Context assembly for any agent invocation:

```
1. Universal preamble ─┐
2. Agent core          │ stable, cached
3. Platform module     │
4. Rule packs          ┘
═══ CACHE BOUNDARY ═══
5. Project context
   ├─ PRD, ADRs, design tokens
   ├─ current state
   └─ compliance profile
6. Memory injection
   ├─ Hermes: skills matching task signature
   ├─ Supabase: relevant prior decisions on this project
   ├─ Supabase: cross-project patterns matching the task shape
   ├─ Supabase: known bugs in the area being touched
   └─ Vault: principles relevant to the decision at hand
7. Session history
8. Current task
```

Injection is budgeted. Memory injection has a token ceiling per agent — typically 15% of the context window. Beyond that, relevance ranking cuts. More memory is not automatically better; irrelevant memory is noise that degrades reasoning.

Retrieval is measured. Every injected memory item is tracked for whether it was referenced in the output. Items with low reference rates get down-ranked. This prevents the store from becoming a dumping ground that pollutes every prompt.

Cap events are first-class telemetry. Every warning, halt, override, and anomaly firing writes to the telemetry stream and creates a Memory investigation task. Repeated overrides on the same cap surface as tuning proposals: either the cap is wrong or the pattern hitting it is worth understanding.

## Stale project revival

The problem: a project dormant six months has degraded context. The code is there; the reasoning isn't reachable.

```
REVIVAL TRIGGERED
→ LOAD_ARCHIVE (PRD, all ADRs, decision log, bug corpus, final state)
→ RECONSTRUCT_TIMELINE (what happened, in order, with reasoning)
→ DIFF_WORLD (what's changed externally? dependency versions, deprecated APIs,
  platform changes, security advisories since last activity)
→ ASSESS_DRIFT (does it still build? still deploy? still pass its suite?)
→ SUMMARIZE (state of the project, what changed underneath it, what needs attention)
→ PRESENT to principal
→ [resume: full context loaded | archive permanently: no action]
```

The world-diff step is what makes this useful. A six-month-dormant Next.js project has stale dependencies, possibly a deprecated API, possibly a CVE. Reviving means knowing that, not just remembering what the project was.

Projects are never deleted. Archived projects remain fully queryable. Cross-project pattern recognition draws on them regardless of status.

## Multi-principal memory

Attribution is permanent and queryable. "Sarah decided X on project Y in March" is a first-class query.

- **Shared:** project state, decisions, bugs, patterns, skills, telemetry. One team, one memory.
- **Per-principal:** interaction preferences, approval patterns, escalation thresholds, communication style.
- **Owner-only:** the vault. Directors and Contributors can propose vault entries; only the Owner merges.

## Storage and cost

| Stream | Backend | Scale at steady state | Monthly cost |
|---|---|---|---|
| Supabase | Managed Postgres + pgvector | ~5GB/year including embeddings | $25 |
| Hermes | Self-hosted, file-backed | <1GB | negligible (shared VM) |
| Vault | Git | <500MB | free |
| Nightly consolidation | V4 Flash | — | $1.50 |

Total memory infrastructure: roughly $26.50/month at steady state, down from the $35 in the prior draft. The consolidation figure was 6x too high.

## Success criteria

Measured by Loop 21.

- **Skill effectiveness** — retrieval rate; token reduction on tasks where a skill applied; outcome quality when applied vs. not.
- **Pattern usefulness** — how often an injected pattern is referenced in output.
- **Proposal quality** — vault proposal acceptance rate (target ≥50%); tuning proposal acceptance rate; proportion of accepted tuning proposals that produce the predicted effect — the real test of whether Memory understands the system.
- **Retrieval precision** — reference rate of injected items (target ≥40%); if most injected memory goes unused, the ranking is wrong.
- **Drift detection latency** — runs between a performance change and its detection (target ≤50).
- **Revival quality** — after revival, can Engineer's first task proceed without re-exploration?

## The honest limits

Memory doesn't make TONY smarter at novel problems. It makes TONY faster and cheaper at familiar ones. A genuinely new architectural problem gets the same reasoning quality on day 500 as on day 1.

Consolidation is lossy by design. Distilling ninety days of raw events into summaries discards detail. Occasionally the discarded detail was the important part. Retention of decisions, bugs, and evals in full is the hedge.

The vault only compounds if you curate it. This is the single largest dependency on your continued engagement. A neglected vault means TONY's judgment stays generic indefinitely. Memory's proposals lower the friction but can't replace the act of deciding what you believe.

Telemetry can mislead. Optimizing measured metrics can degrade unmeasured ones. The escaped-defect rate is the backstop — if that rises while everything else improves, the metrics are being gamed and the rubrics need revision.
