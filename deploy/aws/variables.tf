variable "aws_region" {
  description = "AWS region to deploy into."
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Name prefix for all resources."
  type        = string
  default     = "concierto-migrate"
}

variable "vpc_cidr" {
  description = "CIDR for the VPC. Two public + two private /20 subnets are carved from it."
  type        = string
  default     = "10.42.0.0/16"
}

# ── Access control ────────────────────────────────────────────────────────────
variable "allowed_ingress_cidrs" {
  description = <<-EOT
    CIDR blocks allowed to reach the control-panel UI through the ALB.
    REQUIRED — there is no default on purpose. The UI has logins and can reach your
    internal SSP app, so do NOT open it to 0.0.0.0/0. Use your office/VPN egress CIDR(s).
  EOT
  type        = list(string)
}

variable "acm_certificate_arn" {
  description = <<-EOT
    Optional ACM certificate ARN (in this region) for HTTPS on the ALB. If set, the ALB
    serves HTTPS on 443 and redirects 80→443. If empty, the ALB serves plain HTTP on 80
    (fine for a quick test, but the login password then travels unencrypted — set a cert
    for any real use).
  EOT
  type        = string
  default     = ""
}

# ── Image ─────────────────────────────────────────────────────────────────────
variable "image_tag" {
  description = "Tag of the image in ECR to deploy (push it first with scripts/push-image.ps1)."
  type        = string
  default     = "latest"
}

# ── Task sizing ───────────────────────────────────────────────────────────────
variable "ui_cpu" {
  description = "Fargate CPU units for the UI service (1024 = 1 vCPU)."
  type        = number
  default     = 1024
}

variable "ui_memory" {
  description = "Fargate memory (MiB) for the UI service. Chromium is memory-hungry."
  type        = number
  default     = 2048
}

variable "runner_cpu" {
  description = "Fargate CPU units for an on-demand headless runner task."
  type        = number
  default     = 2048
}

variable "runner_memory" {
  description = "Fargate memory (MiB) for an on-demand headless runner task."
  type        = number
  default     = 4096
}

variable "ui_desired_count" {
  description = "How many UI tasks to run. Keep at 1 — the app is single-session."
  type        = number
  default     = 1
}

# ── App configuration ─────────────────────────────────────────────────────────
variable "app_config" {
  description = <<-EOT
    Non-secret environment variables injected into the containers (plain text).
    These flow through EnvLoader.get() -> process.env. Put the SSP URL / tenant here.
  EOT
  type        = map(string)
  default = {
    ENV         = "ssp"
    PROJECT     = "migrate"
    RUN_MODE    = "ui"
    HEADLESS    = "1"
    TARGET_GREP = "@e2e"
    # Set these to your real values (or override in terraform.tfvars):
    BASE_URL         = "https://demo-ssp.cmigrate.com"
    MIGRATE_BASE_URL = "https://demo-ssp.cmigrate.com"
    TENANT_NAME      = "trianz"
    TENANT_CODE      = "TRNZ"
  }
}

variable "app_secrets" {
  description = <<-EOT
    Sensitive environment variables stored in AWS Secrets Manager and injected as
    container secrets (never printed in task defs or logs). Leave empty to populate the
    secret out-of-band (console/CLI) instead of via tfvars.
  EOT
  type        = map(string)
  sensitive   = true
  default = {
    STANDARD_USERNAME     = ""
    STANDARD_PASSWORD     = ""
    CAB_APPROVER_USERNAME = ""
    CAB_APPROVER_PASSWORD = ""
  }
}

variable "log_retention_days" {
  description = "CloudWatch Logs retention for container logs."
  type        = number
  default     = 30
}
