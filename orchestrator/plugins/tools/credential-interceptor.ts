// orchestrator/plugins/tools/credential-interceptor.ts
//
// Illustrative. dsh plugin contracts are v0.1; the `definePlugin` shape and
// `beforeToolCall`/`escalate`/`audit`/`executeAs` hooks are a reasonable guess
// at the API, not a verified one. See docs/07-CONFIGS.md → Known-uncertain.

import { matchesAny } from './util/glob'
import { TIER_1_ACTIONS } from './mcp-servers'
import { CREDENTIAL_HANDLER } from '../agents/routing'

class ToolDenied extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ToolDenied'
  }
}

export const credentialInterceptor = definePlugin({
  name: 'credential-interceptor',
  async beforeToolCall(ctx, call) {
    if (!matchesAny(call.action, TIER_1_ACTIONS)) return call

    const approval = await ctx.escalate({
      type: 'credential_approval',
      routeTo: 'owner', // never delegated
      question: `${call.agent} requests ${call.action} on ${call.resource}. Approve?`,
      context: {
        agent: call.agent,
        action: call.action,
        resource: call.resource,
        project: ctx.projectId,
      },
      timeoutHours: 24,
    })

    if (!approval.granted) {
      await ctx.audit('credential_audit', { ...call, status: 'denied' })
      throw new ToolDenied(`Tier 1 action denied: ${call.action}`)
    }

    // Execute under the Claude-bound handler; calling agent never holds the credential
    const result = await ctx.executeAs(CREDENTIAL_HANDLER, call)
    await ctx.audit('credential_audit', {
      tier: 1,
      service_name: call.server,
      action: call.action,
      resource: call.resource,
      initiating_agent: call.agent,
      initiating_principal: ctx.principalId,
      approved_by: approval.principalId,
      handler_model: CREDENTIAL_HANDLER.model,
      status: 'executed',
    })
    return result
  },
})
