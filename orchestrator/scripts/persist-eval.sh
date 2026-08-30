#!/bin/bash
# TONY eval persistence — write one Loop 21 scoring event to Supabase.
# Usage: persist-eval.sh <loop_name> <agent_role> <qual_score> <composite> <evidence>
set -euo pipefail
URL="https://ejvsvxznzjzuzhzcvfdb.supabase.co"
ENV="/Users/jnoulowe/Desktop/tony/.env"
KEY=$(grep '^SUPABASE_SERVICE_KEY=' "$ENV" | cut -d= -f2-)
CT="Content-Type: application/json"
PF="Prefer: return=representation"
LOOP="${1:-evaluation}"
AGENT="${2:-eval_judge}"
QUAL="${3:-3}"
COMP="${4:-3}"
EVID="${5:-}"
auth=(-H "apikey: $KEY" -H "Authorization: Bearer $KEY")
curl -sS -m 20 "$URL/rest/v1/eval_results" "${auth[@]}" -H "$CT" -H "$PF" \
  -d "{\"loop_name\":\"$LOOP\",\"agent_role\":\"$AGENT\",\"rubric_version\":\"1.0.0\",\"model\":\"deepseek-v4-flash\",\"prompt_version\":\"eval@1.0.0\",\"hard_requirements_passed\":true,\"qualitative_score\":$QUAL,\"composite_score\":$COMP,\"judge_evidence\":\"$EVID\"}" >/dev/null
echo "persisted eval loop=$LOOP composite=$COMP"
