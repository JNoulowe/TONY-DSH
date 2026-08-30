// orchestrator/plugins/memory/structured.ts
//
// Stream 1 — Supabase (structured state). Postgres + pgvector.
// "Supabase knows what happened." Projects, sessions, decisions, bugs,
// patterns, eval results, telemetry. Anything needing referential integrity,
// aggregation, or transactional writes.
//
// Illustrative: the `supabase` client is injected by dsh at session start and
// points at the configured Supabase project (tony.config.ts → memory.structured).

import type { MemoryInjectItem, MemoryQuery, MemoryStream } from './types'

// A thin, replaceable SQL client contract — the actual dsh-provided Supabase
// client implements this. Keeping it abstract here preserves the seam.
interface SqlClient {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>
}

export function structuredMemory(db: SqlClient): MemoryStream {
  return {
    name: 'structured',

    async retrieve(query: MemoryQuery): Promise<MemoryInjectItem[]> {
      const items: MemoryInjectItem[] = []

      // Prior decisions on this project (relevance: recent + same project)
      const decisions = await db.query<{
        id: string
        summary: string
        reasoning: string | null
      }>(
        `select id, summary, reasoning from decisions
         where project_id = $1
         order by created_at desc limit 10`,
        [query.projectId],
      )
      for (const d of decisions) {
        items.push({
          source: 'structured',
          id: `decision:${d.id}`,
          summary: d.summary,
          content: d.reasoning ?? d.summary,
          relevance: 0.7,
        })
      }

      // Cross-project patterns matching the task shape (embedding search)
      const patterns = await db.query<{
        id: string
        summary: string
        detail: string | null
      }>(
        `select id, summary, detail from patterns
         order by embedding <-> $1::vector limit 5`,
        [query.taskSignature],
      )
      for (const p of patterns) {
        items.push({
          source: 'structured',
          id: `pattern:${p.id}`,
          summary: p.summary,
          content: p.detail ?? p.summary,
          relevance: 0.6,
        })
      }

      // Known bugs in the touched area (surfaced as memory, not re-derived)
      const bugs = await db.query<{
        id: string
        title: string
        description: string
      }>(
        `select id, title, description from bugs
         where project_id = $1 and status in ('confirmed','fixed')
         order by created_at desc limit 5`,
        [query.projectId],
      )
      for (const b of bugs) {
        items.push({
          source: 'structured',
          id: `bug:${b.id}`,
          summary: `Known bug: ${b.title}`,
          content: b.description,
          relevance: 0.5,
        })
      }

      return items.filter((i) => i.relevance >= query.minRelevance)
    },

    async recordReference(itemId: string, referenced: boolean): Promise<void> {
      const [kind, id] = itemId.split(':')
      if (kind === 'pattern') {
        await db.query(
          `update patterns set last_referenced_at = now()
           where id = $1 and $2`,
          [id, referenced],
        )
      }
    },
  }
}
