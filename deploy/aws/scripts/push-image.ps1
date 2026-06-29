<#
.SYNOPSIS
  Build the Concierto Migrate image and push it to the ECR repo created by Terraform.

.EXAMPLE
  ./push-image.ps1 -Region us-east-1 -Repo 123456789012.dkr.ecr.us-east-1.amazonaws.com/concierto-migrate -Tag latest

  (Get -Repo from `terraform output -raw ecr_repository_url`.)
#>
param(
  [Parameter(Mandatory = $true)][string]$Region,
  [Parameter(Mandatory = $true)][string]$Repo,
  [string]$Tag = "latest"
)

$ErrorActionPreference = "Stop"

# Repo root = two levels up from this script (deploy/aws/scripts -> repo root)
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..\..")
$Registry = ($Repo -split "/")[0]

Write-Host "==> Logging in to ECR ($Registry)" -ForegroundColor Cyan
aws ecr get-login-password --region $Region | docker login --username AWS --password-stdin $Registry
if (-not $?) { throw "ECR login failed" }

Write-Host "==> Building image $Repo`:$Tag from $RepoRoot" -ForegroundColor Cyan
docker build -t "$Repo`:$Tag" $RepoRoot
if (-not $?) { throw "docker build failed" }

Write-Host "==> Pushing $Repo`:$Tag" -ForegroundColor Cyan
docker push "$Repo`:$Tag"
if (-not $?) { throw "docker push failed" }

Write-Host "==> Done. Now run: terraform apply  (or, if already applied) force a new deployment:" -ForegroundColor Green
Write-Host "    aws ecs update-service --cluster concierto-migrate --service concierto-migrate-ui --force-new-deployment --region $Region"
