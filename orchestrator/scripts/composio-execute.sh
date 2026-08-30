#!/bin/bash
# Composio v3 execute helper. Usage:
#   composio-execute.sh <tool_slug> <entity_id> <connected_account_id> [arguments_json]
set -euo pipefail
KEY=$(grep '^COMPOSIO_API_KEY=' /Users/jnoulowe/Desktop/tony/.env | cut -d= -f2-)
SLUG="${1:?tool_slug required}"
EID="${2:?entity_id required}"
ACCT="${3:?connected_account_id required}"
ARGS="${4:-{}}"
curl -sS -m 60 "https://backend.composio.dev/api/v3/tools/execute/$SLUG" \
  -H "X-API-Key: $KEY" -H "Content-Type: application/json" \
  -d "{\"connectedAccountId\":\"$ACCT\",\"entity_id\":\"$EID\",\"arguments\":$ARGS}"
