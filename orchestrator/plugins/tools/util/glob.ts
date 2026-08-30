// orchestrator/plugins/tools/util/glob.ts

/**
 * Match an action string against a list of glob patterns.
 *
 * Patterns support a single trailing `.*` meaning "this server/namespace and
 * everything below it" (e.g. `iam.*` matches `iam.user.create`), and literal
 * exact matches otherwise.
 */
export function matchesAny(action: string, patterns: readonly string[]): boolean {
  return patterns.some((pattern) => matchesOne(action, pattern))
}

export function matchesOne(action: string, pattern: string): boolean {
  if (pattern.endsWith('.*')) {
    const prefix = pattern.slice(0, -1) // keep the trailing dot
    return action === pattern.slice(0, -2) || action.startsWith(prefix)
  }
  return action === pattern
}
