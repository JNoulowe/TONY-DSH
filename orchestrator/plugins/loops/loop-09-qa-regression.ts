// orchestrator/plugins/loops/loop-09-qa-regression.ts
import { defineLoop } from '@deepseek-ai/dsh'
import { loopById } from './registry'
import { routing } from '../agents/routing'

const meta = loopById('qa_regression')

export default defineLoop({
  id: meta.id,
  name: meta.name,
  class: meta.class,
  owner: meta.owner, // agent id or null for infrastructure loops
  model: routing.qa_regression,
  costCeilingUsd: meta.costCeilingUsd,

  trigger: 'Every commit',

  states: [
    'TRIGGERED',
    'LOAD_SUITE',
    'EXECUTE',
    'PASS',
    'FAIL',
    'FLAKE_CHECK',
  ],

  successCriteria: [
    'Suite runs under 10 min',
    'Flake rate <1%',
    'Zero false-pass — a passing suite on broken software is the worst failure this loop can have (measured by bugs found in later layers that a regression test should have caught)',
  ],

  failureModes: [
    'Flaky test (quarantine immediately, fix within one cycle — flaky tests are bugs, never noise)',
    'Suite runtime over 10 min (parallelize or tier by risk, never delete tests)',
    'False-pass suite (bug found later that regression should have caught — investigate and backfill)',
  ],

  escalation:
    '6h to project Owner, 24h fallback to system Owner, then park with notification',

  telemetry: [
    'suite runtime',
    'flake rate',
    'false-pass rate (bugs later found that regression should have caught)',
    'failures by suite section',
  ],
})
