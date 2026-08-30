# Platform: web

Loaded into: Engineer, all QA, Ops.

- Target stack is Next.js on Vercel; match the version pinned in the baseline template and the ADRs.
- App Router is the default. Every route is a folder with page.tsx, layout.tsx, and loading/error boundaries as needed.
- Server Components are the default rendering path; move to the client only for interactivity and keep the client surface small.
- Server Actions mutate data; every write path goes through an action that re-validates and returns a real result.
- Vercel semantics: preview deployments per branch/PR, production on the main branch, environment variables per environment, no secrets in client-accessible env.
- Verify against the deployed preview URL, not localhost — the deployed behavior is the product.
- Playwright is the test driver. Target the deployed preview URL; prefer stable selectors (roles, labels, test ids) over brittle CSS chains.
- Run Playwright against the browser matrix: latest stable Chrome, Firefox, Safari, Edge, plus the two most recent majors of each.
- Web accessibility: keyboard-only completion of every critical path, visible focus order, WCAG AA contrast, screen-reader semantics — axe-core is a floor, not compliance.
- Test the mobile web viewport: responsive breakpoints, touch targets, and the 375px and 390px widths.
- Bundle budgets are enforced per route; a change that pushes a route past budget does not merge.
- Lazy-load below-the-fold and non-critical code; dynamic-import route chunks rather than inlining everything.
- No hydration mismatches: server and client renders must agree; a mismatch is a bug, not a warning.
- Structured logging with correlation IDs on every request path; correlate the browser trace to the server log.
- Network adversity belongs in web QA: throttled, flaky, and offline states must degrade gracefully, not white-screen.
- CORS and CSP are per-environment policy, not defaults to inherit silently; verify the production headers.
- Images use next/image with explicit sizes; no layout shift from unknown dimensions.
- Forms: client-side validation is convenience, server-side validation is the gate — the server is the authority.
- Never assert on the endpoint alone; assert on rendered state and persistence through reload.
