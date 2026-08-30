# Platform: api

Loaded into: Engineer, QA-Regression, Ops.

- Contract testing is the gate: consumer expectations and provider responses verify against the same contract; a breaking change is a merge block, not a surprise.
- OpenAPI is the source of truth for the surface: schemas, examples, error shapes. Generated clients derive from it; hand-written drift is a defect.
- Versioning is explicit: URL or header versioning chosen once in an ADR, documented in OpenAPI, deprecated with a schedule, never silently changed.
- Mutation semantics are contract: idempotency keys on mutating endpoints, stable resource IDs, deterministic sort orders.
- Rate limiting is enforced per tenant/user and returns the standard headers (remaining, reset, retry-after) so clients can behave.
- Error contract: structured errors with stable codes and a machine-readable envelope; no stack traces or internals leak to callers.
- Pagination is consistent: the same cursor/offset style on every list endpoint, documented limits, stable ordering across pages.
- Load characteristics are known per endpoint: p95/p99 latency budgets, throughput ceilings, and the failure mode past the ceiling (429, not a crash).
- Every mutating path verifies authorization — the caller's right to the specific resource, not just a valid token.
- Inputs are hostile: validation at the boundary, size caps, type checks, rejection before any processing.
- Every request carries a correlation ID that flows into logs and downstream calls.
- Backward compatibility: additive changes are preferred; removing or renaming a field is a versioned change.
- No secrets in responses, logs, or errors; redaction is verified, not assumed.
- Async paths are explicit: webhooks are at-least-once with idempotent consumers, or exactly-once semantics are documented and tested.
- Caching headers are deliberate per endpoint: private vs public, with invalidation on mutation.
