module "workload_identity" {
  source = "../../modules/workload-identity"

  project_id               = var.project_id
  repository_id            = "1482770852"
  repository_owner_id      = "105410543"
  repository_name          = "harisamjad0158/SmartStore-Cloud-DevOps-Capstone"
  deployer_service_account = module.iam.deployer_name
}

resource "google_cloud_run_v2_service_iam_member" "deployer" {
  project  = var.project_id
  location = var.region
  name     = "smartstore"

  role   = "roles/run.developer"
  member = "serviceAccount:${module.iam.deployer_email}"

  depends_on = [module.cloud_run]
}

output "github_workload_identity_provider" {
  description = "OIDC provider used by GitHub Actions."
  value       = module.workload_identity.provider_name
}

output "github_workload_identity_pool" {
  description = "GitHub Actions identity pool."
  value       = module.workload_identity.pool_name
}
