# ============================================================================
# Concierto Migrate — E2E Runner image
# ----------------------------------------------------------------------------
# A single, headless, parameterized runner. Launch one container per run; for
# load testing launch N containers, each with its own credentials + source IPs
# + RUN_INDEX (see DOCKER.md). Credentials are passed as ENV at run time, never
# baked into the image.
# ============================================================================
# Official Playwright image — Chromium + all OS deps are prebaked and match this
# Playwright version, so no apt-get / browser download at build time (proxy-safe).
# Tag MUST match the installed @playwright/test version (currently 1.60.0).
FROM mcr.microsoft.com/playwright:v1.60.0-noble

WORKDIR /app

# Install dependencies first (better layer caching)
COPY package*.json ./
RUN npm ci

# App source (node_modules, reports, secrets are excluded via .dockerignore)
COPY . .

# Defaults. ENV=ssp is the only environment; PROJECT=migrate the only project.
# HEADLESS=1 → runs the suite headless (a container has no display).
ENV CI=1 \
    ENV=ssp \
    PROJECT=migrate \
    TARGET_GREP=@e2e \
    UI_PORT=4100 \
    HEADLESS=1

# Control-panel UI port — users log in and run everything through it.
EXPOSE 4100

# Default = UI (RUN_MODE=ui). For headless orchestration / load (no UI), run with
# RUN_MODE=runner, which instead executes scripts/docker-entrypoint.js.
CMD ["node", "scripts/container-start.js"]
