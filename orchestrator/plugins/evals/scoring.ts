// orchestrator/plugins/evals/scoring.ts
//
// Loop 21 — Evaluation. Scores every loop completion against its rubric,
// records the result (model version + prompt version + cost + duration +
// context size), aggregates into rolling windows, and detects regression and
// drift. Fed to the telemetry stream → Memory (Loop 19).
//
// Illustrative; dsh plugin contracts are v0.1.

import type {
  HardRequirement,
  QuantitativeCriterion,
  QualitativeCriterion,
  Rubric,
} from './rubric'

export interface EvalContext {
  sessionId: string
  loopName: string
  model: string
  modelVersion: string
  promptVersion: string
  costUsd: number
  durationMs: number
  contextSize: number
  // Deterministic measurement inputs (e.g. session metadata, query results).
  measurements: Record<string, number>
}

export interface EvalResult {
  hardRequirementsPassed: boolean
  quantitativeScore: number | null
  qualitativeScore: number | null
  compositeScore: number | null
  criterionScores: Record<string, number>
}

// --- Hard requirements (binary gate) ---------------------------------------

export function scoreHardRequirements(rubric: Rubric, ctx: EvalContext): boolean {
  for (const req of rubric.hard_requirements) {
    if (req.source && req.expect !== undefined) {
      const actual = ctx.measurements[req.source]
      if (actual !== req.expect) return false
    }
    // query-based checks (e.g. "git log -p | secret-scan --fail-on-any") are
    // executed by the runtime and represented here as a boolean measurement.
    const pass = ctx.measurements[`hard:${req.id}`]
    if (pass !== undefined && pass === 0) return false
  }
  return true
}

// --- Quantitative (programmatic) -------------------------------------------

// Parse "<=8=5, <=12=4, <=16=3, <=20=2, >20=1" into [threshold, score] pairs.
function parseScoring(scoring: string): Array<{ op: string; value: number; score: number }> {
  return scoring.split(',').map((part) => {
    const m = part.trim().match(/^(<=|>=|<|>)?\s*([0-9.]+)\s*=\s*([0-9.]+)$/)
    if (!m) throw new Error(`Unparseable scoring rule: ${part}`)
    return { op: m[1] ?? '=', value: Number(m[2]), score: Number(m[3]) }
  })
}

function applyScoring(rules: ReturnType<typeof parseScoring>, value: number): number {
  for (const rule of rules) {
    switch (rule.op) {
      case '<=':
        if (value <= rule.value) return rule.score
        break
      case '>=':
        if (value >= rule.value) return rule.score
        break
      case '<':
        if (value < rule.value) return rule.score
        break
      case '>':
        if (value > rule.value) return rule.score
        break
      default:
        if (value === rule.value) return rule.score
    }
  }
  return 1 // worst case
}

function scoreOneQuantitative(c: QuantitativeCriterion, ctx: EvalContext): number {
  const value = ctx.measurements[c.source]
  if (value === undefined) return 1
  return applyScoring(parseScoring(c.scoring), value)
}

export function scoreQuantitative(rubric: Rubric, ctx: EvalContext): number | null {
  const { criteria } = rubric.quantitative
  if (criteria.length === 0) return null
  const total = criteria.reduce((sum, c) => sum + scoreOneQuantitative(c, ctx), 0)
  return total / criteria.length
}

// --- Qualitative (model-judged, blind) --------------------------------------

// Called by the runtime with a judge-model invocation. Blind: the judge sees
// the rubric, the input, and the output — never who produced it, which model,
// or prior scores. Unsupported (unevidenced) scores are discarded.
export interface JudgeInvoker {
  judge(criterion: QualitativeCriterion, output: unknown): Promise<number>
}

export async function scoreQualitative(
  rubric: Rubric,
  judge: JudgeInvoker,
  output: unknown,
): Promise<number | null> {
  const { criteria } = rubric.qualitative
  if (criteria.length === 0) return null
  const scores = await Promise.all(criteria.map((c) => judge.judge(c, output)))
  const valid = scores.filter((s) => s >= 1 && s <= 5)
  if (valid.length === 0) return null
  return valid.reduce((a, b) => a + b, 0) / valid.length
}

// --- Composite ---------------------------------------------------------------

export async function score(
  rubric: Rubric,
  ctx: EvalContext,
  judge: JudgeInvoker,
  output: unknown,
): Promise<EvalResult> {
  const hardRequirementsPassed = scoreHardRequirements(rubric, ctx)
  const quantitativeScore = scoreQuantitative(rubric, ctx)
  const qualitativeScore = await scoreQualitative(rubric, judge, output)

  const compositeScore = hardRequirementsPassed
    ? (rubric.quantitative.weight * (quantitativeScore ?? 0) +
        rubric.qualitative.weight * (qualitativeScore ?? 0))
    : 0

  return { hardRequirementsPassed, quantitativeScore, qualitativeScore, compositeScore, criterionScores: {} }
}

// --- Regression & drift detection (rolling windows) --------------------------

export interface SeriesPoint {
  compositeScore: number
  at: string
}

export function mean(points: SeriesPoint[]): number {
  return points.reduce((a, p) => a + p.compositeScore, 0) / points.length
}

export function stdDev(points: SeriesPoint[]): number {
  const m = mean(points)
  const variance = points.reduce((a, p) => a + (p.compositeScore - m) ** 2, 0) / points.length
  return Math.sqrt(variance)
}

// Regression: rolling 10-run mean drops >1 SD below the 50-run baseline.
export function detectRegression(recent10: SeriesPoint[], baseline50: SeriesPoint[], thresholdSd = 1.0): boolean {
  if (baseline50.length < 10 || recent10.length < 10) return false
  return mean(recent10) < mean(baseline50) - thresholdSd * stdDev(baseline50)
}

// Drift: rolling 50-run mean drops >0.5 SD below the 200-run baseline.
export function detectDrift(recent50: SeriesPoint[], baseline200: SeriesPoint[], thresholdSd = 0.5): boolean {
  if (baseline200.length < 50 || recent50.length < 50) return false
  return mean(recent50) < mean(baseline200) - thresholdSd * stdDev(baseline200)
}
