// orchestrator/plugins/loops/index.ts
//
// The loop catalog as a single importable array. Each loop is a dsh plugin
// (see the individual loop-*.ts files); this barrel is what the orchestrator
// composition imports to register all 22 loops in one place.

import { default as loop00 } from './loop-00-ingestion'
import { default as loop01 } from './loop-01-context-resolution'
import { default as loop02 } from './loop-02-authorization'
import { default as loop03 } from './loop-03-pm-intake'
import { default as loop04 } from './loop-04-iteration-intake'
import { default as loop05 } from './loop-05-codebase-ingestion'
import { default as loop06 } from './loop-06-architect-design'
import { default as loop07 } from './loop-07-designer-flow'
import { default as loop08 } from './loop-08-engineer-implementation'
import { default as loop09 } from './loop-09-qa-regression'
import { default as loop10 } from './loop-10-qa-feature-verification'
import { default as loop11 } from './loop-11-qa-adversarial'
import { default as loop12 } from './loop-12-reproduction-synthesis'
import { default as loop13 } from './loop-13-review-chain'
import { default as loop14 } from './loop-14-ops-provisioning'
import { default as loop15 } from './loop-15-deploy'
import { default as loop16 } from './loop-16-incident-response'
import { default as loop17 } from './loop-17-portfolio-health'
import { default as loop18 } from './loop-18-documentation'
import { default as loop19 } from './loop-19-memory-consolidation'
import { default as loop20 } from './loop-20-learning-capture'
import { default as loop21 } from './loop-21-evaluation'
import { default as loop22 } from './loop-22-capability-onboarding'

export const loops = [
  loop00,
  loop01,
  loop02,
  loop03,
  loop04,
  loop05,
  loop06,
  loop07,
  loop08,
  loop09,
  loop10,
  loop11,
  loop12,
  loop13,
  loop14,
  loop15,
  loop16,
  loop17,
  loop18,
  loop19,
  loop20,
  loop21,
  loop22,
]
