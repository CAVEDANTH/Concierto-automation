#!/usr/bin/env bash
# ============================================================================
# Deploy Concierto Migrate onto a PROVIDED EC2 box by building the image there.
#
# Run as root from the cloned repo root (or pass the repo path as $1):
#     sudo bash deploy/ec2/deploy-on-host.sh
#
# What it does:
#   1. Builds the Docker image on the box.
#   2. Creates shared host dirs and seeds the baked-in config/uploads into them.
#   3. Installs a systemd service that keeps the always-on UI container running.
#   4. Each "Start" in the UI launches an ephemeral `docker run --rm` runner container
#      that executes headless and deletes itself (RUNNER_IMAGE mode).
#
# Prerequisites on the box:
#   - Docker installed and the daemon running  (`docker ps` works).
#   - BUILD-TIME egress to: mcr.microsoft.com (Playwright base image),
#     registry-1.docker.io (docker:27-cli stage), registry.npmjs.org (npm ci).
#     RUN-TIME only needs to reach the SSP platform (the whitelisted IP).
#
# Env overrides (optional):
#   IMAGE_TAG  (default: concierto-migrate:latest)
#   HTTP_PORT  (default: 80)
#   SHARED_DIR (default: /opt/concierto)
# ============================================================================
set -euo pipefail

REPO_DIR="${1:-$(pwd)}"
IMAGE_TAG="${IMAGE_TAG:-concierto-migrate:latest}"
HTTP_PORT="${HTTP_PORT:-80}"
SHARED_DIR="${SHARED_DIR:-/opt/concierto}"

echo "==> Repo:   $REPO_DIR"
echo "==> Image:  $IMAGE_TAG"
echo "==> Port:   $HTTP_PORT    Shared dir: $SHARED_DIR"

if [ ! -f "$REPO_DIR/Dockerfile" ]; then
  echo "ERROR: no Dockerfile in '$REPO_DIR'. Run from the repo root or pass the repo path." >&2
  exit 1
fi
command -v docker >/dev/null 2>&1 || { echo "ERROR: docker not installed." >&2; exit 1; }
docker info >/dev/null 2>&1 || { echo "ERROR: docker daemon not running / no permission." >&2; exit 1; }

# 1) Build the image on the box.
echo "==> Building image (this pulls the Playwright base + docker CLI + npm deps)..."
docker build -t "$IMAGE_TAG" "$REPO_DIR"

# 2) Shared host dirs — bind-mounted into the UI and every runner container.
#    `runs/` holds each concurrent run's isolated config snapshot + reports.
mkdir -p "$SHARED_DIR/data" "$SHARED_DIR/reports" "$SHARED_DIR/uploads" "$SHARED_DIR/runs"
touch "$SHARED_DIR/.env.ssp"   # must pre-exist so Docker bind-mounts it as a FILE

# 3) Seed config + uploads from the image the first time only (don't clobber later edits).
if [ -z "$(ls -A "$SHARED_DIR/data" 2>/dev/null || true)" ]; then
  echo "==> Seeding data/ from image"
  docker run --rm -v "$SHARED_DIR/data:/seed" --entrypoint sh "$IMAGE_TAG" -c 'cp -a /app/data/. /seed/ 2>/dev/null || true'
fi
if [ -z "$(ls -A "$SHARED_DIR/uploads" 2>/dev/null || true)" ]; then
  echo "==> Seeding uploads/ from image"
  docker run --rm -v "$SHARED_DIR/uploads:/seed" --entrypoint sh "$IMAGE_TAG" -c 'cp -a /app/uploads/. /seed/ 2>/dev/null || true'
fi

# 4) Up script: run the always-on UI container (local image, no registry pull).
#    The mounted docker socket + RUNNER_IMAGE let the UI spawn ephemeral runner containers.
cat >/usr/local/bin/concierto-up.sh <<SCRIPT
#!/usr/bin/env bash
set -euo pipefail
docker rm -f concierto-ui >/dev/null 2>&1 || true
exec docker run --name concierto-ui -p ${HTTP_PORT}:4100 -v /var/run/docker.sock:/var/run/docker.sock -v ${SHARED_DIR}/data:/app/data -v ${SHARED_DIR}/reports:/app/reports -v ${SHARED_DIR}/uploads:/app/uploads -v ${SHARED_DIR}/runs:/app/runs -v ${SHARED_DIR}/.env.ssp:/app/.env.ssp -e RUN_MODE=ui -e RUNNER_IMAGE=${IMAGE_TAG} -e RUNNER_SHARED_DIR=${SHARED_DIR} -e MAX_CONCURRENT_RUNS=3 -e UI_PORT=4100 ${IMAGE_TAG}
SCRIPT
chmod +x /usr/local/bin/concierto-up.sh

# 5) systemd service (Restart=always → survives reboots and crashes).
cat >/etc/systemd/system/concierto.service <<'UNIT'
[Unit]
Description=Concierto Migrate Control Panel
After=docker.service
Requires=docker.service

[Service]
ExecStart=/usr/local/bin/concierto-up.sh
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable concierto.service
systemctl restart concierto.service

echo ""
echo "==> Deployed. UI is on port ${HTTP_PORT}."
echo "    Logs:    journalctl -u concierto -f"
echo "    Redeploy after a git pull: sudo bash deploy/ec2/deploy-on-host.sh"
