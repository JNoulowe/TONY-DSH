# Composio integration (OAuth broker)

TONY reaches OAuth services through Composio. Validated live against the
current v3 API.

## Credentials (`.env`)

- `COMPOSIO_API_KEY=ak_…`
- Per-connection identity is the connection's `user_id` (NOT the signup email).

## Endpoints (v3, base `https://backend.composio.dev`)

| Purpose | Method + path |
|---|---|
| List connected accounts | `GET /api/v3/connected_accounts` |
| List tools for an app | `GET /api/v3/tools?search=<app>` |
| Execute an action | `POST /api/v3/tools/execute/{tool_slug}` |

All requests carry `X-API-Key: <COMPOSIO_API_KEY>`.

Execute body:

```json
{
  "connectedAccountId": "ca_…",
  "entity_id": "<connection.user_id>",
  "arguments": { }
}
```

## Live connections (as of this session)

| App | status | connection.user_id | auth |
|---|---|---|---|
| github | ACTIVE | `JNoulowe` | OAUTH2 (scopes: repo, user, workflow, gist, …) |
| vercel | ACTIVE | `<redacted>` | API_KEY |
| openai | ACTIVE | (see account) | — |
| posthog | ACTIVE | (see account) | — |
| sentry | EXPIRED | (see account) | — |

Note: Supabase is **not** in Composio here — TONY uses the direct
`SUPABASE_URL` + service key for structured memory instead.

## Gotchas

- v1 (`/api/v1/…`) is gone (410). Use v3.
- Tool slugs are `APP_ACTION` uppercase (e.g.
  `GITHUB_ACTIVITY_LIST_REPO_S_STARRED_BY_AUTHENTICATED_USER`).
- Execute requires BOTH `connectedAccountId` AND `entity_id`; the entity id is
  the connection's `user_id` field from `/connected_accounts`.
- Payload must be `arguments` (structured) OR `text` (NL), never both, and never
  `input`.
