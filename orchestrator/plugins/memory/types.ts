// orchestrator/plugins/memory/types.ts
//
// The three-stream memory interface. Agents query memory through this
// interface, never Supabase/Hermes/vault directly — this is the replaceability
// seam for the memory backend (docs/01-ARCHITECTURE.md §Replaceability seams).
// Illustrative; dsh plugin contracts are v0.1.

export type MemoryStreamName = 'structured' | 'procedural' | 'curated'

export interface MemoryInjectItem {
  source: MemoryStreamName
  id: string
  summary: string
  content: string
  relevance: number // 0..1
  referenced?: boolean // set post-output: was this item cited in the result?
}

export interface MemoryQuery {
  taskSignature: string
  projectId?: string
  streams: MemoryStreamName[]
  maxTokenShare: number // e.g. 0.15 of the context window
  minRelevance: number // e.g. 0.6
  contextWindowTokens: number
}

export interface MemoryStream {
  readonly name: MemoryStreamName
  retrieve(query: MemoryQuery): Promise<MemoryInjectItem[]>
  recordReference(itemId: string, referenced: boolean): Promise<void>
}
