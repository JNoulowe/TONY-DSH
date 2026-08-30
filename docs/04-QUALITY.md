# 04 — TONY Quality System

The hardest part of the design and the one that determines whether TONY's output is trustworthy without your review.

## The problem this solves

An autonomous system optimizing against tests will build to the tests. Green checkmarks become the objective; working software becomes incidental. This isn't hypothetical — it's the default outcome unless the architecture prevents it.

Three structural defenses:

1. **QA derives from intent, not implementation.** QA reads the PRD, ADRs, risk register, design specs, and compliance profile. It does not read Engineer's test suite before designing its own. Engineer's tests verify the code does what Engineer meant. QA's tests verify the software does what the PRD promised. The gap between those is where bugs live.
2. **Exploration is unscripted.** Layer 3 has no predetermined test list. It has a taxonomy of failure classes and a mandate to break things. You cannot build to a test that doesn't exist yet.
3. **Reproduction gates findings.** Adversarial agents generate plausible-sounding garbage. Reproduction converts creative-but-unreliable hypothesis generation into a reliable bug pipeline.

## What "production quality" means concretely

Each of these is something QA actively attempts to violate. Not aspirations — test targets.

| Property | What QA does to test it |
|---|---|
| Works under adversity | Throttle to 3G, kill requests mid-flight, expire sessions during multi-step flows, run concurrent sessions |
| Degrades gracefully | Force every error path; confirm no white screen, no lost input, no silent failure |
| Observable in failure | Trigger errors; verify Sentry receives them with enough context to diagnose |
| Recoverable | Interrupt writes; verify no partial or corrupt state persists |
| Accessible | Complete every critical path keyboard-only; verify screen-reader semantics and focus order |
| Secure by default | Attempt injection, authorization bypass, direct object reference, secret exposure |
| Honest | Force writes to fail; verify the UI never reports success |

The exit criterion is not "all tests pass." It is: QA attempted to violate every property along every applicable axis, and either failed or the findings are fixed.

## Scoping — never generic

Every layer scopes its strategy from the full project context:

- PRD — acceptance criteria, non-goals, personas, quality profile
- ADRs — architectural decisions and their stated consequences
- Risk register — Architect's explicit "here's what could break." Highest-signal input to Layer 3.
- Design specs — intended UX, error/empty/loading states, accessibility requirements
- Compliance profile — regulatory requirements as executable assertions
- Data model — relationships, constraints, cascade behavior
- Bug corpus — every bug previously found on this project
- Cross-project catalogue — failure classes found on structurally similar projects

Two projects on the same baseline template get materially different test strategies because their ADRs flagged different risks and their domains imply different edges. A payments flow and a note-taking app share an auth surface and nothing else worth attacking the same way.

## Idiosyncratic vs. overarching

**Idiosyncratic** — this project's specific surface. Its data model, integrations, auth flow, domain edge cases. Derived fresh per project, lives in that project's suite.

**Overarching** — failure classes that recur across everything TONY builds. The baseline template's auth flow, settings persistence, feedback mechanism, session handling, deploy pipeline. Lives in a shared suite every project inherits automatically.

**Promotion rule:** when a bug is found, the first question is whether it's structural. If the same defect could exist in any project built from the same baseline, it gets promoted to the overarching suite and runs retroactively against every existing project.

This is how a systemic bug gets caught everywhere rather than fixed once and left broken in eleven other places.

## Layer 1 — Deterministic Regression

Agent: QA-Regression · Model: V4 Flash · Runtime: E2B · Tool: Playwright

Fast, cheap, binary. The only layer that gates deploys.

Suite composition:

1. PRD acceptance criteria translated to assertions
2. Every reproduced bug on this project — permanent, never removed
3. The inherited overarching suite

Rules:

- Flaky tests are bugs, never noise. Quarantine immediately, fix within one cycle.
- No test is deleted because it's slow. Parallelize or tier by risk.
- Suite runtime budget: 10 minutes. Exceeding it triggers restructuring, not deletion.
- A passing suite on broken software is this layer's worst failure. Tracked: bugs found in Layers 2–3 that a regression test should have caught.

Cost: ~$2 per run. Runs on every commit.

## Layer 2 — Feature Verification

Agent: QA-Feature · Model: vision-capable · Runtime: Orgo desktop

Does the software actually do what the PRD promised, through the real interface?

Not "the tag endpoint returns 200." Rather: a signed-in person can add a tag, see it render, reload, still see it, filter by it, and the database reflects it.

Method — per acceptance criterion:

- **DRIVE** — perform the action through the real UI
- **OBSERVE** — rendered state, network activity, console output, database state
- **VERIFY** — does reality match the criterion?
- **EVIDENCE** — screenshot + network trace + database query result
- **VERDICT** — pass | fail | unverifiable

The full loop matters. Action → network → persistence → reload → still true. Most feature bugs live in the gap between "it appeared to work" and "it actually persisted."

Rules:

- Verify against the PRD, never the implementation. Code/PRD disagreement is a finding.
- An unverifiable criterion is a PM defect, reported back — never silently skipped.
- Every verdict carries evidence. Assertion alone is not verification.

Cost: ~$8 per feature.

## Layer 3 — Adversarial Exploration

Agent: QA-Adversarial · Model: vision-capable · Runtime: Orgo desktop

Unscripted, goal-directed hostility. The point is finding what nobody thought to check.

### The taxonomy

Prioritized per project by the risk register and domain. Not a checklist to complete — a space to explore.

**Boundary values** — Empty, whitespace-only, maximum length, one over maximum, unicode, emoji, RTL text, null bytes, SQL-shaped strings, HTML/script-shaped strings, very large numbers, negative numbers, zero, leading zeros, scientific notation.

**State transitions** — Back button mid-flow. Refresh mid-flow. Forward after back. Double-submit. Rapid repeated clicks. Navigate away and return. Deep-link into a multi-step flow. Browser history manipulation. Close tab mid-write.

**Authentication and authorization edges** — Session expires mid-action. Logged out in another tab. Direct URL to a protected route. Modify a client-side identifier and retry. Access another user's resource by ID. Downgrade a role mid-session. Token replay after logout.

**Concurrency** — Two tabs editing the same record. Two users editing the same record. Rapid sequential mutations. Parallel requests to the same endpoint. Read during write. Delete while another session views.

**Data edges** — Deleted while viewing. Missing relations. Orphaned references. Duplicate submissions. Cascade behavior on delete. Empty collections. Single-item collections. Very large collections. Pagination boundaries.

**Network adversity** — Throttled to 3G. Offline mid-upload. Request interrupted. Slow response then timeout. Duplicate response. Out-of-order responses.

**Injection** — Script tags in every text input. SQL syntax in every parameter. Template syntax. Path traversal in any file reference. Prompt injection in any field that might reach an LLM — including TONY's own ingestion path.

**Compliance probes (when profile is non-empty)** — Tracking before consent. Data present after deletion request. Export completeness. Retention past stated period. Accessibility failures on critical paths. Missing audit events.

### Method

```
LOAD — risk register, compliance profile, data model, bug corpus, attack patterns from memory
PRIORITIZE — weight taxonomy by project-specific risk
HYPOTHESIZE — "if I do X, I bet Y breaks"
PROBE — attempt it
OBSERVE — screen, network, console, database, logs
RECORD — if something looks wrong, capture full state
REPEAT — n passes, adapting based on what's found
```

Adaptive, not exhaustive. When a probe class yields findings, the agent digs deeper there rather than mechanically completing the taxonomy.

### The honest failure mode

The reference case: an agentic testing tool reported three findings on a smoke test — one real, two invented from the reviewer's own deployment configuration, with no way to distinguish them, and it never touched the search logic where the actual bugs were.

That's the default behavior of unconstrained agentic testing: plausible-sounding false positives, missed real bugs. Layer 12 exists entirely to solve the first half; scoping from the risk register and PRD addresses the second.

Cost: ~$1.00 per feature. Largest single QA line item, intentionally.

## Reproduction gating

The mechanism that makes adversarial exploration usable.

```
CANDIDATE FINDING
↓
SYNTHESIZE deterministic Playwright script
↓
RUN ×3 in clean environments
↓
├─ 3/3 → CONFIRMED BUG
│   file it · fix it · add script to permanent regression suite
│   evaluate for promotion to overarching suite
│
├─ 1–2/3 → FLAKY FINDING
│   log as hypothesis · does not gate · re-test next cycle
│   (may indicate a real race condition — flag as such)
│
└─ 0/3 → REJECTED
    log as false positive · feed to adversarial tuning
```

Why this works: exploration is free to be creative and wrong. Rigor is enforced downstream. You get hypothesis generation without hypothesis noise.

The compounding effect: every confirmed bug becomes a permanent regression test. The Layer 1 suite grows organically from real findings rather than someone imagining test cases. At month twelve, the regression corpus encodes every failure mode the system has ever encountered.

**Gating rule, absolute:** an unreproduced finding never blocks a deploy. Flaky findings are logged and revisited. Only deterministic, thrice-confirmed bugs gate.

## Compliance as executable assertions

Compliance does not produce documents. It produces tests QA runs.

| Requirement | Executable assertion |
|---|---|
| Right to deletion | Complete delete flow → query database directly → confirm rows gone, not soft-deleted, cascades applied |
| Consent before tracking | Fresh session → observe network → confirm zero analytics calls before consent → accept → confirm calls begin |
| Data export | Request export → verify completeness against schema → verify format → verify delivery |
| Retention limits | Seed data past retention → run retention job → confirm purged |
| Accessibility | Keyboard-only completion of every critical path → screen-reader semantics → focus order → contrast ratios |
| Audit trail | Perform auditable action → query audit table → confirm required fields present |
| Data residency | Verify actual storage region matches declared |

A requirement that cannot be tested is not yet specified. Compliance refines it until it is, or escalates to you for interpretation.

axe-core returning zero criticals is a floor, not compliance. Real accessibility verification is interactive: can a keyboard-only user complete checkout? Can a screen-reader user understand the error state?

## Orchestration

```
Engineer commits
↓
Layer 1 (Regression) ──── fail → back to Engineer
↓ pass
Preview deploy
↓
┌─ Layer 2 (Feature Verification) ──┐
│                                    │ parallel
└─ Layer 3 (Adversarial) ────────────┘
↓
Findings → Reproduction Synthesis
↓
├─ confirmed → fix loop → back to Layer 1
└─ none/rejected → proceed
↓
Review Chain (Reviewer ∥ Security ∥ Compliance)
↓ all approve
Deploy → smoke test → monitor window
```

Layers 2 and 3 run in parallel against the same preview, sharing an Orgo desktop pool.

## Economics

The design premise: exhaustive adversarial QA has always been desirable and economically impossible. At frontier-model pricing, twenty exploration passes per feature would cost more than the engineering being validated. Everyone ships regression tests and hopes.

At V4 Flash and V4 Pro pricing with high cache-hit rates, that inverts. Twenty adversarial passes cost less than a single Opus engineering call.

Expected steady-state distribution:

| Function | Share of spend |
|---|---|
| QA (all three layers + reproduction) | 40–50% |
| Engineer | 20–25% |
| Review chain | 10% |
| PM / Architect / Designer | 10% |
| Memory / Docs / Ops / Evals | 10% |

QA as the largest cost center is correct and intentional. It's the mechanism that makes unreviewed output trustworthy.

Per-feature cost envelope:

| Layer | Cost |
|---|---|
| Regression | $0.05 |
| Feature verification | $0.15 |
| Adversarial | $1.00 |
| Reproduction (avg 3 findings) | $0.15 |
| **Total** | **~$1.35** |

Against ~$0.50 for Engineer implementation of the same feature. Roughly 2.7:1 verify-to-build, which is the ratio the quality claim requires and which is only economically possible at these model prices. At Opus rates the same ratio would cost ~$100 per feature; at DeepSeek rates it costs about a dollar. The economics inversion is the whole reason saturated QA is viable.

QA remains the largest functional line item in absolute model spend, but total model spend at steady state (~$40/month) is now smaller than infrastructure. See section 07 for the corrected steady-state model.

## Success criteria for the quality system itself

Meta-level. Measured by Loop 21.

- **Escaped defect rate** — bugs found in production that QA should have caught. The single most important metric.
- **False positive rate post-reproduction** — target <5%
- **Risk register hit rate** — ≥50% of confirmed bugs in areas Architect flagged. Lower means the risk register isn't useful; higher means QA is over-anchored on it.
- **Regression suite growth** — should grow monotonically with confirmed bugs
- **Overarching promotion rate** — how often project bugs turn out to be systemic
- **Layer 1 false-pass rate** — bugs found in Layers 2–3 that regression should have caught
- **Time to reproduction** — how quickly candidates resolve
- **Cost per confirmed bug** — efficiency of the adversarial layer

## The honest caveat

This is the least proven part of the architecture.

The agent roster, memory model, orchestration, and routing are well-understood engineering assembled thoughtfully. The three-layer quality system with reproduction gating is a design for solving a problem nobody has cleanly solved. It will need real iteration against real projects before it earns the "enterprise-grade" label.

Specific things likely to need adjustment: the three-strike reproduction threshold may be too lenient or too strict; the taxonomy will grow substantially with experience; the risk-register hit-rate target is a guess; and adversarial agents may need much tighter scoping than anticipated to stay productive rather than wandering.

Build toward it with clear eyes about that.
