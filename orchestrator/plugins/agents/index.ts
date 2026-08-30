// orchestrator/plugins/agents/index.ts
//
// The agent roster as a single importable registry. Each agent is a dsh plugin
// (see the individual files); this barrel is what the orchestrator composition
// imports to register all thirteen agents in one place.

export { default as pm } from './pm'
export { default as architect } from './architect'
export { default as designer } from './designer'
export { default as engineer } from './engineer'
export { default as qaRegression } from './qa-regression'
export { default as qaFeature } from './qa-feature'
export { default as qaAdversarial } from './qa-adversarial'
export { default as reviewer } from './reviewer'
export { default as security } from './security'
export { default as compliance } from './compliance'
export { default as ops } from './ops'
export { default as documentation } from './documentation'
export { default as memory } from './memory'
