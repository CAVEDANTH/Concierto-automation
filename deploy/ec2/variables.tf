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

variable "instance_type" {
  description = "EC2 size. One headless Chromium run at a time fits t3.medium (4 GB); t3.large (8 GB) gives headroom."
  type        = string
  default     = "t3.medium"
}

variable "image_tag" {
  description = "Tag of the image in this stack's ECR repo to run (push it first)."
  type        = string
  default     = "latest"
}

variable "allowed_ui_cidrs" {
  description = <<-EOT
    CIDR blocks allowed to reach the control-panel UI (port 80) and SSH/SSM.
    REQUIRED — no default. The UI has logins and reaches your internal SSP app, so do NOT
    use 0.0.0.0/0. Use your office/VPN egress CIDR(s).
  EOT
  type        = list(string)
}

variable "allowed_ssh_cidrs" {
  description = "CIDRs allowed to SSH (port 22). Leave empty and use SSM Session Manager instead (no open SSH)."
  type        = list(string)
  default     = []
}

variable "key_name" {
  description = "Optional EC2 key pair name for SSH. Leave empty to rely on SSM Session Manager."
  type        = string
  default     = ""
}

variable "root_volume_gb" {
  description = "Root EBS size. Playwright image + reports need room."
  type        = number
  default     = 40
}
