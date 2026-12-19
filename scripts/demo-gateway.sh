#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
: "${DEEPSEEK_API_KEY:?Set DEEPSEEK_API_KEY in the gateway environment for live mode.}"
export DEER_FLOW_PROJECT_ROOT="$PWD"
export DEER_FLOW_HOME="$PWD/.deer-flow"
export DEER_FLOW_CONFIG_PATH="$PWD/examples/live.example.yaml"
export DEER_FLOW_AUTH_DISABLED=0
export DEER_FLOW_TRUSTED_ORIGINS=http://127.0.0.1:3000,http://localhost:3000
mkdir -p "$DEER_FLOW_HOME/data"
cd backend
exec uv run --frozen uvicorn app.gateway.app:app --host 127.0.0.1 --port 8001
