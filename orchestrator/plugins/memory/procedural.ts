// orchestrator/plugins/memory/procedural.ts
//
// Stream 2 — Hermes (procedural memory). Self-generated Markdown skills.
// "Hermes knows how to do things." A skill has trigger conditions, the
// procedure, known pitfalls, and provenance. Retrieved at task start by
// matching the task signature; injection is measured (referenced vs. not),
// and skills that are never retrieved — or retrieved but correlated with poor
// outcomes — get pruned by the Memory agent.
//
// Illustrative: Hermes exposes an MCP endpoint (tony.config.ts →
// memory.procedural.endpoint). The `hermes` client below is injected by dsh.

import type { MemoryInjectItem, MemoryQuery, MemoryStream } from './types'

interface HermesClient {
  retrieveSkills(signature: string, limit: number): Promise<HermesSkill[]>
  recordReference(skillId: string, referenced: boolean): Promise<void>
}

interface HermesSkill {
  id: string
  name: string
  procedure: string
  pitfalls: string[]
  provenance: { projects: string[]; retrievals: number; successRate: number | null }
}

export function proceduralMemory(hermes: HermesClient): MemoryStream {
  return {
    name: 'procedural',

    async retrieve(query: MemoryQuery): Promise<MemoryInjectItem[]> {
      const skills = await hermes.retrieveSkills(query.taskSignature, 8)
      return skills
        .map((s) => ({
          source: 'procedural' as const,
          id: `skill:${s.id}`,
          summary: s.name,
          content: [s.procedure, ...s.pitfalls.map((p) => `Pitfall: ${p}`)].join('\n'),
          relevance: 0.8,
        }))
        .filter((i) => i.relevance >= query.minRelevance)
    },

    async recordReference(itemId: string, referenced: boolean): Promise<void> {
      const [kind, id] = itemId.split(':')
      if (kind === 'skill') await hermes.recordReference(id, referenced)
    },
  }
}
