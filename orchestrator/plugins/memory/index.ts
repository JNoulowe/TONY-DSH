// orchestrator/plugins/memory/index.ts
//
// Context assembly for any agent invocation. Layer 6 of the prompt stack
// (memory injection, post-cache-boundary). Injection is budgeted — a token
// ceiling per agent (typically 15% of the context window) — and retrieval is
// measured: every injected item is tracked for whether it was referenced in
// the output, and low-reference items get down-ranked.

import type { MemoryInjectItem, MemoryQuery, MemoryStream } from './types'

export type { MemoryInjectItem, MemoryQuery, MemoryStream, MemoryStreamName } from './types'
export { structuredMemory } from './structured'
export { proceduralMemory } from './procedural'
export { curatedMemory } from './curated'

const TOKENS_PER_CHAR = 0.25 // rough budget; replaced by the runtime's real tokenizer

function estimateTokens(text: string): number {
  return Math.ceil(text.length * TOKENS_PER_CHAR)
}

export async function assembleMemory(
  streams: MemoryStream[],
  query: MemoryQuery,
): Promise<{ items: MemoryInjectItem[]; injectedTokens: number; budgetTokens: number }> {
  const budgetTokens = Math.floor(query.contextWindowTokens * query.maxTokenShare)

  const byName = new Map(streams.map((s) => [s.name, s]))
  const results: MemoryInjectItem[] = []
  for (const name of query.streams) {
    const stream = byName.get(name)
    if (!stream) continue
    results.push(...(await stream.retrieve(query)))
  }

  // Rank by relevance, then fill the token budget greedily.
  results.sort((a, b) => b.relevance - a.relevance)

  const items: MemoryInjectItem[] = []
  let injectedTokens = 0
  for (const item of results) {
    const tokens = estimateTokens(item.content)
    if (injectedTokens + tokens > budgetTokens) continue
    items.push(item)
    injectedTokens += tokens
  }

  return { items, injectedTokens, budgetTokens }
}

export async function recordReferences(
  streams: MemoryStream[],
  items: MemoryInjectItem[],
  output: string,
): Promise<void> {
  const byName = new Map(streams.map((s) => [s.name, s]))
  await Promise.all(
    items.map(async (item) => {
      const referenced = output.includes(item.summary) || output.includes(item.id)
      await byName.get(item.source)?.recordReference(item.id, referenced)
    }),
  )
}
