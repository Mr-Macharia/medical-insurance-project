#!/bin/bash
set -e

# Start Python agent on port 8000 (override PORT which Railway sets to 3000).
# Binds 0.0.0.0 (IPv4); callers must use 127.0.0.1, not localhost, which Node
# resolves to ::1 first.
cd /app/agent
PORT=8000 python -m uvicorn main:app --host 0.0.0.0 --port 8000 &
AGENT_PID=$!
cd /app

# Wait for the agent to finish importing sklearn/pandas and loading models
# before Next starts serving, so early /agui calls don't fail with ECONNREFUSED.
for i in $(seq 1 60); do
  if ! kill -0 "$AGENT_PID" 2>/dev/null; then
    echo "[entrypoint] agent exited during startup" >&2
    exit 1
  fi
  if node -e 'fetch("http://127.0.0.1:8000/health").then(r=>process.exit(r.ok?0:1),()=>process.exit(1))' 2>/dev/null; then
    echo "[entrypoint] agent ready after ${i}s"
    break
  fi
  sleep 1
done

# Start Next.js frontend
PORT=${PORT:-3000} npx next start --port ${PORT:-3000} &
NEXT_PID=$!

wait -n $AGENT_PID $NEXT_PID
EXIT_CODE=$?
kill $AGENT_PID $NEXT_PID 2>/dev/null || true
exit $EXIT_CODE
