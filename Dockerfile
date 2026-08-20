# syntax=docker/dockerfile:1
# ============================================================================
# Medical Insurance Demo — single-container image (Next.js UI + Python agent).
#
# Layout at runtime:
#   /app            Next.js server (public, binds Railway's $PORT, default 3000)
#   /app/agent      FastAPI/Agno agent on internal :8000 (/agui, /gradio, /health)
# Browsers reach the agent's Gradio explorer through the /gradio rewrite in
# next.config.ts, and the CopilotKit runtime reaches /agui server-side via
# AGENT_URL=http://localhost:8000.
#
# Railway: set service variables BEFORE first build — COPILOTKIT_LICENSE_TOKEN
# is a build ARG because NEXT_PUBLIC_COPILOTKIT_THREADS_ENABLED is baked into
# the client bundle at build time (see next.config.ts).
# ============================================================================

# ---- Stage 1: build the Next.js UI ----
FROM node:22-slim AS ui
WORKDIR /app

# --ignore-scripts: skips the `postinstall` agent bootstrap (Python deps are
# installed in the runtime stage instead).
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

COPY tsconfig.json next.config.ts postcss.config.mjs ./
COPY src ./src
COPY public ./public

# Baked into the client bundle at build time (per next.config.ts).
# /gradio = same-origin path proxied to the agent via the next.config rewrite.
ARG COPILOTKIT_LICENSE_TOKEN
ARG NEXT_PUBLIC_EXPLORER_URL=/gradio
ENV COPILOTKIT_LICENSE_TOKEN=$COPILOTKIT_LICENSE_TOKEN \
    NEXT_PUBLIC_EXPLORER_URL=$NEXT_PUBLIC_EXPLORER_URL \
    NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# ---- Stage 2: runtime (Next.js + Python agent) ----
FROM node:22-slim
COPY --from=ghcr.io/astral-sh/uv:0.12.5 /uv /uvx /usr/local/bin/
WORKDIR /app

# Python agent deps first (cache-friendly: lockfile rarely changes).
# uv downloads its own managed CPython — pinned to 3.14 to match the exact
# environment the models were trained and smoke-tested with (sklearn 1.9.0 /
# pandas 3.0.5, see agent/data/meta/models.json version_pins).
ENV UV_PYTHON=3.14
COPY agent/pyproject.toml agent/uv.lock ./agent/
RUN cd agent && uv sync --locked

# Agent source + data + models (.venv excluded via .dockerignore).
COPY agent ./agent

# UI production deps + built output.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY --from=ui /app/.next ./.next
COPY next.config.ts postcss.config.mjs ./
COPY public ./public
COPY entrypoint.sh ./

ENV PATH="/app/agent/.venv/bin:$PATH" \
    AGENT_URL="http://localhost:8000" \
    NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1

# Railway routes traffic to $PORT (Next). :8000 stays container-internal.
EXPOSE 3000
CMD ["bash", "entrypoint.sh"]
