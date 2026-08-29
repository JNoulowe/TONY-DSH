# TONY

A virtual product organization running on [DeepSeek Harness (dsh)](https://github.com/deepseek-ai) over the [Cordis](https://cordis.js.org) kernel.

TONY is twelve specialized agents — PM, Architect, Designer, Engineer, three QA roles, Reviewer, Security, Compliance, Ops, Documentation, and Memory — composed as dsh plugins, orchestrated through twenty-two evaluated loops, with three memory streams and a five-tier spend-governance framework.

> **Status:** design complete, walking skeleton scaffolded. dsh plugin contracts are v0.1 and will shift; every `definePlugin`/`defineAgent` shape in this repo is a faithful but *illustrative* guess at the API (see [07-CONFIGS → Known-uncertain](docs/07-CONFIGS.md)). The concepts hold; the syntax won't.

## The spec

The design lives in eight sections under [`docs/`](docs/):

| File | Contents |
|---|---|
| [`00-COST-MODEL.md`](docs/00-COST-MODEL.md) | Cost calibration, ceilings vs. targets, the anchor point |
| [`01-ARCHITECTURE.md`](docs/01-ARCHITECTURE.md) | Stack, model routing, memory streams, sandbox strategy, data flow, security boundaries |
| [`02-AGENTS.md`](docs/02-AGENTS.md) | The roster, prompt architecture, universal preamble/denials, composition rules |
| [`03-LOOPS.md`](docs/03-LOOPS.md) | All 22 loops, their state machines, success criteria, ceilings |
| [`04-QUALITY.md`](docs/04-QUALITY.md) | Three-layer QA, reproduction gating, the taxonomy, economics |
| [`05-MEMORY.md`](docs/05-MEMORY.md) | Three memory streams, the telemetry stream, stale-project revival |
| [`06-EVALS.md`](docs/06-EVALS.md) | Rubrics, replay evaluation, regression/drift detection, the tuning cycle |
| [`07-CONFIGS.md`](docs/07-CONFIGS.md) | Working config, schema, MCP registry, credential interceptor, spend governance |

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
│   ├── prompts/             # universal preamble, agent cores, platforms, rulepacks
│   ├── rubrics/             # one YAML per loop
│   └── migrations/          # Supabase
├── templates/               # baseline project templates
├── knowledge/               # Obsidian vault (separate repo, submodule)
└── dashboard/               # TONY's own dashboard
```

## Bootstrap order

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

## Cost anchor

Phase 1 built the walking skeleton for **$0.07**. Steady state runs **~$115/month** (~$50 model spend + ~$65 infrastructure, excluding Orgo which is unverified). Infrastructure now dominates; see [00-COST-MODEL.md](docs/00-COST-MODEL.md).

## Spec notes

- The spec says "twelve agents" but its roster lists thirteen (PM, Architect, Designer, Engineer, QA-Regression, QA-Feature, QA-Adversarial, Reviewer, Security, Compliance, Ops, Documentation, Memory). This repo implements the thirteen-agent roster — the QA split into three roles is what moved the count.
- Orgo desktop pricing was unverified at spec time; the cost model carries it as an explicit unknown (see [07-CONFIGS.md → The Orgo unknown](docs/07-CONFIGS.md)).
