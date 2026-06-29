locals {
  image = "${aws_ecr_repository.app.repository_url}:${var.image_tag}"

  # Sensitive env vars are injected from the Secrets Manager JSON, key by key.
  container_secrets = [
    for k in keys(var.app_secrets) : {
      name      = k
      valueFrom = "${aws_secretsmanager_secret.app.arn}:${k}::"
    }
  ]

  log_options = {
    "awslogs-group"         = aws_cloudwatch_log_group.app.name
    "awslogs-region"        = var.aws_region
    "awslogs-stream-prefix" = "app"
  }
}

resource "aws_ecs_cluster" "main" {
  name = var.project_name
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

# ── Security groups ─────────────────────────────────────────────────────────────
resource "aws_security_group" "alb" {
  name        = "${var.project_name}-alb"
  description = "Ingress to the control-panel UI"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "HTTP"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = var.allowed_ingress_cidrs
  }
  dynamic "ingress" {
    for_each = var.acm_certificate_arn == "" ? [] : [1]
    content {
      description = "HTTPS"
      from_port   = 443
      to_port     = 443
      protocol    = "tcp"
      cidr_blocks = var.allowed_ingress_cidrs
    }
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = { Name = "${var.project_name}-alb" }
}

resource "aws_security_group" "service" {
  name        = "${var.project_name}-service"
  description = "Fargate tasks; UI port reachable only from the ALB"
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "UI from ALB"
    from_port       = 4100
    to_port         = 4100
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = { Name = "${var.project_name}-service" }
}

# ── Application Load Balancer ─────────────────────────────────────────────────
resource "aws_lb" "ui" {
  name               = "${var.project_name}-alb"
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb.id]
  subnets            = aws_subnet.public[*].id
}

resource "aws_lb_target_group" "ui" {
  name        = "${var.project_name}-ui"
  port        = 4100
  protocol    = "HTTP"
  vpc_id      = aws_vpc.main.id
  target_type = "ip"

  health_check {
    path                = "/"
    matcher             = "200"
    interval            = 30
    healthy_threshold   = 2
    unhealthy_threshold = 5
    timeout             = 10
  }
}

# HTTP listener: forwards when no cert, redirects to HTTPS when a cert is set.
resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.ui.arn
  port              = 80
  protocol          = "HTTP"

  dynamic "default_action" {
    for_each = var.acm_certificate_arn == "" ? [1] : []
    content {
      type             = "forward"
      target_group_arn = aws_lb_target_group.ui.arn
    }
  }
  dynamic "default_action" {
    for_each = var.acm_certificate_arn == "" ? [] : [1]
    content {
      type = "redirect"
      redirect {
        port        = "443"
        protocol    = "HTTPS"
        status_code = "HTTP_301"
      }
    }
  }
}

resource "aws_lb_listener" "https" {
  count             = var.acm_certificate_arn == "" ? 0 : 1
  load_balancer_arn = aws_lb.ui.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  certificate_arn   = var.acm_certificate_arn

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.ui.arn
  }
}

# ── Task definition: UI (long-running control panel) ───────────────────────────
resource "aws_ecs_task_definition" "ui" {
  family                   = "${var.project_name}-ui"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.ui_cpu
  memory                   = var.ui_memory
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.task.arn

  container_definitions = jsonencode([{
    name         = "app"
    image        = local.image
    essential    = true
    portMappings = [{ containerPort = 4100, protocol = "tcp" }]
    environment  = [for k, v in merge(var.app_config, { RUN_MODE = "ui" }) : { name = k, value = v }]
    secrets      = local.container_secrets
    logConfiguration = {
      logDriver = "awslogs"
      options   = local.log_options
    }
  }])
}

# ── Task definition: headless runner (on-demand, for load / CI fan-out) ─────────
resource "aws_ecs_task_definition" "runner" {
  family                   = "${var.project_name}-runner"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.runner_cpu
  memory                   = var.runner_memory
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.task.arn

  container_definitions = jsonencode([{
    name        = "app"
    image       = local.image
    essential   = true
    environment = [for k, v in merge(var.app_config, { RUN_MODE = "runner" }) : { name = k, value = v }]
    secrets     = local.container_secrets
    logConfiguration = {
      logDriver = "awslogs"
      options   = local.log_options
    }
  }])
}

# ── UI service ──────────────────────────────────────────────────────────────────
resource "aws_ecs_service" "ui" {
  name            = "${var.project_name}-ui"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.ui.arn
  desired_count   = var.ui_desired_count
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = aws_subnet.private[*].id
    security_groups  = [aws_security_group.service.id]
    assign_public_ip = false # egress via NAT (static EIP); not publicly addressable
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.ui.arn
    container_name   = "app"
    container_port   = 4100
  }

  # Give Chromium-heavy tasks time to come up before health checks fail them.
  health_check_grace_period_seconds = 120

  depends_on = [aws_lb_listener.http]
}
