#!/usr/bin/env bash
set -euo pipefail

env -u GEMINI_API_KEY "$JAVA_HOME/bin/java" -Xms24m -Xmx160m -XX:+UseSerialGC -jar /app/tarot.jar &
backend_pid=$!
frontend_pid=""

stop_services() {
  kill "$backend_pid" 2>/dev/null || true
  if [[ -n "$frontend_pid" ]]; then
    kill "$frontend_pid" 2>/dev/null || true
  fi
  wait || true
}

trap stop_services EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

for ((attempt = 0; attempt < 120; attempt++)); do
  if ! kill -0 "$backend_pid" 2>/dev/null; then
    echo "The reading service exited during startup." >&2
    exit 1
  fi
  if (: < /dev/tcp/127.0.0.1/8080) 2>/dev/null; then
    break
  fi
  sleep 0.5
done

if ((attempt == 120)); then
  echo "The reading service did not start on port 8080." >&2
  exit 1
fi

HOSTNAME=0.0.0.0 PORT="${PORT:-10000}" TAROT_API_ORIGIN=http://127.0.0.1:8080 \
  node /app/frontend/server.js &
frontend_pid=$!
wait -n "$backend_pid" "$frontend_pid"
