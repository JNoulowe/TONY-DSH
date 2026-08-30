# TONY Dashboard

The browsing surface for TONY — a Next.js app, PWA-installable, mobile-first. It shows score trends per agent, cost-per-feature trend, escaped-defect rate, model-comparison results, rubric health, tuning-proposal hit rate, and the always-visible cost footer.

## Surfaces

- **Live** — active sessions, loops running, escalations awaiting a principal.
- **Monthly review** — 90-day score trends, cost per feature, escaped defects, model eval results, rubric health (discrimination, judge agreement, score-outcome correlation).
- **On-demand queries** — "show Engineer's score distribution on adopted codebases vs. greenfield," "which loops have the highest escalation rate," "what's our cost per confirmed bug trending toward."
- **Approvals** — vault proposals, tuning proposals, credential-mutation approvals (Tier 1), cap overrides.

## Cost footer

Every view carries the cost footer, the psychological guard against spend becoming abstract:

```
[TONY] Session cost: $0.07 · Project total: $0.42 · Today: $1.23
```

> Placeholder. Built by TONY itself through the normal pipeline (intake → design → build → QA → review → deploy) once the orchestrator is stood up.
