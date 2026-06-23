# Concierto Migrate — Containerized Control Panel + Runner

One image, two modes (same code, same browsers):

| `RUN_MODE` | What it does | Use for |
|---|---|---|
| `ui` (default) | Serves the **control-panel UI** on port 4100 — users log in (RBAC) and run everything from there (headless) | normal use — **users only go through the UI** |
| `runner` | Headless **single run** (no UI), parameterized by ENV | ECS/Jenkins load orchestration (N parallel runners) |

## Build
```bash
docker build -t concierto-migrate:latest .
```

## Run the UI (default)
```bash
docker run --rm -p 4100:4100 \
  -v "$PWD/out/reports:/app/reports" \
  concierto-migrate:latest
```
Open **http://<host>:4100**, sign in, and drive everything from the UI:
- **Environment tab** → enter URL, Tenant, app + CAB credentials (saved to the container's `.env.ssp`; nothing is baked into the image).
- **Assessment / Migration Prep tabs** → configs, per-server instance types, etc.
- **▶ Start E2E** → runs **headless** in the container; watch the **Sanity Pipeline** tab; **Download PDF** when it finishes.
- **Audit tab** → who ran what, run IDs, failures.

Mount `/app/reports` (above) to keep the pipeline HTML + `report.pdf` on the host.

### Securing a shared deployment
- Default logins live in `ui/users.json` (plaintext) — **change them / hash the passwords** before sharing.
- Put it behind **HTTPS + VPN/security-group**; it spawns processes and holds credentials, so never expose it publicly.

## Headless runner mode (orchestration / load)
For N parallel runs without the UI, set `RUN_MODE=runner` and pass per-runner ENV:
```bash
docker run --rm -e RUN_MODE=runner \
  -e RUN_INDEX="3" -e SCOPE_PREFIX="LOAD3" \
  -e BASE_URL="https://demo-ssp.cmigrate.com/login?realm=CA" -e TENANT_NAME="CA" \
  -e STANDARD_USERNAME="user3" -e STANDARD_PASSWORD="******" \
  -e CAB_APPROVER_USERNAME="cab3" -e CAB_APPROVER_PASSWORD="******" \
  -e SOURCE_VMS='[{"osType":"Windows","privateIpAddress":"10.20.17.70","instanceType":"t3a.medium"}]' \
  -e REPL_IP="10.20.17.44" -e REPL_USERNAME="cmuser" \
  -e IP_TARGET_ACCOUNT_ID="092315473882" \
  -v "$PWD/out/runner-3:/app/reports" \
  concierto-migrate:latest
```

### Runner ENV reference
| Var | Purpose | Example |
|---|---|---|
| `RUN_MODE` | `ui` (default) or `runner` | `runner` |
| `BASE_URL` / `TENANT_NAME` | App URL + tenant | `…/login?realm=CA` · `CA` |
| `STANDARD_USERNAME` / `STANDARD_PASSWORD` | App user — **unique per runner** | `user3` |
| `CAB_APPROVER_USERNAME` / `CAB_APPROVER_PASSWORD` | CAB approver — **own pool for parallel runs** | `cab3` |
| `IP_TARGET_ACCOUNT_ID`, `CLOUD_*`, `RVTOOL_*`, `FILE_*` | Account-id assertions | `092315473882` |
| `RUN_INDEX` | Unique suffix for scope names (parallel-safe) | `3` |
| `SCOPE_PREFIX` | Scope name prefix | `LOAD3` |
| `SOURCE_VMS` | JSON of this runner's servers `{osType,privateIpAddress,instanceType}` | see above |
| `REPL_IP` / `REPL_USERNAME` | This runner's replication server | `10.20.17.44` / `cmuser` |
| `TARGET_GREP` / `TARGET_SPEC` | Which scenarios to run (default `@e2e`) | `@e2e` |

### ⚠️ Real concurrency limits (not container count)
- **Single-session app** → each parallel runner needs its **own app account**.
- **CAB approver** approves the assessment *and* the wave plan → parallel runs need a **pool of CAB accounts**, or load-test only the per-user portion.
- Each runner needs **real source VMs + a replication server** it can reach → ~N× source infra (or partition a shared pool via `SOURCE_VMS`).
- These (accounts + infra), not Fargate/ECS, are usually the true ceiling.

## Notes
- Runs are **headless** in the container (`HEADLESS=1`). Locally (`npm run ui`, no `HEADLESS`) the UI runs **headed** so you can watch the browser.
- The repo's lab SSH key under `uploads/ssh-keys/` is baked in for convenience — for production, **inject it (and all creds) as secrets** instead.
