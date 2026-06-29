# Deploying Concierto Migrate to AWS (ECS Fargate)

This deploys the control-panel **UI** as a long-running service and a headless **runner**
task definition for load/CI fan-out — one Docker image, two modes (`RUN_MODE=ui|runner`).

## Architecture

```
                         allowed_ingress_cidrs (your office/VPN)
                                      │  HTTP/HTTPS
                                      ▼
   ┌─────────────── VPC ──────────────────────────────────────────────┐
   │  public subnets:   ALB ─────────────────┐                          │
   │                                          │ :4100                    │
   │  private subnets:  ┌─────────────────────▼───────────┐             │
   │                    │ ECS Fargate UI service (RUN_MODE=ui)         │ │
   │                    │ ECS Fargate runner tasks (RUN_MODE=runner)   │ │
   │                    └───────────────┬─────────────────────────────┘ │
   │                                    │ all egress                     │
   │  public subnet:    NAT Gateway ◄───┘                                │
   │                       │ Elastic IP  ← STATIC egress IP              │
   └───────────────────────┼─────────────────────────────────────────────┘
                           ▼
                    Internet → SSP app (demo-ssp.cmigrate.com)
```

**The point of this design:** every task reaches the SSP app through the NAT Gateway's
**Elastic IP**, which is a single static address. Because the SSP WAF allowlists by client
IP, you give that one IP to the SSP team to allowlist — then headless runs work from AWS
(the same WAF block we hit locally). The IP is printed as `nat_egress_ip`.

> The UI tasks have **no public IP**; they're only reachable through the ALB, which is in
> turn locked to `allowed_ingress_cidrs`.

## Prerequisites

- Terraform ≥ 1.5, Docker, and the AWS CLI v2 — all authenticated to your AWS account
  (`aws sts get-caller-identity` should succeed).
- Permissions to create VPC, ECS, ECR, ELB, IAM, Secrets Manager, CloudWatch resources.

## Deploy (one time)

```powershell
cd deploy/aws
cp terraform.tfvars.example terraform.tfvars   # then EDIT it (see below)

terraform init
terraform apply            # creates the VPC, ECR, ALB, secret, cluster, task defs, service
```

Edit `terraform.tfvars` before applying:
- `allowed_ingress_cidrs` — **required**, your office/VPN egress CIDR(s). Not `0.0.0.0/0`.
- `app_config.BASE_URL` / `TENANT_NAME` / `TENANT_CODE` — your SSP URL + tenant.
- `app_secrets` — the four login fields (or leave blank and set them on the secret later).
- `acm_certificate_arn` — set for HTTPS (recommended); leave `""` for quick HTTP testing.

The first `apply` creates an **empty ECR repo**, so the service can't pull an image yet.
That's expected — push the image next, then the service will start.

## Push the image

```powershell
# Get the repo URL Terraform created:
terraform output -raw ecr_repository_url
# e.g. 123456789012.dkr.ecr.us-east-1.amazonaws.com/concierto-migrate

./scripts/push-image.ps1 -Region us-east-1 -Repo <that-url> -Tag latest
```

Then force the service to pull it (only needed on the very first push or after a rebuild):

```powershell
aws ecs update-service --cluster concierto-migrate --service concierto-migrate-ui `
  --force-new-deployment --region us-east-1
```

## Allowlist the egress IP (the critical step)

```powershell
terraform output -raw nat_egress_ip
```

Send that IP to whoever manages the SSP WAF and ask them to allowlist it. **Until this is
done, the deployed app will hit the same "Web Page Blocked" WAF page we saw locally.**

> If the SSP side cannot allowlist an IP and is strictly VPN-only, an EIP won't help — that
> case needs a Site-to-Site VPN (or Transit Gateway) from this VPC into the SSP network.
> Tell me and I'll add the VPN attachment; it's a meaningfully bigger piece.

## Use it

```powershell
terraform output -raw ui_url       # open in a browser from an allowed_ingress_cidrs network
```

Sign in (see `ui/users.json`), fill the Environment tab (or rely on the injected
`app_config`/secrets), and Start E2E. Logs stream to the UI and to CloudWatch
(`/ecs/concierto-migrate`).

## Run headless load / CI tasks

```powershell
terraform output -raw run_headless_task_command   # prints a ready-to-run aws ecs run-task
```

Run it N times (or script a loop) to fan out parallel headless runs. Each runner shares the
same static egress IP, so no extra allowlisting is needed. Parameterize a run by overriding
container env (e.g. `RUN_INDEX`, `SOURCE_VMS`, `SCOPE_PREFIX`) via `--overrides`.

## Rotating credentials

Update the `concierto-migrate/app` secret (`terraform output -raw app_secret_name`) in the
console/CLI, then `--force-new-deployment` so tasks pick up the new values.

## Cost & teardown notes

- The **NAT Gateway** (~$32/mo + data) and the **ALB** (~$16/mo) are the main always-on
  costs; Fargate is billed per task-second. Stop paying by scaling the service to 0
  (`--desired-count 0`) or `terraform destroy`.
- **Ephemeral storage:** Fargate task filesystems don't persist. The audit log
  (`ui/audit-log.json`), generated reports/PDFs, and any config written via the UI are lost
  on task restart. For durability, mount EFS (`/app/reports`, `/app/data`, audit log) or
  push reports to S3 — ask and I'll add it.

```powershell
terraform destroy   # removes everything created here
```
