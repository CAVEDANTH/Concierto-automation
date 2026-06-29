output "egress_ip" {
  description = "STATIC public IP (Elastic IP). It's both the UI address and the egress IP every test run leaves from — give it to the SSP team to allowlist on the WAF."
  value       = aws_eip.app.public_ip
}

output "ui_url" {
  description = "Open the control panel here (from an allowed_ui_cidrs network)."
  value       = "http://${aws_eip.app.public_ip}"
}

output "ecr_repository_url" {
  description = "Push the image here before/after apply (see README)."
  value       = aws_ecr_repository.app.repository_url
}

output "instance_id" {
  description = "EC2 instance id (for SSM Session Manager / logs)."
  value       = aws_instance.app.id
}

output "ssm_connect_command" {
  description = "Open a shell on the box without SSH."
  value       = "aws ssm start-session --target ${aws_instance.app.id} --region ${var.aws_region}"
}
