output "repository_url" {
  description = "Private Docker repository URL"
  value       = module.artifact_registry.repository_url
}

output "runtime_service_account" {
  description = "Cloud Run application identity"
  value       = module.iam.runtime_email
}

output "deployment_service_account" {
  description = "CI/CD deployment identity"
  value       = module.iam.deployer_email
}
