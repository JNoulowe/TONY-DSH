// orchestrator/plugins/memory/curated.ts
//
// Stream 3 — Obsidian vault (curated memory). Git-backed, local-primary.
// "The vault knows what you believe." Only you write to it; Memory proposes,
// you approve. Agents read it from GitHub, so your machine being off doesn't
// matter. Configured read-only at the driver level (tony.config.ts →
// memory.curated.readOnly: true) — agents never write directly.

import type { MemoryInjectItem, MemoryQuery, MemoryStream } from './types'

interface VaultClient {
  // Semantic search over the git mirror of the vault.
  search(query: string, limit: number): Promise<VaultEntry[]>
}

interface VaultEntry {
  path: string
  title: string
  content: string
}

export function curatedMemory(vault: VaultClient): MemoryStream {
  return {
    name: 'curated',

    async retrieve(query: MemoryQuery): Promise<MemoryInjectItem[]> {
      const entries = await vault.search(query.taskSignature, 4)
      return entries
        .map((e) => ({
          source: 'curated' as const,
          id: `vault:${e.path}`,
          summary: e.title,
          content: e.content,
          relevance: 0.7,
        }))
        .filter((i) => i.relevance >= query.minRelevance)
    },

    // The vault has no reference tracking — human-authored judgment is not
    // down-ranked by usage the way procedural skills are.
    async recordReference(): Promise<void> {},
  }
}
