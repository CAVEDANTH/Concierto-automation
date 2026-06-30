# Deploying Concierto Migrate to AWS (single EC2 — cheapest)

One small EC2 box runs the **control-panel UI** 24/7. Each time someone clicks **Start**, the
UI launches an **ephemeral `docker run --rm` runner container** that executes the suite
headless and then deletes itself. No idle run cost; no NAT gateway; no load balancer.

```
        allowed_ui_cidrs (your office/VPN)
                  │ HTTP :80
                  ▼
        ┌──────── EC2 (Elastic IP) ──────────────────────────────┐
        │  concierto-ui container  (always up, RUN_MODE=ui)        │
        │        │ docker run --rm  (on "Start")                   │
        │        ▼                                                 │
        │  runner container (RUN_MODE=runner) → runs → self-deletes│
        │  shared host dir: /opt/concierto/{data,reports,uploads}  │
        └───────────────────────────┬─────────────────────────────┘
                                     │ all egress
                                     ▼  Elastic IP  ← STATIC, allowlist on SSP WAF
                              Internet → SSP app
```

The **Elastic IP is both the UI address and the egress IP** every run leaves from. Give it to
the SSP team to allowlist on the WAF — same blocker we hit locally.

## Rough cost

`t3.medium` ~$30/mo if left on 24/7 (less if you stop it when idle) + EBS (~$3) + the EIP is
free while attached. No NAT (~$32) and no ALB (~$16) like the Fargate stack in `../aws/`.

## Two ways to deploy

- **Option A — Provided EC2 (build on the box).** The deployment team gives you the instance,
  installs Docker, and whitelists its IP on SSP. You clone the repo and run one script. This
  is the current plan — see **[Option A](#option-a--provided-ec2-build-on-the-box)** below.
- **Option B — Terraform provisions the box.** The `*.tf` here create the EC2 + Elastic IP +
  ECR for you. Use only if you want Terraform to own the instance — see
  **[Option B](#option-b--terraform-provisions-the-box)**.

---

## Option A — Provided EC2 (build on the box)

Once the team hands you the instance with Docker installed and its IP whitelisted on SSP:

```bash
# on the box (Amazon Linux / Ubuntu), as a user who can run docker:
git clone <your-repo-url> concierto && cd concierto
sudo bash deploy/ec2/deploy-on-host.sh
```

That script builds the image, seeds config, installs a `concierto` systemd service, and starts
the always-on UI on **port 80**. Each "Start" in the UI spins up an ephemeral `docker run --rm`
runner container that runs headless and deletes itself.

**Build-time egress required:** the box must reach `mcr.microsoft.com`, `registry-1.docker.io`,
and `registry.npmjs.org` to build the image. Run-time only needs the (whitelisted) SSP IP. If
the box is locked down so it *can't* pull those at build time, build the image elsewhere and
`docker save | docker load` it onto the box instead — tell me and I'll add that variant.

Useful commands on the box:

```bash
journalctl -u concierto -f                       # live UI logs
docker ps                                         # see the UI + any active runner container
sudo bash deploy/ec2/deploy-on-host.sh            # redeploy after a git pull (rebuilds + restarts)
```

Then open `http://<whitelisted-ip>/` from an allowed network, sign in (`ui/users.json`), fill
the **Environment** tab, upload the PEM key in **Migration Prep**, and **Start E2E**.

Config, reports, uploads, and the audit log persist on the box under `/opt/concierto`.

### Concurrent runs

Multiple people can sign in and each click **Start** — every Start launches its **own**
ephemeral runner container with an **isolated config + credentials snapshot** (under
`/opt/concierto/runs/<runId>/`) and its own pipeline/report. The Sanity Pipeline tab shows a
**Runs** list; click any run to watch its live pipeline, or Stop it.

- Up to `MAX_CONCURRENT_RUNS` (default **3**) run at once; extra runs **queue** and start as
  slots free. Tune via the `-e MAX_CONCURRENT_RUNS=N` flag in the deploy script — size it to
  the box's RAM (each headless run needs ~1.5–2 GB).
- Because each run uses the credentials entered for *that* run, concurrent runs only work
  cleanly when they use **different SSP accounts** (the SSP app is single-session per login).
  Same-account parallel runs will collide on the SSP side.

---

## Option B — Terraform provisions the box

### Prerequisites

Terraform ≥ 1.5, Docker, AWS CLI v2 — authenticated to your account
(`aws sts get-caller-identity` works).

## Deploy

```powershell
cd deploy/ec2
cp terraform.tfvars.example terraform.tfvars   # EDIT allowed_ui_cidrs (required)

terraform init
terraform apply     # creates ECR, the EC2 + Elastic IP, IAM, security group
```

On boot the instance installs Docker and a `concierto` systemd service that keeps trying to
pull + run the image. It can't start until you push an image — that's expected.

## Push the image

```powershell
terraform output -raw ecr_repository_url      # e.g. <acct>.dkr.ecr.us-east-1.amazonaws.com/concierto-migrate

# Reuse the generic push script from the Fargate stack (builds from repo root):
../aws/scripts/push-image.ps1 -Region us-east-1 -Repo <that-url> -Tag latest
```

Within ~15s the systemd service pulls it and the UI comes up (`Restart=always`). To force an
immediate restart after a later rebuild:

```powershell
aws ssm start-session --target (terraform output -raw instance_id) --region us-east-1
# on the box:
sudo systemctl restart concierto && exit
```

## Allowlist the egress IP (required)

```powershell
terraform output -raw egress_ip
```

Send it to whoever manages the SSP WAF. Until it's allowlisted, runs hit the "Web Page
Blocked" page. (If SSP is strictly VPN-only and can't allowlist an IP, this shape won't reach
it — that needs a VPN/Direct Connect, a bigger change.)

## Use it

```powershell
terraform output -raw ui_url     # http://<eip> — open from an allowed network
```

Sign in (`ui/users.json`), fill the **Environment** tab (writes `.env.ssp` on the shared
volume), upload the PEM key in **Migration Prep**, then **Start E2E**. Each Start spins up a
runner container; watch live logs in the UI; the PDF lands in the Sanity Pipeline tab.
Config, reports, uploads, and the audit log persist on the box under `/opt/concierto`.

## Notes

- **HTTP only** (port 80) to keep it cheap — the login password is unencrypted in transit, so
  keep `allowed_ui_cidrs` tight (your VPN). For TLS, put Caddy/Nginx in front or use the
  Fargate stack with an ACM cert.
- **Single box** = single point of failure and you patch the OS yourself. Fine for a test tool.
- Stop paying when idle: `aws ec2 stop-instances --instance-ids <id>` (the EIP stays
  associated and keeps the same address). `terraform destroy` removes everything.
- The heavier auto-scaling alternative (Fargate + ALB + NAT) is in `../aws/` if you outgrow this.
```
