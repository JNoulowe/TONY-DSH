# Platform: coordination

Loaded in addition to the platform modules when a project targets more than one platform.

- Shared types are defined once, in the shared package, and imported by every platform — no per-platform copies of the same model.
- Contract changes are cross-platform events: update shared types and OpenAPI together, and coordinate consumers before any platform ships.
- The bootstrap sequence is sacred: shared resource setup is sequential, platform work is parallel, integration is sequential, deploys are parallel.
- One platform's failure never blocks another: releases are independent, and a rollback on one platform does not roll back the others.
- Feature parity is a decision, not an accident: where platforms differ, the difference is recorded in an ADR with a reason.
- User-visible copy, error messages, and empty states are consistent across platforms; discrepancies are findings.
- Cross-platform flows (login, purchase, sync) are tested end-to-end on each platform against the same backend and the same test data.
- Shared resources (database, auth, queues) are mutated only inside the sequenced phases; parallel work declares disjoint touches sets.
- Version skew is expected: an old app version talking to a new API is a supported combination, tested, not assumed.
- Analytics use the same event taxonomy and property names on every platform; the same event means the same thing.
- Cross-platform consistency is a first-class risk area in the risk register and the test strategy.
- When platforms disagree on behavior, the shared contract wins and the divergence is filed against the owning platform.
- Deploys of shared services are sequenced ahead of platform releases; verify the shared service first.
- Environment parity: all platforms run against the same preview environment for a release; no platform tests against a different database.
