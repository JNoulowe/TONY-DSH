# Rule pack: nextjs-app-router

Framework-specific conventions for the Next.js App Router stack. Loaded with the web platform module.

- App Router is the default: routes are folders with page.tsx, layout.tsx, and error.tsx/loading.tsx boundaries; the pages router is legacy.
- Server Components are the default rendering path; "use client" is applied only where interactivity requires it, and the client surface stays small.
- The server/client boundary is explicit: client components receive serializable props only — no functions, no class instances, no server-only data.
- Server Actions handle mutations: they run on the server, revalidate the affected routes, and return real results; a failed action surfaces failure, never a fake success.
- Never pass secrets or server-only modules to the client; anything referenced from a client component becomes part of the bundle.
- Middleware matcher gotchas: the matcher config, not the middleware body, decides what runs — a narrow matcher silently skips paths; test the matcher against the real route set.
- Middleware runs on the edge with a limited runtime: no Node-only APIs, no heavy computation; keep it to routing, auth checks, and redirects.
- Cache semantics are explicit: fetch caching, revalidate, and dynamic rendering are chosen per data need; stale-while-revalidate is understood before use.
- `useSearchParams`, cookies, and headers are dynamic: using them opts the route out of static rendering — know which routes are static and which are dynamic.
- Route handlers (API routes) follow the api platform module: authorization on every mutation, validation at the boundary, structured errors.
- Images use next/image with explicit sizes, priority only above the fold; no layout shift.
- Streaming and suspense boundaries cover slow segments; loading.tsx provides the fallback state.
- Hydration mismatches are bugs: server and client renders must agree; dynamic content is rendered on the client only within the agreed pattern.
- Forms: server-side validation is the authority; client validation is convenience, never the gate.
- NEXT_PUBLIC_ variables are client-visible by definition — never put a secret in one.
- Bundle budgets apply per route: dynamic-import heavy segments and measure the payload on every change.
- Metadata, sitemap, and robots are part of the product surface: set them per route, not as an afterthought.
- Deploy is to Vercel: preview deployments per branch, production on main, and the deployed behavior is the verified behavior.
