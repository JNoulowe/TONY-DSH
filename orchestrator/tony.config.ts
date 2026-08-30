// orchestrator/tony.config.ts
import { defineConfig } from '@deepseek-ai/dsh'

export default defineConfig({
  name: 'tony',
  kernel: {
    revertibleEffects: true,   // Cordis: every transformation tracks its inverse
    interruptionMode: 'native', // escalation pauses without hand-rolled state machines
  },
  models: {
    providers: {
      deepseek: {
        baseUrl: 'https://api.deepseek.com/anthropic',
        apiKey: { source: 'doppler', key: 'DEEPSEEK_API_KEY' },
      },
      anthropic: {
        baseUrl: 'https://api.anthropic.com',
        apiKey: { source: 'doppler', key: 'ANTHROPIC_API_KEY' },
      },
      openai: {
        // Whisper + vision fallback only
        baseUrl: 'https://api.openai.com/v1',
        apiKey: { source: 'doppler', key: 'OPENAI_API_KEY' },
      },
    },
    // See routing table below — committed decisions, changed deliberately
    routing: './plugins/agents/routing.ts',
  },
  sandboxes: {
    headless: {
      provider: 'e2b',
      template: 'tony-engineer',
      apiKey: { source: 'doppler', key: 'E2B_API_KEY' },
      maxConcurrent: 4,
      idleTimeoutMs: 300_000,
    },
    desktop: {
      provider: 'orgo',
      apiKey: { source: 'doppler', key: 'ORGO_API_KEY' },
      maxConcurrent: 2, // cost discipline: pooled and reused per QA run
      idleTimeoutMs: 600_000,
    },
  },
  memory: {
    structured: {
      driver: 'supabase',
      url: { source: 'doppler', key: 'SUPABASE_URL' },
      key: { source: 'doppler', key: 'SUPABASE_SERVICE_KEY' },
    },
    procedural: {
      driver: 'hermes',
      endpoint: 'http://localhost:7717',
      skillsPath: '/var/tony/hermes/skills',
    },
    curated: {
      driver: 'git',
      repo: 'github.com/<owner>/tony-knowledge',
      branch: 'main',
      readOnly: true, // agents never write directly
    },
    injection: { maxTokenShare: 0.15, minRelevance: 0.6, trackReferenceRate: true },
  },
  tools: {
    registry: 'mcp',
    servers: './plugins/tools/mcp-servers.ts',
    credentialInterceptor: './plugins/tools/credential-interceptor.ts',
  },
  budgets: {
    perCall: { warnUsd: 0.1, haltUsd: 0.25 },
    perLoop: { warnUsd: 1.0, haltUsd: 3.0 },
    perProject: { warnUsd: 10, haltUsd: 25 },
    perDay: { warnUsd: 5, haltUsd: 15 },
    perMonth: { warnUsd: 60, haltUsd: 100 },
    haltBehavior: 'pause-at-task-boundary', // never mid-write
  },
  gateway: {
    primary: 'telegram',
    surfaces: ['telegram', 'discord', 'slack', 'whatsapp', 'signal', 'email'],
    driver: 'hermes',
  },
  evals: {
    enabled: true,
    scoreEveryRun: true,
    judgeModel: 'deepseek-v4-flash',
    rubricsPath: './rubrics',
    replayCorpusSize: 40,
  },
  observability: {
    sentry: { dsn: { source: 'doppler', key: 'TONY_SENTRY_DSN' } },
    telemetry: { destination: 'supabase', table: 'telemetry_events' },
  },
})
