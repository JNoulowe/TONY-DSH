// orchestrator/plugins/evals/rubric.ts
//
// Rubric model + loader. One YAML per loop (see orchestrator/rubrics/).
// Rubric anatomy (docs/06-EVALS.md): hard requirements gate, quantitative 60%,
// qualitative 40%. Every record carries model version + prompt version so
// attribution is possible when a score drops.
//
// Illustrative: the YAML loader is injected by dsh (tony.config.ts → evals.rubricsPath).

export interface HardRequirement {
  id: string
  check: 'deterministic'
  query?: string
  source?: string
  expect?: unknown
}

export interface QuantitativeCriterion {
  id: string
  source: string
  target: number
  scoring: string // "<=8=5, <=12=4, ..."
}

export interface QualitativeCriterion {
  id: string
  prompt: string // 1–5 anchored scoring guide, must cite evidence
}

export interface Rubric {
  loop: string
  version: string
  agent: string | null
  hard_requirements: HardRequirement[]
  quantitative: { weight: number; criteria: QuantitativeCriterion[] }
  qualitative: {
    weight: number
    judge_model: string
    blind: boolean
    require_evidence: boolean
    criteria: QualitativeCriterion[]
  }
  aggregation: {
    formula: string
    alert_below: number
    regression_threshold_sd: number
    regression_window: number
  }
}

export interface YamlLoader {
  load<T>(path: string): Promise<T>
}

export async function loadRubric(yaml: YamlLoader, rubricsPath: string, loopId: string): Promise<Rubric> {
  return yaml.load<Rubric>(`${rubricsPath}/loop-${loopId}.yaml`)
}
