output "nat_egress_ip" {
  description = "STATIC egress IP for all tasks. Give this to the SSP team to allowlist on the WAF."
  value       = aws_eip.nat.public_ip
}

output "ui_url" {
  description = "URL of the control-panel UI (through the ALB)."
  value       = var.acm_certificate_arn == "" ? "http://${aws_lb.ui.dns_name}" : "https://${aws_lb.ui.dns_name}"
}

output "ecr_repository_url" {
  description = "Push the image here (see scripts/push-image.ps1)."
  value       = aws_ecr_repository.app.repository_url
}

output "cluster_name" {
  value       = aws_ecs_cluster.main.name
  description = "ECS cluster name."
}

output "runner_task_family" {
  value       = aws_ecs_task_definition.runner.family
  description = "Task definition family for on-demand headless runs."
}

output "app_secret_name" {
  description = "Secrets Manager secret holding sensitive env vars. Update it to rotate credentials."
  value       = aws_secretsmanager_secret.app.name
}

# Ready-to-run command to launch one headless runner task (load / CI fan-out).
output "run_headless_task_command" {
  description = "Sample: launch a single headless runner task."
  value = join(" ", [
    "aws ecs run-task",
    "--cluster ${aws_ecs_cluster.main.name}",
    "--launch-type FARGATE",
    "--task-definition ${aws_ecs_task_definition.runner.family}",
    "--network-configuration 'awsvpcConfiguration={subnets=[${join(",", aws_subnet.private[*].id)}],securityGroups=[${aws_security_group.service.id}],assignPublicIp=DISABLED}'",
    "--region ${var.aws_region}"
  ])
}
