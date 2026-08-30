# 00 — Cost Model Rationale

## Cost model calibration

All cost figures in this document reflect DeepSeek V4 Pro off-peak pricing ($0.66/M input, $1.98/M output, $0.022/M cache-hit input) and V4 Flash pricing ($0.22/$0.66). Phase 1 built the walking skeleton for $0.07 total — this is the anchor for what "reasonable" looks like. Earlier drafts of this spec carried forward figures from an Opus/Sonnet-era cost model with a haircut applied, producing numbers roughly 20–100x too high. The infrastructure line (Supabase, VM, E2B, Orgo) now dominates model spend at steady state, which changes what's worth optimizing: session pooling and infrastructure choice matter more than prompt caching micro-optimization.

## Ceilings vs. targets

Cost ceilings named in this document are enforcement thresholds — the point at which a loop pauses and escalates, not the expected cost. Typical costs run 30–60% of ceiling. Ceilings sit at roughly 2x expected so genuine runaways trigger; setting them at 20x defeats the guardrail. See section 07 for the full spend governance framework (per-call, per-loop, per-project, per-day, per-month), anomaly detection, forecast cap, and kill switch.

## Infrastructure now dominates

Roughly 55% infrastructure and 45% model spend at steady state, versus the prior draft's implied 15/85. This inverts what's worth optimizing. Prompt caching discipline still matters — a 40% cache hit rate versus 85% is a real cost difference — but at these absolute scales it's less important than choosing the right infrastructure sizing. Supabase tier, VM sizing, sandbox pooling, and the Orgo-vs-headless decision are the highest-leverage cost decisions in the system.

## Anchor point

Phase 1 built the walking skeleton for $0.07. If a steady-state month runs ~$115, that's ~1600x Phase 1's cost — but Phase 1 built ~1% of the system's functionality, so the ratio is roughly what would be expected for a full production system. Numbers substantially higher than this should be treated as anomalies worth investigating, not as expected growth.
