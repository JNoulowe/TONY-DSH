// orchestrator/plugins/index.ts
//
// TONY's plugin composition root. dsh registers every agent, loop, tool
// binding, and the credential interceptor from this module. Everything below
// the plugin boundary is replaceable (docs/01-ARCHITECTURE.md).

export * as agents from './agents'
export * as loops from './loops'
export * as tools from './tools'
export * as memory from './memory'
export * as evals from './evals'

export { credentialInterceptor } from './tools/credential-interceptor'
export { mcpServers, TIER_1_ACTIONS } from './tools/mcp-servers'
export { routing, MODELS, CREDENTIAL_HANDLER, ROUTING_EXEMPT } from './agents/routing'
