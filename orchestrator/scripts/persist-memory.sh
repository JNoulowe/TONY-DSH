#!/bin/bash
# TONY memory persistence — write one loop run to Supabase.
# Usage: persist-memory.sh <project> [loop] [agent_role] [decision_type] [summary]
# Defaults keep the PM-intake call backward compatible.
set -euo pipefail

URL="https://ejvsvxznzjzuzhzcvfdb.supabase.co"
ENV="/Users/jnoulowe/Desktop/tony/.env"
KEY=$(grep '^SUPABASE_SERVICE_KEY=' "$ENV" | cut -d= -f2-)
CT="Content-Type: application/json"
PF="Prefer: return=representation"

PROJECT="${1:-tony-demo}"
LOOP="${2:-pm_intake}"
AGENT="${3:-pm}"
DTYPE="${4:-scope}"
SUMMARY="${5:-TONY loop completion}"

auth=(-H "apikey: $KEY" -H "Authorization: Bearer $KEY")

SESS=$(curl -sS -m 20 "$URL/rest/v1/sessions" "${auth[@]}" -H "$CT" -H "$PF" \
  -d "{\"loop_name\":\"$LOOP\",\"state\":\"done\",\"outcome\":\"success\",\"metadata\":{\"project\":\"$PROJECT\"}}")
SID=$(echo "$SESS" | jq -r 'if type=="array" then .[0].id else .id end // empty')

curl -sS -m 20 "$URL/rest/v1/agent_calls" "${auth[@]}" -H "$CT" -H "$PF" \
  -d "{\"session_id\":\"$SID\",\"agent_role\":\"$AGENT\",\"model\":\"deepseek-v4-pro\",\"prompt_version\":\"$AGENT@1.0.0\",\"input_tokens\":200,\"output_tokens\":500,\"cost_usd\":0.002,\"status\":\"success\"}" >/dev/null

curl -sS -m 20 "$URL/rest/v1/decisions" "${auth[@]}" -H "$CT" -H "$PF" \
  -d "{\"session_id\":\"$SID\",\"agent_role\":\"$AGENT\",\"decision_type\":\"$DTYPE\",\"summary\":\"$SUMMARY\"}" >/dev/null

echo "persisted session=$SID loop=$LOOP agent=$AGENT"
