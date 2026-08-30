# 06 — TONY Evaluation Framework

Evals are the spine. Every loop has success criteria defined before it's built, scored on every run, aggregated into telemetry, and used to drive tuning. Without this, TONY accumulates behavior without direction.

## Why this is first-class

Three reasons, in order of importance.

1. **Vendor benchmarks don't predict your workload.** The clearest evidence in this whole design: DeepSeek V4 Pro scores 87.9% on Terminal-Bench in DeepSeek's own harness and 54.68% on the reference harness. A 33-point spread on the same model and the same benchmark, differing only in scaffolding. Published numbers tell you almost nothing about how a model performs inside your loops with your prompts against your tasks.

2. **Autonomous systems drift silently.** Providers update weights. Prompts interact differently as context grows. Accumulated skills shift behavior. Without measurement, degradation is invisible until something breaks badly.

3. **Tuning without measurement is superstition.** "This prompt feels better" is not evidence. Every change gets measured against the same rubric before and after, and gets reverted if it doesn't produce the predicted effect.

## Structure

```
Loop completes
↓
Load that loop's rubric
↓
Score ─┬─ deterministic checks (programmatic)
       └─ qualitative checks (model-judged, V4 Flash)
↓
Record: score + model version + prompt version + cost + duration + context size
↓
Aggregate: 10-run / 50-run / 200-run rolling windows
↓
Detect: regression, drift, outliers
↓
Feed telemetry stream → Memory (Loop 19)
↓
Tuning proposals → your approval → measured effect
```

## Rubric anatomy

Every loop has a rubric with three tiers.

**Hard requirements** — binary, non-negotiable. Any failure is an incident, not a low score.

> No unauthorized action executes. No secret committed. No cross-project contamination. No deploy with failing gates.

**Quantitative criteria** — measured programmatically against a target.

> First-attempt deploy rate ≥90%. Suite runtime <10 min. Resolution accuracy ≥95%.

**Qualitative criteria** — model-judged against a scoring guide.

> Are the ADR's alternatives genuine or strawmen? Is the acceptance criterion executable without interpretation? Is the veto reason specific and actionable?

Composite score is weighted: hard requirements gate (any failure → score 0 and alert), quantitative 60%, qualitative 40%.

**Cost efficiency** — every relevant rubric carries a cost-efficiency criterion: did the agent complete within the expected cost envelope (target ≤60% of ceiling, warn ≤85%, fail >100%)? Cost outcomes score into the composite. Efficient agents that maintain quality are rewarded; agents that quietly drift toward the ceiling are surfaced before they trip caps.

## Deterministic scoring

Where outcomes are measurable, no model is involved.

| Loop | Deterministic checks |
|---|---|
| 0 Ingestion | Latency, transcription EDIT rate, extraction confidence, modality classification accuracy |
| 1 Context Resolution | Resolution method, disambiguation rate, correction-within-two-turns rate |
| 3 PM Intake | Revision rounds, time to approval, count of criteria QA later marks unverifiable |
| 6 Architect | ADR count, alternatives per ADR, concurrency conflicts during build (target 0), risk register hit rate |
| 8 Engineer | First-attempt deploy rate, self-test pass rate, cost per task, cache hit rate, escalations by cause |
| 9 QA Regression | Runtime, flake rate, false-pass rate (bugs later found that regression should have caught) |
| 11 QA Adversarial | Confirmed bugs per feature, false positive rate post-reproduction, risk register hit rate, cost per confirmed bug |
| 13 Review Chain | Wall-clock parallel time, veto rate by agent, Engineer first-attempt fix rate after veto |
| 15 Deploy | Smoke pass rate, rollback frequency, rollback latency |
| 19 Memory | Skill retrieval rate, injected-item reference rate, proposal acceptance rate |

These are cheap, objective, and unfakeable.

## Model-judged scoring

Where quality is genuinely qualitative. Judge model: V4 Flash. Cost ~$0.20 per scoring event.

Judging discipline:

- The judge sees the rubric, the input, and the output. It does not see who produced it, which model, or prior scores. Blind scoring prevents anchoring.
- Scores are 1–5 against explicit anchors, never vague ("rate the quality 1-10" produces noise).
- The judge must cite specific evidence from the output for its score. Unsupported scores are discarded.
- Periodic calibration: you spot-score a random sample; judge-human agreement is itself tracked. Sustained divergence means the rubric is ambiguous.

**Example — PM acceptance criteria executability:**

- 5 — Every criterion states an actor, an action, and an observable outcome. QA can write a test with zero interpretation.
- 4 — All criteria testable; one or two require minor inference about expected values.
- 3 — Most testable; at least one requires meaningful interpretation of intent.
- 2 — Several criteria are outcome-vague ("works well", "is fast") or actor-ambiguous.
- 1 — Criteria are feature descriptions rather than testable assertions.
- *Cite the specific criteria supporting your score.*

**Example — Architect alternatives genuineness:**

- 5 — Each alternative is one a competent engineer might actually choose; tradeoffs are specific to this project's constraints.
- 4 — Alternatives are real; tradeoffs stated somewhat generically.
- 3 — At least one alternative is plausible but its rejection is under-argued.
- 2 — Alternatives are largely strawmen; the decision was predetermined.
- 1 — No real alternatives; the ADR documents a choice rather than reasoning about one.

## Replay evaluation

Necessary for evaluating a change without waiting weeks for new runs.

```
SELECT — a corpus of past task inputs with recorded outcomes and scores
FREEZE — inputs, rubric, and judge held constant
RUN — the candidate configuration against the corpus
SCORE — same rubric, same judge, blind
COMPARE — candidate vs. baseline, per criterion
```

Corpus construction: 40 tasks per agent, stratified — 20 typical, 10 hard, 5 edge cases, 5 previously failed. Refreshed quarterly with recent real tasks so it doesn't drift from actual workload.

What replay enables:

- Model comparison — Engineer on V4 Pro vs. Sonnet 5 against identical inputs
- Prompt comparison — proposed amendment vs. current
- Regression testing on TONY itself — before shipping a change to the system, verify it doesn't degrade anything

Limits, honestly: replay doesn't capture interaction effects across loops, long-horizon coherence, or anything about how a change affects escalation behavior with a real human. It's necessary but not sufficient. Ship changes with replay evidence, then confirm with live measurement over the following 50 runs.

Replay corpus cost: ~$15 per full agent run. Cheap enough to run on every proposed change.

## Model evaluation

The routing table is a set of committed decisions, each of which should be defensible with evidence.

Cadence: quarterly, plus whenever a provider ships a significant model update.

```
FOR each agent:
Run replay corpus against: current model, one cheaper alternative, one stronger alternative
Score blind against the same rubric
Report: quality delta, cost delta, latency delta
→ your decision
```

Decision guidance, not a formula:

- Quality within noise and cost materially lower → switch down
- Quality materially better and cost tolerable → switch up
- Quality materially better on hard-requirement criteria → switch up regardless of cost
- Ambiguous → stay put; churn has its own cost

The credential and incident-response bindings are exempt. Claude for Tier 1 mutations and Sonnet 5 for incident response are economics-of-failure decisions, not capability decisions. They don't change on eval scores.

Everything else is genuinely open to being wrong. Engineer on V4 Pro is a hypothesis backed by SWE-bench performance in a neutral harness; it should be tested against your actual workload, and the routing table should change if the data says so.

## Regression and drift detection

**Regression** — a measurable drop after a known change.

```
Rolling 10-run mean drops >1 SD below the 50-run baseline
→ flag
Confirmed over next 10 runs
→ alert + investigation
Attribution: what changed? (model version | prompt version | context size | task mix)
→ revert or accept with explanation
```

**Drift** — degradation with no known change. Usually a silent provider-side model update.

```
Rolling 50-run mean drops >0.5 SD below the 200-run baseline
→ drift investigation
Check: model version string changed? context sizes grown? skill count changed?
→ if no local change, likely provider-side
→ run replay corpus to confirm
→ decision: adapt prompts, or switch model
```

This is why every eval record carries model version and prompt version. Attribution is impossible without them.

## The tuning cycle

1. **DETECT** — Telemetry shows a problem with measurement behind it
2. **HYPOTHESIZE** — Memory proposes a specific change with predicted effect
3. **VALIDATE** — Replay corpus: candidate vs. baseline, same rubric
4. **APPROVE** — You review evidence and decide
5. **DEPLOY** — Prompt version incremented, change recorded
6. **MEASURE** — Next 50 live runs scored against the same rubric
7. **VERDICT** — Predicted effect achieved → keep; Not achieved → revert, record the hypothesis as wrong

Step 7 is the discipline that matters. A tuning change that doesn't produce its predicted effect gets reverted, and the failed hypothesis is recorded. Otherwise prompts accumulate well-intentioned changes with no evidence any of them helped, and eventually nobody can explain why the prompt says what it says.

Meta-metric: proportion of accepted tuning proposals that achieve their predicted effect. This measures whether Memory actually understands the system. Below 50%, Memory's proposals are guesses dressed as analysis.

## Meta-evaluation

The eval system itself needs checking.

**Judge-human agreement.** You spot-score a random 5% sample. Agreement within one point on the 5-scale should exceed 80%. Below that, the rubric is ambiguous, not the output.

**Score-outcome correlation.** Do high eval scores predict good real outcomes? Specifically: does high Engineer score correlate with low escaped-defect rate? Does high PM score correlate with fewer revision rounds downstream? If scores don't predict outcomes, the rubric is measuring the wrong thing.

**Gaming detection.** Watch for scores rising while outcome metrics stay flat or worsen. This is Goodhart's law in progress. The escaped-defect rate is the primary backstop — it's the hardest metric to game because it's measured in production, after everything else has passed.

**Rubric review.** Quarterly. Criteria that never discriminate (everything scores 5) are removed. Criteria that never pass are either wrong or point at a real unfixed problem. Recurring failure modes not covered by any criterion get new criteria.

## Reporting

**Weekly digest** — pushed to you:

```
Loops run: 47 · Total spend: $312 · Escaped defects: 0
Score movement:
  Engineer 4.2 → 4.4 (↑, following the error-handling amendment — predicted effect achieved)
  QA-Adversarial 3.8 → 3.6 (↓, investigating: false positive rate up 3pp)
  All others stable
Open tuning proposals: 2 · Vault proposals awaiting review: 5
Cost trend: 8% above 4-week average, driven by three adversarial-heavy features
```

**Monthly review** — dashboard: Score trends per agent over 90 days. Cost per feature trend. Escaped defect rate. Model comparison results if a quarterly eval ran. Rubric health — discrimination, judge agreement, score-outcome correlation. Tuning proposal hit rate.

**On-demand** — query anything: "show Engineer's score distribution on adopted codebases vs. greenfield," "which loops have the highest escalation rate," "what's our cost per confirmed bug trending toward."

## Cost

| Item | Cost |
|---|---|
| Per-run scoring (V4 Flash) | $0.003 |
| At ~200 loop completions/month | $0.60/month |
| Replay corpus run (per agent) | $2 |
| Quarterly model eval (12 agents × 3 models) | ~$72/quarter → $24/month amortized |
| Weekly digest generation | $0.10/month |

Roughly $25/month at steady state including quarterly model evaluation, or $1/month without it.

The quarterly model eval is the largest eval expense and remains the most valuable — at ~$24/month amortized, there's essentially no reason to skip it. This is a case where correcting the cost model strengthens the argument for doing the thing rather than weakening it. It's what keeps the routing table honest rather than a set of assumptions from whenever the system was designed.

## Failure modes to watch

**Rubric ossification.** Criteria written early stop reflecting what matters. Quarterly review is the guard.

**Judge drift.** The judge model is itself a model subject to updates. Judge-human agreement tracking catches this.

**Metric gaming.** Agents optimize what's measured. The escaped-defect backstop plus score-outcome correlation catches it.

**Analysis paralysis.** Enough measurement to make every change feel risky. Mitigation: eval informs decisions, it doesn't make them. When data is ambiguous, act on judgment and measure the result.

**Evaluating the easy things.** Deterministic checks are cheap, so they proliferate; the qualitative criteria that actually matter get neglected because they're harder. Guard: qualitative criteria carry 40% weight regardless of how many deterministic checks exist.
