// orchestrator/plugins/loops/registry.ts
//
// The canonical loop catalog — the single source of truth for loop identity,
// naming, ownership, and cost ceilings. Agent files, loop files, and rubrics
// all import from here so IDs stay consistent.
//
// Numbering runs 0–22 (22 entries). Loop 5 covers both project-adoption and
// external-repo ingestion. Ceilings are enforcement thresholds (tier-2 caps),
// not expected cost — typical runs land at 30–60% of ceiling.

export const LOOPS = [
  { id: 'ingestion',                n: 0,  name: 'Ingestion & Routing',          class: 'Infrastructure', owner: null,             costCeilingUsd: 0.05 },
  { id: 'context_resolution',       n: 1,  name: 'Project Context Resolution',   class: 'Infrastructure', owner: null,             costCeilingUsd: 0.005 },
  { id: 'authorization',            n: 2,  name: 'Principal Authorization',      class: 'Infrastructure', owner: null,             costCeilingUsd: 0 },
  { id: 'pm_intake',                n: 3,  name: 'PM Intake',                    class: 'Definition',      owner: 'pm',            costCeilingUsd: 0.25 },
  { id: 'iteration_intake',         n: 4,  name: 'Iteration Intake',             class: 'Definition',      owner: 'pm',            costCeilingUsd: 0.05 },
  { id: 'codebase_ingestion',       n: 5,  name: 'Codebase Ingestion',           class: 'Definition',      owner: 'architect',     costCeilingUsd: 5.0 },
  { id: 'architect_design',         n: 6,  name: 'Architect Design',             class: 'Design',          owner: 'architect',     costCeilingUsd: 0.15 },
  { id: 'designer_flow',            n: 7,  name: 'Designer Flow',                class: 'Design',          owner: 'designer',      costCeilingUsd: 0.2 },
  { id: 'engineer_implementation',  n: 8,  name: 'Engineer Implementation',      class: 'Build',           owner: 'engineer',      costCeilingUsd: 3.0 },
  { id: 'qa_regression',            n: 9,  name: 'QA Regression',                class: 'Quality',         owner: 'qa_regression', costCeilingUsd: 0.05 },
  { id: 'qa_feature_verification',  n: 10, name: 'QA Feature Verification',      class: 'Quality',         owner: 'qa_feature',    costCeilingUsd: 0.15 },
  { id: 'qa_adversarial',           n: 11, name: 'QA Adversarial Exploration',   class: 'Quality',         owner: 'qa_adversarial',costCeilingUsd: 1.0 },
  { id: 'reproduction_synthesis',   n: 12, name: 'Reproduction Synthesis',       class: 'Quality',         owner: 'qa_adversarial',costCeilingUsd: 0.05 },
  { id: 'review_chain',             n: 13, name: 'Review Chain',                 class: 'Quality',         owner: 'reviewer',      costCeilingUsd: 0.15 },
  { id: 'ops_provisioning',         n: 14, name: 'Ops Provisioning',             class: 'Ship',            owner: 'ops',           costCeilingUsd: 0.1 },
  { id: 'deploy',                   n: 15, name: 'Deploy',                       class: 'Ship',            owner: 'ops',           costCeilingUsd: 0.05 },
  { id: 'incident_response',        n: 16, name: 'Incident Response',            class: 'Operate',         owner: 'ops',           costCeilingUsd: 2.0 },
  { id: 'portfolio_health',         n: 17, name: 'Portfolio Health',             class: 'Operate',         owner: 'ops',           costCeilingUsd: 0.2 },
  { id: 'documentation',            n: 18, name: 'Documentation',                class: 'Support',         owner: 'documentation', costCeilingUsd: 0.05 },
  { id: 'memory_consolidation',     n: 19, name: 'Memory Consolidation',         class: 'Learn',           owner: 'memory',        costCeilingUsd: 0.05 },
  { id: 'learning_capture',         n: 20, name: 'Learning Capture',             class: 'Learn',           owner: 'memory',        costCeilingUsd: 0.1 },
  { id: 'evaluation',               n: 21, name: 'Evaluation',                   class: 'Learn',           owner: null,             costCeilingUsd: 0.003 },
  { id: 'capability_onboarding',    n: 22, name: 'Capability Onboarding',        class: 'Support',         owner: 'ops',           costCeilingUsd: 0.05 },
] as const

export type LoopId = (typeof LOOPS)[number]['id']

export function loopById(id: LoopId) {
  return LOOPS.find((l) => l.id === id)!
}
