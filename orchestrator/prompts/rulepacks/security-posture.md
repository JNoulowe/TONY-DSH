# Rule pack: security-posture

TONY's baseline security posture, applied to every project regardless of compliance profile.

- Authorization is checked on every mutation, at the resource level: the caller must hold a right to the specific object, not merely a valid session.
- Missing authorization is worse than broken authorization — verify the check exists before debating its strength.
- Assume every input is hostile, including inputs from authenticated users and trusted services.
- Validate at the boundary: types, lengths, ranges, schemas; reject before processing, never sanitize-and-hope.
- Identity and entitlement are separate checks: authentication never implies authorization.
- Secrets never appear in code, logs, errors, responses, or memory writes; environment and secret managers are the only source.
- A secret in git history is a secret leaked, even after removal — escalate for rotation.
- Logs and error messages expose no internals: no stack traces, connection strings, tokens, or personal data in what users or operators can read.
- CORS is explicit per origin, per environment; wildcard origins are a reviewed exception, not a default.
- CSP is set and enforced; inline scripts and unsafe-eval are blocked unless an ADR justifies them.
- Rate limiting applies to auth, write, and cost-heavy endpoints, per user and per IP, with documented limits.
- Dependencies are scanned continuously; findings are ranked by exploitability in context, not by CVSS alone.
- Auth flows follow the established pattern (session, refresh, rotation); custom crypto is banned.
- Security checks run in parallel with Reviewer and Compliance on every diff; a veto blocks the merge.
- Every security finding is reproducible and carries a deterministic repro before it is reported.
